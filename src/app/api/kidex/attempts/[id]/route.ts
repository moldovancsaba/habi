import { runApiRoute } from "@/lib/api/route-boundary.mjs";
import { requireKidexAssignmentStore } from "@/lib/kidex/authority.mjs";
import { authorizeKidexConductorRequest } from "@/lib/kidex/http-auth.mjs";
import { readAssignedKidexAttempt } from "@/lib/workflows/kidex-assessments.mjs";
export async function GET(
  request: Request,
  context: RouteContext<"/api/kidex/attempts/[id]">,
) {
  return runApiRoute(request, "kidex.assignments", async () => {
    const { db, session } = await authorizeKidexConductorRequest(
      request,
      "kidex_assessments",
    );
    await requireKidexAssignmentStore(db);
    const { id } = await context.params;
    return Response.json(
      await readAssignedKidexAttempt({
        db,
        identityHash: session.identityHash,
        attemptId: id,
      }),
      { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } },
    );
  });
}
