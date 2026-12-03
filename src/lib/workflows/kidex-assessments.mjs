import { randomBytes } from "node:crypto";
import { HabiApiError } from "../api/error-response.mjs";
import { scoreKidexResult as score } from "../kidex/scoring.mjs";
import { createKidexResultSnapshot } from "../kidex/quality.mjs";
import { digestKidexSurveyContent } from "../kidex/survey-content.mjs";
import { runIdempotentCommand } from "../database/idempotent-command.mjs";
import { validateContractDocument } from "../database/contract-validation.mjs";
import {
  hasAssignedKidexConductorAccess,
  requireApprovedKidexPolicies,
} from "../kidex/authority.mjs";

const invalid = () => {
  throw new HabiApiError("INVALID_INPUT");
};
const ID = /^[a-f0-9]{48}$/;
function itemValueValid(item, value) {
  if (item.type === "rating")
    return (
      Number.isSafeInteger(value) && value >= item.min && value <= item.max
    );
  if (item.type === "single_choice")
    return typeof value === "string" && item.options.includes(value);
  if (item.type === "multi_choice")
    return (
      Array.isArray(value) &&
      value.length > 0 &&
      value.length <= item.options.length &&
      new Set(value).size === value.length &&
      value.every((entry) => item.options.includes(entry))
    );
  if (item.type === "short_text")
    return (
      typeof value === "string" &&
      value.trim().length > 0 &&
      value.length <= item.maxLength
    );
  return false;
}
async function activeAssignment(
  db,
  identityHash,
  assignmentId,
  now = new Date(),
  session,
) {
  if (!ID.test(assignmentId ?? "")) throw new HabiApiError("NOT_FOUND");
  const assignment = await db
    .collection("habi_kidex_conductor_assignments")
    .findOne(
      {
        id: assignmentId,
        status: "active",
        expiresAt: { $gt: now.toISOString() },
        revokedAt: null,
      },
      session ? { session } : undefined,
    );
  if (
    !assignment ||
    !(await hasAssignedKidexConductorAccess(db, {
      identityHash,
      tenantId: assignment.tenantId,
      athleteId: assignment.playerId,
      templateId: assignment.templateId,
      now,
    }))
  )
    throw new HabiApiError("NOT_FOUND");
  await requireApprovedKidexPolicies(db, assignment.tenantId, session);
  return assignment;
}
async function publishedContent(db, assignment, session) {
  const template = await db
    .collection("habi_kidex_survey_templates")
    .findOne(
      { tenantId: "habi", id: assignment.templateId },
      session ? { session } : undefined,
    );
  const version = template?.publishedVersions.find(
    (candidate) => candidate.version === assignment.templateVersion,
  );
  if (!version) throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
  return version.content;
}
function attemptDto(attempt) {
  return {
    id: attempt.id,
    assignmentId: attempt.assignmentId,
    revision: attempt.revision,
    status: attempt.status,
    answers: attempt.answers,
    createdAt: attempt.createdAt,
    updatedAt: attempt.updatedAt,
    completedAt: attempt.completedAt,
    resultStatus: attempt.resultStatus,
    reviewedAt: attempt.reviewedAt,
    publishedAt: attempt.publishedAt,
    resultSnapshot: attempt.resultSnapshot ?? null,
  };
}
async function audit(
  db,
  { identityHash, tenantId, retentionPolicyId },
  id,
  revision,
  requestId,
  action,
  at,
  session,
) {
  const doc = {
    id: randomBytes(24).toString("hex"),
    tenantId,
    schemaVersion: 2,
    revision: 1,
    createdAt: at,
    updatedAt: at,
    retentionPolicyId,
    actorOrClientId: identityHash,
    action,
    resourceRef: { id, revision },
    requestId,
    outcome: "allowed",
    occurredAt: at,
  };
  validateContractDocument("audit", doc);
  await db.collection("audit").insertOne(doc, { session });
}

async function recordResultLifecycleEvent(
  db,
  attempt,
  {
    actorIdentityHash,
    action,
    revision,
    occurredAt,
    rationale = null,
    visibility = "private",
  },
  session,
) {
  const id = randomBytes(24).toString("hex");
  await db.collection("habi_kidex_result_events").insertOne(
    {
      _id: id,
      id,
      tenantId: attempt.tenantId,
      resultId: attempt.id,
      revision,
      actorIdentityHash,
      action,
      rationale,
      occurredAt,
      visibility,
      retentionPolicyId: attempt.retentionPolicyId,
    },
    { session },
  );
}

