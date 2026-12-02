"use client";
import { AiCoachButton } from "./ai-coach";
import { useCallback, useEffect, useState } from "react";
import {
  Select as GdsSelect,
  SemanticButton,
  Textarea as GdsTextarea,
} from "@sovereignsquad/gds/client";
import { commandMessage, productRequest } from "./product-request";
import styles from "./workspace.module.css";
type Thread = {
  id: string;
  revision: number;
  status: string;
  latestActivityAt: string;
};
type Message = {
  revision?: number;
  id: string;
  text: string;
  replyTo: string | null;
  recordedBy: { role: string };
  submittedAt: string;
};
export default function SharedConversations({
  playerId,
  csrfToken,
  role,
}: {
  playerId: string;
  csrfToken: string;
  role: string;
}) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [threadCursor, setThreadCursor] = useState<string | null>(null);
  const [selected, setSelected] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [opening, setOpening] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    const body = await productRequest(
      `/api/v1/players/${encodeURIComponent(playerId)}/threads?limit=100`,
      csrfToken,
      undefined,
      "GET",
    );
    setThreads(body.items);
    setThreadCursor(body.nextCursor);
    setSelected((id) =>
      body.items.some((t: Thread) => t.id === id)
        ? id
        : (body.items[0]?.id ?? ""),
    );
  }, [playerId, csrfToken]);
  useEffect(() => {
    let current = true;
    setSelected("");
    setMessages([]);
    setDraft("");
    setOpening("");
    void load().catch(() => {
      if (current) setNotice("A beszélgetések most nem tölthetők be.");
    });
    return () => {
      current = false;
    };
  }, [load]);
  useEffect(() => {
    let current = true;
    setMessages([]);
    setReplyTo(null);
    setCursor(null);
    if (selected)
      void productRequest(
        `/api/v1/threads/${encodeURIComponent(selected)}/messages?limit=50`,
        csrfToken,
        undefined,
        "GET",
      )
        .then((body) => {
          if (current) {
            setMessages(body.items.reverse());
            setCursor(body.nextCursor);
          }
        })
        .catch(() => {
          if (current) setNotice("Az üzenetek most nem tölthetők be.");
        });
    return () => {
      current = false;
    };
  }, [selected, csrfToken]);
  const thread = threads.find((t) => t.id === selected);
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      await action();
    } catch (error) {
      setNotice(commandMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={styles.panel}>
      <p className={styles.eyebrow}>KÖZÖS BESZÉLGETÉSEK</p>
      <h2>Kérdések és válaszok az edzővel</h2>
      <p>
        A helyzetet közösen beszélitek meg. Minden hozzászólás a saját
        beszélgetésében marad.
      </p>
      {notice && <p role="status">{notice}</p>}
      <details>
        <summary>Új beszélgetés indítása</summary>
        <GdsTextarea
          label="Milyen helyzetet szeretnél megbeszélni?"
          id="new-conversation"
          value={opening}
          maxLength={4000}
          onChange={(e) => setOpening(e.currentTarget.value)}
        />
        <SemanticButton
          action="add"
          label="Beszélgetés indítása"
          loading={busy}
          disabled={busy || !opening.trim()}
          onClick={() =>
            void run(async () => {
              const created = await productRequest(
                `/api/v1/players/${encodeURIComponent(playerId)}/threads`,
                csrfToken,
                { text: opening.trim(), replyTo: null },
              );
              await load();
              setSelected(created.id);
              setOpening("");
              setNotice("A beszélgetés elindult.");
            })
          }
        />
      </details>
      {threadCursor && (
        <SemanticButton
          action="back"
          label="Korábbi beszélgetések betöltése"
          loading={busy}
          disabled={busy}
          onClick={() =>
            void run(async () => {
              const body = await productRequest(
                `/api/v1/players/${encodeURIComponent(playerId)}/threads?limit=100&cursor=${encodeURIComponent(threadCursor)}`,
                csrfToken,
                undefined,
                "GET",
              );
              setThreads((items) => [...items, ...body.items]);
              setThreadCursor(body.nextCursor);
            })
          }
        />
      )}
      {threads.length ? (
        <>
          <GdsSelect
            label="Beszélgetés kiválasztása"
            value={selected}
            onChange={(value) => setSelected(value ?? "")}
            data={threads.map((t) => ({
              value: t.id,
              label: `${new Date(t.latestActivityAt).toLocaleString("hu-HU")} · ${t.status === "open" ? "Nyitott" : "Lezárt"}`,
            }))}
          />
          {cursor && (
            <SemanticButton
              action="back"
              label="Korábbi üzenetek betöltése"
              loading={busy}
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const body = await productRequest(
                    `/api/v1/threads/${encodeURIComponent(selected)}/messages?cursor=${encodeURIComponent(cursor)}&limit=50`,
                    csrfToken,
                    undefined,
                    "GET",
                  );
                  setMessages((current) => [
                    ...body.items.reverse(),
                    ...current,
                  ]);
                  setCursor(body.nextCursor);
                })
              }
            />
          )}
          <ol className={styles.messageList}>
            {messages.map((m) => (
              <li key={m.id}>
                <AiCoachButton
                  context={{
                    kind: "message",
                    id: m.id,
                    revision: m.revision ?? 1,
                  }}
                />
                <span className={`role-badge actor-${m.recordedBy.role}`}>
                  {m.recordedBy.role === "coach"
                    ? "Edző"
                    : m.recordedBy.role === "parent"
                      ? "Szülő"
                      : "Játékos"}
                </span>
                <p>{m.text}</p>
                <time dateTime={m.submittedAt}>
                  {new Date(m.submittedAt).toLocaleString("hu-HU")}
                </time>
                {thread?.status === "open" && (
                  <SemanticButton
                    action="send"
                    label="Erre válaszolok"
                    type="button"
                    onClick={() => setReplyTo(m.id)}
                  />
                )}
              </li>
            ))}
          </ol>
          {thread?.status === "open" && (
            <>
              {replyTo && (
                <p>
                  Válasz erre: {messages.find((m) => m.id === replyTo)?.text}
                  <SemanticButton
                    action="cancel"
                    type="button"
                    onClick={() => setReplyTo(null)}
                  />
                </p>
              )}
              <GdsTextarea
                label="Hozzászólás"
                value={draft}
                maxLength={4000}
                onChange={(e) => setDraft(e.currentTarget.value)}
              />
              <SemanticButton
                action="save"
                label="Hozzászólás mentése"
                loading={busy}
                disabled={busy || !draft.trim()}
                onClick={() =>
                  void run(async () => {
                    const saved = await productRequest(
                      `/api/v1/threads/${encodeURIComponent(selected)}/messages`,
                      csrfToken,
                      { text: draft.trim(), replyTo },
                    );
                    setMessages((items) => [...items, saved]);
                    setDraft("");
                    setReplyTo(null);
                    await load();
                  })
                }
              />
            </>
          )}
          {role === "coach" && thread && (
            <SemanticButton
              action={thread.status === "open" ? "complete" : "refresh"}
              label={
                thread.status === "open"
                  ? "Beszélgetés lezárása"
                  : "Beszélgetés újranyitása"
              }
              loading={busy}
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const current = await productRequest(
                    `/api/v1/threads/${encodeURIComponent(selected)}`,
                    csrfToken,
                    undefined,
                    "GET",
                  );
                  await productRequest(
                    `/api/v1/threads/${encodeURIComponent(selected)}/${current.status === "open" ? "close" : "reopen"}`,
                    csrfToken,
                    { expectedRevision: current.revision },
                  );
                  await load();
                })
              }
            />
          )}
        </>
      ) : (
        <p>
          Még nincs közös beszélgetés. Egy konkrét helyzetből indíthatsz újat.
        </p>
      )}
    </section>
  );
}
