# Habi change and release notes

This file is the short, discoverable index of source changes and production releases. A merged commit is not evidence that it reached Production. Deployment IDs, verification detail, and limitations belong in the [deployment log](docs/deployment.md) and [verification log](docs/verification.md); the live status snapshot is [here](docs/current-status.md).

As checked on 2026-11-30, this repository has no published GitHub Releases or version tags. Entries below distinguish repository state from confirmed deployment state.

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

The 2026-11-30 verification records Vercel deployment `dpl_GPKBfuQGA5T9KmZEoAB1uFcYcUpc` as READY after the latest main update, with `habigoal.com` and `www.habigoal.com` aliases. The Vercel inspection response did not expose its source SHA, so the exact deployed commit is not confirmed. The 2026-10-30 entry below remains the latest record with an explicitly verified source commit.

See the complete dated history in [docs/deployment.md](docs/deployment.md) and [docs/verification.md](docs/verification.md).