export async function listAssignedKidexAssessments({
  db,
  identityHash,
  now = new Date(),
}) {
  if (!/^[a-f0-9]{64}$/.test(identityHash ?? ""))
    throw new HabiApiError("ACCESS_DENIED");
  const assignments = await db
    .collection("habi_kidex_conductor_assignments")
    .find({
      conductorIdentityHash: identityHash,
      status: "active",
      expiresAt: { $gt: now.toISOString() },
      revokedAt: null,
    })
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray();
  const items = [];
  for (const assignment of assignments) {
    if (
      !(await hasAssignedKidexConductorAccess(db, {
        identityHash,
        tenantId: assignment.tenantId,
        athleteId: assignment.playerId,
        templateId: assignment.templateId,
        now,
      }))
    )
      continue;
    await requireApprovedKidexPolicies(db, assignment.tenantId);
    const [player, content, attempts] = await Promise.all([
      db
        .collection("players")
        .findOne(
          { tenantId: assignment.tenantId, id: assignment.playerId },
          { projection: { displayName: 1 } },
        ),
      publishedContent(db, assignment),
      db
        .collection("habi_kidex_attempts")
        .find({
          assignmentId: assignment.id,
          conductorIdentityHash: identityHash,
        })
        .sort({ createdAt: -1 })
        .limit(5)
        .toArray(),
    ]);
    if (!player) continue;
    items.push({
      assignment: {
        id: assignment.id,
        playerId: assignment.playerId,
        playerLabel: player.displayName ?? "Sportoló",
        templateId: assignment.templateId,
        templateVersion: assignment.templateVersion,
        expiresAt: assignment.expiresAt,
      },
      survey: {
        title: content.title,
        description: content.description,
        items: content.items,
        sections: content.sections,
      },
      latestAttempt: attempts[0] ? attemptDto(attempts[0]) : null,
    });
  }
  return { items };
}

export async function startAssignedKidexAttempt({
  request,
  client,
  db,
  identityHash,
  requestId,
  assignmentId,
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
    Object.keys(input).length
  )
    invalid();
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(key)) invalid();
  const assignment = await activeAssignment(
    db,
    identityHash,
    assignmentId,
    now,
  );
  const content = await publishedContent(db, assignment);
  const receipt = await runIdempotentCommand({
    client,
    db,
    tenantId: assignment.tenantId,
    retentionPolicyId: assignment.retentionPolicyId,
    actorOrClientId: identityHash,
    actorRole: "kidex_conductor",
    method: request.method,
    path: new URL(request.url).pathname,
    key,
    body: input,
    now: () => now,
    async execute({ db: tx, session }) {
      const active = await activeAssignment(
        tx,
        identityHash,
        assignmentId,
        now,
        session,
      );
      const attempts = tx.collection("habi_kidex_attempts");
      const existingStarted = await attempts.findOne(
        { assignmentId, status: "started" },
        { session },
      );
      if (existingStarted) {
        return {
          status: 200,
          resultRef: {
            id: existingStarted.id,
            revision: existingStarted.revision,
          },
        };
      }
      const latestCompleted = await attempts
        .find({ assignmentId, status: "completed" }, { session })
        .sort({ createdAt: -1 })
        .limit(1)
        .next();
      if (
        latestCompleted &&
        !["rejected", "needs_revision"].includes(latestCompleted.resultStatus)
      )
        throw new HabiApiError("REVISION_CONFLICT");
      const at = now.toISOString();
      const id = randomBytes(24).toString("hex");
      const attempt = {
        _id: id,
        id,
        assignmentId,
        tenantId: active.tenantId,
        playerId: active.playerId,
        templateId: active.templateId,
        templateVersion: active.templateVersion,
        conductorIdentityHash: identityHash,
        revision: 1,
        status: "started",
        answers: [],
        createdAt: at,
        updatedAt: at,
        completedAt: null,
        resultStatus: null,
        reviewedAt: null,
        reviewedByIdentityHash: null,
        publishedAt: null,
        publishedByIdentityHash: null,
        retentionPolicyId: active.retentionPolicyId,
      };
      validateContractDocument("habi_kidex_attempts", attempt);
      await attempts.insertOne(attempt, { session });
      await audit(
        tx,
        {
          identityHash,
          tenantId: active.tenantId,
          retentionPolicyId: active.retentionPolicyId,
        },
        id,
        1,
        requestId,
        "kidex.attempt.start",
        at,
        session,
      );
      return { status: 201, resultRef: { id, revision: 1 } };
    },
  });
  const attempt = await db
    .collection("habi_kidex_attempts")
    .findOne({ id: receipt.resultRef.id });
  return {
    status: receipt.status,
    attempt: attemptDto(attempt),
    content,
    replayed: receipt.replayed,
  };
}

