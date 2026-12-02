import { runApiRoute } from "@/lib/api/route-boundary.mjs";
import { HabiApiError } from "@/lib/api/error-response.mjs";
import { getDatabase, getMongoClient } from "@/lib/database/mongo";
import {
  requireKidexCapabilityStore,
  requireKidexCulturePulseStore,
} from "@/lib/kidex/authority.mjs";
import {
  readCulturePulse,
  submitCulturePulse,
} from "@/lib/kidex/culture-pulse.mjs";
import { requireKidexCapability } from "@/lib/workflows/kidex-capabilities.mjs";

const headers = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

export async function POST(request: Request): Promise<Response> {
  return runApiRoute(request, "kidex.culture-voice", async () => {
    const length = Number(request.headers.get("content-length") ?? 0);
    if (length > 12_000) throw new HabiApiError("INVALID_INPUT");
    if (
      !request.headers
        .get("content-type")
        ?.toLowerCase()
        .startsWith("application/json")
    )
      throw new HabiApiError("INVALID_INPUT");
    const body = await request.json().catch(() => null);
    const db = await getDatabase();
    await Promise.all([
      requireKidexCapabilityStore(db),
      requireKidexCulturePulseStore(db),
    ]);
    await requireKidexCapability(db, "conductor", "culture_pulse");
    if (body?.action === "read") {
      return Response.json(await readCulturePulse({ db, token: body.token }), {
        headers,
      });
    }
    if (body?.action === "submit") {
      return Response.json(
        await submitCulturePulse({
          client: await getMongoClient(),
          db,
          token: body.token,
          idempotencyKey: body.idempotencyKey,
          inputAnswers: body.answers,
        }),
        { headers },
      );
    }
    throw new HabiApiError("INVALID_INPUT");
  });
}
