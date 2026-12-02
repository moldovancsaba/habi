# Habi / KIDEX low-level design (LLD)

**Version:** Production v0.2.45 (`749ca4bbf62136a46e089da608e45b8468bb4a2d`)
**Reviewed:** 2026-12-02  
**Implementation:** `src/lib/kidex`, `src/lib/workflows/kidex-*`, `src/app/api/kidex`, `src/app/api/v1/players/[playerId]/kidex-*`, `src/app/kidex-surveys.tsx`, `src/app/coach-kidex-assignments.tsx`, `src/app/kidex-results.tsx`.

## Application/API boundary

All browser requests are same-origin. Mutations use the route's authentication/CSRF/origin guard, strict request validation, per-operation timeout, idempotency key and expected revision where the record is mutable. Responses use allowlisted DTOs; Mongo documents and secrets are never returned directly.

| Operation                              | Route                                                                                                           | Authority and effect                                                                                                                                                                                                                                                                                                                                                          |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| List/create survey library             | `GET/POST /api/kidex/surveys`                                                                                   | Active Conductor grant; returns instrument catalog and own survey summaries; creates a validated draft.                                                                                                                                                                                                                                                                       |
| Read/update/retire survey              | `GET/PATCH/DELETE /api/kidex/surveys/{id}`                                                                      | Active Conductor grant; draft revision CAS; retirement preserves published history.                                                                                                                                                                                                                                                                                           |
| Submit/publish survey                  | `POST /api/kidex/surveys/{id}/submit`, `POST /api/kidex/surveys/{id}/publish`                                   | Active Conductor; review transition and immutable published version/digest.                                                                                                                                                                                                                                                                                                   |
| List Conductor assignments             | `GET /api/kidex/assignments`                                                                                    | Active Conductor grant and current SSO identity; returns only exact assignments bound to that identity.                                                                                                                                                                                                                                                                       |
| Start/resume attempt                   | `POST /api/kidex/assignments/{id}/attempts`                                                                     | Conductor grant + exact active unexpired assignment; pins published survey version.                                                                                                                                                                                                                                                                                           |
| Save answer/complete                   | `POST /api/kidex/attempts/{id}/answers`, `POST /api/kidex/attempts/{id}/complete`                               | Exact assigned Conductor and active assignment; item validation; durable answer state; completion enters review state.                                                                                                                                                                                                                                                        |
| Read/review/publish result             | `GET /api/kidex/attempts/{id}`, `POST /api/kidex/attempts/{id}/review`, `POST /api/kidex/attempts/{id}/publish` | Exact assigned Conductor; review and publication are distinct revisioned transitions.                                                                                                                                                                                                                                                                                         |
| Coach assignment choices/create/revoke | `GET/POST /api/v1/players/{playerId}/kidex-assignments`, `DELETE .../{id}`                                      | Active coach for the selected athlete; binds one Conductor and published template version; default expiry is 90 days and the maximum is 180 days; the coach UI confirms the exact athlete, Conductor, survey version and expiry before creation and confirms before revocation. Readable labels come only from unique active verified SSO names and are derived at read time. |
| Parent/coach results                   | `GET /api/v1/players/{playerId}/kidex-results`                                                                  | Parent link or coach tenant/athlete scope plus publication/consent policy; published result projection only. Player UI is not wired.                                                                                                                                                                                                                                          |
| Conductor grant admin                  | `GET/POST /api/admin/kidex-conductors`, `DELETE /api/admin/kidex-conductors/{identityHash}`                     | Session-bound Habi Superadmin only; active verified SSO account target; self-revocation denied and audited.                                                                                                                                                                                                                                                                   |
| KIDEX access status                    | `GET /api/kidex/access`                                                                                         | Current SSO identity only; returns Conductor grant boolean and its own Habi admin permission level, no child or survey fields.                                                                                                                                                                                                                                                |

