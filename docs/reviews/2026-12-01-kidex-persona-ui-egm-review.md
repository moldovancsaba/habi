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

| Persona | Can do in the current UI | Cannot infer / cannot do | Clear next action |
| --- | --- | --- | --- |
| Habi Superadmin | Open `/admin`; grant or revoke another eligible account's KIDEX Conductor system role; open the KIDEX survey library. | Superadmin is not itself a Conductor grant, and grants no athlete data access. The current user's own Conductor grant cannot be revoked in UI or API. | If `/kidex` denies access, check that the account has an active Conductor grant; use the grant panel to assign another account. |
| KIDEX Conductor | At `/kidex`, create/edit drafts, clone Rapid 12/Full 50, submit for review, publish/retire survey versions; fill/resume only the exact active coach assignment; review, approve/reject/request revision, and separately publish an assigned result. | A system grant alone does not expose any athlete. No global capability toggle UI is delivered yet. Survey review/publish is separate from completed-result review/publish. The regular Habi workspace has no persistent KIDEX navigation; the visible link is in the Superadmin grant panel, so a non-Superadmin Conductor may need to know the direct route. | Open `https://habigoal.com/kidex`; build and publish the survey first, then ask the athlete's active coach to assign that published version and this Conductor to the athlete. |
| Coach | In the selected athlete's workspace, assign one published survey version to one active Conductor; revoke the assignment; read eligible published results. | Cannot grant system Conductor access, fill the survey on the Conductor's behalf, or review/publish the result in v1. | Select the athlete, choose a published survey and a Conductor, then create the assignment. |
| Parent | In linked-player workspace, read only eligible published KIDEX results. | Cannot author, assign, fill, or see a pending/unpublished result. | Ask the coach/conductor about timing when no published result is listed. |
| Player / athlete | No KIDEX results or assessment control is currently exposed in the player workspace. | Cannot author, assign, fill, or read a KIDEX result in the current UI. Backend policy describes an own-result projection, but the player UI is not wired to it. | Use ordinary Habi check-ins; KIDEX needs a Conductor and its published result is currently visible to coach/parent only. |

## Findings, severity and rationale

### P1 — Superadmin and Conductor look like one access problem

The admin screen presents a KIDEX Conductor grant panel and a link into KIDEX. The roles are technically separate and explained in copy, but the actionable distinction is not prominent: “I am superadmin” does not guarantee `/kidex` access; the account needs the additional Conductor grant. An empty “verified SSO accounts” selector means there is no eligible ungranted active SSO identity (or all listed active identities are already granted), not that the current user's SSO is missing. This confusion was visible in the user's question and screenshot.

**Change made in this review:** architecture and user guidance now state the two-step relationship and how to interpret the empty state. The UI already hides self-revoke and the API denies it; this protection is documented.  
**Follow-up:** make the signed-in user's two statuses explicit in the panel (Superadmin: active; KIDEX Conductor: active/inactive) and make the empty selector state say whether it is “no eligible SSO accounts” or “all eligible accounts already granted.” Add an explicit “Open KIDEX” success/denial destination.  
**Acceptance:** a Superadmin without Conductor sees exactly why `/kidex` is unavailable and how to grant it; a dual-role user sees both grants and cannot mistake the selector for their own SSO session.

### P1 — A non-Superadmin Conductor cannot discover the KIDEX entry point

The Conductor workspace is a standalone `/kidex` route with no shared Habi navigation. The only visible “open KIDEX” action is inside the `/admin` Superadmin panel, which ordinary Conductors cannot open. Authorization can therefore be correct while the user cannot discover the workflow.

**Change made in this review:** the guide now gives the direct Production route.  
**Follow-up:** provide an authenticated, role-aware KIDEX entry point after SSO for active Conductors, without requiring Superadmin. If Habi's session model cannot safely express this system grant in primary navigation, add a dedicated lightweight route shell. Keep unauthenticated and ungranted access denied.  
**Acceptance:** a Conductor who is not a Superadmin signs in, sees a clear KIDEX entry point and reaches the survey library; a player/parent/coach without the Conductor grant never sees authoring controls.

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

The normative contract says Conductors can change global role/function settings, and a prior current-code paragraph claimed this grant led into complete KIDEX functionality. The global toggle UI is not present. Player completion is also described as an intended capability in the role matrix although the shipped flow is Conductor-only. This is a contract/source mismatch that invites incorrect operator expectations.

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
