import { createHash, randomBytes } from "node:crypto";
import { HabiApiError } from "../api/error-response.mjs";
import { runIdempotentCommand } from "../database/idempotent-command.mjs";
import { validateContractDocument } from "../database/contract-validation.mjs";
import { hasAssignedKidexConductorAccess } from "../kidex/authority.mjs";

const noteValid = (value) =>
  value === null || (typeof value === "string" && value.trim().length <= 1000);

export async function readAssignedKidexReliability({
  db,
  identityHash,
  attemptId,
}) {
  const attempt = await db.collection("habi_kidex_attempts").findOne({
    id: attemptId,
    conductorIdentityHash: identityHash,
    status: "completed",
  });
  if (!attempt) throw new HabiApiError("NOT_FOUND");
  const quality = attempt.resultSnapshot?.quality;
  if (!quality) throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
  const acknowledgements = await db
    .collection("habi_kidex_reliability_alerts")
    .find({ attemptId, snapshotDigest: attempt.resultSnapshot.digest })
    .toArray();
  const byCode = new Map(acknowledgements.map((item) => [item.code, item]));
  return {
    attemptId,
    source: {
      revision: attempt.resultSnapshot.sourceAttemptRevision,
      digest: attempt.resultSnapshot.digest,
    },
    detectorVersion: quality.modelVersion,
    alerts: quality.reasons.map((item) => {
      const ack = byCode.get(item.code);
      return {
        code: item.code,
        severity: item.severity,
        messageKey: item.messageKey,
        acknowledged: Boolean(ack?.acknowledgedAt),
        acknowledgedAt: ack?.acknowledgedAt ?? null,
        resolutionNote: ack?.resolutionNote ?? null,
      };
    }),
    temporalShift: { state: "policy_unavailable", enabled: false },
  };
}

export async function acknowledgeAssignedKidexReliability({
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
    throw new HabiApiError("INVALID_INPUT");
  }
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).sort().join(",") !==
      "code,resolutionNote,snapshotDigest,sourceRevision" ||
    !/^[a-f0-9]{64}$/.test(input.snapshotDigest ?? "") ||
    !Number.isSafeInteger(input.sourceRevision) ||
    input.sourceRevision < 1 ||
    typeof input.code !== "string" ||
    !noteValid(input.resolutionNote)
  )
    throw new HabiApiError("INVALID_INPUT");
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(key))
    throw new HabiApiError("INVALID_INPUT");
  const attempt = await db.collection("habi_kidex_attempts").findOne({
    id: attemptId,
    conductorIdentityHash: identityHash,
    status: "completed",
  });
  if (
    !attempt ||
    attempt.resultSnapshot?.digest !== input.snapshotDigest ||
    attempt.resultSnapshot?.sourceAttemptRevision !== input.sourceRevision
  )
    throw new HabiApiError("NOT_FOUND");
  const quality = attempt.resultSnapshot.quality;
  const alert = quality?.reasons?.find((item) => item.code === input.code);
  if (!alert) throw new HabiApiError("INVALID_INPUT");
  const receipt = await runIdempotentCommand({
    client,
    db,
    tenantId: attempt.tenantId,
    retentionPolicyId: attempt.retentionPolicyId,
    actorOrClientId: identityHash,
    actorRole: "kidex_conductor",
    method: request.method,
    path: new URL(request.url).pathname,
    key,
    body: input,
    now: () => now,
    async execute({ db: tx, session }) {
      const current = await tx.collection("habi_kidex_attempts").findOne(
        {
          id: attemptId,
          conductorIdentityHash: identityHash,
          status: "completed",
          "resultSnapshot.digest": input.snapshotDigest,
        },
        { session },
      );
      if (!current) throw new HabiApiError("NOT_FOUND");
      const assignment = await tx
        .collection("habi_kidex_conductor_assignments")
        .findOne(
          {
            id: current.assignmentId,
            conductorIdentityHash: identityHash,
            status: "active",
            expiresAt: { $gt: now.toISOString() },
            revokedAt: null,
          },
          { session },
        );
      if (
        !assignment ||
        !(await hasAssignedKidexConductorAccess(tx, {
          identityHash,
          tenantId: assignment.tenantId,
          athleteId: assignment.playerId,
          templateId: assignment.templateId,
          now,
        }))
      )
        throw new HabiApiError("NOT_FOUND");
      const id = createHash("sha256")
        .update(
          `${attempt.id}:${input.snapshotDigest}:${quality.modelVersion}:${input.code}`,
        )
        .digest("hex")
        .slice(0, 48);
      const at = now.toISOString();
      const update = await tx
        .collection("habi_kidex_reliability_alerts")
        .updateOne(
          { _id: id },
          {
            $setOnInsert: {
              _id: id,
              tenantId: attempt.tenantId,
              attemptId,
              snapshotDigest: input.snapshotDigest,
              detectorVersion: quality.modelVersion,
              code: alert.code,
              severity: alert.severity,
              messageKey: alert.messageKey,
              acknowledgedAt: at,
              acknowledgedByIdentityHash: identityHash,
              resolutionNote: input.resolutionNote?.trim() || null,
              updatedAt: at,
              retentionPolicyId: attempt.retentionPolicyId,
            },
          },
          { upsert: true, session },
        );
      if (update.upsertedCount) {
        const audit = {
          id: randomBytes(24).toString("hex"),
          tenantId: attempt.tenantId,
          schemaVersion: 2,
          revision: 1,
          createdAt: at,
          updatedAt: at,
          retentionPolicyId: attempt.retentionPolicyId,
          actorOrClientId: identityHash,
          action: "kidex.reliability.acknowledge",
          resourceRef: { id: attemptId, revision: input.sourceRevision },
          requestId,
          outcome: "allowed",
          occurredAt: at,
        };
        validateContractDocument("audit", audit);
        await tx.collection("audit").insertOne(audit, { session });
      }
      return {
        status: 200,
        resultRef: { id: attemptId, revision: input.sourceRevision },
      };
    },
  });
  return {
    status: receipt.status,
    replayed: receipt.replayed,
    ...(await readAssignedKidexReliability({ db, identityHash, attemptId })),
  };
}
