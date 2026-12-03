# Habigoal GDS implementation and component requests

**Reviewed against:** `@sovereignsquad/gds`, `@sovereignsquad/gds-a11y` and `@sovereignsquad/gds-compliance` 6.13.0; the official GDS 6.13.0 AI Agent Guide; installed exports/declarations; and Habigoal Production source v0.2.53 (2026-12-03). `npm view` reports 6.13.0 for all three packages. The 6.13 client declarations contain no timeline or metro component. Re-check whenever GDS is upgraded.

**Governing standard:** [General Design System issue 81](https://github.com/sovereignsquad/general-design-system/issues/81). Habigoal UI must compose GDS components, templates, tokens and provider contracts; accessibility, responsive behavior, localization, async states and recovery are release requirements.

## Current GDS coverage

- v0.2.22 migrates routine history actions/text entry, knowledge search/review/entry, and coach record sharing actions to GDS controls. This is a focused slice; do not infer whole-app adoption or accessibility acceptance from it.
- v0.2.23 migrates coach interpretation-review controls and timeline download/paging actions to GDS. This does not resolve the GDS event-timeline visualization gap or establish accessibility acceptance.
- v0.2.24 migrates all daily check-in actions and rating choices to GDS controls and removes the custom choice-button styling. The change does not establish screen-level accessibility acceptance.
- v0.2.25 migrates athlete support-loop entry, return-source/time fields, notes and return-outcome actions to GDS controls. Existing continuity drafts and record contracts are preserved; screen-level accessibility acceptance remains open.
- v0.2.26 migrates shared-conversation entry/reply, thread selection, paging and coach lifecycle actions to GDS controls. Existing authorization and revision behavior are unchanged; screen-level accessibility acceptance remains open.
- v0.2.27 migrates coach report PDF upload, manual extraction/review and sourced-interpretation entry/request to GDS controls. Existing PDF, extraction and job contracts remain unchanged; screen-level accessibility acceptance remains open.
- v0.2.28 migrates the invitation-claim SSO action to GDS, preserving its busy state and identity-bound claim behavior.
- v0.2.29 migrates AI Coach actions and question/review/profile-memory/correction/recommendation textareas to GDS. Source-gating and access behavior remains unchanged; screen-level accessibility acceptance remains open.
- v0.2.30 migrates all action buttons in the multi-role workspace to GDS `Button`, preserving role-specific flows and handlers. Native fields and screen-level accessibility acceptance remain open.
- v0.2.31 migrates the role-request display-name and reminder enable/time fields to GDS. Existing validation and persistence behavior is preserved; screen-level accessibility acceptance remains open.

- Habigoal uses the single `GdsProvider` and theme stylesheet. The three GDS packages are pinned together at 6.13.0.
- GDS already ships governed charts for line, area, bar, stacked bar, pie, donut, radar, scatter, bubble, heatmap, funnel, treemap, candlestick and Sankey data. The chart contract includes missing/null values, summaries, renderer adapters, state/retry handling, and an accessible table fallback. Do not request a duplicate general chart library or Sankey component.
- GDS ships analytics, admin dashboard, resource manager, settings and CRUD editor templates, plus standard admin fields, buttons, dialogs, tables and state surfaces. Prefer those contracts over custom app widgets.
- The 6.13.0 client exports do not include a timeline or metro-map/event-journey component. Habigoal currently implements its own actor-lane timeline in `src/app/metro-timeline.tsx` and geometry in `src/lib/client/metro-geometry.mjs`, with custom CSS and SVG. This is an existing legacy surface, not a pattern to copy into new work; whole-app migration remains tracked by #574. It is a verified GDS gap. The KIDEX timeline (#628) must wait for a GDS component or published GDS composition recipe rather than add another custom renderer. The dependency upgrade alone does not make the legacy visualization GDS-compliant.

## Requests for GDS maintainers

### GDS-REQUEST-1: Accessible event timeline / metro-map component

**KIDEX addition:** the same generic contract must support immutable assessment events, plan/reassessment links, published result revisions, and private Conductor-only reliability markers without leaking those markers to family personas. Habi continues to filter and authorize records before rendering; GDS owns chronology, lanes/branches, focus, selection and accessible visual/list representations. No source answer, private reliability note or unpublished result enters the component DTO.

**Habigoal use:** player, parent and coach need one readable chronology of routines, check-ins, coach feedback, assessments, sharing and follow-up. Related events form branches; the current UI draws actor lanes and metro-style stations, and paginates old/new events. It must not expose records the current viewer is not authorized to see.

**Requested public contract:** a renderer-agnostic `GdsTimeline` / `GdsMetroTimeline` component with typed event, actor lane, relationship edge, continuation/page cursor, empty/error/loading and selection contracts. Support chronological order, deterministic ties, multi-lane role tracks, threaded branches, missing/out-of-page edge references, open/closed process markers and bounded/paginated lists. Keep geometry/rendering separate from event authorization and data fetching.

**Required behavior:** responsive mobile vertical timeline and desktop multi-lane metro layout; no information conveyed by hue alone; station labels and event detail available without hover; long localized labels and dense same-time events remain legible; hidden/private events are never rendered by the component; selection/navigation is keyboard operable; reduced-motion and forced-colors support; stable focus after page changes; visible loading, empty, unavailable, retry and partial-history states; no automatic unbounded event loading.

**Accessibility acceptance:** semantic list/timeline structure with chronological announcements, accessible actor and event names, relationship descriptions, visible focus, logical tab order, keyboard activation, screen-reader alternatives for the visual network, AA contrast, zoom/reflow, reduced motion and accessible pagination. Include an example using a real GDS theme and automated axe/keyboard tests.

**Documentation requested:** API/reference contract, responsive and localization guidance, data/relationship example, high-density and same-timestamp examples, screen-reader example, and explicit boundaries between presentation and authorization.

**Habigoal acceptance after delivery:** replace custom SVG/CSS route rendering with the GDS component; keep server authorization, event projection and cursor paging in Habi; preserve current role privacy and exact source/revision links; provide a GDS accessible list fallback for every visual state.

### GDS-REQUEST-2: Timeline design recipe and component-selection guidance

If the maintainers do not want a reusable event-timeline component in GDS core, publish an official recipe demonstrating how to compose existing GDS primitives for chronological events, actor swimlanes, relationship branches and continuation paging. The recipe must state which semantics and interactions remain the consumer's responsibility, include keyboard/screen-reader behavior, and avoid raw SVG/CSS styles that bypass tokens. This fallback keeps Habi implementation inside the canonical GDS system.

## No request needed now

- General charts, null/gap behavior, chart summaries, retry/error state and data-table fallback are already represented in 6.13.0. Habigoal migrated `src/app/checkin-graphics.tsx` to `GdsChart` with its automatic accessible table fallback in v0.2.21. No chart primitive request was required.
- Admin pages, accessible confirmation, data tables, form controls, loading/empty/error states and async action buttons are already represented by GDS templates/components. Habigoal should migrate `src/app/admin/workspace.tsx` and other live surfaces to those shipped contracts. Existing custom Habi styling is migration work, not a GDS feature gap.
- Survey-authoring-specific semantics (one-item-at-a-time form, save/resume, draft/publish lifecycle and KIDEX validation) are composed from GDS forms and states in the delivered Habi module. The 2026-12-01 persona review found workflow wording/discoverability gaps, not a missing general GDS primitive. Keep those fixes in Habi under issue #81; request a GDS change only when a repeatable generic primitive gap is demonstrated.

## Habigoal migration order

1. Keep one provider, current GDS tokens and the coordinated 6.13.0 package versions current.
2. Complete conductor authority and capability contracts before conductor screens; use GDS admin templates for #613 and #616.
3. Use GDS form and async recovery primitives for guided attempt flow #618.
4. **Complete in v0.2.21:** migrate check-in trends to GDS line/bar charts with the shipped accessible table fallback.
5. Keep both Habi and KIDEX event timeline work scoped to GDS-REQUEST-1 (or the documented recipe); Habi continues to own authorization, event projection, and paged accessible event data.
6. Migrate the remaining live application surfaces screen-by-screen, tracking scanner findings and keyboard/screen-reader evidence. Do not claim whole-app GDS compliance while legacy findings remain.

## Maintainer response checklist

- [ ] Confirm component or recipe ownership and target GDS release.
- [ ] Confirm public TypeScript contracts and data-size/pagination limits.
- [ ] Confirm keyboard, screen-reader, high-contrast, reduced-motion and responsive acceptance.
- [ ] Provide interactive and data-only examples plus API documentation.
- [ ] Publish package release and migration notes; identify breaking changes.
