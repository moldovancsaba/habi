import { runAuthorizedHabiRoute } from "@/lib/api/runtime-route";
import { listPublishedKidexResults } from "@/lib/workflows/kidex-assessments.mjs";
import {
  requireKidexAssignmentStore,
  requireKidexCapabilityStore,
} from "@/lib/kidex/authority.mjs";
import { requireKidexCapability } from "@/lib/workflows/kidex-capabilities.mjs";
export async function GET(
  request: Request,
  context: RouteContext<"/api/v1/players/[playerId]/kidex-results">,
) {
  const { playerId } = await context.params;
  return runAuthorizedHabiRoute(
    request,
    "assessment.start.get",
    async ({ db, principal }) => {
      await requireKidexAssignmentStore(db);
      await requireKidexCapabilityStore(db);
      if (
        principal.role === "player" ||
        principal.role === "parent" ||
        principal.role === "coach"
      )
        await requireKidexCapability(db, principal.role, "kidex_results");
      return Response.json(
        await listPublishedKidexResults({ db, principal, playerId }),
      );
    },
  );
}
