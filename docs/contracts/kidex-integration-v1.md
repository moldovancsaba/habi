# KIDEX in Habigoal: normative integration contract v1

Status: target contract for issues #610–#630. This contract does not claim that KIDEX runtime behavior is already implemented. The machine-readable contract is [kidex-integration-v1.json](kidex-integration-v1.json); review both together. UI and UX work follows only [General Design System issue 81](https://github.com/sovereignsquad/general-design-system/issues/81), including accessibility.

## Product boundary

Habigoal owns daily routines, habit tracking, check-ins and athlete feedback. KIDEX is its professional assessment module: conductors administer versioned instruments, eligible participants complete assigned assessments, results are reviewed before publication, and parents/coaches see only authorized published projections. KIDEX survey usability should follow Habigoal's brief, one-item-at-a-time feedback flow. This contract introduces no route, UI, migration or runtime behavior.

## Roles and authority

The target product roles are `player`, `parent`, `coach` and `kidex_conductor`. The KIDEX Conductor administers shared instruments and the global role/function matrix. That system-wide administrative authority does not grant blanket access to athlete records: every assessment read/write/review still requires an active tenant and athlete scope, current membership and the relevant capability. No group, team or institution override exists in v1.

Current Habi runtime still has only `player`, `parent` and `coach` product memberships. DoneIsBetter's SSO `admin` permission is a separate authentication administration permission. Legacy KIDEX currently has `admin`, `conductor` and `observer`; none is silently promoted or mapped to `kidex_conductor`. Legacy KIDEX `admin` is not the new KIDEX Conductor. The legacy conductor role is assessment practitioner access, and observer is read-oriented. Any migration must explicitly map identity, scope and permissions.

| Action                              | Player                             | Parent                                                | Coach                                       | KIDEX Conductor                            |
| ----------------------------------- | ---------------------------------- | ----------------------------------------------------- | ------------------------------------------- | ------------------------------------------ |
| Daily habits/check-ins              | Own, when enabled                  | Authorized linked-player view                         | Active-tenant workspace                     | No implicit access                         |
| Create/edit survey draft            | No                                 | No                                                    | No                                          | Yes, global instrument scope               |
| Review and publish survey version   | No                                 | No                                                    | No                                          | Yes, after validation/review               |
| Complete an assigned assessment     | Own assigned attempt, when enabled | No, unless explicitly assigned in a later scope       | Authorized assigned athlete scope           | Only explicit active athlete scope         |
| Review/publish athlete result       | No                                 | No                                                    | No in v1                                    | Only exact result revision in active scope |
| Read published athlete result       | Own published projection           | Linked athlete, current consent and exact publication | Active-tenant athlete and exact publication | Explicit active athlete scope              |
| Change global role/function setting | No                                 | No                                                    | No                                          | Yes; role/function only, no group selector |

Existing Habi capabilities retain their deployed availability at migration start. New KIDEX capability rows start disabled until explicitly enabled and released. Capabilities are system-wide role/function pairs with optimistic revision checks.

## Lifecycle and immutable records

Survey templates move `draft → in_review → published → retired`. A conductor may return an in-review template to draft. Publication requires a valid content snapshot, review record, and versioned scoring definition when scoring applies. Published content is immutable; edits create a new draft version. Retirement blocks new attempts but does not rewrite history or invalidate existing attempt provenance.

Attempts move `started → interrupted → started → submitted → derived`, or to `abandoned`. Resume requires the same authorized actor and unchanged tenant, athlete and instrument version. Submission captures an immutable answer snapshot. Result review is separately `pending_review`, `approved`, `rejected` or `needs_revision`. Publication is separately `unpublished`, `published` or `withdrawn`. Publish only an approved exact result revision after active-scope, quality and required-consent gates. Withdrawals preserve history and immediately remove the withdrawn revision from user and AI Coach projections.

IDs are opaque stable identifiers, never authorization. Mutable aggregate writes use positive integer expected revisions and compare-and-set; stale writes return conflict and cannot overwrite a concurrent change. Every derived result records instrument version, attempt, scoring definition and source revision.

## Runtime order, interface states and edge handling

Every implementation follows this order: authenticate the current session → resolve the current role, capability and membership → resolve explicit tenant/athlete scope → load the exact published instrument version → validate idempotency key and expected revision → persist attempt/answer snapshot with audit receipt transactionally → derive a deterministic result against its pinned scoring version → hold for conductor review → publish only the reviewed exact revision → recheck scope, consent and publication when a parent, coach, player or AI Coach reads it. No result or publication is returned from a partially committed write.

GDS consumers expose semantic `loading`, `ready`, `blocked`, `conflict` and `unavailable` states with stable reason codes. Keyboard and assistive technology users receive the same state and action information; color is never the only signal. Survey completion uses one item at a time, explicit progress, save/resume, skipped/unanswered distinctions and a recoverable interruption state. UI implementation remains in downstream GDS-only issues.

