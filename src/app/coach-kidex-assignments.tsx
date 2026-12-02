"use client";
import { useCallback, useEffect, useState } from "react";
import {
  BodyText,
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
  assignments: Array<{
    id: string;
    templateId: string;
    templateVersion: number;
    conductorIdentityHash: string;
    status: "active" | "expired" | "revoked";
    revision: number;
    expiresAt: string | null;
  }>;
};
async function parse<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.code ?? "REQUEST_FAILED");
  return body as T;
}
export function CoachKidexAssignments({
  playerId,
  csrfToken,
}: {
  playerId: string;
  csrfToken: string;
}) {
  const [data, setData] = useState<Options | null>(null);
  const [template, setTemplate] = useState("");
  const [conductor, setConductor] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
  async function assign() {
    if (!data || !template || !conductor) return;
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
        },
        "POST",
      );
      await load();
    } catch (e) {
      setError(commandMessage(e));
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
      await load();
    } catch (e) {
      setError(commandMessage(e));
      setBusy(false);
    }
  }
  return (
    <SectionPanel title="KIDEX felmérés-hozzárendelések">
      <GdsStack gap="md">
        <BodyText>
          Csak aktív Conductor-jogosultságú fiók és közzétett kérdőívverzió
          rendelhető ehhez a sportolóhoz. A hozzárendelés alapértelmezés szerint
          90 nap múlva lejár, és bármely aktív edző visszavonhatja.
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
              disabled={busy || !data.conductors.length}
              value={conductor || null}
              onChange={(value) => setConductor(value ?? "")}
              data={data.conductors.map((item) => ({
                value: item.identityHash,
                label: item.label,
              }))}
            />
            <SemanticButton
              action="add"
              label="Hozzárendelés a sportolóhoz"
              disabled={busy || !template || !conductor}
              onClick={() => void assign()}
            />
            {!data.templates.length && (
              <StateBlock
                variant="empty"
                title="Nincs közzétett kérdőívverzió"
                description="A KIDEX Conductor előbb hozzon létre és tegyen közzé egy kérdőívet."
              />
            )}
            {!data.conductors.length && (
              <StateBlock
                variant="empty"
                title="Nincs aktív KIDEX Conductor"
                description="A Habi superadmin adhat KIDEX Conductor rendszerjogosultságot."
              />
            )}
            <GdsStack gap="sm">
              {data.assignments.map((item) => (
                <GdsInline key={item.id} gap="sm">
                  <BodyText>
                    {data.templates.find(
                      (entry) =>
                        entry.templateId === item.templateId &&
                        entry.version === item.templateVersion,
                    )?.title ?? "KIDEX kérdőív"}{" "}
                    ·{" "}
                    {item.status === "active"
                      ? "Aktív"
                      : item.status === "expired"
                        ? "Lejárt"
                        : "Visszavonva"}{" "}
                    · {item.conductorIdentityHash.slice(0, 10)}
                    {item.expiresAt
                      ? ` · lejár ${new Date(item.expiresAt).toLocaleDateString("hu-HU")}`
                      : ""}
                  </BodyText>
                  {item.status === "active" && (
                    <SemanticButton
                      action="delete"
                      label="Hozzárendelés visszavonása"
                      disabled={busy}
                      onClick={() => void revoke(item)}
                    />
                  )}
                </GdsInline>
              ))}
            </GdsStack>
          </>
        )}
      </GdsStack>
    </SectionPanel>
  );
}
