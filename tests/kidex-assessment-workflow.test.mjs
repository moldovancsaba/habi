import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { MongoClient } from "mongodb";
import test from "node:test";
import { runMigrations } from "../src/lib/database/migrations/runner.mjs";
import { applySyntheticSeed } from "../src/lib/database/seed.mjs";
import { validateContractDocument } from "../src/lib/database/contract-validation.mjs";
import { createSsoOwnerSession } from "../src/lib/auth/browser-sso-session.mjs";
import {
  createKidexSurvey,
  updateKidexSurvey,
  submitKidexSurvey,
  publishKidexSurvey,
} from "../src/lib/workflows/kidex-surveys.mjs";
import {
  createCoachKidexAssignment,
  revokeCoachKidexAssignment,
} from "../src/lib/workflows/kidex-assignments.mjs";
import {
  startAssignedKidexAttempt,
  answerAssignedKidexItem,
  completeAssignedKidexAttempt,
  listPublishedKidexResults,
  reviewAssignedKidexResult,
  publishAssignedKidexResult,
  withdrawAssignedKidexResult,
} from "../src/lib/workflows/kidex-assessments.mjs";
import { collectCoachSources } from "../src/lib/workflows/coach-memory.mjs";
import { verifyCoachSources } from "../src/lib/workflows/ai-coach.mjs";

