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
import { publishKidexSurvey } from "@/lib/workflows/kidex-surveys.mjs";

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
  await requireKidexCapability(db, "conductor", "kidex_review_publish");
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

export async function POST(
  request: Request,
  context: RouteContext<"/api/kidex/surveys/[id]/publish">,
): Promise<Response> {
  return runApiRoute(
    request,
    "kidex.surveys",
    async (_request: Request, { requestId }: { requestId: string }) => {
      requireSameOriginJson(request);
      const { db, session } = await authorize(request);
      const { id } = await context.params;
      const result = await publishKidexSurvey({
        request,
        db,
        client: await getMongoClient(),
        identityHash: session.identityHash,
        requestId,
        id,
      });
      return Response.json(result.item, {
        status: result.status,
        headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
      });
    },
  );
}
