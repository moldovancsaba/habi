import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { HabiApiError } from "../api/error-response.mjs";
import {
  evaluatePolicyReferences,
  resolvePolicyReference,
} from "../policies/registry.mjs";
import { validateContractDocument } from "../database/contract-validation.mjs";

export const CULTURE_PULSE_DIMS = Object.freeze([
  { key: "trust", label: "Bizalom" },
  { key: "belonging", label: "Közösséghez tartozás" },
  { key: "enjoyment", label: "Öröm" },
  { key: "voice", label: "Véleménynyilvánítás" },
  { key: "safety", label: "Biztonságérzet" },
  { key: "adultBehavior", label: "Felnőttek viselkedése" },
  { key: "communication", label: "Kommunikáció" },
  { key: "pressure", label: "Nyomás" },
]);

const ROLES = new Set(["athlete", "caregiver", "staff"]);
const MIN_THRESHOLD = 3;
const MAX_THRESHOLD = 30;
const DEFAULT_THRESHOLD = 5;
const TOKEN_TTL_DAYS = 21;
const SYSTEM_TENANT = "habi";
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{40,64}$/;
const dimensionsByKey = new Set(CULTURE_PULSE_DIMS.map(({ key }) => key));

const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const answerDigest = (answers) => {
  const key = process.env.HG_SESSION_HMAC_KEY;
  if (!key) throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
  return createHmac("sha256", key)
    .update(
      JSON.stringify(
        CULTURE_PULSE_DIMS.map(({ key: dimension }) => answers[dimension]),
      ),
    )
    .digest("hex");
};

export function normalizeCultureAnswers(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new HabiApiError("INVALID_INPUT");
  if (
    Object.keys(input).some(
      (key) =>
        ![
          "title",
          "targetRole",
          "minResponses",
          "closesAt",
          "tokenCount",
        ].includes(key),
    )
  )
    throw new HabiApiError("INVALID_INPUT");
  const keys = Object.keys(input);
  if (
    keys.length !== CULTURE_PULSE_DIMS.length ||
    keys.some((key) => !dimensionsByKey.has(key))
  )
    throw new HabiApiError("INVALID_INPUT");
  const answers = {};
  for (const { key } of CULTURE_PULSE_DIMS) {
    const value = input[key];
    if (!Number.isSafeInteger(value) || value < 1 || value > 5)
      throw new HabiApiError("INVALID_INPUT");
    answers[key] = value;
  }
  return answers;
}

export function normalizeCultureLaunchInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new HabiApiError("INVALID_INPUT");
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const role = input.targetRole;
  const minResponses =
    input.minResponses === undefined ? DEFAULT_THRESHOLD : input.minResponses;
  const closeAt = input.closesAt ?? null;
  const tokenCount = input.tokenCount ?? 1;
  if (
    title.length < 1 ||
    title.length > 120 ||
    !ROLES.has(role) ||
    !Number.isSafeInteger(minResponses) ||
    minResponses < MIN_THRESHOLD ||
    minResponses > MAX_THRESHOLD ||
    !Number.isSafeInteger(tokenCount) ||
    tokenCount < 1 ||
    tokenCount > 100 ||
    (closeAt !== null &&
      (typeof closeAt !== "string" ||
        !Number.isFinite(Date.parse(closeAt)) ||
        Date.parse(closeAt) <= Date.now()))
  )
    throw new HabiApiError("INVALID_INPUT");
  return {
    title,
    targetRole: role,
    minResponses,
    closesAt: closeAt === null ? null : new Date(closeAt).toISOString(),
    tokenCount,
  };
}

export async function assertCulturePulseActivationReady(db) {
  const tenant = await db.collection("tenants").findOne({
    id: SYSTEM_TENANT,
    tenantId: SYSTEM_TENANT,
    status: "active",
  });
  if (!tenant) throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
  const policy = evaluatePolicyReferences({
    controllerPolicyId: tenant.controllerPolicyId,
    retentionPolicyId: tenant.retentionPolicyId,
  });
  const instrument = resolvePolicyReference(
    "culture-instrument",
    "kidex-culture-pulse-v1",
  );
  if (!policy.activationReady)
    throw new HabiApiError("POLICY_CONFIGURATION_REQUIRED");
  if (instrument.status !== "approved")
    throw new HabiApiError("INSTRUMENT_APPROVAL_REQUIRED");
  return {
    controllerPolicyId: tenant.controllerPolicyId,
    retentionPolicyId: tenant.retentionPolicyId,
  };
}

function newToken() {
  return randomBytes(32).toString("base64url");
}

