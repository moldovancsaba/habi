import assert from "node:assert/strict";
import test from "node:test";
import {
  isKidexConductorSelfRevocation,
  hasActiveKidexConductorAssignment,
  hasActiveKidexConductorGrant,
  hasAssignedKidexConductorAccess,
  requireKidexConductorGrantStore,
  requireKidexAssignmentStore,
  recordKidexConductorGrantAudit,
} from "../src/lib/kidex/authority.mjs";
import { validateContractDocument } from "../src/lib/database/contract-validation.mjs";

const identityHash = "a".repeat(64);
const scope = {
  identityHash,
  tenantId: "tenant-a",
  athleteId: "athlete-a",
  templateId: "survey-a",
  now: new Date("2026-01-01T00:00:00.000Z"),
};

test("KIDEX conductor grant cannot be revoked by its own signed-in account", () => {
  const self = "a".repeat(64);
  assert.equal(isKidexConductorSelfRevocation(self, self), true);
  assert.equal(isKidexConductorSelfRevocation(self, "b".repeat(64)), false);
  assert.equal(isKidexConductorSelfRevocation("invalid", "invalid"), false);
});

function collection(result) {
  let query;
  return {
    findOne: async (filter) => {
      query = filter;
      return result;
    },
    get query() {
      return query;
    },
  };
}

test("system conductor grant is identity-bound and independent of athlete assignment", async () => {
  const grants = collection({ _id: identityHash });
  assert.equal(await hasActiveKidexConductorGrant(grants, identityHash), true);
  assert.deepEqual(grants.query, { identityHash, status: "active" });
  assert.equal(await hasActiveKidexConductorGrant(grants, "bad"), false);
});

test("athlete assignment is exact, active, unexpired and revocable", async () => {
  const assignments = collection({ _id: "assignment-a" });
  assert.equal(
    await hasActiveKidexConductorAssignment(assignments, scope),
    true,
  );
  assert.deepEqual(assignments.query, {
    conductorIdentityHash: identityHash,
    tenantId: "tenant-a",
    playerId: "athlete-a",
    templateId: "survey-a",
    status: "active",
    expiresAt: { $gt: scope.now.toISOString() },
    revokedAt: null,
  });
  await hasActiveKidexConductorAssignment(assignments, {
    ...scope,
    athleteId: "athlete-b",
  });
  assert.equal(assignments.query.playerId, "athlete-b");
});

test("athlete-specific conductor authority requires both independent grants", async () => {
  const db = {
    collection: (name) =>
      name.endsWith("grants")
        ? collection(null)
        : collection({ _id: "assignment-a" }),
  };
  assert.equal(await hasAssignedKidexConductorAccess(db, scope), false);
  const grantedDb = {
    collection: (name) =>
      name.endsWith("grants")
        ? collection({ _id: identityHash })
        : collection({ _id: "assignment-a" }),
  };
  assert.equal(await hasAssignedKidexConductorAccess(grantedDb, scope), true);
});

test("system grant records are strict and grant changes write a content-free audit receipt", async () => {
  const timestamp = "2026-01-01T00:00:00.000Z";
  const grant = {
    _id: identityHash,
    identityHash,
    status: "active",
    revision: 1,
    createdAt: timestamp,
    createdByIdentityHash: identityHash,
    updatedAt: timestamp,
    updatedByIdentityHash: identityHash,
    revokedAt: null,
    revokedByIdentityHash: null,
  };
  assert.equal(
    validateContractDocument("habi_kidex_conductor_grants", grant),
    true,
  );
  assert.throws(() =>
    validateContractDocument("habi_kidex_conductor_grants", {
      ...grant,
      email: "private@example.test",
    }),
  );

  let receipt;
  const db = {
    collection(name) {
      if (name === "tenants")
        return {
          findOne: async () => ({ retentionPolicyId: "retention-habi" }),
        };
      if (name === "audit")
        return {
          insertOne: async (event) => {
            receipt = event;
          },
        };
      throw new Error("unexpected collection");
    },
  };
  const session = {};
  await recordKidexConductorGrantAudit(db, {
    tenantId: "habi",
    actorIdentityHash: identityHash,
    targetIdentityHash: "b".repeat(64),
    action: "kidex.conductor.grant",
    revision: 1,
    at: timestamp,
    requestId: "request-kidex-grant-1",
    session,
  });
  assert.equal(validateContractDocument("audit", receipt), true);
  assert.equal(receipt.action, "kidex.conductor.grant");
  assert.equal(receipt.outcome, "allowed");
  assert.equal(receipt.requestId, "request-kidex-grant-1");
  assert.deepEqual(receipt.resourceRef, { id: "b".repeat(64), revision: 1 });
  await recordKidexConductorGrantAudit(db, {
    tenantId: "habi",
    actorIdentityHash: identityHash,
    targetIdentityHash: null,
    action: "kidex.conductor.grant.denied",
    revision: null,
    at: timestamp,
    requestId: "request-kidex-grant-denied",
    outcome: "denied",
  });
  assert.equal(validateContractDocument("audit", receipt), true);
  assert.equal(receipt.outcome, "denied");
  assert.equal(receipt.resourceRef, null);
});

test("grant endpoints require the checksummed migration and validated collection", async () => {
  const db = {
    collection(name) {
      assert.equal(name, "_habi_migrations");
      return {
        findOne: async (filter) => ({
          _id: filter._id,
          checksum: filter.checksum,
        }),
      };
    },
    listCollections: () => ({ hasNext: async () => true }),
  };
  await requireKidexConductorGrantStore(db);
  await assert.rejects(
    () =>
      requireKidexConductorGrantStore({
        ...db,
        listCollections: () => ({ hasNext: async () => false }),
      }),
    { code: "DEPENDENCY_UNAVAILABLE" },
  );
});

test("assignment routes verify the exact checksummed attempt migrations and stores", async () => {
  const db = {
    collection(name) {
      assert.equal(name, "_habi_migrations");
      return {
        findOne: async (filter) => {
          assert.ok(
            [
              "023-kidex-conductor-grants",
              "024-kidex-survey-templates",
              "026-kidex-assignment-expiration",
              "029-kidex-result-quality-snapshots",
              "030-kidex-result-lifecycle-events",
            ].includes(filter._id),
          );
          assert.match(filter.checksum, /^[a-f0-9]{64}$/);
          return { _id: filter._id, checksum: filter.checksum };
        },
      };
    },
    listCollections: () => ({ hasNext: async () => true }),
  };
  await requireKidexAssignmentStore(db);
});
