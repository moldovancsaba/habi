import { randomBytes } from "node:crypto";
import { HabiApiError } from "../api/error-response.mjs";
import { runIdempotentCommand } from "../database/idempotent-command.mjs";
import { validateContractDocument } from "../database/contract-validation.mjs";
import {
  createKidexSurveyDraft,
  digestKidexSurveyContent,
  normalizeKidexSurveyContent,
} from "../kidex/survey-content.mjs";
import { listKidexInstruments } from "../kidex/instruments.mjs";

const COLLECTION = "habi_kidex_survey_templates";
const HASH = /^[a-f0-9]{64}$/;
const ID = /^[a-f0-9]{48}$/;

function invalid() {
  throw new HabiApiError("INVALID_INPUT");
}

function requireIdempotencyKey(request) {
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(key)) invalid();
  return key;
}

function requireExpectedRevision(value) {
  if (!Number.isSafeInteger(value) || value < 1) invalid();
}

function dto(template, includeContent = false) {
  const latest = template.publishedVersions.at(-1) ?? null;
  return {
    id: template.id,
    revision: template.revision,
    status: template.status,
    createdAt: template.createdAt,
    updatedAt: template.updatedAt,
    submittedAt: template.submittedAt,
    itemCount:
      template.draft?.items.length ?? latest?.content.items.length ?? 0,
    sectionCount:
      template.draft?.sections.length ?? latest?.content.sections.length ?? 0,
    title: template.draft?.title ?? latest?.content.title ?? "KIDEX kérdőív",
    description:
      template.draft?.description ?? latest?.content.description ?? "",
    sourceInstrumentRef:
      template.draft?.sourceInstrumentRef ??
      latest?.content.sourceInstrumentRef ??
      null,
    scoringModelRef:
      template.draft?.scoringModelRef ??
      latest?.content.scoringModelRef ??
      null,
    publishedVersions: template.publishedVersions.map((version) => ({
      version: version.version,
      digest: version.digest,
      createdAt: version.createdAt,
      publishedAt: version.publishedAt,
      publishedByIdentityHash: version.publishedByIdentityHash,
      ...(includeContent ? { content: version.content } : {}),
    })),
    ...(includeContent ? { draft: template.draft } : {}),
  };
}

async function retentionPolicyId(db) {
  const tenant = await db
    .collection("tenants")
    .findOne(
      { id: "habi", tenantId: "habi", status: "active" },
      { projection: { retentionPolicyId: 1 } },
    );
  if (!tenant?.retentionPolicyId)
    throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
  return tenant.retentionPolicyId;
}

async function recordAudit(
  db,
  { identityHash, id, revision, requestId, action, at, session },
) {
  const retention = await retentionPolicyId(db);
  const audit = {
    id: randomBytes(24).toString("hex"),
    tenantId: "habi",
    schemaVersion: 2,
    revision: 1,
    createdAt: at,
    updatedAt: at,
    retentionPolicyId: retention,
    actorOrClientId: identityHash,
    action,
    resourceRef: { id, revision },
    requestId,
    outcome: "allowed",
    occurredAt: at,
  };
  validateContractDocument("audit", audit);
  await db.collection("audit").insertOne(audit, { session });
}

function buildDocument({ id, content, identityHash, at }) {
  const document = {
    _id: id,
    id,
    tenantId: "habi",
    ownerScope: "system",
    createdByIdentityHash: identityHash,
    updatedByIdentityHash: identityHash,
    revision: 1,
    status: "draft",
    draft: content,
    publishedVersions: [],
    submittedAt: null,
    submittedByIdentityHash: null,
    createdAt: at,
    updatedAt: at,
  };
  validateContractDocument(COLLECTION, document);
  return document;
}

export async function listKidexSurveyLibrary({ db }) {
  const templates = await db
    .collection(COLLECTION)
    .find({ tenantId: "habi" })
    .sort({ updatedAt: -1, id: -1 })
    .limit(100)
    .toArray();
  return {
    instruments: listKidexInstruments(),
    templates: templates.map((template) => dto(template)),
  };
}

export async function readKidexSurvey({ db, id }) {
  if (!ID.test(id ?? "")) throw new HabiApiError("NOT_FOUND");
  const template = await db
    .collection(COLLECTION)
    .findOne({ tenantId: "habi", id });
  if (!template) throw new HabiApiError("NOT_FOUND");
  return dto(template, true);
}

