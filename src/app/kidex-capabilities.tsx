"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BodyText,
  ConfirmDialog,
  GdsStack,
  SemanticButton,
  StateBlock,
} from "@sovereignsquad/gds/client";

type Role = "player" | "parent" | "coach" | "conductor";
type Capability = {
  role: Role;
  functionId: string;
  enabled: boolean;
  revision: number;
  updatedAt: string;
  updatedBy: string;
};
type Registry = { revision: number; items: Capability[] };

const ROLE_LABEL: Record<Role, string> = {
  player: "Sportolók",
  parent: "Szülők",
  coach: "Edzők",
  conductor: "KIDEX Conductorok",
};
const FUNCTION_LABEL: Record<string, string> = {
  daily_routines: "Napi rutinok",
  check_ins: "Napi visszajelzések",
  ai_coach: "AI Coach",
  observations: "Megfigyelések",
  workspace: "Edzői munkaterület",
  kidex_assignments: "KIDEX felmérések kiosztása sportolóknak",
  kidex_results: "KIDEX eredmények megtekintése",
  kidex_surveys: "KIDEX kérdőívek kezelése",
  kidex_assessments: "Kiosztott KIDEX felmérések kitöltése",
  kidex_review_publish:
    "KIDEX felmérések és eredmények jóváhagyása és közzététele",
  culture_pulse: "Névtelen KIDEX kultúrafelmérés",
};

async function responseJson<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.code ?? "REQUEST_FAILED");
  return body as T;
}

function displayTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Ismeretlen időpont"
    : new Intl.DateTimeFormat("hu-HU", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

export default function KidexCapabilities() {
  const [registry, setRegistry] = useState<Registry | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState<Capability | null>(null);

  const load = useCallback(async (options?: { preserveError?: boolean }) => {
    setLoading(true);
    if (!options?.preserveError) setError("");
    try {
      const current = await responseJson<Registry>(
        await fetch("/api/v1/conductor/capabilities", {
          credentials: "same-origin",
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        }),
      );
      setRegistry(current);
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message === "ACCESS_DENIED"
          ? "Ehhez aktív KIDEX Conductor-jogosultság szükséges."
          : "A funkciók állapota most nem érhető el. Frissítsd az állapotot.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const groups = useMemo(
    () =>
      (["player", "parent", "coach", "conductor"] as const).map((role) => ({
        role,
        items: registry?.items.filter((item) => item.role === role) ?? [],
      })),
    [registry],
  );

  async function save() {
    if (!pending) return;
    setBusy(true);
    setError("");
    setNotice("");
    const targetEnabled = !pending.enabled;
    const url =
      "/api/v1/conductor/capabilities/" +
      encodeURIComponent(pending.role) +
      "/" +
      encodeURIComponent(pending.functionId);
    try {
      await responseJson<Capability>(
        await fetch(url, {
          method: "PATCH",
          credentials: "same-origin",
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
          body: JSON.stringify({
            enabled: targetEnabled,
            expectedRevision: pending.revision,
          }),
        }),
      );
      setNotice("A globális funkcióbeállítás frissült.");
      setPending(null);
      await load();
    } catch (cause) {
      const code = cause instanceof Error ? cause.message : "";
      setError(
        code === "REVISION_CONFLICT"
          ? "Egy másik Conductor közben módosította a beállítást. Frissítjük a szerver állapotát."
          : "A módosítás eredménye nem biztos. Frissítsd az állapotot az újrapróbálkozás előtt.",
      );
      setPending(null);
      // Reconcile the displayed value with the server, but keep the mutation
      // failure visible after the refresh finishes.
      await load({ preserveError: true });
    } finally {
      setBusy(false);
    }
  }

  if (loading && !registry)
    return (
      <StateBlock
        variant="loading"
        title="Funkcióbeállítások betöltése"
        description="A szerver globális beállításait kérjük le."
      />
    );

  if (!registry && error)
    return (
      <StateBlock
        variant="error"
        title="A funkcióbeállítások nem érhetők el"
        description={error}
        action={
          <SemanticButton
            action="refresh"
            label="Állapot frissítése"
            onClick={() => void load()}
          />
        }
      />
    );

  return (
    <GdsStack>
      <header>
        <h1>KIDEX funkciók kezelése</h1>
        <BodyText>
          A beállítások szerepkörönként az egész rendszerre érvényesek.
          Csoportonkénti vagy sportolónkénti kapcsoló nincs. A kikapcsolás a
          felületet és a közvetlen API-műveleteket is letiltja; az előzményeket
          nem törli.
        </BodyText>
      </header>
      {error && (
        <StateBlock
          variant="error"
          title="A módosítás állapota frissítésre vár"
          description={error}
        />
      )}
      {notice && <StateBlock variant="success" title={notice} />}
      {registry &&
        groups.map(({ role, items }) => (
          <section key={role} aria-labelledby={`capabilities-${role}`}>
            <h2 id={`capabilities-${role}`}>{ROLE_LABEL[role]}</h2>
            {items.length ? (
              <GdsStack>
                {items.map((item) => (
                  <article key={`${item.role}.${item.functionId}`}>
                    <h3>
                      {FUNCTION_LABEL[item.functionId] ?? item.functionId}
                    </h3>
                    <BodyText>
                      Állapot: {item.enabled ? "Bekapcsolva" : "Kikapcsolva"}.{" "}
                      Utoljára módosította: {item.updatedBy} ·{" "}
                      {displayTime(item.updatedAt)}.
                    </BodyText>
                    <SemanticButton
                      action="settings"
                      label={
                        item.enabled
                          ? "Funkció kikapcsolása"
                          : "Funkció bekapcsolása"
                      }
                      disabled={busy}
                      onClick={() => setPending(item)}
                    />
                  </article>
                ))}
              </GdsStack>
            ) : (
              <StateBlock
                variant="empty"
                title="Ehhez a szerepkörhöz nincs beállított funkció"
              />
            )}
          </section>
        ))}
      <ConfirmDialog
        opened={Boolean(pending)}
        onClose={() => setPending(null)}
        onConfirm={() => void save()}
        title={
          pending?.enabled
            ? "Globális funkció kikapcsolása"
            : "Globális funkció bekapcsolása"
        }
        isDanger={Boolean(pending?.enabled)}
        loading={busy}
        confirmLabel={pending?.enabled ? "Kikapcsolás" : "Bekapcsolás"}
        cancelLabel="Mégse"
      >
        <BodyText>
          {pending
            ? ROLE_LABEL[pending.role] +
              " számára " +
              (FUNCTION_LABEL[pending.functionId] ?? pending.functionId) +
              " lesz " +
              (pending.enabled ? "kikapcsolva" : "bekapcsolva") +
              " minden csoportban. A módosítás nem ad vagy von vissza szerepkört, és nem töröl korábbi adatot."
            : "A kiválasztott globális beállítás módosítása."}
        </BodyText>
      </ConfirmDialog>
    </GdsStack>
  );
}
