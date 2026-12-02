"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AdminDataTable,
  AdminSelect,
  BodyText,
  GdsInline,
  GdsStack,
  SectionPanel,
  SemanticButton,
  StateBlock,
} from "@sovereignsquad/gds/client";

type Grant = {
  identityHash: string;
  displayName: string | null;
  lastSeenAt: string | null;
  status: "active" | "revoked" | "ungranted";
  revision: number;
  updatedAt: string | null;
  isCurrentAccount: boolean;
};

async function responseJson<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.code ?? "REQUEST_FAILED");
  return body as T;
}

function safeFailureMessage(reason: unknown) {
  const code = reason instanceof Error ? reason.message : "";
  if (code === "AUTHENTICATION_REQUIRED")
    return "A munkamenet lejárt; jelentkezz be újra.";
  if (code === "ACCESS_DENIED")
    return "Ehhez a művelethez superadmin jogosultság szükséges.";
  if (code === "NOT_FOUND") return "A fiók vagy jogosultság már nem érhető el.";
  if (code === "REVISION_CONFLICT")
    return "A jogosultság közben megváltozott; frissítsd az állapotot.";
  if (code === "DEPENDENCY_UNAVAILABLE")
    return "Az adatbázis-frissítés vagy a kapcsolat most nem érhető el.";
  return "A kérés nem sikerült. Ellenőrizd az állapotot, majd próbáld újra.";
}

