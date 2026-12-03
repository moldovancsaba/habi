import { mongoValidatorForCollection } from "../contract-validation.mjs";

const COLLECTION = "idempotency";

export const migration = Object.freeze({
  id: "032-idempotency-patch-method",
  sourceFile: new URL("./032-idempotency-patch-method.mjs", import.meta.url),
  async up(db) {
    const exists = await db
      .listCollections({ name: COLLECTION }, { nameOnly: true })
      .hasNext();
    if (!exists) throw new Error("IDEMPOTENCY_COLLECTION_MISSING");

    // Migration 032 expands the strict validator to match the current contract,
    // which permits PATCH for revisioned, idempotent capability updates.
    // collMod preserves all existing receipts and collection indexes.
    await db.command({
      collMod: COLLECTION,
      validator: mongoValidatorForCollection(COLLECTION),
      validationLevel: "strict",
      validationAction: "error",
    });
  },
});
