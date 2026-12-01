import { randomUUID } from "node:crypto";
import { runAuthorizedHabiRoute } from "@/lib/api/runtime-route";
import {
  createCoachKidexAssignment,
  listCoachKidexAssignmentOptions,
} from "@/lib/workflows/kidex-assignments.mjs";
import { requireKidexAssignmentStore } from "@/lib/kidex/authority.mjs";

export async function GET(
  request: Request,
  context: RouteContext<"/api/v1/players/[playerId]/kidex-assignments">,
) {
  const { playerId } = await context.params;
  return runAuthorizedHabiRoute(
    request,
    "assessment.start.get",
    async ({ db, principal }) => {
      await requireKidexAssignmentStore(db);
      return Response.json(
        await listCoachKidexAssignmentOptions({ db, principal, playerId }),
      );
    },
  );
}
export async function POST(
  request: Request,
  context: RouteContext<"/api/v1/players/[playerId]/kidex-assignments">,
) {
  const { playerId } = await context.params;
  return runAuthorizedHabiRoute(
    request,
    "assessment.start.post",
    async ({ db, client, principal }) => {
      await requireKidexAssignmentStore(db);
      const result = await createCoachKidexAssignment({
        request,
        db,
        client,
        principal,
        playerId,
        requestId: request.headers.get("x-request-id") ?? randomUUID(),
      });
      return Response.json(result.item, { status: result.status });
    },
  );
}
