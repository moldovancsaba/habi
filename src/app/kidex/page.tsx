import KidexSurveys from "../kidex-surveys";
import KidexCapabilities from "../kidex-capabilities";

export default async function KidexPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const query = await searchParams;
  return (
    <main>
      {query.view === "capabilities" ? <KidexCapabilities /> : <KidexSurveys />}
    </main>
  );
}
