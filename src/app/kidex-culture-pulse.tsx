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
  TextInput as GdsTextInput,
} from "@sovereignsquad/gds/client";

type Item = {
  id: string;
  title: string;
  status: string;
  targetRole: string;
  minResponses: number;
  responseCount: number | null;
  suppressed: boolean;
  cultureIndex: number | null;
  revision: number;
  dimensions: Array<{ key: string; label: string; average: number | null }>;
};
type Link = { id: string; token: string };
const roleLabels: Record<string, string> = {
  athlete: "Sportolók",
  caregiver: "Szülők",
  staff: "Szakmai stáb",
};

async function request<T>(body?: unknown): Promise<T> {
  const response = await fetch("/api/culture-surveys", {
    method: body ? "POST" : "GET",
    credentials: "same-origin",
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.code ?? "REQUEST_FAILED");
  return payload as T;
}
function readableError(code: string) {
  if (code === "CAPABILITY_DISABLED")
    return "A névtelen kultúrafelmérés globálisan ki van kapcsolva.";
  if (code === "POLICY_CONFIGURATION_REQUIRED")
    return "A felmérést még nem lehet elindítani: az adatkezelési és megőrzési szabályok jóváhagyása szükséges.";
  if (code === "INSTRUMENT_APPROVAL_REQUIRED")
    return "A kérdéssor szakmai és felhasználási jóváhagyása még hiányzik.";
  if (code === "AUTHENTICATION_REQUIRED" || code === "ACCESS_DENIED")
    return "Ehhez aktív KIDEX Conductor hozzáférés szükséges.";
  return "Az állapot most nem érhető el. Frissítsd az oldalt.";
}

export default function KidexCulturePulse() {
  const [items, setItems] = useState<Item[]>([]);
  const [title, setTitle] = useState("");
  const [role, setRole] = useState("athlete");
  const [threshold, setThreshold] = useState("5");
  const [tokenCount, setTokenCount] = useState("20");
  const [links, setLinks] = useState<Link[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await request<{ items: Item[] }>();
      setItems(result.items);
    } catch (cause) {
      setError(readableError(cause instanceof Error ? cause.message : ""));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function create() {
    setBusy(true);
    setError("");
    setNotice("");
    setLinks([]);
    try {
      const result = await request<{ item: Item; links: Link[] }>({
        action: "create",
        input: {
          title,
          targetRole: role,
          minResponses: Number(threshold),
          tokenCount: Number(tokenCount),
        },
      });
      setLinks(result.links);
      setNotice(
        "A felmérés létrejött. A megosztási linkeket kezeld bizalmasan.",
      );
      setTitle("");
      await load();
    } catch (cause) {
      setError(readableError(cause instanceof Error ? cause.message : ""));
    } finally {
      setBusy(false);
    }
  }
  async function close(item: Item) {
    setBusy(true);
    setError("");
    try {
      await request({
        action: "close",
        launchId: item.id,
        expectedRevision: item.revision,
      });
      await load();
    } catch (cause) {
      setError(readableError(cause instanceof Error ? cause.message : ""));
    } finally {
      setBusy(false);
    }
  }
  async function reissue(item: Item) {
    setBusy(true);
    setError("");
    setNotice("");
    setLinks([]);
    try {
      const result = await request<{ links: Link[] }>({
        action: "issue-links",
        launchId: item.id,
        tokenCount: 20,
      });
      setLinks(result.links);
      setNotice(
        "Új válaszlinkeket készítettünk. A korábbi, fel nem használt linkek 21 nap múlva lejárnak.",
      );
    } catch (cause) {
      setError(readableError(cause instanceof Error ? cause.message : ""));
    } finally {
      setBusy(false);
    }
  }

  return (
    <GdsStack>
      <SectionPanel
        eyebrow="KIDEX · NÉVTELEN ÖSSZESÍTÉS"
        title="Kultúrafelmérés"
        titleOrder={1}
      >
        <BodyText>
          A kérdőív válaszadóihoz nem rögzítünk nevet, sportolói fiókot vagy
          IP-címet. Egyéni válasz nem kérhető le. Az eredmény csak a minimális
          válaszszám elérése után látható.
        </BodyText>
        {error && <BodyText role="alert">{error}</BodyText>}
        {notice && <BodyText role="status">{notice}</BodyText>}
        <GdsTextInput
          label="Felmérés neve"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
        />
        <GdsSelect
          label="Célcsoport"
          value={role}
          onChange={(value) => setRole(value ?? "athlete")}
          data={[
            { value: "athlete", label: roleLabels.athlete },
            { value: "caregiver", label: roleLabels.caregiver },
            { value: "staff", label: roleLabels.staff },
          ]}
        />
        <GdsTextInput
          label="Minimális válaszszám (3–30)"
          type="number"
          min={3}
          max={30}
          value={threshold}
          onChange={(event) => setThreshold(event.target.value)}
        />
        <GdsTextInput
          label="Egyszer használható linkek száma (1–100)"
          type="number"
          min={1}
          max={100}
          value={tokenCount}
          onChange={(event) => setTokenCount(event.target.value)}
        />
        <SemanticButton
          action="add"
          label="Felmérés létrehozása és linkek készítése"
          loading={busy}
          disabled={
            busy ||
            !title.trim() ||
            !Number.isInteger(Number(threshold)) ||
            !Number.isInteger(Number(tokenCount))
          }
          onClick={() => void create()}
        />
      </SectionPanel>
      {links.length > 0 && (
        <SectionPanel
          eyebrow="BIZALMAS MEGOSZTÁS"
          title="Egyszer használható válaszlinkek"
          titleOrder={2}
        >
          <BodyText>
            A linket juttasd el közvetlenül egy válaszadónak. A hash-rész az
            alkalmazáskiszolgáló naplóiba nem kerül.
          </BodyText>
          {links.map((link, index) => (
            <p key={link.id}>
              <a
                href={`/voice#${encodeURIComponent(link.token)}`}
                target="_blank"
                rel="noreferrer"
              >
                Válaszlink {index + 1}
              </a>
            </p>
          ))}
        </SectionPanel>
      )}
      <SectionPanel
        eyebrow="KIDEX · EREDMÉNYEK"
        title="Felmérések"
        titleOrder={2}
      >
        {loading ? (
          <StateBlock
            variant="loading"
            title="Felmérések betöltése"
            description="A rendszer összesített eredményeit kérjük le."
          />
        ) : items.length === 0 ? (
          <StateBlock
            variant="empty"
            title="Még nincs felmérés"
            description="Az adatkezelési és kérdőív-jóváhagyások után készíthetsz felmérést."
          />
        ) : (
          items.map((item) => (
            <SectionPanel
              key={item.id}
              eyebrow={`${roleLabels[item.targetRole] ?? item.targetRole} · ${item.status === "active" ? "Aktív" : "Lezárt"}`}
              title={item.title}
              titleOrder={3}
            >
              {item.suppressed ? (
                <BodyText>
                  Az eredmény rejtve marad, amíg legalább {item.minResponses}{" "}
                  válasz be nem érkezik.
                </BodyText>
              ) : (
                <>
                  <BodyText>
                    {item.responseCount} összesített válasz · kultúraindex:{" "}
                    {item.cultureIndex?.toFixed(2)}
                  </BodyText>
                  {item.dimensions.map((dimension) => (
                    <p key={dimension.key}>
                      {dimension.label}: {dimension.average?.toFixed(2)}
                    </p>
                  ))}
                </>
              )}
              {item.status === "active" && (
                <GdsInline>
                  <SemanticButton
                    action="add"
                    label="20 új válaszlink készítése"
                    disabled={busy}
                    onClick={() => void reissue(item)}
                  />
                  <SemanticButton
                    action="close"
                    label="Felmérés lezárása"
                    disabled={busy}
                    onClick={() => void close(item)}
                  />
                </GdsInline>
              )}
            </SectionPanel>
          ))
        )}
        <GdsInline>
          <SemanticButton
            action="refresh"
            label="Frissítés"
            disabled={busy || loading}
            onClick={() => void load()}
          />
        </GdsInline>
      </SectionPanel>
    </GdsStack>
  );
}
