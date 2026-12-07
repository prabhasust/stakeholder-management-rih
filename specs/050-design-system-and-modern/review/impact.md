# Impact of spec feedback 1 on other artifacts (F-050)

## pr gate feedback #1 (7 Dec 2026), added at the top
- `contracts/design-system-ui.md` component token list: three tokens added in code (`component.nav.text`, `component.nav.hover.background`, `component.nav.current.background`). The contract text was not edited (plan documents are not this round's to change); the spec owner should add them at G5.
- `tasks.md`: only T042 and T045 ticked (full e2e, second-brand and `npm test` green; see `implementation-notes.md`).
- `tests/e2e/register-badges.spec.ts` (F-014 TS-08): changed to look for the one sensitivity element in the trust strip.
- F-010 and F-013 rule kept: the page heading stays the one `h1` (F-010 FR-003, FR-020); see `implementation-notes.md`, point 6 of the pr feedback round.

## Spec feedback 1 (earlier)

Spec changed: design impression 1 carried into Story 10, FR-053 to FR-063 and SC-015; FR-045, FR-046, FR-050,
FR-051 extended. No plan, tasks or analysis files exist yet, so none is stale.

For the plan (G3) to pick up:
- Components in the F-013 framework to extend: record header (FR-053), chip (FR-054), tabs (FR-059), card and
  avatar (FR-056), plus new count tile, collapsible section with trend chart, quick-link row, assistant answer
  card and conversation row.
- Style guide (FR-045): one panel per pattern with empty state and carrier note; screenshots listed per FR in the G5 pack.
- Pack generator and answer key (FR-050, FR-051): new cases for counts, series, chips, conversations, build-state setting.
- Chart palette tokens (FR-010) are used by the trend chart; the contrast report (FR-006) must include it.
- Ring-fencing assessment (D14) now also covers the conversation preview and the assistant answer card source links.
- No new data, door or behaviour; no ADR beyond D-04 and A-05.

Reviewer note: the feedback numbers the impression table rows without row 5 (tabs). Tabs are added as FR-059
because the impression lists them and the spec said only "tabs" in FR-013.

# Impact of tasks feedback 1 on other artifacts (F-050)

Tasks changed: 68 to 40 (T001 to T040); US4 to US7 move to the proposed follow-up feature F-051, with their task text in
`review/moved-to-F-051.md`. Spec changed: the status column of the scope coverage table only ("carried to F-051"); no
requirement was edited.

Stale or affected:
- `spec.md` hash changed (`ea5835680ebf`); G2 reports STALE until a person re-approves with G4.
- `analysis.md` and `governance/packs/050-design-system-and-modern/analysis-report.md` rewritten for the 40 tasks;
  `G4-pack.md` revised.
- `plan.md`, `data-model.md`, `test-strategy.md` and `contracts/` are unchanged. They still describe the work record,
  feed and shell families; those parts are built by F-051, not F-050. `test-strategy.md` rows TS-14, TS-16 and TS-18
  and the adoption part of TS-11 have no F-050 task; F-051 carries them. Threat rows T-11 and T-12 likewise.
- `nfr-verification-plan.md` and `quickstart.md`: any step that opens a board, matrix, feed card, drawer, command bar
  or Ask pane frame belongs to F-051 (not edited here; plan files are G3-approved).
- `features.yml` and `docs/roadmap.md`: the F-051 entry is the product owner's to add (human-owned; drafted by the
  coordinator).
- F-051's author must read `moved-to-F-051.md` and `tasks.md` T031 and T032 (the style guide it extends).

Reviewer note: the style guide page (FR-045, FR-052) and the conversation list (FR-061) stay in F-050. The feedback
keeps "the style guide page" showing what F-050 builds and US10's patterns, and SC-015 needs rows 1 to 10 of design
impression 1. If the reviewer wants FR-061 moved too, remove its test and build text from T022 and T024 and add it to
F-051.
