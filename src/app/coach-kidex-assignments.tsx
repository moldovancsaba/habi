"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BodyText,
  ConfirmDialog,
  GdsDateInput,
  GdsInline,
  GdsStack,
  SectionPanel,
  SemanticButton,
  Select as GdsSelect,
  StateBlock,
} from "@sovereignsquad/gds/client";
import { commandMessage, productRequest } from "./product-request";

type Options = {
  templates: Array<{
    templateId: string;
    version: number;
    title: string;
    itemCount: number;
  }>;
  conductors: Array<{ identityHash: string; label: string }>;
  conductorLabelsRequired: number;
  assignments: Array<{
    id: string;
    templateId: string;
    templateVersion: number;
    conductorIdentityHash: string;
    conductorLabel: string | null;
    status: "active" | "expired" | "revoked";
    revision: number;
    expiresAt: string | null;
    revokedAt: string | null;
  }>;
};

async function parse<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.code ?? "REQUEST_FAILED");
  return body as T;
}

function localDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function defaultExpiryDate(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localDateValue(date);
}

function expiryTimestamp(dateValue: string) {
  const [year, month, day] = dateValue.split("-").map(Number);
  return new Date(year, month - 1, day, 23, 59, 59, 999).toISOString();
}

function formatLocalDate(value: string | null) {
  if (!value) return "nincs lejárati dátum";
  return new Intl.DateTimeFormat("hu-HU", { dateStyle: "long" }).format(
    new Date(value),
  );
}

