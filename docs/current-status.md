# Habigoal production status

Checked **2026-11-29**. Project 14 and the audit issue labels were last changed on 2026-11-27 and read back unchanged on 2026-11-29. This is the current operational snapshot; older dated records in `docs/verification.md` and the audit reports remain historical evidence.

## Product and source of truth

- The production website is [habigoal.com](https://habigoal.com); the application source repository is [`moldovancsaba/habi`](https://github.com/moldovancsaba/habi). The local production checkout is `/Users/Shared/Projects/habigoal`.
- The separate Prototype workspace's `prototype/habi` is a review prototype, not the production source. The directory rename does not rename the GitHub repository or Vercel project.
- The delivery board is [Project 14](https://github.com/users/moldovancsaba/projects/14). Issue status and current acceptance evidence are summarized below.
- The source/release index is [CHANGELOG.md](../CHANGELOG.md); it separates changes on GitHub `main` from deployments whose exact Production commit was verified.

## Production reachability

On 2026-11-29, anonymous GETs to `/`, `/api/health`, and `/api/ready` each returned HTTP 200. The exact current Vercel deployment SHA/ID was not re-inspected. These public checks do not verify an authenticated player, parent, or coach journey, production data mutation, source-to-outcome correctness, accessibility, or AI answer quality.

The local launchd service `com.doneisbetter.habi-worker` was running from the renamed checkout after its launcher and plist paths were updated. Process state does not prove provider readiness or an end-to-end job.

## Source and CI baseline

- At the start of this check, GitHub `main` was `5414990` (2026-11-03); the latest functional code baseline recorded in the handover is `ca29865` (2026-11-02). The difference from that functional baseline is documentation-only.
- The latest successful `main` Contract integrity run was [41630569708](https://github.com/moldovancsaba/habi/actions/runs/41630569708) on 2026-11-03. The last recorded functional-release suite was 285 application tests with zero failures/skips; the worker suite had 119 passing tests. These are historical run results, not rerun on this status check.
- The documentation and local path updates are committed on PR #608's `docs/board-review-journal` branch. The production feature source is unchanged relative to `main`; the PR contains the directory-rename path fix, status/identity documentation, and the recorded board reconciliation. GitHub `main` remains at `5414990` until that protected PR is reviewed and merged.
- On 2026-11-30, the PR workflow was updated to emit the required `CI / web` context as an aggregate of API coverage and application regression. The branch protection rule itself is unchanged; an approving review is still required.
- The PR-head `CI / web`, API coverage, and application regression checks all passed on 2026-11-30 (workflow runs [46414456990](https://github.com/moldovancsaba/habi/actions/runs/46414456990) and [46414450373](https://github.com/moldovancsaba/habi/actions/runs/46414450373)). This satisfies the configured status-check gate for that head; it does not satisfy the separate review gate.

## Habi audit issues and board state

Project 14 was re-read on 2026-11-29; its issue columns and evidence fields still match the 2026-11-27 reconciliation. The 35-issue source-function audit pack has two completed/closed items (#572, #581) and 33 open items. #607 is a separate closed invitation fix. Project status and issue labels now distinguish partial implementation from no implementation:

| Board status | Issues | Current evidence / remaining gate |
| --- | --- | --- |
| Done | #572, #581 | Closed with their existing acceptance evidence. Removed the stale `status:not-delivered` label. |
| Todo (NEXT) | #573–#575 | All have `Habi Audit Readiness: Ready` and `status:partial`. #573's manifest records 16 entries and 88 sections, but 12 originals remain unavailable and `complete=false`. #574 has GDS 6.8.0 and a protected audit scope; legacy screens and full browser/accessibility acceptance remain. #575 has a synthetic gate, but no human-approved usefulness/naturalness pass. |
| Backlog (SOONER) | #576–#580 | Partial implementation, with `status:partial`. #576 and #578 are marked Ready; #577, #579, and #580 are Blocked. Remaining attempt/history, correction-race/full-state, and cancellation-race/recovery acceptance is recorded on the issue threads. |
| Backlog (SOONER) | #582–#603 | Planned/blocked follow-up work; no new delivery evidence was found in this review. |
| Roadmap (LATER) | #604–#605 | Conditional programme work; keep deferred until commissioned and reviewed source material exists. |
| Backlog (SOONER) | #606 | Blocked end-to-end source-to-outcome verification. Public route health is not authenticated browser proof. |

Current checkpoint comments: [#573](https://github.com/moldovancsaba/habi/issues/573#issuecomment-7229058103), [#574](https://github.com/moldovancsaba/habi/issues/574#issuecomment-7229058356), [#575](https://github.com/moldovancsaba/habi/issues/575#issuecomment-7229058617), [#576](https://github.com/moldovancsaba/habi/issues/576#issuecomment-7229058916), [#577](https://github.com/moldovancsaba/habi/issues/577#issuecomment-7229059136), [#578](https://github.com/moldovancsaba/habi/issues/578#issuecomment-7229059410), [#579](https://github.com/moldovancsaba/habi/issues/579#issuecomment-7229059721), [#580](https://github.com/moldovancsaba/habi/issues/580#issuecomment-7229060030), and [#606](https://github.com/moldovancsaba/habi/issues/606#issuecomment-7229060283). Evidence fields on the corresponding board cards link to these comments.

## Limits and next work

No tests, authenticated browser flows, human AI review, live provider operation, or production data writes were performed on 2026-11-29. Keep the open issues open. Next executable work is #573–#575; proceed into R1 only after respecting the native dependencies and current readiness fields. Obtain missing source originals/rights evidence and a human review process; do not infer completeness from manifest counts or transport success.