export async function answerAssignedKidexItem({
  request,
  client,
  db,
  identityHash,
  requestId,
  attemptId,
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
    ![
      "expectedRevision,itemId,value",
      "confidence,expectedRevision,itemId,value",
    ].includes(Object.keys(input).sort().join(",")) ||
    !Number.isSafeInteger(input.expectedRevision) ||
    input.expectedRevision < 1 ||
    typeof input.itemId !== "string" ||
    (input.confidence !== undefined &&
      !["low", "medium", "high"].includes(input.confidence))
  )
    invalid();
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(key)) invalid();
  if (!ID.test(attemptId ?? "")) throw new HabiApiError("NOT_FOUND");
  const currentAttempt = await db
    .collection("habi_kidex_attempts")
    .findOne({ id: attemptId, conductorIdentityHash: identityHash });
  if (!currentAttempt) throw new HabiApiError("NOT_FOUND");
  const receipt = await runIdempotentCommand({
    client,
    db,
    tenantId: currentAttempt.tenantId,
    retentionPolicyId: currentAttempt.retentionPolicyId,
    actorOrClientId: identityHash,
    actorRole: "kidex_conductor",
    method: request.method,
    path: new URL(request.url).pathname,
    key,
    body: input,
    now: () => now,
    async execute({ db: tx, session }) {
      const attempts = tx.collection("habi_kidex_attempts");
      const prior = await attempts.findOne(
        {
          id: attemptId,
          conductorIdentityHash: identityHash,
          status: "started",
        },
        { session },
      );
      if (!prior || prior.revision !== input.expectedRevision)
        throw new HabiApiError(prior ? "REVISION_CONFLICT" : "NOT_FOUND");
      const assignment = await activeAssignment(
        tx,
        identityHash,
        prior.assignmentId,
        now,
        session,
      );
      const content = await publishedContent(tx, assignment, session);
      const item = content.items.find(
        (candidate) => candidate.id === input.itemId,
      );
      if (
        !item ||
        !itemValueValid(item, input.value) ||
        (item.type !== "rating" && input.confidence !== undefined)
      )
        invalid();
      const at = now.toISOString();
      const answers = prior.answers.filter(
        (answer) => answer.itemId !== item.id,
      );
      answers.push({
        itemId: item.id,
        value: input.value,
        answeredAt: at,
        ...(input.confidence ? { confidence: input.confidence } : {}),
      });
      answers.sort(
        (a, b) =>
          content.items.findIndex((entry) => entry.id === a.itemId) -
          content.items.findIndex((entry) => entry.id === b.itemId),
      );
      const revision = prior.revision + 1;
      const updated = await attempts.updateOne(
        { id: attemptId, revision: prior.revision, status: "started" },
        { $set: { answers, revision, updatedAt: at } },
        { session },
      );
      if (updated.modifiedCount !== 1)
        throw new HabiApiError("REVISION_CONFLICT");
      await audit(
        tx,
        {
          identityHash,
          tenantId: prior.tenantId,
          retentionPolicyId: prior.retentionPolicyId,
        },
        attemptId,
        revision,
        requestId,
        "kidex.attempt.answer",
        at,
        session,
      );
      return { status: 200, resultRef: { id: attemptId, revision } };
    },
  });
  const attempt = await db
    .collection("habi_kidex_attempts")
    .findOne({ id: attemptId, conductorIdentityHash: identityHash });
  const assignment = await activeAssignment(
    db,
    identityHash,
    attempt.assignmentId,
    now,
  );
  const content = await publishedContent(db, assignment);
  return {
    status: receipt.status,
    attempt: attemptDto(attempt),
    content,
    replayed: receipt.replayed,
  };
}

