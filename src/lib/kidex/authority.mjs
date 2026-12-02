import { randomUUID } from "node:crypto";
import { HabiApiError } from "../api/error-response.mjs";
import { migrationChecksums } from "../database/migrations/checksums.mjs";

/** System-wide conductor role check. It never authorizes athlete data by itself. */
export async function hasActiveKidexConductorGrant(grants, identityHash) {
  if (!/^[a-f0-9]{64}$/.test(identityHash ?? "")) return false;
  const grant = await grants.findOne(
    { identityHash, status: "active" },
    { projection: { _id: 1 } },
  );
  return Boolean(grant);
}

/** Deny revocation when the target is the authenticated superadmin's own identity. */
export function isKidexConductorSelfRevocation(
  actorIdentityHash,
  targetIdentityHash,
) {
  return (
    /^[a-f0-9]{64}$/.test(actorIdentityHash ?? "") &&
    actorIdentityHash === targetIdentityHash
  );
}

/** Athlete-specific work also needs this exact coach-created assignment. */
export async function hasActiveKidexConductorAssignment(
  assignments,
  { identityHash, tenantId, athleteId, templateId, now = new Date() },
) {
  if (
    !/^[a-f0-9]{64}$/.test(identityHash ?? "") ||
    typeof tenantId !== "string" ||
    typeof athleteId !== "string" ||
    typeof templateId !== "string"
  )
    return false;
  const assignment = await assignments.findOne(
    {
      conductorIdentityHash: identityHash,
      tenantId,
      playerId: athleteId,
      templateId,
      status: "active",
      expiresAt: { $gt: now instanceof Date ? now.toISOString() : now },
      revokedAt: null,
    },
    { projection: { _id: 1 } },
  );
  return Boolean(assignment);
}

/** Check both authorization dimensions before any athlete-specific KIDEX read or write. */
export async function hasAssignedKidexConductorAccess(db, scope) {
  if (
    !(await hasActiveKidexConductorGrant(
      db.collection("habi_kidex_conductor_grants"),
      scope.identityHash,
    ))
  )
    return false;
  return hasActiveKidexConductorAssignment(
    db.collection("habi_kidex_conductor_assignments"),
    scope,
  );
}
export async function requireKidexConductorGrantStore(db) {
  const migration = migrationChecksums["023-kidex-conductor-grants"];
  const [applied, collection] = await Promise.all([
    db.collection("_habi_migrations").findOne({
      _id: "023-kidex-conductor-grants",
      checksum: migration?.checksum,
    }),
    db
      .listCollections(
        { name: "habi_kidex_conductor_grants" },
        { nameOnly: true },
      )
      .hasNext(),
  ]);
  if (!migration || !applied || !collection)
    throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
}

export async function requireKidexSurveyTemplateStore(db) {
  const [applied, collection] = await Promise.all([
    db.collection("_habi_migrations").findOne({
      _id: "024-kidex-survey-templates",
      checksum: migrationChecksums["024-kidex-survey-templates"]?.checksum,
    }),
    db
      .listCollections(
        { name: "habi_kidex_survey_templates" },
        { nameOnly: true },
      )
      .hasNext(),
  ]);
  if (!applied || !collection) throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
}

export async function requireKidexAssignmentStore(db) {
  await Promise.all([
    requireKidexConductorGrantStore(db),
    requireKidexSurveyTemplateStore(db),
  ]);
  const migration = migrationChecksums["026-kidex-assignment-expiration"];
  const [applied, assignments, attempts] = await Promise.all([
    db.collection("_habi_migrations").findOne({
      _id: "026-kidex-assignment-expiration",
      checksum: migration?.checksum,
    }),
    db
      .listCollections(
        { name: "habi_kidex_conductor_assignments" },
        { nameOnly: true },
      )
      .hasNext(),
    db
      .listCollections({ name: "habi_kidex_attempts" }, { nameOnly: true })
      .hasNext(),
  ]);
  if (!migration || !applied || !assignments || !attempts)
    throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
}

export async function requireKidexCapabilityStore(db) {
  const migration = migrationChecksums["027-kidex-capabilities"];
  const [applied, collection] = await Promise.all([
    db.collection("_habi_migrations").findOne({
      _id: "027-kidex-capabilities",
      checksum: migration?.checksum,
    }),
    db
      .listCollections({ name: "habi_kidex_capabilities" }, { nameOnly: true })
      .hasNext(),
  ]);
  if (!migration || !applied || !collection)
    throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
}

export async function requireKidexCulturePulseStore(db) {
  const migration = migrationChecksums["028-kidex-culture-pulse"];
  const [applied, pulses, tokens] = await Promise.all([
    db.collection("_habi_migrations").findOne({
      _id: "028-kidex-culture-pulse",
      checksum: migration?.checksum,
    }),
    db
      .listCollections(
        { name: "habi_kidex_culture_pulses" },
        { nameOnly: true },
      )
      .hasNext(),
    db
      .listCollections(
        { name: "habi_kidex_culture_pulse_tokens" },
        { nameOnly: true },
      )
      .hasNext(),
  ]);
  if (!migration || !applied || !pulses || !tokens)
    throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
}

/**
 * @param {import("mongodb").Db} db
 * @param {{tenantId: string, actorIdentityHash: string, targetIdentityHash: string|null, action: string, revision: number|null, at: string, requestId: string, outcome?: "allowed"|"denied"|"failed", session?: import("mongodb").ClientSession}} options
 */
export async function recordKidexConductorGrantAudit(
  db,
  {
    tenantId,
    actorIdentityHash,
    targetIdentityHash,
    action,
    revision,
    at,
    requestId,
    outcome = "allowed",
    session = undefined,
  },
) {
  const tenant = await db
    .collection("tenants")
    .findOne(
      { id: tenantId, tenantId, status: "active" },
      { session, projection: { retentionPolicyId: 1 } },
    );
  if (!tenant?.retentionPolicyId)
    throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
  const event = {
    id: randomUUID(),
    tenantId,
    schemaVersion: 2,
    revision: 1,
    createdAt: at,
    updatedAt: at,
    retentionPolicyId: tenant.retentionPolicyId,
    actorOrClientId: actorIdentityHash,
    action,
    resourceRef:
      targetIdentityHash && Number.isSafeInteger(revision) && revision > 0
        ? { id: targetIdentityHash, revision }
        : null,
    requestId,
    outcome,
    occurredAt: at,
  };
  await db.collection("audit").insertOne(event, { session });
}
