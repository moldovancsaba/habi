# Habi / KIDEX product requirements

**Current release:** Habi 0.2.3 (pre-1.0 snapshot; see [release record](releases/v0.2.3.md)).
**Authority:** owner-confirmed product decisions, [KIDEX integration contract](contracts/kidex-integration-v1.md), current code and [Project 14](https://github.com/users/moldovancsaba/projects/14).  
**Quality standard:** every UI change uses only [General Design System issue 81](https://github.com/sovereignsquad/general-design-system/issues/81); accessibility is required.

Requirements state is explicit:

- **Delivered:** implementation exists in source and the release has recorded evidence.
- **Partial:** some implementation exists, but an acceptance journey/gate remains open.
- **Not delivered:** no production-capable implementation is claimed.
- **Target:** approved behavior that is not necessarily implemented.

## Product boundary and personas

Habi is the daily routine, habit, check-in and athlete-feedback product. KIDEX is its professional survey and assessment module. The KIDEX Conductor authors and administers shared instruments; active coaches control narrow athlete-specific assignments; parents/coaches receive results only after review/publication and authorization.

| Persona / authority | Required capability | Current release state |
| --- | --- | --- |
| Player / athlete | Use daily Habi routines and check-ins; future KIDEX participant result view requires a separate product decision. | Habi daily flows delivered. No KIDEX fill or result UI in this release. |
| Parent | Support a linked athlete and view only authorized, published KIDEX results. | Published-result view is implemented; full production journey and consent/quality acceptance remain partial. |
| Coach | Use Habi coach workspace; assign a specific published survey and active Conductor to an authorized athlete; revoke assignment; view authorized published result. | Assignment UI/API and coach/parent result projection implemented. Full signed-in Production acceptance remains open. |
| KIDEX Conductor | Author/edit drafts, submit and publish immutable survey versions; fill/resume only exact active coach assignments; review and separately publish assigned results. | Core authoring, fill, review and publication are implemented; role-aware KIDEX navigation and idempotent timeout recovery are live. Full authenticated journey acceptance and lifecycle clarity remain open. |
| Habi Superadmin | Manage Habi administrative access and grant/revoke system-wide KIDEX Conductor permission. | Grant management implemented. It is not a Conductor grant and gives no athlete scope. Own Conductor grant cannot be revoked. |

## Requirements and delivery state

| ID | Requirement | State | Tracking / evidence |
| --- | --- | --- | --- |
| R-01 | Preserve Habi daily routines, habits, feedback, role privacy and existing data boundaries. | Delivered baseline; whole-app acceptance continues separately. | Existing Habi product contracts and audit issues. |
| KX-01 | Superadmin grants Conductor role to a verified SSO identity; Superadmin and Conductor remain distinct. | Partial: source and Production grant UI; complete write-path acceptance remains open. | [#611](https://github.com/moldovancsaba/habi/issues/611), [#631](https://github.com/moldovancsaba/habi/issues/631) |
| KX-02 | Conductor creates and edits drafts, clones existing Rapid 12 / Full 50 instruments, submits for review and publishes immutable versions. | Partial: UI/API shipped; authored version publication and full role acceptance need Production proof. | [#615](https://github.com/moldovancsaba/habi/issues/615), [#616](https://github.com/moldovancsaba/habi/issues/616), [#618](https://github.com/moldovancsaba/habi/issues/618) |
| KX-03 | Only an active coach of the selected athlete can assign one active Conductor and one published survey version; assignment expires/revokes. | Partial: assignment UI/API shipped; end-to-end live acceptance and scope-summary UX remain open. | [#632](https://github.com/moldovancsaba/habi/issues/632), [#633](https://github.com/moldovancsaba/habi/issues/633) |
| KX-04 | Assigned Conductor fills and resumes one question at a time; responses remain scoped to exact assignment and version. | Partial: source and Mongo workflow covered; live full assessment acceptance remains open. | [#617](https://github.com/moldovancsaba/habi/issues/617), [#618](https://github.com/moldovancsaba/habi/issues/618) |
| KX-05 | Completion is private; review and result publication are separate from survey publication. | Partial: transitions and UI implemented; full quality/consent gates and Production journey remain open. | [#619](https://github.com/moldovancsaba/habi/issues/619), [#620](https://github.com/moldovancsaba/habi/issues/620), [#621](https://github.com/moldovancsaba/habi/issues/621) |
| KX-06 | Parent/coach reads are restricted to linked/authorized athletes and exact published results. | Partial: scoped UI/API implemented; full Production proof remains open. | [#622](https://github.com/moldovancsaba/habi/issues/622), [#626](https://github.com/moldovancsaba/habi/issues/626) |
| KX-07 | Superadmin and Conductor roles, empty states, entry points and actions are understandable to each persona. | Partial: role-aware entry and access explanation are live; lifecycle naming, grant-panel states and signed-in persona acceptance remain open. | [persona review](reviews/2026-12-01-kidex-persona-ui-egm-review.md), [#591](https://github.com/moldovancsaba/habi/issues/591), [#640](https://github.com/moldovancsaba/habi/issues/640) |
| KX-08 | Every new UI uses GDS and meets keyboard, screen reader, contrast, zoom/reflow, reduced-motion and recovery requirements. | Partial: targeted KIDEX GDS audit passes; whole-app GDS/a11y is incomplete. | [#574](https://github.com/moldovancsaba/habi/issues/574), [GDS gap list](gds/habigoal-gds-gap-request.md) |
| KX-09 | Preserve source instrument wording, provenance, usage rights and version identity before publication. | Partial: the immutable 12/50 instrument registry pins source commit, version, wording, scales, domains and scoring model; a comparison against the pinned KIDEX schema and Hungarian wording found no item-ID or wording mismatch. Rights, intended-population approval, and frozen scoring-parity evidence remain open before publication. | [#614](https://github.com/moldovancsaba/habi/issues/614) |
| KX-10 | Global role/function capability registry and system-wide toggles. | Not delivered: product contract only; no operator UI is available. | [#612](https://github.com/moldovancsaba/habi/issues/612), [#613](https://github.com/moldovancsaba/habi/issues/613) |
| KX-11 | Anonymous culture pulse with threshold suppression and no respondent identity. | Not delivered. | [#624](https://github.com/moldovancsaba/habi/issues/624) |
| KX-12 | AI Coach may use only currently authorized published KIDEX result revisions. | Not delivered. | [#623](https://github.com/moldovancsaba/habi/issues/623) |
| KX-13 | Deliver imported KIDEX's weekly plans, longitudinal timeline, reliability alerts and guided reassessment. | Not delivered; decomposed into independent functions. | [#627](https://github.com/moldovancsaba/habi/issues/627), [#628](https://github.com/moldovancsaba/habi/issues/628), [#629](https://github.com/moldovancsaba/habi/issues/629), [#630](https://github.com/moldovancsaba/habi/issues/630) |
| KX-14 | Prove complete coach→Conductor→family journey in Production without altering real records during verification. | Not delivered: release route, health, readiness and anonymous access boundary are verified; the signed-in end-to-end journey and owner-authorized safe fixture are not. | [#626](https://github.com/moldovancsaba/habi/issues/626) |

## Non-functional requirements

- **Authorization:** default deny. Superadmin-only grant writes; identity-bound Conductor grant; athlete work additionally requires exact active coach assignment, athlete, tenant, survey version and unexpired state.
- **Data integrity:** immutable published survey/result revisions; expected-revision conflict protection; idempotency receipts; additive, checksummed migrations; no destructive rollback.
- **Privacy:** never expose unrelated athletes or general Habi records to a Conductor. Do not send answers/free text to telemetry. Parent/coach views honor link, consent, publication and exact revision.
- **Usability/accessibility:** GDS primitives only; labeled controls, keyboard flow, focus management, live state announcements, non-color status, zoom/reflow and reduced motion. A static compliance scanner is not complete accessibility acceptance.
- **Operations:** explicit loading/empty/error/denied/conflict/expired/revoked states, bounded request timeouts, retry only after state reconciliation, content-free audit events, migration and rollback guidance.
- **Evidence:** source implementation, automated tests, CI, Production deployment and signed-in task acceptance are distinct evidence. None substitutes for the others.
