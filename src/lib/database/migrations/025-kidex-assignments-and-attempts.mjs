import { mongoValidatorForCollection } from "../contract-validation.mjs";

export const migration = Object.freeze({
  id: "025-kidex-assignments-and-attempts",
  sourceFile: new URL(
    "./025-kidex-assignments-and-attempts.mjs",
    import.meta.url,
  ),
  async up(db) {
    const definitions = [
      {
        name: "habi_kidex_conductor_assignments",
        validator: mongoValidatorForCollection(
          "habi_kidex_conductor_assignments",
        ),
        indexes: [
          { key: { id: 1 }, name: "kidex_assignment_id_unique", unique: true },
          {
            key: { tenantId: 1, playerId: 1, status: 1 },
            name: "kidex_assignment_player_status",
          },
          {
            key: { conductorIdentityHash: 1, status: 1, expiresAt: 1 },
            name: "kidex_assignment_conductor_status",
          },
          {
            key: {
              tenantId: 1,
              playerId: 1,
              templateId: 1,
              templateVersion: 1,
            },
            name: "kidex_assignment_active_unique",
            unique: true,
            partialFilterExpression: { status: "active" },
          },
        ],
      },
      {
        name: "habi_kidex_attempts",
        validator: mongoValidatorForCollection("habi_kidex_attempts"),
        indexes: [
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
        ],
      },
    ];
    for (const { name, validator, indexes } of definitions) {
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
      await db.collection(name).createIndexes(indexes);
    }
  },
});
