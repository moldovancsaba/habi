import { runApiRoute } from "@/lib/api/route-boundary.mjs";
import { getMongoClient } from "@/lib/database/mongo";
import { requireKidexAssignmentStore } from "@/lib/kidex/authority.mjs";
import {
  authorizeKidexConductorRequest,
  requireKidexSameOriginJson,
} from "@/lib/kidex/http-auth.mjs";
import { completeAssignedKidexAttempt } from "@/lib/workflows/kidex-assessments.mjs";
export async function POST(
  request: Request,
  context: RouteContext<"/api/kidex/attempts/[id]/complete">,
) {
  return runApiRoute(
    request,
    "kidex.assignments",
    async (_request: Request, { requestId }: { requestId: string }) => {
      requireKidexSameOriginJson(request);
      const [{ db, session }, client] = await Promise.all([
        authorizeKidexConductorRequest(request, "kidex_assessments"),
        getMongoClient(),
      ]);
      await requireKidexAssignmentStore(db);
      const { id } = await context.params;
      const result = await completeAssignedKidexAttempt({
        request,
        client,
        db,
        identityHash: session.identityHash,
        requestId,
        attemptId: id,
      });
      return Response.json(
        { attempt: result.attempt, score: result.score },
        {
          status: result.status,
          headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
        },
      );
    },
  );
}
