import { migration as stableTimelineOrder } from "./022-stable-timeline-order.mjs";
import { migration as kidexConductorGrants } from "./023-kidex-conductor-grants.mjs";
import { migration as kidexSurveyTemplates } from "./024-kidex-survey-templates.mjs";
import { migration as kidexAssignmentsAndAttempts } from "./025-kidex-assignments-and-attempts.mjs";
import { migration as kidexAssignmentExpiration } from "./026-kidex-assignment-expiration.mjs";
import { migration as kidexCapabilities } from "./027-kidex-capabilities.mjs";
import { migration as kidexCulturePulse } from "./028-kidex-culture-pulse.mjs";
import { migration as kidexResultQualitySnapshots } from "./029-kidex-result-quality-snapshots.mjs";
import { migration as kidexResultLifecycleEvents } from "./030-kidex-result-lifecycle-events.mjs";
import { migration as kidexReliabilityAlerts } from "./031-kidex-reliability-alerts.mjs";
import { migration as idempotencyPatchMethod } from "./032-idempotency-patch-method.mjs";
import { migration as workerServiceHeartbeats } from "./033-worker-service-heartbeats.mjs";
import { migration as recordCorrectionLineage } from "./021-record-correction-lineage.mjs";
import { migration as durableAssessmentAttempts } from "./020-durable-assessment-attempts.mjs";
import { migrationChecksums } from "./checksums.mjs";
import { migration as initialSchema } from "./001-initial-schema.mjs";
import { migration as authTransactions } from "./002-auth-transactions.mjs";
import { migration as sessionSsoCredentials } from "./003-session-sso-credentials.mjs";
import { migration as checkinSessionRevision } from "./004-checkin-result-session-revision.mjs";
import { migration as interpretationReviews } from "./005-interpretation-reviews.mjs";
import { migration as coachMaterials } from "./006-coach-materials.mjs";
import { migration as publicationUniqueness } from "./007-publication-uniqueness.mjs";
import { migration as uploadChunks } from "./008-upload-chunks.mjs";
import { migration as workerClaimIdempotency } from "./009-worker-claim-idempotency.mjs";
import { migration as ssoBrowserOwnerSessions } from "./010-sso-browser-owner-sessions.mjs";
import { migration as roleInvitations } from "./011-role-invitations.mjs";
import { migration as playerDisplayNames } from "./012-player-display-names.mjs";
import { migration as roleRequests } from "./013-role-requests.mjs";
import { migration as experienceDrafts } from "./014-experience-drafts.mjs";
import { migration as monthlyReflections } from "./015-monthly-reflections.mjs";
import { migration as ssoOwnerSessionDisplayName } from "./016-sso-owner-session-display-name.mjs";
import { migration as playerContinuityDrafts } from "./017-player-continuity-drafts.mjs";

import { migration as contextualAiCoach } from "./018-contextual-ai-coach.mjs";

import { migration as coachMessageUnderstanding } from "./019-coach-message-understanding.mjs";

const MIGRATIONS = [
  initialSchema,
  authTransactions,
  sessionSsoCredentials,
  checkinSessionRevision,
  interpretationReviews,
  coachMaterials,
  publicationUniqueness,
  uploadChunks,
  workerClaimIdempotency,
  ssoBrowserOwnerSessions,
  roleInvitations,
  playerDisplayNames,
  roleRequests,
  experienceDrafts,
  monthlyReflections,
  ssoOwnerSessionDisplayName,
  playerContinuityDrafts,
  contextualAiCoach,
  coachMessageUnderstanding,
  durableAssessmentAttempts,
  recordCorrectionLineage,
  stableTimelineOrder,
  kidexConductorGrants,
  kidexSurveyTemplates,
  kidexAssignmentsAndAttempts,
  kidexAssignmentExpiration,
  kidexCapabilities,
  kidexCulturePulse,
  kidexResultQualitySnapshots,
  kidexResultLifecycleEvents,
  kidexReliabilityAlerts,
  idempotencyPatchMethod,
  workerServiceHeartbeats,
];

/** @param {string[] | null} migrationIds */
export async function runMigrations(db, now = new Date(), migrationIds = null) {
  const ledger = db.collection("_habi_migrations");
  const applied = [];
  const migrations = migrationIds
    ? MIGRATIONS.filter(({ id }) => migrationIds.includes(id))
    : MIGRATIONS;

  if (
    migrationIds &&
    (new Set(migrationIds).size !== migrationIds.length ||
      migrations.length !== migrationIds.length)
  ) {
    throw new Error("MIGRATION_SELECTION_INVALID");
  }

  for (const migration of migrations) {
    const checksum = migrationChecksums[migration.id]?.checksum;
    if (!checksum) throw new Error("MIGRATION_CHECKSUM_MISSING");
    const prior = await ledger.findOne({ _id: migration.id });
    if (prior) {
      if (prior.checksum !== checksum) {
        throw new Error("MIGRATION_CHECKSUM_MISMATCH");
      }
      continue;
    }

    await migration.up(db);
    try {
      await ledger.insertOne({
        _id: migration.id,
        checksum,
        appliedAt: now.toISOString(),
        schemaVersion: 1,
      });
      applied.push(migration.id);
    } catch (error) {
      if (error?.code !== 11000) throw error;
      const concurrentRecord = await ledger.findOne({ _id: migration.id });
      if (!concurrentRecord) throw error;
    }
  }

  return Object.freeze({ applied, current: migrations.at(-1)?.id ?? null });
}

export function migrationList() {
  return Object.freeze(MIGRATIONS.map(({ id }) => id));
}
