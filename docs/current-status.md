# Habigoal production status

Checked **2026-12-02**. Habi **v0.2.0** is released at tag `v0.2.0` / commit `57aeda8`; its CI passed and a Vercel Production deployment reached READY with production aliases. Vercel did not expose a source SHA, so exact tag-to-deployment linkage is unconfirmed. The full source/operations review and dependency-ordered completion plan is in the [2026-12-02 Elephant–Goldfish audit](audits/2026-12-02-system-elephant-goldfish-audit.md). Direct-main delivery continues; Project 14 KIDEX work is partial, not complete KIDEX parity. Older dated entries in deployment/verification records remain historical evidence.

## In-progress production delivery · 2026-12-02

- Commit `48561eda` implements KIDEX assignment expiration/reissue (#638), was pushed directly to `main`, and auto-deployed by the pre-existing Vercel Git integration before the new exact-SHA process was in place. Its GitHub CI is still the evidence source for that commit; production assignment flows require migration 026, which remains unapplied pending a successful readiness check.
- The follow-up release-control change aligns local/CI with Vercel Node 24, disables Vercel Git auto-deployment on `main`, and adds `npm run release:production`; this command refuses to deploy unless the exact `origin/main` SHA has a successful `contracts.yml` CI run. It is not yet committed/deployed as of this snapshot.
- No local test suite was run. GitHub CI runs automatically on each direct push under the checked-in workflow; its configured test jobs are repository automation, not manual test runs.

## Latest source and production release

- Source release: [GitHub Release v0.2.0](https://github.com/moldovancsaba/habi/releases/tag/v0.2.0), tag points to `57aeda8e0430437ce1f2d514717fbd7a47fca732`.
- Release CI [46867659212](https://github.com/moldovancsaba/habi/actions/runs/46867659212) passed API coverage, application regression, lint, typecheck, build and the `CI / web` aggregate. Local checks also passed; source inventory remains incomplete by design, as shown below.
- Vercel Production deployment [`dpl_8XWgUR15ueEEoSkU9JpgehU5fHmB`](https://habi-9k28n7apr-narimato.vercel.app) is READY with production aliases. Public `/api/health` returned 200. Inspection does not return the deployed source SHA.

- `main` contains direct commits `52e0a7a` (survey CRUD, assignment, assessment and result review flows), `ff99d22` (assignment migration guard fix), and `ffc139f` (survey archive control). Their CI runs [46700266435](https://github.com/moldovancsaba/habi/actions/runs/46700266435), [46701195424](https://github.com/moldovancsaba/habi/actions/runs/46701195424), and [46702005240](https://github.com/moldovancsaba/habi/actions/runs/46702005240) passed.
- Vercel deployment [`dpl_CeE2UjTRLirXN1Lj5eeoZrNtb2od`](https://habi-oaia8mn6h-narimato.vercel.app) is READY and aliases `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. It was deployed after commit `ffc139f`; deploy time and local source sequence match, though Vercel inspection does not expose a Git SHA field.
- GDS core, accessibility and compliance packages are upgraded to 6.11.0. The installed framework is Next.js 16.4.6; `npm audit --omit=dev` reported zero vulnerabilities.
- Vercel Production has `HABI_SUPERADMIN_EMAILS` configured for the owner-provided `moldovancsaba@gmail.com` account. The SSO token is only issued after approved Habi app access and matching verified email claims in the ID token and UserInfo; it is bound to the current SSO session and issuer/subject identity.
- Public checks: `/api/health` 200; `/admin` 200; anonymous `/api/admin/me` 401; `/auth/login?returnTo=%2Fadmin` redirects to DoneIsBetter OIDC. A live browser login showed “Habi superadmin · ellenőrzött SSO-identitás” and loaded account memberships and active roles, confirming the protected read path. No user-right mutation was made; preserve the membership-management workflow for the owner to operate.
- GDS is not fully adopted across the existing interface. The full scanner reports 62 findings, including legacy/static/generated paths and live screens; the checked-in targeted audit now checks eight new assessment/KIDEX/provider surfaces and reports zero findings in those files. The verified metro-timeline component gap and complete maintainer request/fallback list are in [the GDS gap document](gds/habigoal-gds-gap-request.md). Do not report whole-app GDS compliance.
- The Habi SSO Superadmin permission and KIDEX Conductor product grant remain distinct. The owner account currently has both; Superadmin alone is not a Conductor and Conductor alone cannot administer Habi users. The current account’s Conductor grant remains active and cannot self-revoke.
- The authenticated Superadmin ran the idempotent database update after deployment; the UI reported completion and preserved existing log entries. This applies the new migrations 024/025. The live `/kidex` workspace then loaded the Rapid 12 and Full 50 clones, custom survey creation, an empty Conductor assignment queue, and draft archiving. An empty test draft created during the editor check was archived and disappeared from the draft list. No survey was published and no athlete assignment, attempt, answer or result was created or changed. The live assignment queue returned an empty state after the migration-guard fix (previously it returned 503).
- A source/documentation cold read using the five-stage Elephant–Goldfish review sequence found role-boundary and lifecycle language that could confuse Superadmins, newly granted Conductors, coaches, parents and players. The full persona map, evidence limits, accessibility checklist and prioritized UX follow-ups are in [the KIDEX persona review](reviews/2026-12-01-kidex-persona-ui-egm-review.md). This was not an independent fresh-context or participant usability test. The review also corrected stale architecture/contract statements; the full task journey remains unverified.

## KIDEX Conductor implementation checkpoint · 2026-12-01

Commits `6a150ff`/`0a1d020` delivered the original grant panel and self-revocation guard. The live owner grant remains active. Commit `52e0a7a` then added survey CRUD/editor, Rapid 12/Full 50 clones, coach-created expiring assignments, conductor answer/resume, deterministic score calculation, pending-review state, separate review and publication, and parent/coach published-result projections. Commit `ff99d22` fixed the exact 025 migration ledger lookup after the first live queue read returned `DEPENDENCY_UNAVAILABLE`; commit `ffc139f` added GDS-confirmed survey archive action. Production migrations completed and the signed-in survey editor/empty assignment queue were verified. Mongo replica-set flow verified assignment fencing and the parent visibility barrier before and after result publication. Issues #615, #617, #619, #632, and #633 have source/deployment comments and are in the Project 14 In Progress lane pending full signed-in acceptance of authored/published surveys and actual coach-assignment/fill/result flows. #619 also remains open for source-standard quality/consent gates and richer result provenance. Global capability toggle UI, culture pulse, AI Coach KIDEX context, instrument wording provenance approval, and whole-app GDS adoption are not claimed complete.

## KIDEX remaining delivery and board reconciliation · 2026-12-02

Implemented KIDEX authoring/assignment/result-flow issues are marked `status:partial` until their end-to-end acceptance criteria close: #611, #615–#622, #625, and #631–#633. #626 remains the not-delivered Production conductor-to-family release gate. Not delivered: global role/function registry and console (#612/#613), instrument rights/provenance registry (#614), AI Coach KIDEX context (#623), anonymous culture pulse (#624), and original KIDEX weekly plans, longitudinal timeline, reliability alerts, and guided reassessment (#627–#630). The 2026-12-01 persona review also found incomplete Conductor route discoverability, confusing survey/result lifecycle wording, coach assignment scope confirmation, and no player KIDEX results UI. See the [requirements register](product-requirements.md) and [HLD/LLD](design/high-level-design.md).

## Product and source of truth

- The production website is [habigoal.com](https://habigoal.com); the application source repository is [`moldovancsaba/habi`](https://github.com/moldovancsaba/habi). The local production checkout is `/Users/Shared/Projects/habigoal`.
- The separate Prototype workspace's `prototype/habi` is a review prototype, not the production source. The directory rename does not rename the GitHub repository or Vercel project.
- The delivery board is [Project 14](https://github.com/users/moldovancsaba/projects/14). Issue status and current acceptance evidence are summarized below.
- The source/release index is [CHANGELOG.md](../CHANGELOG.md); it separates changes on GitHub `main` from deployments whose exact Production commit was verified.

## Production reachability

On 2026-11-30, anonymous GETs to `/`, `/api/health`, and `/api/ready` each returned HTTP 200. At the time of this check, Vercel reported Production deployment `dpl_HZ1iiG8Jdw7sBi2rXs6pASMXhUrF` as READY with `habigoal.com` and `www.habigoal.com` aliases. It was created after main commit `3c2ca2a`; the Vercel inspection response did not expose its source SHA, so the exact deployed commit remains unconfirmed.

In the existing authenticated production session, the admin page and the coach, parent, and player workspaces loaded on 2026-11-30. Switching among existing role memberships submitted the app's session-scope request; the original player scope was restored. No check-in, message, plan, invitation, role assignment, or other domain record was changed. A narrow keyboard and 390×844 reflow smoke check found no document-level horizontal overflow; the role navigation scrolls horizontally and keyboard focus scrolls offscreen items into view. Zoom, reduced motion, screen-reader behavior, full focus/contrast, error states, complete task flows, and AI answer quality remain unverified. After one role return, the player overview briefly showed the empty-check-in message while the timeline contained an existing check-in; reloading restored the summary. This one-time observation is logged on #606 and needs reproduction.

The local launchd service `com.doneisbetter.habi-worker` was running from the renamed checkout after its launcher and plist paths were updated. Process state does not prove provider readiness or an end-to-end job.

## Source and CI baseline

- GitHub `main` was `3c2ca2a` at the time of the 2026-11-30 production check. The local checkout is kept on `main`; this snapshot records the latest code/CI and Production evidence reviewed.
- Main CI run [46422162670](https://github.com/moldovancsaba/habi/actions/runs/46422162670) passed API coverage, application regression, lint, typecheck, build, and the `CI / web` aggregate on `3c2ca2a`. The branch protection rule was not changed.
- The Vercel Production deployment listed above reached READY after `3c2ca2a`. Its exact source SHA was not returned by `vercel inspect`; do not claim the serving build is commit `3c2ca2a` until that linkage is verified.

## Habi audit issues and board state

Project 14 was re-read on 2026-11-30. The 35-issue source-function audit pack has two completed/closed items (#572, #581) and 33 open items. #607 is a separate closed invitation fix. Project status and issue labels distinguish partial implementation from no implementation:

| Board status | Issues | Current evidence / remaining gate |
| --- | --- | --- |
| Done | #572, #581 | Closed with their existing acceptance evidence. Removed the stale `status:not-delivered` label. |
| Todo (NEXT) | #573–#575 | All have `Habi Audit Readiness: Ready` and `status:partial`. #573's manifest records 16 entries and 88 sections, but 12 originals remain unavailable and `complete=false`. #574 uses current GDS 6.11.0+ for the protected scope; a narrow keyboard/reflow smoke passed, but full accessibility acceptance remains. #575 has a synthetic gate, but no human-approved usefulness/naturalness pass. |
| Backlog (SOONER) | #576–#580 | Partial implementation, with `status:partial`. #576 and #578 are marked Ready; #577, #579, and #580 are Blocked. Remaining attempt/history, correction-race/full-state, and cancellation-race/recovery acceptance is recorded on the issue threads. |
| Backlog (SOONER) | #582–#603 | Planned/blocked follow-up work; no new delivery evidence was found in this review. |
| Roadmap (LATER) | #604–#605 | Conditional programme work; keep deferred until commissioned and reviewed source material exists. |
| Backlog (SOONER) | #606 | Blocked end-to-end source-to-outcome verification. The role smoke check did not trace a task; one player overview briefly showed an empty-check-in state despite timeline history, then recovered after reload. |

Current checkpoint comments: [#573](https://github.com/moldovancsaba/habi/issues/573#issuecomment-7278332309), [#574](https://github.com/moldovancsaba/habi/issues/574#issuecomment-7278816091), [#575](https://github.com/moldovancsaba/habi/issues/575#issuecomment-7229058617), [#576](https://github.com/moldovancsaba/habi/issues/576#issuecomment-7229058916), [#577](https://github.com/moldovancsaba/habi/issues/577#issuecomment-7229059136), [#578](https://github.com/moldovancsaba/habi/issues/578#issuecomment-7229059410), [#579](https://github.com/moldovancsaba/habi/issues/579#issuecomment-7229059721), [#580](https://github.com/moldovancsaba/habi/issues/580#issuecomment-7229060030), and [#606](https://github.com/moldovancsaba/habi/issues/606#issuecomment-7278816595). Project 14 evidence fields for #573, #574, and #606 link to the latest comments.

## Limits and next work

No human AI review, live provider operation, production domain-data writes, full task acceptance, or complete accessibility audit were performed on 2026-11-30. The partial keyboard/reflow smoke and the transient player overview observation are documented on #574 and #606; neither closes acceptance criteria. Keep open issues open. #573 still needs 12 unavailable source originals and rights/reviewer evidence; focused Drive searches did not find the originals. Continue #574's full representative-shell checks and #575's human-approved usefulness/naturalness review. Do not infer completeness from manifest counts or transport success.
