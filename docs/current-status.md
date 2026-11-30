# Habigoal production status

Checked **2026-11-30**. Project 14 was read after refreshing evidence on #573 and #574; board status/labels remain as reconciled on 2026-11-27. Older dated records in `docs/verification.md` and the audit reports remain historical evidence.

## Product and source of truth

- The production website is [habigoal.com](https://habigoal.com); the application source repository is [`moldovancsaba/habi`](https://github.com/moldovancsaba/habi). The local production checkout is `/Users/Shared/Projects/habigoal`.
- The separate Prototype workspace's `prototype/habi` is a review prototype, not the production source. The directory rename does not rename the GitHub repository or Vercel project.
- The delivery board is [Project 14](https://github.com/users/moldovancsaba/projects/14). Issue status and current acceptance evidence are summarized below.
- The source/release index is [CHANGELOG.md](../CHANGELOG.md); it separates changes on GitHub `main` from deployments whose exact Production commit was verified.

## Production reachability

On 2026-11-30, anonymous GETs to `/`, `/api/health`, and `/api/ready` each returned HTTP 200. Vercel reports Production deployment `dpl_42igZKyFdrxrpp1mddDJjSmX2Tsn` as READY with `habigoal.com` and `www.habigoal.com` aliases. It was created immediately after PR #608 merged; the Vercel inspection response did not expose its source SHA, so the exact deployed commit remains unconfirmed.

In the existing authenticated production session, the admin page and the coach, parent, and player workspaces loaded on 2026-11-30. This was read-only navigation across the account's existing roles and records. No check-in, message, plan, invitation, role change, or database update was submitted. This smoke check does not establish a complete user task, source-to-outcome correctness, accessibility, or AI answer quality.

The local launchd service `com.doneisbetter.habi-worker` was running from the renamed checkout after its launcher and plist paths were updated. Process state does not prove provider readiness or an end-to-end job.

## Source and CI baseline

- GitHub `main` is `a7719e5` (2026-11-30), the merge commit for PR #608. The PR reconciled product identity, documentation, comments, a renamed local worker path, CI's required aggregate context, and the recorded board state; it did not add a product feature.
- Post-merge `main` CI run [46416833189](https://github.com/moldovancsaba/habi/actions/runs/46416833189) passed API coverage, application regression, lint, typecheck, build, and the `CI / web` aggregate. Earlier PR-head checks also passed. The branch protection rule was not changed.
- The Vercel Production deployment listed above reached READY after the merge. Its exact source SHA was not returned by `vercel inspect`; do not claim the serving build is commit `a7719e5` until that linkage is verified.

## Habi audit issues and board state

Project 14 was re-read on 2026-11-30. The 35-issue source-function audit pack has two completed/closed items (#572, #581) and 33 open items. #607 is a separate closed invitation fix. Project status and issue labels distinguish partial implementation from no implementation:

| Board status | Issues | Current evidence / remaining gate |
| --- | --- | --- |
| Done | #572, #581 | Closed with their existing acceptance evidence. Removed the stale `status:not-delivered` label. |
| Todo (NEXT) | #573–#575 | All have `Habi Audit Readiness: Ready` and `status:partial`. #573's manifest records 16 entries and 88 sections, but 12 originals remain unavailable and `complete=false`. #574 has GDS 6.8.0 and a protected audit scope; legacy screens and full browser/accessibility acceptance remain. #575 has a synthetic gate, but no human-approved usefulness/naturalness pass. |
| Backlog (SOONER) | #576–#580 | Partial implementation, with `status:partial`. #576 and #578 are marked Ready; #577, #579, and #580 are Blocked. Remaining attempt/history, correction-race/full-state, and cancellation-race/recovery acceptance is recorded on the issue threads. |
| Backlog (SOONER) | #582–#603 | Planned/blocked follow-up work; no new delivery evidence was found in this review. |
| Roadmap (LATER) | #604–#605 | Conditional programme work; keep deferred until commissioned and reviewed source material exists. |
| Backlog (SOONER) | #606 | Blocked end-to-end source-to-outcome verification. The 2026-11-30 role smoke check did not trace a real task from source through outcome. |

Current checkpoint comments: [#573](https://github.com/moldovancsaba/habi/issues/573#issuecomment-7278332309), [#574](https://github.com/moldovancsaba/habi/issues/574#issuecomment-7278332879), [#575](https://github.com/moldovancsaba/habi/issues/575#issuecomment-7229058617), [#576](https://github.com/moldovancsaba/habi/issues/576#issuecomment-7229058916), [#577](https://github.com/moldovancsaba/habi/issues/577#issuecomment-7229059136), [#578](https://github.com/moldovancsaba/habi/issues/578#issuecomment-7229059410), [#579](https://github.com/moldovancsaba/habi/issues/579#issuecomment-7229059721), [#580](https://github.com/moldovancsaba/habi/issues/580#issuecomment-7229060030), and [#606](https://github.com/moldovancsaba/habi/issues/606#issuecomment-7229060283). The updated Project 14 evidence fields for #573 and #574 link to the latest comments.

## Limits and next work

No human AI review, live provider operation, production data writes, full task acceptance, or accessibility audit were performed on 2026-11-30. The authenticated role smoke check is documented on #574 and did not close any acceptance criteria. Keep open issues open. Start with #573: the manifest still has 12 unavailable source originals; focused Drive searches did not find them, and rights/reviewer evidence remains outstanding. Continue #574's representative-shell accessibility checks and #575's human-approved usefulness/naturalness review. Do not infer completeness from manifest counts or transport success.
