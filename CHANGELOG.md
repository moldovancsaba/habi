# Habi change and release notes

This file is the short, discoverable index of source changes and production releases. A merged commit is not evidence that it reached Production. Deployment IDs, verification detail, and limitations belong in the [deployment log](docs/deployment.md) and [verification log](docs/verification.md); the live status snapshot is [here](docs/current-status.md).

As checked on 2026-11-29, this repository has no published GitHub Releases or version tags. Entries below distinguish repository state from confirmed deployment state.

## Unreleased — PR #608

Repository and board reconciliation; not an application release.

- Correct the product boundary in documentation: this repository is the production Habi source for `habigoal.com`; the separate `prototype/habi` workspace is a review prototype.
- Update the architecture guide to separate implemented code/configuration from dated production evidence and correct the AI task description.
- Clarify misleading source comments around the legacy browser experience and timeline client model.
- Add the required `CI / web` check as an aggregate that fails unless both existing CI lanes pass; branch protection settings remain unchanged.
- Add this changelog and link it from the README.
- Record the owner-authorized Project 14 issue, label, status, and evidence-link reconciliation. No audit issue was closed.
- GitHub Actions passed both underlying lanes and the required `CI / web` aggregate on 2026-11-30. The PR remains open for its required approving review. No application behavior or production deployment changed; no local application tests were run for this documentation, comment, and CI configuration update.

## 2026-11-02 — Source changes on `main`

- `ca29865` (`#607`): preserve the invited user's first-login SSO approval acknowledgement.
- `f204c08`: preserve older timeline text and exact AI source links beyond the recent client cache.
- These commits are present in the source history. The 2026-11-29 status check did not identify the exact current Vercel deployment SHA, so it does not assert that these changes are live.

## Latest exact Production deployment evidence found

The 2026-10-30 verification entry records Vercel deployment `dpl_48Kr7dgNDqFVQgp4Zr4NW32wKXMw`, built from `3342950`, as READY in Production. That entry says the deployment carried documentation and worker files without application code changes. This is the latest exact deployment record located during this review, not a claim about the deployment currently serving `habigoal.com`; the 2026-11-29 public route check verified HTTP responses but did not inspect the serving deployment SHA or ID.

See the complete dated history in [docs/deployment.md](docs/deployment.md) and [docs/verification.md](docs/verification.md).
