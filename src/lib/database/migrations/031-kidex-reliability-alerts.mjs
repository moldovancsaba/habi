const NAME = "habi_kidex_reliability_alerts";
const validator = {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "_id",
      "tenantId",
      "attemptId",
      "snapshotDigest",
      "detectorVersion",
      "code",
      "severity",
      "messageKey",
      "acknowledgedAt",
      "acknowledgedByIdentityHash",
      "resolutionNote",
      "updatedAt",
      "retentionPolicyId",
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
      tenantId: {
        bsonType: "string",
        pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$",
      },
      attemptId: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
      snapshotDigest: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
      detectorVersion: { bsonType: "string", maxLength: 100 },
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
      acknowledgedAt: { bsonType: ["string", "null"] },
      acknowledgedByIdentityHash: {
        bsonType: ["string", "null"],
        pattern: "^[a-f0-9]{64}$",
      },
      resolutionNote: { bsonType: ["string", "null"], maxLength: 1000 },
      updatedAt: { bsonType: "string" },
      retentionPolicyId: { bsonType: "string", maxLength: 128 },
    },
  },
};

export const migration = Object.freeze({
  id: "031-kidex-reliability-alerts",
  sourceFile: new URL("./031-kidex-reliability-alerts.mjs", import.meta.url),
  async up(db) {
    const exists = await db
      .listCollections({ name: NAME }, { nameOnly: true })
      .hasNext();
    if (!exists)
      await db.createCollection(NAME, {
        validator,
        validationLevel: "strict",
        validationAction: "error",
      });
    else
      await db.command({
        collMod: NAME,
        validator,
        validationLevel: "strict",
        validationAction: "error",
      });
    await db.collection(NAME).createIndexes([
      {
        key: { attemptId: 1, snapshotDigest: 1, detectorVersion: 1, code: 1 },
        name: "kidex_reliability_alert_identity_unique",
        unique: true,
      },
      {
        key: { tenantId: 1, attemptId: 1, updatedAt: -1 },
        name: "kidex_reliability_attempt_updated",
      },
    ]);
  },
});
