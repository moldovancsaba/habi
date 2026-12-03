## Habi v0.2.55 · KIDEX child-data policy gate · Production · 2026-12-03

Exact-SHA CI [47100430895](https://github.com/moldovancsaba/habi/actions/runs/47100430895) passed for `d1e145ba2b97a4b0b17bd7544385bdd3e54130a4`. Guarded Vercel Production deployment [`dpl_HHCbzzutMN3jRB5Xu7rnH9iCBfdi`](https://vercel.com/narimato/habi/dpl_HHCbzzutMN3jRB5Xu7rnH9iCBfdi) is READY at `https://habi-ptvdgeb7t-narimato.vercel.app`; all three production aliases are assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. KIDEX child-specific assignment creation, Conductor assessment reads/writes and family/coach/player result reads now require approved controller and retention policies; the current draft references fail closed with `POLICY_CONFIGURATION_REQUIRED`. Coach revocation remains available. No policy reference or athlete/KIDEX data changed. No local test suites were run; remote CI passed the configured checks. See [v0.2.55 release record](releases/v0.2.55.md).

## Habi v0.2.54 · KIDEX score precision and coach assignments · Production · 2026-12-03

Exact-SHA CI [47094518414](https://github.com/moldovancsaba/habi/actions/runs/47094518414) passed for `a7512c87c1dde2bd1498b700081f5af977e3580f`. Guarded Vercel Production deployment [`dpl_cb9rDVWfr6jjmDRXxHZdfoQn8Y95`](https://vercel.com/narimato/habi/dpl_cb9rDVWfr6jjmDRXxHZdfoQn8Y95) is READY at `https://habi-h8zmff7yu-narimato.vercel.app`; all three production aliases are assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. The weighted KIDEX score now follows the pinned source precision; existing immutable snapshots remain unchanged. After owner confirmation, `coach.kidex_assignments` is enabled globally at revision 2 alongside `conductor.kidex_surveys` revision 2. No assignment or athlete assessment data was created. Assessment fill/review, results and Culture Pulse remain disabled; instrument approval and full accessibility/persona acceptance remain open. No local test suites were run. See [v0.2.54 release record](releases/v0.2.54.md).

## Habi v0.2.53 · KIDEX capability validator repair · Production · 2026-12-03 (historical)

Exact-SHA CI [47088338056](https://github.com/moldovancsaba/habi/actions/runs/47088338056) passed for `7e4e5c4f5a14e10b6bd0447bcb727b820a72d34d`. Guarded Vercel Production deployment [`dpl_9GnRQt4sfWXkmhGbBYTptk7Py7dm`](https://vercel.com/narimato/habi/dpl_9GnRQt4sfWXkmhGbBYTptk7Py7dm) is READY at `https://habi-cctrmfynt-narimato.vercel.app`; all three production aliases are assigned. The release guard verified `/api/health` 200, `/api/ready` 200 and anonymous `/api/kidex/access` 401.

The signed-in Habi Superadmin ran the Admin database update. It completed and preserved existing policy references; the UI does not expose exact checksums for migration receipts 029–032. The user-confirmed `conductor.kidex_surveys` toggle then succeeded at revision 2 and the Conductor survey library loaded with draft creation. No survey or athlete assessment data changed. Other KIDEX capabilities remain disabled. See [v0.2.53 release record](releases/v0.2.53.md).

## Habi v0.2.52 · KIDEX capability diagnostics · Production · 2026-12-03 (historical)

Exact-SHA CI [47082371056](https://github.com/moldovancsaba/habi/actions/runs/47082371056) passed for `79be2a1409bc66428afedc370314df14d7d78445`. Guarded Vercel Production deployment [`dpl_zx9mqec2Ygras89bCqWdqx9H2EdW`](https://vercel.com/narimato/habi/dpl_zx9mqec2Ygras89bCqWdqx9H2EdW) is READY at `https://habi-g76k74u55-narimato.vercel.app`; production aliases are assigned, health/readiness returned 200 and anonymous KIDEX access returned 401. The authenticated Admin idempotent database update reported completion and preserved existing policy references; the UI does not expose exact checksummed ledger rows for migrations 029–031. v0.2.51 capability activation failed with MongoDB validator 121; v0.2.52 retains its console error and adds redacted validator-stage diagnostics. No retry or capability/data change has occurred since v0.2.52 deployed. See [v0.2.52 release record](releases/v0.2.52.md).

## Habi v0.2.50 · KIDEX result lifecycle · Production · 2026-12-03

Exact-SHA CI [47007129620](https://github.com/moldovancsaba/habi/actions/runs/47007129620) passed for `607bfc2c163a69cbb28ab5e072c5c4323439b278`. Production deployment [`dpl_29isjMqoCUbfuEmQVb2BeGsJUdYk`](https://vercel.com/narimato/habi/dpl_29isjMqoCUbfuEmQVb2BeGsJUdYk) is READY at `https://habi-iltly5x48-narimato.vercel.app`. `https://habigoal.com/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Migrations 029/030 remain unconfirmed in Habi Admin. The new attempt routes fail closed until the exact ledger receipts and collections are present. KIDEX capabilities remain disabled. No local test suites were run and no PR was opened. See [v0.2.50 release record](releases/v0.2.50.md).

## Habi v0.2.49 · KIDEX quality snapshots · Production · 2026-12-03

Source `1179064e19690dba73964b51b3ae5b70ab1b1847` passed [exact-SHA GitHub CI 47003583463](https://github.com/moldovancsaba/habi/actions/runs/47003583463) and deployed READY as [`dpl_Fqks9isfVxxMExTsZjYgJP5WuXnp`](https://vercel.com/narimato/habi/dpl_Fqks9isfVxxMExTsZjYgJP5WuXnp). `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Migration 029 was not confirmed in the Admin ledger; no KIDEX capabilities were enabled. At the time of this v0.2.49 deployment record, the latest tagged GitHub Release was v0.2.48.

## Habi v0.2.48 · KIDEX Culture Pulse · Production · 2026-12-03

Source `7ad9c07af80f945c4c2bbb068605825d2715dada` passed exact-SHA CI [46994984696](https://github.com/moldovancsaba/habi/actions/runs/46994984696). Guarded deployment [`dpl_4UvNFJkubus3jSoputSMnBGpR4MF`](https://vercel.com/narimato/habi/dpl_4UvNFJkubus3jSoputSMnBGpR4MF) is READY at `https://habi-dqudsw0e8-narimato.vercel.app`; `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com` are assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Authenticated Admin reported database update complete and existing policy references preserved, but does not show the exact migration ledger checksum. Culture Pulse remains unavailable because the global capability is off and its policy/instrument approvals are not approved. No capability settings or athlete/survey data changed.

## Habi v0.2.47 · KIDEX AI Coach context · Production · 2026-12-02

Source `94e40f759ba6a3aedcd7b8e4a25346ab635cb2ff` passed exact-SHA GitHub CI [46988296455](https://github.com/moldovancsaba/habi/actions/runs/46988296455). The guarded release created READY deployment [`dpl_5qjkg8WUbYhTY6QaWZP7pTrcvByU`](https://vercel.com/narimato/habi/dpl_5qjkg8WUbYhTY6QaWZP7pTrcvByU), URL `https://habi-dqzdz46jf-narimato.vercel.app`, and assigned `habigoal.com`, `www.habigoal.com`, `habi.doneisbetter.com`. Alias checks returned `/api/health` 200, `/api/ready` 200 and anonymous `/api/kidex/access` 401. No local test suites ran; no KIDEX setting or athlete/survey record changed. The deployed AI Coach source adapter remains unavailable for Production data while the role-specific KIDEX switches are disabled. See [v0.2.47 release record](releases/v0.2.47.md).

## Habi v0.2.46 · KIDEX source publication approval gate · Production · 2026-12-02

Source `86809321be4fc36f60d20e9c24fe8ce4988d6e65` passed [GitHub CI 46982485576](https://github.com/moldovancsaba/habi/actions/runs/46982485576) and is live in READY Vercel deployment [`dpl_qtLxi6U8sZv68yN1AEYuHvJSuC3C`](https://vercel.com/narimato/habi/dpl_qtLxi6U8sZv68yN1AEYuHvJSuC3C) at https://habi-j33i248lf-narimato.vercel.app. All production aliases are assigned; `/api/health` and `/api/ready` returned 200 and anonymous `/api/kidex/access` returned 401. Original KIDEX source publication now fails closed until rights, intended-population, consent-basis and scoring-parity approvals are documented. Draft authoring remains available. All four governance gates are unverified. No KIDEX capability settings or athlete/survey data changed. No local test suites were run. See [v0.2.46 release record](releases/v0.2.46.md).

Guarded deployment command: `npm run release:production`; exact-SHA CI is a mandatory precondition.

## Habi v0.2.45 · KIDEX capability settings route · Production · 2026-12-02

Exact-SHA CI [46978633880](https://github.com/moldovancsaba/habi/actions/runs/46978633880) passed for `749ca4bbf62136a46e089da608e45b8468bb4a2d`. Production deployment [`dpl_AModyqntvk3q2iz7FsM4QG5W8tDn`](https://vercel.com/narimato/habi/dpl_AModyqntvk3q2iz7FsM4QG5W8tDn) is READY; all aliases assigned; `/api/health` and `/api/ready` returned 200; anonymous KIDEX access returned 401. The survey page now links disabled-capability states to the console. No setting or data changed.

## Habi v0.2.44 · KIDEX disabled-capability explanation · Production · 2026-12-02

Exact-SHA CI [46976677330](https://github.com/moldovancsaba/habi/actions/runs/46976677330) passed for `d52e5b0fcb287a6833696a770b3a54dc6f5e2f7a`. Production deployment [`dpl_EKJqXCVhaGh2FneLy1up7pZF6zpE`](https://vercel.com/narimato/habi/dpl_EKJqXCVhaGh2FneLy1up7pZF6zpE) is READY; aliases assigned; `/api/health` and `/api/ready` returned 200, anonymous KIDEX access returned 401. Signed-in production access was confirmed as active, while the survey API returned `CAPABILITY_DISABLED`; the UI now explains that global switch state. No settings or data changed.

## Habi v0.2.43 · GDS linked-player panels · Production · 2026-12-02

Source `caa2df24795ebb79b1ed784436b0af7a6ca0f068` passed [exact-SHA CI 46974931335](https://github.com/moldovancsaba/habi/actions/runs/46974931335) and deployed READY as [`dpl_4idpnb9beBtBec8kPxbBxnjq1Fb2`](https://vercel.com/narimato/habi/dpl_4idpnb9beBtBec8kPxbBxnjq1Fb2). Aliases `habigoal.com`, `www.habigoal.com` and `habi.doneisbetter.com` were assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401.

## Habi v0.2.42 · GDS player overview · Production · 2026-12-02

Source `62304a0b7d2f5fccd0c732797c4196945406d2e1` passed exact-SHA [46973911828](https://github.com/moldovancsaba/habi/actions/runs/46973911828). Guarded Vercel deployment [`dpl_FvtQf6GncXhjPTp2oe2xGetNiBdv`](https://vercel.com/narimato/habi/dpl_FvtQf6GncXhjPTp2oe2xGetNiBdv) reached READY at `https://habi-80qtgz21z-narimato.vercel.app`; production aliases `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com` were assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. The player overview now uses GDS 6.13.0 `SectionPanel`, `SemanticButton`, and `GdsInline` for the daily check-in entry, timeline navigation, goal reminders, response-based conversation prompts and reminder controls. Existing navigation, reminder mutation and save handlers are unchanged. No local test suites were run; remote GitHub CI ran the repository release gate. No athlete/KIDEX data changed. Whole-app GDS adoption and full authenticated accessibility acceptance remain open.

## Habi v0.2.41 · GDS daily check-in section · Production · 2026-12-02

Source `58541870e98e25ee30a99126870c6daf56b3ea2a` passed exact-SHA [46971958954](https://github.com/moldovancsaba/habi/actions/runs/46971958954). Guarded Vercel deployment [`dpl_84tTG8Spdy93EKpktHzH2QLPaBo7`](https://vercel.com/narimato/habi/dpl_84tTG8Spdy93EKpktHzH2QLPaBo7) reached READY at `https://habi-j6sy4ik32-narimato.vercel.app`; production aliases `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com` were assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. The athlete daily check-in section now uses GDS 6.13.0 `SectionPanel`; question order, answer persistence, resume and save contracts are unchanged. No local test suites were run; remote GitHub CI ran the repository release gate. No athlete/KIDEX data changed. Whole-app GDS adoption and full authenticated accessibility acceptance remain open.

## Habi v0.2.40 · GDS unsent-text confirmations · Production · 2026-12-02

Source `3a413a06e68d66cd7b7f188fac2c3adfcefdf252` passed exact-SHA [GitHub CI 46969206776](https://github.com/moldovancsaba/habi/actions/runs/46969206776). Guarded Vercel deployment [`dpl_NUst557B5fhSwxC8FR3eGZ8oRXPN`](https://vercel.com/narimato/habi/dpl_NUst557B5fhSwxC8FR3eGZ8oRXPN) reached READY at `https://habi-c9fod84yu-narimato.vercel.app`; aliases `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com` were assigned. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Native browser confirms for abandoning an unsent observation and closing AI Coach with unsent text now use GDS confirmation dialogs. No local test suites were run; remote CI ran the repository release gate. No athlete/KIDEX data changed. This does not constitute full authenticated browser or accessibility acceptance.

# Habi deployment and operations
## Habi v0.2.39 · GDS reflection, practice and plan follow-up fields · Production · 2026-12-02

Source `c75fc242fcd5f9a7a1cc80c813b0480559f35d1e` passed exact-SHA [GitHub CI 46967973274](https://github.com/moldovancsaba/habi/actions/runs/46967973274). Guarded Vercel deployment [`dpl_Ef5MAPdRjTANh4bM7MuzinjnvNeV`](https://vercel.com/narimato/habi/dpl_Ef5MAPdRjTANh4bM7MuzinjnvNeV) reached READY at `https://habi-bb4c2bifm-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Monthly reflection, practice feedback and assigned-plan follow-up controls use GDS. No local test suites were run; no athlete/KIDEX data changed. See [v0.2.39 release notes](releases/v0.2.39.md).

## Habi v0.2.38 · GDS goal, routine and reflection fields · Production · 2026-12-02

Source `f4b8924035f64d33c6d85265f94daa8ebcbc9169` passed exact-SHA [GitHub CI 46967137886](https://github.com/moldovancsaba/habi/actions/runs/46967137886). Guarded Vercel deployment [`dpl_5wPBnv8KDNbTSTEgnvvwbhFFG6T8`](https://vercel.com/narimato/habi/dpl_5wPBnv8KDNbTSTEgnvvwbhFFG6T8) reached READY at `https://habi-4rogk95b6-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Goal edit/review, routine capture and reflection controls now use GDS. No local test suites were run; no athlete/KIDEX data changed. See [v0.2.38 release notes](releases/v0.2.38.md).

## Habi v0.2.37 · GDS athlete goal and support preparation fields · Production · 2026-12-02

Source `01e239f291cd52ad78fe7c2e7d19bf7859d316bd` passed exact-SHA [GitHub CI 46965737628](https://github.com/moldovancsaba/habi/actions/runs/46965737628). Guarded Vercel deployment [`dpl_EuL3s9M3A1cqKAeaiEqn6WutJd36`](https://vercel.com/narimato/habi/dpl_EuL3s9M3A1cqKAeaiEqn6WutJd36) reached READY at `https://habi-kln033kon-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Athlete goal and support-preparation controls now use GDS components. No local test suites were run; no athlete/KIDEX data changed. See [v0.2.37 release notes](releases/v0.2.37.md).

## Habi v0.2.36 · GDS knowledge and guided entry fields · Production · 2026-12-02

Source `d6cdf92fbeb592ba6085ac18259f7f0a5ce91805` passed exact-SHA [GitHub CI 46964936279](https://github.com/moldovancsaba/habi/actions/runs/46964936279). Guarded Vercel deployment [`dpl_EawttZEWcekuZKDy86hnveUJkt5m`](https://vercel.com/narimato/habi/dpl_EawttZEWcekuZKDy86hnveUJkt5m) reached READY at `https://habi-mzct1zum7-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Knowledge search and guided-entry controls use GDS fields. No local test suites were run; no athlete/KIDEX data changed. See [v0.2.36 release notes](releases/v0.2.36.md).

## Habi v0.2.35 · GDS timeline filters · Production · 2026-12-02

Source `935efa904ac0242e466e635b699cb40462cb7146` passed exact-SHA [GitHub CI 46964178724](https://github.com/moldovancsaba/habi/actions/runs/46964178724). Guarded Vercel deployment [`dpl_9PgySD4ZZEezEXALKGXRUy8BcRfN`](https://vercel.com/narimato/habi/dpl_9PgySD4ZZEezEXALKGXRUy8BcRfN) reached READY at `https://habi-bucex1tf6-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Timeline event/source/time/day filters now use GDS controls. No local test suites were run; no athlete/KIDEX data changed. See [v0.2.35 release notes](releases/v0.2.35.md).

## Habi v0.2.34 · GDS plan follow-up and coach material fields · Production · 2026-12-02

Source `5d727b030d692cbc97d40c37ee5044aeede9c5ca` passed exact-SHA [GitHub CI 46963308420](https://github.com/moldovancsaba/habi/actions/runs/46963308420). Guarded Vercel deployment [`dpl_A3zXvM9UAXU536V8f3X1PJoRpZ9C`](https://vercel.com/narimato/habi/dpl_A3zXvM9UAXU536V8f3X1PJoRpZ9C) reached READY at `https://habi-e7v0ehef2-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Plan follow-up and coach material controls use GDS Admin fields; existing contracts are unchanged. No local test suites were run; no athlete/KIDEX data changed. See [v0.2.34 release notes](releases/v0.2.34.md).

## Habi v0.2.33 · GDS observation and question fields · Production · 2026-12-02

Source `88dfd14bc75da684440e4cbcc4669fa0c325354c` passed exact-SHA [GitHub CI 46962440284](https://github.com/moldovancsaba/habi/actions/runs/46962440284). Guarded Vercel deployment [`dpl_8AWNpQFGxpqPc6Vwv4TQ3NcJknjL`](https://vercel.com/narimato/habi/dpl_8AWNpQFGxpqPc6Vwv4TQ3NcJknjL) reached READY at `https://habi-aqcgmr31y-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Observation capture and parent/coach question fields now use GDS Admin controls; API and persistence are unchanged. No local test suites were run; no athlete/KIDEX data changed. See [v0.2.33 release notes](releases/v0.2.33.md).

## Habi v0.2.32 · GDS coach shared-plan fields · Production · 2026-12-02

Source `03ad934bc2dcee29b951a24f6c0a4bf3698210ab` passed exact-SHA [GitHub CI 46961268929](https://github.com/moldovancsaba/habi/actions/runs/46961268929). Guarded Vercel deployment [`dpl_6dJyptRPB68GY8PMcpTtnmPXTKwZ`](https://vercel.com/narimato/habi/dpl_6dJyptRPB68GY8PMcpTtnmPXTKwZ) reached READY at `https://habi-es1rxsh23-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Coach shared-plan fields use GDS Admin controls; plan API and persistence are unchanged. No local test suites were run; no athlete/KIDEX data changed. See [v0.2.32 release notes](releases/v0.2.32.md).

## Habi v0.2.31 · GDS role request and reminders · Production · 2026-12-02

Source `7a09d0f50bb7a7c05076deb76ece78fee8854533` passed exact-SHA [GitHub CI 46960047866](https://github.com/moldovancsaba/habi/actions/runs/46960047866). Guarded Vercel deployment [`dpl_3HDdb3eS4hzHJWJGKcC5N7G2e9vT`](https://vercel.com/narimato/habi/dpl_3HDdb3eS4hzHJWJGKcC5N7G2e9vT) reached READY at `https://habi-2lqk74x45-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Role-request and reminder fields now use GDS controls. No local test suites were run, and no athlete/KIDEX data changed. See [v0.2.31 release notes](releases/v0.2.31.md).

## Habi v0.2.30 · GDS multi-role workspace actions · Production · 2026-12-02

Source `7d4a459a12a2495f439f488e1adc4accd4443797` passed exact-SHA [GitHub CI 46959033026](https://github.com/moldovancsaba/habi/actions/runs/46959033026). Guarded Vercel deployment [`dpl_489Q9D769kEP2q6cV4ZnrgSkR3Qv`](https://vercel.com/narimato/habi/dpl_489Q9D769kEP2q6cV4ZnrgSkR3Qv) reached READY at `https://habi-kvpxfsb7n-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Multi-role workspace actions now use GDS `Button`; native fields remain. No local test suites were run, and no athlete/KIDEX data changed. See [v0.2.30 release notes](releases/v0.2.30.md).

## Habi v0.2.29 · GDS AI Coach controls · Production · 2026-12-02

Source `555b4c00f34512eeb76608a209837b50094bae5d` passed exact-SHA [GitHub CI 46958064468](https://github.com/moldovancsaba/habi/actions/runs/46958064468). Guarded Vercel deployment [`dpl_7NmiHVmvUoVZSXcWyMPpkjFVAgHN`](https://vercel.com/narimato/habi/dpl_7NmiHVmvUoVZSXcWyMPpkjFVAgHN) reached READY at `https://habi-onx44lpt5-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. AI Coach actions and text inputs now use GDS controls. No local test suites were run, and no athlete/KIDEX data changed. See [v0.2.29 release notes](releases/v0.2.29.md).

## Habi v0.2.28 · GDS invitation claim action · Production · 2026-12-02

Source `460717d7a3aa93022499cdd7bac5eec769431e83` passed exact-SHA [GitHub CI 46956792705](https://github.com/moldovancsaba/habi/actions/runs/46956792705). Guarded Vercel deployment [`dpl_D7Gb6uiGXWDPs7odB3QWLCC7sArk`](https://vercel.com/narimato/habi/dpl_D7Gb6uiGXWDPs7odB3QWLCC7sArk) reached READY at `https://habi-kpj2dm26v-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. The invitation claim's SSO action now uses GDS. No local test suites were run, and no athlete/KIDEX data changed. See [v0.2.28 release notes](releases/v0.2.28.md).

## Habi v0.2.27 · GDS coach report controls · Production · 2026-12-02

Source `7d04896a616921b9a63d0281048aafa0bbc377a3` passed exact-SHA [GitHub CI 46955969348](https://github.com/moldovancsaba/habi/actions/runs/46955969348). Guarded Vercel deployment [`dpl_EhYRQhFHLFhZYXgpkK7AugET18og`](https://vercel.com/narimato/habi/dpl_EhYRQhFHLFhZYXgpkK7AugET18og) reached READY at `https://habi-pfm6hmvvu-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Coach PDF upload, extraction/review and sourced interpretation controls now use GDS components. No local test suites were run, and no athlete/KIDEX data changed. See [v0.2.27 release notes](releases/v0.2.27.md).

## Habi v0.2.26 · GDS shared conversations · Production · 2026-12-02

Source `c5d67308224313bef848261a08a904618f575f66` passed exact-SHA [GitHub CI 46954901129](https://github.com/moldovancsaba/habi/actions/runs/46954901129). Guarded Vercel deployment [`dpl_FSHYxDpZSiGCdHUvvnsEQxH3cW1D`](https://vercel.com/narimato/habi/dpl_FSHYxDpZSiGCdHUvvnsEQxH3cW1D) reached READY at `https://habi-grvarmqvx-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Shared-conversation entry/reply, selection, paging and lifecycle actions now use GDS controls. No local test suites were run, and no athlete/KIDEX data changed. See [v0.2.26 release notes](releases/v0.2.26.md).

## Habi v0.2.25 · GDS athlete support loop · Production · 2026-12-02

Source `dfdcfad29c167373dcfdd7cb50874c89d68c89ef` passed exact-SHA [GitHub CI 46953948193](https://github.com/moldovancsaba/habi/actions/runs/46953948193). Guarded Vercel deployment [`dpl_4ahXhrCt2AWeB2z5UsHRHZuu58GA`](https://vercel.com/narimato/habi/dpl_4ahXhrCt2AWeB2z5UsHRHZuu58GA) reached READY at `https://habi-r1qslsjmn-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Athlete support-loop fields and actions now use GDS controls. No local test suites were run, and no athlete/KIDEX data changed. See [v0.2.25 release notes](releases/v0.2.25.md).

## Habi v0.2.24 · GDS daily check-in controls · Production · 2026-12-02

Source `6e1b7cafec8df669a58c64c85662666d95c7f341` passed exact-SHA [GitHub CI 46952941373](https://github.com/moldovancsaba/habi/actions/runs/46952941373). Guarded Vercel deployment [`dpl_7XdRTLMhsEw7NER3bzFj3v2RSmop`](https://vercel.com/narimato/habi/dpl_7XdRTLMhsEw7NER3bzFj3v2RSmop) reached READY at `https://habi-mmsz6mm1m-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Daily check-in actions/choices now use GDS components; custom rating-button styling was removed. No local test suites were run, and no athlete/KIDEX data changed. See [v0.2.24 release notes](releases/v0.2.24.md).

## Habi v0.2.23 · GDS review and timeline actions · Production · 2026-12-02

Source `5583bf81f50c9144908007c3c6cfc4e4fbcbf229` passed exact-SHA [GitHub CI 46951713432](https://github.com/moldovancsaba/habi/actions/runs/46951713432). Guarded Vercel deployment [`dpl_8fYGjJ3xG1v5Amash4am4XoamAwS`](https://vercel.com/narimato/habi/dpl_8fYGjJ3xG1v5Amash4am4XoamAwS) reached READY at `https://habi-f6zjvohvw-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Coach interpretation review and timeline conversation export/paging now use GDS actions and fields. No local test suites were run, and no athlete/KIDEX data changed. See [v0.2.23 release notes](releases/v0.2.23.md).

## Habi v0.2.22 · GDS routine, knowledge and sharing controls · Production · 2026-12-02

Source `4e053cd5147e1142aca584fe1965aebae8ccfa56` passed exact-SHA [GitHub CI 46950230306](https://github.com/moldovancsaba/habi/actions/runs/46950230306). Guarded Vercel deployment [`dpl_3S5nwUtHohS5xDmkbdfpnU5iBJ65`](https://vercel.com/narimato/habi/dpl_3S5nwUtHohS5xDmkbdfpnU5iBJ65) reached READY at `https://habi-mgasgiic0-narimato.vercel.app` and was assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Routine history, knowledge review/entry and coach record sharing now use GDS controls. No local test suites were run, and no athlete/KIDEX data changed. See [v0.2.22 release notes](releases/v0.2.22.md).

## Habi v0.2.21 · GDS charts and answer tables · Production · 2026-12-02

Source `ba886e18d279c7f9f3aa65c639ec7492e5154460` passed exact-SHA [GitHub CI 46947045476](https://github.com/moldovancsaba/habi/actions/runs/46947045476). Guarded Vercel deployment [`dpl_4rjSX11wJDoM2HvmR6UgLNnYh8sn`](https://vercel.com/narimato/habi/dpl_4rjSX11wJDoM2HvmR6UgLNnYh8sn) reached READY at `https://habi-4e1rxs7ps-narimato.vercel.app` and was assigned to all three production aliases. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. The custom check-in trend SVG/CSS was replaced with GDS `GdsChart` and GDS answer tables. No local test suites were run, and no athlete/KIDEX data changed. See [v0.2.21 release notes](releases/v0.2.21.md).

## Habi v0.2.20 · GDS workspace actions · Production · 2026-12-02

Source `04ecf203ab94b6c597e393927948bc20a4a2e962` passed exact-SHA [GitHub CI 46944553663](https://github.com/moldovancsaba/habi/actions/runs/46944553663). Guarded Vercel deployment [`dpl_ARbHKmBkPrrCTfLyZpXQCT5D4Lp3`](https://vercel.com/narimato/habi/dpl_ARbHKmBkPrrCTfLyZpXQCT5D4Lp3) reached READY at `https://habi-58g8tnuo3-narimato.vercel.app` and was assigned to all three production aliases. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Selected AI Coach, Home, support-loop, knowledge workspace and shared-conversation actions now use GDS `SemanticButton`. No local test suites were run, and no athlete/KIDEX data changed. See [v0.2.20 release notes](releases/v0.2.20.md).

## Habi v0.2.19 · GDS Admin actions · Production · 2026-12-02

Source `d128ccf355949a882a9f1ae2645f1a7e5dfde47c` passed exact-SHA [GitHub CI 46943562124](https://github.com/moldovancsaba/habi/actions/runs/46943562124). Guarded Vercel deployment [`dpl_AkL8iWxK4QfkEetSF2hzmUSVYSh3`](https://vercel.com/narimato/habi/dpl_AkL8iWxK4QfkEetSF2hzmUSVYSh3) reached READY at `https://habi-5vt6tid80-narimato.vercel.app` and was assigned to all three production aliases. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Admin action buttons now use GDS `SemanticButton`. No local test suites were run, and no athlete/KIDEX data changed. See [v0.2.19 release notes](releases/v0.2.19.md).


## Habi v0.2.18 · GDS Admin text fields · Production · 2026-12-02

Source `9882a8b022e07598bfaf968a7b6724c21fb5bd0a` passed exact-SHA [GitHub CI 46941918156](https://github.com/moldovancsaba/habi/actions/runs/46941918156). Guarded Vercel deployment [`dpl_EWYuABdLTwiNyrsm18kiTmfgc4rs`](https://vercel.com/narimato/habi/dpl_EWYuABdLTwiNyrsm18kiTmfgc4rs) reached READY at `https://habi-owp0bvlyv-narimato.vercel.app` and was assigned to all three production aliases. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401. Admin player-name and generated-link fields now use GDS Admin fields. No local test suites were run, and no athlete/KIDEX data changed. See [v0.2.18 release notes](releases/v0.2.18.md).


For a short source/release summary, see [CHANGELOG.md](../CHANGELOG.md). This file remains the dated deployment and operations record; a source commit or public health response alone is not a release confirmation.

## Versioned application release procedure (v0.2.0+)

The root package is private. Its SemVer value is an application marker, not an npm publication. For a release, update `package.json` and the root package entry in `package-lock.json`; add a versioned note under `docs/releases/` and an entry in `CHANGELOG.md`; update the current requirements/design/status records. Database migration numbers remain independent.

1. Reconcile delivered behavior and explicit not-delivered scope against the code, current Project 14 issues and production evidence.
2. Push the candidate directly to `main`. Vercel Git auto-deployment is disabled for `main`; GitHub Actions runs CI on the exact SHA.
3. After the `CI / web` aggregate succeeds for that SHA, run `npm run release:production` from a clean checkout of `main`. The script verifies the local SHA matches `origin/main`, rejects tracked changes, and requires successful exact-SHA CI before invoking the authenticated Vercel CLI. A prior commit's CI is not evidence for the candidate.
4. The release guard assigns the resulting deployment URL to `habigoal.com`, `www.habigoal.com` and `habi.doneisbetter.com`, then requires HTTP 200 from `/api/health` and `/api/ready` and HTTP 401 from anonymous `/api/kidex/access`. The release command fails if the deployment URL cannot be identified, an alias operation fails, or an endpoint has the wrong status. This catches stale aliases; a READY deployment URL by itself is not a Production release.
5. After CI and deployment evidence are recorded, create the `vX.Y.Z` Git tag on the exact release commit and publish the GitHub Release from the matching release notes. The tag is source provenance; it does not deploy the site by itself.
6. For database changes, confirm the authenticated admin migration operation applied the exact numbered/checksummed migrations before claiming the feature active. Verify a rollback preserves data and previous app compatibility.

The product remains pre-1.0 until the critical role journeys and acceptance gaps in [requirements](current-status.md) are closed. Do not mark 1.0 solely because CI/build succeeded.

## Habi v0.2.4 deployed source · initial migration attempt · 2026-12-02

Source commit `2ecb889e3ce984f5b97175cf887551214fdc3046` passed exact-SHA [GitHub CI 46913032024](https://github.com/moldovancsaba/habi/actions/runs/46913032024). Guarded Vercel Production deployment [`dpl_5aNws6CBA216jjsB5VYZWEMG1TLV`](https://vercel.com/narimato/habi/dpl_5aNws6CBA216jjsB5VYZWEMG1TLV) is READY at `https://habi-kcs2i1ru4-narimato.vercel.app`, assigned to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401.

Migration 027 (`habi_kidex_capabilities`, expected checksum `ceaf397ce984b1e907ff25feed88685715aecdbbfa81fdefcbd7d872624c6495`) was first attempted here; the session expired before its result could be confirmed. After v0.2.5, the owner reran the Admin database update under authenticated Superadmin SSO. The UI reported completion and the authenticated capability endpoint returned 15 allowlisted rows at revision 15 with KIDEX functions still disabled. This verifies registry initialization. The Admin UI does not expose the `_habi_migrations` ledger receipt, so the exact applied checksum remains unverified. No capabilities were enabled and no child/assessment data was changed. See the [v0.2.5 follow-up](releases/v0.2.5.md).

## Habi v0.2.1 release · 2026-12-02

Source commit `d457ddcee7a65d3d37bc70f45e5f0a3ce17a5cbe` passed [CI run 46891881293](https://github.com/moldovancsaba/habi/actions/runs/46891881293). Guarded deployment [`dpl_7LTg24XtaeFaiBDq9gAcHvM9wCyD`](https://vercel.com/narimato/habi/dpl_7LTg24XtaeFaiBDq9gAcHvM9wCyD) reached READY at `https://habi-7847015nj-narimato.vercel.app`, Node 24.x. The release guard assigned all three production domains. Cache-busting requests verified `/api/health` 200, `/api/ready` 200, and `/api/kidex/access` 401 when anonymous; the root page deployment marker matched this deployment. The auth-protected route was not manually exercised with a signed-in role during release. Migration 026 remains unapplied and is not included in the release claim.

## Habi v0.2.8 · GDS workspace actions · Production · 2026-12-02

Exact source commit `91cbc9bf2ffd302057a54efc9923ea5d00836b32` passed [CI 46930792312](https://github.com/moldovancsaba/habi/actions/runs/46930792312). Guarded deployment [`dpl_Dbr4vD6P1pM8NZyiENXCX528YrVP`](https://vercel.com/narimato/habi/dpl_Dbr4vD6P1pM8NZyiENXCX528YrVP) reached READY at `https://habi-kgw1jfolp-narimato.vercel.app`; the release guard assigned all three production aliases and verified `/api/health` 200, `/api/ready` 200 and anonymous `/api/kidex/access` 401. Main workspace role switching uses GDS `Select`; sign-out uses GDS `SemanticButton` with the `logout` action. Existing role authorization and logout route are unchanged. This is a narrow #574 adoption slice. No local test suites were run.

## Habi v0.2.7 · GDS role switcher · Production · 2026-12-02

Exact source commit `61eafc5eabcb857468fd318d4551d4204ef20d61` passed [CI 46929787186](https://github.com/moldovancsaba/habi/actions/runs/46929787186). Guarded deployment [`dpl_Aeb2CaXpu6oMtL67Kt92eDAD1GTr`](https://vercel.com/narimato/habi/dpl_Aeb2CaXpu6oMtL67Kt92eDAD1GTr) reached READY at `https://habi-cfia1tkz6-narimato.vercel.app`; the release guard assigned all three production aliases and verified `/api/health` 200, `/api/ready` 200 and anonymous `/api/kidex/access` 401. The player/parent/coach workspace membership switcher now uses the GDS `Select` with an associated accessible label. The change preserves existing server-backed membership switching and does not grant or revoke roles. It is one #574 migration slice; legacy UI and whole-app accessibility acceptance remain open. No local test suites were run.

## Habi v0.2.6 · GDS 6.13.0 Production release · 2026-12-02

Exact source commit `fa0a7e591a96591e658a39db8e8a72515705f929` passed [CI 46928098742](https://github.com/moldovancsaba/habi/actions/runs/46928098742). Guarded deployment [`dpl_CNq24f5ej1oUwaTTc3uQwYEgqWQf`](https://vercel.com/narimato/habi/dpl_CNq24f5ej1oUwaTTc3uQwYEgqWQf) reached READY at `https://habi-fikw9au0b-narimato.vercel.app`; the release guard assigned all three production aliases and verified `/api/health` 200, `/api/ready` 200 and anonymous `/api/kidex/access` 401. The deployed source aligns GDS core, accessibility and compliance packages at 6.13.0 with the manifest, tech-stack and handover. The official guide is version 6.13.0. The packed client declaration contains no timeline/metro component; keep the existing request in `docs/gds/habigoal-gds-gap-request.md`. This package release does not complete #574 or claim full GDS compliance.

## v0.2.5 Admin recovery and KIDEX registry follow-up · 2026-12-02

The owner authenticated to `habigoal.com/admin` as verified Habi Superadmin; the page also showed KIDEX Conductor active. The idempotent existing-tenant database update completed; the UI stated that existing policy references were preserved and that policy review is still required before activating a new tenant. The authenticated `GET /api/v1/conductor/capabilities` returned all 15 role/function rows at revision 15. All KIDEX capabilities remain disabled at their initial revision; no toggle was changed. The UI does not show the migration ledger checksum receipt, so this record treats registry initialization as verified but exact ledger-checksum confirmation as unavailable. No KIDEX/athlete data was modified.

## Habi v0.2.3 release · Production · 2026-12-02

Source commit `ed08d9ee532f0c7f5747919ae252500b57b7a1c7` passed [CI 46901289918](https://github.com/moldovancsaba/habi/actions/runs/46901289918), tagged and published as [v0.2.3](https://github.com/moldovancsaba/habi/releases/tag/v0.2.3). The guarded deployment [`dpl_2tPZEZAYtACyzGD5byLerVtN3j34`](https://vercel.com/narimato/habi/dpl_2tPZEZAYtACyzGD5byLerVtN3j34) reached READY at `https://habi-o8rph0z6n-narimato.vercel.app` on Node 24.x. The release guard assigned `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`; cache-busting requests returned `/api/health` 200, `/api/ready` 200, and anonymous `/api/kidex/access` 401. The deployment's user interface adds unique verified-SSO Conductor names, date-bounded coach assignments and GDS confirmations. No assignment, attempt, answer or result data was written or changed. No local test suite was run.

## Habi v0.2.2 release and assignment expiry activation · 2026-12-02

Source commit `5b0bf0791e66d90acaffb94b6d82be1877ae0ebf` passed [CI 46895369081](https://github.com/moldovancsaba/habi/actions/runs/46895369081) and is tagged/released as [`v0.2.2`](https://github.com/moldovancsaba/habi/releases/tag/v0.2.2). Guarded deployment [`dpl_EMuAF4n6uVdvHWywckrc77dzzi4G`](https://vercel.com/narimato/habi/dpl_EMuAF4n6uVdvHWywckrc77dzzi4G) reached READY on Node 24.x; aliases were assigned to all three production domains. `/api/health` and `/api/ready` returned 200; anonymous `/api/kidex/access` returned 401.

After deployment, the authenticated Superadmin ran the Admin database update. The UI confirmed completion and stated that existing log entries and policy references were preserved. `src/app/api/admin/bootstrap/route.ts` invokes the migration runner without filtering migration IDs, and the registered ordered migrations include `026-kidex-assignment-expiration`. The database refresh therefore applied the additive expiry indexes/contract. No assignment, attempt, answer or result data was changed. Controller/retention policy approval remains unresolved; the UI reports that the tenant is under policy review and that existing settings were not modified.

## Habi v0.2.0 release · 2026-12-02

Annotated tag [`v0.2.0`](https://github.com/moldovancsaba/habi/releases/tag/v0.2.0) points to release commit `57aeda8e0430437ce1f2d514717fbd7a47fca732`. GitHub CI [46867659212](https://github.com/moldovancsaba/habi/actions/runs/46867659212) passed API coverage, Mongo-backed application regression, lint, typecheck, build and the `CI / web` aggregate. Vercel Production deployment [`dpl_8XWgUR15ueEEoSkU9JpgehU5fHmB`](https://habi-9k28n7apr-narimato.vercel.app) reported READY with aliases `habigoal.com`, `www.habigoal.com`, `habi.doneisbetter.com` and Vercel's main alias. Public `/api/health` returned HTTP 200. Vercel did not expose a Git source SHA, so exact tag-to-deployment identity is unconfirmed. No new KIDEX domain data was changed for this documentation/version release; the 2026-12-01 authenticated checks and their limits are recorded below. The release is pre-1.0; outstanding KIDEX capabilities and acceptance are listed in [release notes](releases/v0.2.0.md).

## Assignment expiry and release-gate recovery · 2026-12-02

Direct-main commit `48561eda` added an additive KIDEX assignment expiry migration and expired-state handling. The repository's existing CI failed because its current-migration and assignment-store assertions still pinned 025; those assertions, not a new runtime assertion, caused the failure. The pre-existing Vercel Git integration auto-deployed this commit before its CI completed. Since migration 026 was not yet applied and the new readiness gate would make assignment reads unavailable, Production was rolled back to the preceding READY deployment `dpl_88sgYzrWNHJqmuJgjFnaCWVWUcAh` (URL `habi-k78j6nogl-narimato.vercel.app`). Both public `/api/health` and `/api/ready` returned 200 after rollback. No athlete, survey, attempt, answer or result data was changed.

Direct-main commit `fb5c30dc` aligns Node 24 across local development, CI and Vercel, disables Vercel Git auto-deployment on `main`, and adds an exact-SHA/CI check to `npm run release:production`. GitHub CI run [46880053155](https://github.com/moldovancsaba/habi/actions/runs/46880053155) was in progress at the time of this note. The deployment script has not been run; a new Production deployment and migration 026 remain gated on its successful CI and exact-SHA check. No local test suite was run.

## KIDEX authoring and assigned assessments · 2026-12-01

Direct `main` commits `52e0a7abf8402fc819829283b274afaa9bebe12c` (survey, assignment and assessment workflows), `ff99d226ff5881c895a2f0069900f5a2ec7fdf0b` (migration guard fix), and `ffc139fd135b93a86d88342dded890783d489230` (survey archive UI) passed CI [46700266435](https://github.com/moldovancsaba/habi/actions/runs/46700266435), [46701195424](https://github.com/moldovancsaba/habi/actions/runs/46701195424), and [46702005240](https://github.com/moldovancsaba/habi/actions/runs/46702005240). Vercel Production deployment [`dpl_CeE2UjTRLirXN1Lj5eeoZrNtb2od`](https://habi-oaia8mn6h-narimato.vercel.app) is READY and aliases the production domains. After deployment, the signed-in Habi Superadmin ran the idempotent database update. The admin screen reported success; survey authoring loaded Rapid 12, Full 50 and custom draft controls. The assignment queue first returned 503 because a code lookup used a nonexistent migration `id` property; after the follow-up fix, the live Conductor screen showed the empty assignment state. The empty custom draft made during UI verification was archived via the GDS delete-confirmation action. No athlete assignment, attempt, answer or result was created or changed. Local unit suite (234 pass, 24 skip), dedicated Mongo replica-set KIDEX workflow test, lint, typecheck, production build, API coverage (135 operations; 119 implemented, 6 pending, 3 replacement, 7 deprecated) and targeted GDS audit (zero findings in audited new surfaces) passed. This release does not claim complete instrument provenance/rights review, full KIDEX scoring-quality/consent gates, global function toggles, culture pulse, AI Coach KIDEX context, or whole-app GDS adoption. The Superadmin permission is separate from the KIDEX Conductor grant; the exact athlete assignment remains mandatory.

## KIDEX access clarity and self-revocation guard · 2026-12-01

Direct `main` commit `0a1d020feed9ccf8d089872b94727cbe72f323ea` passed GitHub CI [46667138091](https://github.com/moldovancsaba/habi/actions/runs/46667138091). Vercel Production deployment `dpl_HVggsZGLhSXwPDQAejYXajLZPjxQ` is READY with aliases `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. The authenticated `/admin` screen now marks the signed-in account, hides its self-revoke action, explains that active SSO users are already granted when the ungranted-account selector is empty, and says survey workflows have not shipped. The DELETE API independently denies and audits a self-revocation request. The live owner account remains an active KIDEX Conductor. The grant is separate from Habi superadmin, and neither role unlocks KIDEX workflows that are not yet implemented. No grant or athlete-data mutation was performed in this check. See [verification](verification.md).

## KIDEX Conductor grant authority · 2026-12-01

Direct `main` commit `6a150ff62b7a40800838304cae0b4c1854dd8ca7` passed GitHub CI [46664701281](https://github.com/moldovancsaba/habi/actions/runs/46664701281). Vercel Production deployment `dpl_B6n8wu57AqBVQJSwyBnbzu4UoqNQ` is READY with aliases `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`; the authenticated `/admin` page rendered the new KIDEX Conductor panel. The first bootstrap request used an expired SSO session and returned 401 without changing state. After normal DoneIsBetter reauthentication, the idempotent admin database update succeeded. The panel then loaded the verified SSO account candidate list and an empty grant list, confirming migration 023 and the grant collection/indexes are available. No conductor grant, child assignment, survey, attempt, answer or result was created or changed. Grant/revoke write-path acceptance remains open. See [verification](verification.md) and [current status](current-status.md).

## GDS 6.11.0 and verified SSO superadmin · 2026-12-01

Direct `main` commit `11e2b95` is Vercel Production deployment `dpl_DjRkxTddgTBAhwPtWMmKetL7ZCMu` (READY) with aliases `habigoal.com`, `www.habigoal.com` and `habi.doneisbetter.com`. `HABI_SUPERADMIN_EMAILS` is configured in the Habi Production project for the owner-provided account. GitHub CI [46653215741](https://github.com/moldovancsaba/habi/actions/runs/46653215741) passed. Anonymous `/api/health` and `/admin` returned 200; `/api/admin/me` returned 401 as expected without a session; `/auth/login?returnTo=%2Fadmin` redirected to the DoneIsBetter OIDC authorization endpoint. A live browser SSO login then returned to `/admin`, where the UI displayed “Habi superadmin · ellenőrzött SSO-identitás” and loaded the account's own memberships and active Habi roles. This confirms the configured verified identity, approved app access, callback and protected admin read path. No role, invitation or database mutation was performed. See [GDS gap/request and migration list](gds/habigoal-gds-gap-request.md).

## Public production route recheck · 2026-11-29

Anonymous GET requests to `https://habigoal.com/`, `/api/health`, and `/api/ready` each returned HTTP 200. The exact Vercel deployment SHA/ID and authenticated role journeys were not inspected. This confirms public reachability only. See [current status](current-status.md).

## Post-merge production check · 2026-11-30

After main commit `3c2ca2a`, Vercel listed deployment `dpl_HZ1iiG8Jdw7sBi2rXs6pASMXhUrF` as READY in Production with aliases `habigoal.com` and `www.habigoal.com`. `vercel inspect` did not return a Git source SHA; timing does not establish the deployment's exact commit. Anonymous GETs to `/`, `/api/health`, and `/api/ready` each returned HTTP 200. In the existing authenticated browser session, the admin page and coach, parent, and player workspaces rendered. Switching roles changes the active session scope; the original player scope was restored. No production domain records were written. A narrow keyboard/reflow smoke review found no page-level horizontal overflow and confirmed keyboard scrolling through the responsive role-navigation strip. One transient empty-check-in summary after a role switch was corrected by reload while timeline history remained present. This does not establish full user-task completion, accessibility, source-to-outcome correctness, or AI quality. See [verification](verification.md) and [current status](current-status.md).

## Public production route check · 2026-11-27

Anonymous GET checks to `https://habigoal.com/`, `/api/health`, and `/api/ready` each returned HTTP 200. The exact Vercel deployment ID/SHA and authenticated player/parent/coach workflows were not checked in this run. This is reachability evidence only; it does not establish role access, data writes, accessibility, source-to-outcome correctness, or AI answer quality. See [current status](current-status.md) for the complete board/code snapshot.


## Production status · 2026-10-27

## Coach questions across player records · Production release 2026-10-27

Commit `cc87390d62a99fc626b04308bf3d893158d99278` is READY in Vercel Production as deployment `dpl_dbTDwdYD75by9ByjmgSWcXMpuzn4`, with aliases `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. The coach can ask about up to the 20 most recent eligible sources across player records and reviewed product information. `/api/health` and `/api/ready` returned HTTP 200; the deployed client bundle contains the question panel. Authenticated Production submission and Ollama answer quality remain unverified. Local test and safety boundaries are in [verification](verification.md).

## Saját cél cseréje és visszaállítása · 2026-10-27

- A játékos az aktív célkártyáról lecserélheti a célt; az új verzió egyetlen idempotens naplóírásban rögzíti, melyik célt váltja le. A korábbi cél megmarad az előzményben, és egyetlen művelettel visszaállítható új verzióként.
- Helyi ellenőrzés: 146 teszt sikeres, 0 hibás, 1 Atlas-only kihagyás; Biome lint és TypeScript ellenőrzés sikeres. A szintetikus unit tesztek nem igazolják a hitelesített Production böngészőírást.
- Code commit `bff016b` is READY as Vercel deployment `dpl_3Seik5YN1d4m3hKoqp2EtBTcCCTD` in `narimato/habi`, Production; aliases include `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`.
- A Production request-ID keresés nem talált logsort ehhez a felhasználói azonosítóhoz: `7fb1bd7f7bbf3642e86aba0283265021`. A nyilvános `/api/health` és `/api/ready` jelenleg 200-at ad. Az azonosító nem egyezett a Vercel request ID-ként elérhető naplóbejegyzéssel.

## Saját cél újranézési ciklusa · 2026-10-27

- A játékos 7/14/28 napos vagy kikapcsolt újranézést állíthat be cél létrehozásakor, illetve minden visszatekintés után. Esedékességkor jelzés jelenik meg az alkalmazás áttekintésén. A beállítás célazonosítóhoz kötött naplóeseményként mentődik; nincs időzóna-beállítás, push vagy külső értesítés.
- Helyi teljes suite 143 passed / 0 failed / 1 Atlas-only skip; lint, typecheck, production build és diff check pass. Részletek: [verification](verification.md#saját-célok-újranézési-ciklusa--2026-10-27).
- Production commit `33c6a12` is READY as Vercel deployment `dpl_8nXvqb8Zm6d764MPytYes5Sx6G7W` in `narimato/habi`, aliased to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. Live checks: `/` 200, `/legacy` 307 to `/?view=legacy`, `/api/health` 200, and `/api/ready` 200.
- The authenticated diary write and overdue reminder display have not been exercised in a Production browser session, so those steps remain unverified despite the READY deployment.

## HABI2 topic conversation release · 2026-10-27

- The current release adds seven topic choices backed by three versioned authored conversation trees. Each answer is saved as a player-owned revision-fenced draft; a completed transcript is written to the diary. The trees are deterministic, and no personal conversation content is sent to an AI service.
- Local verification: 147 tests passed, 0 failed, 0 skipped with the isolated localhost replica set; lint, typecheck, build, and `git diff --check` passed. See [verification](verification.md#habi2-authored-topic-conversations--2026-10-27).
- Production commit `6693cdfa3378ab9efb58768b6d9be4cf64f42336` is READY as `dpl_5F7hsaczwaNNMXvUi42audNCrj4T`, aliased to `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. Live unauthenticated routes `/`, `/admin`, `/legacy`, `/api/health`, and `/api/ready` return HTTP 200; the player draft API correctly returns 401 without a session.
- It uses the existing `014-experience-drafts` migration and adds no schema migration. Production application of migration `014-experience-drafts` remains unconfirmed: `/admin` currently requires an authenticated DoneIsBetter admin, so persistent Production drafts must not be claimed until the admin update screen confirms it. This release does not import or change old diary records.
- Local synthetic HTTP/worker acceptance was attempted but could not complete the PDF-scan step: the running LaunchAgent is configured for Production and cannot process localhost synthetic jobs. It was left running and untouched; details are recorded in [verification](verification.md).

## Reflection-draft release · 2026-10-27

- Release commit `1d097167642a064114d162f1a35258740310c10d`, Vercel deployment `dpl_3Cea7WCqacmV4qMYc9CVs14tZ84b` (READY), project `narimato/habi`, Production; aliases include `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. This change adds player-owned, resumable daily, weekly, and monthly reflection drafts. It does not import or modify existing legacy diary records.
- Additive migration `014-experience-drafts` creates and validates `habi_experience_drafts` with unique draft identity and tenant/player/actor/key indexes. It is part of the authenticated `/admin` **Adatbázis frissítése** bootstrap (`POST /api/admin/bootstrap`), which runs all registered migrations idempotently before verifying tenant `habi`.
- Production persistence is not active until a verified DoneIsBetter Habi admin signs in and runs the database update/bootstrap. Do not claim resumable Production drafts before the response confirms migration `014-experience-drafts` was applied. The user must not send credentials or database URIs in chat.
- Local verification on an isolated localhost MongoDB replica set (`habiTestRs`): migration replay and draft create/update/revision-conflict/role-denial/delete all passed. Full suite: 138 passed, 0 failed, 0 skipped; lint, typecheck, production build, and `git diff --check` results are recorded in `docs/verification.md`.
- Live unauthenticated checks on `https://habigoal.com`: `/`, `/admin`, `/?view=legacy`, `/api/health`, and `/api/ready` returned HTTP 200; `/legacy` returned HTTP 307 to `/?view=legacy`; an unauthenticated draft API read returned HTTP 401 as required. Authenticated draft writes and reads are not verified because they require the owner’s SSO session. Production migration 014 remains pending the authenticated `/admin` database update action.

- Canonical-host handling: all browser and API requests on aliases and Vercel deployment URLs are redirected to `https://habigoal.com` before routing, with path and query preserved. Only `habigoal.com` is the production application origin; localhost remains available for development. This is required because the `__Host-` session cookies are intentionally host-only. A user signed in on the apex appeared signed out when opening an alias or deployment URL, because those requests did not include the apex cookies.

- SSO callback: after validating the OIDC identity, Habi provisions the standard approved DoneIsBetter app permission `user` for a first-time identity using the Habi OAuth client's `manage_permissions` client-credentials scope. Existing approved `user` and `admin` grants are preserved; revoked grants are never restored. This app-level permission enables Habi sign-in only. Player/parent/coach membership remains controlled by a separately issued and claimed Habi invitation. The callback applies prerequisites `010-sso-browser-owner-sessions` and `011-role-invitations` before writing the session.

- Product host: `https://habigoal.com`; `www.habigoal.com` redirects to the apex with HTTP 308 so the SSO callback and its host-only transaction cookie share one origin.
- Vercel project: `narimato/habi`. The legacy host `habi.doneisbetter.com` remains on that same project for existing browser-session proof.
- Production data target: the existing MongoDB Atlas database `habi`. Its `HG_ATLAS_URI` setting was preserved; the legacy `habi_mongodb_uri` variable was not changed.
- Production SSO configuration is present in the Vercel secret store: canonical and legacy origins, DoneIsBetter OIDC settings, and session HMAC key. The Habi OAuth client must be allowed to request `manage_permissions` for the client-credentials grant. Secret values are not stored in this repository.
- Production has the non-secret `HG_TENANT_ID=habi` setting; the deployed role workflow validates and pins admin actions to this tenant ID.
- Additive migration `010-sso-browser-owner-sessions` has been applied to Production. It created/updated only `auth_transactions`, `habi_sso_owner_links`, `habi_sso_owner_sessions`, and `habi_sso_owner_handoffs`. The existing `habi_states` count remained 37 and `habi_content` remained 1 before and after; no user documents were rewritten.
- Production serves the role workspace at `/` and the SSO-admin console at `/admin`. First-login SSO app-permission provisioning is deployed from commit `82d37bf`, deployment `dpl_6eeVijeCXsQwbsdXXmLMFJE7AWJa` (READY); `/`, `/api/health`, and `/api/ready` returned HTTP 200. A real new-identity callback remains the live integration check because it requires an authenticated SSO account.
- Historical note: the earlier bootstrap implementation used draft policy references and had not been run at the time of this entry. On 2026-12-02 the source was changed to reject creating a tenant unless both policy references resolve to approved immutable registry entries; the current registry contains drafts only. Existing tenant references are preserved. This source change is not yet released to Production; see [current status](current-status.md) for exact CI/release state.
- The first deployment surfaced an invalid worker verifier value because the newline from its protected hash file was retained. The Production verifier was replaced with a newline-free SHA-256 value and the subsequent deployment passed `/api/health` and `/api/ready` with HTTP 200.
- The local Mac worker LaunchAgent `com.doneisbetter.habi-worker` is installed and running. It polls `https://habigoal.com/api/v1/worker/jobs/claim`; hosted interpretation generation uses the shared Hetzner `text_chat` async API with model `auto`. Local `qwen2.5:7b` remains the synthetic/test model. The Hetzner service key is stored only in the ignored mode-0600 worker env file; it is never configured in Vercel.
- Apex is the configured SSO callback origin. The callback no longer crosses hosts, avoiding loss of the `__Host-` transaction cookie. A real browser SSO callback/session still requires the owner to complete sign-in. See [verification](verification.md).

## Worker heartbeat telemetry · v0.2.56

Migration `033-worker-service-heartbeats` creates the strict internal heartbeat collection and the queue-age index. The existing idempotent Admin bootstrap applies it and records its checksum in `_habi_migrations`; the Admin summary should report the migration as current before relying on worker health telemetry. Rollback of the application does not require dropping this collection or index.

The worker sends a sanitized, sequenced heartbeat every 30 seconds to `POST /api/v1/worker/heartbeat`. The API authenticates the configured service identity, rejects sequence replay and timestamps outside the two-minute clock-skew window, and persists only liveness metadata. `GET /api/admin/worker-health` requires an active Superadmin SSO session and returns only heartbeat freshness and oldest queued-job age. It never includes job identifiers or contents. `HG_WORKER_HEARTBEAT_STALE_SECONDS` is optional; when unset, freshness is explicitly `threshold_unconfigured`. Notifications are disabled pending an accountable operator, approved threshold and configured delivery route. The contract is version 2.15.0; request schemas are 2.4.15.

Heartbeat transport failures retry with bounded exponential delay and jitter while the existing claim/lease loop continues under its existing fencing rules. Disable service heartbeat reporting or roll the worker back if telemetry interferes with job processing; keep the additive collection in place. Do not remove its data until a separate retention decision exists.

## Release procedure

1. The repository's current owner instruction is to avoid local test suites. GitHub Actions still runs its configured checks on direct pushes; release is gated on successful CI for the exact `main` SHA by `npm run release:production`.
2. Confirm the Habi project and Production scope before changing Vercel settings. Keep Production-only secrets in Vercel; do not pull them into `.env.local` or commit them.
3. Preserve `HG_ATLAS_URI`; confirm `HG_ATLAS_DATABASE=habi`. The browser MVP uses the current Habi document shape and does not migrate or rewrite user records.
4. After verified SSO admin login, use `/admin` to run the idempotent schema bootstrap and create/verify the `habi` tenant. Migration checksums are recorded in `_habi_migrations`; existing records are not bulk-deleted or imported into role identities. Confirm all currently registered migrations, including `014-experience-drafts` and `015-monthly-reflections`, are listed as applied before relying on resumable or structured monthly reflections.
5. Push the committed source directly to `main`; the authenticated local release command deploys only after exact-SHA CI succeeds. Vercel Git auto-deployment for `main` is disabled to prevent an unverified commit receiving the Production alias.
6. Verify deployment state, `/`, `/admin`, `/api/health`, `/api/ready`, and SSO login/callback. A successful first login should create only the SSO `user` app permission. A Habi product role still requires an administrator-issued invitation and verified claim.
7. The `hosted` worker is installed as the `com.doneisbetter.habi-worker` LaunchAgent on the Mac. It connects outward to Habi and to the shared Hetzner AI API over HTTPS. Tailscale Funnel is not part of this flow. The shared API receives the selected player source bundle; provider data handling and Hungarian answer quality are separate verification items.

## Exact-SHA production deployment · 2026-12-02

Main commit `3b84e3dffe270143861c1f2956e291c30004a43c` passed [GitHub Actions CI run 46884422614](https://github.com/moldovancsaba/habi/actions/runs/46884422614). The guarded `npm run release:production` command confirmed a clean working tree, `main` branch, exact equality with `origin/main`, and successful CI on that SHA before invoking the authenticated Vercel CLI. Production deployment [`dpl_a4s34kwVjzvz1AJ3mFKup5frLqsN`](https://vercel.com/narimato/habi/a4s34kwVjzvz1AJ3mFKup5frLqsN) reached READY with Node 24.x. Vercel inspection did not expose the source SHA; the pre-deploy release guard is the source-to-deployment evidence. Public `/api/health` and `/api/ready` both returned HTTP 200 after release.

This deployment includes KIDEX assignment expiration/reissue, the draft-policy activation gate, GDS 6.12.0 dependencies and the updated GDS timeline-gap inventory. At this deployment's time migration `026-kidex-assignment-expiration` was still pending; the later v0.2.2 Admin update and activation are recorded above. Existing assignments/results were not changed. The new-tenant policy gate blocks activation until owner/legal-approved immutable controller and retention policies are supplied; it does not rewrite existing tenant references.

## Canonical SSO origin and retired data-transfer path

The canonical origin and registered callback are `https://habigoal.com` and `https://habigoal.com/api/oauth/callback`. `www.habigoal.com` redirects to the apex. This keeps the login transaction cookie on the callback host. Real browser callback verification remains required.

## HABI2 conversation summary/export · Production release 2026-10-27

Commit `59ce12eae72b8d431fe4ceb4bdf471b6ed2cf8f8` is live as deployment `dpl_HQdC3FwYciiimS2nmxGTqMzsv9Vo` (READY), with aliases `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. The feature renders a Hungarian transcript summary for a completed authored topic conversation, downloads it as UTF-8 text, and stores the same authored turns in the player journal when saved. Live unauthenticated checks for `/`, `/api/health`, and `/api/ready` returned HTTP 200; `/legacy` returned HTTP 307 to `/?view=legacy`. Local verification is in [verification](verification.md). No API contract, persistence schema, or migration change was introduced.

## Timeline re-export of a saved guided conversation · Production release 2026-10-27

Commit `c79dac4eb77c211474017db14829c146dfe33c26` is live as deployment `dpl_7tWzzKxTFMo2BeQkCnr9YewF1Ewa` (READY), with aliases `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. The player can download the exact saved diary text from an expanded timeline card. No API, persistence-schema, or migration change was introduced. Live endpoint checks and local tests are listed in [verification](verification.md).

## Free-text guided conversation start · Production release 2026-10-27

Commit `629a124fbaceec8db488ba0ba0ce922383c257aa` is live as deployment `dpl_85ECdPEWweoL42vvGr6QJYHLvucH` (READY), with aliases including `habigoal.com`. The HABI2 flow accepts an opening message, ranks topics with preserved local keyword matching, keeps that message in the resumable conversation and saved transcript, and sends recognized safety phrases to the authored support branch. It reads v2 drafts and writes v3. The full local suite (151 passed), lint, typecheck, production build, and diff check passed; live route checks are in [verification](verification.md). No new API endpoint or database migration was required. The authenticated conversation itself has not been exercised in Production.

## Structured monthly reflection persistence · Production deployment 2026-10-27

Commit `3ec2b613e069e192255e8eed75a202e609426f84` is live in the `narimato/habi` Production target as deployment `habi-f0iq49ded-narimato.vercel.app` (READY). The monthly-reflection route is live and requires authentication. Migration `015-monthly-reflections` is additive and remains pending the authenticated `/admin` database update; do not treat monthly reflection finalization as Production-ready until that update succeeds and a real authenticated save/reload is verified. Local database acceptance passed against the disposable replica set. See [verification](verification.md).

## Start a guided conversation from a saved check-in · Production release 2026-10-27

Commit `5aba1b388cc4660d7de8f2f1f4124223d07bf38f` is live as deployment `dpl_8WMELks4cJaRoJ7Ak2m1Vk4Q3ChT` (READY). The player overview exposes a direct action to open a guided conversation with the latest recognized check-in questions and answers as an editable opening. No sentiment is inferred and nothing is submitted until the player continues. No API endpoint, stored contract, or migration changed. Local verification and live route checks are in [verification](verification.md); an authenticated browser interaction remains unverified.

## Trusted-adult preparation review · Production release 2026-10-27

Commit `7d16d2c514ef294033c74469208f86b4fed3095a` is live as deployment `dpl_4wViwAAV83ZEdLCCkqxUTwPvDqKE` (READY), with aliases `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`. The player reviews the prepared text before choosing to return and edit, save privately, or download a copy. Habi does not send the message. No API, persisted contract, or migration changed. Verification is recorded in [verification](verification.md); the authenticated screen was not exercised in Production.

## Runtime log levels

API boundary diagnostics contain only a fixed operation label, request ID, status, and public error code. An unexpected failure (`INTERNAL_ERROR`) also carries a `failure` object with the error class, a numeric or upper-case symbolic code, the database code name, error labels and the first code location (function and file:line:column), so a rare 500 can be located without its message. Expected request denials and other handled 4xx errors are logged at informational level; 5xx responses, thrown server errors, and fail-closed dependency/configuration failures are logged at error level. Do not treat a signed-out `/api/app` 401 as a service outage. Investigate error-level events using the request ID and deployment ID; never log request bodies, credentials, or exception messages.

A database failure that retrying can cure — a broken connection, a server-selection or network timeout, an exhausted or cleared connection pool, or a transaction labelled `TransientTransactionError` — is answered `DEPENDENCY_UNAVAILABLE` (503 with `Retry-After: 2`) instead of an opaque 500, and its log line still carries the content-free `failure` object so the cause stays visible. Any other unexpected error stays a 500.

A request that takes `HG_SLOW_API_MS` milliseconds or longer (default 3000) also emits one `habi.api.slow` warning with only the operation, request ID, status and `durationMs`, so a response that is correct but too slow for its caller — for example the worker, which gives up on most calls after 8 seconds — is visible in `vercel logs` instead of looking like a transient network error. The four routes that read a player's records one collection at a time (worker context and complete, AI-coach start and thread read) declare `maxDuration = 30`; the worker waits 25 seconds for the context and complete calls. The functions run in `fra1` (`regions` in `vercel.json`), next to the Atlas cluster in Frankfurt; from the former `iad1` each database command cost about 95 ms, and `/api/ready` minus `/api/health` is the check that the move helped. The number of sequential commands per request stays the budget to watch: `tests/coach-context-cost.test.mjs` fails if the worker context or a coach read grows with the length of a thread.

Legacy browser-owner transfer is retired and blocked by the current SSO-browser route boundary. New SSO identities receive a clean owner scope; old records are not imported or required for Habi access.

## SSO owner-session validator repair · 2026-10-27

Commit `0a1252b` is live in Production as deployment `dpl_GY8wVdYDQrSvKBfTTbdSCEUbsQWh` (READY), with aliases including `habigoal.com`. Production callback diagnostics identified Atlas rejecting owner-session creation because the existing validator omitted optional verified `displayName`. Migration `016-sso-owner-session-display-name` repairs that validator automatically before the callback inserts a new session. The migration is additive and leaves existing records untouched. Health/readiness and the SSO authorization redirect are live; a complete user-authenticated callback has not yet been verified. See [verification](verification.md).

## Coach shared-plan creation · 2026-10-27

Commit `a84112c` is live in Production as deployment `dpl_3CznDjhKoWwA644371FJy1nggJcg` (READY), with aliases including `habigoal.com`. The coach form now sends the required whole-record `span: null` source reference. Plan creation recognizes the active tenant-scoped coach membership. The authenticated save itself was verified against the isolated local replica set; no Production record was created during verification. See [verification](verification.md).

No record transfer or email-based identity matching is part of the new product.

## Rollback and recovery

- Application rollback: identify and record the current Production deployment and last known READY deployment before promotion. If the candidate is unhealthy, use the authenticated Vercel CLI to restore the known READY deployment with `vercel rollback <deployment-id-or-url> --yes --timeout 3m`; then inspect the rollback result and confirm `habigoal.com`, `/api/health`, and `/api/ready`. Record the incident, candidate SHA, failed deployment ID, restored deployment ID, reason and verification in this log. If rollback is pending or fails, stop further releases and follow `vercel rollback status habi`; do not start a second promotion while the alias state is unknown. Keep additive SSO/KIDEX collections and migration ledger entries; never drop them during application rollback. Older application builds must retain compatibility with additive data.
- If SSO login fails, do not reset identity links or infer ownership by email. Capture the request ID, deployment ID, and sanitized status; preserve the existing SSO session and retry after correcting the configuration.
- If any migration fails, stop before claiming that feature is ready in Production. Migrations 010, 014, and 015 are additive; correct the validator/index issue and rerun the authenticated bootstrap. Do not remove a migration ledger entry or drop collections as an automatic recovery.
- If an owner-link conflict occurs, leave both records and identities unchanged and investigate using authenticated identity and verified legacy-cookie evidence.

## Local test boundaries

`npm test` uses the explicitly configured localhost replica set and a disposable `_test` database. The production migration is not part of local test scripts. The browser MVP must not be run locally against Atlas or real user sessions. Development remains synthetic-only; production secrets and OIDC client credentials remain in Vercel.

## Kontextusos AI-edző kiadása

A `018-contextual-ai-coach` migráció a hitelesített új AI-útvonalakon idempotensen lefut, és csak az új privát kollekciókat, indexeket és a jobvalidátor új típusát telepíti. A webkiadás READY állapota után a `com.doneisbetter.habi-worker` LaunchAgent újraindítása szükséges, hogy a `coachConversation` típust is kérje. A `coach-prompt.md` külön hash-ellenőrzést kap. A kiadás szintetikus, production-buildes háromszereplős böngészőpróbája a tényleges shared AI API-t használta; a beszélgetést és profiladatot a tesztadatbázisban tartotta.


## Protected GDS workspace controls · Production release 2026-12-02

Commit `b9bd416f7a0e92b5bcfa5f9c99208fbe44c0a3fe` is live as READY Production deployment [`dpl_As1kgdGz36TF58U21SvJQoN2WLq6`](https://vercel.com/narimato/habi/dpl_As1kgdGz36TF58U21SvJQoN2WLq6), at `https://habi-18ahaisj6-narimato.vercel.app`. Exact-SHA GitHub CI [46932310494](https://github.com/moldovancsaba/habi/actions/runs/46932310494) passed. The guarded release assigned `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`; `/api/health` and `/api/ready` returned HTTP 200, and anonymous `/api/kidex/access` returned HTTP 401. No local suites were run. No KIDEX capability, role, membership, or athlete data changed. Whole-app GDS adoption remains partial; see [v0.2.9 release notes](releases/v0.2.9.md) and issue #574.


## GDS role request control · Production release 2026-12-02

Commit `b627406de8a1c64c58a24e8e51381013d5545aeb` is live as READY Production deployment [`dpl_7Ro51vNJkdeHnxYkzBnzgdsn6AGA`](https://vercel.com/narimato/habi/dpl_7Ro51vNJkdeHnxYkzBnzgdsn6AGA), at `https://habi-5qqh8vy4z-narimato.vercel.app`. Exact-SHA GitHub CI [46932942161](https://github.com/moldovancsaba/habi/actions/runs/46932942161) passed. The guarded release assigned `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`; `/api/health` and `/api/ready` returned HTTP 200, and anonymous `/api/kidex/access` returned HTTP 401. No local suites were run. This release changes one GDS role-request control; whole-app GDS adoption remains partial. See [v0.2.10 release notes](releases/v0.2.10.md).


## GDS observation selectors · Production release 2026-12-02

Commit `34cd94cfc776ceaa0229cbe384c61f7bb24f5ace` is live as READY Production deployment [`dpl_ENpFUnrYPHNtS74eKW8JoKhcJ1VF`](https://vercel.com/narimato/habi/dpl_ENpFUnrYPHNtS74eKW8JoKhcJ1VF), at `https://habi-byrzf1uij-narimato.vercel.app`. Exact-SHA GitHub CI [46933384276](https://github.com/moldovancsaba/habi/actions/runs/46933384276) passed. The guarded release assigned `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`; `/api/health` and `/api/ready` returned HTTP 200, and anonymous `/api/kidex/access` returned HTTP 401. No local suites were run. This release converts two observation selectors to GDS; whole-app GDS migration remains partial. See [v0.2.11 release notes](releases/v0.2.11.md).


## GDS player-switch confirmation · Production release 2026-12-02

Commit `b3600ed9ddabe7fc4f41322f0c6bd88c6b0187cd` is live as READY Production deployment [`dpl_XZhvV7X2wD68FRVa4953yCQL9wH7`](https://vercel.com/narimato/habi/dpl_XZhvV7X2wD68FRVa4953yCQL9wH7), at `https://habi-2wrt4loww-narimato.vercel.app`. Exact-SHA GitHub CI [46933772476](https://github.com/moldovancsaba/habi/actions/runs/46933772476) passed. The guarded release assigned `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`; `/api/health` and `/api/ready` returned HTTP 200, and anonymous `/api/kidex/access` returned HTTP 401. No local suites were run. GDS Select and ConfirmDialog now govern the player-switch flow when an unsent observation would be discarded. See [v0.2.12 release notes](releases/v0.2.12.md).


## Complete player-switch draft warning · Production release 2026-12-02

Commit `5ce73869361ac3c41801918112b10fb3eb4f8865` is live as READY Production deployment [`dpl_4Sm6838K4tjyN2QfvG59Jf3Wn3gG`](https://vercel.com/narimato/habi/dpl_4Sm6838K4tjyN2QfvG59Jf3Wn3gG), at `https://habi-olduec7jh-narimato.vercel.app`. Exact-SHA GitHub CI [46934076250](https://github.com/moldovancsaba/habi/actions/runs/46934076250) passed. The guarded release assigned `habigoal.com`, `www.habigoal.com`, and `habi.doneisbetter.com`; `/api/health` and `/api/ready` returned HTTP 200, and anonymous `/api/kidex/access` returned HTTP 401. The GDS confirmation now describes all local draft state that the player switch clears. No local suites were run. See [v0.2.13 release notes](releases/v0.2.13.md).
