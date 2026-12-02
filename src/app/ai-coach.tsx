"use client";
import {
  Button as GdsButton,
  ConfirmDialog as GdsConfirmDialog,
  FloatingActionPlacement,
  SemanticButton,
  Textarea as GdsTextarea,
} from "@sovereignsquad/gds/client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import AiAnswerProgress, { type AnswerProgress } from "./ai-answer-progress";
import { productRequest, commandMessage } from "./product-request";
import styles from "./ai-coach.module.css";
export type CoachContext = {
  page: string;
  kind: string;
  id: string;
  revision: number;
  days?: number;
  metric?: string;
  from?: string;
  to?: string;
  actorRole?: string;
  eventKind?: string;
};
type Ref = { id: string; revision: number; span: null };
type Thread = {
  readOnly?: boolean;
  role?: string;
  id: string;
  revision: number;
  opening: string;
  context: CoachContext;
  updatedAt: string;
};
type Claim = { id: string; text: string; kind: string; evidenceRefs: Ref[] };
type Turn = {
  id: string;
  revision: number;
  question: string;
  createdAt: string;
  status: string;
  answer: null | {
    reply?: { text: string; sourceRefs: Ref[] };
    claims: Claim[];
    unknowns: string[];
    clarifyingQuestions: string[];
  };
  guidance?: {
    claim: Claim;
    unknowns: string[];
    questions: string[];
    asOfDate: string;
  } | null;
  progress?: AnswerProgress;
  answerMode?: string;
  conversation?: {
    repeated: boolean;
    suppressRepeatedAnswer: boolean;
    lead: string;
    questions: string[];
  } | null;
  pendingReview: boolean;
  reviewState: string;
  reviewRationale: string;
  sourceState: string;
  failureReason?: string | null;
  cancellableJob?: { id: string; revision: number } | null;
  sources: {
    id: string;
    revision: number;
    title: string;
    at: string;
    role: string;
  }[];
};
type MessageHistory = {
  items: {
    id: string;
    threadId: string;
    text: string;
    at: string;
    role: string;
    ignored: boolean;
    safetySignal?: boolean;
    canManage?: boolean;
    understanding: {
      acts: string[];
      subject: string;
      notes: { quote: string; kind: string; timeText: string | null }[];
    };
  }[];
  nextCursor: string | null;
};
const actLabels: Record<string, string> = {
  question: "Kérdés",
  update: "Új beszámoló",
  correction: "Pontosítás",
  preference: "Preferencia",
  goal: "Cél",
  feedback: "Visszajelzés",
  hypothesis: "Feltételezés",
  other: "Üzenet",
};
type Fact = {
  id: string;
  category: string;
  text: string;
  at: string;
  sourceRefs: Ref[];
  counterEvidence: Ref[];
  status: string;
};
type Recommendation = {
  id: string;
  practiceId: string;
  title: string;
  what: string;
  why: string;
  uncertainty: string;
  reviewAt: string;
  sourceRefs: Ref[];
  feedback: string;
};
type Profile = {
  revision: number;
  updatedAt: string;
  sourceCount: number;
  coverageFrom: string | null;
  coverageTo: string | null;
  facts: Fact[];
  recommendations: Recommendation[];
};
const CoachEntry = createContext<null | {
  page: string;
  open: (context?: Partial<CoachContext>, threadId?: string) => void;
}>(null);
export function SmartToy() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      width="24"
      height="24"
    >
      <path
        d="M11 2h2v3h5a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h5V2Zm-5 5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1H6Zm1 3h3v3H7v-3Zm7 0h3v3h-3v-3ZM8 16h8v2H8v-2ZM0 10h2v6H0v-6Zm22 0h2v6h-2v-6Z"
        fill="currentColor"
      />
    </svg>
  );
}
export function AiCoachButton({
  context,
  threadId,
  label = "Kérdezd a Habi AI-edzőt",
}: {
  context?: Partial<CoachContext>;
  threadId?: string;
  label?: string;
}) {
  const entry = useContext(CoachEntry);
  if (!entry) return null;
  return (
    <SemanticButton
      action="help"
      label="AI-edző"
      aria-label={label}
      title={label}
      onClick={() => entry.open(context, threadId)}
    />
  );
}
export function AiCoachProvider({
  children,
  actorId,
  role,
  playerId,
  csrfToken,
  page,
  filters = {},
}: {
  children: ReactNode;
  actorId: string | null;
  role: string;
  playerId: string | null;
  csrfToken: string;
  page: string;
  filters?: Partial<CoachContext>;
}) {
  const [selection, setSelection] = useState<{
    owner: string;
    target: CoachContext;
    threadId?: string;
  } | null>(null);
  const identity = `${actorId}:${role}:${playerId}`;
  const context = selection?.owner === identity ? selection.target : null;
  const open = (input?: Partial<CoachContext>, threadId?: string) =>
    setSelection({
      owner: identity,
      threadId,
      target: {
        page,
        kind: "page",
        id: page,
        revision: 1,
        ...filters,
        ...input,
      },
    });
  const enabled = !!actorId && !!playerId;
  return (
    <CoachEntry.Provider value={enabled ? { page, open } : null}>
      {children}
      {enabled && (
        <FloatingActionPlacement position="bottom-end">
          <SemanticButton
            action="help"
            label="AI-edző"
            aria-label="AI-edző megnyitása"
            onClick={() => open()}
          />
        </FloatingActionPlacement>
      )}
      {enabled && context && (
        <CoachPanel
          key={`${identity}:${selection?.threadId ?? "current"}:${context.kind}:${context.id}`}
          initialThreadId={selection?.threadId}
          role={role}
          playerId={playerId as string}
          csrfToken={csrfToken}
          context={context}
          onClose={() => {
            setSelection(null);
            window.dispatchEvent(
              new CustomEvent("habi:activity", { detail: { playerId } }),
            );
          }}
        />
      )}
    </CoachEntry.Provider>
  );
}
const categoryLabels: Record<string, string> = {
  known: "Amit rögzítettél",
  recent: "Legutóbbi beszámolók",
  pattern: "Ismétlődések a mentett válaszokban",
  helped: "Ami a visszajelzés szerint segített",
  question: "Nyitott kérdések",
};
const feedbackLabels: Record<string, string> = {
  try: "Kipróbálom",
  adapt: "Módosítanám",
  dismiss: "Most nem kérem",
  helped: "Segített",
  not_helped: "Nem segített",
  not_yet: "Még nem próbáltam",
};
function CoachPanel({
  initialThreadId,
  role,
  playerId,
  csrfToken,
  context,
  onClose,
}: {
  initialThreadId?: string;
  role: string;
  playerId: string;
  csrfToken: string;
  context: CoachContext;
  onClose: () => void;
}) {
  const composer = useRef<HTMLTextAreaElement>(null);
  const dialog = useRef<HTMLDialogElement>(null),
    end = useRef<HTMLDivElement>(null);
  const base = `/api/v1/players/${encodeURIComponent(playerId)}`;
  const [readOnly, setReadOnly] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [tab, setTab] = useState("chat"),
    [threads, setThreads] = useState<Thread[]>([]),
    [thread, setThread] = useState<Thread | null>(null),
    [turns, setTurns] = useState<Turn[]>([]),
    [older, setOlder] = useState<string | null>(null),
    [olderThreads, setOlderThreads] = useState<string | null>(null);
  const ownerLabel =
    readOnly && thread?.role
      ? thread.role === "player"
        ? "Játékos"
        : thread.role === "parent"
          ? "Szülő"
          : "Edző"
      : null;
  const [history, setHistory] = useState<MessageHistory>({
    items: [],
    nextCursor: null,
  });
  const [profile, setProfile] = useState<Profile | null>(null),
    [reviews, setReviews] = useState<Turn[]>([]),
    [question, setQuestion] = useState(""),
    [memory, setMemory] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [source, setSource] = useState<{
      title: string;
      text: string;
      at: string;
      role: string;
    } | null>(null),
    [factLimit, setFactLimit] = useState(20);
  const [editing, setEditing] = useState<Fact | null>(null),
    [correction, setCorrection] = useState(""),
    [reviewNotes, setReviewNotes] = useState<Record<string, string>>({}),
    [feedbackNotes, setFeedbackNotes] = useState<Record<string, string>>({});
  const [openedSources, setOpenedSources] = useState<Set<string>>(new Set());
  const requestEpoch = useRef(0);
  const pendingTurns = turns.filter((t) => t.status === "queued");
  const activeProgress =
    pendingTurns.find(
      (t) => t.progress && !["queued", "retry_wait"].includes(t.progress.phase),
    )?.progress ?? pendingTurns[0]?.progress;
  const liveStatus = (
    {
      queued: "Feldolgozásra vár",
      retrieving: "Források betöltése",
      provider_wait: "Várakozás az AI-ra",
      generating: "A válasz készül",
      repairing: "Automatikus újragenerálás",
      checking: "Források ellenőrzése",
      saving: "A válasz mentése",
      retry_wait: "Újrapróbálásra vár",
      reconnecting: "Újracsatlakozás",
    } as Record<string, string>
  )[activeProgress?.phase ?? "queued"];
  const pending = pendingTurns.length > 0;
  const request = useCallback(
    (
      path: string,
      body?: unknown,
      method = body === undefined ? "GET" : "POST",
    ) => productRequest(base + path, csrfToken, body, method),
    [base, csrfToken],
  );
  async function refresh(id: string) {
    const body = await request(`/ai-coach/${encodeURIComponent(id)}`);
    setThread(body.thread);
    setReadOnly(body.readOnly === true);
    setTurns(body.items);
    setOlder(body.nextCursor);
  }
  async function refreshProfile() {
    const body = await request("/ai-profile");
    setProfile(body.profile);
    if (body.history) setHistory(body.history);
  }
  async function refreshReviews() {
    if (role === "coach") setReviews((await request("/ai-reviews")).items);
  }
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    requestEpoch.current++;
    setNotice("");
    try {
      await action();
    } catch (error) {
      setNotice(commandMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function send(text: string, newThread = false) {
    const result = await request("/ai-coach", {
      threadId: newThread ? null : (thread?.id ?? null),
      question: text,
      context: !newThread && thread ? thread.context : context,
      expectedRevision: newThread ? 0 : (thread?.revision ?? 0),
    });
    await refresh(result.threadId);
    const list = await request("/ai-coach");
    setThreads(list.items);
    setOlderThreads(list.nextCursor);
    setQuestion("");
  }
  const contextKey = JSON.stringify(context);
  // Cancel read results from a closed panel; writes remain idempotent and recoverable from history.
  useEffect(() => {
    const node = dialog.current,
      previous = document.activeElement as HTMLElement | null;
    node?.showModal();
    return () => {
      node?.close();
      previous?.focus();
    };
  }, []);
  useEffect(() => {
    let current = true;
    setBusy(true);
    setNotice("");
    setThread(null);
    setTurns([]);
    setSource(null);
    void (async () => {
      const list = await request("/ai-coach");
      if (!current) return;
      setThreads(list.items);
      setOlderThreads(list.nextCursor);
      const match = initialThreadId
        ? { id: initialThreadId }
        : list.items.find(
            (t: Thread) =>
              !t.readOnly && JSON.stringify(t.context) === contextKey,
          );
      if (match) {
        const body = await request(`/ai-coach/${match.id}`);
        if (!current) return;
        setThread(body.thread);
        setReadOnly(body.readOnly === true);
        setTurns(body.items);
        setOlder(body.nextCursor);
      } else {
        const result = await request("/ai-coach", {
          threadId: null,
          question: "",
          context,
          expectedRevision: 0,
        });
        if (!current) return;
        const body = await request(`/ai-coach/${result.threadId}`);
        if (!current) return;
        setThread(body.thread);
        setReadOnly(body.readOnly === true);
        setTurns(body.items);
        setOlder(body.nextCursor);
      }
      const body = await request("/ai-profile");
      if (current) {
        setProfile(body.profile);
        if (body.history) setHistory(body.history);
      }
    })()
      .catch((error) => {
        if (current) setNotice(commandMessage(error));
      })
      .finally(() => {
        if (current) setBusy(false);
      });
    return () => {
      current = false;
    };
  }, [contextKey, context, request, initialThreadId]); // Scope changes remount the panel.
  useEffect(() => {
    if (!thread?.id || !pending) return;
    let current = true;
    const timer = setInterval(() => {
      const epoch = requestEpoch.current;
      void request(`/ai-coach/${thread.id}`)
        .then((body) => {
          if (current && epoch === requestEpoch.current) {
            setThread(body.thread);
            setTurns(body.items);
            setOlder(body.nextCursor);
          }
        })
        .catch(() => {
          if (current)
            setNotice(
              "A válasz ellenőrzése most szünetel. A beszélgetés megmaradt; újranyitva folytathatod.",
            );
        });
    }, 3000);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [thread?.id, pending, request]);
  useEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ block: "nearest" });
  }, [turns.length]);
  function close() {
    if (question.trim() || memory.trim() || correction.trim()) {
      setConfirmClose(true);
      return;
    }
    onClose();
  }
  async function openSource(ref: Ref, reviewId?: string) {
    const body = await request(
      `/ai-sources/${encodeURIComponent(ref.id)}?revision=${ref.revision}${reviewId ? `&reviewId=${reviewId}` : readOnly && thread ? `&threadId=${encodeURIComponent(thread.id)}` : ""}`,
    );
    setSource(body.source);
    setOpenedSources((old) => new Set([...old, `${ref.id}:${ref.revision}`]));
  }
  function sourcesList(refs: Ref[], reviewId?: string) {
    return (
      <div className={styles.sources}>
        {refs.map((ref) => (
          <GdsButton
            className={styles.sourceButton}
            type="button"
            key={`${ref.id}-${ref.revision}`}
            onClick={() => void run(() => openSource(ref, reviewId))}
          >
            Forrás ·{" "}
            {ref.id.startsWith("habi-") ? "Habi-tartalom" : ref.id.slice(0, 8)}{" "}
            · v{ref.revision}
          </GdsButton>
        ))}
      </div>
    );
  }
  function reviewCard(turn: Turn) {
    return (
      <article className={styles.card} key={turn.id}>
        <p className={styles.eyebrow}>
          SZEMÉLYES KÖVETKEZTETÉS · ELLENŐRZÉSRE VÁR
        </p>
        <p>{turn.question}</p>
        {turn.answer?.claims.map((claim) => (
          <div key={claim.id}>
            <p>{claim.text}</p>
            {sourcesList(
              claim.evidenceRefs,
              turn.reviewState === "requested" ? turn.id : undefined,
            )}
          </div>
        ))}
        <GdsTextarea
          label="Ellenőrzés indoklása"
          id={`review-${turn.id}`}
          maxLength={2000}
          value={reviewNotes[turn.id] ?? ""}
          onChange={(e) =>
            setReviewNotes({ ...reviewNotes, [turn.id]: e.currentTarget.value })
          }
        />
        {["approved", "rejected"].map((decision) => (
          <GdsButton
            type="button"
            key={decision}
            disabled={
              busy ||
              !reviewNotes[turn.id]?.trim() ||
              (decision === "approved" &&
                !turn.answer?.claims.every((c) =>
                  c.evidenceRefs.every((r) =>
                    openedSources.has(`${r.id}:${r.revision}`),
                  ),
                ))
            }
            onClick={() =>
              void run(async () => {
                await request(`/ai-reviews/${turn.id}`, {
                  decision,
                  expectedRevision: turn.revision,
                  rationale: reviewNotes[turn.id],
                });
                await refreshReviews();
                if (thread) await refresh(thread.id);
              })
            }
          >
            {decision === "approved" ? "Jóváhagyom" : "Elutasítom"}
          </GdsButton>
        ))}
      </article>
    );
  }
  return (
    <>
      <dialog
        ref={dialog}
        className={styles.dialog}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        aria-labelledby="ai-coach-title"
      >
        <div className={styles.panel}>
          <header className={styles.header}>
            <div>
              <p className={styles.eyebrow}>HABI · SZEMÉLYES SEGÍTSÉG</p>
              <h2 id="ai-coach-title">
                <SmartToy /> AI-edző
              </h2>
              {pending && (
                <span className={styles.liveStatus} aria-hidden="true">
                  {pendingTurns.length > 1
                    ? `${pendingTurns.length} kérdés · `
                    : ""}
                  {liveStatus}
                </span>
              )}
            </div>
            <SemanticButton
              action="cancel"
              label="Vissza az oldalra"
              type="button"
              onClick={close}
            />
          </header>
          <p className={styles.context}>
            Erről beszélünk:{" "}
            {thread?.opening.split("\n")[0] ?? "Kiválasztott tartalom"}
            {context.days ? ` · ${context.days} nap` : ""}
          </p>
          {!readOnly && (
            <p className={styles.privacy}>
              Ez a beszélgetés a saját{" "}
              {role === "player"
                ? "játékosi"
                : role === "parent"
                  ? "szülői"
                  : "edzői"}{" "}
              nézetedhez tartozik. Az edző a játékoshoz tartozó beszélgetéseket
              és eseményeket megtekintheti.
            </p>
          )}
          {readOnly && (
            <p role="status" className={styles.muted}>
              {ownerLabel
                ? `${ownerLabel} beszélgetését tekinted meg.`
                : "Másik résztvevő beszélgetését tekinted meg."}{" "}
              Az eredeti üzenetek és válaszok változatlanok; saját kérdéshez
              indíts új beszélgetést.
            </p>
          )}
          <nav className={styles.tabs} aria-label="AI-edző nézetek">
            {[
              ["chat", "Beszélgetés"],
              ["profile", "Amit Habi tud"],
              ["history", "Üzenetelőzmények"],
              ["recommendations", "Javaslatok"],
              ...(role === "coach" ? [["reviews", "Ellenőrzés"]] : []),
            ].map(([id, label]) => (
              <GdsButton
                type="button"
                key={id}
                aria-current={tab === id ? "page" : undefined}
                onClick={() => {
                  setTab(id);
                  if (id === "reviews") void run(refreshReviews);
                  if (
                    id === "profile" ||
                    id === "recommendations" ||
                    id === "history"
                  )
                    void run(refreshProfile);
                }}
              >
                {label}
              </GdsButton>
            ))}
          </nav>
          {notice && (
            <p role="status" className={styles.notice}>
              {notice}
            </p>
          )}
          {source && (
            <section className={styles.sourceView} aria-label="Eredeti forrás">
              <SemanticButton
                action="cancel"
                label="Forrás bezárása"
                type="button"
                onClick={() => setSource(null)}
              />
              <h3>{source.title}</h3>
              <p>
                {source.at
                  ? new Date(source.at).toLocaleString("hu-HU")
                  : "Verziózott Habi-tartalom"}{" "}
                · {source.role}
              </p>
              <p className={styles.prewrap}>{source.text}</p>
            </section>
          )}
          {tab === "chat" && (
            <>
              <details>
                <summary>
                  {role === "coach"
                    ? "A játékoshoz tartozó AI-beszélgetések"
                    : "Korábbi AI-beszélgetéseim"}
                </summary>
                <div className={styles.history}>
                  {threads.map((t) => (
                    <GdsButton
                      type="button"
                      key={t.id}
                      onClick={() =>
                        void run(async () => {
                          await refresh(t.id);
                          setQuestion("");
                        })
                      }
                    >
                      {t.readOnly
                        ? `${t.role === "player" ? "Játékos" : t.role === "parent" ? "Szülő" : "Edző"} · `
                        : ""}
                      {t.opening.split("\n")[0]} ·{" "}
                      {new Date(t.updatedAt).toLocaleString("hu-HU")}
                    </GdsButton>
                  ))}
                  {olderThreads && (
                    <GdsButton
                      type="button"
                      onClick={() =>
                        void run(async () => {
                          const list = await request(
                            `/ai-coach?before=${olderThreads}`,
                          );
                          setThreads([...threads, ...list.items]);
                          setOlderThreads(list.nextCursor);
                        })
                      }
                    >
                      Régebbi beszélgetések
                    </GdsButton>
                  )}
                </div>
              </details>
              <GdsButton
                type="button"
                disabled={busy}
                onClick={() => void run(() => send("", true))}
              >
                Új beszélgetés erről a tartalomról
              </GdsButton>
              {thread &&
                (turns.length > 0 ? (
                  <details className={styles.assistant}>
                    <summary>A kijelölt tartalom magyarázata</summary>
                    <p className={styles.prewrap}>{thread.opening}</p>
                  </details>
                ) : (
                  <article className={styles.assistant}>
                    <strong>Habi AI-edző</strong>
                    <p className={styles.prewrap}>{thread.opening}</p>
                  </article>
                ))}
              {older && (
                <GdsButton
                  type="button"
                  onClick={() =>
                    void run(async () => {
                      const body = await request(
                        `/ai-coach/${thread?.id}?before=${older}`,
                      );
                      setTurns([...body.items, ...turns]);
                      setOlder(body.nextCursor);
                    })
                  }
                >
                  Korábbi üzenetek betöltése
                </GdsButton>
              )}
              {turns.map((turn) => (
                <section key={turn.id} className={styles.turn}>
                  <article className={styles.user}>
                    <strong>
                      {ownerLabel ? `${ownerLabel} üzenete` : "Üzeneted"}
                    </strong>
                    <p>{turn.question}</p>
                    <small className={styles.muted}>
                      Mentve az előzményekhez ·{" "}
                      {new Date(turn.createdAt).toLocaleString("hu-HU", {
                        timeZone: "Europe/Budapest",
                      })}
                    </small>
                  </article>
                  <article className={styles.assistant}>
                    <strong>Habi AI-edző</strong>
                    {turn.sourceState === "withdrawn" ? (
                      <p>
                        Ennek a válasznak egy forrása megváltozott vagy már nem
                        érhető el. Kérj új magyarázatot a most elérhető
                        adatokból.
                      </p>
                    ) : (
                      <>
                        {turn.progress && (
                          <AiAnswerProgress
                            progress={turn.progress}
                            observer={readOnly}
                          />
                        )}
                        {turn.answerMode === "source_summary" &&
                          turn.answer &&
                          !turn.conversation?.suppressRepeatedAnswer && (
                            <aside className={styles.notice}>
                              <strong>Forrásalapú összefoglaló</strong>
                              <p>
                                Az AI-szolgáltatás nem adott feldolgozható
                                választ. Az alábbiak az engedélyezett, mentett
                                források tényszerű összefoglalói.
                              </p>
                            </aside>
                          )}
                        {turn.answerMode === "plain_summary" &&
                          turn.answer &&
                          !turn.conversation?.suppressRepeatedAnswer && (
                            <p className={styles.muted}>
                              Egyszerű, forrásalapú összefoglaló
                            </p>
                          )}
                        {turn.answerMode === "model" &&
                          turn.answer &&
                          !turn.conversation?.suppressRepeatedAnswer && (
                            <p className={styles.muted}>
                              Kísérleti AI-válasz: nem ellenőrzött. Fontos
                              kérdésben kérdezd az edződet.
                            </p>
                          )}
                        {turn.cancellableJob && !readOnly && (
                          <SemanticButton
                            action="close"
                            label="Válasz feldolgozásának leállítása"
                            disabled={busy}
                            onClick={() =>
                              void run(async () => {
                                await productRequest(
                                  `/api/v1/jobs/${turn.cancellableJob?.id}/cancel`,
                                  csrfToken,
                                  {
                                    expectedRevision:
                                      turn.cancellableJob?.revision,
                                  },
                                );
                                const body = await request(
                                  `/ai-coach/${thread?.id}`,
                                );
                                setTurns(body.items);
                              })
                            }
                          />
                        )}
                        {turn.failureReason === "USER_CANCELLED" && (
                          <p>
                            A feldolgozást leállítottad. Az üzeneted megmaradt.
                          </p>
                        )}
                        {turn.status === "failed" &&
                          turn.failureReason !== "USER_CANCELLED" &&
                          turn.failureReason === "REPLACED_BY_QUESTION" && (
                            <p>
                              Az automatikus magyarázat helyett a saját
                              kérdésedre válaszolok.
                            </p>
                          )}
                        {turn.status === "failed" &&
                          turn.failureReason !== "USER_CANCELLED" &&
                          turn.failureReason !== "REPLACED_BY_QUESTION" && (
                            <>
                              <p>
                                A válasz most nem készült el. A kérdésed
                                megmaradt.
                              </p>
                              <GdsButton
                                type="button"
                                disabled={busy || readOnly}
                                onClick={() =>
                                  void run(() => send(turn.question))
                                }
                              >
                                Újra kérdezem
                              </GdsButton>
                            </>
                          )}
                        {turn.answer?.reply ? (
                          <>
                            <p className={styles.prewrap}>
                              {turn.answer.reply.text}
                            </p>
                            {readOnly && (
                              <AiCoachButton
                                label="Kérdezek erről edzőként"
                                context={{
                                  kind: "record",
                                  id: `coach-message-${turn.id}`,
                                  revision: 1,
                                }}
                              />
                            )}
                            {turn.answer.reply.sourceRefs.length > 0 && (
                              <details className={styles.evidence}>
                                <summary>Kapcsolódó előzmények</summary>
                                {sourcesList(turn.answer.reply.sourceRefs)}
                              </details>
                            )}
                          </>
                        ) : (
                          turn.answer &&
                          (() => {
                            const guidance = turn.guidance;
                            const continuation = turn.conversation;
                            const suppress =
                              continuation?.suppressRepeatedAnswer;
                            const lead = suppress
                              ? undefined
                              : (guidance?.claim ??
                                turn.answer.claims.find(
                                  (c) => c.id === "plain-checkin-v1",
                                ) ??
                                turn.answer.claims.find(
                                  (c) => c.kind === "general",
                                ) ??
                                turn.answer.claims[0]);
                            const evidence = turn.answer.claims.filter(
                              (c) =>
                                c.id !== lead?.id && c.kind !== "inference",
                            );
                            const unknowns = suppress
                              ? []
                              : [
                                  ...new Set([
                                    ...(guidance?.unknowns ?? []),
                                    ...turn.answer.unknowns,
                                  ]),
                                ];
                            const questions = continuation?.questions.length
                              ? continuation.questions
                              : (guidance?.questions ??
                                turn.answer.clarifyingQuestions);
                            const fact = (claim: Claim, concise = false) => (
                              <div key={claim.id}>
                                {claim.kind === "inference" && (
                                  <strong>Személyes következtetés</strong>
                                )}
                                <p>{claim.text}</p>
                                {!concise &&
                                  claim.evidenceRefs.map((ref) => {
                                    const source = turn.sources.find(
                                      (item) =>
                                        item.id === ref.id &&
                                        item.revision === ref.revision,
                                    );
                                    return source?.at ? (
                                      <p className={styles.muted} key={ref.id}>
                                        {source.title} ·{" "}
                                        {new Date(source.at).toLocaleString(
                                          "hu-HU",
                                          { timeZone: "Europe/Budapest" },
                                        )}{" "}
                                        · {source.role}
                                      </p>
                                    ) : null;
                                  })}
                                {sourcesList(claim.evidenceRefs)}
                              </div>
                            );
                            return (
                              <>
                                {continuation && (
                                  <div className={styles.answerLead}>
                                    <h3>Folytassuk innen</h3>
                                    <p>{continuation.lead}</p>
                                  </div>
                                )}
                                {lead && (
                                  <div className={styles.answerLead}>
                                    <h3>A rövid válasz</h3>
                                    {fact(lead, lead.id === "plain-checkin-v1")}
                                  </div>
                                )}
                                {unknowns.map((text) => (
                                  <p className={styles.muted} key={text}>
                                    {text}
                                  </p>
                                ))}
                                {evidence.length > 0 && (
                                  <details className={styles.evidence}>
                                    <summary>
                                      Mi alapján? · {evidence.length} kapcsolódó
                                      adat
                                    </summary>
                                    {evidence.map((claim) => fact(claim))}
                                  </details>
                                )}
                                {turn.answer.claims
                                  .filter(
                                    (c) =>
                                      c.kind === "inference" &&
                                      c.id !== lead?.id,
                                  )
                                  .map((claim) => fact(claim))}
                                {questions.length > 0 && (
                                  <div className={styles.followup}>
                                    <strong>
                                      Hogy pontosabban segíthessek:
                                    </strong>
                                    <ul>
                                      {questions.map((text) => (
                                        <li key={text}>{text}</li>
                                      ))}
                                    </ul>
                                    <GdsButton
                                      type="button"
                                      onClick={() => {
                                        composer.current?.focus();
                                        composer.current?.scrollIntoView({
                                          block: "center",
                                          behavior: "smooth",
                                        });
                                      }}
                                    >
                                      Válaszolok
                                    </GdsButton>
                                  </div>
                                )}
                              </>
                            );
                          })()
                        )}
                        {turn.pendingReview && (
                          <div className={styles.notice}>
                            <p>
                              A személyes következtetés edzői ellenőrzést
                              igényel.
                            </p>
                            {turn.reviewState === "requested" ? (
                              <p>Az ellenőrzési kérés elküldve.</p>
                            ) : role !== "coach" ? (
                              <GdsButton
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void run(async () => {
                                    await request(`/ai-reviews/${turn.id}`, {
                                      decision: "request",
                                      expectedRevision: turn.revision,
                                      rationale:
                                        "Ezt a kérdést, választ és a hivatkozott forrásokat külön megosztom az edzővel ellenőrzésre.",
                                    });
                                    if (thread) await refresh(thread.id);
                                  })
                                }
                              >
                                Ezt a választ és forrásait megosztom edzői
                                ellenőrzésre
                              </GdsButton>
                            ) : (
                              reviewCard(turn)
                            )}
                          </div>
                        )}
                        {turn.reviewState === "approved" && (
                          <p>Edző által ellenőrizve: {turn.reviewRationale}</p>
                        )}
                        {turn.reviewState === "rejected" && (
                          <p>
                            Az edző elutasította ezt a következtetést:{" "}
                            {turn.reviewRationale}
                          </p>
                        )}
                      </>
                    )}
                  </article>
                </section>
              ))}
              <div ref={end} />
              {!readOnly && (
                <form
                  className={styles.composer}
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(() => send(question));
                  }}
                >
                  <GdsTextarea
                    label="Írj a Habi AI-edzőnek"
                    ref={composer}
                    id="coach-question"
                    disabled={busy}
                    value={question}
                    maxLength={2000}
                    rows={3}
                    onChange={(e) => setQuestion(e.currentTarget.value)}
                    placeholder="Kérdezz, mondd el, mi változott, vagy jelezd, mi segített."
                  />
                  <div className={styles.suggestions}>
                    {[
                      "Magyarázd el egyszerűbben.",
                      "Milyen korábbi adatok kapcsolódnak ehhez?",
                      "Mit próbálhatnék ki?",
                    ].map((text) => (
                      <GdsButton
                        type="button"
                        key={text}
                        onClick={() => setQuestion(text)}
                      >
                        {text}
                      </GdsButton>
                    ))}
                  </div>
                  <GdsButton
                    className={styles.primary}
                    type="submit"
                    disabled={busy || !question.trim()}
                  >
                    Üzenet elküldése
                  </GdsButton>
                </form>
              )}
            </>
          )}
          {tab === "history" && (
            <>
              <h3>Üzenetek és visszajelzések</h3>
              <p>
                {role === "coach"
                  ? "A játékoshoz tartozó üzenetek minden résztvevőtől."
                  : "A saját, ehhez a játékoshoz és szerepkörhöz tartozó üzeneteid."}{" "}
                A beszámoló a közlő állítása; a kérdés és a feltételezés nem
                bizonyított tény. Az eredeti szöveg megmarad, a javítás külön
                előzmény.
              </p>
              {!history.items.length && <p>Még nincs mentett üzenet.</p>}
              {role === "coach" &&
                history.items.some((item) => item.safetySignal) && (
                  <aside className={styles.notice}>
                    <strong>Biztonsági jelzés</strong>
                    <p>
                      {history.items.filter((item) => item.safetySignal).length}{" "}
                      játékosüzenet biztonságra utaló kifejezést tartalmaz.
                      Olvasd el az üzenetet, és keresd meg a játékost
                      személyesen.
                    </p>
                  </aside>
                )}
              {history.items.map((item) => (
                <article className={styles.card} key={item.id}>
                  {role === "coach" && item.safetySignal && (
                    <p>
                      <strong>Biztonsági jelzés</strong>
                    </p>
                  )}
                  <p className={styles.eyebrow}>
                    {item.understanding.acts
                      .map((act) => actLabels[act] ?? act)
                      .join(" · ")}
                  </p>
                  <p className={styles.prewrap}>{item.text}</p>
                  <AiCoachButton
                    threadId={item.threadId}
                    context={context}
                    label="Beszélgetés megtekintése"
                  />
                  <p className={styles.muted}>
                    {new Date(item.at).toLocaleString("hu-HU", {
                      timeZone: "Europe/Budapest",
                    })}{" "}
                    ·{" "}
                    {item.role === "player"
                      ? "Játékos"
                      : item.role === "coach"
                        ? "Edző"
                        : "Szülő"}
                  </p>
                  {item.ignored ? (
                    <p>Nem használjuk új válaszokhoz vagy a profilhoz.</p>
                  ) : (
                    <>
                      {item.understanding.notes.length > 0 && (
                        <details>
                          <summary>Megjegyzett közlések</summary>
                          {item.understanding.notes.map((note) => (
                            <p key={`${item.id}-${note.kind}-${note.quote}`}>
                              {actLabels[note.kind]}: {note.quote}
                            </p>
                          ))}
                        </details>
                      )}
                      {item.canManage !== false && (
                        <GdsButton
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void run(async () => {
                              await request("/ai-profile", {
                                kind: "forget",
                                targetId: `coach-message-${item.id}`,
                                text: "",
                                value: "",
                                sourceRefs: [
                                  {
                                    id: `coach-message-${item.id}`,
                                    revision: 1,
                                    span: null,
                                  },
                                ],
                              });
                              await refreshProfile();
                              if (thread) await refresh(thread.id);
                            })
                          }
                        >
                          Ne használd a továbbiakban
                        </GdsButton>
                      )}
                    </>
                  )}
                </article>
              ))}
              {history.nextCursor && (
                <GdsButton
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      const body = await request(
                        `/ai-profile?before=${encodeURIComponent(history.nextCursor ?? "")}`,
                      );
                      setHistory({
                        items: [...history.items, ...body.history.items],
                        nextCursor: body.history.nextCursor,
                      });
                    })
                  }
                >
                  Korábbi üzenetek
                </GdsButton>
              )}
            </>
          )}
          {tab === "profile" && (
            <>
              <h3>Amit Habi megjegyzett</h3>
              <p>
                A profil a számodra hozzáférhető mentett forrásokat és saját
                pontosításaidat rendezi. {profile?.sourceCount ?? 0} forrás;
                frissítve:{" "}
                {profile
                  ? new Date(profile.updatedAt).toLocaleString("hu-HU")
                  : "betöltés…"}
                .
              </p>
              {profile?.coverageFrom && (
                <p>
                  Források időszaka:{" "}
                  {new Date(profile.coverageFrom).toLocaleDateString("hu-HU")} –{" "}
                  {profile.coverageTo
                    ? new Date(profile.coverageTo).toLocaleDateString("hu-HU")
                    : ""}
                </p>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(async () => {
                    await request("/ai-profile", {
                      kind: "memory",
                      targetId: "self",
                      text: memory,
                      value: "",
                      sourceRefs: [],
                    });
                    setMemory("");
                    await refreshProfile();
                  });
                }}
              >
                <GdsTextarea
                  label="Mit szeretnél, hogy Habi megjegyezzen?"
                  id="coach-memory"
                  maxLength={2000}
                  value={memory}
                  onChange={(e) => setMemory(e.currentTarget.value)}
                />
                <SemanticButton
                  action="save"
                  label="Megjegyzés a saját profilomhoz"
                  type="submit"
                  disabled={busy || !memory.trim()}
                />
              </form>
              {profile?.facts.slice(0, factLimit).map((fact) => (
                <article className={styles.card} key={fact.id}>
                  <p className={styles.eyebrow}>
                    {fact.status === "candidate"
                      ? "Beszélgetési megjegyzés · megerősítésre vár"
                      : categoryLabels[fact.category]}
                  </p>
                  <p className={styles.prewrap}>{fact.text}</p>
                  <p className={styles.muted}>
                    {new Date(fact.at).toLocaleString("hu-HU")}
                  </p>
                  {sourcesList(fact.sourceRefs)}
                  {fact.counterEvidence.length > 0 && (
                    <details>
                      <summary>Eltérő válaszok is vannak</summary>
                      {sourcesList(fact.counterEvidence)}
                    </details>
                  )}
                  {fact.status === "candidate" && (
                    <GdsButton
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void run(async () => {
                          await request("/ai-profile", {
                            kind: "memory",
                            targetId: fact.id,
                            text: fact.text,
                            value: "",
                            sourceRefs: fact.sourceRefs,
                          });
                          await refreshProfile();
                        })
                      }
                    >
                      Ezt megjegyezheted
                    </GdsButton>
                  )}
                  <GdsButton
                    type="button"
                    onClick={() => {
                      setEditing(fact);
                      setCorrection("");
                    }}
                  >
                    Pontosítom / már nem aktuális
                  </GdsButton>
                  {editing?.id === fact.id && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void run(async () => {
                          await request("/ai-profile", {
                            kind: "correction",
                            targetId: fact.id,
                            text: correction,
                            value: "incorrect",
                            sourceRefs: fact.sourceRefs,
                          });
                          setCorrection("");
                          setEditing(null);
                          await refreshProfile();
                        });
                      }}
                    >
                      <GdsTextarea
                        label="Mi változott, vagy mit pontosítanál?"
                        id="coach-correction"
                        maxLength={2000}
                        value={correction}
                        onChange={(e) => setCorrection(e.currentTarget.value)}
                      />
                      <SemanticButton
                        action="save"
                        label="Pontosítás mentése"
                        type="submit"
                        disabled={busy}
                      />
                      <SemanticButton
                        action="edit"
                        label="Már nem aktuális"
                        type="button"
                        onAction={() =>
                          run(async () => {
                            await request("/ai-profile", {
                              kind: "correction",
                              targetId: fact.id,
                              text: correction,
                              value: "outdated",
                              sourceRefs: fact.sourceRefs,
                            });
                            setCorrection("");
                            setEditing(null);
                            await refreshProfile();
                          })
                        }
                      />
                    </form>
                  )}
                </article>
              ))}
              {profile && profile.facts.length > factLimit && (
                <GdsButton
                  type="button"
                  onClick={() => setFactLimit(factLimit + 20)}
                >
                  További profilinformációk
                </GdsButton>
              )}
            </>
          )}
          {tab === "recommendations" && (
            <>
              <h3>Következő kipróbálható lépések</h3>
              <p>
                A saját beszámolókhoz kapcsolódó, önkéntesen választható szerzői
                gyakorlatok. A visszajelzésed befolyásolja a következő
                áttekintést.
              </p>
              {profile?.recommendations.length === 0 && (
                <p>
                  Még nincs elég mentett adat egy kapcsolódó javaslathoz. A
                  Gyakorlatok és saját célok oldalon önállóan is választhatsz.
                </p>
              )}
              {profile?.recommendations.map((r) => (
                <article className={styles.card} key={r.id}>
                  <h4>{r.title}</h4>
                  <p>{r.what}</p>
                  <strong>Miért kapcsolódhat most?</strong>
                  <p>{r.why}</p>
                  <p className={styles.muted}>{r.uncertainty}</p>
                  <p>
                    Újranézés:{" "}
                    {new Date(r.reviewAt).toLocaleDateString("hu-HU")}
                  </p>
                  {sourcesList(r.sourceRefs)}
                  {r.feedback && (
                    <p>Legutóbbi döntésed: {feedbackLabels[r.feedback]}</p>
                  )}
                  <GdsTextarea
                    label="Saját megjegyzés (nem kötelező)"
                    id={`feedback-${r.id}`}
                    maxLength={2000}
                    value={feedbackNotes[r.id] ?? ""}
                    onChange={(e) =>
                      setFeedbackNotes({
                        ...feedbackNotes,
                        [r.id]: e.currentTarget.value,
                      })
                    }
                  />
                  <div className={styles.suggestions}>
                    {Object.entries(feedbackLabels).map(([value, label]) => (
                      <GdsButton
                        type="button"
                        key={value}
                        disabled={busy}
                        aria-pressed={r.feedback === value}
                        onClick={() =>
                          void run(async () => {
                            await request("/ai-profile", {
                              kind: "feedback",
                              targetId: r.id,
                              text: feedbackNotes[r.id] ?? "",
                              value,
                              sourceRefs: r.sourceRefs,
                            });
                            await refreshProfile();
                            setNotice("A visszajelzésed elmentve.");
                          })
                        }
                      >
                        {label}
                      </GdsButton>
                    ))}
                  </div>
                  <AiCoachButton
                    context={{
                      kind: "practice",
                      id: r.practiceId,
                      revision: 1,
                    }}
                    label="Kérdezek erről a gyakorlatról"
                  />
                </article>
              ))}
            </>
          )}
          {tab === "reviews" && (
            <>
              <h3>Külön megosztott AI-válaszok ellenőrzése</h3>
              <p>
                Csak az ellenőrzésre megosztott kérdés és válasz látható; a
                privát beszélgetés többi része külön marad.
              </p>
              {reviews.length === 0 && (
                <p>Nincs ellenőrzésre megosztott válasz.</p>
              )}
              {reviews.map(reviewCard)}
            </>
          )}
        </div>
      </dialog>
      <GdsConfirmDialog
        opened={confirmClose}
        onClose={() => setConfirmClose(false)}
        onConfirm={() => {
          setConfirmClose(false);
          onClose();
        }}
        title="Bezárod az AI-edzőt?"
        confirmAction="add"
        cancelAction="cancel"
        confirmLabel="Bezárás"
        cancelLabel="Vissza a beszélgetéshez"
      >
        Van még el nem küldött szöveged. Ha bezárod, ez a szöveg elveszik.
      </GdsConfirmDialog>
    </>
  );
}
