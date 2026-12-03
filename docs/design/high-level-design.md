# Habi / KIDEX high-level design (HLD)

## Original KIDEX instrument governance

The immutable source manifest and approval registry are separate artifacts. Catalog reads join their status for display; survey creation still snapshots the source manifest digest. Draft authoring is available while publication is blocked. Both review submission and publication call the same server-side validation, which returns `INSTRUMENT_APPROVAL_REQUIRED` (409) unless every governance gate has complete approval metadata. Capability settings remain an independent authorization gate. This prevents either missing owner approvals or a disabled function from being mistaken for the other.

**Version:** Production v0.2.55 (`d1e145ba2b97a4b0b17bd7544385bdd3e54130a4`); exact-SHA CI 47100430895 passed, deployment `dpl_HHCbzzutMN3jRB5Xu7rnH9iCBfdi` READY.
**Reviewed:** 2026-12-03
**Architecture authority:** [system architecture](../architecture.md), [product requirements](../product-requirements.md), [KIDEX contract](../contracts/kidex-integration-v1.md).

## AI Coach KIDEX source adapter · v0.2.47

A szülő/edző AI Coach forrás-aggregátora a már publikált KIDEX eredményt kiegészítő, opcionális forrásként adja hozzá, kizárólag aktív Habi játékos-scope és role-specifikus `kidex_results` capability mellett. Az adatfolyam pontos result/template/instrument verziót és projekciós digestet rögzít; a worker a provider előtt és a válasz mentése előtt újra ellenőrzi a hivatkozásokat. Csak az engedélyezett eredmény-összesítés kerül a modellkérésbe. Nincs nyers válasz, unpublished adat vagy Conductor belső megjegyzés. KIDEX-kapcsoló kikapcsolásakor a KIDEX-forrás hiányzik, a többi engedélyezett Habi-kontextus használható marad. A KIDEX tartalmi jóváhagyás, capability-aktiválás és éles elfogadás külön operatív gate.

## Context

Habi provides everyday routine, habit, feedback and communication workflows. KIDEX adds professional survey authoring and assigned assessment workflows. It is an integrated module in the Habi application, with its own authority and record lifecycle. The legacy Kidex repository remains a source for original feature requirements and content; it is not the runtime or source of Habi's identity authority.

## System context

```mermaid
flowchart LR
  Player[Player / athlete]
  Parent[Parent]
  Coach[Coach]
  Conductor[KIDEX Conductor]
  Superadmin[Habi Superadmin]
  Browser[Habi web UI]
  API[Next.js same-origin API]
  Mongo[(MongoDB Atlas)]
  Worker[Outbound Habi worker]
  AI[Shared hosted AI service]
  GDS[General Design System]

  Player --> Browser
  Parent --> Browser
  Coach --> Browser
  Conductor --> Browser
  Superadmin --> Browser
  Browser --> GDS
  Browser --> API
  API <--> Mongo
  Worker --> API
  Worker --> AI
```

The browser never receives MongoDB or AI provider credentials. All KIDEX UI uses GDS; all authority is enforced server-side. The worker has no direct Atlas connection and does not participate in KIDEX assessment writes. Coach assignment recipient labels are derived from currently active verified SSO identities and never copied to athlete assignment records; an ambiguous or missing label fails closed. Assignment expiry is selectable with a 90-day default and 180-day maximum. The coach must confirm the athlete, Conductor, survey version and expiry before create, and confirm before revocation.

Tenant policy activation is gated by an immutable, version/hash-bound registry. A new tenant requires approved controller and retention policies; the current entries are drafts, so activation fails closed. Existing references are not rewritten. Owner/legal approval is an external prerequisite and is documented in [the policy registry](../policies/registry.md).

Production v0.2.55 applies the same readiness gate to KIDEX child-specific assignment creation, assigned assessment reads/writes, and family/coach/player result reads. A draft, missing or incomplete controller/retention approval returns the existing `POLICY_CONFIGURATION_REQUIRED` response; coach revocation remains available.

## Authority model

- Habi membership roles are `player`, `parent`, and `coach`.
- Habi `superadmin` is an identity-administration capability.
- KIDEX `kidex_conductor` is a separate identity-bound system grant for survey administration.
- A Conductor gets no athlete access from the system grant alone.
- The athlete's active coach creates a narrow assignment binding one tenant, athlete, Conductor, published survey version, expiry and revision.
- The assigned Conductor alone can fill/resume and review/publish that result while both grants remain active.
- Parent/coach read only an authorized published result. The player result UI is not wired in this release; see the requirements register.

## Main runtime journeys