Malformed or unknown roles/actions deny by default. Retired instruments block new attempts while preserving old records. A repeated mutation with the same idempotency key and body hash returns its recorded outcome; the same key with a different body conflicts. A stale revision conflicts without overwrite. Missing consent, a failing quality gate or a missing score definition blocks publication. Unsupported locale or unanswered item remains explicitly unanswered; no imputation is permitted. A dependency timeout returns unavailable and the caller reconciles an ambiguous mutation before retry. Culture pulses below the configured anonymity threshold return no launch aggregate or drill-down.

## Instrument and scoring inventory

The source repository inventory is checked against `lib/kidex-schema.ts`: rapid contains 12 items across movement, mental and social sections; full contains 50 items across movement, social and mental sections. Legacy score inputs are 1–6. Preserve identifiers, wording, domain and ordering when importing. This count does not itself authorize reuse of any third-party instrument wording; provenance and usage rights must be recorded before publication.

The legacy default formula weights movement 0.5, social 0.3 and mental 0.2; readiness uses `ski` and the `min` threshold, while aspiration uses `target`. Legacy KIDEX also supports versioned standard and benchmark variants. Each result must name its immutable formula/benchmark version and evidence status. Custom formulas remain explicitly custom and cannot overwrite or be represented as standard. Freeze golden vectors and verify reproducibility before a scoring definition is released. These are compatibility facts, not a medical or validated-outcome claim.

Culture pulse remains a distinct anonymous aggregate workflow: response records contain role and dimension answers but no respondent identity; dimensions are trust, belonging, enjoyment, voice, safety, adult behavior, communication and pressure; audience groups are athlete, caregiver and staff. Legacy minimum response threshold is clamped to 3–30, default 5. Below threshold, suppress launch aggregate and all drill-downs. Never join a response to an account, expose response-level answers or place respondent identity in telemetry. Retain the threshold and suppression behavior during migration.

## Result visibility and AI Coach

Players see only their own published projection. Parents need an active player link, consent where required, and the exact approved publication revision. Coaches need active tenant membership and the athlete in scope, plus the same exact publication revision. Neither role receives private conductor notes, hidden source material or raw evidence unless a separately reviewed grant permits it. The Conductor's system role grants instrument/capability administration only; athlete records stay scoped.

AI Coach can use only currently authorized published result revisions. Recheck capability, scope, membership, consent and publication revision both when context is requested and when asynchronous work executes. Exclude unpublished, withdrawn, superseded or newly unauthorized revisions. Do not send KIDEX answer content to telemetry.

## Runtime and operations

No public API is introduced here. Later API issues own route names, JSON schemas, idempotency and error DTOs. Consumers must distinguish invalid input, not found, access denied, conflict, blocked and unavailable; never report silent empty success. Bound network/database calls. Retry transient reads within a finite budget. Retry mutations only with the same idempotency key and request-body hash; ambiguous writes require status reconciliation, not blind resend.

Audit only request ID, actor/resource IDs, operation, state transition, reason code and time. Exclude answers, free text, credentials, tokens and culture respondent identity. Rollback disables only KIDEX capabilities, preserves submitted answers/results/history and keeps Habigoal daily functions available. Migrations are additive and forward-readable; do not delete data to roll back.

## Current-code reconciliation

| Area                | Habi current code                                                                                     | KIDEX source                                                  | Contract target                                                                                       |
| ------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Product roles       | `player`, `parent`, `coach` in `contracts/policy.json` and session guard                              | `admin`, `conductor`, `observer` in `lib/roles.ts`            | Four target roles above; explicit migration only                                                      |
| Assessment attempts | Durable `assessment_attempts` are currently coach-only in `src/lib/workflows/assessment-attempts.mjs` | Rapid/full assessment record flow and drafts                  | Conductor-managed versioned KIDEX attempts; separate API/implementation issues                        |
| Survey authoring    | No KIDEX survey registry or conductor API                                                             | Rapid/full fixed inventory and anonymous culture launches     | Immutable versioned templates; culture remains anonymous and aggregate-only                           |
| Results             | Habi has source/revision authorization and separate coach assessment content                          | Scoring, quality, consent and family reports                  | Immutable versioned derived result, conductor review, then exact-revision publication                 |
| UI/design system    | Habi uses GDS 6.8.0                                                                                   | KIDEX repo contains local UI adapters and documented GDS gaps | All new KIDEX UI uses only official GDS and meets accessibility; no port of KIDEX local visual system |

The role-count and product-boundary statements in older Habi architecture records describe the existing runtime, not the approved target. They must not be used to deny the new KIDEX Conductor contract or to imply that conductor runtime access already exists. This contract is the target authority; implementation status remains tracked by the delivery board.

## Acceptance and evidence

The paired JSON contract and fixtures define the roles, state transitions, scope, version rules, scoring separation and culture suppression invariants. `tests/kidex-integration-contract.test.mjs` checks those machine-readable invariants. These are contract tests, not evidence that production endpoints, migrations, UI, SSO mapping, or end-to-end flows have shipped. Those require downstream issue-specific runtime and release evidence.