async function mutate({
  request,
  client,
  db,
  identityHash,
  requestId,
  id,
  action,
  now = new Date(),
}) {
  if (!HASH.test(identityHash ?? "")) throw new HabiApiError("ACCESS_DENIED");
  const key = requireIdempotencyKey(request);
  let input;
  try {
    input = await request.json();
  } catch {
    invalid();
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) invalid();
  const tenantPolicy = await retentionPolicyId(db);
  const timestamp = now.toISOString();
  const path = new URL(request.url).pathname;
  const receipt = await runIdempotentCommand({
    client,
    db,
    tenantId: "habi",
    retentionPolicyId: tenantPolicy,
    actorOrClientId: identityHash,
    actorRole: "kidex_conductor",
    method: request.method,
    path,
    key,
    body: input,
    now: () => now,
    async execute({ db: tx, session }) {
      const templates = tx.collection(COLLECTION);
      let resourceId = id;
      let resourceRevision = 1;

      if (action === "create") {
        const allowed = [
          "instrumentId",
          "title",
          "description",
          "sourceTemplateId",
          "sourceTemplateVersion",
        ];
        if (Object.keys(input).some((field) => !allowed.includes(field)))
          invalid();
        if (
          (input.sourceTemplateId === undefined) !==
          (input.sourceTemplateVersion === undefined)
        )
          invalid();
        let content;
        if (input.sourceTemplateId !== undefined) {
          if (
            !ID.test(input.sourceTemplateId) ||
            !Number.isSafeInteger(input.sourceTemplateVersion) ||
            input.sourceTemplateVersion < 1
          )
            invalid();
          const sourceTemplate = await templates.findOne(
            { tenantId: "habi", id: input.sourceTemplateId },
            { session },
          );
          const sourceVersion = sourceTemplate?.publishedVersions.find(
            (version) => version.version === input.sourceTemplateVersion,
          );
          if (!sourceVersion) throw new HabiApiError("NOT_FOUND");
          content = {
            ...sourceVersion.content,
            title:
              typeof input.title === "string" && input.title.trim()
                ? input.title.trim()
                : `${sourceVersion.content.title} – másolat`,
            description:
              typeof input.description === "string"
                ? input.description.trim()
                : sourceVersion.content.description,
          };
        } else {
          if (
            (input.instrumentId !== undefined &&
              input.instrumentId !== null &&
              !["kidex-rapid", "kidex-full"].includes(input.instrumentId)) ||
            (input.title !== undefined && typeof input.title !== "string") ||
            (input.description !== undefined &&
              typeof input.description !== "string")
          )
            invalid();
          content = createKidexSurveyDraft(input);
        }
        content = normalizeKidexSurveyContent(content);
        resourceId = randomBytes(24).toString("hex");
        const document = buildDocument({
          id: resourceId,
          content,
          identityHash,
          at: timestamp,
        });
        await templates.insertOne(document, { session });
        await recordAudit(tx, {
          identityHash,
          id: resourceId,
          revision: 1,
          requestId,
          action: "kidex.survey.create",
          at: timestamp,
          session,
        });
        return { status: 201, resultRef: { id: resourceId, revision: 1 } };
      }

      if (!ID.test(id ?? "")) throw new HabiApiError("NOT_FOUND");
      if (action === "update") {
        if (
          Object.keys(input).sort().join(",") !== "content,expectedRevision" ||
          !Number.isSafeInteger(input.expectedRevision) ||
          !input.content ||
          typeof input.content !== "object" ||
          Array.isArray(input.content)
        )
          invalid();
        requireExpectedRevision(input.expectedRevision);
        const prior = await templates.findOne(
          { tenantId: "habi", id },
          { session },
        );
        if (!prior || prior.status === "retired")
          throw new HabiApiError("NOT_FOUND");
        if (
          prior.revision !== input.expectedRevision ||
          prior.status === "in_review"
        )
          throw new HabiApiError("REVISION_CONFLICT");
        if (!prior.draft && !prior.publishedVersions.at(-1)?.content)
          throw new HabiApiError("REVISION_CONFLICT");
        const priorSource = prior.draft?.sourceInstrumentRef;
        const nextSource = input.content.sourceInstrumentRef;
        if (
          priorSource &&
          nextSource !== null &&
          nextSource !== undefined &&
          (nextSource?.instrumentId !== priorSource.instrumentId ||
            nextSource?.version !== priorSource.version ||
            nextSource?.commit !== priorSource.commit ||
            nextSource?.digest !== priorSource.digest)
        )
          invalid();
        const content = normalizeKidexSurveyContent({
          ...input.content,
          ...(priorSource && !nextSource
            ? { sourceInstrumentRef: priorSource }
            : {}),
        });
        resourceRevision = prior.revision + 1;
        const changed = await templates.updateOne(
          {
            tenantId: "habi",
            id,
            revision: prior.revision,
            status: prior.status,
          },
          {
            $set: {
              draft: content,
              status: "draft",
              submittedAt: null,
              submittedByIdentityHash: null,
              updatedByIdentityHash: identityHash,
              updatedAt: timestamp,
            },
            $inc: { revision: 1 },
          },
          { session },
        );
        if (changed.modifiedCount !== 1)
          throw new HabiApiError("REVISION_CONFLICT");
        await recordAudit(tx, {
          identityHash,
          id,
          revision: resourceRevision,
          requestId,
          action: "kidex.survey.update",
          at: timestamp,
          session,
        });
        return { status: 200, resultRef: { id, revision: resourceRevision } };
      }

      if (Object.keys(input).sort().join(",") !== "expectedRevision") invalid();
      requireExpectedRevision(input.expectedRevision);
      const prior = await templates.findOne(
        { tenantId: "habi", id },
        { session },
      );
      if (!prior) throw new HabiApiError("NOT_FOUND");
      if (prior.revision !== input.expectedRevision)
        throw new HabiApiError("REVISION_CONFLICT");

      if (action === "submit") {
        if (prior.status !== "draft" || !prior.draft)
          throw new HabiApiError("REVISION_CONFLICT");
        normalizeKidexSurveyContent(prior.draft, { publish: true });
        resourceRevision = prior.revision + 1;
        await templates.updateOne(
          { tenantId: "habi", id, revision: prior.revision, status: "draft" },
          {
            $set: {
              status: "in_review",
              submittedAt: timestamp,
              submittedByIdentityHash: identityHash,
              updatedByIdentityHash: identityHash,
              updatedAt: timestamp,
            },
            $inc: { revision: 1 },
          },
          { session },
        );
      } else if (action === "publish") {
        if (prior.status !== "in_review" || !prior.draft)
          throw new HabiApiError("REVISION_CONFLICT");
        const content = normalizeKidexSurveyContent(prior.draft, {
          publish: true,
        });
        const publishedVersion = {
          version: (prior.publishedVersions.at(-1)?.version ?? 0) + 1,
          digest: digestKidexSurveyContent(content),
          content,
          createdAt: timestamp,
          publishedAt: timestamp,
          publishedByIdentityHash: identityHash,
        };
        resourceRevision = prior.revision + 1;
        await templates.updateOne(
          {
            tenantId: "habi",
            id,
            revision: prior.revision,
            status: "in_review",
          },
          {
            $set: {
              status: "published",
              draft: null,
              submittedAt: null,
              submittedByIdentityHash: null,
              updatedByIdentityHash: identityHash,
              updatedAt: timestamp,
            },
            $push: { publishedVersions: publishedVersion },
            $inc: { revision: 1 },
          },
          { session },
        );
      } else if (action === "retire") {
        if (prior.status === "retired")
          throw new HabiApiError("REVISION_CONFLICT");
        resourceRevision = prior.revision + 1;
        await templates.updateOne(
          {
            tenantId: "habi",
            id,
            revision: prior.revision,
            status: prior.status,
          },
          {
            $set: {
              status: "retired",
              draft: null,
              submittedAt: null,
              submittedByIdentityHash: null,
              updatedByIdentityHash: identityHash,
              updatedAt: timestamp,
            },
            $inc: { revision: 1 },
          },
          { session },
        );
      } else invalid();

      await recordAudit(tx, {
        identityHash,
        id,
        revision: resourceRevision,
        requestId,
        action: `kidex.survey.${action}`,
        at: timestamp,
        session,
      });
      return { status: 200, resultRef: { id, revision: resourceRevision } };
    },
  });
  const templateId = receipt.resultRef?.id ?? id;
  if (!templateId) throw new HabiApiError("DEPENDENCY_UNAVAILABLE");
  return {
    status: receipt.status,
    item: await readKidexSurvey({ db, id: templateId }),
    replayed: receipt.replayed,
  };
}

