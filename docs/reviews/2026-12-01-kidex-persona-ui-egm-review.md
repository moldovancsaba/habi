# KIDEX persona and UI comprehension review

**Date:** 2026-12-01  
**Scope:** Production-released KIDEX/Habi UI paths and their role/action boundaries  
**Status:** Documentation review complete; UI findings require product follow-up.

## Method and evidence

This review adapts the five-stage Elephant–Goldfish review sequence: assess the proposal, read it as a new user, critique the design and technical choices, re-check the proposal after reconciliation, then assess delivery readiness. The intent is to preserve decisions in writing and check whether a reader who did not make them can understand the system. See [EGM review](https://egm.dev/skills/egm-review/), [EGM getting started](https://egm.dev/getting-started/) and the [Google Research overview](https://research.google/pubs/elephants-goldfish-and-the-new-golden-age-of-software-engineering/).

This was a source-and-document cold read performed in one review context, not an independent fresh-context Goldfish or usability test with participants. Evidence was checked against the shipped role UI, current route components, API contracts, production status and the role decisions recorded for KIDEX. Production evidence is limited to the library/editor entry state and the empty assignment queue; no real athlete assessment was created or submitted. Accessibility claims are limited to the targeted source audit; this is not a full assistive-technology audit.

Review sequence:

1. **Approach:** Habi provides daily habits and feedback; KIDEX is a professional survey/assessment module, with a system-wide Conductor grant and separate per-athlete assignment.
2. **Comprehension:** A new reader must distinguish Superadmin, Conductor, coach assignment, and participant result access without relying on internal role names.
3. **Design/technical critique:** Compare the user-visible actions and empty/error states with authorization, implemented routes, and release evidence.
4. **Re-check:** Reconcile stale statements in the architecture and contract so source status and target policy are not presented as the same thing.
5. **Readiness:** Keep unverified role journeys and unavailable capabilities explicitly open; do not imply completeness from an authorization grant or successful page load.

## Persona action map

| Persona          | Can do in the current UI                                                                                                                                                                                                                                                                 | Cannot infer / cannot do                                                                                                                                                                                                                                                  | Clear next action                                                                                                                           |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Habi Superadmin  | Open `/admin`; see separate Habi Superadmin and own KIDEX Conductor status; grant or revoke another eligible account's system role; open the KIDEX survey library. If ungranted, grant the current verified SSO identity.                                                                | Superadmin is not itself a Conductor grant, and grants no athlete data access. The current user's own Conductor grant cannot be revoked in UI or API.                                                                                                                     | Read the explicit status; when Conductor is missing, grant the current verified account or another eligible active SSO identity.            |
| KIDEX Conductor  | From the role-aware KIDEX navigation or `/kidex`, create/edit drafts, clone Rapid 12/Full 50, submit for review, publish/retire survey versions; fill/resume only the exact active coach assignment; review, approve/reject/request revision, and separately publish an assigned result. | A system grant alone does not expose any athlete. The v0.2.4 global capability console is present in deployed source, but capability registry migration 027 is not confirmed, so those toggles are not claimed active in Production. Survey review/publish is separate from completed-result review/publish. | After migration is verified and the capability is enabled, build and publish the survey first, then ask the athlete's active coach to assign that published version and this Conductor to the athlete. |
| Coach            | In the selected athlete's workspace, assign one published survey version to one active Conductor; revoke the assignment; read eligible published results.                                                                                                                                | Cannot grant system Conductor access, fill the survey on the Conductor's behalf, or review/publish the result in v1.                                                                                                                                                      | Select the athlete, choose a published survey and a Conductor, then create the assignment.                                                  |
| Parent           | In linked-player workspace, read only eligible published KIDEX results.                                                                                                                                                                                                                  | Cannot author, assign, fill, or see a pending/unpublished result.                                                                                                                                                                                                         | Ask the coach/conductor about timing when no published result is listed.                                                                    |
| Player / athlete | No KIDEX results or assessment control is currently exposed in the player workspace.                                                                                                                                                                                                     | Cannot author, assign, fill, or read a KIDEX result in the current UI. Backend policy describes an own-result projection, but the player UI is not wired to it.                                                                                                           | Use ordinary Habi check-ins; KIDEX needs a Conductor and its published result is currently visible to coach/parent only.                    |

## Findings, severity and rationale

### P1 — Superadmin and Conductor look like one access problem

The admin screen presents a KIDEX Conductor grant panel and a link into KIDEX. The roles are technically separate: “I am superadmin” does not guarantee `/kidex` access; the account also needs the Conductor grant. An empty “verified SSO accounts” selector means there is no eligible ungranted active SSO identity, not that the current user's SSO is missing. This confusion was visible in the user's question and screenshot.

**Delivered in v0.2.2 source:** the `/admin` grant panel displays “Habi Superadmin: active” and the current account's Conductor state separately. The empty selector copy distinguishes no active Habi SSO sessions from no ungranted eligible account and refers the user to the visible current-account status. Self-revoke remains unavailable in UI and API.
**Acceptance:** a Superadmin without Conductor sees exactly why `/kidex` is unavailable and how to grant it; a dual-role user sees both grants and cannot mistake the selector for their own SSO session.

### P1 — A non-Superadmin Conductor cannot discover the KIDEX entry point

**Resolved in Production 2026-12-02 (#640):** the authenticated workspace renders a GDS role-aware KIDEX navigation entry for active Conductors. Superadmins without a Conductor grant are directed to role management; Habi admins see the distinction; other roles do not see survey-authoring navigation. Every survey API continues to authorize independently. Full signed-in Conductor workflow acceptance remains #626.

### P1 — “Review and publish” describes two different objects

Survey lifecycle has draft → submit for review → publish immutable survey version. Assessment lifecycle has complete → review result → publish result. Both are legitimate but the same verb sequence appears in one workspace; a Conductor may think publishing a survey publishes athlete results, or vice versa.

**Follow-up:** add persistent lifecycle labels and object names to action groups (“Kérdőív ellenőrzése és verzió közzététele” vs “Eredmény jóváhagyása / közzététele”), plus distinct status timelines. Keep separate confirmation text and success announcements.  
**Acceptance:** on both flows, screen reader and visual users can name the object, current state, next transition, and audience before committing.

### P1 — Conductor empty assignment queue does not tell them who must act

The empty queue says there is no active athlete assignment, but does not provide the next step: only that athlete's active coach can create the assignment. A Conductor who just received a grant may reasonably conclude the feature is missing or broken.

**Follow-up:** make the empty state say “Ask the athlete's active coach to assign a published survey and you to that athlete”; link to coach assignment instructions. Distinguish no assignments from load failure (already separate in the code).  
**Acceptance:** empty, error, expired, revoked and assigned states each identify the actor who can resolve them; refresh does not masquerade as a way to create authorization.

### P2 — Coach assignment action lacks an athlete/scope confirmation step

The control is rendered in a player-specific context and its API scopes the operation, but the form itself does not repeat the athlete name in the heading/action. Survey and Conductor selects can therefore be misread if the coach has several player tabs or switches context.

**Follow-up:** include the player name in the section title and assignment button; show a concise review summary (athlete, survey version, Conductor, expiry) before commit and in the active assignment row. Preserve revoke semantics.  
**Acceptance:** coach can verify all four assignment dimensions before saving and later identify exactly which assignment they are revoking.

### P1 — Player result access exists in policy prose but not the player UI

The contract says a player can read an own published projection, but the current workspace only mounts `KidexResults` for coach and parent. The player has no KIDEX tab and cannot see the projection. This is a material mismatch between policy intent and shipped UI, not just empty-state copy.

**Change made in this review:** the persona map, user guide and contract now state that player KIDEX access is not exposed in the current release.  
**Follow-up:** decide whether players should see published results in the player workspace. If yes, add an explicitly scoped player projection and GDS view with loading/empty/error states; if no, change policy/docs to remove that product promise. Do not expose pending assignments or answers.  
**Acceptance:** role switch and direct route checks prove the player can access only their own published projection, or explicitly cannot access KIDEX if the product decision is no.

### P2 — Parent “KIDEX results” is more explicit than the availability boundary

The tab label correctly says results, but the empty state only says no published result exists. It does not explain that the Conductor, not the player, completes this assessment and that pending results remain hidden until approval/publication.

**Follow-up:** add a short explanatory empty state for parents, with no promise of self-service completion; show “waiting for Conductor review” only if a safe, scoped status projection is deliberately implemented. Do not leak existence of another athlete's assignment or private answers.  
**Acceptance:** users understand what KIDEX means in their role without exposing unpublished assessment metadata.

### P1 — Target capabilities are documented as if they were current actions

The normative contract says Conductors can change global role/function settings, and a prior current-code paragraph claimed this grant led into complete KIDEX functionality. The global toggle UI was absent when this review was performed; see the 0.2.4 candidate and current-status deployment gate for the follow-up. Player completion is also described as an intended capability in the role matrix although the shipped flow is Conductor-only. This is a contract/source mismatch that invites incorrect operator expectations.

**Change made in this review:** the matrix now marks global function changes as planned and player self-completion as unavailable in this release; the source reconciliation says what is live and what remains unverified.  
**Acceptance:** release docs distinguish “target contract”, “implemented”, “Production verified”, and “not shipped” for every persona action.

## UX state coverage expected before closing role-flow work

Every relevant page/operation needs an accessible loading, ready, empty, error, unauthorized, stale/revision-conflict, saving, saved, expired/revoked, and retry/reconcile state. Destructive revoke/archive actions need clear object-and-scope confirmation. Focus must remain predictable after navigation, validation and modal confirmation; progress and success/failure need programmatic announcements; all controls require visible labels and keyboard operation. Do not use color alone for status. Keep survey/answer content out of telemetry and error copy.

## Decisions and sequencing

1. Resolve the P1 role-access and empty-assignment comprehension copy first; they block onboarding.
2. Separate survey-version and result-review language and state displays.
3. Add coach assignment scope confirmation and parent/player empty-state guidance.
4. Run independent fresh-context Goldfish readers against this report and current screens, then moderated task-based checks across all five personas before closing the usability acceptance work.
5. Complete keyboard, zoom/reflow, screen-reader, focus, contrast and reduced-motion review on representative role journeys. Current targeted GDS source audit is not full accessibility acceptance.

All UI changes must use the official [General Design System quality standard, issue 81](https://github.com/sovereignsquad/general-design-system/issues/81). Do not add a local component or style system to solve these findings.

## Documentation reconciliation performed

- Updated [architecture](../architecture.md) from “local/pending rollout” language to the verified Production state and documented self-revocation protection.
- Updated the [normative contract](../contracts/kidex-integration-v1.md) role matrix and current-code reconciliation to distinguish target policy from shipped behavior.
- Added role-task guidance to the [user guide](../user-guide.md), and linked this review from the [current status](../current-status.md).
- Historical [deployment](../deployment.md) and [verification](../verification.md) records retain their original dated facts; they are evidence of the state at that time and should not be read as current status.


## Global capability console follow-up · 2026-12-02

Follow-up after the 2026-12-01 persona review: the 0.2.4 Conductor-only global capability console is deployed from source SHA `2ecb889e3ce984f5b97175cf887551214fdc3046`; exact-SHA CI and guarded deployment are recorded in [the release note](../releases/v0.2.4.md). The Admin session expired during the migration operation, and no applied receipt for migration 027 was verified. Therefore the production console/capability values remain unconfirmed; the original persona findings and full signed-in acceptance gaps remain open.

| Persona         | UI action and boundary                                                                                                                                     | Potential confusion / mitigation                                                                                                                                                                           |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Habi Superadmin | Grants/revokes a system-wide Conductor grant from `/admin`; can then use the separate Conductor control only if the grant is active.                       | Admin privilege alone does not open survey authoring. Keep Superadmin and Conductor labels adjacent in Admin state. Self-revoke remains unavailable.                                                       |
| KIDEX Conductor | Opens **KIDEX funkciók kezelése**, reviews settings grouped by Player, Parent, Coach, and Conductor, and confirms one global role/function change.         | The screen says changes apply to all users in the role, have no group override, do not grant roles/athlete scope, and do not delete history. Disabled routes return a distinct forbidden capability state. |
| Coach           | Sees only the coach-assignment and coach-result switches in the global matrix; still needs active athlete scope for each assignment.                       | A system-wide switch cannot assign a specific athlete. Assignment remains a per-athlete action in the coach workspace with athlete, Conductor, survey-version, and expiry confirmation.                    |
| Parent / Player | Their feature availability follows the role’s server-side switch. Existing Habi scope and account/job controls are not switched off with product features. | A disabled function is different from “no records”; the product request maps `CAPABILITY_DISABLED` to explicit user-facing copy. KIDEX result visibility still needs publication and relationship scope.   |

The GDS console has loading, empty, unavailable/retry, confirmation, success, and conflict/reload states; the latest value is reloaded after any ambiguous PATCH result. Keyboard/screen-reader/zoom and narrow viewport acceptance evidence is still required through the project CI and release acceptance. This code-level review is not participant usability evidence.


## Production capability evidence update — 2026-12-03

After the v0.2.53 Admin update, authenticated `GET /api/v1/conductor/capabilities` returned all 15 allowlisted settings. The `conductor.kidex_surveys` and `coach.kidex_assignments` capabilities are enabled at revision 2. The signed-in Conductor survey library displays its create-draft control; coach assignment is globally available within active coach-athlete scope. No assignment was created. Migration 032 fixed the stale strict validator; the Admin interface does not expose its exact `_habi_migrations` checksum receipt. Conductor assessment fill/review, results, and Culture Pulse remain disabled. The full coach-assignment-to-Conductor-fill-to-family-results path and keyboard/screen-reader/reflow acceptance remain unverified, so this evidence does not close those persona findings. See [current status](../current-status.md).
