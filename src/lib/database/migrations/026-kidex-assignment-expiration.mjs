import { mongoValidatorForCollection } from "../contract-validation.mjs";

export const migration = Object.freeze({
  id: "026-kidex-assignment-expiration",
  sourceFile: new URL(
    "./026-kidex-assignment-expiration.mjs",
    import.meta.url,
  ),
  async up(db) {
    const name = "habi_kidex_conductor_assignments";
    if (!(await db.listCollections({ name }, { nameOnly: true }).hasNext())) {
      throw new Error("KIDEX_ASSIGNMENTS_COLLECTION_MISSING");
    }
    await db.command({
      collMod: name,
      validator: mongoValidatorForCollection(name),
      validationLevel: "strict",
      validationAction: "error",
    });
  },
});
