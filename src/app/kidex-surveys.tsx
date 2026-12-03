"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BodyText,
  ChoiceChip,
  GdsInline,
  GdsStack,
  SectionPanel,
  SemanticButton,
  Select as GdsSelect,
  StateBlock,
  Textarea as GdsTextarea,
  TextInput as GdsTextInput,
} from "@sovereignsquad/gds/client";

type Item = {
  id: string;
  sectionId: string;
  title: string;
  prompt: string;
  type: string;
  required: boolean;
  min: number | null;
  max: number | null;
  options: string[] | null;
  maxLength: number | null;
};
type Content = {
  title: string;
  description: string;
  locale: string;
  sourceInstrumentRef: unknown;
  scoringModelRef: unknown;
  responseScale: { id: string; minimum: number; maximum: number };
  sections: Array<{
    id: string;
    label: string;
    domain: string | null;
    weight: number | null;
  }>;
  items: Item[];
};
type Survey = {
  id: string;
  revision: number;
  status: string;
  title: string;
  description: string;
  itemCount: number;
  sectionCount: number;
  draft?: Content;
  publishedVersions: Array<{
    version: number;
    digest: string;
    createdAt: string;
    content?: Content;
  }>;
  sourceInstrumentRef?: unknown;
};
type Instrument = {
  instrumentId: string;
  version: string;
  label: string;
  itemCount: number;
  sectionCount: number;
  digest: string;
  publicationStatus: "blocked" | "approved";
  publicationBlockers: string[];
};
type Library = { instruments: Instrument[]; templates: Survey[] };
const approvalLabels: Record<string, string> = {
  rights_unverified: "felhasználási jogok",
  population_unverified: "célcsoport jóváhagyása",
  consent_unverified: "hozzájárulási alap",
  scoringParity_unverified: "pontozási egyezőség",
  governance_record_missing: "jóváhagyási nyilvántartás",
  instrument_missing: "forráskérdőív",
};
const qualityReasonLabels: Record<string, string> = {
  low_domain_coverage: "Túl kevés válasz a megbízható kiértékeléshez.",
  low_scorer_confidence: "A kitöltő több válaszban kevésbé biztos.",
  missing_observer_context: "A megfigyelési helyzet nincs rögzítve.",
  missing_evidence: "Nincs csatolt bizonyíték.",
  large_domain_variance: "A területek pontszámai jelentősen eltérnek.",
  quality_derivation_failed: "A minőség nem volt biztonságosan kiszámítható.",
};
const lifecycleActionLabels: Record<string, string> = {
  completed: "beküldve ellenőrzésre",
  approved: "jóváhagyva",
  rejected: "elutasítva",
  needs_revision: "javítás kérve",
  published: "közzétéve",
  withdrawn: "visszavonva",
};
type AssignedAssessment = {
  assignment: {
    id: string;
    playerId: string;
    playerLabel: string;
    templateVersion: number;
    expiresAt: string | null;
  };
  survey: {
    title: string;
    description: string;
    items: Item[];
    sections: Content["sections"];
  };
  latestAttempt: Attempt | null;
};
type Attempt = {
  id: string;
  assignmentId: string;
  revision: number;
  status: string;
  answers: Array<{
    itemId: string;
    value: string | number | string[];
    answeredAt: string;
    confidence?: "low" | "medium" | "high";
  }>;
  completedAt: string | null;
  updatedAt: string;
  resultStatus: string | null;
  reviewedAt: string | null;
  publishedAt: string | null;
  resultSnapshot?: {
    sourceAttemptRevision: number;
    digest: string;
    consentSnapshot: null;
    quality: {
      score: number;
      state: "ready" | "review_needed" | "insufficient";
      reasons: Array<{
        code: string;
        severity: string;
        messageKey: string;
        message: string;
      }>;
    } | null;
  } | null;
};
type ResultLifecycleEvent = {
  revision: number;
  action: string;
  rationale: string | null;
  occurredAt: string;
  visibility: "private" | "parents_and_coaches";
};
type ReliabilityAlert = {
  code: string;
  severity: "warning" | "blocking";
  messageKey: string;
  acknowledged: boolean;
  acknowledgedAt: string | null;
  resolutionNote: string | null;
};
type ReliabilityView = {
  attemptId: string;
  source: { revision: number; digest: string };
  detectorVersion: string;
  alerts: ReliabilityAlert[];
  temporalShift: { state: "policy_unavailable"; enabled: false };
};
type Score = {
  domainAverages: Record<string, number | null>;
  ski: number | null;
  answered: number;
  total: number;
};
type PendingSurveyCommand = {
  path: string;
  method: string;
  body: unknown;
  serializedBody: string;
  key: string;
};
type PendingAttemptCommand = {
  path: string;
  method: string;
  body: string;
  key: string;
};

