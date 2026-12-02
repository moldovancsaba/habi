"use client";

import { useEffect, useState } from "react";
import {
  BodyText,
  ChoiceChip,
  GdsInline,
  GdsStack,
  SectionPanel,
  SemanticButton,
  StateBlock,
} from "@sovereignsquad/gds/client";

type Question = { key: string; label: string; order: number; prompt: string };
type Survey = {
  title: string;
  questions: Question[];
  responseScale: Array<{ value: number; label: string }>;
};

async function post(body: unknown) {
  const response = await fetch("/api/culture-voice", {
    method: "POST",
    credentials: "omit",
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.code ?? "REQUEST_FAILED");
  return payload;
}

export default function VoiceSurvey() {
  const [token, setToken] = useState("");
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [key, setKey] = useState("");

  useEffect(() => {
    setKey(crypto.randomUUID());
    const value = window.location.hash.slice(1);
    setToken(value);
    if (!value) return;
    void post({ action: "read", token: value })
      .then(setSurvey)
      .catch((cause) => {
        setError(
          cause instanceof Error && cause.message === "CAPABILITY_DISABLED"
            ? "Ez a felmérés jelenleg nem érhető el. Kérd a szervezőt, hogy ellenőrizze a hozzáférést."
            : "A felmérés linkje lejárt vagy már felhasználták. Kérj új linket a szervezőtől.",
        );
      });
  }, []);

  async function submit() {
    if (
      !survey ||
      busy ||
      !key ||
      survey.questions.some(({ key: questionKey }) => !answers[questionKey])
    )
      return;
    setBusy(true);
    setError("");
    try {
      await post({ action: "submit", token, idempotencyKey: key, answers });
      setDone(true);
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message === "CAPABILITY_DISABLED"
          ? "Ez a felmérés jelenleg nem érhető el."
          : "A válasz mentése nem erősíthető meg. Próbáld újra; az ismétlés nem számolja kétszer a válaszod.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!token)
    return (
      <StateBlock
        variant="error"
        title="A felmérési link hiányzik"
        description="Nyisd meg a teljes, személyes felmérési linket, amelyet a szervezőtől kaptál."
      />
    );
  if (done)
    return (
      <StateBlock
        variant="success"
        title="Köszönjük a visszajelzést"
        description="A válaszod névtelenül, csak összesített formában járul hozzá a felméréshez."
      />
    );
  if (error && !survey)
    return (
      <StateBlock
        variant="error"
        title="A felmérés nem érhető el"
        description={error}
      />
    );
  if (!survey)
    return (
      <StateBlock
        variant="loading"
        title="A felmérés betöltése"
        description="A link érvényességét ellenőrizzük."
      />
    );

  return (
    <GdsStack>
      <SectionPanel eyebrow="NÉVTELEN VISSZAJELZÉS" title={survey.title}>
        <BodyText>
          A válaszaid egyéni szinten nem jelennek meg. Az eredmény csak a
          minimális válaszszám elérése után válik láthatóvá.
        </BodyText>
        {survey.questions.map((question) => (
          <fieldset key={question.key}>
            <legend>
              {question.order}. {question.prompt}
            </legend>
            <GdsInline gap="sm">
              {survey.responseScale.map((option) => (
                <ChoiceChip
                  key={option.value}
                  active={answers[question.key] === option.value}
                  label={option.label}
                  onClick={() =>
                    setAnswers((current) => ({
                      ...current,
                      [question.key]: option.value,
                    }))
                  }
                />
              ))}
            </GdsInline>
          </fieldset>
        ))}
        {error && <BodyText role="alert">{error}</BodyText>}
        <SemanticButton
          action="send"
          label="Névtelen válasz beküldése"
          loading={busy}
          disabled={
            busy ||
            !key ||
            survey.questions.some(
              ({ key: questionKey }) => !answers[questionKey],
            )
          }
          onClick={() => void submit()}
        />
      </SectionPanel>
    </GdsStack>
  );
}
