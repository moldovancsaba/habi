import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const contract = JSON.parse(
  await readFile(
    new URL("../docs/contracts/kidex-integration-v1.json", import.meta.url),
  ),
);
const fixtures = JSON.parse(
  await readFile(
    new URL("../contracts/kidex-integration-v1-fixtures.json", import.meta.url),
  ),
);

function evaluateFixture(entry) {
  if (entry.actorRole && !contract.roles.product.includes(entry.actorRole))
    return "deny";
  if (entry.action?.startsWith("athlete."))
    return entry.actorRole === "kidex_conductor" &&
      entry.activeSystemGrant === true &&
      entry.coachCreatedAssignment === true &&
      entry.sameAthlete === true &&
      entry.sameSurvey === true
      ? "allow"
      : "deny";
  if (entry.from && entry.to) {
    const transitions = Object.values(contract.transitions).flat();
    return transitions.some(
      (transition) =>
        transition.from === entry.from &&
        transition.to === entry.to &&
        transition.actor === entry.actorRole,
    )
      ? "allow"
      : "deny";
  }
  if (entry.actorTenant && entry.resultTenant) {
    return entry.actorTenant === entry.resultTenant &&
      entry.publication === "published"
      ? "allow"
      : "deny";
  }
  if (entry.requestedRevision !== undefined) {
    return entry.linkedAthlete &&
      entry.consent &&
      entry.requestedRevision === entry.publishedRevision
      ? "allow"
      : "deny";
  }
  if (entry.scoreKind && entry.definitionKind) {
    return entry.scoreKind === entry.definitionKind ? "allow" : "deny";
  }
  if (entry.responseCount !== undefined) {
    if (entry.individualDisclosure) return "deny";
    return entry.responseCount < entry.minResponses
      ? "suppress"
      : "aggregate_only";
  }
  const capability = contract.capabilities.roleFunctionPairs.find(
    (pair) => pair.function === entry.action && pair.role === entry.actorRole,
  );
  return capability?.initial === "enabled" ||
    capability?.initial === "preserve_deployed"
    ? "allow"
    : "deny";
}

test("KIDEX contract establishes explicit roles and denies implicit legacy promotion", () => {
  assert.deepEqual(contract.roles.product, [
    "player",
    "parent",
    "coach",
    "kidex_conductor",
  ]);
  assert.equal(contract.roles.doneIsBetterAdminIsProductRole, false);
  assert.match(
    contract.roles.legacyKidexMapping.admin,
    /never implicitly kidex_conductor/,
  );
  assert.match(
    contract.roles.legacyKidexMapping.conductor,
    /owner-approved initial cohort.*no athlete data access/,
  );
  assert.match(
    contract.scopeRules.conductorAuthority,
    /grants no athlete data access/,
  );
  assert.equal(contract.scopeRules.groupOverrides, false);
});

test("legacy instrument inventory and score boundaries match KIDEX source", () => {
  assert.equal(contract.instrumentInventory.rapid.itemCount, 12);
  assert.equal(contract.instrumentInventory.full.itemCount, 50);
  assert.equal(contract.instrumentInventory.rapid.itemIds.length, 12);
  assert.equal(contract.instrumentInventory.full.itemIds.length, 50);
  assert.equal(contract.instrumentInventory.scoreScale.minimum, 1);
  assert.equal(contract.instrumentInventory.scoreScale.maximum, 6);
  assert.deepEqual(contract.instrumentInventory.culturePulse.dimensions, [
    "trust",
    "belonging",
    "enjoyment",
    "voice",
    "safety",
    "adultBehavior",
    "communication",
    "pressure",
  ]);
  assert.equal(contract.instrumentInventory.culturePulse.aggregateOnly, true);
});

test("new KIDEX capabilities are disabled and existing Habi functions preserve availability", () => {
  for (const pair of contract.capabilities.roleFunctionPairs) {
    if (
      pair.role === "kidex_conductor" ||
      pair.function.includes("kidex_results")
    ) {
      assert.equal(pair.initial, "disabled", pair.function);
    } else assert.equal(pair.initial, "preserve_deployed", pair.function);
  }
});

test("published versions and results require exact revision and preserve provenance", () => {
  assert.ok(contract.entities.SurveyVersion.includes("revision"));
  assert.ok(contract.entities.AssessmentResult.includes("publishedRevision"));
  assert.equal(
    contract.identifiersAndRevisions.revision.includes("immutable"),
    true,
  );
  assert.match(
    contract.visibility.publicationRule,
    /requested revision equals the active publication revision/,
  );
  assert.ok(
    contract.identifiersAndRevisions.provenance.includes(
      "scoringDefinitionRef",
    ),
  );
});

test("lifecycle and visibility fixtures pin required deny and allow boundaries", () => {
  const cases = new Map(fixtures.cases.map((entry) => [entry.id, entry]));
  assert.equal(cases.get("unknown-role-denied").expected, "deny");
  assert.equal(cases.get("sso-admin-is-not-conductor").expected, "deny");
  for (const id of [
    "kidex-conductor-role-alone-cannot-read-athlete-result",
    "kidex-conductor-role-alone-cannot-start-athlete-attempt",
    "kidex-conductor-role-alone-cannot-review-athlete-result",
  ]) {
    assert.equal(cases.get(id).expected, "deny");
    assert.equal(evaluateFixture(cases.get(id)), "deny");
  }
  assert.equal(
    evaluateFixture(
      cases.get("assigned-conductor-can-start-only-assigned-athlete-survey"),
    ),
    "allow",
  );
  assert.equal(
    evaluateFixture(cases.get("revoked-assignment-denies-conductor-attempt")),
    "deny",
  );
  assert.equal(cases.get("cross-tenant-result-denied").expected, "deny");
  assert.equal(
    cases.get("exact-published-parent-result-allowed").expected,
    "allow",
  );
  assert.equal(cases.get("stale-result-revision-denied").expected, "deny");
  assert.equal(cases.get("unknown-transition-denied").expected, "deny");
});

test("standard and custom scoring cannot be mislabeled, and culture stays anonymous", () => {
  const cases = new Map(fixtures.cases.map((entry) => [entry.id, entry]));
  assert.equal(
    cases.get("custom-score-keeps-custom-provenance").expected,
    "allow",
  );
  assert.equal(
    cases.get("custom-score-cannot-claim-standard").expected,
    "deny",
  );
  assert.equal(
    cases.get("culture-below-threshold-suppressed").expected,
    "suppress",
  );
  assert.equal(
    cases.get("culture-at-threshold-aggregate-only").expected,
    "aggregate_only",
  );
  assert.equal(
    contract.instrumentInventory.culturePulse.identity.includes(
      "no respondent actor ID",
    ),
    true,
  );
});

test("all contract fixtures evaluate to their declared outcomes", () => {
  for (const fixture of fixtures.cases) {
    assert.equal(evaluateFixture(fixture), fixture.expected, fixture.id);
  }
});
