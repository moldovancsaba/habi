import { runAuthorizedWorkerRoute } from "../../../../../lib/api/worker-route";
import { receiveWorkerServiceHeartbeat } from "../../../../../lib/workflows/worker-service.mjs";

export async function POST(request: Request): Promise<Response> {
  return runAuthorizedWorkerRoute(
    request,
    "worker.service.heartbeat",
    async ({ db, worker }) =>
      Response.json(
        await receiveWorkerServiceHeartbeat({ request, db, worker }),
      ),
  );
}