function thresholdSummary(launch) {
  const suppressed = launch.responseCount < launch.minResponses;
  const averages = Object.fromEntries(
    CULTURE_PULSE_DIMS.map(({ key }) => [
      key,
      suppressed
        ? null
        : Number((launch.dimensionSums[key] / launch.responseCount).toFixed(2)),
    ]),
  );
  const positiveValues = CULTURE_PULSE_DIMS.map(({ key }) =>
    key === "pressure" ? 6 - averages[key] : averages[key],
  );
  const cultureIndex = suppressed
    ? null
    : Number(
        (
          positiveValues.reduce((sum, value) => sum + value, 0) /
          positiveValues.length
        ).toFixed(2),
      );
  return {
    id: launch.id,
    revision: launch.revision,
    title: launch.title,
    targetRole: launch.targetRole,
    status: launch.status,
    opensAt: launch.opensAt,
    closesAt: launch.closesAt,
    minResponses: launch.minResponses,
    responseCount: suppressed ? null : launch.responseCount,
    suppressed,
    cultureIndex,
    dimensions: CULTURE_PULSE_DIMS.map(({ key, label }) => ({
      key,
      label,
      average: averages[key],
    })),
  };
}

export async function listCulturePulses(db) {
  await assertCulturePulseActivationReady(db);
  const launches = await db
    .collection("habi_kidex_culture_pulses")
    .find({ tenantId: SYSTEM_TENANT })
    .sort({ opensAt: -1, id: -1 })
    .limit(100)
    .toArray();
  return { items: launches.map(thresholdSummary) };
}

async function insertTokens(db, launch, count, now, session) {
  const links = [];
  const records = [];
  const expiresAt = new Date(
    now.getTime() + TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  );
  for (let index = 0; index < count; index += 1) {
    const token = newToken();
    const record = {
      // Only a one-way token digest is stored; the raw capability is returned once.
      _id: sha256(token),
      launchId: launch.id,
      createdAt: now.toISOString(),
      expiresAt,
      consumedAt: null,
      redemptionKeyHash: null,
      redemptionDigest: null,
    };
    validateContractDocument("habi_kidex_culture_pulse_tokens", record);
    records.push(record);
    links.push({ id: randomUUID(), token });
  }
  if (records.length)
    await db
      .collection("habi_kidex_culture_pulse_tokens")
      .insertMany(records, session ? { session } : undefined);
  return links;
}

export async function createCulturePulse({
  db,
  client,
  identityHash,
  input,
  now = new Date(),
}) {
  const { retentionPolicyId } = await assertCulturePulseActivationReady(db);
  const normalized = normalizeCultureLaunchInput(input);
  const id = randomUUID();
  const at = now.toISOString();
  const launch = {
    _id: id,
    id,
    tenantId: SYSTEM_TENANT,
    schemaVersion: 1,
    revision: 1,
    retentionPolicyId,
    title: normalized.title,
    targetRole: normalized.targetRole,
    status: "active",
    minResponses: normalized.minResponses,
    responseCount: 0,
    dimensionSums: Object.fromEntries(
      CULTURE_PULSE_DIMS.map(({ key }) => [key, 0]),
    ),
    opensAt: at,
    closesAt: normalized.closesAt,
    createdAt: at,
    updatedAt: at,
    createdByIdentityHash: identityHash,
    closedAt: null,
    closedByIdentityHash: null,
  };
  validateContractDocument("habi_kidex_culture_pulses", launch);
  const session = client.startSession();
  let links;
  try {
    // Launch and invitations commit together, so no visible launch can lack links.
    await session.withTransaction(
      async () => {
        await db
          .collection("habi_kidex_culture_pulses")
          .insertOne(launch, { session });
        links = await insertTokens(
          db,
          launch,
          normalized.tokenCount,
          now,
          session,
        );
      },
      {
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
        readPreference: "primary",
      },
    );
  } finally {
    await session.endSession();
  }
  return {
    item: thresholdSummary(launch),
    links,
    tokenTtlDays: TOKEN_TTL_DAYS,
  };
}

export async function issueCulturePulseLinks({
  db,
  launchId,
  tokenCount,
  now = new Date(),
}) {
  await assertCulturePulseActivationReady(db);
  if (
    typeof launchId !== "string" ||
    !Number.isSafeInteger(tokenCount) ||
    tokenCount < 1 ||
    tokenCount > 100
  )
    throw new HabiApiError("INVALID_INPUT");
  const launch = await db.collection("habi_kidex_culture_pulses").findOne({
    id: launchId,
    tenantId: SYSTEM_TENANT,
    status: "active",
  });
  if (!launch) throw new HabiApiError("NOT_FOUND");
  const links = await insertTokens(db, launch, tokenCount, now);
  return { links, tokenTtlDays: TOKEN_TTL_DAYS };
}

