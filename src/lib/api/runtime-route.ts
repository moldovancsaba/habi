import { runApiRoute } from "./route-boundary.mjs";
import {
  authenticateRuntimeRequest,
  runtimeCursorHmacKey,
} from "../auth/runtime-auth.mjs";
import { getDatabase, getMongoClient } from "../database/mongo";
import { requireKidexCapability } from "../workflows/kidex-capabilities.mjs";

function capabilityFor(
  role: string,
  operation: string,
  pathname: string,
): string | null {
  if (
    operation.startsWith("me.") ||
    operation.startsWith("job.") ||
    operation === "player.list"
  )
    return null;
  if (pathname.split("/").some((segment) => segment.startsWith("kidex")))
    return null; // KIDEX handlers enforce their dedicated capability.
  if (role === "player") {
    if (operation.startsWith("checkin.")) return "check_ins";
    if (
      operation.startsWith("ai-coach.") ||
      operation.startsWith("ai-profile.") ||
      operation.startsWith("interpretation.")
    )
      return "ai_coach";
    return "daily_routines";
  }
  if (role === "parent") {
    if (
      operation.startsWith("ai-coach.") ||
      operation.startsWith("ai-profile.")
    )
      return "ai_coach";
    return "observations";
  }
  if (role === "coach") {
    if (
      operation.startsWith("ai-coach.") ||
      operation.startsWith("ai-profile.")
    )
      return "ai_coach";
    return "workspace";
  }
  return null;
}

export async function runAuthorizedHabiRoute(
  request: Request,
  operation: string,
  action: (context: {
    db: Awaited<ReturnType<typeof getDatabase>>;
    client: Awaited<ReturnType<typeof getMongoClient>>;
    principal: Awaited<ReturnType<typeof authenticateRuntimeRequest>>;
    cursorHmacKey: string;
    requestId: string;
  }) => Promise<Response>,
): Promise<Response> {
  return runApiRoute(
    request,
    operation,
    async (_request: Request, { requestId }: { requestId: string }) => {
      const [db, client] = await Promise.all([getDatabase(), getMongoClient()]);
      const principal = await authenticateRuntimeRequest(db, request);
      const functionId = capabilityFor(
        principal.role,
        operation,
        new URL(request.url).pathname,
      );
      if (functionId) {
        await requireKidexCapability(db, principal.role, functionId);
      }
      const response = await action({
        db,
        client,
        principal,
        cursorHmacKey: runtimeCursorHmacKey(),
        requestId,
      });
      if (!response.headers.has("Cache-Control")) {
        response.headers.set("Cache-Control", "private, no-store");
      }
      return response;
    },
  );
}
