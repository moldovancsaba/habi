import { HabiApiError } from "../api/error-response.mjs";
import { authenticateSsoOwnerRequest } from "../auth/browser-sso-session.mjs";
import { getDatabase } from "../database/mongo";
import {
  hasActiveKidexConductorGrant,
  requireKidexConductorGrantStore,
  requireKidexCapabilityStore,
  requireKidexSurveyTemplateStore,
} from "./authority.mjs";
import { requireKidexCapability } from "../workflows/kidex-capabilities.mjs";

export async function authorizeKidexConductorRequest(
  request,
  capability = "kidex_surveys",
) {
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
  await requireKidexCapability(db, "conductor", capability);
  await requireKidexSurveyTemplateStore(db);
  return { db, session };
}

export function requireKidexSameOriginJson(request) {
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
