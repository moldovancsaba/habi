# Habigoal production status

Checked **2026-11-30**. Project 14 was read after refreshing evidence on #573, #574, and #606; board status/labels remain as reconciled on 2026-11-27. Older dated records in `docs/verification.md` and the audit reports remain historical evidence.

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
