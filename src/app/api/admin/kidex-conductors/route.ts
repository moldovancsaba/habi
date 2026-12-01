import { runApiRoute } from "@/lib/api/route-boundary.mjs";
import { HabiApiError } from "@/lib/api/error-response.mjs";
import { authenticateSsoOwnerRequest } from "@/lib/auth/browser-sso-session.mjs";
import { hasSuperadminPermission } from "@/lib/auth/admin-permission.mjs";
import { getDatabase, getMongoClient } from "@/lib/database/mongo";
import {
  recordKidexConductorGrantAudit,
  requireKidexConductorGrantStore,
} from "@/lib/kidex/authority.mjs";

const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
const HASH = /^[a-f0-9]{64}$/;

async function context(request: Request) {
  const hmacKey = process.env.HG_SESSION_HMAC_KEY ?? "";
  const db = await getDatabase();
  const session = await authenticateSsoOwnerRequest(db, request, { hmacKey });
  if (!session) throw new HabiApiError("AUTHENTICATION_REQUIRED");
  if (!hasSuperadminPermission(request, session, hmacKey))
    throw new HabiApiError("ACCESS_DENIED");
  await requireKidexConductorGrantStore(db);
  return { db, session };
}

function requireSameOriginJson(request: Request) {
  if (
    !process.env.HG_APP_ORIGIN ||
    request.headers.get("origin") !== process.env.HG_APP_ORIGIN ||
    request.headers.get("sec-fetch-site") === "cross-site" ||
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/json")
  )
    throw new HabiApiError("ACCESS_DENIED");
}

export async function GET(request: Request): Promise<Response> {
  return runApiRoute(request, "admin.kidex-conductors", async () => {
    const { db, session } = await context(request);
    const now = new Date();
    const [sessions, grants] = await Promise.all([
      db
        .collection("habi_sso_owner_sessions")
        .find({ expiresAt: { $gt: now }, revokedAt: null })
        .sort({ lastSeenAt: -1 })
        .limit(500)
        .project({ _id: 0, identityHash: 1, displayName: 1, lastSeenAt: 1 })
        .toArray(),
      db
        .collection("habi_kidex_conductor_grants")
        .find({})
        .sort({ updatedAt: -1 })
        .limit(500)
        .toArray(),
    ]);
    const candidates = new Map<
      string,
      { displayName: string | null; lastSeenAt: string | null }
    >();
    for (const row of sessions) {
      if (typeof row.identityHash !== "string" || !HASH.test(row.identityHash))
        continue;
      if (!candidates.has(row.identityHash)) {
        candidates.set(row.identityHash, {
          displayName:
            typeof row.displayName === "string" ? row.displayName : null,
          lastSeenAt:
            typeof row.lastSeenAt === "string" ? row.lastSeenAt : null,
        });
      }
    }
    const items = new Map<string, Record<string, unknown>>();
    for (const [identityHash, account] of candidates) {
      const grant = grants.find((entry) => entry.identityHash === identityHash);
      items.set(identityHash, {
        identityHash,
        displayName: account.displayName,
        lastSeenAt: account.lastSeenAt,
        status: grant?.status ?? "ungranted",
        revision: grant?.revision ?? 0,
        updatedAt: grant?.updatedAt ?? null,
        isCurrentAccount: identityHash === session.identityHash,
      });
    }
    for (const grant of grants) {
      if (
        typeof grant.identityHash !== "string" ||
        items.has(grant.identityHash)
      )
        continue;
      items.set(grant.identityHash, {
        identityHash: grant.identityHash,
        displayName: null,
        lastSeenAt: null,
        status: grant.status,
        revision: grant.revision,
        updatedAt: grant.updatedAt,
        isCurrentAccount: grant.identityHash === session.identityHash,
      });
    }
    return Response.json({ items: [...items.values()] }, { headers });
  });
}

