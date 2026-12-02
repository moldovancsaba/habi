import content from "../content/kidex-instruments-v1.json" with {
  type: "json",
};
import governance from "../content/kidex-instrument-governance-v1.json" with {
  type: "json",
};
import { createHash } from "node:crypto";
import { HabiApiError } from "../api/error-response.mjs";

const DOMAIN_IDS = new Set(["movement", "social", "mental"]);
const EXPECTED_ITEMS = { "kidex-rapid": 12, "kidex-full": 50 };
const GOVERNANCE_KEYS = ["rights", "population", "consent", "scoringParity"];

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

// Validate immutable source content separately from owner-controlled publication approvals.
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
  return true;
}

function validateGovernance(record) {
  return (
    record &&
    Object.keys(record.gates).sort().join(",") ===
      [...GOVERNANCE_KEYS].sort().join(",") &&
    GOVERNANCE_KEYS.every((key) => {
      const gate = record.gates[key];
      if (
        !gate ||
        Object.keys(gate).sort().join(",") !==
          "approvedAt,approvedBy,evidenceRef,scope,status" ||
        !["unverified", "approved"].includes(gate.status)
      )
        return false;
      if (gate.status === "unverified")
        return (
          gate.approvedAt === null &&
          gate.approvedBy === null &&
          gate.evidenceRef === null &&
          gate.scope === null
        );
      return (
        typeof gate.approvedAt === "string" &&
        !Number.isNaN(Date.parse(gate.approvedAt)) &&
        typeof gate.approvedBy === "string" &&
        gate.approvedBy.trim().length > 0 &&
        typeof gate.evidenceRef === "string" &&
        gate.evidenceRef.trim().length > 0 &&
        typeof gate.scope === "string" &&
        gate.scope.trim().length > 0
      );
    })
  );
}

function validInstrumentItems(instrument) {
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
  !content.instruments.every(
    (instrument) =>
      validateInstrument(instrument) && validInstrumentItems(instrument),
  ) ||
  governance.registryVersion !== "1.0.0" ||
  governance.instruments.length !== content.instruments.length ||
  !content.instruments.every((instrument) => {
    const record = governance.instruments.find(
      (entry) =>
        entry.instrumentId === instrument.instrumentId &&
        entry.version === instrument.version,
    );
    return record && validateGovernance(record);
  })
)
  throw new HabiApiError("DEPENDENCY_UNAVAILABLE");

export const kidexInstruments = deepFreeze(content.instruments);

export function kidexInstrumentPublicationBlockers(instrument) {
  if (!instrument) return ["instrument_missing"];
  const record = governance.instruments.find(
    (entry) =>
      entry.instrumentId === instrument.instrumentId &&
      entry.version === instrument.version,
  );
  if (!record) return ["governance_record_missing"];
  return GOVERNANCE_KEYS.filter(
    (key) => record.gates[key].status !== "approved",
  ).map((key) => `${key}_unverified`);
}

// Prevent a draft from dropping its source reference to bypass publication review.
export function findUnapprovedKidexInstrumentItems(items) {
  return kidexInstruments.some((instrument) => {
    if (kidexInstrumentPublicationBlockers(instrument).length === 0)
      return false;
    return instrument.items.some((sourceItem) =>
      items.some(
        (item) =>
          item.id === sourceItem.id ||
          (item.title === sourceItem.title &&
            item.prompt === sourceItem.prompt),
      ),
    );
  });
}

export function listKidexInstruments() {
  return kidexInstruments.map((instrument) => {
    const publicationBlockers = kidexInstrumentPublicationBlockers(instrument);
    return {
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
      publicationStatus: publicationBlockers.length ? "blocked" : "approved",
      publicationBlockers,
    };
  });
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