Canonical API JSON schemas and operation dispositions remain in `contracts/api.json`, `contracts/schemas.json`, `contracts/api-operation-dispositions.json` and `contracts/runtime-manifest.json`. Update manifests and coverage if a route or method changes.

## Mutation recovery in the Conductor UI

Survey and assigned-assessment writes keep the canonical JSON body and one idempotency key for each logical command. If the browser times out or loses the response, the GDS error state offers a retry of the same path, method, body, expected revision and key. A different command is blocked while the prior outcome is unknown. A terminal client error clears that pending command; transient or network failures retain it. On assessment retry success, the assignment list reloads from persisted server state so the Conductor resumes the exact current attempt. The server receipt and its actor/tenant/route/body binding remain authoritative; UI retry does not broaden access or change a revision.

## Global capability registry and operator flow

Migration `027-kidex-capabilities` creates a strict, checksummed `habi_kidex_capabilities` collection with 15 allowlisted `(role,functionId)` rows. Existing Habi functions default enabled; new KIDEX functions default disabled. Migration is additive/idempotent and uses `$setOnInsert`, so reruns do not reset operator state. The Conductor-only `GET /api/v1/conductor/capabilities` returns role/function, enabled state, row revision, timestamp and a safe actor label. `PATCH /api/v1/conductor/capabilities/{role}/{functionId}` validates the allowlist and expected revision; same-origin JSON, SSO session, active conductor grant and `Idempotency-Key` are required. Setting update, audit event and idempotency receipt commit in one majority transaction. Expired receipts are removed in the transaction before reuse; stale revisions return conflict. The GDS console shows loading, unavailable, conflict/reconciliation, confirmation and success states, and clearly says changes apply system-wide.

The shared authorized Habi route boundary maps player check-in, AI and routine operations; parent observations/AI; and coach workspace/AI to the relevant capability. KIDEX survey/assessment/result routes check their dedicated capability at their handler boundaries. Worker context retrieval and completion re-resolve the requester and recheck AI Coach capability, preventing already-queued work from bypassing a disable. A disabled feature returns `CAPABILITY_DISABLED` (403); unavailable KIDEX registry returns dependency unavailable (503). Existing Habi defaults remain available during pre-migration rollout. The capability registry does not alter memberships, grant child access, or create group overrides.

## Tenant policy bootstrap

`POST /api/admin/bootstrap` is same-origin and session-bound to an authorized Habi admin. It validates the exact tenant request, reads existing tenant state, and resolves controller/retention IDs in `src/lib/policies/registry.mjs`. For a missing tenant, either unresolved or non-approved entry returns `POLICY_CONFIGURATION_REQUIRED` (409) before migration/tenant writes. An existing tenant is never assigned new policy IDs by this operation. Successful existing-tenant calls can report `policyReferences.activationReady=false` without changing those references. See [policy registry and gate](../policies/registry.md) for immutable approval/recovery rules.

## Persistence and version rules

| Migration                            | Store                                                     | Purpose                                                                                               |
| ------------------------------------ | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `023-kidex-conductor-grants`         | `habi_kidex_conductor_grants`                             | Identity-bound system grants, status/revision and audit-safe authority.                               |
| `024-kidex-survey-templates`         | `habi_kidex_survey_templates`                             | Drafts and immutable published survey versions.                                                       |
| `025-kidex-assignments-and-attempts` | `habi_kidex_conductor_assignments`, `habi_kidex_attempts` | Narrow coach assignments, answer snapshots, review and published result state.                        |
| `026-kidex-assignment-expiration`    | `habi_kidex_conductor_assignments`                        | Allows explicit expired state while retaining prior assignments and the active-only uniqueness index. |
| `027-kidex-capabilities`             | `habi_kidex_capabilities`                                 | Seeds the global role/function allowlist with preserve-Habi/disable-new-KIDEX defaults.               |

