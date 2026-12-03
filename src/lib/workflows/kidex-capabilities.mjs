import { randomUUID } from "node:crypto";
import { HabiApiError } from "../api/error-response.mjs";
import { hashRequestBody } from "../database/idempotent-command.mjs";
import { validateContractDocument } from "../database/contract-validation.mjs";

const COLLECTION = "habi_kidex_capabilities";
const SYSTEM_ACTOR =
  "0000000000000000000000000000000000000000000000000000000000000000";
const ALLOWED = new Set([
  "player.daily_routines",
  "player.check_ins",
  "player.ai_coach",
  "player.kidex_results",
  "parent.observations",
  "parent.ai_coach",
  "parent.kidex_results",
  "coach.workspace",
  "coach.ai_coach",
  "coach.kidex_assignments",
  "coach.kidex_results",
  "conductor.kidex_surveys",
  "conductor.kidex_assessments",
  "conductor.kidex_review_publish",
  "conductor.culture_pulse",
]);
const LEGACY_DEFAULTS = new Set([
  "player.daily_routines",
  "player.check_ins",
  "player.ai_coach",
  "parent.observations",
  "parent.ai_coach",
  "coach.workspace",
  "coach.ai_coach",
]);

function parseCapability(role, functionId) {
  const key = `${role}.${functionId}`;
  if (!ALLOWED.has(key)) throw new HabiApiError("INVALID_INPUT");
  return { key, role, functionId };
}

async function updatedByLabel(db, identityHash) {
  if (identityHash === SYSTEM_ACTOR) return "Rendszer-alapértelmezés";
  const now = new Date();
  const match = await db
    .collection("habi_sso_owner_sessions")
    .findOne(
      { identityHash, revokedAt: null, expiresAt: { $gt: now } },
      { projection: { displayName: 1 } },
    );
  const label =
    typeof match?.displayName === "string" ? match.displayName.trim() : "";
  return label || "KIDEX Conductor";
}

function dto(setting, updatedBy) {
  return {
    role: setting.role,
    functionId: setting.functionId,
    enabled: setting.enabled,
    revision: setting.revision,
    updatedAt: setting.updatedAt,
    updatedBy,
  };
}

export async function listKidexCapabilities({ db }) {
  const settings = await db
    .collection(COLLECTION)
    .find({})
    .sort({ role: 1, functionId: 1 })
    .toArray();
  if (settings.length !== ALLOWED.size)
    throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
  const items = await Promise.all(
    settings.map(async (setting) =>
      dto(setting, await updatedByLabel(db, setting.updatedByIdentityHash)),
    ),
  );
  return {
    revision: settings.reduce((sum, { revision }) => sum + revision, 0),
    items,
  };
}

async function retentionPolicyId(db, session) {
  const tenant = await db
    .collection("tenants")
    .findOne(
      { id: "habi", tenantId: "habi", status: "active" },
      { session, projection: { retentionPolicyId: 1 } },
    );
  if (!tenant?.retentionPolicyId)
    throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
  return tenant.retentionPolicyId;
}

async function recordCapabilityAudit(
  db,
  { session, identityHash, role, functionId, revision, requestId, at },
) {
  const retention = await retentionPolicyId(db, session);
  const event = {
    id: randomUUID(),
    tenantId: "habi",
    schemaVersion: 2,
    revision: 1,
    createdAt: at,
    updatedAt: at,
    retentionPolicyId: retention,
    actorOrClientId: identityHash,
    action: "kidex.capability.update",
    resourceRef: { id: `${role}-${functionId}`, revision },
    requestId,
    outcome: "allowed",
    occurredAt: at,
  };
  validateContractDocument("audit", event);
  await db.collection("audit").insertOne(event, { session });
}