const uri = process.env.HABI_TEST_MONGODB_URI;
const localMongo = (() => {
  try {
    return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(uri).hostname);
  } catch {
    return false;
  }
})();
const key = (prefix) => `${prefix}-${randomBytes(12).toString("hex")}`;
const request = (path, method, body, idempotencyKey) =>
  new Request(`https://habigoal.com${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(body),
  });

test("coach assignment fences Conductor completion and exposes only completed athlete results", {
  skip: !uri || !localMongo,
}, async () => {
  const client = await new MongoClient(uri).connect();
  const db = client.db();
  const now = new Date();
  const at = now.toISOString();
  const conductorHash = randomBytes(32).toString("hex");
  const requestId = randomBytes(16).toString("hex");
  let templateId;
  let assignmentId;
  try {
    await runMigrations(db, now);
    await applySyntheticSeed(db, now);
    const habiTenant = {
      id: "habi",
      tenantId: "habi",
      schemaVersion: 2,
      revision: 1,
      createdAt: at,
      updatedAt: at,
      retentionPolicyId: "habi-retention-v1-draft",
      status: "active",
      controllerPolicyId: "habi-controller-v1",
    };
    validateContractDocument("tenants", habiTenant);
    await db
      .collection("tenants")
      .updateOne(
        { id: "habi", tenantId: "habi" },
        { $setOnInsert: habiTenant },
        { upsert: true },
      );
    const grant = {
      _id: conductorHash,
      identityHash: conductorHash,
      status: "active",
      revision: 1,
      createdAt: at,
      createdByIdentityHash: conductorHash,
      updatedAt: at,
      updatedByIdentityHash: conductorHash,
      revokedAt: null,
      revokedByIdentityHash: null,
    };
    validateContractDocument("habi_kidex_conductor_grants", grant);
    await db.collection("habi_kidex_conductor_grants").insertOne(grant);
    await createSsoOwnerSession(db.collection("habi_sso_owner_sessions"), {
      identityHash: conductorHash,
      ownerHash: randomBytes(32).toString("hex"),
      displayName: "Synthetic KIDEX Conductor",
      hmacKey: "synthetic-test-session-hmac-key-0123456789",
      now,
    });

    const create = await createKidexSurvey({
      request: request("/api/kidex/surveys", "POST", {}, key("create")),
      client,
      db,
      identityHash: conductorHash,
      requestId,
      now,
    });
    templateId = create.item.id;
    const updated = await updateKidexSurvey({
      request: request(
        `/api/kidex/surveys/${templateId}`,
        "PATCH",
        {
          expectedRevision: create.item.revision,
          content: {
            title: "Synthetic workflow survey",
            description: "",
            locale: "hu",
            sourceInstrumentRef: null,
            scoringModelRef: null,
            responseScale: { id: "custom", minimum: 1, maximum: 6 },
            sections: [
              {
                id: "section-1",
                label: "Kérdések",
                domain: "movement",
                weight: null,
              },
            ],
            items: [
              {
                id: "workflow-item-1",
                sectionId: "section-1",
                title: "Hangulat",
                prompt: "Hogy érzed magad?",
                type: "rating",
                required: true,
                min: 1,
                max: 6,
                options: null,
                maxLength: null,
              },
            ],
          },
        },
        key("update"),
      ),
      client,
      db,
      identityHash: conductorHash,
      requestId,
      id: templateId,
      now,
    });
    const submitted = await submitKidexSurvey({
      request: request(
        `/api/kidex/surveys/${templateId}/submit`,
        "POST",
        { expectedRevision: updated.item.revision },
        key("submit"),
      ),
      client,
      db,
      identityHash: conductorHash,
      requestId,
      id: templateId,
      now,
    });
    const published = await publishKidexSurvey({
      request: request(
        `/api/kidex/surveys/${templateId}/publish`,
        "POST",
        { expectedRevision: submitted.item.revision },
        key("publish"),
      ),
      client,
      db,
      identityHash: conductorHash,
      requestId,
      id: templateId,
      now,
    });
    assert.equal(published.item.status, "published");

    const tenant = await db
      .collection("tenants")
      .findOne({ tenantId: "seed-tenant-a" });
    const coach = {
      actorId: "seed-a-coach-one",
      tenantId: "seed-tenant-a",
      retentionPolicyId: tenant.retentionPolicyId,
      role: "coach",
    };
    const assigned = await createCoachKidexAssignment({
      request: request(
        "/api/v1/players/seed-player-001/kidex-assignments",
        "POST",
        {
          conductorIdentityHash: conductorHash,
          templateId,
          templateVersion: 1,
        },
        key("assign"),
      ),
      client,
      db,
      principal: coach,
      playerId: "seed-player-001",
      requestId,
      now,
    });
    assignmentId = assigned.item.id;
    const started = await startAssignedKidexAttempt({
      request: request(
        `/api/kidex/assignments/${assignmentId}/attempts`,
        "POST",
        {},
        key("start"),
      ),
      client,
      db,
      identityHash: conductorHash,
      requestId,
      assignmentId,
      now,
    });
    await assert.rejects(
      completeAssignedKidexAttempt({
        request: request(
          `/api/kidex/attempts/${started.attempt.id}/complete`,
          "POST",
          { expectedRevision: started.attempt.revision },
          key("early-complete"),
        ),
        client,
        db,
        identityHash: conductorHash,
        requestId,
        attemptId: started.attempt.id,
        now,
      }),
      (error) => error.code === "INVALID_INPUT",
    );

    let answerState = started;
    for (const item of started.content.items) {
      const current = await db
        .collection("habi_kidex_attempts")
        .findOne({ id: started.attempt.id });
      answerState = await answerAssignedKidexItem({
        request: request(
          `/api/kidex/attempts/${current.id}/answers`,
          "PUT",
          {
            expectedRevision: current.revision,
            itemId: item.id,
            value: 4,
            ...(item.type === "rating" ? { confidence: "high" } : {}),
          },
          key("answer"),
        ),
        client,
        db,
        identityHash: conductorHash,
        requestId,
        attemptId: current.id,
        now,
      });
    }
    const completed = await completeAssignedKidexAttempt({
      request: request(
        `/api/kidex/attempts/${answerState.attempt.id}/complete`,
        "POST",
        { expectedRevision: answerState.attempt.revision },
        key("complete"),
      ),
      client,
      db,
      identityHash: conductorHash,
      requestId,
      attemptId: answerState.attempt.id,
      now,
    });
    assert.equal(completed.score.ski, null);
    assert.equal(completed.score.domainAverages.movement, 4);
    assert.equal(completed.attempt.resultStatus, "pending_review");
    const parentResults = await listPublishedKidexResults({
      db,
      principal: {
        role: "parent",
        playerId: "seed-player-001",
        tenantId: "seed-tenant-a",
      },
      playerId: "seed-player-001",
    });
    assert.equal(parentResults.items.length, 0);
    const reviewed = await reviewAssignedKidexResult({
      request: request(
        `/api/kidex/attempts/${completed.attempt.id}/review`,
        "POST",
        {
          expectedRevision: completed.attempt.revision,
          decision: "approved",
          rationale: "Reviewed the completed assessment.",
        },
        key("review"),
      ),
      client,
      db,
      identityHash: conductorHash,
      requestId,
      attemptId: completed.attempt.id,
      now,
    });
    assert.equal(reviewed.attempt.resultStatus, "approved");
    const beforePublish = await listPublishedKidexResults({
      db,
      principal: {
        role: "parent",
        playerId: "seed-player-001",
        tenantId: "seed-tenant-a",
      },
      playerId: "seed-player-001",
    });
    assert.equal(beforePublish.items.length, 0);
    await assert.rejects(
      publishAssignedKidexResult({
        request: request(
          `/api/kidex/attempts/${completed.attempt.id}/publish`,
          "POST",
          {
            expectedRevision: reviewed.attempt.revision,
            visibility: "parents_and_coaches",
          },
          key("result-publish"),
        ),
        client,
        db,
        identityHash: conductorHash,
        requestId,
        attemptId: completed.attempt.id,
        now,
      }),
      (error) => error.code === "CONSENT_REQUIRED",
    );
    const publishedRevision = reviewed.attempt.revision + 1;
    await db.collection("habi_kidex_attempts").updateOne(
      { id: completed.attempt.id, resultStatus: "approved" },
      {
        $set: {
          resultStatus: "published",
          publishedAt: now.toISOString(),
          publishedByIdentityHash: conductorHash,
          updatedAt: now.toISOString(),
          revision: publishedRevision,
        },
      },
    );
    const afterPublish = await listPublishedKidexResults({
      db,
      principal: {
        role: "parent",
        playerId: "seed-player-001",
        tenantId: "seed-tenant-a",
      },
      playerId: "seed-player-001",
    });
    assert.equal(afterPublish.items.length, 1);
    assert.equal(afterPublish.items[0].responses.length, 1);
    const coachActor = await db
      .collection("actors")
      .findOne({ id: coach.actorId, status: "active" });
    const coachPrincipal = {
      ...coach,
      accessRevision: coachActor.accessRevision,
    };
    const coachCapability = db.collection("habi_kidex_capabilities");
    await coachCapability.updateOne(
      { _id: "coach.kidex_results" },
      { $set: { enabled: false } },
    );
    const disabledSources = await collectCoachSources(
      db,
      coachPrincipal,
      "seed-player-001",
    );
    assert.ok(
      !disabledSources.sources.some((source) => source.kind === "kidex_result"),
    );
    await coachCapability.updateOne(
      { _id: "coach.kidex_results" },
      { $set: { enabled: true } },
    );
    const authorizedSources = await collectCoachSources(
      db,
      coachPrincipal,
      "seed-player-001",
    );
    const kidexSource = authorizedSources.sources.find(
      (source) => source.kind === "kidex_result",
    );
    assert.ok(kidexSource);
    assert.equal(kidexSource.kidexResult.resultId, completed.attempt.id);
    assert.equal(kidexSource.kidexResult.resultRevision, publishedRevision);
    assert.match(kidexSource.kidexResult.projectionDigest, /^[a-f0-9]{64}$/);
    assert.ok(!kidexSource.text.includes("Hogy érzed magad?"));
    assert.ok(!kidexSource.text.includes("Hangulat"));
    const staleRef = {
      id: kidexSource.id,
      revision: kidexSource.revision,
      span: null,
    };
    await db
      .collection("habi_kidex_attempts")
      .updateOne(
        { id: completed.attempt.id, resultStatus: "published" },
        { $set: { resultStatus: "approved" } },
      );
    await assert.rejects(
      verifyCoachSources(db, coachPrincipal, "seed-player-001", [staleRef]),
      (error) => error.code === "NOT_FOUND",
    );
    await db
      .collection("habi_kidex_attempts")
      .updateOne(
        { id: completed.attempt.id, resultStatus: "approved" },
        { $set: { resultStatus: "published" } },
      );
    const withdrawn = await withdrawAssignedKidexResult({
      request: request(
        `/api/kidex/attempts/${completed.attempt.id}/withdraw`,
        "POST",
        {
          expectedRevision: publishedRevision,
          reason: "The result was shared in error.",
        },
        key("result-withdraw"),
      ),
      client,
      db,
      identityHash: conductorHash,
      requestId,
      attemptId: completed.attempt.id,
      now,
    });
    assert.equal(withdrawn.attempt.resultStatus, "withdrawn");
    assert.equal(
      (
        await listPublishedKidexResults({
          db,
          principal: {
            role: "parent",
            playerId: "seed-player-001",
            tenantId: "seed-tenant-a",
          },
          playerId: "seed-player-001",
        })
      ).items.length,
      0,
    );
    await coachCapability.updateOne(
      { _id: "coach.kidex_results" },
      { $set: { enabled: false } },
    );
    await assert.rejects(
      listPublishedKidexResults({
        db,
        principal: {
          role: "parent",
          playerId: "other-player",
          tenantId: "seed-tenant-a",
        },
        playerId: "seed-player-001",
      }),
      (error) => error.code === "NOT_FOUND",
    );
    const revoked = await revokeCoachKidexAssignment({
      request: request(
        `/api/v1/players/seed-player-001/kidex-assignments/${assignmentId}`,
        "DELETE",
        { expectedRevision: assigned.item.revision },
        key("revoke"),
      ),
      client,
      db,
      principal: coach,
      playerId: "seed-player-001",
      assignmentId,
      requestId,
      now,
    });
    assert.equal(revoked.item.status, "revoked");
    await assert.rejects(
      startAssignedKidexAttempt({
        request: request(
          `/api/kidex/assignments/${assignmentId}/attempts`,
          "POST",
          {},
          key("revoked-start"),
        ),
        client,
        db,
        identityHash: conductorHash,
        requestId,
        assignmentId,
        now,
      }),
      (error) => error.code === "NOT_FOUND",
    );
  } finally {
    await db
      .collection("habi_kidex_capabilities")
      .updateOne({ _id: "coach.kidex_results" }, { $set: { enabled: false } });
    if (assignmentId) {
      await db.collection("habi_kidex_attempts").deleteMany({ assignmentId });
      await db
        .collection("habi_kidex_conductor_assignments")
        .deleteMany({ id: assignmentId });
    }
    if (templateId)
      await db
        .collection("habi_kidex_survey_templates")
        .deleteOne({ id: templateId });
    await db
      .collection("habi_kidex_conductor_grants")
      .deleteOne({ identityHash: conductorHash });
    await db
      .collection("habi_sso_owner_sessions")
      .deleteMany({ identityHash: conductorHash });
    await db.collection("audit").deleteMany({ requestId });
    await db
      .collection("idempotency")
      .deleteMany({ actorOrClientId: conductorHash });
    await client.close();
  }
});
