# Habigoal production system audit and completion plan

**Audit date:** 2026-12-02 (Europe/Budapest)  
**Scope:** Production configuration and public reachability; Habi and KIDEX application architecture; backend workflows and persisted contracts; role UX; business rules; privacy/retention operations; worker/runtime; release workflow; documentation and issue tracking.  
**Method:** Source, contract, documentation, issue-board, deployment metadata and public GET inspection. No test suites or mutations to production user data were performed. This is a source/operations audit, not a penetration test, legal opinion, or real-user task study.  
**Decision rule:** The audit is a delivery baseline, not a new release gate. New findings go into maintenance triage (Now / Next / Later) and do not reset unrelated work. Stop only for an active privacy, access-control, data-loss, or production-availability incident.

## Executive state

Habigoal is serving production at `habigoal.com`; the latest observed Vercel deployment was READY and the public home, `/api/health`, and `/api/ready` routes returned HTTP 200. The production project contains the named SSO, Atlas, tenant, worker and session configuration. The Mac LaunchAgent `com.doneisbetter.habi-worker` was loaded during this audit. These observations establish a reachable deployment and configured dependencies; they do not prove authenticated journeys, backup recovery, operator coverage, or the end-to-end athlete-to-family KIDEX result path.

The repository is clean on `main` and aligned with `origin/main` at the start of this audit. The product is **not feature-complete**: the KIDEX feature board has 23 open items, including 13 partial and 10 not delivered. The Habi board also tracks substantial coach-support, knowledge, privacy, import/export and programme work. Treat those as sequenced product work; the 484-item Project 14 board is not a single launch-blocker list.

At audit time the highest operational concern was that tenant bootstrap references policy documents explicitly marked as drafts. The KIDEX expired-assignment defect and Superadmin/Conductor status confusion identified in the baseline have since been fixed and released. Remaining confirmed gaps include owner-controlled privacy/operations decisions, legacy conductor identity mappings, full result-journey acceptance, missing player result UI, and runtime/documentation drift.

## Evidence boundaries

- **Observed:** Vercel deployment state/aliases and env-variable names (values were not read); public GET status; loaded local LaunchAgent; local git state; source/contracts/docs; open GitHub issues and labels.
- **Not established:** exact Git commit deployed by the latest Vercel deployment; authenticated role journeys; successful real-data KIDEX assessment; production backup configuration or restore proof; legal approval; continuous worker availability; human usability or assistive-technology outcomes.
- **No tests run:** This report does not ask for a new suite run as a prerequisite. Normal issue delivery may use the narrow operational acceptance needed to ship that issue, without turning routine changes into a recurring full-system test gate.

## Elephant–Goldfish review

This uses the five review passes: system approach, new-reader clarity, design and business-rule choices, consistency after implementation, and production readiness. It was performed in one audit context with fresh reads of primary source and documents; it is **not** an independent Goldfish reviewer or participant usability study. Findings below are evidence-backed and should be treated as the baseline for ongoing delivery.

### 1. System approach

The product model is coherent at the top level: Habi owns daily habit/check-in and support workflows; KIDEX is the professional survey and assessment module; a Habi Superadmin manages system access; a KIDEX Conductor manages surveys and only receives athlete-specific work through an active coach-authorized assignment. Parent and coach result views are intended to be restricted to active relationships and published revisions.

The architecture follows a web/API + MongoDB Atlas + outbound Mac worker pattern. Browser access is session-authenticated, role-scoped API access is separate from Superadmin controls, and migration history is additive. The operational weak point is that the production worker is a single local Mac service, while health/readiness endpoints only establish API reachability. No continuously available second worker, paging/alert ownership, backup recovery record, or documented restore evidence was established here.

### 2. New-reader clarity and persona action review