export async function updateKidexCapability({
  db,
  client,
  identityHash,
  requestId,
  request,
  role,
  functionId,
  body,
}) {
  const capability = parseCapability(role, functionId);
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).sort().join(",") !== "enabled,expectedRevision" ||
    typeof body.enabled !== "boolean" ||
    !Number.isSafeInteger(body.expectedRevision) ||
    body.expectedRevision < 1
  )
    throw new HabiApiError("INVALID_INPUT");
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(key))
    throw new HabiApiError("INVALID_INPUT");

  const method = "PATCH";
  const path = `/api/v1/conductor/capabilities/${role}/${functionId}`;
  const bodyHash = hashRequestBody(body);
  const scope = {
    tenantId: "habi",
    actorOrClientId: identityHash,
    method,
    path,
    key,
  };
  const receivedAt = new Date();
  const session = client.startSession();
  let failureStage = "capability.transaction";
  try {
    let updated;
    try {
      await session.withTransaction(
        async () => {
          const receipts = db.collection("idempotency");
          const existing = await receipts.findOne(scope, { session });
          if (existing) {
            const expiresAt = new Date(existing.expiresAt);
            if (!Number.isFinite(expiresAt.getTime()))
              throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
            if (expiresAt > receivedAt) {
              if (existing.bodyHash !== bodyHash)
                throw new HabiApiError("IDEMPOTENCY_CONFLICT");
              updated = await db
                .collection(COLLECTION)
                .findOne({ _id: capability.key }, { session });
              return;
            }
            await receipts.deleteOne({ _id: existing._id }, { session });
          }
          const settings = db.collection(COLLECTION);
          failureStage = "capability.read";
          const prior = await settings.findOne(
            { _id: capability.key },
            { session },
          );
          if (!prior) throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
          if (prior.revision !== body.expectedRevision)
            throw new HabiApiError("REVISION_CONFLICT");
          const at = new Date().toISOString();
          failureStage = "capability.update";
          const result = await settings.findOneAndUpdate(
            { _id: capability.key, revision: body.expectedRevision },
            {
              $set: {
                enabled: body.enabled,
                revision: body.expectedRevision + 1,
                updatedAt: at,
                updatedByIdentityHash: identityHash,
              },
            },
            { session, returnDocument: "after" },
          );
          updated = result?.value ?? result;
          if (!updated || updated.revision !== body.expectedRevision + 1)
            throw new HabiApiError("REVISION_CONFLICT");

          failureStage = "capability.audit";
          await recordCapabilityAudit(db, {
            session,
            identityHash,
            role,
            functionId,
            revision: updated.revision,
            requestId,
            at,
          });
          failureStage = "capability.idempotency";
          const retention = await retentionPolicyId(db, session);
          const receipt = {
            id: randomUUID(),
            tenantId: "habi",
            schemaVersion: 2,
            revision: 1,
            createdAt: at,
            updatedAt: at,
            retentionPolicyId: retention,
            ...scope,
            bodyHash,
            responseStatus: 200,
            resultRef: {
              id: `${role}-${functionId}`,
              revision: updated.revision,
            },
            expiresAt: new Date(receivedAt.getTime() + 24 * 60 * 60 * 1000),
          };
          validateContractDocument("idempotency", receipt);
          await receipts.insertOne(receipt, { session });
        },
        {
          readConcern: { level: "snapshot" },
          writeConcern: { w: "majority" },
          readPreference: "primary",
        },
      );
    } catch (error) {
      if (error?.code !== 11000) throw error;
      const receipt = await db.collection("idempotency").findOne(scope);
      if (!receipt || new Date(receipt.expiresAt) <= receivedAt)
        throw new HabiApiError("REVISION_CONFLICT");
      if (receipt.bodyHash !== bodyHash)
        throw new HabiApiError("IDEMPOTENCY_CONFLICT");
      updated = await db
        .collection(COLLECTION)
        .findOne({ _id: capability.key });
    }
    if (!updated) throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
    return dto(
      updated,
      await updatedByLabel(db, updated.updatedByIdentityHash),
    );
  } catch (error) {
    // Keep diagnostics useful while ensuring logs never include document data.
    if (error && typeof error === "object" && error.code === 121)
      error.failureStage = failureStage;
    throw error;
  } finally {
    await session.endSession();
  }
}

export async function requireKidexCapability(db, role, functionId) {
  const capability = parseCapability(role, functionId);
  let setting;
  try {
    setting = await db.collection(COLLECTION).findOne({ _id: capability.key });
  } catch {
    // Keep established Habi routes usable if the optional KIDEX registry is unavailable.
    if (LEGACY_DEFAULTS.has(capability.key)) return;
    throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
  }
  if (!setting) {
    // Missing legacy keys preserve their pre-registry availability. KIDEX keys fail closed.
    if (LEGACY_DEFAULTS.has(capability.key)) return;
    throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
  }
  if (!setting.enabled) throw new HabiApiError("CAPABILITY_DISABLED");
}
