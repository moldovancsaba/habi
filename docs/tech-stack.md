# Habi technical stack

KIDEX source content and publication approvals are stored as separate versioned JSON registries so governance updates do not alter the source-content digest. The server validates both registries at startup and blocks sourced survey submission/publication until every required approval is evidence-backed.

**Reviewed:** 2026-12-03
**Production deployed source:** v0.2.55 (`d1e145ba2b97a4b0b17bd7544385bdd3e54130a4`), exact-SHA CI [47100430895](https://github.com/moldovancsaba/habi/actions/runs/47100430895), READY Production deployment [`dpl_HHCbzzutMN3jRB5Xu7rnH9iCBfdi`](https://vercel.com/narimato/habi/dpl_HHCbzzutMN3jRB5Xu7rnH9iCBfdi). GDS umbrella/core/theme/admin packages are locked to 6.13.0. The version is a pre-1.0 private application marker, not an npm publication. Migration 032 aligned the idempotency validator with the `PATCH` contract; `conductor.kidex_surveys` and `coach.kidex_assignments` are enabled at revision 2. Child-specific KIDEX assignment/assessment/result routes are fail-closed until approved controller and retention policies are registered. Conductor assessment/review, parent/coach/player results and Culture Pulse remain off. The Admin UI does not expose exact migration checksums.

This inventory records the checked-in runtime and dependencies. Production activation and provider configuration are verified per release in [current status](current-status.md) and [deployment history](deployment.md); this file contains no secrets.

## Runtime and dependencies

| Layer                        | Technology                                                           | Repository source / constraint                                                                                                                            |
| ---------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web application and API      | Next.js 16.4.6, React / React DOM 19.3.0, TypeScript 5               | `package.json`; Next App Router under `src/app`                                                                                                           |
| Node.js runtime              | Node.js 24.x                                                         | `.nvmrc`, `package.json` engine, CI setup and linked Vercel project                                                                                       |
| UI and accessibility system  | `@sovereignsquad/gds`, `gds-a11y`, and `gds-compliance` 6.13.0       | GDS is mandatory for all UI changes. Whole-app migration remains partial; see `gds-adoption.json` and [GDS gap/request](gds/habigoal-gds-gap-request.md). |
| Validation                   | Ajv 8.20.0 and Ajv formats 3.0.1                                     | API JSON Schema, domain validation, Mongo validators                                                                                                      |
| Database client              | MongoDB Node driver 7.7.0+                                           | Replica-set transactions, compare-and-set revisions, idempotency receipts                                                                                 |
| Hosted web/runtime           | Vercel, `fra1` region                                                | `vercel.json`; production host `habigoal.com`                                                                                                             |
| Canonical hosted persistence | MongoDB Atlas database `habi`                                        | Server-side only. Local acceptance uses an isolated localhost replica set.                                                                                |
| Authentication               | DoneIsBetter OpenID Connect (OIDC)                                   | Authorization Code + PKCE, verified issuer/subject identities, session-bound Habi permissions                                                             |
| Background processing        | Python 3.9+ outbound worker, managed with `uv`                       | `worker/`; no direct Atlas or browser session credentials. The worker dependency list is maintained in `worker/pyproject.toml` and `worker/uv.lock`.      |
| Hosted AI                    | Shared HTTPS AI service called by the worker                         | Provider/model/data handling are deployment-specific; do not infer them from local tests.                                                                 |
| Local synthetic AI           | Ollama `qwen2.5:7b`                                                  | Synthetic localhost workflow only; never Production evidence.                                                                                             |
| Upload scanning              | ClamAV (`clamscan`) on worker host                                   | Required for local PDF scan workflow; scanner freshness/configuration is operational state.                                                               |
| Package manager              | npm with committed `package-lock.json`; Python `uv` with frozen lock | CI and Production use Node 24; `npm ci` and lockfiles are authoritative.                                                                                  |
| CI and Production delivery   | GitHub Actions, authenticated Vercel CLI                             | Production Git auto-deployment is disabled for `main`; `npm run release:production` gates exact-SHA deploy on successful `CI / web`.                      |

## Product and code boundaries

- `src/app`: Next.js UI and same-origin API routes.
- `src/lib/workflows`: validated domain workflows, persistence transitions and result DTOs.
- `src/lib/kidex`: KIDEX authority, instrument inventory and survey-content rules.
- `src/lib/database/migrations`: additive, checksummed MongoDB migrations.
- `contracts`: API, policy, schemas, requirement fixtures and KIDEX normative contracts.
- `worker`: outbound job polling, authorized context fetch, AI routing and file scanning.
- `docs/design`: high-level and low-level design; `docs/releases`: versioned release records.

## Release and version semantics

The root package is private. Its SemVer value is the Habi source/release marker and does not publish an npm package. The Python worker has its own package version; change it only when the worker itself changes. A Git tag and GitHub Release record the application release. A tag does not prove deployment: the release page must link the exact CI run and Production deployment evidence, and must say when the host does not expose a source SHA.

For `0.y.z` releases, increment `y` for a backward-compatible feature set and `z` for compatible fixes/docs-only follow-up; `1.0.0` requires explicit product/acceptance readiness, not just a successful build. Database schema changes remain separately numbered migrations and do not follow the app package number.
## KIDEX Culture Pulse storage

The anonymous Culture Pulse uses two strict MongoDB collections and a checksummed additive migration. Only aggregate sums/count and token lifecycle hashes are persisted; the browser carries invitations in URL fragments and request bodies. GDS 6.13.0 supplies the conductor and respondent UI. Activation additionally requires an approved controller policy, retention policy and instrument governance record. The current policy artifact is explicitly a draft and production capability defaults off.
