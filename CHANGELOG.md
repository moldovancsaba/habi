# Habi change and release notes

## Unreleased

No unreleased changes.

## 0.2.57 — 2026-12-13

- Update the MongoDB Node driver from 7.7.0 to 7.9.1. Version 7.7.0 is affected by security issues published after v0.2.56: SRV host validation for `mongodb+srv://` connection strings ([GHSA-qmhq-mh7j-xr7c](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c)), connection reuse after a `timeoutMS` timeout ([GHSA-77w5-j825-v4qm](https://github.com/advisories/GHSA-77w5-j825-v4qm)), OIDC token sharing ([GHSA-c5cf-gf4q-92vj](https://github.com/advisories/GHSA-c5cf-gf4q-92vj)), NUL characters in `PLAIN` credentials, and connection-string values in driver error text. The application sets no `timeoutMS` and uses neither an OIDC callback nor `PLAIN` authentication.
- Pin the driver to `~7.9.1` (patch updates only). Version 7.10.0 is not taken: it adds runtime-environment details to the database handshake and carries no fix this application needs.
- No application code, API contract, request schema or migration change, and no worker change. `npm audit --omit=dev` reports 0 vulnerabilities. Local verification against a localhost replica set: 309 application tests passed with zero skipped, plus API coverage, source content, scoped GDS audit, lint, types and build. Exact-SHA CI [49133487645](https://github.com/moldovancsaba/habi/actions/runs/49133487645) passed for `004679a696017a94ae6b6a60f638822cba6e1afb`; READY Production deployment [`dpl_543x8ppKvQKPEsLgYpwxqsJ6cYxs`](https://vercel.com/narimato/habi/dpl_543x8ppKvQKPEsLgYpwxqsJ6cYxs) serves all three aliases. After the guarded release `/api/health` and `/api/ready` returned 200 and anonymous `/api/kidex/access` returned 401.

## 0.2.56 — 2026-12-03

- Add worker service heartbeat reporting with sequence replay and 120-second clock-skew rejection; expose sanitized freshness and oldest queued-job age to Superadmin only.
- Add checksummed additive migration 033 for heartbeat storage and queue-age indexing. Alerts remain disabled and freshness stays unclassified until an owner-configured threshold is supplied.
- Update the API contract to 2.15.0. Exact-SHA CI [47146479109](https://github.com/moldovancsaba/habi/actions/runs/47146479109) passed for `595da3a0fa7c91b9ba1b245e48bf1d8e1c34eada`; READY Production deployment [`dpl_5dhF1uUwGyFJasumuiRHZihsajYT`](https://vercel.com/narimato/habi/dpl_5dhF1uUwGyFJasumuiRHZihsajYT) serves all three aliases. Admin bootstrap applied migration 033; a worker heartbeat and Superadmin health response confirmed liveness and queue age. No alert threshold or named operator is configured. No local test suites were run; remote CI ran configured checks.


## 0.2.55 — 2026-12-03

- Fail closed across KIDEX athlete-specific access when the tenant's controller or retention policy is missing, draft, or lacks approval metadata. Apply the check to coach assignment creation, Conductor assigned-assessment reads/writes, and family/coach/player result reads.
- Keep coach revocation available so existing access can be removed while policy approval is pending. The capability toggle remains enabled, but affected KIDEX data operations return `POLICY_CONFIGURATION_REQUIRED` until approved policies are registered.
- Show a clear Hungarian policy-approval message in the coach assignment error state.
- Permit the guard bypass only in the explicitly synthetic-only environment (`HG_SYNTHETIC_DATA_ONLY=true`); Production runtime configuration requires this flag to be false.
- No database migration or API schema change. Exact-SHA GitHub CI [47100430895](https://github.com/moldovancsaba/habi/actions/runs/47100430895) passed for `d1e145ba2b97a4b0b17bd7544385bdd3e54130a4`. Guarded Production deployment [`dpl_HHCbzzutMN3jRB5Xu7rnH9iCBfdi`](https://vercel.com/narimato/habi/dpl_HHCbzzutMN3jRB5Xu7rnH9iCBfdi) is READY at `https://habi-ptvdgeb7t-narimato.vercel.app` with all three aliases; health/readiness returned 200 and anonymous KIDEX access returned 401. No local test suites were run; configured remote CI passed.

## 0.2.54 — 2026-12-03

- Correct KIDEX weighted-score precision to match pinned source commit `4f7a88e84db40e1277c41f48d081c0fd539bfe67`: preserve full-precision domain averages and round only the final weighted score to four decimal places. Existing result snapshots remain unchanged.
- Enable `coach.kidex_assignments` globally at revision 2 after explicit owner confirmation; assignments remain limited to the active coach's athlete and one active Conductor/survey, with expiry and revocation. No assignment or assessment data was created.
- Exact-SHA CI [47094518414](https://github.com/moldovancsaba/habi/actions/runs/47094518414) passed for `a7512c87c1dde2bd1498b700081f5af977e3580f`; READY Production deployment [`dpl_cb9rDVWfr6jjmDRXxHZdfoQn8Y95`](https://vercel.com/narimato/habi/dpl_cb9rDVWfr6jjmDRXxHZdfoQn8Y95) serves all aliases. Health/readiness returned 200; anonymous KIDEX access returned 401.
- No migration or API contract change. No local test suites were run; remote CI ran configured checks. Frozen scoring vectors, publication approvals and full persona acceptance remain open.

## 0.2.53 — 2026-12-03

- Fix Production KIDEX capability writes: the current API contract already allowed `PATCH`, but the deployed strict MongoDB idempotency validator still allowed only `POST`, `PUT` and `DELETE`, causing MongoDB validation error 121 and rolling back the capability update.
- Add checksummed additive migration 032 to apply the current idempotency validator with `PATCH` support, preserving all prior receipts and indexes.
- Align the published contract snapshot and API contract version 2.14.0.
- Exact-SHA CI [47088338056](https://github.com/moldovancsaba/habi/actions/runs/47088338056) passed for `7e4e5c4f5a14e10b6bd0447bcb727b820a72d34d`; READY Production deployment [`dpl_9GnRQt4sfWXkmhGbBYTptk7Py7dm`](https://vercel.com/narimato/habi/dpl_9GnRQt4sfWXkmhGbBYTptk7Py7dm) serves the three Habi aliases. `/api/health` and `/api/ready` returned 200; anonymous KIDEX access returned 401.
- The authenticated Admin update applied migration 032 and preserved tenant policy references. The confirmed `conductor.kidex_surveys` capability now reads enabled at revision 2; the Conductor survey library and draft-creation entry point load. Other KIDEX capabilities remain disabled, and no survey, attempt, answer or result data changed. The Admin UI does not display exact ledger checksums 029–032. No local test suites were run; remote CI ran configured checks. No PR was opened.


## 0.2.52 — 2026-12-03

- Fix the KIDEX capability console so a failed global setting update remains visible after server-state reconciliation.
- Add redacted MongoDB schema-path and workflow-stage diagnostics for capability-write validation failures; logs exclude document values.
- Exact-SHA CI [47082371056](https://github.com/moldovancsaba/habi/actions/runs/47082371056) passed for `79be2a1409bc66428afedc370314df14d7d78445`; READY Production deployment [`dpl_zx9mqec2Ygras89bCqWdqx9H2EdW`](https://vercel.com/narimato/habi/dpl_zx9mqec2Ygras89bCqWdqx9H2EdW) now serves the three production aliases. Health/readiness returned 200; anonymous KIDEX access returned 401. No capability was retried or changed after deploy.

## 0.2.51 — 2026-12-03

- Deliver issue #629 reliability review: project deterministic warnings from immutable quality snapshots, bind acknowledgements to exact attempt/snapshot/detector identity, and keep temporal-shift detection disabled until an approved versioned rule exists.
- Add the GDS 6.13.0 Conductor reliability panel, strict migration 031, and API contract 2.13.0.
- Exact-SHA CI [47011045171](https://github.com/moldovancsaba/habi/actions/runs/47011045171) passed for `cd394041f49c36d7771e4ba67427606f6d9c7d01`; Production deployment [`dpl_Cwsrw9wVzMch9RCXb6n5xaQsCyHw`](https://vercel.com/narimato/habi/dpl_Cwsrw9wVzMch9RCXb6n5xaQsCyHw) is READY. Health/readiness returned 200 and anonymous KIDEX access returned 401.
- The authenticated Admin idempotent database update reported completion and preserved existing policy references; the UI does not expose exact `_habi_migrations` checksum receipts. The Conductor survey-management capability write was attempted but returned MongoDB validation error 121 and did not persist; all KIDEX capabilities remain disabled. No survey, athlete, attempt, answer or result data was changed.
- No local test suites were run and no PR was opened. Remote CI ran the repository's configured checks. Owner/legal approvals, safe actor fixture, operational recovery settings and full authenticated persona acceptance remain open.

## 0.2.50 — 2026-12-03

- Deliver issue #620: append-only completion, review, publication and withdrawal events keyed to exact result revisions; bounded rationale capture; explicit parent/coach audience; and immediate withdrawal from family projections.
- Update the existing Conductor result screen using installed GDS controls, including lifecycle history and a withdrawal action.
- Add strict, checksummed migration 030; require checksummed migrations 029 and 030 before KIDEX attempt APIs run. Publication remains blocked without approved consent and eligible quality; all KIDEX capabilities remain disabled.
- Update API contract to 2.12.0 for lifecycle endpoints and role/operator, architecture, product, release and recovery documentation.
- Exact-SHA GitHub CI [47007129620](https://github.com/moldovancsaba/habi/actions/runs/47007129620) passed for `607bfc2c163a69cbb28ab5e072c5c4323439b278`; Production deployment [`dpl_29isjMqoCUbfuEmQVb2BeGsJUdYk`](https://vercel.com/narimato/habi/dpl_29isjMqoCUbfuEmQVb2BeGsJUdYk) is READY. Health/readiness returned 200; anonymous KIDEX access returned 401. Migration receipts 029/030 remain unconfirmed in Habi Admin, so KIDEX attempt APIs fail closed. No local test suites were run and no PR was opened.

## 0.2.49 — 2026-12-03

- Add confidence-aware, source-compatible KIDEX quality derivation and immutable result snapshots pinned to the attempt revision, instrument digest and scoring model.
- Add stable consent/quality publication errors; publication fails closed until an approved consent snapshot exists and the quality state is eligible.
- Update the Conductor guided flow to capture optional confidence with GDS controls and show quality reasons as text.
- Add strict attempt validation and checksummed migration 029; update API contract to 2.11.0.
- Exact-SHA CI [47003583463](https://github.com/moldovancsaba/habi/actions/runs/47003583463) passed for `1179064e19690dba73964b51b3ae5b70ab1b1847`; Production deployment [`dpl_Fqks9isfVxxMExTsZjYgJP5WuXnp`](https://vercel.com/narimato/habi/dpl_Fqks9isfVxxMExTsZjYgJP5WuXnp) is READY. Migration 029 was not confirmed in the Admin ledger at the time of this update. KIDEX capabilities remain disabled.

## 0.2.48 — 2026-12-03

- Ship the KIDEX Culture Pulse aggregate-only compatibility flow: role-targeted launches, 21-day single-use links, anonymous GDS respondent UI, Conductor summaries, and suppression of counts/scores below the configured minimum. No child linkage or respondent-level answers are stored.
- Add strict additive migration 028 and API contract 2.10.0. Policy and instrument approvals remain fail-closed and the global capability remains disabled.
- Exact-SHA CI [46994984696](https://github.com/moldovancsaba/habi/actions/runs/46994984696) passed for `7ad9c07af80f945c4c2bbb068605825d2715dada`; the guarded Production deployment [`dpl_4UvNFJkubus3jSoputSMnBGpR4MF`](https://vercel.com/narimato/habi/dpl_4UvNFJkubus3jSoputSMnBGpR4MF) is READY with all aliases assigned. Health/readiness returned 200 and anonymous KIDEX access returned 401. Authenticated Admin reported database update complete and existing policy references preserved; the Admin UI does not show the migration ledger checksum. No capability settings or athlete/survey data changed. See [release record](docs/releases/v0.2.48.md).

## 0.2.47 — 2026-12-02

- Add optional, role-gated KIDEX published-result projections to parent/coach AI Coach context. Worker source revalidation rejects unpublished or stale revisions; prompts and raw answers are excluded.
- Exact-SHA CI [46988296455](https://github.com/moldovancsaba/habi/actions/runs/46988296455) passed; READY Production deployment [`dpl_5qjkg8WUbYhTY6QaWZP7pTrcvByU`](https://vercel.com/narimato/habi/dpl_5qjkg8WUbYhTY6QaWZP7pTrcvByU) has all three production aliases. No KIDEX capability or real athlete/survey data changed. See [release record](docs/releases/v0.2.47.md).

## 0.2.46 — 2026-12-02

- Add fail-closed rights, population, consent, and scoring-parity approval gates for publishing sourced KIDEX instruments. Keep immutable source content/digests separate from governance status; allow draft editing and display actionable GDS blocker states.
- Add an operator runbook with current roles, recovery paths, activation gates and unavailable legacy scopes.
- Exact-SHA CI [46982485576](https://github.com/moldovancsaba/habi/actions/runs/46982485576) passed and guarded Production deployment [`dpl_qtLxi6U8sZv68yN1AEYuHvJSuC3C`](https://vercel.com/narimato/habi/dpl_qtLxi6U8sZv68yN1AEYuHvJSuC3C) is READY. See [release record](docs/releases/v0.2.46.md).

## 0.2.45 — 2026-12-02

- Add a direct GDS route from disabled KIDEX capability states to global feature settings; explain the distinction from athlete-data access.
- Exact-SHA CI passed and guarded Production deployment is READY. No capability or data changes. See [release record](docs/releases/v0.2.45.md).

## 0.2.44 — 2026-12-02

- Explain the globally disabled KIDEX survey capability separately from authentication failures. Keep GDS state and retry behavior.
- Exact-SHA CI passed and guarded Production deployment is READY; no setting or data changed. See [release record](docs/releases/v0.2.44.md).

## 0.2.43 — 2026-12-02

- Migrate coach and parent linked-player overview and timeline panels to GDS 6.13.0 panels and semantic actions.
- Production exact-SHA CI passed; guarded deployment READY with all aliases and health/readiness checks verified. See [release record](docs/releases/v0.2.43.md).

This file is the short, discoverable index of source changes and production releases. A merged commit is not evidence that it reached Production. Deployment IDs, verification detail, and limitations belong in the [deployment log](docs/deployment.md) and [verification log](docs/verification.md); the live status snapshot is [here](docs/current-status.md).

The root `package.json` is private; its SemVer value is an application/repository marker, not a package published to npm. Git tags and GitHub Releases version the application source. A source tag is not proof of Production deployment; deployment evidence is recorded separately below and in [docs/deployment.md](docs/deployment.md). Release process and SemVer policy: [docs/tech-stack.md](docs/tech-stack.md) and [docs/releases/v0.2.0.md](docs/releases/v0.2.0.md).

## Current Production release

The current Production source release is [v0.2.55](https://github.com/moldovancsaba/habi/releases/tag/v0.2.55) from exact source commit `d1e145ba2b97a4b0b17bd7544385bdd3e54130a4`; see the [versioned release record](docs/releases/v0.2.55.md). Whole-app GDS adoption remains partial.








## v0.2.42 — GDS player overview · Production · 2026-12-02

- Replace player overview local panel/action styling with GDS 6.13.0 SectionPanel, SemanticButton and GdsInline. Preserve navigation and reminder behavior.
- Exact-SHA CI [46973911828](https://github.com/moldovancsaba/habi/actions/runs/46973911828) passed. READY Production deployment [`dpl_FvtQf6GncXhjPTp2oe2xGetNiBdv](https://vercel.com/narimato/habi/dpl_FvtQf6GncXhjPTp2oe2xGetNiBdv) assigned all three aliases; health/readiness 200 and anonymous KIDEX access 401. No local test suites or athlete/KIDEX data changes. Whole-app GDS adoption remains partial.

## v0.2.41 — GDS daily check-in section · Production · 2026-12-02

- Replace the player daily check-in local panel with GDS 6.13.0 SectionPanel; preserve answer/save/resume behavior.
- Exact-SHA CI [46971958954](https://github.com/moldovancsaba/habi/actions/runs/46971958954) passed. READY Production deployment [`dpl_84tTG8Spdy93EKpktHzH2QLPaBo7](https://vercel.com/narimato/habi/dpl_84tTG8Spdy93EKpktHzH2QLPaBo7) assigned all three aliases; health/readiness 200 and anonymous KIDEX access 401. No local test suites or athlete/KIDEX data changes. Whole-app GDS adoption remains partial.

## v0.2.40 — GDS unsent-text confirmations · Production · 2026-12-02

- Replace native confirmation prompts for unsent workspace observations and AI Coach text with GDS ConfirmDialog flows.
- Exact-SHA CI [46969206776](https://github.com/moldovancsaba/habi/actions/runs/46969206776) passed. Guarded Vercel deployment [`dpl_NUst557B5fhSwxC8FR3eGZ8oRXPN`](https://vercel.com/narimato/habi/dpl_NUst557B5fhSwxC8FR3eGZ8oRXPN) is READY with all aliases assigned; `/api/health` and `/api/ready` returned 200, anonymous `/api/kidex/access` returned 401. No local test suites or athlete/KIDEX data changes. Full authenticated browser/accessibility acceptance remains open.

## v0.2.39 — GDS reflection, practice and plan follow-up fields · Production · 2026-12-02

- Migrate monthly reflection notes, knowledge-practice goal/feedback fields and assigned-plan follow-up outcome/note controls to GDS components. Preserve existing save handlers and contracts.
- Exact-SHA CI [46967973274](https://github.com/moldovancsaba/habi/actions/runs/46967973274) passed. Guarded Vercel Production deployment [`dpl_Ef5MAPdRjTANh4bM7MuzinjnvNeV`](https://vercel.com/narimato/habi/dpl_Ef5MAPdRjTANh4bM7MuzinjnvNeV) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Other workspace/component native fields and representative accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.38 — GDS goal, routine and reflection fields · Production · 2026-12-02

- Migrate own-goal replacement/edit/review, routine capture, and daily/weekly reflection controls to GDS components. Preserve existing save handlers, review schedules and diary records.
- Exact-SHA GitHub CI [46967137886](https://github.com/moldovancsaba/habi/actions/runs/46967137886) passed. Guarded Vercel Production deployment [`dpl_5wPBnv8KDNbTSTEgnvvwbhFFG6T8`](https://vercel.com/narimato/habi/dpl_5wPBnv8KDNbTSTEgnvvwbhFFG6T8) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Other workspace fields and representative accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.37 — GDS athlete goal and support preparation fields · Production · 2026-12-02

- Migrate trusted-adult preparation prompts, own-goal fields, review interval and export-history choice to GDS controls. Preserve preview, save and local download boundaries.
- Exact-SHA CI [46965737628](https://github.com/moldovancsaba/habi/actions/runs/46965737628) passed. Guarded Vercel Production deployment [`dpl_EuL3s9M3A1cqKAeaiEqn6WutJd36`](https://vercel.com/narimato/habi/dpl_EuL3s9M3A1cqKAeaiEqn6WutJd36) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Other workspace fields and representative accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.36 — GDS knowledge and guided entry fields · Production · 2026-12-02

- Migrate knowledge search, guided-topic entry and optional athlete pain-location detail to GDS Admin fields. Preserve existing search, suggestion reset and support request behavior.
- Exact-SHA CI [46964936279](https://github.com/moldovancsaba/habi/actions/runs/46964936279) passed. Guarded Vercel Production deployment [`dpl_EawttZEWcekuZKDy86hnveUJkt5m`](https://vercel.com/narimato/habi/dpl_EawttZEWcekuZKDy86hnveUJkt5m) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Other workspace fields and representative accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.35 — GDS timeline filters · Production · 2026-12-02

- Migrate event type, source, time range and selected-day timeline controls to GDS components. Preserve loaded-event filtering and date selection behavior.
- Exact-SHA CI [46964178724](https://github.com/moldovancsaba/habi/actions/runs/46964178724) passed. Guarded Vercel Production deployment [`dpl_9PgySD4ZZEezEXALKGXRUy8BcRfN`](https://vercel.com/narimato/habi/dpl_9PgySD4ZZEezEXALKGXRUy8BcRfN) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Other workspace fields and representative accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.34 — GDS plan follow-up and coach material fields · Production · 2026-12-02

- Migrate plan follow-up outcome/note and coach material title/body controls to GDS Admin fields. Preserve existing plan and material save APIs and role eligibility.
- Exact-SHA CI [46963308420](https://github.com/moldovancsaba/habi/actions/runs/46963308420) passed. Guarded Vercel Production deployment [`dpl_A3zXvM9UAXU536V8f3X1PJoRpZ9C`](https://vercel.com/narimato/habi/dpl_A3zXvM9UAXU536V8f3X1PJoRpZ9C) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Other workspace fields and representative accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.33 — GDS observation and question fields · Production · 2026-12-02

- Migrate observation date/time and text capture and the parent/coach conversation question to GDS Admin text fields. Preserve existing labels by role, feedback clearing, limits, save behavior and APIs.
- Exact-SHA CI [46962440284](https://github.com/moldovancsaba/habi/actions/runs/46962440284) passed. Guarded Vercel Production deployment [`dpl_8AWNpQFGxpqPc6Vwv4TQ3NcJknjL`](https://vercel.com/narimato/habi/dpl_8AWNpQFGxpqPc6Vwv4TQ3NcJknjL) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Other workspace fields and representative accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.32 — GDS coach shared-plan fields · Production · 2026-12-02

- Migrate the coach shared-plan action, evidence source, owner, rationale, due time and stop-condition controls to GDS Admin fields. Preserve existing plan validation, role gating, callbacks, and API/persistence contract.
- Exact-SHA CI [46961268929](https://github.com/moldovancsaba/habi/actions/runs/46961268929) passed. Guarded Vercel Production deployment [`dpl_6dJyptRPB68GY8PMcpTtnmPXTKwZ`](https://vercel.com/narimato/habi/dpl_6dJyptRPB68GY8PMcpTtnmPXTKwZ) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Other workspace fields and representative accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.31 — GDS role request and reminders · Production · 2026-12-02

- Replace the role-request display-name input and reminder enabled/time fields with GDS controls.
- Preserve request validation, read-only prefilled name behavior, reminder state and save semantics. No API, authorization, persistence or policy behavior changed.
- Exact-SHA CI [46960047866](https://github.com/moldovancsaba/habi/actions/runs/46960047866) passed. Guarded Vercel Production deployment [`dpl_3HDdb3eS4hzHJWJGKcC5N7G2e9vT`](https://vercel.com/narimato/habi/dpl_3HDdb3eS4hzHJWJGKcC5N7G2e9vT) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Workspace form migration and accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.30 — GDS multi-role workspace actions · Production · 2026-12-02

- Replace native buttons throughout the multi-role workspace with the GDS `Button` component, preserving existing content, labels, event handlers, disabled states and form semantics.
- Exact-SHA CI [46959033026](https://github.com/moldovancsaba/habi/actions/runs/46959033026) passed. Guarded Vercel Production deployment [`dpl_489Q9D769kEP2q6cV4ZnrgSkR3Qv`](https://vercel.com/narimato/habi/dpl_489Q9D769kEP2q6cV4ZnrgSkR3Qv) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Native form fields, whole-app GDS adoption and accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.29 — GDS AI Coach controls · Production · 2026-12-02

- Replace AI Coach native actions and question, review, profile-memory, correction and recommendation-feedback textareas with GDS controls.
- Preserve existing button handlers, disabled/review/source gates, form submissions, close confirmation and AI request behavior. No API, persistence or policy behavior changed.
- Exact-SHA CI [46958064468](https://github.com/moldovancsaba/habi/actions/runs/46958064468) passed. Guarded Vercel Production deployment [`dpl_7NmiHVmvUoVZSXcWyMPpkjFVAgHN`](https://vercel.com/narimato/habi/dpl_7NmiHVmvUoVZSXcWyMPpkjFVAgHN) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Whole-app GDS migration and accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.28 — GDS invitation claim action · Production · 2026-12-02

- Replace the invitation-claim primary action with GDS `SemanticButton`, preserving the existing loading/disabled state and SSO claim operation.
- Exact-SHA CI [46956792705](https://github.com/moldovancsaba/habi/actions/runs/46956792705) passed. Guarded Vercel Production deployment [`dpl_D7Gb6uiGXWDPs7odB3QWLCC7sArk`](https://vercel.com/narimato/habi/dpl_D7Gb6uiGXWDPs7odB3QWLCC7sArk) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Whole-app GDS migration and accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.27 — GDS coach report controls · Production · 2026-12-02

- Replace the coach PDF upload, manual extraction inputs and removal/add/save/approve actions, and sourced-interpretation question/request controls with GDS components.
- Preserve PDF accept/size/upload flow, page/value fields, extraction review eligibility, interpretation job polling and source gating. No API, persistence or policy behavior changed.
- Exact-SHA CI [46955969348](https://github.com/moldovancsaba/habi/actions/runs/46955969348) passed. Guarded Vercel Production deployment [`dpl_EhYRQhFHLFhZYXgpkK7AugET18og`](https://vercel.com/narimato/habi/dpl_EhYRQhFHLFhZYXgpkK7AugET18og) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Whole-app GDS migration and accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.26 — GDS shared conversations · Production · 2026-12-02

- Replace shared conversation start/reply, paging and close/reopen actions with GDS controls; use GDS textareas and thread selector.
- Preserve thread/message contracts, selected-thread behavior, coach-only close/reopen eligibility and revision-checked status changes. No API, persistence or policy behavior changed.
- Exact-SHA CI [46954901129](https://github.com/moldovancsaba/habi/actions/runs/46954901129) passed. Guarded Vercel Production deployment [`dpl_FSHYxDpZSiGCdHUvvnsEQxH3cW1D`](https://vercel.com/narimato/habi/dpl_FSHYxDpZSiGCdHUvvnsEQxH3cW1D) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Whole-app GDS migration and accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.25 — GDS athlete support loop · Production · 2026-12-02

- Replace the athlete support-loop's event/date/phase fields, return source/time fields, note fields, submit/save actions and return-outcome actions with GDS controls.
- Preserve the continuity draft, event text contract, source eligibility, future timestamp validation, and existing save callbacks. No API, persistence or policy behavior changed.
- Exact-SHA CI [46953948193](https://github.com/moldovancsaba/habi/actions/runs/46953948193) passed. Guarded Vercel Production deployment [`dpl_4ahXhrCt2AWeB2z5UsHRHZuu58GA`](https://vercel.com/narimato/habi/dpl_4ahXhrCt2AWeB2z5UsHRHZuu58GA) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Whole-app GDS migration and accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.24 — GDS daily check-in controls · Production · 2026-12-02

- Replace the daily check-in's native action buttons and rating choices with GDS `SemanticButton` and `ChoiceChip` controls. Remove the custom rating-button styling while preserving the labeled fieldset, saved-answer states, immediate save, retry idempotency, skip/back, resume and finish flows.
- Exact-SHA CI [46952941373](https://github.com/moldovancsaba/habi/actions/runs/46952941373) passed. Guarded Vercel Production deployment [`dpl_7XdRTLMhsEw7NER3bzFj3v2RSmop`](https://vercel.com/narimato/habi/dpl_7XdRTLMhsEw7NER3bzFj3v2RSmop) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Whole-app GDS migration and accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.23 — GDS review and timeline actions · Production · 2026-12-02

- Replace native interpretation review buttons, source-checked checkbox and rationale field with GDS controls. Replace timeline conversation download and load-more actions with GDS `SemanticButton`.
- Preserve existing review eligibility, busy states, source gates, API requests and timeline paging behavior. No API, persistence or policy behavior changed.
- Exact-SHA CI [46951713432](https://github.com/moldovancsaba/habi/actions/runs/46951713432) passed. Guarded Vercel Production deployment [`dpl_8fYGjJ3xG1v5Amash4am4XoamAwS`](https://vercel.com/narimato/habi/dpl_8fYGjJ3xG1v5Amash4am4XoamAwS) is READY with all aliases assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Whole-app GDS migration and accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.22 — GDS routine, knowledge and sharing controls · Production · 2026-12-02

- Replace native buttons and text fields in routine history, knowledge review/entry and coach record sharing with GDS controls. Preserve existing labels, validation, disabled/busy states and request behavior.
- Exact-SHA GitHub CI [46950230306](https://github.com/moldovancsaba/habi/actions/runs/46950230306) passed. Guarded Vercel deployment [`dpl_3S5nwUtHohS5xDmkbdfpnU5iBJ65`](https://vercel.com/narimato/habi/dpl_3S5nwUtHohS5xDmkbdfpnU5iBJ65) is READY at `https://habi-mgasgiic0-narimato.vercel.app`; all three production aliases are assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Whole-app GDS migration and accessibility acceptance remain open. No local test suites were run; no athlete/KIDEX data changed.

## v0.2.21 — GDS charts and answer tables · Production · 2026-12-02

See the [versioned release record](docs/releases/v0.2.21.md). Exact-SHA CI and guarded production deployment completed as documented there.

## v0.2.20 — GDS workspace actions · Production · 2026-12-02

Published from exact source commit `04ecf203ab94b6c597e393927948bc20a4a2e962`; exact-SHA CI [46944553663](https://github.com/moldovancsaba/habi/actions/runs/46944553663) passed. Guarded Vercel deployment [`dpl_ARbHKmBkPrrCTfLyZpXQCT5D4Lp3`](https://vercel.com/narimato/habi/dpl_ARbHKmBkPrrCTfLyZpXQCT5D4Lp3) is READY at `https://habi-58g8tnuo3-narimato.vercel.app` and assigned to all three production aliases. Health/readiness returned 200; anonymous KIDEX access returned 401.

- Migrate selected AI Coach, Home, support-loop, knowledge workspace and shared-conversation actions to GDS `SemanticButton`, preserving form submission, labels, disabled state and API behavior.
- Update the user guide. GDS adoption remains partial and #574 stays open. No local test suites were run; GitHub CI ran configured checks. No athlete or KIDEX data changed. See the [versioned release record](docs/releases/v0.2.20.md).

## v0.2.19 — GDS Admin actions · Production · 2026-12-02

Published from exact source commit `d128ccf355949a882a9f1ae2645f1a7e5dfde47c`; exact-SHA CI [46943562124](https://github.com/moldovancsaba/habi/actions/runs/46943562124) passed. Guarded Vercel deployment [`dpl_AkL8iWxK4QfkEetSF2hzmUSVYSh3`](https://vercel.com/narimato/habi/dpl_AkL8iWxK4QfkEetSF2hzmUSVYSh3) is READY at `https://habi-5vt6tid80-narimato.vercel.app` and assigned to all three production aliases. Health/readiness returned 200; anonymous KIDEX access returned 401.

- Replace Admin Console native action buttons with GDS `SemanticButton`, preserving form submission, labels, pending/disabled states, confirmation dialogs, APIs and success/error messaging.
- Update the admin user guide. GDS adoption remains partial and #574 stays open. No local test suites were run; GitHub CI ran configured checks. No athlete or KIDEX data changed. See the [versioned release record](docs/releases/v0.2.19.md).

## v0.2.18 — GDS Admin text fields · Production · 2026-12-02

Published from exact source commit `9882a8b022e07598bfaf968a7b6724c21fb5bd0a`; exact-SHA CI [46941918156](https://github.com/moldovancsaba/habi/actions/runs/46941918156) passed. Guarded Vercel deployment [`dpl_EWYuABdLTwiNyrsm18kiTmfgc4rs`](https://vercel.com/narimato/habi/dpl_EWYuABdLTwiNyrsm18kiTmfgc4rs) is READY at `https://habi-owp0bvlyv-narimato.vercel.app` and assigned to all three production aliases. Health/readiness returned 200; anonymous KIDEX access returned 401.

- Replace Admin Console player-name and generated-invitation link fields with GDS `AdminTextInput` and `AdminTextarea`, preserving required-name validation, read-only link selection/copy behavior, and existing API requests.
- Update the admin user guide. GDS adoption remains partial and #574 stays open. No local test suites were run; GitHub CI ran configured checks. No athlete or KIDEX data changed. See the [versioned release record](docs/releases/v0.2.18.md).

## v0.2.17 — GDS Admin selectors · Production · 2026-12-02

Published from exact source commit `d65c292968a0e86e5045ddbdf4d3b794f5cbb7b4`; exact-SHA CI [46940480205](https://github.com/moldovancsaba/habi/actions/runs/46940480205) passed. Guarded Vercel deployment [`dpl_6kDPGwQCsenNJgJPWFsxRnUmpqfe`](https://vercel.com/narimato/habi/dpl_6kDPGwQCsenNJgJPWFsxRnUmpqfe) is READY at `https://habi-9smrezmqp-narimato.vercel.app` and assigned to all three production aliases. Health/readiness returned 200; anonymous KIDEX access returned 401.

- Migrate Admin Console tenant and role selectors plus parent-to-player selectors to the protected GDS `Select` adapter, preserving role allowlists, tenant scope and explicit parent-player selection.
- Update the admin user guide. Other Admin forms and workspace screens remain in #574. No local test suites were run; GitHub CI ran configured checks. No athlete or KIDEX data changed. See the [versioned release record](docs/releases/v0.2.17.md).

## v0.2.16 — GDS Admin sign-out · Production · 2026-12-02

Published from exact source commit `bc33991bfc07518cfa3af74dd07abb97ff12d0c4`; exact-SHA CI [46937471637](https://github.com/moldovancsaba/habi/actions/runs/46937471637) passed. Guarded Vercel deployment [`dpl_986TduMMHhSBHXn1NnLTEghLSHXa`](https://vercel.com/narimato/habi/dpl_986TduMMHhSBHXn1NnLTEghLSHXa) is READY at `https://habi-dwpcncfol-narimato.vercel.app` and assigned to all three production aliases. Health/readiness returned 200; anonymous KIDEX access returned 401.

- Replace the Admin Console's native logout button with the existing protected GDS `SemanticButton` logout control. Preserve the same-origin logout API and redirect.
- #574 remains partial; other Admin and workspace surfaces still need screen-by-screen GDS migration and accessibility acceptance. No local test suites were run; GitHub CI ran configured checks. No athlete or KIDEX data changed. See the [versioned release record](docs/releases/v0.2.16.md).

## v0.2.15 — Confirm admin access revocation with GDS · Production · 2026-12-02

Published from exact source commit `20764ac4cdf30a5dab9f028b08311e669a5c37cc`; exact-SHA CI [46935486048](https://github.com/moldovancsaba/habi/actions/runs/46935486048) passed. Guarded Vercel deployment [`dpl_J978NresDeem5P39wQHGK2YhVpgN](https://vercel.com/narimato/habi/dpl_J978NresDeem5P39wQHGK2YhVpgN) is READY at `https://habi-2phhfha3o-narimato.vercel.app` and assigned to all three production aliases. Health/readiness returned 200; anonymous KIDEX access returned 401.

- Replace native browser prompts for invitation and ordinary Habi role revocation with the approved GDS confirmation dialog.
- Explain which access is removed and distinguish it from the separate Habi Superadmin and KIDEX Conductor permissions. Server authorization and session invalidation are unchanged.
- This is one GDS migration slice. The Admin Console and full workspace still contain legacy controls; #574 remains partial. No local test suites were run; GitHub CI ran configured checks. No athlete or KIDEX data changed. See the [versioned release record](docs/releases/v0.2.15.md).

## v0.2.14 — Paginated coach assessment history · Production · 2026-12-02

Published from exact source commit `c35e55fc35651aaa96bf08b618fa0e90265c84f1`; exact-SHA CI [46935036376](https://github.com/moldovancsaba/habi/actions/runs/46935036376) passed. Guarded Vercel deployment [`dpl_5cqgnwHdUT84Ep8ZTiqYZy5T3yTF`](https://vercel.com/narimato/habi/dpl_5cqgnwHdUT84Ep8ZTiqYZy5T3yTF) is READY and assigned to all three production aliases. Health/readiness returned 200; anonymous KIDEX access returned 401.

- Add tenant/player-scoped cursor pagination to coach assessment history and an accessible GDS action to load older attempts.
- Preserve stable ordering, bounded page size, authorization and duplicate-load protection.
- #576 remains partial pending its broader race, recovery and terminal-state acceptance. Whole-app GDS adoption remains partial in #574. No local test suites were run; GitHub CI ran configured checks. No athlete or KIDEX data changed. See the [versioned release record](docs/releases/v0.2.14.md).

## v0.2.13 — Complete player-switch draft warning · Production · 2026-12-02

Published from exact source commit `5ce73869361ac3c41801918112b10fb3eb4f8865`; exact-SHA CI [46934076250](https://github.com/moldovancsaba/habi/actions/runs/46934076250) passed. Guarded Vercel deployment [`dpl_4Sm6838K4tjyN2QfvG59Jf3Wn3gG`](https://vercel.com/narimato/habi/dpl_4Sm6838K4tjyN2QfvG59Jf3Wn3gG) is READY at `https://habi-olduec7jh-narimato.vercel.app` and assigned to all three production aliases. Health/readiness returned 200; anonymous KIDEX access returned 401.

- Expand the GDS player-switch confirmation to cover unsaved observation, plan, material content, and selected material-correction source state that the action clears.
- The dialog names draft categories and target player without exposing or logging content; cancel preserves current work and confirm clears/switches.
- Whole-app GDS and representative-shell accessibility acceptance remain open in #574. No local test suites were run; no KIDEX or athlete data changed. See the [versioned release/deployment record](docs/releases/v0.2.13.md).

## v0.2.12 — GDS player-switch confirmation · Production · 2026-12-02

Published from exact source commit `b3600ed9ddabe7fc4f41322f0c6bd88c6b0187cd`; exact-SHA CI [46933772476](https://github.com/moldovancsaba/habi/actions/runs/46933772476) passed. Guarded Vercel deployment [`dpl_XZhvV7X2wD68FRVa4953yCQL9wH7`](https://vercel.com/narimato/habi/dpl_XZhvV7X2wD68FRVa4953yCQL9wH7) is READY at `https://habi-2wrt4loww-narimato.vercel.app` and assigned to all three production aliases. Health/readiness returned 200; anonymous KIDEX access returned 401.

- Replace the player selector with GDS `Select` and the browser confirmation with GDS `ConfirmDialog` when an unsent observation would be discarded.
- The dialog names the discarded draft and target player; cancel preserves the prior selection/draft. Existing before-navigation guard remains active.
- This scope currently checks unsent observation text; other draft types retain their existing handling. Whole-app GDS and accessibility acceptance remain open in #574.
- No local test suites were run. No KIDEX or athlete data changed. See the [versioned release/deployment record](docs/releases/v0.2.12.md).

## v0.2.11 — GDS observation selectors · Production · 2026-12-02

Published from exact source commit `34cd94cfc776ceaa0229cbe384c61f7bb24f5ace`; exact-SHA CI [46933384276](https://github.com/moldovancsaba/habi/actions/runs/46933384276) passed. Guarded Vercel deployment [`dpl_ENpFUnrYPHNtS74eKW8JoKhcJ1VF`](https://vercel.com/narimato/habi/dpl_ENpFUnrYPHNtS74eKW8JoKhcJ1VF) is READY at `https://habi-byrzf1uij-narimato.vercel.app` and assigned to all three production aliases. Health/readiness returned 200; anonymous KIDEX access returned 401.

- Replace observation source-attribution and context selectors with GDS `Select` through the protected workspace control module, preserving labels/defaults and submission behavior.
- The player-switch flow remains separate because it includes unsaved-draft confirmation. Whole-app GDS migration and accessibility acceptance remain open in #574.
- No local test suites were run. No KIDEX or athlete data changed. See the [versioned release/deployment record](docs/releases/v0.2.11.md).

## v0.2.10 — GDS role request control · Production · 2026-12-02

Published from exact source commit `b627406de8a1c64c58a24e8e51381013d5545aeb`; exact-SHA CI [46932942161](https://github.com/moldovancsaba/habi/actions/runs/46932942161) passed. Guarded Vercel deployment [`dpl_7Ro51vNJkdeHnxYkzBnzgdsn6AGA`](https://vercel.com/narimato/habi/dpl_7Ro51vNJkdeHnxYkzBnzgdsn6AGA) is READY at `https://habi-5qqh8vy4z-narimato.vercel.app` and assigned to all three production aliases. Health/readiness returned 200; anonymous KIDEX access returned 401.

- Replace the signed-in access-request role selector with GDS `Select`, preserving its visible label and the existing submission/API flow.
- GDS adoption remains partial; the workspace has many remaining legacy controls and full representative-shell accessibility acceptance remains open in #574.
- No local test suites were run. No KIDEX or athlete data changed. See the [versioned release/deployment record](docs/releases/v0.2.10.md).

## v0.2.9 — Protected GDS workspace controls · Production · 2026-12-02

Published from exact source commit `b9bd416f7a0e92b5bcfa5f9c99208fbe44c0a3fe`; exact-SHA CI [46932310494](https://github.com/moldovancsaba/habi/actions/runs/46932310494) passed. Guarded Vercel deployment [`dpl_As1kgdGz36TF58U21SvJQoN2WLq6`](https://vercel.com/narimato/habi/dpl_As1kgdGz36TF58U21SvJQoN2WLq6) is READY at `https://habi-18ahaisj6-narimato.vercel.app` and assigned to all three production aliases. Health/readiness returned 200 and anonymous KIDEX access returned 401.

- Extract the workspace GDS role switcher and sign-out controls into a dedicated module and protect that surface in the GDS compliance manifest.
- Whole-app GDS adoption remains partial; legacy workspace screens and accessibility acceptance remain open in #574.
- No local test suites were run. KIDEX capabilities and user/athlete data were unchanged. See the [versioned release/deployment record](docs/releases/v0.2.9.md).

## v0.2.8 — GDS workspace actions · Production · 2026-12-02

Published from exact source commit `91cbc9bf2ffd302057a54efc9923ea5d00836b32`; exact-SHA CI [46930792312](https://github.com/moldovancsaba/habi/actions/runs/46930792312) passed. Guarded Vercel deployment [`dpl_Dbr4vD6P1pM8NZyiENXCX528YrVP`](https://vercel.com/narimato/habi/dpl_Dbr4vD6P1pM8NZyiENXCX528YrVP) is READY at `https://habi-kgw1jfolp-narimato.vercel.app` and assigned to all three production aliases; health/readiness returned 200 and anonymous KIDEX access returned 401.

- Replace the main workspace sign-out control with GDS `SemanticButton` and the `logout` action; retain the existing sign-out endpoint.
- Together with v0.2.7, the role switcher uses GDS `Select`. This is a narrow #574 migration increment; remaining legacy surfaces and whole-app accessibility acceptance stay open.
- No local test suites were run. No role, membership, or player data was changed. See the [versioned release/deployment record](docs/releases/v0.2.8.md).

## v0.2.7 — GDS role switcher · Production · 2026-12-02

Published from exact source commit `61eafc5eabcb857468fd318d4551d4204ef20d61`; exact-SHA CI [46929787186](https://github.com/moldovancsaba/habi/actions/runs/46929787186) passed. Guarded Vercel deployment [`dpl_Aeb2CaXpu6oMtL67Kt92eDAD1GTr`](https://vercel.com/narimato/habi/dpl_Aeb2CaXpu6oMtL67Kt92eDAD1GTr) is READY at `https://habi-cfia1tkz6-narimato.vercel.app` and assigned to all three production aliases; health/readiness returned 200 and anonymous KIDEX access returned 401.

- Replace the main workspace's native role/membership select with the GDS `Select`, preserving the existing server-authorized membership switch behavior and explicit accessible label.
- This is one #574 GDS migration slice. Remaining legacy surfaces and whole-app accessibility acceptance stay open.
- No local test suites were run. No role, membership or player data was changed. See the [versioned release/deployment record](docs/releases/v0.2.7.md).

## v0.2.6 — GDS 6.13.0 baseline · Production · 2026-12-02

Published from exact source commit `fa0a7e591a96591e658a39db8e8a72515705f929`; exact-SHA CI [46928098742](https://github.com/moldovancsaba/habi/actions/runs/46928098742) passed. Guarded Vercel deployment [`dpl_CNq24f5ej1oUwaTTc3uQwYEgqWQf`](https://vercel.com/narimato/habi/dpl_CNq24f5ej1oUwaTTc3uQwYEgqWQf) is READY at `https://habi-fikw9au0b-narimato.vercel.app` and assigned to all three Production aliases; health/readiness returned 200 and anonymous KIDEX access returned 401.

- Align GDS core, accessibility, and compliance packages at 6.13.0 and correct adoption/stack/handover/gap documentation.
- The 6.13 client declaration still has no timeline/metro component. Remaining legacy UI migration and whole-app accessibility acceptance stay open in #574.
- No local test suites were run. KIDEX capabilities remain disabled and no athlete/survey/attempt/answer/result data was modified. See the [versioned release/deployment record](docs/releases/v0.2.6.md).


## v0.2.5 — Clear Admin migration session recovery · Production · 2026-12-02

Published from exact source commit `ca30df34253e749a5f183690bf9d214628cb6ffc`; exact-SHA CI [46925364715](https://github.com/moldovancsaba/habi/actions/runs/46925364715) passed. Guarded Vercel Production deployment [`dpl_GqyzA4At9axLGbG1LgoL4cyo2xfM`](https://vercel.com/narimato/habi/dpl_GqyzA4At9axLGbG1LgoL4cyo2xfM) is READY and assigned to all three production aliases; health/readiness returned 200 and anonymous KIDEX access returned 401.

- Clearly identify an expired Admin session during a database update, explain that the outcome is unconfirmed, and offer a fresh SSO login plus safe idempotent retry.
- This release does not apply migration 027 or enable KIDEX capabilities. Authenticated migration and console acceptance remain pending. No athlete/survey/attempt/answer/result data was modified.
- No local test suites were run; automatic exact-SHA GitHub Actions checks passed. See the [versioned release and deployment record](docs/releases/v0.2.5.md).

## v0.2.4 — Global role/function capability controls · deployed source · 2026-12-02

Published as [GitHub Release v0.2.4](https://github.com/moldovancsaba/habi/releases/tag/v0.2.4); annotated tag points to exact deployed source SHA `2ecb889e3ce984f5b97175cf887551214fdc3046`.

- Add the global role/function registry and Conductor capability console (#612/#613), with safe defaults that preserve Habi routines and leave KIDEX capabilities disabled.
- Enforce role capabilities in server APIs and recheck asynchronous AI work before context loading and result completion.
- Exact-SHA GitHub CI [46913032024](https://github.com/moldovancsaba/habi/actions/runs/46913032024) passed for `2ecb889e3ce984f5b97175cf887551214fdc3046`. Guarded Vercel deployment [`dpl_5aNws6CBA216jjsB5VYZWEMG1TLV`](https://vercel.com/narimato/habi/dpl_5aNws6CBA216jjsB5VYZWEMG1TLV) is READY and assigned to all three production aliases; health/readiness returned 200 and anonymous KIDEX access returned 401.
- The authenticated Admin migration returned a generic preparation failure after the owner session expired. Migration 027 is not confirmed and KIDEX capability settings remain unapplied/off. The source tag/release records this deployed build and does not claim capability activation.
- No athlete, survey, attempt, answer or result data was read or changed. No local test suites were run; GitHub Actions supplied CI verification. See the [versioned release/deployment record](docs/releases/v0.2.4.md).

## v0.2.3 — Clear coach assignment recipients · 2026-12-02

Pre-1.0 patch release. Exact source SHA `ed08d9ee532f0c7f5747919ae252500b57b7a1c7`, CI [46901289918](https://github.com/moldovancsaba/habi/actions/runs/46901289918), READY Production deployment [`dpl_2tPZEZAYtACyzGD5byLerVtN3j34`](https://vercel.com/narimato/habi/dpl_2tPZEZAYtACyzGD5byLerVtN3j34). See the [versioned release record](docs/releases/v0.2.3.md).

- Uses current verified SSO names for coach recipient selection and blocks missing/duplicate names until the legacy roster is reconciled.
- Shows an explicit GDS confirmation naming athlete, Conductor, exact survey version and expiry before create/revoke.
- Adds a GDS expiry-date control with a 90-day default and server-enforced 180-day maximum.
- Updates the KIDEX API contract for readable assignment labels and `active|expired|revoked` state.
- No local test suite was run; GitHub CI supplies automatic exact-SHA verification after push.

## v0.2.2 — Clear Superadmin and Conductor status · 2026-12-02

Pre-1.0 patch release; see the [versioned release record](docs/releases/v0.2.2.md). Adds an explicit, accessible current-account Conductor status to the Superadmin panel and clearer eligible-account empty states. This does not change role assignment or athlete-access contracts. Released from exact source SHA `5b0bf0791e66d90acaffb94b6d82be1877ae0ebf`, CI run 46895369081, deployment `dpl_EMuAF4n6uVdvHWywckrc77dzzi4G`. Authenticated Admin subsequently applied registered migrations through 026.

## v0.2.1 — Production access and command recovery · 2026-12-02

Pre-1.0 patch release. See the [versioned release record](docs/releases/v0.2.1.md) for source scope, CI, deployment and operational limits.

- Adds a caller-only KIDEX access API and role-aware GDS navigation for Conductors and Habi admins.
- Preserves survey and assigned-assessment command keys and exact request bodies after uncertain responses; retries cannot silently become new writes.
- Adds a fail-closed policy gate for new tenant activation and aligns GDS/accessibility/compliance packages at 6.12.0.
- Adds assignment-expiry/reissue source and a Node 24 exact-SHA Production release gate. Migration 026 was applied through the authenticated Admin update after v0.2.2 deployment; assignment expiry/reissue is active in Production.
- Explicitly assigns the READY deployment to all three Production domains and verifies health, readiness and the expected unauthenticated access response before reporting release success.
- Leaves controller/retention approval, full KIDEX parity, global function controls, player result UI and whole-app GDS adoption open.

## v0.2.0 — KIDEX survey and assigned assessment foundation · 2026-12-02

Pre-1.0 feature release. See the [versioned release record](docs/releases/v0.2.0.md) for scope, verification, limitations, and deployment caveat.

- Integrates KIDEX survey authoring, immutable published versions, active-coach athlete assignments, resumable Conductor assessment, separate result review/publication, and authorized parent/coach result projections.
- Keeps Habi Superadmin, KIDEX Conductor, and athlete assignment as three distinct authority checks.
- Adds/reconciles user guidance, architecture, product requirements, HLD/LLD, technical stack and release/version documentation.
- Does not include global role/function toggles, instrument rights approval, culture pulse, AI Coach KIDEX context, player result UI, or the remaining original KIDEX workflows. Full signed-in Production acceptance remains open.

## 2026-12-01 — KIDEX persona and documentation reconciliation

- Reconciled the architecture and KIDEX contract with deployed survey authoring, assignments, assessment review/publication, migrations, and the explicit distinction between Habi Superadmin and KIDEX Conductor.
- Added role-based KIDEX guidance and an Elephant–Goldfish-style persona/UI comprehension review. It identifies confusing role access, the separate survey-version and result-review lifecycles, the Conductor empty queue, coach assignment scope, and player/parent result availability. It records source/Production evidence limits and actionable accessibility requirements.
- This review was a single-context source/document read, not independent cold reviewers or participant usability testing. No KIDEX role, survey, assignment, answer, or result data was changed.

## 2026-12-01 — KIDEX survey authoring and assigned assessment workflows (Production)

- Add a GDS-only Conductor survey workspace with editable drafts, Rapid 12/Full 50 clones, review and immutable survey publication. Add explicit coach-authorized athlete/survey/Conductor assignments and a resumable one-item-at-a-time Conductor assessment flow.
- Separate attempt completion, Conductor review, and result publication. Parents/coaches only receive results after the assigned Conductor approves and publishes them. Superadmin remains a separate identity-administration permission and does not grant Conductor or athlete scope.
- Add migrations 024/025, strict validators, API operations, audit/idempotency boundaries, and source documentation. Direct-main commits `52e0a7a`, `ff99d22`, and `ffc139f` passed CI; the latest is live in READY Production deployment `dpl_CeE2UjTRLirXN1Lj5eeoZrNtb2od`. The authenticated Superadmin ran the migrations and verified survey library/editor access, empty assignment queue, and draft archive. Mongo integration covers the complete assignment/attempt/review/publication visibility barrier. Full signed-in authored-survey publication, actual athlete assignment/fill/review, full scoring-quality/consent gates, and remaining KIDEX capabilities stay open on Project 14; see [current status](docs/current-status.md) and [deployment evidence](docs/deployment.md).

## 2026-12-01 — KIDEX Conductor grant authority (Production release)

- Add identity-bound, revisioned system grants for KIDEX Conductors, managed only by the verified Habi superadmin. Grant/revoke state and content-free audit receipts share a Mongo transaction.
- Add an additive strict-schema migration, documented API contract, and shared access predicate requiring both the active system grant and the exact active coach-created tenant/athlete/survey assignment.
- Add a GDS-only Conductor grant panel in `/admin`; no email, issuer, SSO subject, athlete record, attempt, answer or result is exposed by this surface.
- Update the issue plan: #611/#631 in progress; #632 assignment API and #633 GDS coach UI added to Project 14, with native dependencies before #617. The owner confirmed only the athlete's active tenant coach may create/revoke an expiring assignment.
- Direct `main` commit `6a150ff`; GitHub CI [46664701281](https://github.com/moldovancsaba/habi/actions/runs/46664701281) passed. Vercel Production deployment [`dpl_B6n8wu57AqBVQJSwyBnbzu4UoqNQ`](https://habi-1h2dsglxj-narimato.vercel.app) is READY with all Habi aliases.
- The authenticated superadmin ran the idempotent database update. Migration 023 is applied. The production admin panel later showed an active grant for Moldovan Csaba; this follow-up did not change it. No athlete assignment, survey, or result was created or changed. Grant/revoke write acceptance remains open, as do the downstream KIDEX features and whole-app GDS migration.
- Follow-up hardening prevents the currently signed-in account from revoking its own grant, shows the current-account state in the table, distinguishes “all active accounts already granted” from “no active SSO session,” and tells administrators the survey editor/workflows have not shipped yet.
- Direct `main` commit `0a1d020` passed CI [46667138091](https://github.com/moldovancsaba/habi/actions/runs/46667138091) and is live in READY Production deployment [`dpl_HVggsZGLhSXwPDQAejYXajLZPjxQ`](https://habi-g35bwu83e-narimato.vercel.app). The live owner row is Active; the fix neither granted nor revoked any account.

## 2026-12-01 — GDS 6.11.0 baseline and verified SSO superadmin

Production deployment `dpl_DjRkxTddgTBAhwPtWMmKetL7ZCMu` reached READY with `habigoal.com` and `www.habigoal.com` aliases after direct `main` commit `11e2b95`. GitHub CI run [46653215741](https://github.com/moldovancsaba/habi/actions/runs/46653215741) passed. A live DoneIsBetter SSO login returned to `/admin` as “Habi superadmin · ellenőrzött SSO-identitás”; the role-management lists loaded. No role/invitation mutation was performed.

- Upgrade GDS, its accessibility helpers and compliance tooling to 6.11.0; upgrade Next.js to 16.4.6 after the prior build was rejected by the framework's security gate.
- Add a session-bound superadmin token bootstrap for an explicitly configured email that matches both the verified ID token and verified UserInfo identity. The Habi app permission must still be approved. Production Vercel has `HABI_SUPERADMIN_EMAILS` configured for `moldovancsaba@gmail.com`; the live login confirmed this account is recognized as superadmin.
- Expose the admin permission level to `/admin` and label superadmin access. Existing invitation and membership controls continue to run through the server authorization APIs.
- Document the current GDS inventory and the verified metro-timeline component gap in [`docs/gds/habigoal-gds-gap-request.md`](docs/gds/habigoal-gds-gap-request.md). General chart, admin, form, state and confirmation components already exist in GDS; remaining Habi screen migrations are not claimed complete.
- Validation on this source state: `npm test` (222 passed, 23 skipped), `npm run lint`, `npm run typecheck`, `npm run build`, `npm audit --omit=dev`, and GitHub CI passed. Production `/api/health` and `/admin` returned 200, anonymous `/api/admin/me` returned 401, `/auth/login` redirected to DoneIsBetter, and the authenticated superadmin screen loaded. Full-app GDS adoption and actual role/invitation mutation verification remain open.

## 2026-11-30 — Source and board reconciliation (PR #608)

Repository and board reconciliation; not an application release.

- Correct the product boundary in documentation: this repository is the production Habi source for `habigoal.com`; the separate `prototype/habi` workspace is a review prototype.
- Update the architecture guide to separate implemented code/configuration from dated production evidence and correct the AI task description.
- Clarify misleading source comments around the legacy browser experience and timeline client model.
- Add the required `CI / web` check as an aggregate that fails unless both existing CI lanes pass; branch protection settings remain unchanged.
- Add this changelog and link it from the README.
- Record the owner-authorized Project 14 issue, label, status, and evidence-link reconciliation. No audit issue was closed.
- PR #608 merged as `a7719e5`; post-merge CI run [46416833189](https://github.com/moldovancsaba/habi/actions/runs/46416833189) passed. The change includes documentation, code comments, a worker path correction, and CI configuration; it does not add a product feature.
- A Vercel Production deployment was created after the merge and reports READY with the production aliases. Its source SHA was not exposed by `vercel inspect`; see the dated entry in [deployment history](docs/deployment.md). Do not assume the deployed SHA from timing alone.

## 2026-11-02 — Source changes on `main`

- `ca29865` (`#607`): preserve the invited user's first-login SSO approval acknowledgement.
- `f204c08`: preserve older timeline text and exact AI source links beyond the recent client cache.
- These commits are present in the source history. The 2026-11-29 status check did not identify the exact current Vercel deployment SHA, so it does not assert that these changes are live.

## Latest exact Production deployment evidence found

The v0.2.0 source release is tag [`v0.2.0`](https://github.com/moldovancsaba/habi/releases/tag/v0.2.0) at commit `57aeda8e0430437ce1f2d514717fbd7a47fca732`. Its CI run [46867659212](https://github.com/moldovancsaba/habi/actions/runs/46867659212) passed. Vercel Production deployment [`dpl_8XWgUR15ueEEoSkU9JpgehU5fHmB`](https://habi-9k28n7apr-narimato.vercel.app) is READY and aliases the production domains; `/api/health` returned 200. Vercel did not expose a source SHA, so the exact tag-to-deployment link is unconfirmed. See [deployment history](docs/deployment.md) and [verification history](docs/verification.md).

See the complete dated history in [docs/deployment.md](docs/deployment.md) and [docs/verification.md](docs/verification.md).
