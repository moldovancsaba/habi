import { createHash } from "node:crypto";
import { scoreKidexResult } from "./scoring.mjs";

export const KIDEX_QUALITY_MODEL = Object.freeze({
  version: "kidex-assessment-quality-v1",
  readyThreshold: 80,
  reviewThreshold: 60,
  minimumCoverage: 0.85,
  lowConfidenceRatio: 0.35,
  domainVariance: 1.75,
});

const DOMAINS = ["movement", "social", "mental"];

function canonicalJson(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
    .join(",")}}`;
}

export function digestKidexValue(value) {
  return createHash("sha256").update(canonicalJson(value)).digest("hex");
}

const REASON_MESSAGES = Object.freeze({
  low_domain_coverage:
    "Too many expected observation items are still unscored for a strong interpretation.",
  low_scorer_confidence:
    "A high share of scored items were marked low-confidence, so interpretation should be reviewed.",
  missing_observer_context:
    "Session observer or conductor context is missing, which weakens traceability.",
  missing_evidence:
    "No evidence attachment is linked to this measurement session.",
  large_domain_variance:
    "The measured domains are far apart, so the result needs conductor review before parent-facing use.",
  quality_derivation_failed:
    "Quality could not be derived safely, so this assessment needs review.",
});

function reason(code, severity) {
  return {
    code,
    severity,
    messageKey: `assessmentQuality.${code}`,
    message: REASON_MESSAGES[code],
  };
}

function validScore(value) {
  return Number.isSafeInteger(value) && value >= 1 && value <= 6;
}

export function deriveKidexQuality(content, answers, computedAt) {
  try {
    if (content.scoringModelRef !== "kidex-standard-0.5-0.3-0.2-v1")
      return null;

    const ratedItems = content.items.filter(
      (item) =>
        item.type === "rating" &&
        DOMAINS.includes(
          content.sections.find((section) => section.id === item.sectionId)
            ?.domain,
        ),
    );
    if (ratedItems.length === 0) return null;

    const answerById = new Map(
      answers.map((answer) => [answer.itemId, answer]),
    );
    const domainScores = Object.fromEntries(
      DOMAINS.map((domain) => [domain, []]),
    );
    const scored = [];
    for (const item of ratedItems) {
      const answer = answerById.get(item.id);
      if (!answer || !validScore(answer.value)) continue;
      const domain = content.sections.find(
        (section) => section.id === item.sectionId,
      )?.domain;
      domainScores[domain].push(answer.value);
      scored.push(answer);
    }

    const coverage = scored.length / ratedItems.length;
    const lowConfidenceCount = scored.filter(
      (answer) => answer.confidence === "low",
    ).length;
    const missingConfidenceCount = scored.filter(
      (answer) => !answer.confidence,
    ).length;
    const lowConfidenceRatio = scored.length
      ? (lowConfidenceCount + missingConfidenceCount * 0.5) / scored.length
      : 1;
    const domainAverages = Object.fromEntries(
      DOMAINS.map((domain) => {
        const values = domainScores[domain];
        return [
          domain,
          values.length
            ? values.reduce((sum, value) => sum + value, 0) / values.length
            : null,
        ];
      }),
    );
    const presentAverages = Object.values(domainAverages).filter(
      (value) => value !== null,
    );
    const variance =
      presentAverages.length >= 2
        ? Math.max(...presentAverages) - Math.min(...presentAverages)
        : 0;

    // The KIDEX source model treats observer context and evidence as explicit
    // inputs. Habi's current attempt contract does not collect either, so retain
    // those source warnings instead of claiming they were supplied.
    const missingObserverContext = true;
    const missingEvidence = true;
    const reasons = [];
    if (coverage < KIDEX_QUALITY_MODEL.minimumCoverage)
      reasons.push(reason("low_domain_coverage", "blocking"));
    if (lowConfidenceRatio >= KIDEX_QUALITY_MODEL.lowConfidenceRatio)
      reasons.push(reason("low_scorer_confidence", "warning"));
    if (missingObserverContext)
      reasons.push(reason("missing_observer_context", "warning"));
    if (missingEvidence) reasons.push(reason("missing_evidence", "warning"));
    if (variance >= KIDEX_QUALITY_MODEL.domainVariance)
      reasons.push(reason("large_domain_variance", "warning"));

    const coveragePenalty = Math.round((1 - coverage) * 45);
    const confidencePenalty = Math.round(lowConfidenceRatio * 25);
    const evidencePenalty = missingEvidence ? 10 : 0;
    const contextPenalty = missingObserverContext ? 10 : 0;
    const variancePenalty =
      variance >= KIDEX_QUALITY_MODEL.domainVariance ? 10 : 0;
    const score = Math.max(
      0,
      Math.min(
        100,
        100 -
          coveragePenalty -
          confidencePenalty -
          evidencePenalty -
          contextPenalty -
          variancePenalty,
      ),
    );
    const state =
      reasons.some((item) => item.severity === "blocking") ||
      score < KIDEX_QUALITY_MODEL.reviewThreshold
        ? "insufficient"
        : score < KIDEX_QUALITY_MODEL.readyThreshold
          ? "review_needed"
          : "ready";

    return {
      modelVersion: KIDEX_QUALITY_MODEL.version,
      score,
      state,
      coverage,
      lowConfidenceRatio,
      domainVariance: variance,
      reasons,
      computedAt,
    };
  } catch {
    return {
      modelVersion: KIDEX_QUALITY_MODEL.version,
      score: 0,
      state: "review_needed",
      coverage: 0,
      lowConfidenceRatio: 1,
      domainVariance: 0,
      reasons: [reason("quality_derivation_failed", "warning")],
      computedAt,
    };
  }
}

export function createKidexResultSnapshot({
  attempt,
  content,
  contentDigest,
  computedAt,
}) {
  const score = scoreKidexResult(content, attempt.answers);
  const snapshot = {
    schemaVersion: 1,
    sourceAttemptRevision: attempt.revision + 1,
    instrumentRef: {
      templateId: attempt.templateId,
      version: attempt.templateVersion,
      digest: contentDigest,
    },
    scoringModelRef: content.scoringModelRef,
    answerDigest: digestKidexValue(attempt.answers),
    score,
    quality: deriveKidexQuality(content, attempt.answers, computedAt),
    // Athlete/parent consent has no approved policy or capture flow yet. Null
    // is an explicit fail-closed state consumed by the publication workflow.
    consentSnapshot: null,
    computedAt,
  };
  return { ...snapshot, digest: digestKidexValue(snapshot) };
}

export function digestKidexSnapshot(snapshot) {
  const { digest: _digest, ...content } = snapshot;
  return digestKidexValue(content);
}
