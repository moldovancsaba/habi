import { randomBytes } from "node:crypto";
import { HabiApiError } from "../api/error-response.mjs";
import { runIdempotentCommand } from "../database/idempotent-command.mjs";
import { validateContractDocument } from "../database/contract-validation.mjs";
import { requireApprovedKidexPolicies } from "../kidex/authority.mjs";

const invalid = () => {
  throw new HabiApiError("INVALID_INPUT");
};
const ID = /^[a-f0-9]{48}$/;
const HASH = /^[a-f0-9]{64}$/;

async function coachMayAssign(db, principal, playerId, session) {
  if (principal.role !== "coach") throw new HabiApiError("ACCESS_DENIED");
  const opts = session ? { session } : undefined;
  const [player, actor, membership] = await Promise.all([
    db
      .collection("players")
      .findOne({ tenantId: principal.tenantId, id: playerId }, opts),
    db
      .collection("actors")
      .findOne({ id: principal.actorId, status: "active" }, opts),
    db.collection("memberships").findOne(
      {
        tenantId: principal.tenantId,
        actorId: principal.actorId,
        role: "coach",
        status: "active",
        $or: [{ playerId }, { playerId: null }],
        $and: [
          {
            $or: [
              { expiresAt: null },
              { expiresAt: { $gt: new Date().toISOString() } },
            ],
          },
        ],
      },
      opts,
    ),
  ]);
  if (!player || !actor || !membership) throw new HabiApiError("NOT_FOUND");
}
function assignmentDto(item, now = new Date(), conductorLabel = null) {
  const status =
    item.status === "active" &&
    item.expiresAt !== null &&
    Date.parse(item.expiresAt) <= now.getTime()
      ? "expired"
      : item.status;
  return {
    id: item.id,
    tenantId: item.tenantId,
    playerId: item.playerId,
    templateId: item.templateId,
    templateVersion: item.templateVersion,
    conductorIdentityHash: item.conductorIdentityHash,
    conductorLabel,
    status,
    revision: item.revision,
    createdAt: item.createdAt,
    expiresAt: item.expiresAt,
    revokedAt: item.revokedAt,
  };
}
async function recordAudit(
  db,
  principal,
  id,
  revision,
  requestId,
  action,
  at,
  session,
) {
  const audit = {
    id: randomBytes(24).toString("hex"),
    tenantId: principal.tenantId,
    schemaVersion: 2,
    revision: 1,
    createdAt: at,
    updatedAt: at,
    retentionPolicyId: principal.retentionPolicyId,
    actorOrClientId: principal.actorId,
    action,
    resourceRef: { id, revision },
    requestId,
    outcome: "allowed",
    occurredAt: at,
  };
  validateContractDocument("audit", audit);
  await db.collection("audit").insertOne(audit, { session });
}

export async function listCoachKidexAssignmentOptions({
  db,
  principal,
  playerId,
}) {
  await coachMayAssign(db, principal, playerId);
  const [templates, grants, sessions, assignments] = await Promise.all([
    db
      .collection("habi_kidex_survey_templates")
      .find({ tenantId: "habi", status: "published" })
      .sort({ updatedAt: -1 })
      .limit(100)
      .toArray(),
    db
      .collection("habi_kidex_conductor_grants")
      .find({ status: "active" })
      .sort({ updatedAt: -1 })
      .limit(100)
      .toArray(),
    db
      .collection("habi_sso_owner_sessions")
      .find({
        expiresAt: { $gt: new Date() },
        revokedAt: null,
        displayName: { $type: "string", $regex: "\\S" },
      })
      .sort({ lastSeenAt: -1 })
      .limit(500)
      .project({ _id: 0, identityHash: 1, displayName: 1 })
      .toArray(),
    db
      .collection("habi_kidex_conductor_assignments")
      .find({ tenantId: principal.tenantId, playerId })
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray(),
  ]);
  // Only a live, verified SSO display name is suitable for the coach's recipient picker.
  // Names remain session-derived; do not copy personal labels into assignment records.
  const namesByIdentity = new Map();
  for (const session of sessions) {
    const name =
      typeof session.displayName === "string"
        ? session.displayName.trim().replace(/\s+/gu, " ").slice(0, 100)
        : "";
    if (name && !namesByIdentity.has(session.identityHash))
      namesByIdentity.set(session.identityHash, name);
  }
  const identitiesByName = new Map();
  for (const grant of grants) {
    const label = namesByIdentity.get(grant.identityHash);
    if (!label) continue;
    const key = label.normalize("NFKC").toLocaleLowerCase("hu-HU");
    identitiesByName.set(key, (identitiesByName.get(key) ?? 0) + 1);
  }
  const conductors = grants.flatMap((grant) => {
    const label = namesByIdentity.get(grant.identityHash);
    if (
      !label ||
      identitiesByName.get(
        label.normalize("NFKC").toLocaleLowerCase("hu-HU"),
      ) !== 1
    )
      return [];
    return [{ identityHash: grant.identityHash, label }];
  });
  // Duplicate or missing names are ambiguous; fail closed and direct the owner to #639.
  const conductorLabelsRequired = grants.length - conductors.length;
  return {
    templates: templates.flatMap((template) =>
      template.publishedVersions.map((version) => ({
        templateId: template.id,
        version: version.version,
        title: version.content.title,
        itemCount: version.content.items.length,
      })),
    ),
    conductors,
    conductorLabelsRequired,
    assignments: assignments.map((item) => ({
      ...assignmentDto(item),
      conductorLabel: namesByIdentity.get(item.conductorIdentityHash) ?? null,
    })),
  };
}

