import { mongoValidatorForCollection } from "../contract-validation.mjs";

const COLLECTION = "habi_kidex_attempts";
const INDEXES = [
  { key: { id: 1 }, name: "kidex_attempt_id_unique", unique: true },
  {
    key: { assignmentId: 1, status: 1 },
    name: "kidex_attempt_assignment_status",
  },
  {
    key: { tenantId: 1, playerId: 1, completedAt: -1 },
    name: "kidex_attempt_player_completed",
  },
  {
    key: { assignmentId: 1, status: 1 },
    name: "kidex_attempt_started_unique",
    unique: true,
    partialFilterExpression: { status: "started" },
  },
];

export const migration = Object.freeze({
  id: "029-kidex-result-quality-snapshots",
  sourceFile: new URL(
    "./029-kidex-result-quality-snapshots.mjs",
    import.meta.url,
  ),
  async up(db) {
    const validator = mongoValidatorForCollection(COLLECTION);
    const exists = await db
      .listCollections({ name: COLLECTION }, { nameOnly: true })
      .hasNext();
    if (!exists) {
      await db.createCollection(COLLECTION, {
        validator,
        validationLevel: "strict",
        validationAction: "error",
      });
    } else {
      await db.command({
        collMod: COLLECTION,
        validator,
        validationLevel: "strict",
        validationAction: "error",
      });
    }
    await db.collection(COLLECTION).createIndexes(INDEXES);
  },
});