All migrations are additive and checksum-recorded in `_habi_migrations`. Do not reverse by dropping collections. Survey published content is pinned by version and digest. Attempt snapshots pin assignment, survey version and scoring reference. Mutable commands require current revision; a conflict returns a stable conflict response and does not overwrite the concurrent record.

## State and invariants

- Survey: `draft → in_review → published → retired`; published versions are immutable. Changes to a published survey produce a new draft/version.
- Attempt: `started → completed`; answers are saved incrementally and completion creates a private result awaiting review. Existing stored `interrupted`/`abandoned` compatibility states do not imply a screen action unless provided in the UI.
- Result review: `pending_review → approved | rejected | needs_revision`; publication is a separate `unpublished → published` transition after approval. Rejection/revision requests do not publish.
- Assignment: active until expiry or coach revocation. Expired records remain in history and do not block a fresh assignment for the same instrument version. Both the system grant and an active, unexpired assignment are checked for every athlete-specific operation. Revocation does not erase attempts/results.
- Access: Superadmin ≠ Conductor; Conductor ≠ athlete assignment; email is not identity proof; opaque IDs do not authorize access.
- Result readers: parent/coach receive only current authorized publication revisions. No pending result or answer enters telemetry. Player-facing KIDEX result UI is not implemented in the deployed source.

## Failure, retry and recovery

Authentication failure is 401; authorization denial is 403; scope-safe unavailable resource is 404; stale revision/idempotency conflict is 409; missing migration or dependency is 503. UI reads use bounded timeouts and explicit retry controls. Do not automatically retry ambiguous writes with a fresh idempotency key: refetch canonical state or retry with the same key/body. Expiry/revocation is checked again server-side at read/write/review. Rollback disables the KIDEX path/capability while preserving migration ledgers, audit history, answer snapshots and Habi daily functionality.

## Operational signals and privacy

Audit records include request/actor/resource identifiers, operation, state transition, reason code and time. Exclude free text, answers, tokens, credentials, raw email, culture-pulse respondent identity and child data from telemetry. Investigate by request ID and deployment ID; do not log request bodies. Production migrations are run through the authenticated Habi Admin database update operation after web deployment. Production is on v0.2.45. After a later authenticated Admin update, `GET /api/v1/conductor/capabilities` returned all 15 allowlisted rows at revision 15, confirming registry initialization. The Admin UI does not expose the `_habi_migrations` checksum receipt. All KIDEX settings remain disabled; activating any setting requires owner authorization and the relevant policy/quality gate.

## Verification boundary

Unit and Mongo replica-set tests establish source workflow invariants. Production verification on 2026-12-01 established survey library/editor access, draft archive and an empty assignment queue; the later 2026-12-02 Admin update returned 15 capability rows. These checks did not create an athlete assignment, attempt, answer or result. The v0.2.40 release also migrates unsent-text confirmations to GDS. A full authenticated Production test is tracked by [#626](https://github.com/moldovancsaba/habi/issues/626). This LLD is not acceptance evidence by itself.

## GDS linked-player panel update (v0.2.45)

Coach and parent linked-player overview and timeline UI now uses GDS 6.13.0 `SectionPanel`, `SemanticButton`, and `GdsInline`. This is a presentation-layer change; routes, API contracts, authorization checks, and timeline loading semantics are unchanged. Other local surfaces and authenticated accessibility acceptance remain open under #549/#574.


## KIDEX capability error mapping (v0.2.45)

The KIDEX survey and assignment error mapper now handles `CAPABILITY_DISABLED` explicitly. The response remains a GDS error state and retry control; the copy distinguishes a global function toggle from expired authentication and athlete authorization. No route, contract, setting or persistence behavior changed.


## Capability settings navigation (v0.2.45)

Disabled KIDEX survey and assignment errors expose a GDS settings action linking to `/kidex?view=capabilities`. The link only navigates; it neither changes the capability nor grants athlete data access. Retry and server authorization remain unchanged.
