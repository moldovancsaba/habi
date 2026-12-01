"use client";
import { useCallback, useEffect, useState } from "react";
import {
  BodyText,
  GdsStack,
  SectionPanel,
  SemanticButton,
  StateBlock,
} from "@sovereignsquad/gds/client";
type Result = {
  id: string;
  title: string;
  version: number;
  completedAt: string;
  score: {
    domainAverages: Record<string, number | null>;
    ski: number | null;
    answered: number;
    total: number;
  };
  responses: Array<{
    itemId: string;
    prompt: string;
    value: string | number | string[] | null;
  }>;
};
async function read<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.code ?? "REQUEST_FAILED");
  return body as T;
}
export function KidexResults({
  playerId,
  playerLabel,
}: {
  playerId: string;
  playerLabel: string;
}) {
  const [items, setItems] = useState<Result[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const load = useCallback(async () => {
    setState("loading");
    try {
      const result = await read<{ items: Result[] }>(
        await fetch(
          `/api/v1/players/${encodeURIComponent(playerId)}/kidex-results`,
          {
            credentials: "same-origin",
            cache: "no-store",
            signal: AbortSignal.timeout(10000),
          },
        ),
      );
      setItems(result.items);
      setState("ready");
    } catch {
      setState("error");
    }
  }, [playerId]);
  useEffect(() => {
    void load();
  }, [load]);
  return (
    <SectionPanel title={`KIDEX eredmények · ${playerLabel}`}>
      <GdsStack gap="md">
        {state === "loading" && (
          <StateBlock variant="loading" title="KIDEX eredmények betöltése" />
        )}
        {state === "error" && (
          <StateBlock
            variant="error"
            title="Az eredmények nem tölthetők be"
            description="Ellenőrizd a kapcsolatot és a hozzáférést, majd próbáld újra."
            action={
              <SemanticButton
                action="refresh"
                label="Eredmények újratöltése"
                onClick={() => void load()}
              />
            }
          />
        )}
        {state === "ready" && !items.length && (
          <StateBlock
            variant="empty"
            title="Még nincs közzétett KIDEX eredmény"
          />
        )}
        {items.map((result) => (
          <SectionPanel key={result.id} title={result.title}>
            <GdsStack gap="sm">
              <BodyText>
                Verzió {result.version} ·{" "}
                {new Date(result.completedAt).toLocaleString("hu-HU")} ·{" "}
                {result.score.answered}/{result.score.total} válasz
              </BodyText>
              {result.score.ski !== null && (
                <BodyText>
                  KIDEX összpontszám: {result.score.ski.toFixed(2)} / 6
                </BodyText>
              )}
              <GdsStack gap="xs">
                {result.responses.map((response, index) => (
                  <BodyText key={response.itemId}>
                    {index + 1}. {response.prompt} —{" "}
                    {Array.isArray(response.value)
                      ? response.value.join(", ")
                      : (response.value ?? "—")}
                  </BodyText>
                ))}
              </GdsStack>
            </GdsStack>
          </SectionPanel>
        ))}
      </GdsStack>
    </SectionPanel>
  );
}
