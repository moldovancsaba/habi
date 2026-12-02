import { runApiRoute } from "@/lib/api/route-boundary.mjs";
import { HabiApiError } from "@/lib/api/error-response.mjs";
import { authenticateSsoOwnerRequest } from "@/lib/auth/browser-sso-session.mjs";
import { getDatabase, getMongoClient } from "@/lib/database/mongo";
import {
  hasActiveKidexConductorGrant,
  requireKidexConductorGrantStore,
  requireKidexCapabilityStore,
  requireKidexSurveyTemplateStore,
} from "@/lib/kidex/authority.mjs";
import { requireKidexCapability } from "@/lib/workflows/kidex-capabilities.mjs";
import {
  createKidexSurvey,
  listKidexSurveyLibrary,
} from "@/lib/workflows/kidex-surveys.mjs";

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
  await requireKidexCapability(db, "conductor", "kidex_surveys");
  await requireKidexSurveyTemplateStore(db);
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
  return runApiRoute(request, "kidex.surveys", async () => {
    const { db } = await authorize(request);
    return Response.json(await listKidexSurveyLibrary({ db }), { headers });
  });
}

export async function POST(request: Request): Promise<Response> {
  return runApiRoute(
    request,
    "kidex.surveys",
    async (_request: Request, { requestId }: { requestId: string }) => {
      requireSameOriginJson(request);
      const { db, session } = await authorize(request);
      const result = await createKidexSurvey({
        request,
        db,
        client: await getMongoClient(),
        identityHash: session.identityHash,
        requestId,
      });
      return Response.json(result.item, { status: result.status, headers });
    },
  );
}

export async function OPTIONS(request: Request): Promise<Response> {
  return runApiRoute(
    request,
    "kidex.surveys",
    async () => new Response(null, { status: 204, headers }),
  );
}
