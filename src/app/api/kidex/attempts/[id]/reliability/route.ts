import { runApiRoute } from "@/lib/api/route-boundary.mjs";
import { getMongoClient } from "@/lib/database/mongo";
import { requireKidexReliabilityStore } from "@/lib/kidex/authority.mjs";
import {
  authorizeKidexConductorRequest,
  requireKidexSameOriginJson,
} from "@/lib/kidex/http-auth.mjs";
import { readAssignedKidexAttempt } from "@/lib/workflows/kidex-assessments.mjs";
import {
  acknowledgeAssignedKidexReliability,
  readAssignedKidexReliability,
} from "@/lib/workflows/kidex-reliability.mjs";

export async function GET(
  request: Request,
  context: RouteContext<"/api/kidex/attempts/[id]/reliability">,
) {
  return runApiRoute(
    request,
    "kidex.assignments",
    async (_request: Request) => {
      const [{ db, session }] = await Promise.all([
        authorizeKidexConductorRequest(request, "kidex_review_publish"),
      ]);
      await requireKidexReliabilityStore(db);
      const { id } = await context.params;
      await readAssignedKidexAttempt({
        db,
        identityHash: session.identityHash,
        attemptId: id,
      });
      const body = await readAssignedKidexReliability({
        db,
        identityHash: session.identityHash,
        attemptId: id,
      });
      return Response.json(body, {
        headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
      });
    },
  );
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/kidex/attempts/[id]/reliability">,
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
      await requireKidexReliabilityStore(db);
      const { id } = await context.params;
      await readAssignedKidexAttempt({
        db,
        identityHash: session.identityHash,
        attemptId: id,
      });
      const result = await acknowledgeAssignedKidexReliability({
        request,
        client,
        db,
        identityHash: session.identityHash,
        requestId,
        attemptId: id,
      });
      return Response.json(result, {
        status: result.status,
        headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
      });
    },
  );
}
