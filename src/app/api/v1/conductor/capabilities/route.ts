import { runApiRoute } from "@/lib/api/route-boundary.mjs";
import { HabiApiError } from "@/lib/api/error-response.mjs";
import { authenticateSsoOwnerRequest } from "@/lib/auth/browser-sso-session.mjs";
import { getDatabase } from "@/lib/database/mongo";
import {
  hasActiveKidexConductorGrant,
  requireKidexConductorGrantStore,
  requireKidexCapabilityStore,
} from "@/lib/kidex/authority.mjs";
import { listKidexCapabilities } from "@/lib/workflows/kidex-capabilities.mjs";

const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };

async function authorize(request: Request) {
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
  return db;
}

export async function GET(request: Request): Promise<Response> {
  return runApiRoute(request, "kidex.capabilities", async () => {
    const db = await authorize(request);
    return Response.json(await listKidexCapabilities({ db }), { headers });
  });
}

export async function OPTIONS(request: Request): Promise<Response> {
  return runApiRoute(
    request,
    "kidex.capabilities",
    async () => new Response(null, { status: 204, headers }),
  );
}