| Persona | Intended action | Current clarity / mismatch |
| --- | --- | --- |
| Athlete | Build daily routine, submit feedback, complete an assigned KIDEX assessment, understand their own result if product policy allows | Routine UX exists. KIDEX has guided fill workflow, but own-result API intent is not mounted in the player workspace. The athlete's next action and result visibility are unclear. |
| Parent | Support athlete and see permitted published results | Published result surface exists for linked players. Empty states and consent/revision limits need plain-language explanation. |
| Coach | Support athlete, assign a published survey to an eligible Conductor, review relationship-scoped progress and results | Assignment exists, but Conductor labels are opaque identity hashes and the row does not give a clear identity/scope confirmation. Expired assignments can appear active. |
| KIDEX Conductor | Create/edit/review/publish survey; complete only coach-assigned athlete assessment; review and publish result | Role-aware KIDEX navigation is now live. Survey publication and result publication use similar language in one workspace. Assignment eligibility and why work is unavailable need explicit next-step states. |
| Habi Superadmin | Manage Habi system access and separately grant/revoke KIDEX Conductor role | Technically separate roles are correct, but the UI does not make the signed-in user's two statuses and empty SSO selector meaning sufficiently explicit. Superadmin does not automatically grant KIDEX access; this distinction previously confused the owner. |
| KIDEX Conductor reviewing a result | Check evidence/quality, request correction, then publish an exact revision | Review and publication endpoints exist, but independent-review policy and the meaning of score/provenance/consent gates are not fully established. |

### 3. Design and business rules

