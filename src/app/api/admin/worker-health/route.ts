import { runApiRoute } from "@/lib/api/route-boundary.mjs";
import { HabiApiError } from "@/lib/api/error-response.mjs";
import { authenticateSsoOwnerRequest } from "@/lib/auth/browser-sso-session.mjs";
import { hasSuperadminPermission } from "@/lib/auth/admin-permission.mjs";
import { getDatabase } from "@/lib/database/mongo";
import { readWorkerServiceHealth } from "@/lib/workflows/worker-service.mjs";

export async function GET(request: Request): Promise<Response> {
  return runApiRoute(request, "admin.worker-health", async () => {
    const hmacKey = process.env.HG_SESSION_HMAC_KEY ?? "";
    const db = await getDatabase();
    const session = await authenticateSsoOwnerRequest(db, request, { hmacKey });
    if (!session) throw new HabiApiError("AUTHENTICATION_REQUIRED");
    if (!hasSuperadminPermission(request, session, hmacKey))
      throw new HabiApiError("ACCESS_DENIED");
    return Response.json(await readWorkerServiceHealth({ db }), {
      headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
    });
  });
}
