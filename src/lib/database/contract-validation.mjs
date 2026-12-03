import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { createRequire } from "node:module";
import { COLLECTION_SCHEMA } from "./migration-schema.mjs";
import {
  sessionSsoCredentialMongoSchema,
  validateSessionSsoCredential,
} from "./session-sso-credential-schema.mjs";
import { digestKidexSnapshot, digestKidexValue } from "../kidex/quality.mjs";

const require = createRequire(import.meta.url);
const contract = require("../../../contracts/domain-schemas.source.json");
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
ajv.addSchema(contract);

const compiled = new Map(
  Object.entries(COLLECTION_SCHEMA)
    .filter(([, definition]) => definition)
    .map(([collection, definition]) => [
      collection,
      ajv.compile({ $ref: `${contract.$id}#/$defs/${definition}` }),
    ]),
);

const authTransactionSchema = {
  bsonType: "object",
  required: [
    "id",
    "stateHash",
    "browserBindingHash",
    "nonce",
    "pkceVerifier",
    "returnTo",
    "createdAt",
    "expiresAt",
    "consumedAt",
  ],
  additionalProperties: false,
  properties: {
    _id: { bsonType: ["objectId", "string"] },
    id: { bsonType: "string", pattern: "^[A-Za-z0-9_-]{16,128}$" },
    stateHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    browserBindingHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    nonce: { bsonType: "string", pattern: "^[A-Za-z0-9_-]{32,128}$" },
    pkceVerifier: { bsonType: "string", pattern: "^[A-Za-z0-9_-]{43,128}$" },
    returnTo: { bsonType: "string", maxLength: 500 },
    createdAt: { bsonType: "date" },
    expiresAt: { bsonType: "date" },
    consumedAt: { bsonType: ["date", "null"] },
  },
};

const ssoOwnerLinkSchema = {
  bsonType: "object",
  required: ["_id", "ownerHash", "linkMethod", "linkedAt"],
  additionalProperties: false,
  properties: {
    _id: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    ownerHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    linkMethod: { enum: ["verified_legacy_cookie", "sso_identity"] },
    linkedAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
  },
};

