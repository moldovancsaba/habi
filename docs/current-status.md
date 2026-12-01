# Habigoal production status

Checked **2026-12-01**. The production/source evidence below is current through the KIDEX Conductor access-clarity and self-revocation fix. Project 14 and issues #611–#633 reflect this partial implementation; no KIDEX integration issue is complete. Older dated records in `docs/verification.md` and the audit reports remain historical evidence.

## Latest source and production release

- `main` contains direct commit `0a1d020` (`fix: clarify KIDEX conductor access controls`). GitHub CI run [46667138091](https://github.com/moldovancsaba/habi/actions/runs/46667138091) passed all lanes.
- Vercel deployment [`dpl_HVggsZGLhSXwPDQAejYXajLZPjxQ`](https://habi-g35bwu83e-narimato.vercel.app) is READY and aliases `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. The live `/admin` page showed the current owner account's active grant, clear empty-selector state, no self-revoke control, and a notice that KIDEX survey workflows remain in development.
- GDS core, accessibility and compliance packages are upgraded to 6.11.0. The installed framework is Next.js 16.4.6; `npm audit --omit=dev` reported zero vulnerabilities.
- Vercel Production has `HABI_SUPERADMIN_EMAILS` configured for the owner-provided `moldovancsaba@gmail.com` account. The SSO token is only issued after approved Habi app access and matching verified email claims in the ID token and UserInfo; it is bound to the current SSO session and issuer/subject identity.
- Public checks: `/api/health` 200; `/admin` 200; anonymous `/api/admin/me` 401; `/auth/login?returnTo=%2Fadmin` redirects to DoneIsBetter OIDC. A live browser login showed “Habi superadmin · ellenőrzött SSO-identitás” and loaded account memberships and active roles, confirming the protected read path. No user-right mutation was made; preserve the membership-management workflow for the owner to operate.
- GDS is not fully adopted across the existing interface. The full scanner reports 62 findings, including legacy/static/generated paths and live screens; the checked-in targeted audit only enforces three files. The verified metro-timeline component gap and complete maintainer request/fallback list are in [the GDS gap document](gds/habigoal-gds-gap-request.md). Do not report whole-app GDS compliance.
- The Habi SSO superadmin role is distinct from the KIDEX Conductor grant. The owner account currently has both. Superadmin status alone does not grant KIDEX; the grant alone does not expose the not-yet-shipped survey editor/workflows or athlete data. Self-revocation is blocked in the UI and API. Survey CRUD, global role/function toggles, and per-athlete assignment are not implemented yet.

## KIDEX Conductor implementation checkpoint · 2026-12-01

Direct commit `6a150ff` implements the first slice for #611 and #631: a separate strict grant collection and additive migration, superadmin-only candidate/list/grant/revoke routes, transaction-bound content-free audit receipts, system-grant plus exact coach-assignment authorization helpers, and a GDS-only grant panel in `/admin`. The owner account has an active KIDEX Conductor grant, separate from Habi superadmin. Follow-up commit `0a1d020` clarifies the empty state, marks the signed-in account, blocks and audits self-revocation, and explains that KIDEX survey workflows are not shipped. CI passed and deployment `dpl_HVggsZGLhSXwPDQAejYXajLZPjxQ` is READY. The target athlete assignment rule is explicit: only the athlete's active tenant coach can grant one conductor access to one athlete and survey, with expiry and revocation. Issues #632 (assignment API) and #633 (coach assignment UI) are in Project 14 and sequenced before #617; native blockers are recorded. #611 and #631 remain In Progress; #632/#633 remain Backlog (SOONER). Assignment creation, survey CRUD, global capability registry/UI, attempts, scoring, review, publication, family results and AI context remain open in #612–#630. GDS migration across the whole Habi interface remains partial.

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
| Todo (NEXT) | #573–#575 | All have `Habi Audit Readiness: Ready` and `status:partial`. #573's manifest records 16 entries and 88 sections, but 12 originals remain unavailable and `complete=false`. #574 has GDS 6.8.0 and a protected audit scope; a narrow keyboard/reflow smoke passed, but full accessibility acceptance remains. #575 has a synthetic gate, but no human-approved usefulness/naturalness pass. |
| Backlog (SOONER) | #576–#580 | Partial implementation, with `status:partial`. #576 and #578 are marked Ready; #577, #579, and #580 are Blocked. Remaining attempt/history, correction-race/full-state, and cancellation-race/recovery acceptance is recorded on the issue threads. |
| Backlog (SOONER) | #582–#603 | Planned/blocked follow-up work; no new delivery evidence was found in this review. |
| Roadmap (LATER) | #604–#605 | Conditional programme work; keep deferred until commissioned and reviewed source material exists. |
| Backlog (SOONER) | #606 | Blocked end-to-end source-to-outcome verification. The role smoke check did not trace a task; one player overview briefly showed an empty-check-in state despite timeline history, then recovered after reload. |

Current checkpoint comments: [#573](https://github.com/moldovancsaba/habi/issues/573#issuecomment-7278332309), [#574](https://github.com/moldovancsaba/habi/issues/574#issuecomment-7278816091), [#575](https://github.com/moldovancsaba/habi/issues/575#issuecomment-7229058617), [#576](https://github.com/moldovancsaba/habi/issues/576#issuecomment-7229058916), [#577](https://github.com/moldovancsaba/habi/issues/577#issuecomment-7229059136), [#578](https://github.com/moldovancsaba/habi/issues/578#issuecomment-7229059410), [#579](https://github.com/moldovancsaba/habi/issues/579#issuecomment-7229059721), [#580](https://github.com/moldovancsaba/habi/issues/580#issuecomment-7229060030), and [#606](https://github.com/moldovancsaba/habi/issues/606#issuecomment-7278816595). Project 14 evidence fields for #573, #574, and #606 link to the latest comments.

## Limits and next work

No human AI review, live provider operation, production domain-data writes, full task acceptance, or complete accessibility audit were performed on 2026-11-30. The partial keyboard/reflow smoke and the transient player overview observation are documented on #574 and #606; neither closes acceptance criteria. Keep open issues open. #573 still needs 12 unavailable source originals and rights/reviewer evidence; focused Drive searches did not find the originals. Continue #574's full representative-shell checks and #575's human-approved usefulness/naturalness review. Do not infer completeness from manifest counts or transport success.
