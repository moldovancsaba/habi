"use client";
import { AiCoachButton } from "./ai-coach";
import RecordCorrection from "./record-correction";
import { useCallback, useEffect, useState } from "react";
import { SemanticButton } from "@sovereignsquad/gds/client";
import { productRequest, commandMessage } from "./product-request";
import styles from "./workspace.module.css";
type Record = {
  id: string;
  revision?: number;
  text?: string | null;
  occurredAt?: string;
  kind?: string;
  recordedBy?: { role: string; actorId?: string };
  supersedesId?: string | null;
  supersededByRef?: { id: string; revision: number } | null;
  correctionReason?: string | null;
};
type Publication = {
  id: string;
  revision: number;
  status: string;
  resourceRef: { id: string; revision: number };
};
export default function CoachRecords({
  records,
  playerId,
  csrfToken,
  actorId,
  onSaved,
}: {
  records: Record[];
  playerId: string;
  csrfToken: string;
  actorId: string;
  onSaved: () => void;
}) {
  const [publications, setPublications] = useState<Publication[]>([]),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  const load = useCallback(
    async () =>
      setPublications(
        (
          await productRequest(
            `/api/v1/publications?playerId=${encodeURIComponent(playerId)}`,
            csrfToken,
            undefined,
            "GET",
          )
        ).items,
      ),
    [playerId, csrfToken],
  );
  useEffect(() => {
    void load().catch(() =>
      setNotice("A megosztások állapota most nem tölthető be."),
    );
  }, [load]);
  return (
    <section className={styles.panel}>
      <h2>Belső edzői anyagok és megosztás</h2>
      <p>
        Minden megosztás a kiválasztott rekord pontos változatára vonatkozik.
      </p>
      {notice && <p role="status">{notice}</p>}
      {records
        .filter((r) => r.recordedBy?.role === "coach")
        .map((r) => {
          const publication = publications.find(
            (p) =>
              p.status === "active" &&
              p.resourceRef.id === r.id &&
              p.resourceRef.revision === r.revision,
          );
          return (
            <article className={styles.dataCard} key={r.id}>
              <AiCoachButton
                context={{
                  kind: "record",
                  id: r.id,
                  revision: r.revision ?? 1,
                }}
              />
              <p className={styles.eyebrow}>
                {publication ? "SZÜLŐKKEL MEGOSZTVA" : "BELSŐ EDZŐI ANYAG"}
              </p>
              <p style={{ whiteSpace: "pre-wrap" }}>{r.text}</p>
              {r.recordedBy?.actorId === actorId &&
                ["diary", "observation"].includes(r.kind ?? "") && (
                  <RecordCorrection
                    playerId={playerId}
                    source={{ ...r, revision: r.revision ?? 1 }}
                    csrfToken={csrfToken}
                    onSaved={onSaved}
                  />
                )}
              {r.occurredAt && (
                <time dateTime={r.occurredAt}>
                  {new Date(r.occurredAt).toLocaleString("hu-HU")}
                </time>
              )}
              <SemanticButton
                action={publication ? "delete" : "share"}
                label={
                  publication
                    ? "Megosztás visszavonása"
                    : "Megosztom a szülőkkel"
                }
                loading={busy}
                disabled={busy || !r.revision}
                onClick={() => {
                  setBusy(true);
                  void (
                    publication
                      ? productRequest(
                          `/api/v1/publications/${encodeURIComponent(publication.id)}/withdraw`,
                          csrfToken,
                          { expectedRevision: publication.revision },
                        )
                      : productRequest("/api/v1/publications", csrfToken, {
                          resourceRef: { id: r.id, revision: r.revision },
                        })
                  )
                    .then(load)
                    .catch((e) => setNotice(commandMessage(e)))
                    .finally(() => setBusy(false));
                }}
              />
            </article>
          );
        })}
    </section>
  );
}
