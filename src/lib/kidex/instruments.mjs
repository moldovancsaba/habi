import content from "../content/kidex-instruments-v1.json" with {
  type: "json",
};
import { createHash } from "node:crypto";
import { HabiApiError } from "../api/error-response.mjs";

const DOMAIN_IDS = new Set(["movement", "social", "mental"]);
const EXPECTED_ITEMS = { "kidex-rapid": 12, "kidex-full": 50 };

function canonicalJson(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
    .join(",")}}`;
}

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

function validateInstrument(instrument) {
  const expected = EXPECTED_ITEMS[instrument.instrumentId];
  if (!expected || instrument.items.length !== expected) return false;
  if (
    !instrument.source?.commit ||
    instrument.locale !== "hu" ||
    instrument.responseScale?.minimum !== 1 ||
    instrument.responseScale?.maximum !== 6 ||
    !instrument.scoringModelRef
  )
    return false;
  const sectionIds = new Set(instrument.sections.map(({ id }) => id));
  const itemIds = new Set();
  return instrument.items.every(
    (item) =>
      item.id &&
      !itemIds.has(item.id) &&
      itemIds.add(item.id) &&
      sectionIds.has(item.sectionId) &&
      DOMAIN_IDS.has(item.domain) &&
      instrument.sections.some(
        (section) =>
          section.id === item.sectionId && section.domain === item.domain,
      ) &&
      item.responseType === "rating" &&
      item.required === true &&
      item.min === 1 &&
      item.max === 6 &&
      item.title.trim().length > 0 &&
      item.prompt.trim().length > 0,
  );
}

if (
  content.registryVersion !== "1.0.0" ||
  content.instruments.length !== Object.keys(EXPECTED_ITEMS).length ||
  !content.instruments.every(validateInstrument)
)
  throw new HabiApiError("DEPENDENCY_UNAVAILABLE");

export const kidexInstruments = deepFreeze(content.instruments);

export function listKidexInstruments() {
  return kidexInstruments.map((instrument) => ({
    instrumentId: instrument.instrumentId,
    version: instrument.version,
    locale: instrument.locale,
    label: instrument.label,
    mode: instrument.mode,
    itemCount: instrument.items.length,
    sectionCount: instrument.sections.length,
    scoringModelRef: instrument.scoringModelRef,
    digest: createHash("sha256")
      .update(canonicalJson(instrument))
      .digest("hex"),
    source: instrument.source,
  }));
}

export function getKidexInstrument(instrumentId, version = "1.0.0") {
  return (
    kidexInstruments.find(
      (instrument) =>
        instrument.instrumentId === instrumentId &&
        instrument.version === version,
    ) ?? null
  );
}