export async function closeCulturePulse({
  db,
  identityHash,
  launchId,
  expectedRevision,
  now = new Date(),
}) {
  if (
    typeof launchId !== "string" ||
    !Number.isSafeInteger(expectedRevision) ||
    expectedRevision < 1
  )
    throw new HabiApiError("INVALID_INPUT");
  const at = now.toISOString();
  const updated = await db.collection("habi_kidex_culture_pulses").updateOne(
    {
      id: launchId,
      tenantId: SYSTEM_TENANT,
      status: "active",
      revision: expectedRevision,
    },
    {
      $set: {
        status: "closed",
        closedAt: at,
        closedByIdentityHash: identityHash,
        updatedAt: at,
        revision: expectedRevision + 1,
      },
    },
  );
  if (updated.modifiedCount !== 1) {
    const current = await db
      .collection("habi_kidex_culture_pulses")
      .findOne({ id: launchId, tenantId: SYSTEM_TENANT });
    throw new HabiApiError(current ? "REVISION_CONFLICT" : "NOT_FOUND");
  }
  return thresholdSummary(
    await db
      .collection("habi_kidex_culture_pulses")
      .findOne({ id: launchId, tenantId: SYSTEM_TENANT }),
  );
}

async function resolveToken({ db, token, now, session }) {
  if (typeof token !== "string" || !TOKEN_PATTERN.test(token))
    throw new HabiApiError("NOT_FOUND");
  const tokenHash = sha256(token);
  const invitation = await db
    .collection("habi_kidex_culture_pulse_tokens")
    .findOne({ _id: tokenHash }, session ? { session } : undefined);
  if (!invitation || invitation.expiresAt <= now)
    throw new HabiApiError("NOT_FOUND");
  const launch = await db.collection("habi_kidex_culture_pulses").findOne(
    {
      id: invitation.launchId,
      tenantId: SYSTEM_TENANT,
      status: "active",
      $or: [{ closesAt: null }, { closesAt: { $gt: now.toISOString() } }],
    },
    session ? { session } : undefined,
  );
  if (!launch) throw new HabiApiError("NOT_FOUND");
  return { invitation, launch, tokenHash };
}

export async function readCulturePulse({ db, token, now = new Date() }) {
  await assertCulturePulseActivationReady(db);
  const { launch, invitation } = await resolveToken({ db, token, now });
  if (invitation.consumedAt !== null)
    throw new HabiApiError("IDEMPOTENCY_CONFLICT");
  return {
    title: launch.title,
    targetRole: launch.targetRole,
    closesAt: launch.closesAt,
    questions: CULTURE_PULSE_DIMS.map(({ key, label }, index) => ({
      key,
      label,
      order: index + 1,
      prompt: culturePrompt(key, launch.targetRole),
    })),
    responseScale: [1, 2, 3, 4, 5].map((value) => ({
      value,
      label: [
        "Egyáltalán nem értek egyet",
        "Inkább nem értek egyet",
        "Részben értek egyet",
        "Többnyire egyetértek",
        "Teljesen egyetértek",
      ][value - 1],
    })),
  };
}

function culturePrompt(key, role) {
  const prompts = {
    athlete: {
      trust: "Bízhatok a sportkörnyezetem felnőtt szereplőiben.",
      belonging:
        "Akkor is a közösséghez tartozom, amikor nehéz helyzet adódik.",
      enjoyment: "Ebben a közegben több örömöt élek át, mint feszültséget.",
      voice: "A fiatalokat meghallgatják, amikor elmondják a véleményüket.",
      safety: "Érzelmileg és társas szempontból biztonságban érzem magam.",
      adultBehavior:
        "A felnőttek többnyire nyugodtan és tisztelettel viselkednek.",
      communication: "A kommunikáció egyértelmű, nem megszégyenítő.",
      pressure: "Ebben a közegben túl nagy nyomást érzek.",
    },
    caregiver: {
      trust:
        "Bízom abban, hogy a felnőttek méltányosan támogatják a gyerekeket.",
      belonging:
        "A gyermekem akkor is a közösséghez tartozónak érezheti magát, ha nehézsége van.",
      enjoyment:
        "A sportolás több örömet jelent a gyermekeknek, mint feszültséget.",
      voice:
        "A családokat és a gyermekeket meghallgatják, amikor megszólalnak.",
      safety:
        "Ez a közeg érzelmi és társas szempontból biztonságos a gyermekeknek.",
      adultBehavior:
        "A felnőttek többnyire nyugodtan és tisztelettel viselkednek.",
      communication: "A kommunikáció egyértelmű, nem megszégyenítő.",
      pressure: "Ebben a közegben túl nagy nyomás nehezedik a gyermekekre.",
    },
    staff: {
      trust:
        "A felnőttek cselekedetei bizalmat építenek a gyermekek és családjaik felé.",
      belonging:
        "A gyermekek akkor is a közösség részei, ha nem érnek el sikert.",
      enjoyment:
        "A közeg védi az örömteli részvételt a túlzott eredménykényszertől.",
      voice:
        "A gyermekeknek és családjaiknak valódi lehetőségük van a véleményükre.",
      safety: "Ez a közeg védi a gyermekek érzelmi és társas biztonságát.",
      adultBehavior: "A felnőttek nyugodt, tiszteletteljes mintát mutatnak.",
      communication:
        "A kommunikáció elég egyértelmű ahhoz, hogy a gyermekek támogatást kapjanak.",
      pressure: "Ez a közeg néha túl nagy nyomást helyez a gyermekekre.",
    },
  };
  return prompts[role][key];
}