export async function createCoachKidexAssignment({
  request,
  client,
  db,
  principal,
  playerId,
  requestId,
  now = new Date(),
}) {
  let input;
  try {
    input = await request.json();
  } catch {
    invalid();
  }
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).some(
      (key) =>
        ![
          "conductorIdentityHash",
          "templateId",
          "templateVersion",
          "expiresAt",
        ].includes(key),
    )
  )
    invalid();
  if (
    !HASH.test(input.conductorIdentityHash ?? "") ||
    !ID.test(input.templateId ?? "") ||
    !Number.isSafeInteger(input.templateVersion) ||
    input.templateVersion < 1
  )
    invalid();
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(key)) invalid();
  const expiresAt =
    input.expiresAt === undefined
      ? new Date(now.getTime() + 90 * 86400000).toISOString()
      : input.expiresAt;
  if (
    typeof expiresAt !== "string" ||
    !Number.isFinite(Date.parse(expiresAt)) ||
    Date.parse(expiresAt) <= now.getTime() ||
    Date.parse(expiresAt) > now.getTime() + 180 * 86400000
  )
    invalid();
  const receipt = await runIdempotentCommand({
    client,
    db,
    tenantId: principal.tenantId,
    retentionPolicyId: principal.retentionPolicyId,
    actorOrClientId: principal.actorId,
    actorRole: principal.role,
    activityPlayerId: playerId,
    method: request.method,
    path: new URL(request.url).pathname,
    key,
    body: { ...input, expiresAt },
    now: () => now,
    async execute({ db: tx, session }) {
      await coachMayAssign(tx, principal, playerId, session);
      await requireApprovedKidexPolicies(tx, principal.tenantId, session);
      const [grant, targetSession, template] = await Promise.all([
        tx
          .collection("habi_kidex_conductor_grants")
          .findOne(
            { identityHash: input.conductorIdentityHash, status: "active" },
            { session },
          ),
        tx.collection("habi_sso_owner_sessions").findOne(
          {
            identityHash: input.conductorIdentityHash,
            expiresAt: { $gt: now },
            revokedAt: null,
            displayName: { $type: "string", $regex: "\\S" },
          },
          { session, projection: { displayName: 1 } },
        ),
        tx
          .collection("habi_kidex_survey_templates")
          .findOne(
            { tenantId: "habi", id: input.templateId, status: "published" },
            { session },
          ),
      ]);
      const version = template?.publishedVersions.find(
        (candidate) => candidate.version === input.templateVersion,
      );
      if (!grant || !targetSession || !version)
        throw new HabiApiError("NOT_FOUND");
      const activeGrantHashes = await tx
        .collection("habi_kidex_conductor_grants")
        .find({ status: "active" })
        .project({ _id: 0, identityHash: 1 })
        .limit(500)
        .toArray();
      const activeSessions = await tx
        .collection("habi_sso_owner_sessions")
        .find({
          identityHash: {
            $in: activeGrantHashes.map((entry) => entry.identityHash),
          },
          expiresAt: { $gt: now },
          revokedAt: null,
          displayName: { $type: "string", $regex: "\\S" },
        })
        .project({ _id: 0, identityHash: 1, displayName: 1 })
        .limit(500)
        .toArray();
      const targetLabel = targetSession.displayName
        .trim()
        .replace(/\s+/gu, " ")
        .normalize("NFKC")
        .toLocaleLowerCase("hu-HU");
      const sameNameCount = new Set(
        activeSessions
          .filter(
            (entry) =>
              entry.displayName
                .trim()
                .replace(/\s+/gu, " ")
                .normalize("NFKC")
                .toLocaleLowerCase("hu-HU") === targetLabel,
          )
          .map((entry) => entry.identityHash),
      ).size;
      if (sameNameCount !== 1) throw new HabiApiError("NOT_FOUND");
      const at = now.toISOString();
      const assignments = tx.collection("habi_kidex_conductor_assignments");
      const expired = await assignments
        .find(
          {
            tenantId: principal.tenantId,
            playerId,
            templateId: input.templateId,
            templateVersion: input.templateVersion,
            status: "active",
            expiresAt: { $lte: at },
          },
          { session },
        )
        .toArray();
      for (const prior of expired) {
        const revision = prior.revision + 1;
        const result = await assignments.updateOne(
          { id: prior.id, revision: prior.revision, status: "active" },
          { $set: { status: "expired", updatedAt: at, revision } },
          { session },
        );
        if (result.modifiedCount !== 1)
          throw new HabiApiError("REVISION_CONFLICT");
        await recordAudit(
          tx,
          principal,
          prior.id,
          revision,
          requestId,
          "kidex.assignment.expire",
          at,
          session,
        );
      }
      const prior = await tx
        .collection("habi_kidex_conductor_assignments")
        .findOne(
          {
            tenantId: principal.tenantId,
            playerId,
            templateId: input.templateId,
            templateVersion: input.templateVersion,
            status: "active",
          },
          { session },
        );
      if (prior) throw new HabiApiError("REVISION_CONFLICT");
      const id = randomBytes(24).toString("hex");
      const assignment = {
        _id: id,
        id,
        tenantId: principal.tenantId,
        playerId,
        templateId: input.templateId,
        templateVersion: input.templateVersion,
        conductorIdentityHash: input.conductorIdentityHash,
        coachActorId: principal.actorId,
        status: "active",
        revision: 1,
        createdAt: at,
        updatedAt: at,
        expiresAt,
        revokedAt: null,
        retentionPolicyId: principal.retentionPolicyId,
      };
      validateContractDocument("habi_kidex_conductor_assignments", assignment);
      await tx
        .collection("habi_kidex_conductor_assignments")
        .insertOne(assignment, { session });
      await recordAudit(
        tx,
        principal,
        id,
        1,
        requestId,
        "kidex.assignment.create",
        at,
        session,
      );
      return { status: 201, resultRef: { id, revision: 1 } };
    },
  });
  const item = await db.collection("habi_kidex_conductor_assignments").findOne({
    tenantId: principal.tenantId,
    playerId,
    id: receipt.resultRef.id,
  });
  if (!item) throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
  const targetSession = await db.collection("habi_sso_owner_sessions").findOne(
    {
      identityHash: item.conductorIdentityHash,
      expiresAt: { $gt: now },
      revokedAt: null,
      displayName: { $type: "string", $regex: "\\S" },
    },
    { projection: { displayName: 1 } },
  );
  return {
    status: receipt.status,
    item: assignmentDto(
      item,
      now,
      targetSession?.displayName?.trim().replace(/\s+/gu, " ").slice(0, 100) ??
        null,
    ),
    replayed: receipt.replayed,
  };
}

