import { runAuthorizedHabiRoute } from "@/lib/api/runtime-route";
import { requireKidexAssignmentStore } from "@/lib/kidex/authority.mjs";
import { revokeCoachKidexAssignment } from "@/lib/workflows/kidex-assignments.mjs";
export async function DELETE(
  request: Request,
  context: RouteContext<"/api/v1/players/[playerId]/kidex-assignments/[id]">,
) {
  const { playerId, id } = await context.params;
  return runAuthorizedHabiRoute(
    request,
    "assessment.start.post",
    async ({ db, client, principal, requestId }) => {
      await requireKidexAssignmentStore(db);
      const result = await revokeCoachKidexAssignment({
        request,
        db,
        client,
        principal,
        playerId,
        assignmentId: id,
        requestId,
      });
      return Response.json(result.item, { status: result.status });
    },
  );
}
