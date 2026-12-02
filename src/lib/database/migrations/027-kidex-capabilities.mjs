import { mongoValidatorForCollection } from "../contract-validation.mjs";

const COLLECTION = "habi_kidex_capabilities";
const SYSTEM_ACTOR =
  "0000000000000000000000000000000000000000000000000000000000000000";

const DEFAULTS = Object.freeze([
  ["player", "daily_routines", true],
  ["player", "check_ins", true],
  ["player", "ai_coach", true],
  ["player", "kidex_results", false],
  ["parent", "observations", true],
  ["parent", "ai_coach", true],
  ["parent", "kidex_results", false],
  ["coach", "workspace", true],
  ["coach", "ai_coach", true],
  ["coach", "kidex_assignments", false],
  ["coach", "kidex_results", false],
  ["conductor", "kidex_surveys", false],
  ["conductor", "kidex_assessments", false],
  ["conductor", "kidex_review_publish", false],
  ["conductor", "culture_pulse", false],
]);

export const migration = Object.freeze({
  id: "027-kidex-capabilities",
  sourceFile: new URL("./027-kidex-capabilities.mjs", import.meta.url),
  async up(db, now = new Date()) {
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
    const settings = db.collection(COLLECTION);
    await settings.createIndexes([
      {
        key: { role: 1, functionId: 1 },
        name: "kidex_capability_role_function_unique",
        unique: true,
      },
    ]);
    const timestamp = now.toISOString();
    await settings.bulkWrite(
      DEFAULTS.map(([role, functionId, enabled]) => ({
        updateOne: {
          filter: { _id: `${role}.${functionId}` },
          update: {
            $setOnInsert: {
              _id: `${role}.${functionId}`,
              role,
              functionId,
              enabled,
              revision: 1,
              createdAt: timestamp,
              createdByIdentityHash: SYSTEM_ACTOR,
              updatedAt: timestamp,
              updatedByIdentityHash: SYSTEM_ACTOR,
            },
          },
          upsert: true,
        },
      })),
      { ordered: true },
    );
  },
});
