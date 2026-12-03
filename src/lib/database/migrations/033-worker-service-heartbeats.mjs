const NAME = "habi_worker_heartbeats";
const validator = {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "_id",
      "version",
      "sequence",
      "sentAt",
      "receivedAt",
      "build",
      "lastSuccessfulPollAt",
      "health",
      "activeLeaseCount",
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "string", pattern: "^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$" },
      version: { enum: [1] },
      sequence: { bsonType: ["long", "double"], minimum: 1 },
      sentAt: { bsonType: "string", maxLength: 40 },
      receivedAt: { bsonType: "string", maxLength: 40 },
      build: { bsonType: "string", minLength: 1, maxLength: 100 },
      lastSuccessfulPollAt: { bsonType: ["string", "null"], maxLength: 40 },
      health: { enum: ["polling", "processing", "degraded"] },
      activeLeaseCount: { bsonType: "int", minimum: 0, maximum: 1 },
    },
  },
};

export const migration = Object.freeze({
  id: "033-worker-service-heartbeats",
  sourceFile: new URL("./033-worker-service-heartbeats.mjs", import.meta.url),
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
    await db
      .collection(NAME)
      .createIndex({ receivedAt: -1 }, { name: "worker_heartbeat_received" });
    await db
      .collection("jobs")
      .createIndex({ status: 1, createdAt: 1 }, { name: "job_queue_age" });
  },
});
