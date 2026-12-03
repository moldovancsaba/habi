# KIDEX Conductor operations

**Reviewed:** 2026-12-03

**Production source:** Habi v0.2.52, `79be2a1409bc66428afedc370314df14d7d78445` (Admin update reported complete; exact receipts 029–031 are not shown in the UI)
**Runtime:** [habigoal.com](https://habigoal.com)  
**UI standard:** [General Design System issue 81](https://github.com/sovereignsquad/general-design-system/issues/81)  
**Source of truth:** [current Production status](../current-status.md), [KIDEX integration contract](../contracts/kidex-integration-v1.md), and the code/contracts linked from the [LLD](../design/low-level-design.md).

## Product boundary

Habi owns the daily athlete routine, habit tracking and child feedback. KIDEX is the professional assessment module inside Habi. Its Conductor is a system-wide survey and function administrator. Superadmin is a separate Habi identity/permission administrator. Neither role alone grants athlete data access.

## Persona responsibilities

| Persona | May do | Must not infer |
| --- | --- | --- |
| Child/athlete | Use Habi daily routines and feedback. | A KIDEX assessment or result page is available; athlete result UI is not delivered. |
| Parent | Read linked Habi information and KIDEX results after authorized publication. | A draft, in-review attempt or unpublished result is family-visible. |
| Coach | Use assigned Habi player workspace; authorize or revoke a Conductor assessment assignment for an athlete and survey. | System-wide survey editing or completing a Conductor attempt. |
| KIDEX Conductor | Administer survey drafts and global role/function switches; complete an assessment only after a coach-authorized per-athlete assignment; review and publish eligible results. | Athlete data access from the system-wide role or a function switch. |
| Habi Superadmin | Administer Habi/Conductor grants and account access. | Automatic KIDEX Conductor privileges or athlete scope. |

There are no group/team capability overrides. Role/function settings apply globally to the role.

## Production state and safe activation sequence

All KIDEX capabilities are disabled in Production. Survey authoring, assignments, attempt capture, result lifecycle and reliability review code have shipped, but capability and policy gates prevent operational activation. Admin reported the v0.2.51 idempotent update complete and preserved existing policy references; its UI does not display exact `_habi_migrations` checksum receipts for 029–031. The capability list loaded 15 rows. The user confirmed enabling `conductor.kidex_surveys`, but Production v0.2.52 rejected its `PATCH` idempotency receipt with MongoDB validation error 121, leaving the flag off. v0.2.53 adds checksummed migration 032 to expand the strict idempotency validator to the current contract. Deploy v0.2.53, run the Admin database update, read the capability registry, then retry only if the flag remains false at the expected revision. The user has already confirmed this specific global survey-authoring change. Do not activate athlete/parent/coach data functions until their owner and legal gates are approved.

The original Rapid 12 and Full 50 content is immutable and digest-pinned. Their governance registry currently records all four gates as `unverified` for each source: usage rights, intended population, consent basis, and frozen scoring parity. Draft copies can be edited. The API rejects review submission and publication with `INSTRUMENT_APPROVAL_REQUIRED` (409) until every gate has evidence reference, approver, timestamp and scope. No rights, legal, clinical, consent or scoring approval is implied by content matching or successful CI.

Before any Production activation or real-player use, the accountable owner must provide:

1. Explicit authorization for each global KIDEX capability to be enabled and its intended role.
2. Approved rights, population, consent and scoring-parity evidence for each original instrument to be published.
3. Approved controller and retention policies, named approver and covered scope.
4. Atlas backup configuration and approved recovery point/recovery time objectives.
5. Named worker operator, alert destination and alert thresholds.
6. Legacy KIDEX roster mapped to verified Habi SSO issuer and subject pairs.
7. A separately authorized safe fixture/acceptance procedure for the complete Conductor-to-parent/coach result path.

Do not invent or infer these values. No existing athlete data is needed to exercise a synthetic workflow, but do not use a real athlete as a test fixture.

## Access and survey workflow

1. The Conductor signs in through Habi SSO and opens the KIDEX survey library. A disabled feature returns an explicit `CAPABILITY_DISABLED` state and a GDS link to capability settings; the link navigates only and does not change settings.
2. The Conductor creates a custom survey or clones Rapid 12/Full 50 as a draft. The source version/digest must stay attached when the draft is edited.
3. An original sourced instrument remains blocked from review submission and publication until all four instrument governance gates are approved with evidence. Editing the draft does not grant approval.
4. A published survey version is immutable. The active coach selects the athlete, published survey version, authorized Conductor and expiry when assigning an assessment. The assignment can be revoked; existing attempts/history are retained.
5. The assigned Conductor completes one item at a time. Progress and answers are server-saved and revision-fenced. Resume the exact attempt after reload. A completed attempt enters pending review.
6. The Conductor reviews an eligible completed result and records a bounded rationale. Publication is a separate action; it requires an approved consent snapshot and eligible quality. Published results can be withdrawn with a recorded reason. Withdrawal removes them immediately from parent/coach projections.

The above runtime workflow is present in Habi source. Production feature switches remain off, so the complete signed-in workflow is not yet available for operational use.

## Error recovery

| State/code | Operator action |
| --- | --- |
| `AUTHENTICATION_REQUIRED` | Sign in again through Habi SSO; do not retry an old session token. |
| `ACCESS_DENIED` | Check the active Conductor grant. Athlete-specific actions also require a current coach-authorized assignment. |
| `CAPABILITY_DISABLED` | Stop the operation. Ask the accountable owner to authorize the global role/function switch; navigation does not activate it. |
| `INSTRUMENT_APPROVAL_REQUIRED` | Keep the survey as a draft. Obtain and record all required evidence; do not bypass by clearing source metadata. |
| `CONSENT_REQUIRED` | Do not publish the athlete result. Obtain approved consent basis and capture it through the authorized product flow. |
| `QUALITY_REVIEW_REQUIRED` | Do not publish. Resolve the visible quality blockers and review the exact result revision. |
| `REVISION_CONFLICT` | Reload the latest survey/attempt and inspect the server state before repeating an action. |
| Network timeout or unknown save result | Reconcile the current server revision/attempt first. Retry only with the same idempotency key while the prior outcome is unresolved. Never create a second attempt to work around an uncertain response. |
| `DEPENDENCY_UNAVAILABLE` | Preserve the draft/attempt, record request ID and deployment ID, and retry after the dependency recovers. Do not copy child answers into support logs. |

## Privacy and observability

Record request ID, release/deployment ID, actor identity hash, resource ID, state transition and stable error code. Do not put child answers, free text, raw email, SSO credentials, tokens or secrets in logs or support comments. Parents/coaches only receive published results allowed by their current link/tenant scope and consent policy. A Conductor system grant is not athlete authorization.

## Rollback and recovery

For an application regression, deploy/alias the last known READY source using the guarded release procedure in [deployment documentation](../deployment.md). Do not reverse database history or delete survey/attempt/result records. Disable only the affected KIDEX capability after an authorized owner decision. Reconcile unresolved idempotency receipts before retrying. Habi daily routines remain independently available. Database restore execution must follow the approved Atlas backup and recovery policy; those settings/RPO/RTO have not been supplied, so this runbook does not define values or claim restore readiness.

## Explicitly unavailable legacy KIDEX scopes

The Culture Pulse compatibility source for #624 adds anonymous one-use links and aggregate-only summaries, but it remains unavailable until the controller/retention policies and instrument governance record are approved and the global capability is explicitly enabled. The KIDEX-aware AI Coach context (#623) also remains unavailable while its capability is off. Parent improvement-plan delivery (#627), longitudinal development timeline (#628), Conductor reliability alerts (#629), and guided reassessment (#630) remain backlog. Never distribute Culture Pulse links before its approval gates are satisfied; do not identify a respondent or attach a result to an athlete.

## Documentation freshness checklist

Before a release, update the release version, exact source SHA, CI run, deployment ID, alias/health results and changed limitations in the README, current-status, deployment, verification, release notes, requirements, architecture, HLD, LLD and this runbook. Confirm each claimed workflow exists in the tagged source and is actually enabled in Production. Check that the GDS package baseline and canonical issue 81 link are current. Keep source implementation, Production configuration and owner approvals as three separate facts.

## Result lifecycle history and withdrawal · Production v0.2.50

Migration 030 provisions the immutable `habi_kidex_result_events` collection with a unique result/revision key. Completion, review decision, publication and withdrawal are appended in the same transaction as the attempt projection and general audit record. Conductors can inspect the event timeline for their assigned attempt. Review and withdrawal rationale are limited to 1,000 characters and remain visible only through the private Conductor attempt API. Publish identifies the `parents_and_coaches` audience and remains blocked until consent and quality gates pass. Withdrawal remains available to the original Conductor with the active system review capability even after assignment expiry/revocation, so an already-published result can be removed; the mutation response does not require the assignment to remain active. Runtime KIDEX attempt routes require exact checksummed migrations 029 and 030 and fail closed until both collections/ledger records are present. Exact-SHA remote CI passed; no local test suite was run. Production activation and result routes remain unavailable pending Admin migration receipts and owner policy approvals.

## Reliability review · source v0.2.51 (Production pending)

The Conductor reliability endpoint projects warning/blocking reason codes from the immutable quality snapshot and binds acknowledgement to its digest, source revision and detector version. Acknowledgement uses an idempotency key and writes a bounded resolution note plus audit record; it never changes answers, scores or quality. Migration 031 provisions its strict store. Migration 032 aligns the shared idempotency validator with its current HTTP method contract, including `PATCH`. Only the assigned Conductor with the active review capability can read or acknowledge alerts. The temporal-shift rule is explicitly unavailable and disabled until an approved versioned policy defines metric, window, threshold and missing-history behavior. This is an application release; migrations 029–032 and all prior attempt migrations must be confirmed before the affected endpoints are available.
