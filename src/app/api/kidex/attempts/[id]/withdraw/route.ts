import { runApiRoute } from "@/lib/api/route-boundary.mjs";
import { getMongoClient } from "@/lib/database/mongo";
import { requireKidexAssignmentStore } from "@/lib/kidex/authority.mjs";
import {
  authorizeKidexConductorRequest,
  requireKidexSameOriginJson,
} from "@/lib/kidex/http-auth.mjs";
import { withdrawAssignedKidexResult } from "@/lib/workflows/kidex-assessments.mjs";

export async function POST(
  request: Request,
  context: RouteContext<"/api/kidex/attempts/[id]/withdraw">,
) {
  return runApiRoute(
    request,
    "kidex.assignments",
    async (_request: Request, { requestId }: { requestId: string }) => {
      requireKidexSameOriginJson(request);
      const [{ db, session }, client] = await Promise.all([
        authorizeKidexConductorRequest(request, "kidex_review_publish"),
        getMongoClient(),
      ]);
      await requireKidexAssignmentStore(db);
      const { id } = await context.params;
      const result = await withdrawAssignedKidexResult({
        request,
        client,
        db,
        identityHash: session.identityHash,
        requestId,
        attemptId: id,
      });
      return Response.json(
        {
          attempt: result.attempt,
          content: result.content,
          score: result.score,
          lifecycleEvents: result.lifecycleEvents,
        },
        {
          status: result.status,
          headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
        },
      );
    },
  );
}
