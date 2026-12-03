const NAME = "habi_kidex_result_events";
const validator = {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "_id",
      "id",
      "tenantId",
      "resultId",
      "revision",
      "actorIdentityHash",
      "action",
      "rationale",
      "occurredAt",
      "visibility",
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
      resultId: { bsonType: "string", pattern: "^[a-f0-9]{48}$" },
      revision: { bsonType: "int", minimum: 1 },
      actorIdentityHash: { bsonType: "string", pattern: "^[a-f0-9]{64}$" },
      action: {
        enum: [
          "completed",
          "approved",
          "rejected",
          "needs_revision",
          "published",
          "withdrawn",
        ],
      },
      rationale: { bsonType: ["string", "null"], maxLength: 1000 },
      occurredAt: {
        bsonType: "string",
        pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$",
      },
      visibility: { enum: ["private", "parents_and_coaches"] },
      retentionPolicyId: {
        bsonType: "string",
        pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$",
      },
    },
  },
};

export const migration = Object.freeze({
  id: "030-kidex-result-lifecycle-events",
  sourceFile: new URL(
    "./030-kidex-result-lifecycle-events.mjs",
    import.meta.url,
  ),
  async up(db) {
    const exists = await db
      .listCollections({ name: NAME }, { nameOnly: true })
      .hasNext();
    if (!exists) {
      await db.createCollection(NAME, {
        validator,
        validationLevel: "strict",
        validationAction: "error",
      });
    } else {
      await db.command({
        collMod: NAME,
        validator,
        validationLevel: "strict",
        validationAction: "error",
      });
    }
    await db.collection(NAME).createIndexes([
      { key: { id: 1 }, name: "kidex_result_event_id_unique", unique: true },
      {
        key: { resultId: 1, revision: 1 },
        name: "kidex_result_event_revision_unique",
        unique: true,
      },
    ]);
  },
});