export async function POST(request: Request): Promise<Response> {
  return runApiRoute(
    request,
    "admin.kidex-conductors",
    async (_request: Request, { requestId }: { requestId: string }) => {
      requireSameOriginJson(request);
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
        Object.keys(body).sort().join(",") !== "identityHash"
      )
        throw new HabiApiError("INVALID_INPUT");
      const identityHash = (body as { identityHash?: unknown }).identityHash;
      if (typeof identityHash !== "string" || !HASH.test(identityHash))
        throw new HabiApiError("INVALID_INPUT");
      const { db, session } = await context(request);
      const now = new Date();
      const grants = db.collection<{
        _id: string;
        identityHash: string;
        status: "active" | "revoked";
        revision: number;
        createdAt: string;
        createdByIdentityHash: string;
        updatedAt: string;
        updatedByIdentityHash: string;
        revokedAt: string | null;
        revokedByIdentityHash: string | null;
      }>("habi_kidex_conductor_grants");
      const timestamp = now.toISOString();
      const mongoSession = (await getMongoClient()).startSession();
      let revision = 0;
      let created = false;
      try {
        await mongoSession.withTransaction(
          async () => {
            const activeIdentitySession = await db
              .collection("habi_sso_owner_sessions")
              .findOne(
                {
                  identityHash,
                  expiresAt: { $gt: now },
                  revokedAt: null,
                },
                { session: mongoSession, projection: { _id: 1 } },
              );
            if (!activeIdentitySession) throw new HabiApiError("NOT_FOUND");
            const prior = await grants.findOne(
              { identityHash },
              { session: mongoSession },
            );
            if (prior?.status === "active") {
              revision = prior.revision;
              return;
            }
            revision = (prior?.revision ?? 0) + 1;
            if (!prior) {
              await grants.insertOne(
                {
                  _id: identityHash,
                  identityHash,
                  status: "active",
                  revision,
                  createdAt: timestamp,
                  createdByIdentityHash: session.identityHash,
                  updatedAt: timestamp,
                  updatedByIdentityHash: session.identityHash,
                  revokedAt: null,
                  revokedByIdentityHash: null,
                },
                { session: mongoSession },
              );
              created = true;
            } else {
              const changed = await grants.updateOne(
                { identityHash, status: "revoked", revision: prior.revision },
                {
                  $set: {
                    status: "active",
                    updatedAt: timestamp,
                    updatedByIdentityHash: session.identityHash,
                    revokedAt: null,
                    revokedByIdentityHash: null,
                  },
                  $inc: { revision: 1 },
                },
                { session: mongoSession },
              );
              if (changed.modifiedCount !== 1)
                throw new HabiApiError("REVISION_CONFLICT");
            }
            await recordKidexConductorGrantAudit(db, {
              tenantId: process.env.HG_TENANT_ID ?? "habi",
              actorIdentityHash: session.identityHash,
              targetIdentityHash: identityHash,
              action: "kidex.conductor.grant",
              revision,
              at: timestamp,
              requestId,
              session: mongoSession,
            });
          },
          { maxCommitTimeMS: 5_000 },
        );
      } catch (error) {
        if (
          error &&
          typeof error === "object" &&
          "code" in error &&
          error.code === "NOT_FOUND"
        ) {
          await recordKidexConductorGrantAudit(db, {
            tenantId: process.env.HG_TENANT_ID ?? "habi",
            actorIdentityHash: session.identityHash,
            targetIdentityHash: null,
            action: "kidex.conductor.grant.denied",
            revision: null,
            at: timestamp,
            requestId,
            outcome: "denied",
          }).catch(() => undefined);
        }
        if (
          error &&
          typeof error === "object" &&
          "code" in error &&
          error.code === 11000
        )
          throw new HabiApiError("REVISION_CONFLICT");
        throw error;
      } finally {
        await mongoSession.endSession();
      }
      return Response.json(
        { identityHash, status: "active", revision },
        { status: created ? 201 : 200, headers },
      );
    },
  );
}