- **System role versus athlete scope:** The agreed rule is system-wide survey/function administration for Conductors, with athlete data available only through explicit per-athlete assignment created by the active coach. Preserve this distinction in UI and API.
- **Survey versus assessment lifecycle:** Survey drafts move through submission/review/publication; athlete attempts move through assignment, answer, completion, result review and publication. Use distinct labels, progress, and confirmation copy so publishing a survey cannot be confused with publishing a result.
- **Scoring provenance:** Code has a legacy default composite weight (movement 0.5, social 0.3, mental 0.2) and renders `/6`. The versioned registry now records the pinned KIDEX source commit and frozen item wording, which matched the remote source during a direct comparison. Instrument rights/intended-population approval and scoring quality/consent work remain open (#614, #619). The audit cannot establish that the source rights, validity and intended population are approved. Preserve provenance and quality review before broad real-world claims.
- **Consent and visibility:** The contract requires consent/revision checks for parent projections. Open result/consent work means implementation should be reconciled against the exact policy and all endpoints before expanding use. This report does not infer a legal basis from a role or relationship.
- **Capabilities:** Global role/function switches (#612–613) are not delivered. They are an agreed admin function but should be implemented as explicit capability policy, default-deny for disabled features, with UI state matching server enforcement.

### 4. Confirmed findings register

Severity definitions: **P0** active incident or unsafe data/access behavior; **P1** production safety/reliability or core journey defect to resolve in the next delivery slice; **P2** important product/operations gap that can be sequenced after P1; **P3** maintenance/documentation polish. P0 findings were not established by this audit.

| ID | Priority | Finding and evidence | User/operational effect | Delivery disposition |
| --- | --- | --- | --- | --- |
| A01 | P1 | Tenant bootstrap uses `habi-controller-v1-draft` and `habi-retention-v1-draft`; both policy docs say draft and identify unresolved controller, legal basis, child/special-category handling, supplier terms, retention, deletion and backup decisions. | Production can be configured against explicitly unapproved policy references. This is a production governance/real-data onboarding risk, not a claim of legal noncompliance. | Resolve named owner decisions; publish approved versioned policy IDs; update bootstrap so draft policy IDs cannot be activated. Track product/legal decisions separately from code. |
| A02 | P1 | Retention draft says sensitive profile data must not be created without approved basis; automated expiry/deletion, blob deletion, restore reconciliation and Atlas backup settings are not evidenced. | Data can outlive intended retention; deletion could be undone by restore; recovery expectations unknown. | Approve retention schedule, implement idempotent deletion ledger including GridFS/worker/provider data, verify backup settings and restore/re-delete runbook before broad personal-data onboarding. |
| A03 | P1 | Production worker is one Mac LaunchAgent (`com.doneisbetter.habi-worker`); loaded during audit. | Machine, power, network, OS update or operator-session failure interrupts AI/scan jobs; no HA or alert coverage established. | Add worker heartbeat/queue-age alert, named operator and restart/recovery runbook; decide whether to move to durable hosted worker or retain Mac with explicit availability target and backup operator. |
| A04 | Delivered 2026-12-02 | `createCoachKidexAssignment` previously treated past-due rows as active. | A naturally expired assignment could block a coach from reassigning the same survey version. | Migration 026 and expired-state handling are active after the authenticated Admin update. Production deployment, migration receipt and issue closure are recorded on #638 and in the v0.2.2 release record. |
| A05 | Delivered in Production with residual identity dependency | The baseline coach assignment UI exposed a Conductor identity-hash prefix. | Coaches could not confidently identify the selected recipient. | v0.2.3 now derives a readable label only from a unique active verified SSO display name, fails closed for missing/duplicate names, and confirms athlete, exact survey version, Conductor and expiry before create. Assignment records do not persist display names. Legacy roster aliases and historical revoke-actor names remain blocked on verified issuer/subject mapping in #639. Release receipt: `ed08d9ee532f0c7f5747919ae252500b57b7a1c7`, CI 46901289918, Vercel `dpl_2tPZEZAYtACyzGD5byLerVtN3j34`. |
| A06 | Resolved in Production | Non-Superadmin Conductors lacked a discoverable KIDEX entry. | Valid Conductors could confuse discoverability with missing access. | #640 shipped role-aware GDS navigation and caller-only access state; each API call still enforces server authorization. |
| A07 | Resolved in Production | Survey and assigned-assessment UI previously generated a fresh idempotency key after uncertain responses. | A timeout could create a second logical command or leave the Conductor unsure about saved work. | #641/#642 now preserve the exact body, revision and key, provide a GDS same-command retry and reload authoritative assignment state after reconciliation. |
| A08 | P1 | Result API permits a player own-result projection, but player workspace mounts results only for coach and parent (`workspace.tsx`); contract and UI diverge. | Player cannot access the result flow implied by the API/contract; unclear whether this is intentional child agency or missing access. | Decide own-result scope and age-appropriate presentation; then align contract, endpoint, navigation, consent and UI. |
| A09 | P1 | KIDEX published result, score, consent and review issues #617–622 remain partial; #614 has a source-pinned 12/50 registry and exact wording parity, but usage-rights/intended-population decisions and frozen scoring-parity evidence are open. | Present code path is not a complete governed, visible and explainable assessment-to-family journey. | Close in dependency order: rights/intended-population approval and scoring parity → immutable answer/result derivation → quality/review → publication/consent gates → parent/coach/player projections. |
| A10 | P1 | GitHub KIDEX issue board has 23 open original issues (#611–633): 13 partial and 10 not delivered at this audit update; the conductor-to-family production path #626 is not delivered. | Feature availability and board status are materially behind the desired merged product. | Keep original issues as the KIDEX execution lane; do not mark the module shipped from the survey library, navigation or retry improvements alone. |
| A11 | Resolved in source/runtime config | Local, CI and Vercel Node runtime had diverged. | Divergent runtime behavior could make builds differ. | Node 24 is now aligned across local tooling, CI and Vercel configuration. |
| A12 | Resolved in release workflow | Vercel previously auto-deployed main before exact-SHA CI completed, conflicting with direct-main policy. | Failed builds could be promoted before CI. | Git auto-deploy is disabled for main; `release:production` requires clean exact `origin/main` and successful exact-SHA CI before deployment. |
| A13 | Resolved in Production | GDS packages were pinned to 6.11.x while 6.12.0 was available. | Habi could miss compatible fixes and components. | #643 upgraded GDS, accessibility and compliance packages together to 6.12.0 and reconciled the release metadata. Whole-app GDS adoption remains #574 and related UI issues. |
| A14 | Resolved in Production | The metro/event timeline request had not been checked against the installed package exports. | A request could duplicate an existing component. | #643 reviewed the 6.12 client exports and confirmed no metro/timeline component; the documented request remains evidence-backed. |
| A15 | Resolved in v0.2.3 documentation commit | Baseline current-status, README, release and design docs lagged Production and disagreed on release status. | Operators could mistake an older deployment for current Production or misunderstand shipped limits. | README, current status, requirements, HLD/LLD, user guide, tech stack, changelog, versioned release record, deployment log and verification log now identify v0.2.3 and its exact source/CI/deployment evidence. Historical release records remain intact. |
| A16 | P2 | Open core Habi issues remain across coach safety/support (#582–586), reviewed knowledge (#587–591), contextual decision support (#592–596), privacy workflow/external ledger (#597–603), conditional programmes/source proof (#604–606); related audit issues #573–580 are partial. | Core Habi product outcomes (daily practice supported by coach/parent/AI) remain incomplete beyond current shipped workflows. | Sequence by core Habi value and privacy/safety; keep external/conditional capabilities disabled until ownership, contracts and data flow are approved. |
| A17 | P2 | AI coach documents describe authored safety/pain routing, but also state some pain/illness or unrecognized hopelessness language does not receive a supported route and safety signal is an in-app coach indicator, not an alert to parent. | Product users may overestimate monitoring or emergency coverage; some phrases have no explicit escalation path. | Clarify UI limits and who receives signals; create a maintained escalation/safeguarding process and narrow routing coverage with documented operational ownership. |
| A18 | Partial, release evidence current | The audit baseline lacked exact current deployment/source linkage and complete authenticated role journeys. | Operators cannot infer full signed-in workflow behavior from 200 responses or READY deployment alone. | v0.2.3 records exact source SHA, CI run, READY deployment, aliases and anonymous route results. Authenticated assignment/assessment role journey and queue/worker operating evidence remain outstanding; do not infer them from these public checks. |
| A19 | P2 | Old KIDEX conductor identity mapping/cutover is not evidenced; contract disallows email-only account linkage and requires verified issuer+subject binding. | Existing KIDEX users may be omitted or mapped to the wrong Habi identity if migration is improvised. | Provide a reviewed explicit identity binding/import ledger, dry-run report and reversible grant migration; do not auto-map by email. |
| A20 | P2 | Survey author and result reviewer/publisher can be the same Conductor in the current workflow; no independent-review requirement was established. | If governance expects separation of duties, current workflow does not enforce it. | Product owner sets policy; if required, enforce independent reviewer identity in API and UI. Do not assume it is required from the phrase “review and publish first.” |
| A21 | P2 | Parent/coach publication and consent contract is more specific than the visible issue delivery status; endpoint paths and UI need one field-by-field scope reconciliation. | A correct UI relationship may still expose stale or overbroad projection if route logic drifts. | Reconcile every result endpoint, role membership, publication revision, consent snapshot and private field against contract; document the allowed projection. |
| A22 | Partial, refreshed for v0.2.3 | The baseline guide lacked the new readable assignment recipient, expiry and confirmation behavior. | Users need clear next actions for normal and blocked states. | The user guide now documents the v0.2.3 coach assignment behavior. Player-result decision, full review/publication comprehension, and legacy identity reconciliation remain open; keep those instructions synchronized with their delivery issues. |
| A23 | P3 | The 2026-12-01 EGM persona review explicitly was a one-context cold read, not independent review or participant study. | Findings are useful static evidence but do not claim independent comprehension validation. | Use the EGM register as baseline; any later fresh-context or field observation is optional product learning, not a prerequisite imposed on unrelated delivery. |

### Delivery follow-up · 2026-12-02

The audit baseline above preserves what was observed before the v0.2.3 release. Since then, Superadmin/Conductor status (#631), Production assignment expiry (#638), readable unique verified-SSO assignment labels and confirmations (#632/#633), and documentation synchronization (A15) are delivered. The exact v0.2.3 source, CI and Production receipt is recorded in its release section below. The athlete-to-family authenticated workflow, legacy roster aliases and historical revoke-actor names remain gated by #626 and #639.

## Completion plan

This plan is the stable production baseline. Work can proceed continuously; newly discovered issues are added and triaged without restarting completed phases. Suggested ordering is dependency-based, with parallel implementation only where artifacts/contracts are independent.

### Phase 0 — Set the operating baseline (Now)

1. Keep one dated production status record. Capture production project/domain, READY deployment ID, source commit where available, runtime, applied migrations, worker health/queue age, policy IDs, and outstanding user-visible limitations. Never claim authenticated flow from anonymous HTTP status.
2. Resolve the named operations owner and approved availability/alert thresholds for worker heartbeat/queue age and failed job backlog (#636); add a recovery owner and escalation path.
3. Resolve controller/processor, legal basis, child notice, special-category data, provider contracts/region, retention and backup decisions with the responsible owner (#646). Replace draft tenant identifiers only after approved documents exist. This is a decision workstream, not a reason to block unrelated code delivery.
4. Check Atlas backup settings and define owner-approved recovery point/time objectives (#635); document restore and deletion-ledger reconciliation. Keep a safe production rollback: revert app deployment, preserve additive schema/data and do not delete assessment history.
5. ~~Resolve Node 22 versus Node 24 and direct-main CI/deploy ordering while honoring the no-PR delivery rule.~~ #637 aligned Node 24, exact-SHA CI, explicit alias assignment and production endpoint verification.

### Phase 1 — Close operational defects and clarify access (Next)

1. ~~Apply migration 026 through the authenticated admin flow to activate assignment expiry (A04, #638).~~ Completed in Production on 2026-12-02; history is retained and expiry permits safe reissue.
2. Replace hashed Conductor labels with a safe roster identity and confirmation of athlete + survey revision + recipient + expiry (A05).
3. ~~Add non-Superadmin Conductor navigation and make Superadmin/Conductor status and empty states explicit (A06).~~ Delivered in Production by #640. Remaining grant-panel status and empty-state refinements are covered by #631/#633.
4. ~~Make KIDEX mutations recoverable after timeouts using stable idempotency keys and receipt/state reconciliation (A07).~~ Delivered in Production by #641/#642.
5. Publish the exact role permissions, route map, worker operations and recovery steps in user/operator docs (A15, A22).

### Phase 2 — Complete the KIDEX professional workflow (Soon)

Follow the existing issue graph, not title order alone:

1. **Authority and identity:** #611, #631; add safe explicit migration of original KIDEX Conductor identities (A19). Preserve global Conductor authority without athlete access.
2. **Existing instruments:** #614; record source, version, rights, intended population, wording and scoring provenance. Resolve any rights/quality/consent conditions before new publication.
3. **Author and publish surveys:** #615–616; distinguish draft, submitted, reviewed, published and retired states; immutable version after publication.
4. **Coach assignment:** #632–633 plus A04/A05; bind an active coach, athlete, Conductor, exact survey version, expiry and revoke reason. Expiry must not prevent renewal.
5. **Assessment capture and recovery:** #617–618; one-item-at-a-time UX, save/resume, interruption, correction history and timeout recovery. Define offline/network state and accessible focus/announcement behavior.
6. **Scoring, quality and result governance:** #619–621; immutable result revision, version-bound scoring, evidence completeness, quality flags, consent snapshot, review decision and publication rule. Decide whether review must be independent.
7. **Result audiences:** #620, #622; parent/coach only see exact active published revision under current membership and consent. Decide and implement the athlete's own result UI consistently with the API/contract.
8. **Operational acceptance:** #625–626; update docs/runbook and record the conductor→coach assignment→assessment→review→parent/coach projection as release evidence when delivered. Acceptance should be scoped to that changed workflow and not become a whole-system stop gate.
9. **Later capability expansion:** #612–613 global capability registry/console; #623 AI context; #624 anonymous culture pulse; #627–630 remaining imported KIDEX workflows. Keep each disabled until its own data, consent, accessibility and operator conditions are addressed.

### Phase 3 — Habi core outcomes and governed data operations (Next, sequenced by user value)

- Finish partial foundation/record correction/cancellation scope (#573–580).
- Deliver coach support, feedback, safeguarding and derived-evidence invalidation (#582–586, #604–606). Make stale AI/plans visible as stale after source changes.
- Deliver reviewed knowledge activation/discovery and provenance-aware coach/player answers (#587–591).
- Deliver contextual charts, response planning, recommendations, PDF source explanation and import/export (#592–596), each based on approved GDS components and explicit data contracts.
- Implement privacy request intake, export, erasure, restore reconciliation, external knowledge ledger/worker/UI (#597–603). Gate activation on the approved retention/controller policy and provider/data-flow decisions.
- Keep conditional programmes/external imports disabled until their source, owner, consent, fallback, deletion and operating model are documented (#601–606 as applicable).

### Phase 4 — GDS and maintenance loop (Continuous)

- Use [General Design System issue #81](https://github.com/sovereignsquad/general-design-system/issues/81) as the exclusive UI/UX implementation standard. GDS 6.12.0 packages and the verified component gap request are delivered by #643. Keep accessibility, keyboard behavior, responsive states, loading/empty/error/retry states and reduced-motion behavior in each remaining UI issue's scope; whole-app adoption remains in #574 and related frontend issues.
- Refresh `docs/gds/habigoal-gds-gap-request.md` when GDS changes. Keep requests only for verified missing capabilities with Habi use cases, API/state contract, responsive behavior and accessibility acceptance. The metro/event timeline remains an evidenced gap in 6.12.0.
- Maintain a rolling triage with **Now / Next / Later** and product-area owners. New findings are assigned once; they do not reset completed work. Reserve maintenance time for dependency/security/runtime refresh, retention/deletion operations, worker uptime and docs drift.
- Keep release notes versioned and factual. Use SemVer deliberately: 0.x means pre-1.0; patch for compatible fixes, minor for additive product functionality, major only for an intentional breaking contract. Record deployment ID/source SHA and migration/policy state with each production release.

## Current execution order summary

1. Policy/data safety and production ownership decisions; runtime/deploy workflow alignment.
2. KIDEX assignment expiry, identity clarity, navigation and timeout recovery.
3. KIDEX instrument provenance, survey authoring, assignments, assessment capture, scoring/review/publication, family/athlete views.
4. Habi coach/knowledge/privacy work by value and dependency; hold external/conditional capabilities until governed.
5. Continuous GDS adoption, operations and documentation maintenance (#574, #547, #549, #551 and remaining product UI issues).

## External standards and source records

- General Design System quality and structure: [issue #81](https://github.com/sovereignsquad/general-design-system/issues/81).
- Elephant–Goldfish review method: [Review](https://egm.dev/skills/egm-review/) and [workflow](https://egm.dev/workflow/).
- Repository status and issue source: `docs/current-status.md`, GitHub Project 14, Habi issues #573–633, KIDEX source repository issue import labels, `docs/contracts/kidex-integration-v1.md` and `.json`.


## Delivery update · v0.2.3 · 2026-12-02

The coach assignment-recipient/expiry slice identified in the recommended order is now released. Exact source SHA `ed08d9ee532f0c7f5747919ae252500b57b7a1c7` passed CI 46901289918; Vercel deployment `dpl_2tPZEZAYtACyzGD5byLerVtN3j34` is READY with all three production aliases, health/readiness 200, and anonymous KIDEX access 401. The coach UI confirms athlete, Conductor, survey version and expiry before create and confirms before revoke. GitHub Release v0.2.3 is published. This release does not close the end-to-end athlete-to-family acceptance, owner policy, Atlas recovery, worker operator, or verified legacy identity mapping gates. Project issues #632/#633 remain partial until their remaining acceptance evidence exists. No local test suites or Production user-data mutations were performed.

## Delivery update · v0.2.4 deployed source · 2026-12-02

Capability registry/console implementation for #612/#613 is committed to `main` and deployed from `2ecb889e3ce984f5b97175cf887551214fdc3046`. Exact-SHA CI [46913032024](https://github.com/moldovancsaba/habi/actions/runs/46913032024) and guarded Production deployment `dpl_5aNws6CBA216jjsB5VYZWEMG1TLV` passed. Migration 027 was initiated from Admin but returned a generic preparation failure after the authenticated owner session expired; no applied migration ledger/checksum was verified. Therefore the registry/console is not claimed active, the KIDEX capability values are not claimed enabled, and both issues stay partial. The app preserves established Habi paths and fails closed on KIDEX routes without registry rows. The v0.2.4 tag and GitHub Release remain pending verified migration and authenticated console acceptance. Follow-up source/docs commit `7ba9db61ffa5cc9fa5514a14e6f1f09699df179e` passed CI [46916047026](https://github.com/moldovancsaba/habi/actions/runs/46916047026). No athlete, survey, attempt, answer or result data was changed; no local test suites were run.


### GDS maintenance follow-up · 2026-12-02

After the audit checkpoint, the official GDS repository guide and all three npm packages report 6.13.0. Habi source previously pinned all three packages at 6.12.0 while `gds-adoption.json` still incorrectly said 6.11.0. v0.2.6 was released to Production from exact source `fa0a7e591a96591e658a39db8e8a72515705f929`, aligning the packages and manifest to 6.13.0. The packed 6.13.0 client declarations still expose no timeline/metro component; the existing maintainer request remains. This follow-up does not close #574, remove the legacy 62-finding full scan, or establish whole-app accessibility compliance.


### GDS role-switcher migration · 2026-12-02

Habi v0.2.7 (`61eafc5eabcb857468fd318d4551d4204ef20d61`) replaces the main workspace role/membership native select with the official GDS Select and an associated hidden label. Production health/readiness and anonymous KIDEX authorization were verified by the guarded release. This is a narrow GDS adoption increment; #574 remains partial pending remaining legacy surfaces and full representative-shell accessibility acceptance.


### GDS workspace actions follow-up · 2026-12-02

Habi v0.2.8 (`91cbc9bf2ffd302057a54efc9923ea5d00836b32`) migrates the workspace sign-out control to GDS `SemanticButton` with the official `logout` action. The prior v0.2.7 slice migrated the role switcher to GDS `Select`. Both retain existing server authority. Remaining legacy screens/custom CSS and full representative-shell accessibility acceptance keep #574 partial.