export function createKidexSurvey({
  request,
  client,
  db,
  identityHash,
  requestId,
  now = new Date(),
}) {
  return mutate({
    request,
    client,
    db,
    identityHash,
    requestId,
    action: "create",
    now,
  });
}

export function updateKidexSurvey({
  request,
  client,
  db,
  identityHash,
  requestId,
  id,
  now = new Date(),
}) {
  return mutate({
    request,
    client,
    db,
    identityHash,
    requestId,
    id,
    action: "update",
    now,
  });
}

export function submitKidexSurvey({
  request,
  client,
  db,
  identityHash,
  requestId,
  id,
  now = new Date(),
}) {
  return mutate({
    request,
    client,
    db,
    identityHash,
    requestId,
    id,
    action: "submit",
    now,
  });
}

export function publishKidexSurvey({
  request,
  client,
  db,
  identityHash,
  requestId,
  id,
  now = new Date(),
}) {
  return mutate({
    request,
    client,
    db,
    identityHash,
    requestId,
    id,
    action: "publish",
    now,
  });
}

export function retireKidexSurvey({
  request,
  client,
  db,
  identityHash,
  requestId,
  id,
  now = new Date(),
}) {
  return mutate({
    request,
    client,
    db,
    identityHash,
    requestId,
    id,
    action: "retire",
    now,
  });
}
