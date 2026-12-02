import { runApiRoute } from "@/lib/api/route-boundary.mjs";
import { HabiApiError } from "@/lib/api/error-response.mjs";
import { authenticateSsoOwnerRequest } from "@/lib/auth/browser-sso-session.mjs";
import { adminPermissionLevel } from "@/lib/auth/admin-permission.mjs";
import { getDatabase } from "@/lib/database/mongo";
import {
  hasActiveKidexConductorGrant,
  requireKidexConductorGrantStore,
} from "@/lib/kidex/authority.mjs";

const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };

export async function GET(request: Request): Promise<Response> {
  return runApiRoute(request, "kidex.access", async () => {
    const hmacKey = process.env.HG_SESSION_HMAC_KEY ?? "";
    const db = await getDatabase();
    const session = await authenticateSsoOwnerRequest(db, request, {
      hmacKey,
    });
    if (!session) throw new HabiApiError("AUTHENTICATION_REQUIRED");
    await requireKidexConductorGrantStore(db);
    const conductorActive = await hasActiveKidexConductorGrant(
      db.collection("habi_kidex_conductor_grants"),
      session.identityHash,
    );
    return Response.json(
      {
        conductorActive,
        adminPermission: adminPermissionLevel(request, session, hmacKey),
      },
      { headers },
    );
  });
}