export async function submitCulturePulse({
  client,
  db,
  token,
  idempotencyKey,
  inputAnswers,
  now = new Date(),
}) {
  await assertCulturePulseActivationReady(db);
  if (
    typeof idempotencyKey !== "string" ||
    !/^[A-Za-z0-9_-]{16,128}$/.test(idempotencyKey)
  )
    throw new HabiApiError("INVALID_INPUT");
  const answers = normalizeCultureAnswers(inputAnswers);
  const tokenHash = sha256(
    typeof token === "string" && TOKEN_PATTERN.test(token)
      ? token
      : "invalid-token",
  );
  const requestKeyHash = sha256(idempotencyKey);
  const digest = answerDigest(answers);
  const at = now.toISOString();
  const session = client.startSession();
  try {
    let replayed = false;
    // The token consumption and aggregate increment are atomic. No answer document
    // is written, so retries cannot produce a response-level history.
    await session.withTransaction(
      async () => {
        const {
          invitation,
          launch,
          tokenHash: resolvedTokenHash,
        } = await resolveToken({ db, token, now, session });
        if (invitation.consumedAt !== null) {
          if (
            invitation.redemptionKeyHash !== requestKeyHash ||
            invitation.redemptionDigest !== digest
          )
            throw new HabiApiError("IDEMPOTENCY_CONFLICT");
          replayed = true;
          return;
        }
        const consumed = await db
          .collection("habi_kidex_culture_pulse_tokens")
          .updateOne(
            { _id: resolvedTokenHash, consumedAt: null },
            {
              $set: {
                consumedAt: at,
                redemptionKeyHash: requestKeyHash,
                redemptionDigest: digest,
              },
            },
            { session },
          );
        if (consumed.modifiedCount !== 1)
          throw new HabiApiError("IDEMPOTENCY_CONFLICT");
        const increment = Object.fromEntries(
          CULTURE_PULSE_DIMS.map(({ key }) => [
            `dimensionSums.${key}`,
            answers[key],
          ]),
        );
        const updated = await db
          .collection("habi_kidex_culture_pulses")
          .findOneAndUpdate(
            {
              id: launch.id,
              tenantId: SYSTEM_TENANT,
              revision: launch.revision,
              status: "active",
            },
            {
              $inc: { responseCount: 1, revision: 1, ...increment },
              $set: { updatedAt: at },
            },
            { session, returnDocument: "after" },
          );
        if (!updated) throw new HabiApiError("REVISION_CONFLICT");
      },
      {
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
        readPreference: "primary",
      },
    );
    return { accepted: true, replayed };
  } finally {
    await session.endSession();
  }
}

export async function createCultureLaunchDocument({
  identityHash,
  tenantId = SYSTEM_TENANT,
  retentionPolicyId,
  input,
  now = new Date(),
}) {
  const normalized = normalizeCultureLaunchInput(input);
  const id = randomUUID();
  const at = now.toISOString();
  const launch = {
    _id: id,
    id,
    tenantId,
    schemaVersion: 1,
    revision: 1,
    retentionPolicyId,
    title: normalized.title,
    targetRole: normalized.targetRole,
    status: "active",
    minResponses: normalized.minResponses,
    responseCount: 0,
    dimensionSums: Object.fromEntries(
      CULTURE_PULSE_DIMS.map(({ key }) => [key, 0]),
    ),
    opensAt: at,
    closesAt: normalized.closesAt,
    createdAt: at,
    updatedAt: at,
    createdByIdentityHash: identityHash,
    closedAt: null,
    closedByIdentityHash: null,
  };
  validateContractDocument("habi_kidex_culture_pulses", launch);
  return launch;
}