export async function completeAssignedKidexAttempt({
  request,
  client,
  db,
  identityHash,
  requestId,
  attemptId,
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
    Object.keys(input).sort().join(",") !== "expectedRevision" ||
    !Number.isSafeInteger(input.expectedRevision) ||
    input.expectedRevision < 1
  )
    invalid();
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(key)) invalid();
  const currentAttempt = await db
    .collection("habi_kidex_attempts")
    .findOne({ id: attemptId, conductorIdentityHash: identityHash });
  if (!currentAttempt) throw new HabiApiError("NOT_FOUND");
  const receipt = await runIdempotentCommand({
    client,
    db,
    tenantId: currentAttempt.tenantId,
    retentionPolicyId: currentAttempt.retentionPolicyId,
    actorOrClientId: identityHash,
    actorRole: "kidex_conductor",
    method: request.method,
    path: new URL(request.url).pathname,
    key,
    body: input,
    now: () => now,
    async execute({ db: tx, session }) {
      const attempts = tx.collection("habi_kidex_attempts");
      const prior = await attempts.findOne(
        {
          id: attemptId,
          conductorIdentityHash: identityHash,
          status: "started",
        },
        { session },
      );
      if (!prior || prior.revision !== input.expectedRevision)
        throw new HabiApiError(prior ? "REVISION_CONFLICT" : "NOT_FOUND");
      const assignment = await activeAssignment(
        tx,
        identityHash,
        prior.assignmentId,
        now,
        session,
      );
      const content = await publishedContent(tx, assignment, session);
      const values = new Set(prior.answers.map((answer) => answer.itemId));
      if (content.items.some((item) => item.required && !values.has(item.id)))
        throw new HabiApiError("INVALID_INPUT");
      const at = now.toISOString();
      const revision = prior.revision + 1;
      const resultSnapshot = createKidexResultSnapshot({
        attempt: prior,
        content,
        contentDigest: digestKidexSurveyContent(content),
        computedAt: at,
      });
      if (resultSnapshot.sourceAttemptRevision !== revision)
        throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
      const updated = await attempts.updateOne(
        { id: attemptId, revision: prior.revision, status: "started" },
        {
          $set: {
            status: "completed",
            completedAt: at,
            resultStatus: "pending_review",
            resultSnapshot,
            updatedAt: at,
            revision,
          },
        },
        { session },
      );
      if (updated.modifiedCount !== 1)
        throw new HabiApiError("REVISION_CONFLICT");
      await recordResultLifecycleEvent(
        tx,
        prior,
        {
          actorIdentityHash: identityHash,
          action: "completed",
          revision,
          occurredAt: at,
        },
        session,
      );
      await audit(
        tx,
        {
          identityHash,
          tenantId: prior.tenantId,
          retentionPolicyId: prior.retentionPolicyId,
        },
        attemptId,
        revision,
        requestId,
        "kidex.attempt.complete",
        at,
        session,
      );
      return { status: 200, resultRef: { id: attemptId, revision } };
    },
  });
  const attempt = await db
    .collection("habi_kidex_attempts")
    .findOne({ id: attemptId, conductorIdentityHash: identityHash });
  const assignment = await db
    .collection("habi_kidex_conductor_assignments")
    .findOne({ id: attempt.assignmentId });
  const content = await publishedContent(db, assignment);
  return {
    status: receipt.status,
    attempt: attemptDto(attempt),
    score: attempt.resultSnapshot?.score ?? score(content, attempt.answers),
    resultSnapshot: attempt.resultSnapshot ?? null,
    replayed: receipt.replayed,
  };
}