async function json<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.code ?? "REQUEST_FAILED");
  return body as T;
}
function message(error: unknown) {
  const code = error instanceof Error ? error.message : "";
  if (code === "AUTHENTICATION_REQUIRED")
    return "Jelentkezz be a Habi SSO-fiókoddal.";
  if (code === "ACCESS_DENIED")
    return "Ehhez a KIDEX Conductor aktív jogosultsága szükséges.";
  if (code === "CAPABILITY_DISABLED")
    return "A KIDEX-hez szükséges funkció jelenleg globálisan ki van kapcsolva. A Habi superadmin vagy Conductor a KIDEX funkciókezelésben tudja bekapcsolni; ez önmagában nem ad hozzáférést sportolói adatokhoz.";
  if (code === "INSTRUMENT_APPROVAL_REQUIRED")
    return "Ez az eredeti KIDEX kérdőív még nem publikálható. A publikálás előtt igazolni kell a felhasználási jogokat, a célcsoportot, a hozzájárulás alapját és a pontozási egyezőséget.";
  if (code === "CONSENT_REQUIRED")
    return "Az eredmény nem tehető közzé, amíg nincs jóváhagyott és rögzített hozzájárulási alap.";
  if (code === "QUALITY_REVIEW_REQUIRED")
    return "Az eredmény minősége nem éri el a közzétételi küszöböt. Ellenőrizd a válaszokat és a hiányzó adatokat.";
  if (code === "DEPENDENCY_UNAVAILABLE")
    return "Az adatbázis-frissítés hiányzik, vagy a kapcsolat nem érhető el.";
  if (code === "REVISION_CONFLICT")
    return "A kérdőív időközben megváltozott. Töltsd újra, és ellenőrizd a piszkozatot.";
  return "A művelet nem sikerült. Frissítsd az állapotot, majd próbáld újra.";
}
function capabilityDisabled(error: string) {
  return error.includes(
    "szükséges funkció jelenleg globálisan ki van kapcsolva",
  );
}
const fresh = () => crypto.randomUUID();
const blankItem = (id: string): Item => ({
  id,
  sectionId: "section-1",
  title: "",
  prompt: "",
  type: "rating",
  required: true,
  min: 1,
  max: 6,
  options: null,
  maxLength: null,
});
export default function KidexSurveys() {
  const [library, setLibrary] = useState<Library | null>(null);
  const [current, setCurrent] = useState<Survey | null>(null);
  const [content, setContent] = useState<Content | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pendingCommand, setPendingCommand] =
    useState<PendingSurveyCommand | null>(null);
  const pendingCommandRef = useRef<PendingSurveyCommand | null>(null);
  const [pendingAttemptCommand, setPendingAttemptCommand] =
    useState<PendingAttemptCommand | null>(null);
  const pendingAttemptCommandRef = useRef<PendingAttemptCommand | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [assigned, setAssigned] = useState<AssignedAssessment[]>([]);
  const [assignedError, setAssignedError] = useState("");
  const [activeAssessment, setActiveAssessment] =
    useState<AssignedAssessment | null>(null);
  const [activeAttempt, setActiveAttempt] = useState<Attempt | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [responseValue, setResponseValue] = useState<
    string | number | string[] | null
  >(null);
  const [confidenceValue, setConfidenceValue] = useState<
    "low" | "medium" | "high" | null
  >(null);
  const [newSectionLabel, setNewSectionLabel] = useState("");
  const [activeScore, setActiveScore] = useState<Score | null>(null);
  const [resultRationale, setResultRationale] = useState("");
  const [activeLifecycleEvents, setActiveLifecycleEvents] = useState<
    ResultLifecycleEvent[]
  >([]);
  const [reliabilityView, setReliabilityView] =
    useState<ReliabilityView | null>(null);
  const [reliabilityLoading, setReliabilityLoading] = useState(false);
  const [reliabilityError, setReliabilityError] = useState("");
  const [reliabilityNote, setReliabilityNote] = useState("");
  const activeAttemptId = activeAttempt?.id ?? null;
  const activeAttemptStatus = activeAttempt?.status ?? null;
  const activeAttemptRevision = activeAttempt?.revision ?? null;

  useEffect(() => {
    let active = true;
    setReliabilityView(null);
    setReliabilityError("");
    if (!activeAttemptId || activeAttemptStatus !== "completed") {
      setReliabilityLoading(false);
      return () => {
        active = false;
      };
    }
    setReliabilityLoading(true);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    void fetch(`/api/kidex/attempts/${activeAttemptId}/reliability`, {
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => json<ReliabilityView>(response))
      .then((view) => {
        if (active) setReliabilityView(view);
      })
      .catch((reason) => {
        if (active) setReliabilityError(message(reason));
      })
      .finally(() => {
        if (active) setReliabilityLoading(false);
      });
    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [activeAttemptId, activeAttemptRevision, activeAttemptStatus]);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await json<Library>(
        await fetch("/api/kidex/surveys", {
          credentials: "same-origin",
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        }),
      );
      setLibrary(data);
    } catch (e) {
      setError(message(e));
    } finally {
      setLoading(false);
    }
  }, []);
  const loadAssigned = useCallback(async () => {
    setAssignedError("");
    try {
      const body = await json<{ items: AssignedAssessment[] }>(
        await fetch("/api/kidex/assignments", {
          credentials: "same-origin",
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        }),
      );
      setAssigned(body.items);
    } catch (reason) {
      setAssignedError(message(reason));
    }
  }, []);
  useEffect(() => {
    void load();
    void loadAssigned();
  }, [load, loadAssigned]);
  async function command(path: string, method: string, body: unknown) {
    const serializedBody = JSON.stringify(body);
    const existing = pendingCommandRef.current;
    if (
      existing &&
      (existing.path !== path ||
        existing.method !== method ||
        existing.serializedBody !== serializedBody)
    ) {
      setError(
        "Az előző mentés eredménye még nem ismert. Ismételd meg ugyanazt a műveletet, mielőtt új módosítást küldenél.",
      );
      return null;
    }
    const pending = existing ?? {
      path,
      method,
      body,
      serializedBody,
      key: fresh(),
    };
    if (!existing) {
      pendingCommandRef.current = pending;
      setPendingCommand(pending);
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(path, {
        method,
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": pending.key,
        },
        body: pending.serializedBody,
        signal: AbortSignal.timeout(15000),
      });
      if (
        !response.ok &&
        response.status < 500 &&
        response.status !== 408 &&
        response.status !== 429
      ) {
        pendingCommandRef.current = null;
        setPendingCommand(null);
      }
      const result = await json<Survey>(response);
      const item = result;
      pendingCommandRef.current = null;
      setPendingCommand(null);
      if (item) {
        setCurrent(item);
        setContent(
          item.draft ?? item.publishedVersions.at(-1)?.content ?? null,
        );
      }
      await load();
      return item;
    } catch (e) {
      setError(
        pendingCommandRef.current
          ? `A mentés eredménye nem ismert. Ugyanennek a kérésnek az ismétlése biztonságos. ${message(e)}`
          : message(e),
      );
      return null;
    } finally {
      setBusy(false);
    }
  }
  async function attemptCommand<T>(
    path: string,
    method: string,
    body: unknown,
  ): Promise<T> {
    const serializedBody = JSON.stringify(body);
    const existing = pendingAttemptCommandRef.current;
    if (
      existing &&
      (existing.path !== path ||
        existing.method !== method ||
        existing.body !== serializedBody)
    )
      throw new Error("ATTEMPT_COMMAND_PENDING");
    const pending = existing ?? {
      path,
      method,
      body: serializedBody,
      key: fresh(),
    };
    if (!existing) {
      pendingAttemptCommandRef.current = pending;
      setPendingAttemptCommand(pending);
    }
    try {
      const response = await fetch(path, {
        method,
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": pending.key,
        },
        body: pending.body,
        signal: AbortSignal.timeout(15000),
      });
      if (
        !response.ok &&
        response.status < 500 &&
        response.status !== 408 &&
        response.status !== 429
      ) {
        pendingAttemptCommandRef.current = null;
        setPendingAttemptCommand(null);
      }
      const result = await json<T>(response);
      pendingAttemptCommandRef.current = null;
      setPendingAttemptCommand(null);
      return result;
    } catch (reason) {
      if (
        pendingAttemptCommandRef.current &&
        !(
          reason instanceof Error &&
          reason.message === "ATTEMPT_COMMAND_PENDING"
        )
      )
        setError(
          "A kitöltés eredménye bizonytalan. Az újrapróbálás ugyanazt a mentést és verziót használja.",
        );
      throw reason;
    }
  }
  async function retryAttemptCommand() {
    const pending = pendingAttemptCommandRef.current;
    if (!pending) return;
    setBusy(true);
    setError("");
    try {
      await attemptCommand(
        pending.path,
        pending.method,
        JSON.parse(pending.body),
      );
      await loadAssigned();
      setActiveAssessment(null);
      setActiveAttempt(null);
      setResultRationale("");
      setActiveLifecycleEvents([]);
      setActiveScore(null);
      setNotice(
        "A korábbi művelet rendezve. Nyisd meg újra a hozzárendelést a friss állapot folytatásához.",
      );
    } catch (reason) {
      setError(message(reason));
    } finally {
      setBusy(false);
    }
  }
  async function create(instrumentId?: string) {
    const item = await command(
      "/api/kidex/surveys",
      "POST",
      instrumentId ? { instrumentId } : {},
    );
    if (item) setNotice("A piszkozat létrejött. Szerkeszd, majd mentsd el.");
  }
  async function open(id: string) {
    setBusy(true);
    setError("");
    try {
      const result = await json<Survey>(
        await fetch(`/api/kidex/surveys/${encodeURIComponent(id)}`, {
          credentials: "same-origin",
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        }),
      );
      setCurrent(result);
      setContent(
        result.draft ?? result.publishedVersions.at(-1)?.content ?? null,
      );
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function beginAssessment(item: AssignedAssessment) {
    setBusy(true);
    setError("");
    try {
      if (
        item.latestAttempt?.status === "completed" &&
        !["rejected", "needs_revision"].includes(
          item.latestAttempt.resultStatus ?? "",
        )
      ) {
        const review = await json<{
          attempt: Attempt;
          content: Content;
          score: Score;
          lifecycleEvents: ResultLifecycleEvent[];
        }>(
          await fetch(`/api/kidex/attempts/${item.latestAttempt.id}`, {
            credentials: "same-origin",
            cache: "no-store",
            signal: AbortSignal.timeout(15000),
          }),
        );
        setActiveAssessment({
          ...item,
          survey: {
            ...item.survey,
            items: review.content.items,
            sections: review.content.sections,
          },
        });
        setActiveAttempt(review.attempt);
        setResultRationale("");
        setActiveLifecycleEvents(review.lifecycleEvents ?? []);
        setActiveScore(review.score);
        await loadAssigned();
        return;
      }
      const body = await attemptCommand<{ attempt: Attempt; content: Content }>(
        `/api/kidex/assignments/${item.assignment.id}/attempts`,
        "POST",
        {},
      );
      const selected = {
        ...item,
        survey: {
          ...item.survey,
          items: body.content.items,
          sections: body.content.sections,
        },
      };
      setActiveAssessment(selected);
      setActiveAttempt(body.attempt);
      setResultRationale("");
      setActiveLifecycleEvents([]);
      setActiveScore(null);
      const firstUnanswered = body.content.items.findIndex(
        (surveyItem) =>
          !body.attempt.answers.some(
            (answer) => answer.itemId === surveyItem.id,
          ),
      );
      const startIndex =
        firstUnanswered < 0 ? body.content.items.length - 1 : firstUnanswered;
      setQuestionIndex(Math.max(0, startIndex));
      const prior = body.attempt.answers.find(
        (answer) =>
          answer.itemId === body.content.items[Math.max(0, startIndex)]?.id,
      );
      setResponseValue(prior?.value ?? null);
      setConfidenceValue(prior?.confidence ?? null);
      await loadAssigned();
    } catch (reason) {
      setError(message(reason));
    } finally {
      setBusy(false);
    }
  }
  async function saveResponse(nextIndex: number) {
    if (!activeAssessment || !activeAttempt) return;
    const item = activeAssessment.survey.items[questionIndex];
    if (!item || responseValue === null) return;
    setBusy(true);
    setError("");
    try {
      const body = await attemptCommand<{ attempt: Attempt }>(
        `/api/kidex/attempts/${activeAttempt.id}/answers`,
        "PUT",
        {
          expectedRevision: activeAttempt.revision,
          itemId: item.id,
          value: responseValue,
          ...(item.type === "rating" && confidenceValue
            ? { confidence: confidenceValue }
            : {}),
        },
      );
      setActiveAttempt(body.attempt);
      if (nextIndex >= activeAssessment.survey.items.length) {
        const complete = await attemptCommand<{
          attempt: Attempt;
          score: Score;
        }>(`/api/kidex/attempts/${body.attempt.id}/complete`, "POST", {
          expectedRevision: body.attempt.revision,
        });
        setActiveAttempt(complete.attempt);
        setActiveScore(complete.score);
        setNotice(
          "A kitöltés mentve. A Conductor ellenőrzésére vár; a szülő és az edző még nem látja.",
        );
        await loadAssigned();
        return;
      }
      setQuestionIndex(nextIndex);
      const prior = body.attempt.answers.find(
        (answer) =>
          answer.itemId === activeAssessment.survey.items[nextIndex]?.id,
      );
      setResponseValue(prior?.value ?? null);
      setConfidenceValue(prior?.confidence ?? null);
    } catch (reason) {
      setError(message(reason));
    } finally {
      setBusy(false);
    }
  }
  async function reviewResult(
    decision: "approved" | "rejected" | "needs_revision",
  ) {
    if (!activeAttempt || !resultRationale.trim()) return;
    setBusy(true);
    setError("");
    try {
      const result = await attemptCommand<{
        attempt: Attempt;
        score: Score;
        lifecycleEvents: ResultLifecycleEvent[];
      }>(`/api/kidex/attempts/${activeAttempt.id}/review`, "POST", {
        expectedRevision: activeAttempt.revision,
        decision,
        rationale: resultRationale.trim(),
      });
      setActiveAttempt(result.attempt);
      setActiveScore(result.score);
      setActiveLifecycleEvents(result.lifecycleEvents ?? []);
      await loadAssigned();
    } catch (reason) {
      setError(message(reason));
    } finally {
      setBusy(false);
    }
  }
  async function publishResult() {
    if (!activeAttempt) return;
    setBusy(true);
    setError("");
    try {
      const result = await attemptCommand<{
        attempt: Attempt;
        score: Score;
        lifecycleEvents: ResultLifecycleEvent[];
      }>(`/api/kidex/attempts/${activeAttempt.id}/publish`, "POST", {
        expectedRevision: activeAttempt.revision,
        visibility: "parents_and_coaches",
      });
      setActiveAttempt(result.attempt);
      setActiveScore(result.score);
      setActiveLifecycleEvents(result.lifecycleEvents ?? []);
      setNotice(
        "Az eredmény közzétéve. Az arra jogosult szülők és edzők mostantól látják.",
      );
      await loadAssigned();
    } catch (reason) {
      setError(message(reason));
    } finally {
      setBusy(false);
    }
  }
  async function withdrawResult() {
    if (!activeAttempt || !resultRationale.trim()) return;
    setBusy(true);
    setError("");
    try {
      const result = await attemptCommand<{
        attempt: Attempt;
        score: Score;
        lifecycleEvents: ResultLifecycleEvent[];
      }>(`/api/kidex/attempts/${activeAttempt.id}/withdraw`, "POST", {
        expectedRevision: activeAttempt.revision,
        reason: resultRationale.trim(),
      });
      setActiveAttempt(result.attempt);
      setActiveScore(result.score);
      setActiveLifecycleEvents(result.lifecycleEvents ?? []);
      setNotice(
        "Az eredmény hozzáférését visszavontuk a szülők és edzők elől.",
      );
      await loadAssigned();
    } catch (reason) {
      setError(message(reason));
    } finally {
      setBusy(false);
    }
  }
  async function acknowledgeReliability(alert: ReliabilityAlert) {
    if (!activeAttempt?.resultSnapshot || !reliabilityView) return;
    setBusy(true);
    setError("");
    setReliabilityError("");
    try {
      const result = await attemptCommand<ReliabilityView>(
        `/api/kidex/attempts/${activeAttempt.id}/reliability`,
        "POST",
        {
          snapshotDigest: activeAttempt.resultSnapshot.digest,
          sourceRevision: activeAttempt.resultSnapshot.sourceAttemptRevision,
          code: alert.code,
          resolutionNote: reliabilityNote.trim() || null,
        },
      );
      setReliabilityView(result);
      setReliabilityNote("");
    } catch (reason) {
      setReliabilityError(message(reason));
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (!current || !content) return;
    const item = await command(
      `/api/kidex/surveys/${encodeURIComponent(current.id)}`,
      "PUT",
      { expectedRevision: current.revision, content },
    );
    if (item) setNotice("A piszkozat elmentve.");
  }
  function changeItem(index: number, patch: Partial<Item>) {
    if (!content) return;
    setContent({
      ...content,
      scoringModelRef: null,
      items: content.items.map((item, i) =>
        i === index ? { ...item, ...patch } : item,
      ),
    });
  }
  const editable =
    current?.status === "draft" || current?.status === "published";
  return (
    <GdsStack gap="lg">
      <SectionPanel title="KIDEX kérdőívtár">
        <GdsStack gap="md">
          <BodyText>
            A KIDEX Conductor itt hoz létre és szerkeszt felméréseket. A
            közzétett változatok lezártak; módosításhoz új piszkozat készül. A
            tanulói eredményekhez külön, aktív edzői hozzárendelés szükséges.
          </BodyText>
          {error && (
            <StateBlock
              variant="error"
              title="Nem sikerült betölteni vagy menteni"
              description={error}
              action={
                <GdsInline gap="sm">
                  <SemanticButton
                    action="refresh"
                    label={
                      pendingAttemptCommand
                        ? "Ugyanannak a kitöltési műveletnek az újrapróbálása"
                        : pendingCommand
                          ? "Ugyanannak a mentésnek az újrapróbálása"
                          : "Újrapróbálás"
                    }
                    disabled={busy}
                    onClick={() =>
                      pendingAttemptCommand
                        ? void retryAttemptCommand()
                        : pendingCommand
                          ? void command(
                              pendingCommand.path,
                              pendingCommand.method,
                              pendingCommand.body,
                            )
                          : void load()
                    }
                  />
                  {capabilityDisabled(error) && (
                    <SemanticButton
                      action="settings"
                      label="KIDEX funkciók kezelése"
                      onClick={() =>
                        window.location.assign("/kidex?view=capabilities")
                      }
                    />
                  )}
                </GdsInline>
              }
            />
          )}
          {notice && <StateBlock variant="success" title={notice} />}
          {loading ? (
            <StateBlock variant="loading" title="Kérdőívek betöltése" />
          ) : (
            <>
              <GdsInline gap="sm">
                <SemanticButton
                  action="add"
                  label="Egyedi kérdőív létrehozása"
                  disabled={busy || Boolean(pendingCommand)}
                  onClick={() => void create()}
                />
              </GdsInline>
              <GdsStack gap="sm">
                {library?.instruments.map((instrument) => (
                  <SectionPanel
                    key={instrument.instrumentId}
                    title={instrument.label}
                  >
                    <GdsInline gap="sm">
                      <BodyText>
                        {instrument.itemCount} kérdés ·{" "}
                        {instrument.sectionCount} témakör · {instrument.version}
                      </BodyText>
                      <SemanticButton
                        action="add"
                        label={`${instrument.label} másolása piszkozatként`}
                        disabled={busy || Boolean(pendingCommand)}
                        onClick={() => void create(instrument.instrumentId)}
                      />
                    </GdsInline>
                    {instrument.publicationStatus === "blocked" && (
                      <StateBlock
                        variant="info"
                        title="Publikálás jóváhagyásig zárolva"
                        description={`Hiányzó jóváhagyások: ${instrument.publicationBlockers.map((code) => approvalLabels[code] ?? code).join(", ")}. A piszkozat tovább szerkeszthető.`}
                      />
                    )}
                  </SectionPanel>
                ))}
              </GdsStack>
              <SectionPanel title="Saját kérdőívek">
                {library?.templates.length ? (
                  <GdsStack gap="sm">
                    {library.templates.map((item) => (
                      <GdsInline key={item.id} gap="sm">
                        <BodyText>
                          {item.title} · {item.status} · {item.itemCount} kérdés
                          · v{item.revision}
                        </BodyText>
                        <SemanticButton
                          action="edit"
                          label="Megnyitás"
                          disabled={busy}
                          onClick={() => void open(item.id)}
                        />
                      </GdsInline>
                    ))}
                  </GdsStack>
                ) : (
                  <StateBlock variant="empty" title="Még nincs saját kérdőív" />
                )}
              </SectionPanel>
            </>
          )}
        </GdsStack>
      </SectionPanel>
      <SectionPanel title="Hozzárendelt sportolói felmérések">
        <GdsStack gap="md">
          <BodyText>
            Csak az aktív edző által ehhez a sportolóhoz és ehhez a
            kérdőívverzióhoz rendelt Conductor töltheti ki a felmérést.
          </BodyText>
          {assignedError && (
            <StateBlock
              variant="error"
              title="A hozzárendelések nem tölthetők be"
              description={assignedError}
              action={
                <GdsInline gap="sm">
                  <SemanticButton
                    action="refresh"
                    label="Hozzárendelések újratöltése"
                    disabled={busy}
                    onClick={() => void loadAssigned()}
                  />
                  {capabilityDisabled(assignedError) && (
                    <SemanticButton
                      action="settings"
                      label="KIDEX funkciók kezelése"
                      onClick={() =>
                        window.location.assign("/kidex?view=capabilities")
                      }
                    />
                  )}
                </GdsInline>
              }
            />
          )}
          {!assignedError && !assigned.length && (
            <StateBlock
              variant="empty"
              title="Nincs aktív sportolói hozzárendelés"
            />
          )}
          {assigned.map((item) => (
            <SectionPanel
              key={item.assignment.id}
              title={`${item.assignment.playerLabel} · ${item.survey.title}`}
            >
              <GdsStack gap="sm">
                <BodyText>
                  {item.survey.items.length} kérdés · v
                  {item.assignment.templateVersion} · lejár{" "}
                  {item.assignment.expiresAt
                    ? new Date(item.assignment.expiresAt).toLocaleDateString(
                        "hu-HU",
                      )
                    : "visszavonásig"}
                </BodyText>
                {item.latestAttempt?.status === "completed" &&
                item.latestAttempt.resultStatus === "published" ? (
                  <StateBlock
                    variant="success"
                    title="Az eredmény közzétéve"
                    description="A kapcsolt szülők és edzők megtekinthetik az eredményt."
                  />
                ) : (
                  <SemanticButton
                    action="edit"
                    label={
                      item.latestAttempt?.status === "started"
                        ? "Felmérés folytatása"
                        : item.latestAttempt?.status === "completed" &&
                            ["pending_review", "approved"].includes(
                              item.latestAttempt.resultStatus ?? "",
                            )
                          ? "Eredmény ellenőrzése és közzététele"
                          : item.latestAttempt?.status === "completed"
                            ? "Új kitöltés indítása"
                            : "Felmérés kitöltése"
                    }
                    disabled={busy || Boolean(pendingCommand)}
                    onClick={() => void beginAssessment(item)}
                  />
                )}
              </GdsStack>
            </SectionPanel>
          ))}
        </GdsStack>
      </SectionPanel>
      {activeAssessment && activeAttempt && (
        <SectionPanel title={`Kitöltés · ${activeAssessment.survey.title}`}>
          <GdsStack gap="md">
            <BodyText>
              {activeAssessment.assignment.playerLabel} ·{" "}
              {activeAttempt.answers.length} /{" "}
              {activeAssessment.survey.items.length} válasz
            </BodyText>
            {activeAttempt.status === "completed" ? (
              <GdsStack gap="md">
                <StateBlock
                  variant={
                    activeAttempt.resultStatus === "published"
                      ? "success"
                      : activeAttempt.resultStatus === "rejected"
                        ? "error"
                        : "info"
                  }
                  title={
                    activeAttempt.resultStatus === "published"
                      ? "Eredmény közzétéve"
                      : activeAttempt.resultStatus === "approved"
                        ? "Ellenőrizve · közzétételre vár"
                        : activeAttempt.resultStatus === "needs_revision"
                          ? "Új kitöltés szükséges"
                          : activeAttempt.resultStatus === "rejected"
                            ? "Az eredmény elutasítva"
                            : "Eredmény Conductor-ellenőrzésre vár"
                  }
                  description={
                    activeAttempt.resultStatus === "published"
                      ? "Az arra jogosult szülők és edzők mostantól látják az eredményt."
                      : "Az eredmény csak közzététel után jelenik meg a szülőknek és edzőknek."
                  }
                />
                <SectionPanel title="Megbízhatósági jelzések">
                  {reliabilityLoading ? (
                    <StateBlock
                      variant="info"
                      title="Jelzések betöltése"
                      description="A rögzített minőségi pillanatkép ellenőrzése folyamatban van."
                    />
                  ) : reliabilityError ? (
                    <GdsStack gap="sm">
                      <StateBlock
                        variant="error"
                        title="A jelzések nem érhetők el"
                        description={reliabilityError}
                      />
                      <SemanticButton
                        action="refresh"
                        label="Jelzések újrapróbálása"
                        onAction={async () => {
                          setReliabilityError("");
                          if (!activeAttempt) return;
                          try {
                            const response = await fetch(
                              `/api/kidex/attempts/${activeAttempt.id}/reliability`,
                              {
                                credentials: "same-origin",
                                cache: "no-store",
                                signal: AbortSignal.timeout(10000),
                              },
                            );
                            setReliabilityView(
                              await json<ReliabilityView>(response),
                            );
                          } catch (reason) {
                            setReliabilityError(message(reason));
                          }
                        }}
                      />
                    </GdsStack>
                  ) : reliabilityView?.alerts.length ? (
                    <GdsStack gap="sm">
                      <BodyText>
                        Forrás: {reliabilityView.detectorVersion} ·
                        eredményváltozat {reliabilityView.source.revision}
                      </BodyText>
                      {reliabilityView.alerts.map((alert) => (
                        <SectionPanel
                          key={alert.code}
                          title={
                            qualityReasonLabels[alert.code] ?? alert.messageKey
                          }
                        >
                          <GdsStack gap="xs">
                            <BodyText>
                              {alert.severity === "blocking"
                                ? "Blokkoló jelzés"
                                : "Figyelmeztetés"}
                            </BodyText>
                            {alert.acknowledged ? (
                              <BodyText>
                                Rögzítve:{" "}
                                {alert.acknowledgedAt
                                  ? new Date(
                                      alert.acknowledgedAt,
                                    ).toLocaleString("hu-HU")
                                  : "igen"}
                                {alert.resolutionNote
                                  ? ` · ${alert.resolutionNote}`
                                  : ""}
                              </BodyText>
                            ) : (
                              <SemanticButton
                                action="edit"
                                label={`Jelzés ellenőrzésének rögzítése: ${qualityReasonLabels[alert.code] ?? alert.messageKey}`}
                                disabled={
                                  busy || Boolean(pendingAttemptCommand)
                                }
                                onAction={() => acknowledgeReliability(alert)}
                              />
                            )}
                          </GdsStack>
                        </SectionPanel>
                      ))}
                      {reliabilityView.alerts.some(
                        (alert) => !alert.acknowledged,
                      ) && (
                        <GdsTextarea
                          label="Megjegyzés a jelzés ellenőrzéséhez (nem kötelező)"
                          maxLength={1000}
                          value={reliabilityNote}
                          onChange={(event) =>
                            setReliabilityNote(event.currentTarget.value)
                          }
                        />
                      )}
                      <BodyText>
                        Az időbeli változásjelzés jelenleg ki van kapcsolva,
                        mert nincs jóváhagyott küszöbérték-szabály.
                      </BodyText>
                    </GdsStack>
                  ) : (
                    <StateBlock
                      variant="success"
                      title="Nincs rögzített megbízhatósági jelzés"
                      description="Az időbeli változásjelzés nincs bekapcsolva."
                    />
                  )}
                </SectionPanel>
                {activeScore && (
                  <BodyText>
                    {activeScore.ski === null
                      ? `${activeScore.answered}/${activeScore.total} válasz · standard KIDEX összpontszám nem alkalmazható`
                      : `KIDEX összpontszám: ${activeScore.ski.toFixed(2)} / 6 · ${activeScore.answered}/${activeScore.total} válasz`}
                  </BodyText>
                )}
                {activeAttempt.resultSnapshot?.quality && (
                  <GdsStack gap="xs">
                    <BodyText>
                      Minőségi állapot:{" "}
                      {
                        (
                          {
                            ready: "Megfelelő",
                            review_needed: "Conductor-ellenőrzés szükséges",
                            insufficient: "Nem elegendő",
                          } as const
                        )[activeAttempt.resultSnapshot.quality.state]
                      }{" "}
                      · {activeAttempt.resultSnapshot.quality.score}/100
                    </BodyText>
                    {activeAttempt.resultSnapshot.quality.reasons.map(
                      (item) => (
                        <BodyText key={item.code}>
                          {qualityReasonLabels[item.code] ?? item.message}
                        </BodyText>
                      ),
                    )}
                  </GdsStack>
                )}
                <GdsStack gap="xs">
                  {activeAssessment.survey.items.map((item) => {
                    const value = activeAttempt.answers.find(
                      (answer) => answer.itemId === item.id,
                    )?.value;
                    return (
                      <BodyText key={item.id}>
                        {item.prompt} —{" "}
                        {Array.isArray(value)
                          ? value.join(", ")
                          : (value ?? "—")}
                      </BodyText>
                    );
                  })}
                </GdsStack>
                {activeAttempt.resultStatus === "pending_review" && (
                  <GdsStack gap="sm">
                    <GdsTextarea
                      label="Ellenőrzési indoklás"
                      maxLength={1000}
                      value={resultRationale}
                      onChange={(event) =>
                        setResultRationale(event.currentTarget.value)
                      }
                    />
                    <BodyText>
                      Röviden rögzítsd, mi alapján döntöttél. Az indoklás a
                      felülvizsgálati előzmény része.
                    </BodyText>
                    <GdsInline gap="sm">
                      <SemanticButton
                        action="send"
                        label="Eredmény jóváhagyása"
                        disabled={
                          busy ||
                          !resultRationale.trim() ||
                          activeAttempt.resultSnapshot?.quality?.state ===
                            "insufficient"
                        }
                        onClick={() => void reviewResult("approved")}
                      />
                      <SemanticButton
                        action="edit"
                        label="Javítás szükséges"
                        disabled={busy || !resultRationale.trim()}
                        onClick={() => void reviewResult("needs_revision")}
                      />
                      <SemanticButton
                        action="delete"
                        label="Eredmény elutasítása"
                        disabled={busy || !resultRationale.trim()}
                        onClick={() => void reviewResult("rejected")}
                      />
                    </GdsInline>
                  </GdsStack>
                )}
                {activeAttempt.resultStatus === "approved" && (
                  <GdsStack gap="sm">
                    {!activeAttempt.resultSnapshot?.consentSnapshot && (
                      <StateBlock
                        variant="info"
                        title="Közzététel jelenleg blokkolva"
                        description="Nincs rögzített, jóváhagyott hozzájárulási alap. A szülők és edzők nem látják ezt az eredményt."
                      />
                    )}
                    <SemanticButton
                      action="send"
                      label="Eredmény közzététele a szülőknek és edzőknek"
                      disabled={
                        busy ||
                        !activeAttempt.resultSnapshot?.consentSnapshot ||
                        activeAttempt.resultSnapshot.quality?.state ===
                          "insufficient"
                      }
                      onClick={() => void publishResult()}
                    />
                  </GdsStack>
                )}
                {activeAttempt.resultStatus === "published" && (
                  <GdsStack gap="sm">
                    <GdsTextarea
                      label="Visszavonás indoka"
                      maxLength={1000}
                      value={resultRationale}
                      onChange={(event) =>
                        setResultRationale(event.currentTarget.value)
                      }
                    />
                    <BodyText>
                      Visszavonás után az arra jogosult szülők és edzők többé
                      nem látják ezt a változatot.
                    </BodyText>
                    <SemanticButton
                      action="delete"
                      label="Közzétett eredmény visszavonása"
                      disabled={busy || !resultRationale.trim()}
                      onClick={() => void withdrawResult()}
                    />
                  </GdsStack>
                )}
                {activeLifecycleEvents.length > 0 && (
                  <SectionPanel title="Eredmény-előzmények">
                    <GdsStack gap="xs">
                      {activeLifecycleEvents.map((event) => (
                        <BodyText key={`${event.revision}-${event.action}`}>
                          {event.revision}. változat ·{" "}
                          {lifecycleActionLabels[event.action] ?? event.action}{" "}
                          · {new Date(event.occurredAt).toLocaleString("hu-HU")}
                          {event.rationale ? ` · ${event.rationale}` : ""}
                        </BodyText>
                      ))}
                    </GdsStack>
                  </SectionPanel>
                )}
              </GdsStack>
            ) : (
              (() => {
                const item = activeAssessment.survey.items[questionIndex];
                if (!item)
                  return (
                    <StateBlock
                      variant="empty"
                      title="Nincs megválaszolható kérdés"
                    />
                  );
                const section = activeAssessment.survey.sections.find(
                  (entry) => entry.id === item.sectionId,
                );
                const savedValue =
                  activeAttempt.answers.find(
                    (answer) => answer.itemId === item.id,
                  )?.value ?? null;
                const hasUnsavedValue =
                  JSON.stringify(savedValue) !==
                    JSON.stringify(responseValue) ||
                  (item.type === "rating" &&
                    (activeAttempt.answers.find(
                      (answer) => answer.itemId === item.id,
                    )?.confidence ?? null) !== confidenceValue);
                return (
                  <GdsStack gap="md">
                    <BodyText>
                      {section?.label ?? "Kérdés"} · {questionIndex + 1} /{" "}
                      {activeAssessment.survey.items.length}
                    </BodyText>
                    <SectionPanel title={item.title}>
                      <GdsStack gap="md">
                        <BodyText>{item.prompt}</BodyText>
                        {item.type === "rating" && (
                          <GdsStack gap="sm">
                            <GdsSelect
                              label="Válasz"
                              value={
                                responseValue === null
                                  ? null
                                  : String(responseValue)
                              }
                              onChange={(value) =>
                                setResponseValue(value ? Number(value) : null)
                              }
                              data={Array.from(
                                {
                                  length: (item.max ?? 6) - (item.min ?? 1) + 1,
                                },
                                (_, i) => ({
                                  value: String((item.min ?? 1) + i),
                                  label: String((item.min ?? 1) + i),
                                }),
                              )}
                            />
                            <GdsSelect
                              label="Mennyire vagy biztos ebben a válaszban?"
                              description="Opcionális. Ha üresen hagyod, a KIDEX minőségi modellje hiányzó bizonyosságként számolja."
                              value={confidenceValue}
                              onChange={(value) =>
                                setConfidenceValue(
                                  value as "low" | "medium" | "high" | null,
                                )
                              }
                              data={[
                                { value: "low", label: "Kevésbé biztos" },
                                { value: "medium", label: "Közepesen biztos" },
                                { value: "high", label: "Biztos" },
                              ]}
                            />
                          </GdsStack>
                        )}
                        {item.type === "single_choice" && (
                          <GdsSelect
                            label="Válasz"
                            value={
                              typeof responseValue === "string"
                                ? responseValue
                                : null
                            }
                            onChange={(value) => setResponseValue(value)}
                            data={(item.options ?? []).map((value) => ({
                              value,
                              label: value,
                            }))}
                          />
                        )}
                        {item.type === "multi_choice" && (
                          <GdsStack gap="xs">
                            <BodyText>
                              Válaszd ki az összes megfelelő lehetőséget.
                            </BodyText>
                            <GdsInline gap="xs">
                              {(item.options ?? []).map((value) => {
                                const selected =
                                  Array.isArray(responseValue) &&
                                  responseValue.includes(value);
                                return (
                                  <ChoiceChip
                                    key={value}
                                    label={value}
                                    active={selected}
                                    onClick={() =>
                                      setResponseValue(
                                        selected
                                          ? Array.isArray(responseValue)
                                            ? responseValue.filter(
                                                (entry) => entry !== value,
                                              )
                                            : []
                                          : [
                                              ...(Array.isArray(responseValue)
                                                ? responseValue
                                                : []),
                                              value,
                                            ],
                                      )
                                    }
                                  />
                                );
                              })}
                            </GdsInline>
                          </GdsStack>
                        )}
                        {item.type === "short_text" && (
                          <GdsTextarea
                            label="Válasz"
                            maxLength={item.maxLength ?? 500}
                            value={
                              typeof responseValue === "string"
                                ? responseValue
                                : ""
                            }
                            onChange={(event) =>
                              setResponseValue(event.currentTarget.value)
                            }
                          />
                        )}
                      </GdsStack>
                    </SectionPanel>
                    <GdsInline gap="sm">
                      {questionIndex > 0 && (
                        <SemanticButton
                          action="back"
                          label="Előző kérdés"
                          disabled={busy || hasUnsavedValue}
                          onClick={() => {
                            const priorIndex = questionIndex - 1;
                            const prior = activeAttempt.answers.find(
                              (answer) =>
                                answer.itemId ===
                                activeAssessment.survey.items[priorIndex]?.id,
                            );
                            setQuestionIndex(priorIndex);
                            setResponseValue(prior?.value ?? null);
                            setConfidenceValue(prior?.confidence ?? null);
                          }}
                        />
                      )}
                      <SemanticButton
                        action="save"
                        label={
                          questionIndex + 1 ===
                          activeAssessment.survey.items.length
                            ? "Válasz mentése és felmérés lezárása"
                            : "Válasz mentése és következő kérdés"
                        }
                        disabled={
                          busy ||
                          responseValue === null ||
                          (Array.isArray(responseValue) &&
                            responseValue.length === 0) ||
                          (typeof responseValue === "string" &&
                            !responseValue.trim())
                        }
                        onClick={() => void saveResponse(questionIndex + 1)}
                      />
                      <SemanticButton
                        action="close"
                        label="Később folytatom"
                        disabled={busy || hasUnsavedValue}
                        onClick={() => {
                          setActiveAssessment(null);
                          setActiveAttempt(null);
                          setResultRationale("");
                          setActiveLifecycleEvents([]);
                        }}
                      />
                    </GdsInline>
                    {hasUnsavedValue && (
                      <BodyText>
                        A megadott válasz még nincs mentve. Mentsd el, mielőtt
                        később folytatod.
                      </BodyText>
                    )}
                  </GdsStack>
                );
              })()
            )}
          </GdsStack>
        </SectionPanel>
      )}
      {current && content && (
        <SectionPanel title={`Szerkesztő · ${current.status}`}>
          <GdsStack gap="md">
            <BodyText>
              {current.status === "in_review"
                ? "Ellenőrzésre beküldve. Közzététellel új, változtathatatlan verzió készül."
                : "A kérdések módosítása mentés után verziózott piszkozatként tárolódik."}
            </BodyText>
            <GdsTextInput
              label="Kérdőív címe"
              required
              disabled={busy || !editable}
              value={content.title}
              onChange={(event) =>
                setContent({ ...content, title: event.currentTarget.value })
              }
            />
            <GdsTextarea
              label="Leírás"
              disabled={busy || !editable}
              value={content.description}
              onChange={(event) =>
                setContent({
                  ...content,
                  description: event.currentTarget.value,
                })
              }
            />
            <GdsInline gap="sm" align="end">
              <GdsTextInput
                label="Új témakör neve"
                disabled={busy || !editable || content.sections.length >= 10}
                value={newSectionLabel}
                onChange={(event) =>
                  setNewSectionLabel(event.currentTarget.value)
                }
              />
              <SemanticButton
                action="add"
                label="Témakör hozzáadása"
                disabled={
                  busy ||
                  !editable ||
                  content.sections.length >= 10 ||
                  !newSectionLabel.trim()
                }
                onClick={() => {
                  const label = newSectionLabel.trim();
                  setContent({
                    ...content,
                    scoringModelRef: null,
                    sections: [
                      ...content.sections,
                      {
                        id: `section-${fresh()}`,
                        label,
                        domain: null,
                        weight: null,
                      },
                    ],
                  });
                  setNewSectionLabel("");
                }}
              />
            </GdsInline>
            {content.sections.map((section) => (
              <SectionPanel key={section.id} title={section.label}>
                <GdsStack gap="sm">
                  {content.sections.length > 1 &&
                    !content.items.some(
                      (item) => item.sectionId === section.id,
                    ) && (
                      <SemanticButton
                        action="delete"
                        label={`${section.label} témakör törlése`}
                        disabled={busy || !editable}
                        onClick={() =>
                          setContent({
                            ...content,
                            scoringModelRef: null,
                            sections: content.sections.filter(
                              (candidate) => candidate.id !== section.id,
                            ),
                          })
                        }
                      />
                    )}
                  {content.items
                    .filter((item) => item.sectionId === section.id)
                    .map((item) => {
                      const index = content.items.indexOf(item);
                      return (
                        <SectionPanel
                          key={item.id}
                          title={`Kérdés ${index + 1}`}
                        >
                          <GdsStack gap="sm">
                            <GdsSelect
                              label="Témakör"
                              disabled={busy || !editable}
                              value={item.sectionId}
                              onChange={(value) => {
                                if (value)
                                  changeItem(index, { sectionId: value });
                              }}
                              data={content.sections.map((candidate) => ({
                                value: candidate.id,
                                label: candidate.label,
                              }))}
                            />
                            <GdsTextInput
                              label="Rövid cím"
                              required
                              disabled={busy || !editable}
                              value={item.title}
                              onChange={(event) =>
                                changeItem(index, {
                                  title: event.currentTarget.value,
                                })
                              }
                            />
                            <GdsTextarea
                              label="Kérdés szövege"
                              required
                              disabled={busy || !editable}
                              value={item.prompt}
                              onChange={(event) =>
                                changeItem(index, {
                                  prompt: event.currentTarget.value,
                                })
                              }
                            />
                            <GdsSelect
                              label="Választípus"
                              disabled={busy || !editable}
                              value={item.type}
                              onChange={(value) => {
                                if (value)
                                  changeItem(index, {
                                    type: value,
                                    options: [
                                      "single_choice",
                                      "multi_choice",
                                    ].includes(value)
                                      ? (item.options ?? [
                                          "1. válasz",
                                          "2. válasz",
                                        ])
                                      : null,
                                    min: value === "rating" ? 1 : null,
                                    max: value === "rating" ? 6 : null,
                                    maxLength:
                                      value === "short_text" ? 500 : null,
                                  });
                              }}
                              data={[
                                { value: "rating", label: "1–6 értékelés" },
                                {
                                  value: "single_choice",
                                  label: "Egy válaszlehetőség",
                                },
                                {
                                  value: "multi_choice",
                                  label: "Több válaszlehetőség",
                                },
                                {
                                  value: "short_text",
                                  label: "Rövid szöveges válasz",
                                },
                              ]}
                            />
                            {item.options && (
                              <GdsTextarea
                                label="Válaszlehetőségek (soronként egy)"
                                disabled={busy || !editable}
                                value={item.options.join("\n")}
                                onChange={(event) =>
                                  changeItem(index, {
                                    options: event.currentTarget.value
                                      .split("\n")
                                      .slice(0, 20),
                                  })
                                }
                              />
                            )}
                            <SemanticButton
                              action="delete"
                              label={`Kérdés ${index + 1} törlése`}
                              disabled={
                                busy || !editable || content.items.length <= 1
                              }
                              onClick={() =>
                                setContent({
                                  ...content,
                                  scoringModelRef: null,
                                  items: content.items.filter(
                                    (_, itemIndex) => itemIndex !== index,
                                  ),
                                })
                              }
                            />
                          </GdsStack>
                        </SectionPanel>
                      );
                    })}
                  <SemanticButton
                    action="add"
                    label={`Kérdés hozzáadása: ${section.label}`}
                    disabled={busy || !editable || content.items.length >= 100}
                    onClick={() =>
                      setContent({
                        ...content,
                        scoringModelRef: null,
                        items: [
                          ...content.items,
                          blankItem(`custom-${fresh()}`),
                        ],
                      })
                    }
                  />
                </GdsStack>
              </SectionPanel>
            ))}
            <GdsInline gap="sm">
              {editable && (
                <>
                  <SemanticButton
                    action="save"
                    label="Piszkozat mentése"
                    disabled={busy}
                    onClick={() => void save()}
                  />
                  {current.status === "draft" && (
                    <SemanticButton
                      action="send"
                      label="Beküldés ellenőrzésre"
                      disabled={
                        busy ||
                        Boolean(pendingCommand) ||
                        content.items.length === 0
                      }
                      onClick={() =>
                        void command(
                          `/api/kidex/surveys/${current.id}/submit`,
                          "POST",
                          { expectedRevision: current.revision },
                        )
                      }
                    />
                  )}
                </>
              )}
              {current.status === "in_review" && (
                <SemanticButton
                  action="send"
                  label="Ellenőrzés és közzététel"
                  disabled={busy || Boolean(pendingCommand)}
                  onClick={async () => {
                    const result = await command(
                      `/api/kidex/surveys/${current.id}/publish`,
                      "POST",
                      { expectedRevision: current.revision },
                    );
                    if (result)
                      setNotice(
                        "A kérdőív változtathatatlan verziója közzétéve.",
                      );
                  }}
                />
              )}
              {current.status !== "retired" && (
                <SemanticButton
                  action="delete"
                  label="Kérdőív archiválása"
                  disabled={busy || Boolean(pendingCommand)}
                  onClick={async () => {
                    const retired = await command(
                      `/api/kidex/surveys/${current.id}`,
                      "DELETE",
                      { expectedRevision: current.revision },
                    );
                    if (retired) {
                      setCurrent(null);
                      setContent(null);
                      setNotice("A kérdőív archiválva.");
                    }
                  }}
                />
              )}
              <SemanticButton
                action="close"
                label="Szerkesztő bezárása"
                disabled={busy}
                onClick={() => {
                  setCurrent(null);
                  setContent(null);
                }}
              />
            </GdsInline>
          </GdsStack>
        </SectionPanel>
      )}
    </GdsStack>
  );
}
