import { HabiApiError } from "../api/error-response.mjs";
import { isValidApiInput } from "../api/input-validation.mjs";

const MAX_CLOCK_SKEW_MS = 120_000;

export async function receiveWorkerServiceHeartbeat({
  request,
  db,
  worker,
  now = new Date(),
}) {
  let input;
  try {
    input = await request.json();
  } catch {
    throw new HabiApiError("INVALID_INPUT");
  }
  if (!isValidApiInput("WorkerServiceHeartbeatInput", input))
    throw new HabiApiError("INVALID_INPUT");
  const sentAtMs = Date.parse(input.sentAt);
  if (
    !Number.isFinite(sentAtMs) ||
    Math.abs(now.getTime() - sentAtMs) > MAX_CLOCK_SKEW_MS
  )
    throw new HabiApiError("INVALID_INPUT");
  const lastPollMs = input.lastSuccessfulPollAt
    ? Date.parse(input.lastSuccessfulPollAt)
    : null;
  if (
    lastPollMs !== null &&
    (!Number.isFinite(lastPollMs) || lastPollMs > sentAtMs + MAX_CLOCK_SKEW_MS)
  )
    throw new HabiApiError("INVALID_INPUT");

  const heartbeats = db.collection("habi_worker_heartbeats");
  try {
    const updated = await heartbeats.findOneAndUpdate(
      { _id: worker.serviceId, sequence: { $lt: input.sequence } },
      {
        $set: {
          version: input.version,
          sequence: input.sequence,
          sentAt: input.sentAt,
          receivedAt: now.toISOString(),
          build: input.build,
          lastSuccessfulPollAt: input.lastSuccessfulPollAt,
          health: input.health,
          activeLeaseCount: input.activeLeaseCount,
        },
      },
      { returnDocument: "after" },
    );
    if (updated) return { accepted: true, receivedAt: updated.receivedAt };

    await heartbeats.insertOne({
      _id: worker.serviceId,
      version: input.version,
      sequence: input.sequence,
      sentAt: input.sentAt,
      receivedAt: now.toISOString(),
      build: input.build,
      lastSuccessfulPollAt: input.lastSuccessfulPollAt,
      health: input.health,
      activeLeaseCount: input.activeLeaseCount,
    });
    return { accepted: true, receivedAt: now.toISOString() };
  } catch (error) {
    if (error?.code === 11000) throw new HabiApiError("REVISION_CONFLICT");
    throw error;
  }
}

export async function readWorkerServiceHealth({ db, now = new Date() }) {
  const serviceId = process.env.HG_WORKER_SERVICE_ID ?? "";
  const [heartbeat, oldestQueued] = await Promise.all([
    serviceId
      ? db.collection("habi_worker_heartbeats").findOne({ _id: serviceId })
      : null,
    db
      .collection("jobs")
      .find({ status: "queued" })
      .sort({ createdAt: 1 })
      .project({ _id: 0, createdAt: 1 })
      .limit(1)
      .next(),
  ]);
  const thresholdValue = Number(process.env.HG_WORKER_HEARTBEAT_STALE_SECONDS);
  const staleAfterSeconds =
    Number.isSafeInteger(thresholdValue) && thresholdValue >= 30
      ? thresholdValue
      : null;
  const heartbeatAgeSeconds = heartbeat
    ? Math.max(
        0,
        Math.floor((now.getTime() - Date.parse(heartbeat.receivedAt)) / 1000),
      )
    : null;
  const freshness = !heartbeat
    ? "not_reported"
    : staleAfterSeconds === null
      ? "threshold_unconfigured"
      : heartbeatAgeSeconds > staleAfterSeconds
        ? "stale"
        : "fresh";
  const oldestQueuedAt =
    typeof oldestQueued?.createdAt === "string" ? oldestQueued.createdAt : null;
  return {
    serviceId: serviceId || null,
    heartbeat: heartbeat
      ? {
          version: heartbeat.version,
          sequence: heartbeat.sequence,
          build: heartbeat.build,
          receivedAt: heartbeat.receivedAt,
          lastSuccessfulPollAt: heartbeat.lastSuccessfulPollAt,
          reportedHealth: heartbeat.health,
          activeLeaseCount: heartbeat.activeLeaseCount,
          ageSeconds: heartbeatAgeSeconds,
          freshness,
        }
      : { freshness },
    staleAfterSeconds,
    queue: {
      oldestQueuedAt,
      oldestAgeSeconds: oldestQueuedAt
        ? Math.max(
            0,
            Math.floor((now.getTime() - Date.parse(oldestQueuedAt)) / 1000),
          )
        : null,
    },
    alerts: {
      enabled: false,
      reason: "operator_and_threshold_configuration_required",
    },
  };
}
