import assert from "node:assert/strict";
import test from "node:test";
import { HabiApiError } from "../src/lib/api/error-response.mjs";
import {
  createKidexSurveyDraft,
  digestKidexSurveyContent,
  normalizeKidexSurveyContent,
} from "../src/lib/kidex/survey-content.mjs";
import { validateContractDocument } from "../src/lib/database/contract-validation.mjs";

const identity = "a".repeat(64);
const at = "2026-12-01T10:00:00.000Z";
function template(content) {
  return {
    _id: "b".repeat(48),
    id: "b".repeat(48),
    tenantId: "habi",
    ownerScope: "system",
    createdByIdentityHash: identity,
    updatedByIdentityHash: identity,
    revision: 1,
    status: "draft",
    draft: content,
    publishedVersions: [],
    submittedAt: null,
    submittedByIdentityHash: null,
    createdAt: at,
    updatedAt: at,
  };
}
function validCustom() {
  const content = createKidexSurveyDraft();
  content.items = [
    {
      id: "custom-1",
      sectionId: "section-1",
      title: "Hangulat",
      prompt: "Hogy érezted magad?",
      type: "rating",
      required: true,
      min: 1,
      max: 6,
      options: null,
      maxLength: null,
    },
  ];
  return normalizeKidexSurveyContent(content, { publish: true });
}

test("custom KIDEX surveys support the bounded response types and publish validation", () => {
  const content = validCustom();
  assert.equal(content.items.length, 1);
  assert.equal(digestKidexSurveyContent(content).length, 64);
  assert.doesNotThrow(() =>
    validateContractDocument("habi_kidex_survey_templates", template(content)),
  );
  for (const [type, fields] of [
    [
      "single_choice",
      { min: null, max: null, options: ["Igen", "Nem"], maxLength: null },
    ],
    [
      "multi_choice",
      { min: null, max: null, options: ["A", "B"], maxLength: null },
    ],
    ["short_text", { min: null, max: null, options: null, maxLength: 500 }],
  ]) {
    const candidate = structuredClone(content);
    candidate.scoringModelRef = null;
    candidate.items[0] = { ...candidate.items[0], type, ...fields };
    assert.doesNotThrow(() =>
      normalizeKidexSurveyContent(candidate, { publish: true }),
    );
  }
});

test("sourced KIDEX instruments remain unpublished until governance approvals exist", () => {
  const rapid = createKidexSurveyDraft({ instrumentId: "kidex-rapid" });
  assert.throws(
    () => normalizeKidexSurveyContent(rapid, { publish: true }),
    (error) =>
      error instanceof HabiApiError &&
      error.code === "INSTRUMENT_APPROVAL_REQUIRED",
  );
  const provenanceRemoved = structuredClone(rapid);
  provenanceRemoved.sourceInstrumentRef = null;
  provenanceRemoved.scoringModelRef = null;
  assert.throws(
    () => normalizeKidexSurveyContent(provenanceRemoved, { publish: true }),
    (error) =>
      error instanceof HabiApiError &&
      error.code === "INSTRUMENT_APPROVAL_REQUIRED",
  );
});

test("empty or malformed survey templates cannot be published or persisted", () => {
  const empty = createKidexSurveyDraft();
  assert.throws(
    () => normalizeKidexSurveyContent(empty, { publish: true }),
    HabiApiError,
  );
  const malformed = validCustom();
  malformed.items[0].sectionId = "missing-section";
  assert.throws(() => normalizeKidexSurveyContent(malformed), HabiApiError);
  assert.throws(() =>
    validateContractDocument("habi_kidex_survey_templates", {
      ...template(validCustom()),
      draft: malformed,
    }),
  );
});

test("KIDEX athlete assignments and attempts require explicit, revisioned authority", () => {
  const assignmentId = "1".repeat(48);
  const assignment = {
    _id: assignmentId,
    id: assignmentId,
    tenantId: "habi",
    playerId: "player-1",
    templateId: "2".repeat(48),
    templateVersion: 1,
    conductorIdentityHash: identity,
    coachActorId: "coach-1",
    status: "active",
    revision: 1,
    createdAt: at,
    updatedAt: at,
    expiresAt: "2027-01-01T10:00:00.000Z",
    revokedAt: null,
    retentionPolicyId: "habi-retention-v1-draft",
  };
  assert.equal(
    validateContractDocument("habi_kidex_conductor_assignments", assignment),
    true,
  );
  const attemptId = "3".repeat(48);
  const attempt = {
    _id: attemptId,
    id: attemptId,
    assignmentId,
    tenantId: "habi",
    playerId: "player-1",
    templateId: assignment.templateId,
    templateVersion: 1,
    conductorIdentityHash: identity,
    revision: 1,
    status: "started",
    answers: [{ itemId: "q-1", value: 4, answeredAt: at }],
    createdAt: at,
    updatedAt: at,
    completedAt: null,
    resultStatus: null,
    reviewedAt: null,
    reviewedByIdentityHash: null,
    publishedAt: null,
    publishedByIdentityHash: null,
    retentionPolicyId: assignment.retentionPolicyId,
  };
  assert.equal(validateContractDocument("habi_kidex_attempts", attempt), true);
  assert.throws(
    () =>
      validateContractDocument("habi_kidex_attempts", {
        ...attempt,
        conductorIdentityHash: "g".repeat(64),
      }),
    /DOCUMENT_CONTRACT_INVALID/,
  );
  assert.throws(
    () =>
      validateContractDocument("habi_kidex_conductor_assignments", {
        ...assignment,
        status: "revoked",
      }),
    /DOCUMENT_CONTRACT_INVALID/,
  );
});
