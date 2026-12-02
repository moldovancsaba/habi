import { Suspense } from "react";
import { StateBlock } from "@sovereignsquad/gds/client";
import KidexSurveys from "../kidex-surveys";
import KidexCapabilities from "../kidex-capabilities";
import KidexCulturePulse from "../kidex-culture-pulse";

async function KidexPageContent({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const query = await searchParams;
  return query.view === "capabilities" ? (
    <KidexCapabilities />
  ) : query.view === "culture" ? (
    <KidexCulturePulse />
  ) : (
    <KidexSurveys />
  );
}

export default function KidexPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  return (
    <main>
      <Suspense
        fallback={
          <StateBlock
            variant="loading"
            title="A KIDEX megnyitása"
            description="Betöltjük a Conductor munkaterületet."
          />
        }
      >
        <KidexPageContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