export function CoachKidexAssignments({
  playerId,
  playerLabel,
  csrfToken,
}: {
  playerId: string;
  playerLabel: string;
  csrfToken: string;
}) {
  const [data, setData] = useState<Options | null>(null);
  const [template, setTemplate] = useState("");
  const [conductor, setConductor] = useState("");
  const [expiresOn, setExpiresOn] = useState(() => defaultExpiryDate(90));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmCreate, setConfirmCreate] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState<
    Options["assignments"][number] | null
  >(null);
  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const result = await parse<Options>(
        await fetch(
          `/api/v1/players/${encodeURIComponent(playerId)}/kidex-assignments`,
          {
            credentials: "same-origin",
            cache: "no-store",
            signal: AbortSignal.timeout(10000),
          },
        ),
      );
      setData(result);
      setTemplate((current) =>
        result.templates.some(
          (item) => `${item.templateId}:${item.version}` === current,
        )
          ? current
          : result.templates[0]
            ? `${result.templates[0].templateId}:${result.templates[0].version}`
            : "",
      );
      setConductor((current) =>
        result.conductors.some((item) => item.identityHash === current)
          ? current
          : (result.conductors[0]?.identityHash ?? ""),
      );
    } catch (e) {
      setError(commandMessage(e));
    } finally {
      setBusy(false);
    }
  }, [playerId]);
  useEffect(() => {
    void load();
  }, [load]);

  const selectedTemplate = useMemo(() => {
    const [templateId, version] = template.split(":");
    return data?.templates.find(
      (item) =>
        item.templateId === templateId && item.version === Number(version),
    );
  }, [data, template]);
  const selectedConductor = data?.conductors.find(
    (item) => item.identityHash === conductor,
  );
  const minDate = useMemo(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  }, []);
  const maxDate = useMemo(() => {
    const date = new Date(Date.now() + 180 * 86400000);
    date.setDate(date.getDate() - 1);
    date.setHours(0, 0, 0, 0);
    return date;
  }, []);

  async function assign() {
    if (!data || !template || !conductor || !expiresOn) return;
    const [templateId, version] = template.split(":");
    setBusy(true);
    setError("");
    try {
      await productRequest(
        `/api/v1/players/${encodeURIComponent(playerId)}/kidex-assignments`,
        csrfToken,
        {
          conductorIdentityHash: conductor,
          templateId,
          templateVersion: Number(version),
          expiresAt: expiryTimestamp(expiresOn),
        },
        "POST",
      );
      setConfirmCreate(false);
      await load();
    } catch (e) {
      const message = commandMessage(e);
      await load();
      setError(
        `${message} Az aktuális hozzárendelések frissültek; bizonytalan hálózati válasznál ugyanaz a művelet biztonságosan újrapróbálható.`,
      );
    } finally {
      setBusy(false);
    }
  }

  async function revoke(item: Options["assignments"][number]) {
    setBusy(true);
    setError("");
    try {
      await productRequest(
        `/api/v1/players/${encodeURIComponent(playerId)}/kidex-assignments/${encodeURIComponent(item.id)}`,
        csrfToken,
        { expectedRevision: item.revision },
        "DELETE",
      );
      setConfirmRevoke(null);
      await load();
    } catch (e) {
      const message = commandMessage(e);
      await load();
      setError(
        `${message} Az aktuális hozzárendelések frissültek; bizonytalan hálózati válasznál ugyanaz a művelet biztonságosan újrapróbálható.`,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <SectionPanel title="KIDEX felmérés-hozzárendelések">
      <GdsStack gap="md">
        <BodyText>
          Csak aktív Conductor-jogosultságú fiók és közzétett kérdőívverzió
          rendelhető ehhez a sportolóhoz. A lejárat legfeljebb 180 napra
          állítható; lejárat vagy visszavonás után az előzmény megmarad.
        </BodyText>
        {error && (
          <StateBlock
            variant="error"
            title="A hozzárendelés nem módosítható"
            description={error}
            action={
              <SemanticButton
                action="refresh"
                label="Állapot újratöltése"
                disabled={busy}
                onClick={() => void load()}
              />
            }
          />
        )}
        {!data && busy && (
          <StateBlock variant="loading" title="Hozzárendelések betöltése" />
        )}
        {data && (
          <>
            <GdsSelect
              label="Közzétett kérdőívverzió"
              disabled={busy || !data.templates.length}
              value={template || null}
              onChange={(value) => setTemplate(value ?? "")}
              data={data.templates.map((item) => ({
                value: `${item.templateId}:${item.version}`,
                label: `${item.title} · v${item.version} · ${item.itemCount} kérdés`,
              }))}
            />
            <GdsSelect
              label="KIDEX Conductor"
              description="Csak aktív, ellenőrzött SSO-fiók egyedi, látható neve választható ki."
              disabled={busy || !data.conductors.length}
              value={conductor || null}
              onChange={(value) => setConductor(value ?? "")}
              data={data.conductors.map((item) => ({
                value: item.identityHash,
                label: item.label,
              }))}
            />
            <GdsDateInput
              label="Hozzáférés lejárata"
              description="Alapértelmezés: 90 nap. A coach legfeljebb 180 napot választhat; a hozzáférés a megadott nap végéig él."
              value={expiresOn}
              onChange={(value) =>
                setExpiresOn(value ? localDateValue(value) : "")
              }
              minDate={minDate}
              maxDate={maxDate}
              disabled={busy}
            />
            <SemanticButton
              action="add"
              label="Hozzárendelés áttekintése"
              disabled={
                busy ||
                !template ||
                !conductor ||
                !expiresOn ||
                !data.conductors.some((item) => item.identityHash === conductor)
              }
              onClick={() => setConfirmCreate(true)}
            />
            {data.conductorLabelsRequired > 0 && (
              <StateBlock
                variant="info"
                title="Vezetői név egyeztetése szükséges"
                description={`A jogosult Conductor-fiókok közül ${data.conductorLabelsRequired} nem rendelkezik egyértelmű, ellenőrzött megjelenített névvel. Ezekhez nem adható sportolói hozzáférés. A rendszergazda végezze el a KIDEX identitás-egyeztetést (#639).`}
              />
            )}
            {!data.templates.length && (
              <StateBlock
                variant="empty"
                title="Nincs közzétett kérdőívverzió"
                description="A KIDEX Conductor előbb hozzon létre és tegyen közzé egy kérdőívet."
              />
            )}
            {!data.conductors.length && data.conductorLabelsRequired === 0 && (
              <StateBlock
                variant="empty"
                title="Nincs aktív KIDEX Conductor"
                description="A Habi Superadmin adhat KIDEX Conductor rendszerjogosultságot."
              />
            )}
            {!data.conductors.length && data.conductorLabelsRequired > 0 && (
              <StateBlock
                variant="empty"
                title="Nincs biztonságosan kiválasztható Conductor"
                description="A név nélküli vagy azonos nevű fiókok az identitás-egyeztetésig nem rendelhetők sportolóhoz."
              />
            )}
            <GdsStack gap="sm">
              {data.assignments.length === 0 ? (
                <StateBlock
                  variant="empty"
                  title="Még nincs hozzárendelés"
                  description="A sportolóhoz rendelt KIDEX-felmérések és a későbbi lejárt vagy visszavont előzmények itt jelennek meg."
                />
              ) : (
                data.assignments.map((item) => (
                  <GdsInline key={item.id} gap="sm">
                    <BodyText>
                      {data.templates.find(
                        (entry) =>
                          entry.templateId === item.templateId &&
                          entry.version === item.templateVersion,
                      )?.title ?? "Korábbi KIDEX kérdőív"}{" "}
                      · v{item.templateVersion} ·{" "}
                      {item.status === "active"
                        ? "Aktív"
                        : item.status === "expired"
                          ? "Lejárt"
                          : "Visszavonva egy aktív edző által"}{" "}
                      ·{" "}
                      {item.conductorLabel ??
                        "Conductor neve nincs ellenőrizve"}
                      {item.expiresAt
                        ? ` · lejár ${formatLocalDate(item.expiresAt)}`
                        : ""}
                      {item.revokedAt
                        ? ` · visszavonva ${formatLocalDate(item.revokedAt)}`
                        : ""}
                    </BodyText>
                    {item.status === "active" && (
                      <SemanticButton
                        action="delete"
                        label="Hozzárendelés visszavonása"
                        disabled={busy}
                        onClick={() => setConfirmRevoke(item)}
                      />
                    )}
                  </GdsInline>
                ))
              )}
            </GdsStack>
          </>
        )}
        <ConfirmDialog
          opened={confirmCreate}
          onClose={() => setConfirmCreate(false)}
          onConfirm={() => void assign()}
          title="Sportolói hozzáférés megerősítése"
          isDanger={false}
          loading={busy}
          confirmAction="add"
          confirmLabel="Hozzárendelés létrehozása"
          cancelLabel="Mégse"
        >
          <GdsStack gap="xs">
            <BodyText>Sportoló: {playerLabel}</BodyText>
            <BodyText>
              Conductor: {selectedConductor?.label ?? "nincs kiválasztva"}
            </BodyText>
            <BodyText>
              Kérdőív: {selectedTemplate?.title ?? "nincs kiválasztva"} · v
              {selectedTemplate?.version ?? "—"}
            </BodyText>
            <BodyText>
              Lejárat:{" "}
              {formatLocalDate(expiresOn ? expiryTimestamp(expiresOn) : null)}
            </BodyText>
            <BodyText>
              Ez a hozzáférés kizárólag ehhez a sportolóhoz és ehhez a
              kérdőívverzióhoz szól. A hozzá tartozó felmérést az aktív coach
              visszavonhatja; az előzmény megmarad.
            </BodyText>
          </GdsStack>
        </ConfirmDialog>
        <ConfirmDialog
          opened={confirmRevoke !== null}
          onClose={() => setConfirmRevoke(null)}
          onConfirm={() =>
            confirmRevoke ? void revoke(confirmRevoke) : undefined
          }
          title="Hozzárendelés visszavonása"
          isDanger
          loading={busy}
          confirmAction="delete"
          confirmLabel="Hozzáférés visszavonása"
          cancelLabel="Mégse"
        >
          <GdsStack gap="xs">
            <BodyText>Sportoló: {playerLabel}</BodyText>
            <BodyText>
              Conductor:{" "}
              {confirmRevoke?.conductorLabel ??
                "Conductor neve nincs ellenőrizve"}
            </BodyText>
            <BodyText>
              Kérdőívverzió:{" "}
              {data?.templates.find(
                (item) =>
                  item.templateId === confirmRevoke?.templateId &&
                  item.version === confirmRevoke?.templateVersion,
              )?.title ?? "Korábbi KIDEX kérdőív"}{" "}
              · v{confirmRevoke?.templateVersion ?? "—"}
            </BodyText>
            <BodyText>
              Lejárat: {formatLocalDate(confirmRevoke?.expiresAt ?? null)}
            </BodyText>
            <BodyText>
              Az új kitöltéshez való hozzáférés megszűnik, a korábbi felmérési
              előzmény megmarad.
            </BodyText>
          </GdsStack>
        </ConfirmDialog>
      </GdsStack>
    </SectionPanel>
  );
}
