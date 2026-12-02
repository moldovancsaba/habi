import { runAuthorizedHabiRoute } from "@/lib/api/runtime-route";
import {
  requireKidexAssignmentStore,
  requireKidexCapabilityStore,
} from "@/lib/kidex/authority.mjs";
import { requireKidexCapability } from "@/lib/workflows/kidex-capabilities.mjs";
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
      await requireKidexCapabilityStore(db);
      await requireKidexCapability(db, "coach", "kidex_assignments");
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