export async function listPublishedKidexResults({ db, principal, playerId }) {
  if (
    !playerId ||
    !["parent", "coach", "player"].includes(principal.role) ||
    (principal.role !== "coach" && principal.playerId !== playerId)
  )
    throw new HabiApiError("NOT_FOUND");
  const player = await db
    .collection("players")
    .findOne({ tenantId: principal.tenantId, id: playerId });
  if (!player) throw new HabiApiError("NOT_FOUND");
  if (principal.role === "coach") {
    const coach = await db.collection("memberships").findOne({
      tenantId: principal.tenantId,
      actorId: principal.actorId,
      role: "coach",
      status: "active",
      $or: [{ playerId }, { playerId: null }],
    });
    if (!coach) throw new HabiApiError("NOT_FOUND");
  }
  await requireApprovedKidexPolicies(db, principal.tenantId);
  const attempts = await db
    .collection("habi_kidex_attempts")
    .find({
      tenantId: principal.tenantId,
      playerId,
      status: "completed",
      resultStatus: "published",
    })
    .sort({ completedAt: -1, id: -1 })
    .limit(100)
    .toArray();
  const results = [];
  for (const attempt of attempts) {
    const template = await db
      .collection("habi_kidex_survey_templates")
      .findOne({ id: attempt.templateId });
    const version = template?.publishedVersions.find(
      (item) => item.version === attempt.templateVersion,
    );
    if (!version) continue;
    const answers = new Map(
      attempt.answers.map((answer) => [answer.itemId, answer.value]),
    );
    results.push({
      id: attempt.id,
      title: version.content.title,
      version: version.version,
      completedAt: attempt.completedAt,
      score: score(version.content, attempt.answers),
      responses: version.content.items.map((item) => ({
        itemId: item.id,
        prompt: item.prompt,
        value: answers.get(item.id) ?? null,
      })),
    });
  }
  return { items: results };
}

export async function readAssignedKidexAttempt({
  db,
  identityHash,
  attemptId,
  now = new Date(),
}) {
  if (!ID.test(attemptId ?? "")) throw new HabiApiError("NOT_FOUND");
  const attempt = await db
    .collection("habi_kidex_attempts")
    .findOne({ id: attemptId, conductorIdentityHash: identityHash });
  if (!attempt) throw new HabiApiError("NOT_FOUND");
  const assignment = await activeAssignment(
    db,
    identityHash,
    attempt.assignmentId,
    now,
  );
  const content = await publishedContent(db, assignment);
  const lifecycleEvents = await db
    .collection("habi_kidex_result_events")
    .find({ resultId: attemptId })
    .sort({ revision: 1 })
    .limit(200)
    .toArray();
  return {
    attempt: attemptDto(attempt),
    content,
    score:
      attempt.status === "completed"
        ? (attempt.resultSnapshot?.score ?? score(content, attempt.answers))
        : null,
    resultSnapshot: attempt.resultSnapshot ?? null,
    lifecycleEvents: lifecycleEvents.map(
      ({
        revision,
        actorIdentityHash,
        action,
        rationale,
        occurredAt,
        visibility,
      }) => ({
        revision,
        actorIdentityHash,
        action,
        rationale,
        occurredAt,
        visibility,
      }),
    ),
  };
}