const ssoOwnerSessionSchema = {
  bsonType: "object",
  required: [
    "_id",
    "tokenHash",
    "identityHash",
    "ownerHash",
    "createdAt",
    "lastSeenAt",
    "expiresAt",
    "revokedAt",
  ],
  additionalProperties: false,
  properties: {
    _id: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
    tokenHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    identityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    ownerHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    createdAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    lastSeenAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    expiresAt: { bsonType: "date" },
    revokedAt: {
      bsonType: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    issuer: { bsonType: "string", pattern: "^https://", maxLength: 500 },
    subject: { bsonType: "string", minLength: 1, maxLength: 300 },
    permissionRole: { enum: ["user", "admin"] },
    displayName: { bsonType: "string", minLength: 1, maxLength: 100 },
  },
};

const roleInvitationSchema = {
  bsonType: "object",
  required: [
    "id",
    "tokenHash",
    "tenantId",
    "role",
    "playerId",
    "createdByIdentityHash",
    "createdAt",
    "expiresAt",
    "claimedAt",
    "claimedIdentityHash",
    "revokedAt",
  ],
  additionalProperties: false,
  properties: {
    _id: { bsonType: ["objectId", "string"] },
    id: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
    tokenHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    tenantId: {
      bsonType: "string",
      pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$",
    },
    role: { enum: ["player", "parent", "coach"] },
    playerDisplayName: { bsonType: "string", minLength: 1, maxLength: 100 },
    playerId: {
      bsonType: ["string", "null"],
      pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$",
    },
    createdByIdentityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    targetIdentityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    createdAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    expiresAt: { bsonType: "date" },
    claimedAt: {
      bsonType: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    claimedIdentityHash: {
      bsonType: ["string", "null"],
      pattern: "^[a-f0-9]{64}$",
    },
    revokedAt: {
      bsonType: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
  },
};

const roleRequestSchema = {
  bsonType: "object",
  required: [
    "id",
    "tenantId",
    "actorId",
    "identityHash",
    "role",
    "displayName",
    "status",
    "invitationId",
    "createdAt",
    "updatedAt",
    "retentionPolicyId",
  ],
  additionalProperties: false,
  properties: {
    _id: { bsonType: ["objectId", "string"] },
    id: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
    tenantId: {
      bsonType: "string",
      pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$",
    },
    actorId: {
      bsonType: "string",
      pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$",
    },
    identityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    role: { enum: ["player", "parent", "coach"] },
    displayName: { bsonType: "string", minLength: 2, maxLength: 100 },
    status: { enum: ["pending", "invitation-issued", "declined"] },
    invitationId: { bsonType: ["string", "null"], pattern: "^[a-f0-9]{48}$" },
    createdAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    updatedAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    retentionPolicyId: {
      bsonType: "string",
      pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$",
    },
  },
};

const kidexConductorGrantSchema = {
  bsonType: "object",
  required: [
    "_id",
    "identityHash",
    "status",
    "revision",
    "createdAt",
    "createdByIdentityHash",
    "updatedAt",
    "updatedByIdentityHash",
    "revokedAt",
    "revokedByIdentityHash",
  ],
  additionalProperties: false,
  properties: {
    _id: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    identityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    status: { enum: ["active", "revoked"] },
    revision: { bsonType: "int", minimum: 1 },
    createdAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    createdByIdentityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    updatedAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    updatedByIdentityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    revokedAt: {
      bsonType: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    revokedByIdentityHash: {
      bsonType: ["string", "null"],
      pattern: "^[a-f0-9]{64}$",
    },
  },
};

const kidexCapabilitySchema = {
  bsonType: "object",
  required: [
    "_id",
    "role",
    "functionId",
    "enabled",
    "revision",
    "createdAt",
    "createdByIdentityHash",
    "updatedAt",
    "updatedByIdentityHash",
  ],
  additionalProperties: false,
  properties: {
    _id: {
      bsonType: "string",
      pattern:
        "^(player\\.(daily_routines|check_ins|ai_coach|kidex_results)|parent\\.(observations|ai_coach|kidex_results)|coach\\.(workspace|ai_coach|kidex_assignments|kidex_results)|conductor\\.(kidex_surveys|kidex_assessments|kidex_review_publish|culture_pulse))$",
    },
    role: { enum: ["player", "parent", "coach", "conductor"] },
    functionId: {
      enum: [
        "daily_routines",
        "check_ins",
        "ai_coach",
        "kidex_results",
        "observations",
        "workspace",
        "kidex_assignments",
        "kidex_surveys",
        "kidex_assessments",
        "kidex_review_publish",
        "culture_pulse",
      ],
    },
    enabled: { bsonType: "bool" },
    revision: { bsonType: "int", minimum: 1 },
    createdAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    createdByIdentityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    updatedAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    updatedByIdentityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
  },
};

const kidexSurveySourceSchema = {
  bsonType: "object",
  required: ["instrumentId", "version", "commit", "digest"],
  additionalProperties: false,
  properties: {
    instrumentId: { enum: ["kidex-rapid", "kidex-full"] },
    version: { bsonType: "string", maxLength: 32 },
    commit: { bsonType: "string", pattern: "^[a-f0-9]{40}$" },
    digest: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
  },
};

const kidexSurveySectionSchema = {
  bsonType: "object",
  required: ["id", "label", "domain", "weight"],
  additionalProperties: false,
  properties: {
    id: { bsonType: "string", minLength: 1, maxLength: 80 },
    label: { bsonType: "string", minLength: 1, maxLength: 120 },
    domain: { enum: ["movement", "social", "mental", null] },
    weight: { bsonType: ["double", "int", "null"], minimum: 0, maximum: 1 },
  },
};

const kidexSurveyItemSchema = {
  bsonType: "object",
  required: [
    "id",
    "sectionId",
    "title",
    "prompt",
    "type",
    "required",
    "min",
    "max",
    "options",
    "maxLength",
  ],
  additionalProperties: false,
  properties: {
    id: { bsonType: "string", pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$" },
    sectionId: { bsonType: "string", minLength: 1, maxLength: 80 },
    title: { bsonType: "string", minLength: 1, maxLength: 120 },
    prompt: { bsonType: "string", minLength: 1, maxLength: 2000 },
    type: { enum: ["rating", "single_choice", "multi_choice", "short_text"] },
    required: { bsonType: "bool" },
    min: { bsonType: ["int", "null"], minimum: 1, maximum: 10 },
    max: { bsonType: ["int", "null"], minimum: 1, maximum: 10 },
    options: {
      bsonType: ["array", "null"],
      minItems: 2,
      maxItems: 20,
      items: { bsonType: "string", minLength: 1, maxLength: 2000 },
    },
    maxLength: { bsonType: ["int", "null"], minimum: 1, maximum: 2000 },
  },
};

const kidexSurveyContentSchema = {
  bsonType: "object",
  required: [
    "title",
    "description",
    "locale",
    "sourceInstrumentRef",
    "scoringModelRef",
    "responseScale",
    "sections",
    "items",
  ],
  additionalProperties: false,
  properties: {
    title: { bsonType: "string", minLength: 1, maxLength: 120 },
    description: { bsonType: "string", maxLength: 2000 },
    locale: { enum: ["hu"] },
    sourceInstrumentRef: {
      ...kidexSurveySourceSchema,
      bsonType: ["object", "null"],
    },
    scoringModelRef: {
      bsonType: ["string", "null"],
      maxLength: 100,
    },
    responseScale: {
      bsonType: "object",
      required: ["id", "minimum", "maximum"],
      additionalProperties: false,
      properties: {
        id: { bsonType: "string", minLength: 1, maxLength: 100 },
        minimum: { bsonType: "int", minimum: 1, maximum: 10 },
        maximum: { bsonType: "int", minimum: 1, maximum: 10 },
      },
    },
    sections: {
      bsonType: "array",
      maxItems: 10,
      items: kidexSurveySectionSchema,
    },
    items: {
      bsonType: "array",
      maxItems: 100,
      items: kidexSurveyItemSchema,
    },
  },
};

const kidexSurveyPublishedVersionSchema = {
  bsonType: "object",
  required: [
    "version",
    "digest",
    "content",
    "createdAt",
    "publishedAt",
    "publishedByIdentityHash",
  ],
  additionalProperties: false,
  properties: {
    version: { bsonType: "int", minimum: 1 },
    digest: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    content: kidexSurveyContentSchema,
    createdAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    publishedAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    publishedByIdentityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
  },
};

const kidexSurveyTemplateSchema = {
  bsonType: "object",
  required: [
    "_id",
    "id",
    "tenantId",
    "ownerScope",
    "createdByIdentityHash",
    "updatedByIdentityHash",
    "revision",
    "status",
    "draft",
    "publishedVersions",
    "submittedAt",
    "submittedByIdentityHash",
    "createdAt",
    "updatedAt",
  ],
  additionalProperties: false,
  properties: {
    _id: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
    id: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
    tenantId: { enum: ["habi"] },
    ownerScope: { enum: ["system"] },
    createdByIdentityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    updatedByIdentityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    revision: { bsonType: "int", minimum: 1 },
    status: { enum: ["draft", "in_review", "published", "retired"] },
    draft: { ...kidexSurveyContentSchema, bsonType: ["object", "null"] },
    publishedVersions: {
      bsonType: "array",
      maxItems: 100,
      items: kidexSurveyPublishedVersionSchema,
    },
    submittedAt: {
      bsonType: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    submittedByIdentityHash: {
      bsonType: ["string", "null"],
      pattern: "^[a-f0-9]{64}$",
    },
    createdAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    updatedAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
  },
};

const kidexAssignmentSchema = {
  bsonType: "object",
  required: [
    "_id",
    "id",
    "tenantId",
    "playerId",
    "templateId",
    "templateVersion",
    "conductorIdentityHash",
    "coachActorId",
    "status",
    "revision",
    "createdAt",
    "updatedAt",
    "expiresAt",
    "revokedAt",
    "retentionPolicyId",
  ],
  additionalProperties: false,
  properties: {
    _id: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
    id: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
    tenantId: {
      bsonType: "string",
      pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$",
    },
    playerId: {
      bsonType: "string",
      pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$",
    },
    templateId: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
    templateVersion: { bsonType: "int", minimum: 1 },
    conductorIdentityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    coachActorId: {
      bsonType: "string",
      pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$",
    },
    status: { enum: ["active", "expired", "revoked"] },
    revision: { bsonType: "int", minimum: 1 },
    createdAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    updatedAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    expiresAt: {
      bsonType: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    revokedAt: {
      bsonType: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    retentionPolicyId: {
      bsonType: "string",
      pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$",
    },
  },
};
const kidexAnswerSchema = {
  bsonType: "object",
  required: ["itemId", "value", "answeredAt"],
  additionalProperties: false,
  properties: {
    itemId: { bsonType: "string", pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$" },
    value: {
      bsonType: ["int", "string", "array"],
      maxLength: 2000,
      maxItems: 20,
      items: { bsonType: "string", maxLength: 2000 },
    },
    answeredAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    confidence: { enum: ["low", "medium", "high"] },
  },
};
const kidexQualitySchema = {
  bsonType: ["object", "null"],
  required: [
    "modelVersion",
    "score",
    "state",
    "coverage",
    "lowConfidenceRatio",
    "domainVariance",
    "reasons",
    "computedAt",
  ],
  additionalProperties: false,
  properties: {
    modelVersion: { enum: ["kidex-assessment-quality-v1"] },
    score: { bsonType: "int", minimum: 0, maximum: 100 },
    state: { enum: ["ready", "review_needed", "insufficient"] },
    coverage: {
      bsonType: ["double", "int", "long", "decimal"],
      minimum: 0,
      maximum: 1,
    },
    lowConfidenceRatio: {
      bsonType: ["double", "int", "long", "decimal"],
      minimum: 0,
      maximum: 1,
    },
    domainVariance: {
      bsonType: ["double", "int", "long", "decimal"],
      minimum: 0,
    },
    reasons: {
      bsonType: "array",
      items: {
        bsonType: "object",
        required: ["code", "severity", "messageKey", "message"],
        additionalProperties: false,
        properties: {
          code: {
            enum: [
              "low_domain_coverage",
              "low_scorer_confidence",
              "missing_observer_context",
              "missing_evidence",
              "large_domain_variance",
              "quality_derivation_failed",
            ],
          },
          severity: { enum: ["warning", "blocking"] },
          messageKey: { bsonType: "string", maxLength: 100 },
          message: { bsonType: "string", maxLength: 300 },
        },
      },
    },
    computedAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
  },
};
const kidexResultSnapshotSchema = {
  bsonType: "object",
  required: [
    "schemaVersion",
    "sourceAttemptRevision",
    "instrumentRef",
    "scoringModelRef",
    "answerDigest",
    "score",
    "quality",
    "consentSnapshot",
    "computedAt",
    "digest",
  ],
  additionalProperties: false,
  properties: {
    schemaVersion: { bsonType: "int", enum: [1] },
    sourceAttemptRevision: { bsonType: "int", minimum: 1 },
    instrumentRef: {
      bsonType: "object",
      required: ["templateId", "version", "digest"],
      additionalProperties: false,
      properties: {
        templateId: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
        version: { bsonType: "int", minimum: 1 },
        digest: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
      },
    },
    scoringModelRef: { bsonType: ["string", "null"], maxLength: 100 },
    answerDigest: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    score: {
      bsonType: "object",
      required: ["domainAverages", "ski", "answered", "total"],
      additionalProperties: false,
      properties: {
        domainAverages: {
          bsonType: "object",
          required: ["movement", "social", "mental"],
          additionalProperties: false,
          properties: {
            movement: {
              bsonType: ["double", "int", "long", "decimal", "null"],
            },
            social: { bsonType: ["double", "int", "long", "decimal", "null"] },
            mental: { bsonType: ["double", "int", "long", "decimal", "null"] },
          },
        },
        ski: { bsonType: ["double", "int", "long", "decimal", "null"] },
        answered: { bsonType: "int", minimum: 0, maximum: 100 },
        total: { bsonType: "int", minimum: 0, maximum: 100 },
      },
    },
    quality: kidexQualitySchema,
    consentSnapshot: { bsonType: "null" },
    computedAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    digest: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
  },
};
const kidexAttemptSchema = {
  bsonType: "object",
  required: [
    "_id",
    "id",
    "assignmentId",
    "tenantId",
    "playerId",
    "templateId",
    "templateVersion",
    "conductorIdentityHash",
    "revision",
    "status",
    "answers",
    "createdAt",
    "updatedAt",
    "completedAt",
    "resultStatus",
    "reviewedAt",
    "reviewedByIdentityHash",
    "publishedAt",
    "publishedByIdentityHash",
    "retentionPolicyId",
  ],
  additionalProperties: false,
  properties: {
    _id: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
    id: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
    assignmentId: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
    tenantId: {
      bsonType: "string",
      pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$",
    },
    playerId: {
      bsonType: "string",
      pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$",
    },
    templateId: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
    templateVersion: { bsonType: "int", minimum: 1 },
    conductorIdentityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    revision: { bsonType: "int", minimum: 1 },
    status: { enum: ["started", "completed", "interrupted"] },
    answers: { bsonType: "array", maxItems: 100, items: kidexAnswerSchema },
    createdAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    updatedAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    completedAt: {
      bsonType: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    resultStatus: {
      enum: [
        null,
        "pending_review",
        "approved",
        "rejected",
        "needs_revision",
        "published",
        "withdrawn",
      ],
    },
    reviewedAt: {
      bsonType: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    reviewedByIdentityHash: {
      bsonType: ["string", "null"],
      pattern: "^[a-f0-9]{64}$",
    },
    publishedAt: {
      bsonType: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    publishedByIdentityHash: {
      bsonType: ["string", "null"],
      pattern: "^[a-f0-9]{64}$",
    },
    resultSnapshot: kidexResultSnapshotSchema,
    retentionPolicyId: {
      bsonType: "string",
      pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$",
    },
  },
};

const culturePulseSchema = {
  bsonType: "object",
  required: [
    "_id",
    "id",
    "tenantId",
    "schemaVersion",
    "revision",
    "retentionPolicyId",
    "title",
    "targetRole",
    "status",
    "minResponses",
    "responseCount",
    "dimensionSums",
    "opensAt",
    "closesAt",
    "createdAt",
    "updatedAt",
    "createdByIdentityHash",
    "closedAt",
    "closedByIdentityHash",
  ],
  additionalProperties: false,
  properties: {
    _id: { bsonType: "string", pattern: "^[a-f0-9-]{36}$" },
    id: { bsonType: "string", pattern: "^[a-f0-9-]{36}$" },
    tenantId: { enum: ["habi"] },
    schemaVersion: { bsonType: "int", enum: [1] },
    revision: { bsonType: "int", minimum: 1 },
    retentionPolicyId: {
      bsonType: "string",
      pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$",
    },
    title: { bsonType: "string", minLength: 1, maxLength: 120 },
    targetRole: { enum: ["athlete", "caregiver", "staff"] },
    status: { enum: ["active", "closed"] },
    minResponses: { bsonType: "int", minimum: 3, maximum: 30 },
    responseCount: { bsonType: "int", minimum: 0 },
    dimensionSums: {
      bsonType: "object",
      required: [
        "trust",
        "belonging",
        "enjoyment",
        "voice",
        "safety",
        "adultBehavior",
        "communication",
        "pressure",
      ],
      additionalProperties: false,
      properties: Object.fromEntries(
        [
          "trust",
          "belonging",
          "enjoyment",
          "voice",
          "safety",
          "adultBehavior",
          "communication",
          "pressure",
        ].map((key) => [key, { bsonType: "int", minimum: 0 }]),
      ),
    },
    opensAt: { bsonType: "string" },
    closesAt: { bsonType: ["string", "null"] },
    createdAt: { bsonType: "string" },
    updatedAt: { bsonType: "string" },
    createdByIdentityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    closedAt: { bsonType: ["string", "null"] },
    closedByIdentityHash: {
      bsonType: ["string", "null"],
      pattern: "^[a-f0-9]{64}$",
    },
  },
};
const culturePulseTokenSchema = {
  bsonType: "object",
  required: [
    "_id",
    "launchId",
    "createdAt",
    "expiresAt",
    "consumedAt",
    "redemptionKeyHash",
    "redemptionDigest",
  ],
  additionalProperties: false,
  properties: {
    _id: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    launchId: { bsonType: "string", pattern: "^[a-f0-9-]{36}$" },
    createdAt: { bsonType: "string" },
    expiresAt: { bsonType: "date" },
    consumedAt: { bsonType: ["string", "null"] },
    redemptionKeyHash: {
      bsonType: ["string", "null"],
      pattern: "^[a-f0-9]{64}$",
    },
    redemptionDigest: {
      bsonType: ["string", "null"],
      pattern: "^[a-f0-9]{64}$",
    },
  },
};

const ssoOwnerHandoffSchema = {
  bsonType: "object",
  required: [
    "_id",
    "tokenHash",
    "ownerHash",
    "bindingHash",
    "createdAt",
    "boundAt",
    "expiresAt",
    "consumedAt",
  ],
  additionalProperties: false,
  properties: {
    _id: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
    tokenHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    ownerHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
    bindingHash: { bsonType: ["string", "null"], pattern: "^[a-f0-9]{64}$" },
    createdAt: {
      bsonType: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    boundAt: {
      bsonType: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
    expiresAt: { bsonType: "date" },
    consumedAt: {
      bsonType: ["string", "null"],
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
    },
  },
};

function normalizeStoredDates(value) {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(normalizeStoredDates);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => key !== "_id")
        .map(([key, nested]) => [key, normalizeStoredDates(nested)]),
    );
  }
  return value;
}

export function validateContractDocument(collection, document) {
  if (collection === "habi_sso_owner_links") {
    if (!validateSsoOwnerLink(document))
      throw new Error("DOCUMENT_CONTRACT_INVALID:sso_owner_link");
    return true;
  }
  if (collection === "habi_sso_owner_sessions") {
    if (!validateSsoOwnerSession(document))
      throw new Error("DOCUMENT_CONTRACT_INVALID:sso_owner_session");
    return true;
  }
  if (collection === "habi_sso_owner_handoffs") {
    if (!validateSsoOwnerHandoff(document))
      throw new Error("DOCUMENT_CONTRACT_INVALID:sso_owner_handoff");
    return true;
  }
  if (collection === "habi_role_invitations") {
    if (!validateRoleInvitation(document))
      throw new Error("DOCUMENT_CONTRACT_INVALID:role_invitation");
    return true;
  }
  if (collection === "habi_role_requests") {
    if (!validateRoleRequest(document))
      throw new Error("DOCUMENT_CONTRACT_INVALID:role_request");
    return true;
  }
  if (collection === "habi_kidex_conductor_grants") {
    if (!validateKidexConductorGrant(document))
      throw new Error("DOCUMENT_CONTRACT_INVALID:kidex_conductor_grant");
    return true;
  }
  if (collection === "habi_kidex_survey_templates") {
    if (!validateKidexSurveyTemplate(document))
      throw new Error("DOCUMENT_CONTRACT_INVALID:kidex_survey_template");
    return true;
  }
  if (collection === "habi_kidex_conductor_assignments") {
    if (!validateKidexAssignment(document))
      throw new Error("DOCUMENT_CONTRACT_INVALID:kidex_assignment");
    return true;
  }
  if (collection === "habi_kidex_attempts") {
    if (!validateKidexAttempt(document))
      throw new Error("DOCUMENT_CONTRACT_INVALID:kidex_attempt");
    return true;
  }
  if (
    collection === "habi_kidex_culture_pulses" ||
    collection === "habi_kidex_culture_pulse_tokens"
  ) {
    const schema = collection.endsWith("_tokens")
      ? culturePulseTokenSchema
      : culturePulseSchema;
    const required = schema.required;
    const shapeValid =
      document &&
      typeof document === "object" &&
      !Array.isArray(document) &&
      Object.keys(document).length === required.length &&
      required.every((key) => Object.hasOwn(document, key));
    const tokenValid =
      collection.endsWith("_tokens") &&
      shapeValid &&
      /^[a-f0-9]{64}$/.test(document._id) &&
      /^[a-f0-9-]{36}$/.test(document.launchId) &&
      isIsoTimestamp(document.createdAt) &&
      document.expiresAt instanceof Date &&
      Number.isFinite(document.expiresAt.getTime()) &&
      (document.consumedAt === null || isIsoTimestamp(document.consumedAt)) &&
      (document.redemptionKeyHash === null ||
        /^[a-f0-9]{64}$/.test(document.redemptionKeyHash)) &&
      (document.redemptionDigest === null ||
        /^[a-f0-9]{64}$/.test(document.redemptionDigest));
    const pulseValid =
      collection.endsWith("_pulses") &&
      shapeValid &&
      /^[a-f0-9-]{36}$/.test(document.id) &&
      document._id === document.id &&
      document.tenantId === "habi" &&
      document.schemaVersion === 1 &&
      Number.isSafeInteger(document.revision) &&
      document.revision > 0 &&
      /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(document.retentionPolicyId) &&
      typeof document.title === "string" &&
      document.title.length >= 1 &&
      document.title.length <= 120 &&
      ["athlete", "caregiver", "staff"].includes(document.targetRole) &&
      ["active", "closed"].includes(document.status) &&
      Number.isSafeInteger(document.minResponses) &&
      document.minResponses >= 3 &&
      document.minResponses <= 30 &&
      Number.isSafeInteger(document.responseCount) &&
      document.responseCount >= 0 &&
      document.dimensionSums &&
      Object.keys(document.dimensionSums).length === 8 &&
      Object.values(document.dimensionSums).every(
        (value) => Number.isSafeInteger(value) && value >= 0,
      ) &&
      isIsoTimestamp(document.opensAt) &&
      (document.closesAt === null || isIsoTimestamp(document.closesAt)) &&
      isIsoTimestamp(document.createdAt) &&
      isIsoTimestamp(document.updatedAt) &&
      /^[a-f0-9]{64}$/.test(document.createdByIdentityHash) &&
      (document.closedAt === null || isIsoTimestamp(document.closedAt)) &&
      (document.closedByIdentityHash === null ||
        /^[a-f0-9]{64}$/.test(document.closedByIdentityHash));
    if (!tokenValid && !pulseValid)
      throw new Error("DOCUMENT_CONTRACT_INVALID:culture_pulse");
    return true;
  }
  if (collection === "habi_kidex_reliability_alerts") {
    const codes = [
      "low_domain_coverage",
      "low_scorer_confidence",
      "missing_observer_context",
      "missing_evidence",
      "large_domain_variance",
      "quality_derivation_failed",
    ];
    const valid =
      document &&
      Object.keys(document).sort().join(",") ===
        "_id,acknowledgedAt,acknowledgedByIdentityHash,attemptId,code,detectorVersion,messageKey,resolutionNote,retentionPolicyId,severity,snapshotDigest,tenantId,updatedAt" &&
      /^[a-f0-9]{48}$/.test(document._id ?? "") &&
      /^[a-f0-9]{48}$/.test(document.attemptId ?? "") &&
      /^[a-f0-9]{64}$/.test(document.snapshotDigest ?? "") &&
      /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(document.tenantId ?? "") &&
      codes.includes(document.code) &&
      ["warning", "blocking"].includes(document.severity) &&
      typeof document.detectorVersion === "string" &&
      document.detectorVersion.length <= 100 &&
      typeof document.messageKey === "string" &&
      document.messageKey.length <= 100 &&
      (document.acknowledgedAt === null ||
        typeof document.acknowledgedAt === "string") &&
      (document.acknowledgedByIdentityHash === null ||
        /^[a-f0-9]{64}$/.test(document.acknowledgedByIdentityHash)) &&
      (document.resolutionNote === null ||
        (typeof document.resolutionNote === "string" &&
          document.resolutionNote.length <= 1000)) &&
      typeof document.updatedAt === "string" &&
      typeof document.retentionPolicyId === "string" &&
      document.retentionPolicyId.length <= 128;
    if (!valid)
      throw new Error("DOCUMENT_CONTRACT_INVALID:kidex_reliability_alert");
    return true;
  }
  if (collection === "session_sso_credentials") {
    if (!validateSessionSsoCredential(document)) {
      throw new Error("DOCUMENT_CONTRACT_INVALID:session_sso_credential");
    }
    return true;
  }
  if (collection === "auth_transactions") {
    const candidate = { ...document };
    if (typeof candidate.createdAt === "string")
      candidate.createdAt = new Date(candidate.createdAt);
    if (typeof candidate.expiresAt === "string")
      candidate.expiresAt = new Date(candidate.expiresAt);
    if (typeof candidate.consumedAt === "string")
      candidate.consumedAt = new Date(candidate.consumedAt);
    const valid = validateInternalAuthTransaction(candidate);
    if (!valid) throw new Error("DOCUMENT_CONTRACT_INVALID:auth_transaction");
    return true;
  }
  const validator = compiled.get(collection);
  if (!validator) throw new Error("COLLECTION_SCHEMA_UNKNOWN");
  const valid = validator(normalizeStoredDates(document));
  if (!valid) {
    const details = (validator.errors ?? [])
      .map(({ instancePath, keyword }) => `${instancePath || "/"}:${keyword}`)
      .join(",");
    throw new Error(`DOCUMENT_CONTRACT_INVALID:${details}`);
  }
  return true;
}

function isIsoTimestamp(value) {
  return (
    typeof value === "string" &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  );
}

function validateSsoOwnerLink(document) {
  return (
    document &&
    typeof document === "object" &&
    !Array.isArray(document) &&
    Object.keys(document).every((key) =>
      ["_id", "ownerHash", "linkMethod", "linkedAt"].includes(key),
    ) &&
    /^[a-f0-9]{64}$/.test(document._id) &&
    /^[a-f0-9]{64}$/.test(document.ownerHash) &&
    ["verified_legacy_cookie", "sso_identity"].includes(document.linkMethod) &&
    isIsoTimestamp(document.linkedAt)
  );
}

function validateSsoOwnerSession(document) {
  const required = [
    "_id",
    "tokenHash",
    "identityHash",
    "ownerHash",
    "createdAt",
    "lastSeenAt",
    "expiresAt",
    "revokedAt",
  ];
  const optional = ["issuer", "subject", "permissionRole", "displayName"];
  return (
    document &&
    typeof document === "object" &&
    !Array.isArray(document) &&
    required.every((key) => Object.hasOwn(document, key)) &&
    Object.keys(document).every(
      (key) => required.includes(key) || optional.includes(key),
    ) &&
    /^[a-f0-9]{48}$/.test(document._id) &&
    /^[a-f0-9]{64}$/.test(document.tokenHash) &&
    /^[a-f0-9]{64}$/.test(document.identityHash) &&
    /^[a-f0-9]{64}$/.test(document.ownerHash) &&
    isIsoTimestamp(document.createdAt) &&
    isIsoTimestamp(document.lastSeenAt) &&
    document.expiresAt instanceof Date &&
    Number.isFinite(document.expiresAt.getTime()) &&
    (document.issuer === undefined ||
      (typeof document.issuer === "string" &&
        document.issuer.startsWith("https://") &&
        document.issuer.length <= 500)) &&
    (document.subject === undefined ||
      (typeof document.subject === "string" &&
        document.subject.length > 0 &&
        document.subject.length <= 300)) &&
    (document.permissionRole === undefined ||
      ["user", "admin"].includes(document.permissionRole)) &&
    (document.displayName === undefined ||
      (typeof document.displayName === "string" &&
        document.displayName.trim().length > 0 &&
        document.displayName.length <= 100)) &&
    (document.revokedAt === null || isIsoTimestamp(document.revokedAt))
  );
}

function validateRoleInvitation(document) {
  return Boolean(
    document &&
      typeof document === "object" &&
      !Array.isArray(document) &&
      Object.keys(document).every((key) =>
        [
          "_id",
          "id",
          "tokenHash",
          "tenantId",
          "role",
          "playerId",
          "playerDisplayName",
          "createdByIdentityHash",
          "targetIdentityHash",
          "createdAt",
          "expiresAt",
          "claimedAt",
          "claimedIdentityHash",
          "revokedAt",
        ].includes(key),
      ) &&
      [
        "id",
        "tokenHash",
        "tenantId",
        "role",
        "playerId",
        "createdByIdentityHash",
        "createdAt",
        "expiresAt",
        "claimedAt",
        "claimedIdentityHash",
        "revokedAt",
      ].every((key) => Object.hasOwn(document, key)) &&
      /^[a-f0-9]{48}$/.test(document.id) &&
      /^[a-f0-9]{64}$/.test(document.tokenHash) &&
      /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(document.tenantId) &&
      ["player", "parent", "coach"].includes(document.role) &&
      (document.playerId === null ||
        /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(document.playerId)) &&
      /^[a-f0-9]{64}$/.test(document.createdByIdentityHash) &&
      (document.targetIdentityHash === undefined ||
        /^[a-f0-9]{64}$/.test(document.targetIdentityHash)) &&
      isIsoTimestamp(document.createdAt) &&
      document.expiresAt instanceof Date &&
      Number.isFinite(document.expiresAt.getTime()) &&
      (document.claimedAt === null || isIsoTimestamp(document.claimedAt)) &&
      (document.claimedIdentityHash === null ||
        /^[a-f0-9]{64}$/.test(document.claimedIdentityHash)) &&
      (document.revokedAt === null || isIsoTimestamp(document.revokedAt)) &&
      ((document.role === "coach" && document.playerId === null) ||
        (document.role !== "coach" && typeof document.playerId === "string")) &&
      (document.playerDisplayName === undefined ||
        (document.role === "player" &&
          typeof document.playerDisplayName === "string" &&
          document.playerDisplayName.trim().length > 0 &&
          document.playerDisplayName.length <= 100)),
  );
}

function validateRoleRequest(document) {
  return Boolean(
    document &&
      typeof document === "object" &&
      !Array.isArray(document) &&
      Object.keys(document).every((key) =>
        [
          "_id",
          "id",
          "tenantId",
          "actorId",
          "identityHash",
          "role",
          "displayName",
          "status",
          "invitationId",
          "createdAt",
          "updatedAt",
          "retentionPolicyId",
        ].includes(key),
      ) &&
      [
        "id",
        "tenantId",
        "actorId",
        "identityHash",
        "role",
        "displayName",
        "status",
        "invitationId",
        "createdAt",
        "updatedAt",
        "retentionPolicyId",
      ].every((key) => Object.hasOwn(document, key)) &&
      /^[a-f0-9]{48}$/.test(document.id) &&
      /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(document.tenantId) &&
      /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(document.actorId) &&
      /^[a-f0-9]{64}$/.test(document.identityHash) &&
      ["player", "parent", "coach"].includes(document.role) &&
      typeof document.displayName === "string" &&
      document.displayName.trim().length >= 2 &&
      document.displayName.length <= 100 &&
      ["pending", "invitation-issued", "declined"].includes(document.status) &&
      (document.invitationId === null ||
        /^[a-f0-9]{48}$/.test(document.invitationId)) &&
      isIsoTimestamp(document.createdAt) &&
      isIsoTimestamp(document.updatedAt) &&
      /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(document.retentionPolicyId),
  );
}

function validateSsoOwnerHandoff(document) {
  const required = [
    "_id",
    "tokenHash",
    "ownerHash",
    "bindingHash",
    "createdAt",
    "boundAt",
    "expiresAt",
    "consumedAt",
  ];
  return Boolean(
    document &&
      typeof document === "object" &&
      !Array.isArray(document) &&
      required.every((key) => Object.hasOwn(document, key)) &&
      Object.keys(document).every((key) => required.includes(key)) &&
      /^[a-f0-9]{48}$/.test(document._id) &&
      /^[a-f0-9]{64}$/.test(document.tokenHash) &&
      /^[a-f0-9]{64}$/.test(document.ownerHash) &&
      (document.bindingHash === null ||
        /^[a-f0-9]{64}$/.test(document.bindingHash)) &&
      isIsoTimestamp(document.createdAt) &&
      (document.boundAt === null || isIsoTimestamp(document.boundAt)) &&
      document.expiresAt instanceof Date &&
      Number.isFinite(document.expiresAt.getTime()) &&
      (document.consumedAt === null || isIsoTimestamp(document.consumedAt)),
  );
}

export function mongoValidatorForCollection(collection) {
  if (collection === "session_sso_credentials")
    return { $jsonSchema: sessionSsoCredentialMongoSchema };
  if (collection === "auth_transactions")
    return { $jsonSchema: authTransactionSchema };
  if (collection === "habi_sso_owner_links")
    return { $jsonSchema: ssoOwnerLinkSchema };
  if (collection === "habi_sso_owner_sessions")
    return { $jsonSchema: ssoOwnerSessionSchema };
  if (collection === "habi_sso_owner_handoffs")
    return { $jsonSchema: ssoOwnerHandoffSchema };
  if (collection === "habi_role_invitations")
    return { $jsonSchema: roleInvitationSchema };
  if (collection === "habi_role_requests")
    return { $jsonSchema: roleRequestSchema };
  if (collection === "habi_kidex_conductor_grants")
    return { $jsonSchema: kidexConductorGrantSchema };
  if (collection === "habi_kidex_capabilities")
    return { $jsonSchema: kidexCapabilitySchema };
  if (collection === "habi_kidex_survey_templates")
    return { $jsonSchema: kidexSurveyTemplateSchema };
  if (collection === "habi_kidex_conductor_assignments")
    return { $jsonSchema: kidexAssignmentSchema };
  if (collection === "habi_kidex_attempts")
    return { $jsonSchema: kidexAttemptSchema };
  if (collection === "habi_kidex_culture_pulses")
    return { $jsonSchema: culturePulseSchema };
  if (collection === "habi_kidex_culture_pulse_tokens")
    return { $jsonSchema: culturePulseTokenSchema };
  if (collection === "habi_kidex_reliability_alerts")
    throw new Error("MIGRATION_OWNS_COLLECTION_VALIDATOR");
  const definition = COLLECTION_SCHEMA[collection];
  if (!definition) throw new Error("COLLECTION_SCHEMA_UNKNOWN");
  return {
    $jsonSchema: mongoSchema(contract.$defs[definition], new Set(), collection),
  };
}

function validateKidexConductorGrant(document) {
  const required = Object.keys(kidexConductorGrantSchema.properties);
  return Boolean(
    document &&
      typeof document === "object" &&
      !Array.isArray(document) &&
      required.every((key) => Object.hasOwn(document, key)) &&
      Object.keys(document).every((key) => required.includes(key)) &&
      /^[a-f0-9]{64}$/.test(document._id) &&
      document._id === document.identityHash &&
      ["active", "revoked"].includes(document.status) &&
      Number.isSafeInteger(document.revision) &&
      document.revision > 0 &&
      isIsoTimestamp(document.createdAt) &&
      isIsoTimestamp(document.updatedAt) &&
      /^[a-f0-9]{64}$/.test(document.createdByIdentityHash) &&
      /^[a-f0-9]{64}$/.test(document.updatedByIdentityHash) &&
      (document.revokedAt === null || isIsoTimestamp(document.revokedAt)) &&
      (document.revokedByIdentityHash === null ||
        /^[a-f0-9]{64}$/.test(document.revokedByIdentityHash)) &&
      ((document.status === "active" &&
        document.revokedAt === null &&
        document.revokedByIdentityHash === null) ||
        (document.status === "revoked" &&
          document.revokedAt !== null &&
          document.revokedByIdentityHash !== null)),
  );
}

function exactObject(document, required, optional = []) {
  return (
    document &&
    typeof document === "object" &&
    !Array.isArray(document) &&
    required.every((key) => Object.hasOwn(document, key)) &&
    Object.keys(document).every(
      (key) => required.includes(key) || optional.includes(key),
    )
  );
}

function validateKidexSurveyContent(content) {
  if (
    !exactObject(content, [
      "title",
      "description",
      "locale",
      "sourceInstrumentRef",
      "scoringModelRef",
      "responseScale",
      "sections",
      "items",
    ]) ||
    typeof content.title !== "string" ||
    content.title.trim().length < 1 ||
    content.title.length > 120 ||
    typeof content.description !== "string" ||
    content.description.length > 2000 ||
    content.locale !== "hu" ||
    (content.scoringModelRef !== null &&
      (typeof content.scoringModelRef !== "string" ||
        content.scoringModelRef.length > 100)) ||
    !exactObject(content.responseScale, ["id", "minimum", "maximum"]) ||
    typeof content.responseScale.id !== "string" ||
    !Number.isInteger(content.responseScale.minimum) ||
    !Number.isInteger(content.responseScale.maximum) ||
    content.responseScale.minimum < 1 ||
    content.responseScale.maximum > 10 ||
    content.responseScale.minimum > content.responseScale.maximum ||
    !Array.isArray(content.sections) ||
    content.sections.length > 10 ||
    !Array.isArray(content.items) ||
    content.items.length > 100
  )
    return false;
  if (
    content.sourceInstrumentRef !== null &&
    (!exactObject(content.sourceInstrumentRef, [
      "instrumentId",
      "version",
      "commit",
      "digest",
    ]) ||
      !["kidex-rapid", "kidex-full"].includes(
        content.sourceInstrumentRef.instrumentId,
      ) ||
      typeof content.sourceInstrumentRef.version !== "string" ||
      !/^[a-f0-9]{40}$/.test(content.sourceInstrumentRef.commit) ||
      !/^[a-f0-9]{64}$/.test(content.sourceInstrumentRef.digest))
  )
    return false;
  const sectionIds = new Set();
  for (const section of content.sections) {
    if (
      !exactObject(section, ["id", "label", "domain", "weight"]) ||
      typeof section.id !== "string" ||
      section.id.length < 1 ||
      section.id.length > 80 ||
      sectionIds.has(section.id) ||
      typeof section.label !== "string" ||
      section.label.trim().length < 1 ||
      section.label.length > 120 ||
      !["movement", "social", "mental", null].includes(section.domain) ||
      (section.weight !== null &&
        (typeof section.weight !== "number" ||
          !Number.isFinite(section.weight) ||
          section.weight < 0 ||
          section.weight > 1))
    )
      return false;
    sectionIds.add(section.id);
  }
  const itemIds = new Set();
  for (const item of content.items) {
    if (
      !exactObject(item, [
        "id",
        "sectionId",
        "title",
        "prompt",
        "type",
        "required",
        "min",
        "max",
        "options",
        "maxLength",
      ]) ||
      typeof item.id !== "string" ||
      !/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(item.id) ||
      itemIds.has(item.id) ||
      !sectionIds.has(item.sectionId) ||
      typeof item.title !== "string" ||
      item.title.trim().length < 1 ||
      item.title.length > 120 ||
      typeof item.prompt !== "string" ||
      item.prompt.trim().length < 1 ||
      item.prompt.length > 2000 ||
      typeof item.required !== "boolean"
    )
      return false;
    itemIds.add(item.id);
    if (item.type === "rating") {
      if (
        !Number.isInteger(item.min) ||
        !Number.isInteger(item.max) ||
        item.min < 1 ||
        item.max > 10 ||
        item.min >= item.max ||
        item.options !== null ||
        item.maxLength !== null
      )
        return false;
    } else if (item.type === "single_choice" || item.type === "multi_choice") {
      if (
        item.min !== null ||
        item.max !== null ||
        item.maxLength !== null ||
        !Array.isArray(item.options) ||
        item.options.length < 2 ||
        item.options.length > 20 ||
        item.options.some(
          (option) =>
            typeof option !== "string" ||
            option.trim().length < 1 ||
            option.length > 2000,
        )
      )
        return false;
    } else if (item.type === "short_text") {
      if (
        item.min !== null ||
        item.max !== null ||
        item.options !== null ||
        !Number.isInteger(item.maxLength) ||
        item.maxLength < 1 ||
        item.maxLength > 2000
      )
        return false;
    } else return false;
  }
  return true;
}

function validateKidexSurveyTemplate(document) {
  const topLevel = [
    "_id",
    "id",
    "tenantId",
    "ownerScope",
    "createdByIdentityHash",
    "updatedByIdentityHash",
    "revision",
    "status",
    "draft",
    "publishedVersions",
    "submittedAt",
    "submittedByIdentityHash",
    "createdAt",
    "updatedAt",
  ];
  if (
    !exactObject(document, topLevel) ||
    !/^[a-f0-9]{48}$/.test(document.id) ||
    document._id !== document.id ||
    document.tenantId !== "habi" ||
    document.ownerScope !== "system" ||
    !/^[a-f0-9]{64}$/.test(document.createdByIdentityHash) ||
    !/^[a-f0-9]{64}$/.test(document.updatedByIdentityHash) ||
    !Number.isSafeInteger(document.revision) ||
    document.revision < 1 ||
    !["draft", "in_review", "published", "retired"].includes(document.status) ||
    (document.draft !== null && !validateKidexSurveyContent(document.draft)) ||
    !Array.isArray(document.publishedVersions) ||
    document.publishedVersions.length > 100 ||
    (document.submittedAt !== null && !isIsoTimestamp(document.submittedAt)) ||
    (document.submittedByIdentityHash !== null &&
      !/^[a-f0-9]{64}$/.test(document.submittedByIdentityHash)) ||
    !isIsoTimestamp(document.createdAt) ||
    !isIsoTimestamp(document.updatedAt)
  )
    return false;
  let priorVersion = 0;
  for (const version of document.publishedVersions) {
    if (
      !exactObject(version, [
        "version",
        "digest",
        "content",
        "createdAt",
        "publishedAt",
        "publishedByIdentityHash",
      ]) ||
      !Number.isSafeInteger(version.version) ||
      version.version <= priorVersion ||
      !/^[a-f0-9]{64}$/.test(version.digest) ||
      !validateKidexSurveyContent(version.content) ||
      !isIsoTimestamp(version.createdAt) ||
      !isIsoTimestamp(version.publishedAt) ||
      !/^[a-f0-9]{64}$/.test(version.publishedByIdentityHash)
    )
      return false;
    priorVersion = version.version;
  }
  if (
    (document.status === "draft" && document.draft === null) ||
    (document.status === "in_review" &&
      (document.draft === null ||
        document.submittedAt === null ||
        document.submittedByIdentityHash === null)) ||
    (document.status === "published" &&
      (document.draft !== null || document.publishedVersions.length === 0)) ||
    (document.status === "retired" && document.draft !== null)
  )
    return false;
  return true;
}

function validateKidexAssignment(document) {
  return (
    exactObject(document, Object.keys(kidexAssignmentSchema.properties)) &&
    document._id === document.id &&
    /^[a-f0-9]{48}$/.test(document.id) &&
    /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(document.tenantId) &&
    /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(document.playerId) &&
    /^[a-f0-9]{48}$/.test(document.templateId) &&
    Number.isSafeInteger(document.templateVersion) &&
    document.templateVersion > 0 &&
    /^[a-f0-9]{64}$/.test(document.conductorIdentityHash) &&
    /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(document.coachActorId) &&
    ["active", "expired", "revoked"].includes(document.status) &&
    Number.isSafeInteger(document.revision) &&
    document.revision > 0 &&
    isIsoTimestamp(document.createdAt) &&
    isIsoTimestamp(document.updatedAt) &&
    (document.expiresAt === null || isIsoTimestamp(document.expiresAt)) &&
    (document.revokedAt === null || isIsoTimestamp(document.revokedAt)) &&
    /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(document.retentionPolicyId) &&
    ((document.status === "active" && document.revokedAt === null) ||
      (document.status === "expired" && document.revokedAt === null) ||
      (document.status === "revoked" && document.revokedAt !== null))
  );
}

function validateKidexAttempt(document) {
  if (
    !exactObject(document, kidexAttemptSchema.required, ["resultSnapshot"]) ||
    document._id !== document.id ||
    !/^[a-f0-9]{48}$/.test(document.id) ||
    !/^[a-f0-9]{48}$/.test(document.assignmentId) ||
    !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(document.tenantId) ||
    !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(document.playerId) ||
    !/^[a-f0-9]{48}$/.test(document.templateId) ||
    !Number.isSafeInteger(document.templateVersion) ||
    document.templateVersion < 1 ||
    !/^[a-f0-9]{64}$/.test(document.conductorIdentityHash) ||
    !Number.isSafeInteger(document.revision) ||
    document.revision < 1 ||
    !["started", "completed", "interrupted"].includes(document.status) ||
    !Array.isArray(document.answers) ||
    document.answers.length > 100 ||
    !isIsoTimestamp(document.createdAt) ||
    !isIsoTimestamp(document.updatedAt) ||
    (document.completedAt !== null && !isIsoTimestamp(document.completedAt)) ||
    ![
      null,
      "pending_review",
      "approved",
      "rejected",
      "needs_revision",
      "published",
      "withdrawn",
    ].includes(document.resultStatus) ||
    (document.reviewedAt !== null && !isIsoTimestamp(document.reviewedAt)) ||
    (document.reviewedByIdentityHash !== null &&
      !/^[a-f0-9]{64}$/.test(document.reviewedByIdentityHash)) ||
    (document.publishedAt !== null && !isIsoTimestamp(document.publishedAt)) ||
    (document.publishedByIdentityHash !== null &&
      !/^[a-f0-9]{64}$/.test(document.publishedByIdentityHash)) ||
    !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(document.retentionPolicyId) ||
    (document.status === "completed") !== (document.completedAt !== null) ||
    (document.status === "completed") !== (document.resultStatus !== null) ||
    [
      "approved",
      "rejected",
      "needs_revision",
      "published",
      "withdrawn",
    ].includes(document.resultStatus) !==
      (document.reviewedAt !== null &&
        document.reviewedByIdentityHash !== null) ||
    (document.resultStatus === "published") !==
      (document.publishedAt !== null &&
        document.publishedByIdentityHash !== null)
  )
    return false;
  const ids = new Set();
  return (
    document.answers.every((answer) => {
      if (
        !exactObject(
          answer,
          ["itemId", "value", "answeredAt"],
          ["confidence"],
        ) ||
        typeof answer.itemId !== "string" ||
        !/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(answer.itemId) ||
        ids.has(answer.itemId) ||
        !isIsoTimestamp(answer.answeredAt) ||
        (answer.confidence !== undefined &&
          !["low", "medium", "high"].includes(answer.confidence))
      )
        return false;
      ids.add(answer.itemId);
      return (
        (Number.isSafeInteger(answer.value) &&
          answer.value >= 1 &&
          answer.value <= 10) ||
        (typeof answer.value === "string" && answer.value.length <= 2000) ||
        (Array.isArray(answer.value) &&
          answer.value.length <= 20 &&
          answer.value.every(
            (entry) => typeof entry === "string" && entry.length <= 2000,
          ))
      );
    }) &&
    (document.resultSnapshot === undefined ||
      validateKidexResultSnapshot(document, document.resultSnapshot))
  );
}

function validateKidexResultSnapshot(attempt, snapshot) {
  return (
    attempt.status === "completed" &&
    exactObject(snapshot, Object.keys(kidexResultSnapshotSchema.properties)) &&
    snapshot.schemaVersion === 1 &&
    Number.isSafeInteger(snapshot.sourceAttemptRevision) &&
    snapshot.sourceAttemptRevision >= 1 &&
    snapshot.sourceAttemptRevision <= attempt.revision &&
    snapshot.instrumentRef?.templateId === attempt.templateId &&
    snapshot.instrumentRef?.version === attempt.templateVersion &&
    /^[a-f0-9]{64}$/.test(snapshot.instrumentRef?.digest ?? "") &&
    (snapshot.scoringModelRef === null ||
      typeof snapshot.scoringModelRef === "string") &&
    /^[a-f0-9]{64}$/.test(snapshot.answerDigest ?? "") &&
    isIsoTimestamp(snapshot.computedAt) &&
    /^[a-f0-9]{64}$/.test(snapshot.digest ?? "") &&
    snapshot.digest === digestKidexSnapshot(snapshot) &&
    snapshot.answerDigest === digestKidexValue(attempt.answers) &&
    snapshot.consentSnapshot === null &&
    snapshot.score !== null &&
    exactObject(snapshot.score, [
      "domainAverages",
      "ski",
      "answered",
      "total",
    ]) &&
    exactObject(snapshot.score.domainAverages, [
      "movement",
      "social",
      "mental",
    ]) &&
    ["movement", "social", "mental"].every(
      (domain) =>
        snapshot.score.domainAverages[domain] === null ||
        (typeof snapshot.score.domainAverages[domain] === "number" &&
          Number.isFinite(snapshot.score.domainAverages[domain])),
    ) &&
    (snapshot.score.ski === null ||
      (typeof snapshot.score.ski === "number" &&
        Number.isFinite(snapshot.score.ski))) &&
    Number.isSafeInteger(snapshot.score.answered) &&
    Number.isSafeInteger(snapshot.score.total) &&
    snapshot.score.answered >= 0 &&
    snapshot.score.total >= snapshot.score.answered &&
    (snapshot.quality === null ||
      (exactObject(snapshot.quality, [
        "modelVersion",
        "score",
        "state",
        "coverage",
        "lowConfidenceRatio",
        "domainVariance",
        "reasons",
        "computedAt",
      ]) &&
        snapshot.quality.modelVersion === "kidex-assessment-quality-v1" &&
        Number.isSafeInteger(snapshot.quality.score) &&
        snapshot.quality.score >= 0 &&
        snapshot.quality.score <= 100 &&
        ["ready", "review_needed", "insufficient"].includes(
          snapshot.quality.state,
        ) &&
        typeof snapshot.quality.coverage === "number" &&
        snapshot.quality.coverage >= 0 &&
        snapshot.quality.coverage <= 1 &&
        typeof snapshot.quality.lowConfidenceRatio === "number" &&
        snapshot.quality.lowConfidenceRatio >= 0 &&
        snapshot.quality.lowConfidenceRatio <= 1 &&
        typeof snapshot.quality.domainVariance === "number" &&
        snapshot.quality.domainVariance >= 0 &&
        Array.isArray(snapshot.quality.reasons) &&
        snapshot.quality.reasons.every(
          (item) =>
            exactObject(item, ["code", "severity", "messageKey", "message"]) &&
            [
              "low_domain_coverage",
              "low_scorer_confidence",
              "missing_observer_context",
              "missing_evidence",
              "large_domain_variance",
              "quality_derivation_failed",
            ].includes(item.code) &&
            ["warning", "blocking"].includes(item.severity) &&
            typeof item.messageKey === "string" &&
            typeof item.message === "string",
        ) &&
        isIsoTimestamp(snapshot.quality.computedAt) &&
        snapshot.quality.computedAt === snapshot.computedAt))
  );
}

function validateInternalAuthTransaction(document) {
  const schema = authTransactionSchema;
  const properties = schema.properties;
  if (!document || typeof document !== "object" || Array.isArray(document))
    return false;
  if (Object.keys(document).some((key) => !Object.hasOwn(properties, key)))
    return false;
  if (schema.required.some((key) => !Object.hasOwn(document, key)))
    return false;
  for (const [key, value] of Object.entries(document)) {
    const rule = properties[key];
    if (
      rule.bsonType === "date" &&
      !(value instanceof Date && Number.isFinite(value.getTime()))
    )
      return false;
    if (rule.bsonType === "null" && value !== null) return false;
    if (rule.bsonType === "string") {
      if (
        typeof value !== "string" ||
        (rule.maxLength && value.length > rule.maxLength)
      )
        return false;
      if (rule.pattern && !new RegExp(rule.pattern).test(value)) return false;
    }
    if (
      Array.isArray(rule.bsonType) &&
      !rule.bsonType.some((type) =>
        type === "null"
          ? value === null
          : type === "date" &&
            value instanceof Date &&
            Number.isFinite(value.getTime()),
      )
    )
      return false;
  }
  return true;
}

function mongoSchema(schema, seenRefs, collection, propertyName = null) {
  if (schema.$ref) {
    const refName = schema.$ref.split("/").at(-1);
    if (seenRefs.has(refName)) return { bsonType: "object" };
    const nextRefs = new Set(seenRefs).add(refName);
    return mongoSchema(
      contract.$defs[refName],
      nextRefs,
      collection,
      propertyName,
    );
  }

  const variants = schema.anyOf ?? schema.oneOf ?? null;
  const active = variants
    ? variants.filter((item) => item.type !== "null")
    : [schema];
  const resolved = active.map((item) => {
    if (!item.$ref) return item;
    const refName = item.$ref.split("/").at(-1);
    return contract.$defs[refName] ?? {};
  });
  const effective =
    resolved.find((item) => item.properties || item.type) ?? schema;
  const typeSet = new Set();
  for (const variant of resolved) {
    const types = Array.isArray(variant.type) ? variant.type : [variant.type];
    for (const type of types) {
      const bsonType = mongoType(type);
      if (bsonType)
        for (const item of Array.isArray(bsonType) ? bsonType : [bsonType])
          typeSet.add(item);
    }
    // JSON Schema permits enum-only anyOf branches (for example the string
    // choices beside integer answers). Preserve their BSON type in the Mongo
    // validator rather than silently validating only the first typed branch.
    for (const value of variant.enum ?? []) {
      const bsonType = mongoType(
        value === null ? "null" : Array.isArray(value) ? "array" : typeof value,
      );
      if (bsonType)
        for (const item of Array.isArray(bsonType) ? bsonType : [bsonType])
          typeSet.add(item);
    }
  }
  if (variants?.some((item) => item.type === "null")) typeSet.add("null");
  if (
    (collection === "sessions" || collection === "idempotency") &&
    propertyName === "expiresAt"
  ) {
    typeSet.add("date");
  }

  const output = {};
  if (typeSet.size) output.bsonType = [...typeSet];
  const properties = effective.properties ?? schema.properties;
  if (properties) {
    output.properties = Object.fromEntries(
      Object.entries(properties).map(([key, value]) => [
        key,
        mongoSchema(value, seenRefs, collection, key),
      ]),
    );
    if (Object.hasOwn(output.properties, "_id")) {
      output.properties._id = { bsonType: ["objectId", "string"] };
    } else if (
      schema.additionalProperties === false ||
      effective.additionalProperties === false
    ) {
      output.properties._id = { bsonType: ["objectId", "string"] };
    }
  }
  if (effective.required) output.required = effective.required;
  if (effective.additionalProperties === false)
    output.additionalProperties = false;
  if (schema.enum) output.enum = schema.enum;
  if (schema.const !== undefined) output.enum = [schema.const];
  for (const key of [
    "minimum",
    "maximum",
    "minLength",
    "maxLength",
    "pattern",
  ]) {
    if (schema[key] !== undefined) output[key] = schema[key];
  }
  if (schema.items)
    output.items = mongoSchema(schema.items, seenRefs, collection);
  return output;
}

function mongoType(type) {
  if (type === "string") return "string";
  if (type === "integer") return ["int", "long"];
  if (type === "number") return ["int", "long", "double", "decimal"];
  if (type === "boolean") return "bool";
  if (type === "object") return "object";
  if (type === "array") return "array";
  if (type === "null") return "null";
  return undefined;
}
