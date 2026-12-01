import { mongoValidatorForCollection } from "../contract-validation.mjs";

export const migration = Object.freeze({
  id: "024-kidex-survey-templates",
  sourceFile: new URL("./024-kidex-survey-templates.mjs", import.meta.url),
  async up(db) {
    const name = "habi_kidex_survey_templates";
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
      { key: { id: 1 }, name: "kidex_survey_template_id_unique", unique: true },
      {
        key: { tenantId: 1, status: 1, updatedAt: -1 },
        name: "kidex_survey_template_status_updated",
      },
    ]);
  },
});