export async function reviewAssignedKidexResult({
  request,
  client,
  db,
  identityHash,
  requestId,
  attemptId,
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
    Object.keys(input).sort().join(",") !==
      "decision,expectedRevision,rationale" ||
    !Number.isSafeInteger(input.expectedRevision) ||
    input.expectedRevision < 1 ||
    !["approved", "rejected", "needs_revision"].includes(input.decision) ||
    typeof input.rationale !== "string" ||
    input.rationale.trim().length < 1 ||
    input.rationale.length > 1000
  )
    invalid();
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(key)) invalid();
  const current = await db
    .collection("habi_kidex_attempts")
    .findOne({ id: attemptId, conductorIdentityHash: identityHash });
  if (!current) throw new HabiApiError("NOT_FOUND");
  const receipt = await runIdempotentCommand({
    client,
    db,
    tenantId: current.tenantId,
    retentionPolicyId: current.retentionPolicyId,
    actorOrClientId: identityHash,
    actorRole: "kidex_conductor",
    method: request.method,
    path: new URL(request.url).pathname,
    key,
    body: input,
    now: () => now,
    async execute({ db: tx, session }) {
      const prior = await tx.collection("habi_kidex_attempts").findOne(
        {
          id: attemptId,
          conductorIdentityHash: identityHash,
          status: "completed",
          resultStatus: "pending_review",
        },
        { session },
      );
      if (!prior || prior.revision !== input.expectedRevision)
        throw new HabiApiError(prior ? "REVISION_CONFLICT" : "NOT_FOUND");
      if (
        input.decision === "approved" &&
        prior.resultSnapshot?.quality?.state === "insufficient"
      )
        throw new HabiApiError("QUALITY_REVIEW_REQUIRED");
      const assignment = await activeAssignment(
        tx,
        identityHash,
        prior.assignmentId,
        now,
        session,
      );
      await publishedContent(tx, assignment, session);
      const at = now.toISOString();
      const revision = prior.revision + 1;
      const updated = await tx.collection("habi_kidex_attempts").updateOne(
        {
          id: attemptId,
          revision: prior.revision,
          resultStatus: "pending_review",
        },
        {
          $set: {
            resultStatus: input.decision,
            reviewedAt: at,
            reviewedByIdentityHash: identityHash,
            updatedAt: at,
            revision,
          },
        },
        { session },
      );
      if (updated.modifiedCount !== 1)
        throw new HabiApiError("REVISION_CONFLICT");
      await recordResultLifecycleEvent(
        tx,
        prior,
        {
          actorIdentityHash: identityHash,
          action: input.decision,
          rationale: input.rationale.trim(),
          revision,
          occurredAt: at,
        },
        session,
      );
      await audit(
        tx,
        {
          identityHash,
          tenantId: prior.tenantId,
          retentionPolicyId: prior.retentionPolicyId,
        },
        attemptId,
        revision,
        requestId,
        "kidex.result.review",
        at,
        session,
      );
      return { status: 200, resultRef: { id: attemptId, revision } };
    },
  });
  return {
    status: receipt.status,
    ...(await readAssignedKidexAttempt({ db, identityHash, attemptId, now })),
    replayed: receipt.replayed,
  };
}

export async function publishAssignedKidexResult({
  request,
  client,
  db,
  identityHash,
  requestId,
  attemptId,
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
    Object.keys(input).sort().join(",") !== "expectedRevision,visibility" ||
    !Number.isSafeInteger(input.expectedRevision) ||
    input.expectedRevision < 1 ||
    input.visibility !== "parents_and_coaches"
  )
    invalid();
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(key)) invalid();
  const current = await db
    .collection("habi_kidex_attempts")
    .findOne({ id: attemptId, conductorIdentityHash: identityHash });
  if (!current) throw new HabiApiError("NOT_FOUND");
  const receipt = await runIdempotentCommand({
    client,
    db,
    tenantId: current.tenantId,
    retentionPolicyId: current.retentionPolicyId,
    actorOrClientId: identityHash,
    actorRole: "kidex_conductor",
    method: request.method,
    path: new URL(request.url).pathname,
    key,
    body: input,
    now: () => now,
    async execute({ db: tx, session }) {
      const prior = await tx.collection("habi_kidex_attempts").findOne(
        {
          id: attemptId,
          conductorIdentityHash: identityHash,
          status: "completed",
          resultStatus: "approved",
        },
        { session },
      );
      if (!prior || prior.revision !== input.expectedRevision)
        throw new HabiApiError(prior ? "REVISION_CONFLICT" : "NOT_FOUND");
      if (!prior.resultSnapshot?.consentSnapshot)
        throw new HabiApiError("CONSENT_REQUIRED");
      if (prior.resultSnapshot.quality?.state === "insufficient")
        throw new HabiApiError("QUALITY_REVIEW_REQUIRED");
      const assignment = await activeAssignment(
        tx,
        identityHash,
        prior.assignmentId,
        now,
        session,
      );
      await publishedContent(tx, assignment, session);
      const at = now.toISOString();
      const revision = prior.revision + 1;
      const updated = await tx.collection("habi_kidex_attempts").updateOne(
        { id: attemptId, revision: prior.revision, resultStatus: "approved" },
        {
          $set: {
            resultStatus: "published",
            publishedAt: at,
            publishedByIdentityHash: identityHash,
            updatedAt: at,
            revision,
          },
        },
        { session },
      );
      if (updated.modifiedCount !== 1)
        throw new HabiApiError("REVISION_CONFLICT");
      await recordResultLifecycleEvent(
        tx,
        prior,
        {
          actorIdentityHash: identityHash,
          action: "published",
          revision,
          occurredAt: at,
          visibility: input.visibility,
        },
        session,
      );
      await audit(
        tx,
        {
          identityHash,
          tenantId: prior.tenantId,
          retentionPolicyId: prior.retentionPolicyId,
        },
        attemptId,
        revision,
        requestId,
        "kidex.result.publish",
        at,
        session,
      );
      return { status: 200, resultRef: { id: attemptId, revision } };
    },
  });
  return {
    status: receipt.status,
    ...(await readAssignedKidexAttempt({ db, identityHash, attemptId, now })),
    replayed: receipt.replayed,
  };
}