```mermaid
sequenceDiagram
  participant S as Habi Superadmin
  participant C as KIDEX Conductor
  participant H as Habi API
  participant Coach as Active coach
  participant Athlete as Athlete scope
  participant Family as Parent/coach result view
  S->>H: grant Conductor to verified SSO identity
  C->>H: create/edit survey draft
  C->>H: submit, review and publish immutable survey version
  Coach->>H: assign exact survey version and Conductor to athlete
  C->>H: start/resume assigned attempt; save one answer per request
  C->>H: complete attempt → pending review
  C->>H: review result, then publish exact result revision
  Family->>H: request result within link/tenant/consent scope
  H-->>Family: authorized published projection only
```

The survey lifecycle and result lifecycle are independent. Publishing a survey never publishes an athlete result. Revoking or expiring an assignment blocks the next athlete-scoped read/write/review while preserving historical records.

## Production availability boundary

Survey CRUD/versioning, coach assignment, Conductor attempt fill/resume, review/publication and parent/coach result projections are implemented in source. Role-aware Conductor navigation, same-key command recovery, explicit Superadmin/Conductor state and assignment expiry are live in Production. Source v0.2.4 introduced the global 15-setting role/function registry, GDS console and server-side enforcement. The authenticated Admin update on 2026-12-03 completed and preserved existing policy references; the UI does not expose exact `_habi_migrations` checksums 029–032. Migration 032 aligned the deployed strict idempotency validator with its `PATCH` contract. The `conductor.kidex_surveys` and owner-confirmed `coach.kidex_assignments` capabilities are enabled at revision 2. The survey library/draft flow and coach assignment surface are live; no assignment was created. Production v0.2.55 fails closed on child-specific KIDEX assignment, assessment and result operations until controller/retention policy approval; coach assignment revocation remains available. Conductor assessment fill, review/publication, result views and Culture Pulse capabilities remain disabled. Exact evidence is in [current status](../current-status.md), [v0.2.52 release notes](../releases/v0.2.52.md), [v0.2.54](../releases/v0.2.54.md), and [v0.2.55](../releases/v0.2.55.md). Culture Pulse compatibility is implemented but unavailable until its capability and governance are approved. Instrument rights/population approval, imported weekly plans/timeline/reassessment and safe-fixture full signed-in acceptance remain open. Refer to [current status](../current-status.md) for precise evidence.


Assessment history uses bounded cursor pages ordered by creation time and stable ID. The API re-authorizes coach/player scope per page; the GDS coach screen appends older records and offers another page only while older history exists.
## Anonymous Culture Pulse (issue #624)

A system-wide Conductor launch targets one respondent role. It issues opaque one-use invitation links; the browser reads the token from the URL fragment and posts it in JSON. A successful response consumes the token and increments only one launch aggregate in a majority-write MongoDB transaction. An HMAC digest plus idempotency-key hash permits same-request retry without storing raw answers. The Conductor summary suppresses the response count, index and every dimension until the configured minimum is reached. The global capability, controller/retention policy approvals and culture instrument approval all fail closed. No per-athlete result, family projection or AI context is produced.

## KIDEX result lifecycle · Production v0.2.50

The attempt is the current-state projection; immutable `habi_kidex_result_events` records hold completion, review, publication and withdrawal transitions. Every transition uses an expected revision, an idempotency key and a Mongo transaction that updates the attempt, appends the lifecycle event and writes the general audit event atomically. Conductor review and withdrawal rationale are bounded to 1,000 characters. Publication names the parent-and-coach audience and remains blocked unless the result has a valid approved consent snapshot and eligible quality. Withdrawal clears the public projection immediately while preserving the original event history. Migration 030 must be confirmed before these routes are enabled.

## KIDEX result-quality snapshot · Production v0.2.49

Completion now constructs the result projection synchronously from the attempt's pinned published survey and answer set. It stores source attempt revision, immutable instrument digest, scoring-model reference, answer digest, score and quality projection with a canonical SHA-256 digest. The write shares the completion transaction; transaction failure leaves the started attempt retryable with the same idempotency key. Existing snapshots are returned on reads instead of recalculating from mutable current code.

## KIDEX reliability review · source v0.2.51 (Production pending)

Reliability alerts project the snapshot's existing deterministic reason codes to the assigned Conductor. An acknowledgement is bound to the exact snapshot digest, source revision, detector version and code; idempotency and unique indexes prevent duplicate receipts. The alert path cannot change answers or scores. Temporal shift detection remains explicitly unavailable until its policy is approved and versioned.

The rating flow captures explicit confidence through the installed GDS Select and requires it before save. Missing confidence produces no quality projection instead of an inferred value. Observer/session context and evidence remain unavailable, and consent remains null pending approved policy and UX. Publication returns `CONSENT_REQUIRED` or `QUALITY_REVIEW_REQUIRED` as applicable, so no client can publish an incomplete result. This code is not accepted or deployed until its exact-SHA CI and guarded production release evidence is recorded.
