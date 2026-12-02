import { runApiRoute } from "@/lib/api/route-boundary.mjs";
import { HabiApiError } from "@/lib/api/error-response.mjs";
import { authenticateSsoOwnerRequest } from "@/lib/auth/browser-sso-session.mjs";
import { getDatabase, getMongoClient } from "@/lib/database/mongo";
import {
  hasActiveKidexConductorGrant,
  requireKidexCapabilityStore,
  requireKidexConductorGrantStore,
  requireKidexCulturePulseStore,
} from "@/lib/kidex/authority.mjs";
import { requireKidexCapability } from "@/lib/workflows/kidex-capabilities.mjs";
import {
  closeCulturePulse,
  createCulturePulse,
  issueCulturePulseLinks,
  listCulturePulses,
} from "@/lib/kidex/culture-pulse.mjs";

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

async function authorize(request: Request) {
  const db = await getDatabase();
  const session = await authenticateSsoOwnerRequest(db, request, {
    hmacKey: process.env.HG_SESSION_HMAC_KEY ?? "",
  });
  if (!session) throw new HabiApiError("AUTHENTICATION_REQUIRED");
  await Promise.all([
    requireKidexConductorGrantStore(db),
    requireKidexCapabilityStore(db),
    requireKidexCulturePulseStore(db),
  ]);
  if (
    !(await hasActiveKidexConductorGrant(
      db.collection("habi_kidex_conductor_grants"),
      session.identityHash,
    ))
  )
    throw new HabiApiError("ACCESS_DENIED");
  await requireKidexCapability(db, "conductor", "culture_pulse");
  return { db, session };
}

export async function GET(request: Request): Promise<Response> {
  return runApiRoute(request, "kidex.culture-pulse", async () => {
    const { db } = await authorize(request);
    return Response.json(await listCulturePulses(db), { headers });
  });
}

export async function POST(request: Request): Promise<Response> {
  return runApiRoute(request, "kidex.culture-pulse", async () => {
    requireSameOriginJson(request);
    const { db, session } = await authorize(request);
    const body = await request.json().catch(() => null);
    if (body?.action === "create") {
      const result = await createCulturePulse({
        db,
        client: await getMongoClient(),
        identityHash: session.identityHash,
        input: body.input,
      });
      return Response.json(result, { status: 201, headers });
    }
    if (body?.action === "issue-links") {
      const result = await issueCulturePulseLinks({
        db,
        launchId: body.launchId,
        tokenCount: body.tokenCount,
      });
      return Response.json(result, { status: 201, headers });
    }
    if (body?.action === "close") {
      const item = await closeCulturePulse({
        db,
        identityHash: session.identityHash,
        launchId: body.launchId,
        expectedRevision: body.expectedRevision,
      });
      return Response.json({ item }, { headers });
    }
    throw new HabiApiError("INVALID_INPUT");
  });
}