export function KidexConductorAccess() {
  const [items, setItems] = useState<Grant[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<Grant[] | null> => {
    setState("loading");
    setError(null);
    setActionError(null);
    try {
      const body = await responseJson<{ items: Grant[] }>(
        await fetch("/api/admin/kidex-conductors", {
          cache: "no-store",
          credentials: "same-origin",
          signal: AbortSignal.timeout(10_000),
        }),
      );
      setItems(body.items);
      setSelected((current) =>
        current &&
        body.items.some(
          (item) => item.identityHash === current && item.status !== "active",
        )
          ? current
          : (body.items.find((item) => item.status !== "active")
              ?.identityHash ?? null),
      );
      setState("ready");
      return body.items;
    } catch (reason) {
      setError(safeFailureMessage(reason));
      setState("error");
      return null;
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const available = useMemo(
    () => items.filter((item) => item.status !== "active"),
    [items],
  );
  const rows = items.filter((item) => item.status !== "ungranted");
  const currentAccount = items.find((item) => item.isCurrentAccount) ?? null;

  async function grant() {
    if (!selected) return;
    setActionError(null);
    try {
      await responseJson(
        await fetch("/api/admin/kidex-conductors", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identityHash: selected }),
          signal: AbortSignal.timeout(10_000),
        }),
      );
      await load();
    } catch (reason) {
      const currentItems = await load();
      if (
        currentItems?.some(
          (item) => item.identityHash === selected && item.status === "active",
        )
      )
        return;
      setActionError(safeFailureMessage(reason));
      throw reason;
    }
  }

  async function revoke(item: Grant) {
    setActionError(null);
    try {
      await responseJson(
        await fetch(
          `/api/admin/kidex-conductors/${encodeURIComponent(item.identityHash)}`,
          {
            method: "DELETE",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ expectedRevision: item.revision }),
            signal: AbortSignal.timeout(10_000),
          },
        ),
      );
      await load();
    } catch (reason) {
      const currentItems = await load();
      if (
        currentItems?.some(
          (current) =>
            current.identityHash === item.identityHash &&
            current.status === "revoked",
        )
      )
        return;
      setActionError(safeFailureMessage(reason));
      throw reason;
    }
  }

  return (
    <SectionPanel title="KIDEX Conductor hozzáférés">
      <GdsStack gap="md">
        <BodyText>
          Rendszerszintű kérdőív- és funkciókezelési jogosultság. Ez önmagában
          nem ad hozzáférést sportolói adatokhoz; minden sportolói felméréshez
          az aktív edző külön, visszavonható hozzárendelése kell.
        </BodyText>
        <SemanticButton
          action="edit"
          label="KIDEX kérdőívtár megnyitása"
          onAction={() => window.location.assign("/kidex")}
        />
        {state === "loading" && (
          <StateBlock variant="loading" title="Conductor fiókok betöltése" />
        )}
        {state === "error" && (
          <StateBlock
            variant="error"
            title="A hozzáférések nem tölthetők be"
            description={error ?? "Próbáld újra később."}
            action={
              <SemanticButton
                action="refresh"
                label="Újratöltés"
                onAction={load}
              />
            }
          />
        )}
        {state === "ready" && (
          <GdsStack gap="md">
            {currentAccount && (
              <StateBlock
                variant={
                  currentAccount.status === "active" ? "success" : "info"
                }
                title={
                  currentAccount.status === "active"
                    ? "Habi Superadmin: aktív · KIDEX Conductor: aktív"
                    : "Habi Superadmin: aktív · KIDEX Conductor: nincs megadva"
                }
                description={
                  currentAccount.status === "active"
                    ? "A Superadmin és a Conductor jogosultság különálló. A Conductor-joggal megnyithatod a kérdőívtárat; sportolói felméréshez továbbra is aktív edzői hozzárendelés kell."
                    : "A Superadmin jogosultság önmagában nem ad hozzáférést a kérdőívtárhoz. Válaszd ki ezt az ellenőrzött SSO-fiókot a listában, majd add meg a külön Conductor-jogot."
                }
              />
            )}
            <GdsInline gap="sm" align="end">
              <AdminSelect
                id="kidex-conductor-account"
                name="kidexConductorAccount"
                label="Ellenőrzött SSO-fiók"
                description="Csak aktív Habi SSO-munkamenettel rendelkező, még nem Conductor fiókok közül választhatsz."
                value={selected}
                onChange={setSelected}
                data={available.map((item) => ({
                  value: item.identityHash,
                  label:
                    item.displayName ??
                    `Azonosított fiók · ${item.identityHash.slice(0, 10)}`,
                }))}
                disabled={available.length === 0}
              />
              <SemanticButton
                action="add"
                label="Conductor jog megadása"
                disabled={!selected}
                onAction={grant}
              />
            </GdsInline>
            {available.length === 0 && (
              <StateBlock
                variant="empty"
                title={
                  items.some((item) => item.lastSeenAt !== null)
                    ? "Nincs új, jogosulatlan aktív SSO-fiók"
                    : "Nincs aktív Habi SSO-munkamenet"
                }
                description={
                  items.some((item) => item.lastSeenAt !== null)
                    ? "Minden jelenleg bejelentkezett fiók már rendelkezik Conductor-joggal. A saját jogosultságod állapotát a fenti jelzés mutatja. Új címzettnek aktív Habi SSO-munkamenettel kell bejelentkeznie."
                    : "A lista csak aktív Habi SSO-munkamenettel rendelkező címzetteket tartalmaz. Jelentkeztesd be a jogosultságot kapó fiókot, majd frissítsd ezt a listát."
                }
              />
            )}
            {actionError && (
              <StateBlock
                variant="error"
                title="A hozzáférés módosítása nem erősíthető meg"
                description={`${actionError}. A rendszer frissített állapotát ellenőrizd a táblázatban.`}
                action={
                  <SemanticButton
                    action="refresh"
                    label="Állapot újratöltése"
                    onAction={load}
                  />
                }
              />
            )}
            <AdminDataTable
              rows={rows}
              getRowKey={(row) => row.identityHash}
              state={rows.length ? "ready" : "empty"}
              caption="KIDEX Conductor rendszerszintű hozzáférései"
              empty="Még nincs megadva KIDEX Conductor jogosultság."
              columns={[
                {
                  key: "account",
                  header: "Fiók",
                  rowHeader: true,
                  accessor: (row) =>
                    row.displayName ?? `SSO · ${row.identityHash.slice(0, 10)}`,
                },
                {
                  key: "status",
                  header: "Állapot",
                  accessor: (row) =>
                    row.status === "active" ? "Aktív" : "Visszavonva",
                },
                {
                  key: "revision",
                  header: "Verzió",
                  numeric: true,
                  accessor: (row) => String(row.revision),
                },
                {
                  key: "actions",
                  header: "Művelet",
                  accessor: (row) =>
                    row.status === "active" ? (
                      row.isCurrentAccount ? (
                        <BodyText>
                          Saját jogosultságodat itt nem vonhatod vissza.
                        </BodyText>
                      ) : (
                        <SemanticButton
                          action="delete"
                          label={`${row.displayName ?? "Conductor"} jogosultságának visszavonása`}
                          onAction={() => revoke(row)}
                        />
                      )
                    ) : (
                      <BodyText>—</BodyText>
                    ),
                },
              ]}
            />
          </GdsStack>
        )}
      </GdsStack>
    </SectionPanel>
  );
}
