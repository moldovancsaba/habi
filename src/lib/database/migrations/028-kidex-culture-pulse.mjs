import { indexesForCollection } from "../migration-schema.mjs";
import { mongoValidatorForCollection } from "../contract-validation.mjs";

const COLLECTIONS = [
  "habi_kidex_culture_pulses",
  "habi_kidex_culture_pulse_tokens",
];

export const migration = Object.freeze({
  id: "028-kidex-culture-pulse",
  sourceFile: new URL("./028-kidex-culture-pulse.mjs", import.meta.url),
  async up(db) {
    for (const name of COLLECTIONS) {
      const validator = mongoValidatorForCollection(name);
      const exists = await db
        .listCollections({ name }, { nameOnly: true })
        .hasNext();
      if (!exists) {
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
      await db.collection(name).createIndexes(indexesForCollection(name));
    }
  },
});
