"use client";
import { AiCoachButton } from "./ai-coach";

import { useEffect, useId, useState, type ReactNode } from "react";
import {
  Accordion,
  ChoiceChip,
  GdsInline,
  GdsStack,
  GdsChart,
  SectionPanel,
  SimpleDataTable,
} from "@sovereignsquad/gds/client";
import { WorkspaceChoiceSelect } from "./workspace-gds-controls";
import {
  buildCheckinChart,
  checkinMetrics,
  latestCompletion,
  metricGraphicLevel,
  projectDailyCheckins,
} from "../lib/workflows/checkin-chart.mjs";

type Checkin = {
  id: string;
  completedAt?: string;
  answerCodes?: Array<{ metric: string; code: number }>;
};
const names = ["Energia", "Alvás", "Figyelem", "Hangulat", "Edzésterhelés"];

export function MetricGraphic({
  metric,
  code,
}: {
  metric: string;
  code?: number | null;
}) {
  const level = metricGraphicLevel(metric, code);
  let shape: ReactNode;
  if (level === null) {
    shape = (
      <>
        <circle cx="32" cy="32" r="22" className="icon-outline" />
        <path d="M23 32h18" className="icon-outline" />
      </>
    );
  } else if (metric === "energy") {
    shape = (
      <>
        <rect
          x="12"
          y="8"
          width="36"
          height="48"
          rx="7"
          className="icon-outline"
        />
        <rect x="25" y="3" width="10" height="5" rx="2" className="icon-fill" />
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={i}
            x="18"
            y={44 - i * 10}
            width="24"
            height="7"
            rx="2"
            className={i < level ? "icon-fill" : "icon-muted"}
          />
        ))}
      </>
    );
  } else if (metric === "sleep") {
    const moons = [
      "M32 10 A22 22 0 1 0 32 54 A29 29 0 0 1 32 10",
      "M32 10 A22 22 0 0 0 32 54 Z",
      "M32 10 A22 22 0 1 0 32 54 A12 22 0 0 0 32 10",
      "M32 10 A22 22 0 1 0 32 54 A22 22 0 1 0 32 10",
    ];
    shape = (
      <>
        <circle cx="32" cy="32" r="22" className="icon-muted" />
        <path d={moons[level - 1]} className="icon-fill" />
      </>
    );
  } else if (metric === "focus") {
    shape = [0, 1, 2, 3].map((i) => (
      <rect
        key={i}
        x={7 + i * 13}
        y={43 - i * 11}
        width="9"
        height={13 + i * 11}
        rx="3"
        className={i < level ? "icon-fill" : "icon-muted"}
      />
    ));
  } else if (metric === "mood") {
    shape = (
      <>
        <circle cx="32" cy="32" r="23" className="icon-outline" />
        <circle cx="24" cy="26" r="2.5" className="icon-fill" />
        <circle cx="40" cy="26" r="2.5" className="icon-fill" />
        <path
          d={
            [
              "M22 43 Q32 30 42 43",
              "M23 39 L41 39",
              "M22 36 Q32 45 42 36",
              "M21 34 Q32 51 43 34",
            ][level - 1]
          }
          className="icon-outline"
        />
      </>
    );
  } else {
    shape = [0, 1, 2, 3].map((i) => (
      <rect
        key={i}
        x={10 + (i % 2) * 24}
        y={10 + Math.floor(i / 2) * 24}
        width="20"
        height="20"
        rx="5"
        className={i < level ? "icon-fill" : "icon-muted"}
      />
    ));
  }
  return (
    <span className={`metric-icon metric-${metric}`} aria-hidden="true">
      <svg viewBox="0 0 64 64" focusable="false" aria-hidden="true">
        {shape}
      </svg>
    </span>
  );
}

