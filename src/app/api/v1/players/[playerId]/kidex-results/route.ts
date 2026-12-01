import { runAuthorizedHabiRoute } from "@/lib/api/runtime-route";
import { listPublishedKidexResults } from "@/lib/workflows/kidex-assessments.mjs";
import { requireKidexAssignmentStore } from "@/lib/kidex/authority.mjs";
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
      return Response.json(
        await listPublishedKidexResults({ db, principal, playerId }),
      );
    },
  );
}
