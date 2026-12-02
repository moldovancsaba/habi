import { runApiRoute } from "@/lib/api/route-boundary.mjs";
import { HabiApiError } from "@/lib/api/error-response.mjs";
import { authenticateSsoOwnerRequest } from "@/lib/auth/browser-sso-session.mjs";
import { getDatabase, getMongoClient } from "@/lib/database/mongo";
import {
  hasActiveKidexConductorGrant,
  requireKidexConductorGrantStore,
  requireKidexCapabilityStore,
} from "@/lib/kidex/authority.mjs";
import { updateKidexCapability } from "@/lib/workflows/kidex-capabilities.mjs";

const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };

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

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/v1/conductor/capabilities/[role]/[functionId]">,
): Promise<Response> {
  return runApiRoute(
    request,
    "kidex.capabilities",
    async (_request: Request, { requestId }: { requestId: string }) => {
      requireSameOriginJson(request);
      const { role, functionId } = await context.params;
      const db = await getDatabase();
      const session = await authenticateSsoOwnerRequest(db, request, {
        hmacKey: process.env.HG_SESSION_HMAC_KEY ?? "",
      });
      if (!session) throw new HabiApiError("AUTHENTICATION_REQUIRED");
      await requireKidexConductorGrantStore(db);
      if (
        !(await hasActiveKidexConductorGrant(
          db.collection("habi_kidex_conductor_grants"),
          session.identityHash,
        ))
      )
        throw new HabiApiError("ACCESS_DENIED");
      await requireKidexCapabilityStore(db);
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        throw new HabiApiError("INVALID_INPUT");
      }
      return Response.json(
        await updateKidexCapability({
          db,
          client: await getMongoClient(),
          identityHash: session.identityHash,
          requestId,
          request,
          role,
          functionId,
          body,
        }),
        { headers },
      );
    },
  );
}

export async function OPTIONS(request: Request): Promise<Response> {
  return runApiRoute(
    request,
    "kidex.capabilities",
    async () => new Response(null, { status: 204, headers }),
  );
}