export default function CheckinTrends({ checkins }: { checkins: Checkin[] }) {
  const [period, setPeriod] = useState(14);
  const [metric, setMetric] = useState("all");
  const [view, setView] = useState("line");
  const [projection, setProjection] = useState("daily");
  const [day, setDay] = useState("");
  const [now, setNow] = useState<number | null>(null);
  const id = useId();
  const latest = latestCompletion(checkins);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a newly completed check-in must move the chart's clock past it.
  useEffect(() => setNow(Date.now()), [latest]);
  const entries =
    projection === "daily" ? projectDailyCheckins(checkins) : checkins;
  const selected =
    metric === "all"
      ? checkinMetrics
      : checkinMetrics.filter(([key]) => key === metric);
  const series = selected.map(([key, label, options]) => {
    const chart = buildCheckinChart(
      entries,
      key,
      period,
      now ?? Number.NEGATIVE_INFINITY,
    );
    return {
      key,
      label,
      options,
      points: chart.points,
    };
  });
  const allPoints = series[0]?.points ?? [];
  const dayKey = (date: string) => new Date(date).toLocaleDateString("sv-SE");
  const days = [...new Set(allPoints.map((point) => dayKey(point.date)))];
  const chosen = days.includes(day) ? day : (days.at(-1) ?? "");
  const daily = checkins
    .filter(
      (entry) => entry.completedAt && dayKey(entry.completedAt) === chosen,
    )
    .sort(
      (a, b) =>
        Date.parse(b.completedAt ?? "") - Date.parse(a.completedAt ?? ""),
    );
  const chartData =
    view === "line"
      ? series.flatMap((line) =>
          line.points.map((point) => ({
            label: new Date(point.date).toLocaleString("hu-HU"),
            value:
              point.value === null
                ? null
                : line.key === "load"
                  ? point.value + 1
                  : 4 - point.value,
            group: line.label,
          })),
        )
      : selected.flatMap(([key, label, options]) =>
          options.map((answer, code) => ({
            label: `${label} · ${answer}`,
            value:
              series
                .find((line) => line.key === key)
                ?.points.filter((point) => point.value === code).length ?? 0,
          })),
        );
  const chartLegend =
    view === "line"
      ? series.map((line, index) => ({
          label: line.label,
          token: `chart.series-${index + 1}`,
        }))
      : [{ label: "Kitöltések", token: "chart.series-1" }];
  const dailyRows = daily.map((entry) => {
    const answers: Record<string, unknown> = {
      occurredAt: new Date(entry.completedAt ?? "").toLocaleString("hu-HU"),
    };
    for (const [key, , options] of checkinMetrics) {
      const code = entry.answerCodes?.find(
        (answer) => answer.metric === key,
      )?.code;
      answers[key] =
        code === undefined ? "Nincs válasz" : (options[code] ?? "Nincs válasz");
    }
    return answers;
  });
  const dailyColumns = [
    { key: "occurredAt", header: "Időpont" },
    ...checkinMetrics.map(([key, label]) => ({ key, header: label })),
  ];
  const answerRows = series.flatMap((line) =>
    line.points
      .filter((point) => point.value !== null)
      .map((point) => ({
        occurredAt: new Date(point.date).toLocaleString("hu-HU"),
        metric: line.label,
        answer: line.options[point.value ?? 0],
      })),
  );
  return (
    <SectionPanel
      title="Állapotjelzések alakulása"
      titleOrder={3}
      action={
        <AiCoachButton
          context={{
            kind: "chart",
            id: metric,
            metric,
            days: period,
            revision: 1,
          }}
        />
      }
    >
      <GdsStack gap="md">
        <GdsInline gap="sm" align="end">
          <div>
            <label htmlFor={`${id}-period`}>Időszak</label>
            <WorkspaceChoiceSelect
              id={`${id}-period`}
              label="Időszak"
              value={String(period)}
              options={[14, 28, 42].map((days) => ({
                value: String(days),
                label: `${days} nap`,
              }))}
              onChange={(value) => setPeriod(Number(value))}
            />
          </div>
          <div>
            <label htmlFor={`${id}-view`}>Nézet</label>
            <WorkspaceChoiceSelect
              id={`${id}-view`}
              label="Nézet"
              value={view}
              options={[
                { value: "line", label: "Vonaldiagram" },
                { value: "distribution", label: "Válaszok megoszlása" },
              ]}
              onChange={setView}
            />
          </div>
          <div>
            <label htmlFor={`${id}-projection`}>Alkalmak</label>
            <WorkspaceChoiceSelect
              id={`${id}-projection`}
              label="Alkalmak"
              value={projection}
              options={[
                { value: "daily", label: "Naponta egy jelzés" },
                { value: "sessions", label: "Minden kitöltés" },
              ]}
              onChange={setProjection}
            />
          </div>
        </GdsInline>
        <p>
          {projection === "daily"
            ? "Naponta a legutolsó teljes kitöltést mutatjuk; ha nincs teljes, a legutolsó részleges alkalmat. A válaszokat nem keverjük különböző alkalmakból."
            : "Minden ténylegesen rögzített alkalom külön állomás, időrendben."}{" "}
          A hiányzó napok és válaszok jelennek meg üres vagy megszakadt
          adatszakaszként.
        </p>
        <fieldset>
          <legend>Megjelenített területek</legend>
          <GdsInline gap="sm">
            <ChoiceChip
              label="Minden terület együtt"
              active={metric === "all"}
              onClick={() => setMetric("all")}
            />
            {checkinMetrics.map(([key], index) => {
              const latest = buildCheckinChart(
                entries,
                key,
                period,
                now ?? Number.NEGATIVE_INFINITY,
              )
                .points.filter((p) => p.value !== null)
                .at(-1);
              return (
                <ChoiceChip
                  key={key}
                  active={metric === key}
                  label={
                    <>
                      <MetricGraphic metric={key} code={latest?.value} />
                      <span>{names[index]}</span>
                    </>
                  }
                  onClick={() => setMetric(key)}
                />
              );
            })}
          </GdsInline>
        </fieldset>
        <GdsChart
          type={view === "line" ? "line" : "bar"}
          title={
            metric === "all"
              ? "Állapotjelzések alakulása"
              : (selected[0]?.[1] ?? "Állapotjelzés")
          }
          summary={
            view === "line"
              ? "A vonalak az állapotjelzések 1–4 válaszkategória-szintjét mutatják. A megszakadó vonal adathiányt jelez. A táblázatos változat minden időpontot és választ elérhetővé tesz."
              : "A diagram a kiválasztott időszakban rögzített válaszok darabszámát mutatja kategóriánként. A táblázatos változat ugyanezeket a darabszámokat tartalmazza."
          }
          data={chartData}
          legend={chartLegend}
          state={now === null ? "loading" : undefined}
          config={{
            connectNulls: false,
            showValueMarkers: true,
            maxDataPoints: 1000,
            decimateLargeSeries: true,
            tableValueHeader: view === "line" ? "Válaszszint" : "Kitöltések",
            groupLabel: "Kérdés",
            valueFormatter: (value) =>
              value === null
                ? "Nincs válasz"
                : view === "line"
                  ? `Szint ${value}`
                  : String(value),
          }}
        />
        <Accordion>
          <Accordion.Item value="levels">
            <Accordion.Control>Mit jelentenek a szintek?</Accordion.Control>
            <Accordion.Panel>
              <GdsStack gap="sm">
                <p>
                  A számok válaszkategóriák, nem teljesítménypontszámok. A
                  magasabb edzésterhelés több edzést jelent.
                </p>
                {selected.map(([key, label, options]) => (
                  <p key={key}>
                    {label} ·{" "}
                    {options
                      .map(
                        (answer, index) =>
                          `${key === "load" ? index + 1 : 4 - index}: ${answer}`,
                      )
                      .join(" · ")}
                  </p>
                ))}
              </GdsStack>
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion>
        {allPoints.length > 0 && (
          <>
            <label htmlFor={`${id}-day`}>
              Melyik napot nézzük meg közelebbről?
            </label>
            <WorkspaceChoiceSelect
              id={`${id}-day`}
              label="Melyik napot nézzük meg közelebbről?"
              value={chosen}
              options={days
                .slice()
                .reverse()
                .map((value) => ({ value, label: value }))}
              onChange={setDay}
            />
            <SectionPanel
              title={`${chosen} · az adott nap összes kitöltése`}
              titleOrder={4}
            >
              <SimpleDataTable
                columns={dailyColumns}
                rows={dailyRows}
                emptyTitle="Nincs kitöltés ezen a napon"
                emptyDescription="Válassz másik napot az állapotjelzések közül."
                getRowKey={(_, index) => `${chosen}-${index}`}
              />
            </SectionPanel>
            <Accordion>
              <Accordion.Item value="all-answers">
                <Accordion.Control>
                  Pontos válaszok és időpontok
                </Accordion.Control>
                <Accordion.Panel>
                  <SimpleDataTable
                    columns={[
                      { key: "occurredAt", header: "Időpont" },
                      { key: "metric", header: "Kérdés" },
                      { key: "answer", header: "Válasz" },
                    ]}
                    rows={answerRows}
                    emptyTitle="Nincs megjeleníthető válasz"
                    emptyDescription="A kiválasztott időszakban nem található mentett válasz."
                    getRowKey={(row, index) =>
                      `${String(row.occurredAt)}-${index}`
                    }
                  />
                </Accordion.Panel>
              </Accordion.Item>
            </Accordion>
          </>
        )}
      </GdsStack>
    </SectionPanel>
  );
}
