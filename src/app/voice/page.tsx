import VoiceSurvey from "../voice-survey";

export const metadata = {
  title: "Névtelen kultúrafelmérés · Habi",
  robots: { index: false, follow: false },
};

export default function CultureVoicePage() {
  return (
    <main>
      <VoiceSurvey />
    </main>
  );
}
