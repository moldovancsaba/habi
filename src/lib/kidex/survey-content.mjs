import { createHash } from "node:crypto";
import { HabiApiError } from "../api/error-response.mjs";
import {
  findUnapprovedKidexInstrumentItems,
  getKidexInstrument,
  kidexInstrumentPublicationBlockers,
  listKidexInstruments,
} from "./instruments.mjs";

const ITEM_TYPES = new Set([
  "rating",
  "single_choice",
  "multi_choice",
  "short_text",
]);
const DOMAINS = new Set(["movement", "social", "mental", null]);

function canonicalJson(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
    .join(",")}}`;
}

function invalid() {
  throw new HabiApiError("INVALID_INPUT");
}

function strictObject(value, keys) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => keys.includes(key)) &&
    keys.every((key) => Object.hasOwn(value, key))
  );
}

export function digestKidexSurveyContent(content) {
  return createHash("sha256").update(canonicalJson(content)).digest("hex");
}

export function createKidexSurveyDraft({
  instrumentId = null,
  title = "Új KIDEX kérdőív",
  description = "",
} = {}) {
  if (typeof title !== "string" || typeof description !== "string") invalid();
  if (instrumentId === null) {
    return {
      title: title.trim(),
      description: description.trim(),
      locale: "hu",
      sourceInstrumentRef: null,
      scoringModelRef: null,
      responseScale: { id: "custom", minimum: 1, maximum: 6 },
      sections: [
        { id: "section-1", label: "Kérdések", domain: null, weight: null },
      ],
      items: [],
    };
  }
  const instrument = getKidexInstrument(instrumentId);
  const summary = listKidexInstruments().find(
    (candidate) => candidate.instrumentId === instrumentId,
  );
  if (!instrument || !summary) invalid();
  return {
    title: title.trim() || instrument.label,
    description: description.trim(),
    locale: instrument.locale,
    sourceInstrumentRef: {
      instrumentId: instrument.instrumentId,
      version: instrument.version,
      commit: instrument.source.commit,
      digest: summary.digest,
    },
    scoringModelRef: instrument.scoringModelRef,
    responseScale: {
      id: instrument.responseScale.id,
      minimum: instrument.responseScale.minimum,
      maximum: instrument.responseScale.maximum,
    },
    sections: instrument.sections.map((section) => ({
      id: section.id,
      label: section.label,
      domain: section.domain,
      weight: instrument.sectionWeights[section.id] ?? null,
    })),
    items: instrument.items.map((item) => ({
      id: item.id,
      sectionId: item.sectionId,
      title: item.title,
      prompt: item.prompt,
      type: "rating",
      required: true,
      min: item.min,
      max: item.max,
      options: null,
      maxLength: null,
    })),
  };
}

export function normalizeKidexSurveyContent(input, { publish = false } = {}) {
  const fields = [
    "title",
    "description",
    "locale",
    "sourceInstrumentRef",
    "scoringModelRef",
    "responseScale",
    "sections",
    "items",
  ];
  if (!strictObject(input, fields)) invalid();
  // Sourced instruments remain editable as drafts; publication is fail-closed until all approvals are recorded.
  if (
    typeof input.title !== "string" ||
    input.title.trim().length < 1 ||
    input.title.trim().length > 120 ||
    typeof input.description !== "string" ||
    input.description.trim().length > 2000 ||
    input.locale !== "hu" ||
    (input.scoringModelRef !== null &&
      input.scoringModelRef !== "kidex-standard-0.5-0.3-0.2-v1") ||
    !strictObject(input.responseScale, ["id", "minimum", "maximum"]) ||
    typeof input.responseScale.id !== "string" ||
    input.responseScale.id.length < 1 ||
    input.responseScale.id.length > 100 ||
    !Number.isInteger(input.responseScale.minimum) ||
    !Number.isInteger(input.responseScale.maximum) ||
    input.responseScale.minimum < 1 ||
    input.responseScale.maximum > 10 ||
    input.responseScale.minimum >= input.responseScale.maximum ||
    !Array.isArray(input.sections) ||
    input.sections.length > 10 ||
    !Array.isArray(input.items) ||
    input.items.length > 100
  )
    invalid();

  let sourceInstrumentRef = null;
  if (input.sourceInstrumentRef !== null) {
    if (
      !strictObject(input.sourceInstrumentRef, [
        "instrumentId",
        "version",
        "commit",
        "digest",
      ])
    )
      invalid();
    const source = getKidexInstrument(
      input.sourceInstrumentRef.instrumentId,
      input.sourceInstrumentRef.version,
    );
    const summary = listKidexInstruments().find(
      (item) => item.instrumentId === input.sourceInstrumentRef.instrumentId,
    );
    if (
      !source ||
      !summary ||
      input.sourceInstrumentRef.commit !== source.source.commit ||
      input.sourceInstrumentRef.digest !== summary.digest
    )
      invalid();
    sourceInstrumentRef = { ...input.sourceInstrumentRef };
  }
  if (
    input.scoringModelRef !== null &&
    (!sourceInstrumentRef ||
      input.scoringModelRef !== "kidex-standard-0.5-0.3-0.2-v1")
  )
    invalid();

  const sectionIds = new Set();
  const sections = input.sections.map((section) => {
    if (
      !strictObject(section, ["id", "label", "domain", "weight"]) ||
      typeof section.id !== "string" ||
      !/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(section.id) ||
      sectionIds.has(section.id) ||
      typeof section.label !== "string" ||
      section.label.trim().length < 1 ||
      section.label.trim().length > 120 ||
      !DOMAINS.has(section.domain) ||
      (section.weight !== null &&
        (typeof section.weight !== "number" ||
          !Number.isFinite(section.weight) ||
          section.weight < 0 ||
          section.weight > 1))
    )
      invalid();
    sectionIds.add(section.id);
    return {
      id: section.id,
      label: section.label.trim(),
      domain: section.domain,
      weight: section.weight,
    };
  });

  const itemIds = new Set();
  const items = input.items.map((item) => {
    if (
      !strictObject(item, [
        "id",
        "sectionId",
        "title",
        "prompt",
        "type",
        "required",
        "min",
        "max",
        "options",
        "maxLength",
      ]) ||
      typeof item.id !== "string" ||
      !/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(item.id) ||
      itemIds.has(item.id) ||
      !sectionIds.has(item.sectionId) ||
      typeof item.title !== "string" ||
      item.title.trim().length < 1 ||
      item.title.trim().length > 120 ||
      typeof item.prompt !== "string" ||
      item.prompt.trim().length < 1 ||
      item.prompt.trim().length > 2000 ||
      !ITEM_TYPES.has(item.type) ||
      typeof item.required !== "boolean"
    )
      invalid();
    itemIds.add(item.id);
    const normalized = {
      id: item.id,
      sectionId: item.sectionId,
      title: item.title.trim(),
      prompt: item.prompt.trim(),
      type: item.type,
      required: item.required,
      min: null,
      max: null,
      options: null,
      maxLength: null,
    };
    if (item.type === "rating") {
      if (
        !Number.isInteger(item.min) ||
        !Number.isInteger(item.max) ||
        item.min < 1 ||
        item.max > 10 ||
        item.min >= item.max ||
        item.options !== null ||
        item.maxLength !== null
      )
        invalid();
      Object.assign(normalized, { min: item.min, max: item.max });
    } else if (item.type === "single_choice" || item.type === "multi_choice") {
      if (
        item.min !== null ||
        item.max !== null ||
        item.maxLength !== null ||
        !Array.isArray(item.options) ||
        item.options.length < 2 ||
        item.options.length > 20 ||
        item.options.some(
          (option) =>
            typeof option !== "string" ||
            option.trim().length < 1 ||
            option.trim().length > 2000,
        ) ||
        new Set(item.options.map((option) => option.trim())).size !==
          item.options.length
      )
        invalid();
      normalized.options = item.options.map((option) => option.trim());
    } else {
      if (
        item.min !== null ||
        item.max !== null ||
        item.options !== null ||
        !Number.isInteger(item.maxLength) ||
        item.maxLength < 1 ||
        item.maxLength > 2000
      )
        invalid();
      normalized.maxLength = item.maxLength;
    }
    return normalized;
  });

  if (publish && (!items.length || !sections.length)) invalid();
  if (
    publish &&
    (sourceInstrumentRef
      ? kidexInstrumentPublicationBlockers(
          getKidexInstrument(
            sourceInstrumentRef.instrumentId,
            sourceInstrumentRef.version,
          ),
        ).length > 0
      : findUnapprovedKidexInstrumentItems(items))
  )
    throw new HabiApiError("INSTRUMENT_APPROVAL_REQUIRED");
  if (publish && input.scoringModelRef === "kidex-standard-0.5-0.3-0.2-v1") {
    const source = getKidexInstrument(
      sourceInstrumentRef.instrumentId,
      sourceInstrumentRef.version,
    );
    const expected = createKidexSurveyDraft({
      instrumentId: sourceInstrumentRef.instrumentId,
      title: input.title,
      description: input.description,
    });
    if (
      canonicalJson({
        ...expected,
        title: input.title.trim(),
        description: input.description.trim(),
      }) !==
        canonicalJson({
          ...input,
          title: input.title.trim(),
          description: input.description.trim(),
          sections,
          items,
        }) ||
      !source
    )
      invalid();
  }

  const content = {
    title: input.title.trim(),
    description: input.description.trim(),
    locale: input.locale,
    sourceInstrumentRef,
    scoringModelRef: input.scoringModelRef,
    responseScale: { ...input.responseScale },
    sections,
    items,
  };
  if (Buffer.byteLength(JSON.stringify(content), "utf8") > 512_000) invalid();
  return content;
}
