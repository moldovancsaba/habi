import { runApiRoute } from "@/lib/api/route-boundary.mjs";
import { requireKidexAssignmentStore } from "@/lib/kidex/authority.mjs";
import { authorizeKidexConductorRequest } from "@/lib/kidex/http-auth.mjs";
import { listAssignedKidexAssessments } from "@/lib/workflows/kidex-assessments.mjs";
export async function GET(request: Request) {
  return runApiRoute(request, "kidex.assignments", async () => {
    const { db, session } = await authorizeKidexConductorRequest(
      request,
      "kidex_assessments",
    );
    await requireKidexAssignmentStore(db);
    return Response.json(
      await listAssignedKidexAssessments({
        db,
        identityHash: session.identityHash,
      }),
      { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } },
    );
  });
}
export async function OPTIONS(request: Request) {
  return runApiRoute(
    request,
    "kidex.assignments",
    async () =>
      new Response(null, {
        status: 204,
        headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
      }),
  );
}