export async function revokeCoachKidexAssignment({
  request,
  client,
  db,
  principal,
  playerId,
  assignmentId,
  requestId,
  now = new Date(),
}) {
  let input;
  try {
    input = await request.json();
  } catch {
    invalid();
  }
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).join(",") !== "expectedRevision" ||
    !Number.isSafeInteger(input.expectedRevision) ||
    input.expectedRevision < 1
  )
    invalid();
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(key)) invalid();
  await coachMayAssign(db, principal, playerId);
  const receipt = await runIdempotentCommand({
    client,
    db,
    tenantId: principal.tenantId,
    retentionPolicyId: principal.retentionPolicyId,
    actorOrClientId: principal.actorId,
    actorRole: principal.role,
    activityPlayerId: playerId,
    method: request.method,
    path: new URL(request.url).pathname,
    key,
    body: input,
    now: () => now,
    async execute({ db: tx, session }) {
      await coachMayAssign(tx, principal, playerId, session);
      const collection = tx.collection("habi_kidex_conductor_assignments");
      const prior = await collection.findOne(
        {
          id: assignmentId,
          tenantId: principal.tenantId,
          playerId,
          status: "active",
        },
        { session },
      );
      if (!prior || prior.revision !== input.expectedRevision)
        throw new HabiApiError(prior ? "REVISION_CONFLICT" : "NOT_FOUND");
      const at = now.toISOString();
      const revision = prior.revision + 1;
      const result = await collection.updateOne(
        { id: assignmentId, revision: prior.revision, status: "active" },
        { $set: { status: "revoked", revokedAt: at, updatedAt: at, revision } },
        { session },
      );
      if (result.modifiedCount !== 1)
        throw new HabiApiError("REVISION_CONFLICT");
      await recordAudit(
        tx,
        principal,
        assignmentId,
        revision,
        requestId,
        "kidex.assignment.revoke",
        at,
        session,
      );
      return { status: 200, resultRef: { id: assignmentId, revision } };
    },
  });
  const item = await db
    .collection("habi_kidex_conductor_assignments")
    .findOne({ id: assignmentId, tenantId: principal.tenantId, playerId });
  if (!item) throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
  return {
    status: receipt.status,
    item: assignmentDto(item, now),
    replayed: receipt.replayed,
  };
}