export async function withdrawAssignedKidexResult({
  request,
  client,
  db,
  identityHash,
  requestId,
  attemptId,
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
    Object.keys(input).sort().join(",") !== "expectedRevision,reason" ||
    !Number.isSafeInteger(input.expectedRevision) ||
    input.expectedRevision < 1 ||
    typeof input.reason !== "string" ||
    input.reason.trim().length < 1 ||
    input.reason.length > 1000
  )
    invalid();
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(key)) invalid();
  const current = await db
    .collection("habi_kidex_attempts")
    .findOne({ id: attemptId, conductorIdentityHash: identityHash });
  if (!current) throw new HabiApiError("NOT_FOUND");
  const receipt = await runIdempotentCommand({
    client,
    db,
    tenantId: current.tenantId,
    retentionPolicyId: current.retentionPolicyId,
    actorOrClientId: identityHash,
    actorRole: "kidex_conductor",
    method: request.method,
    path: new URL(request.url).pathname,
    key,
    body: input,
    now: () => now,
    async execute({ db: tx, session }) {
      const prior = await tx.collection("habi_kidex_attempts").findOne(
        {
          id: attemptId,
          conductorIdentityHash: identityHash,
          status: "completed",
          resultStatus: "published",
        },
        { session },
      );
      if (!prior || prior.revision !== input.expectedRevision)
        throw new HabiApiError(prior ? "REVISION_CONFLICT" : "NOT_FOUND");
      // A revoked/expired assignment must not prevent the original Conductor
      // from removing an already published result from family projections.
      const at = now.toISOString();
      const revision = prior.revision + 1;
      const updated = await tx.collection("habi_kidex_attempts").updateOne(
        {
          id: attemptId,
          revision: prior.revision,
          resultStatus: "published",
        },
        {
          $set: {
            resultStatus: "withdrawn",
            publishedAt: null,
            publishedByIdentityHash: null,
            reviewedAt: at,
            reviewedByIdentityHash: identityHash,
            updatedAt: at,
            revision,
          },
        },
        { session },
      );
      if (updated.modifiedCount !== 1)
        throw new HabiApiError("REVISION_CONFLICT");
      await recordResultLifecycleEvent(
        tx,
        prior,
        {
          actorIdentityHash: identityHash,
          action: "withdrawn",
          rationale: input.reason.trim(),
          revision,
          occurredAt: at,
        },
        session,
      );
      await audit(
        tx,
        {
          identityHash,
          tenantId: prior.tenantId,
          retentionPolicyId: prior.retentionPolicyId,
        },
        attemptId,
        revision,
        requestId,
        "kidex.result.withdraw",
        at,
        session,
      );
      return { status: 200, resultRef: { id: attemptId, revision } };
    },
  });
  const attempt = await db.collection("habi_kidex_attempts").findOne({
    id: attemptId,
    conductorIdentityHash: identityHash,
  });
  if (!attempt) throw new HabiApiError("NOT_FOUND");
  const lifecycleEvents = await db
    .collection("habi_kidex_result_events")
    .find({ resultId: attemptId })
    .sort({ revision: 1 })
    .limit(200)
    .toArray();
  return {
    status: receipt.status,
    attempt: attemptDto(attempt),
    content: null,
    score: attempt.resultSnapshot?.score ?? null,
    lifecycleEvents: lifecycleEvents.map(
      ({
        revision,
        actorIdentityHash,
        action,
        rationale,
        occurredAt,
        visibility,
      }) => ({
        revision,
        actorIdentityHash,
        action,
        rationale,
        occurredAt,
        visibility,
      }),
    ),
    replayed: receipt.replayed,
  };
}
