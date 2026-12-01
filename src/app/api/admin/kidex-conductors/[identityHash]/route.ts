import { runApiRoute } from "@/lib/api/route-boundary.mjs";
import { HabiApiError } from "@/lib/api/error-response.mjs";
import { authenticateSsoOwnerRequest } from "@/lib/auth/browser-sso-session.mjs";
import { hasSuperadminPermission } from "@/lib/auth/admin-permission.mjs";
import { getDatabase, getMongoClient } from "@/lib/database/mongo";
import {
  isKidexConductorSelfRevocation,
  recordKidexConductorGrantAudit,
  requireKidexConductorGrantStore,
} from "@/lib/kidex/authority.mjs";

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/admin/kidex-conductors/[identityHash]">,
): Promise<Response> {
  return runApiRoute(
    request,
    "admin.kidex-conductors",
    async (_request: Request, { requestId }: { requestId: string }) => {
      const expectedOrigin = process.env.HG_APP_ORIGIN;
      if (
        !expectedOrigin ||
        request.headers.get("origin") !== expectedOrigin ||
        request.headers.get("sec-fetch-site") === "cross-site" ||
        !request.headers
          .get("content-type")
          ?.toLowerCase()
          .startsWith("application/json")
      )
        throw new HabiApiError("ACCESS_DENIED");
      const { identityHash } = await context.params;
      if (!/^[a-f0-9]{64}$/.test(identityHash))
        throw new HabiApiError("INVALID_INPUT");
      const raw = await request.text();
      if (Buffer.byteLength(raw, "utf8") > 1024)
        throw new HabiApiError("INVALID_INPUT");
      let body: unknown;
      try {
        body = JSON.parse(raw);
      } catch {
        throw new HabiApiError("INVALID_INPUT");
      }
      if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body) ||
        Object.keys(body).sort().join(",") !== "expectedRevision"
      )
        throw new HabiApiError("INVALID_INPUT");
      const expectedRevision = (body as { expectedRevision?: unknown })
        .expectedRevision;
      if (
        typeof expectedRevision !== "number" ||
        !Number.isSafeInteger(expectedRevision) ||
        expectedRevision < 1
      )
        throw new HabiApiError("INVALID_INPUT");
      const hmacKey = process.env.HG_SESSION_HMAC_KEY ?? "";
      const db = await getDatabase();
      const session = await authenticateSsoOwnerRequest(db, request, {
        hmacKey,
      });
      if (!session) throw new HabiApiError("AUTHENTICATION_REQUIRED");
      if (!hasSuperadminPermission(request, session, hmacKey))
        throw new HabiApiError("ACCESS_DENIED");
      await requireKidexConductorGrantStore(db);
      const timestamp = new Date().toISOString();
      if (isKidexConductorSelfRevocation(session.identityHash, identityHash)) {
        await recordKidexConductorGrantAudit(db, {
          tenantId: process.env.HG_TENANT_ID ?? "habi",
          actorIdentityHash: session.identityHash,
          targetIdentityHash: identityHash,
          action: "kidex.conductor.revoke.denied",
          revision: expectedRevision,
          at: timestamp,
          requestId,
          outcome: "denied",
        });
        throw new HabiApiError("ACCESS_DENIED");
      }
      const grants = db.collection("habi_kidex_conductor_grants");
      const mongoSession = (await getMongoClient()).startSession();
      try {
        await mongoSession.withTransaction(
          async () => {
            const changed = await grants.updateOne(
              { identityHash, status: "active", revision: expectedRevision },
              {
                $set: {
                  status: "revoked",
                  updatedAt: timestamp,
                  updatedByIdentityHash: session.identityHash,
                  revokedAt: timestamp,
                  revokedByIdentityHash: session.identityHash,
                },
                $inc: { revision: 1 },
              },
              { session: mongoSession },
            );
            if (changed.modifiedCount !== 1) {
              const current = await grants.findOne(
                { identityHash },
                { session: mongoSession, projection: { _id: 1 } },
              );
              throw new HabiApiError(
                current ? "REVISION_CONFLICT" : "NOT_FOUND",
              );
            }
            await recordKidexConductorGrantAudit(db, {
              tenantId: process.env.HG_TENANT_ID ?? "habi",
              actorIdentityHash: session.identityHash,
              targetIdentityHash: identityHash,
              action: "kidex.conductor.revoke",
              revision: expectedRevision + 1,
              at: timestamp,
              requestId,
              session: mongoSession,
            });
          },
          { maxCommitTimeMS: 5_000 },
        );
      } finally {
        await mongoSession.endSession();
      }
      return Response.json(
        {
          identityHash,
          status: "revoked",
          revision: Number(expectedRevision) + 1,
        },
        { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } },
      );
    },
  );
}
