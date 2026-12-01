import { mongoValidatorForCollection } from "../contract-validation.mjs";

export const migration = Object.freeze({
  id: "023-kidex-conductor-grants",
  sourceFile: new URL("./023-kidex-conductor-grants.mjs", import.meta.url),
  async up(db) {
    const name = "habi_kidex_conductor_grants";
    const validator = mongoValidatorForCollection(name);
    if (!(await db.listCollections({ name }, { nameOnly: true }).hasNext())) {
      await db.createCollection(name, {
        validator,
        validationLevel: "strict",
        validationAction: "error",
      });
    } else {
      await db.command({
        collMod: name,
        validator,
        validationLevel: "strict",
        validationAction: "error",
      });
    }
    await db.collection(name).createIndexes([
      {
        key: { identityHash: 1 },
        name: "kidex_conductor_identity_unique",
        unique: true,
      },
      {
        key: { status: 1, updatedAt: -1 },
        name: "kidex_conductor_status_updated",
      },
    ]);
  },
});
