import assert from "node:assert/strict";
import test from "node:test";
import {
  getKidexInstrument,
  kidexInstruments,
  listKidexInstruments,
} from "../src/lib/kidex/instruments.mjs";

test("KIDEX Rapid and Full manifests preserve the imported inventory and scale", () => {
  const rapid = getKidexInstrument("kidex-rapid");
  const full = getKidexInstrument("kidex-full");
  assert.equal(rapid.items.length, 12);
  assert.equal(full.items.length, 50);
  for (const instrument of [rapid, full]) {
    assert.equal(instrument.sections.length, 3);
    assert.deepEqual(
      new Set(instrument.items.map((item) => item.domain)),
      new Set(["movement", "social", "mental"]),
    );
    assert.equal(
      new Set(instrument.items.map((item) => item.id)).size,
      instrument.items.length,
    );
    assert.ok(
      instrument.items.every((item) => item.min === 1 && item.max === 6),
    );
    assert.ok(instrument.items.every((item) => item.title && item.prompt));
    assert.equal(
      instrument.source.commit,
      "4f7a88e84db40e1277c41f48d081c0fd539bfe67",
    );
    assert.equal(instrument.scoringModelRef, "kidex-standard-0.5-0.3-0.2-v1");
  }
});

test("instrument lookup is exact and the imported manifests are immutable", () => {
  assert.equal(getKidexInstrument("kidex-rapid", "9.9.9"), null);
  assert.equal(Object.isFrozen(kidexInstruments[0].items[0]), true);
  assert.equal(
    listKidexInstruments().every((item) => /^[a-f0-9]{64}$/.test(item.digest)),
    true,
  );
});
