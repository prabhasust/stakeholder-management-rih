# Independent review: tasks gate

Pass: 1

Blocking findings: 2

Verdict (E05): Not ready. 2 blocking, both fixed by adding lines to existing tasks. No new task or plan change is needed.

`check_gate.py --feature 052 --gate G3` and `--baseline` passed (WVR-001 note).

## Blocking

- **B1. `tasks.md` T011, T017: no task draws the two new colour roles on screen** (FR-003, FR-007, FR-018; threat T-52-03; data-model §2).
  - The tasks add `component.band.ink`, `component.band.ink.risk` and `component.progress.track`, and prove them in the contrast report. No task changes the CSS that should read them. `tasks.md` never mentions the band ink or the track.
  - `home.css` line 95 (`.risk-cell`) still reads `--color-brand-onPrimary`. In light that is white on `#53955B` and on `#B07D36`, about 3.6:1 (hand calculation). The required value is black.
  - `theme-components.css` line 185 (`.status-track`) still reads `--component-table-header` (`#ECEFF5`), not `#E8EEF2`.
  - The report would pass while proving colours that are not drawn. T013 also removes the old `onPrimary`-on-band pairs.
  - No check would catch it. Nothing on the base registers an `open-risks` card, so axe never sees the risk grid. The untokened-value check accepts either token. The fault would appear when F-023 merges.
  - Fix:
    - In T017, or T011: `.risk-cell` reads `component.band.ink`, and `.risk-band-high` reads `component.band.ink.risk`. The count takes `font.size.number` (FR-003: 20 px; it reads `title.1` today). `.status-track` reads `component.progress.track`.
    - In T016: add a failing assertion for both. Use the track on Home's count bars, and a component test or a planted grid for the risk cells.

- **B2. `tasks.md` T016, T017 (also T014): several rows of the FR-003 table have no test, and some have no build instruction** (FR-003, FR-005; Story 1 sc. 7 and 9; author self-check "every requirement has a task that writes a failing test").
  - T016 lists the kinds it asserts. It leaves out form field labels, tab labels, button labels, the product name, tagline, avatar initials (including the 20 px record circle), field error text, count-tile numbers and bottom bar labels. V3-A to V3-G do not check them either.
  - T017 applies the contract "at every `font-size` declaration". Several of these rules have no `font-size`, so their colour would stay as it is:
    - `.tabs-tab` reads `--color-text` (`primitives.css` line 128); FR-003 says `#465469`.
    - `.form-label` (`form.css`) and `.form-field label` (`records.css` line 120) set no colour, so they stay body colour.
    - `.shell-app-name` (`shell.css`) sets no colour, so it takes the sidebar text `#596779`.
  - Story 1 sc. 7 states a white bottom bar, 12 px `#596779` labels and a current item in `#465469`. T014 and V3-B assert only the current item's tint, weight, bar and `aria-current`.
  - Fix:
    - T016 asserts size, weight and colour for each row of `theme-v3-ui.md` §2 that has an element on the base.
    - T014 asserts the bottom bar's background, label size and colour, and the current item's text colour (and the sidebar item and current text colours).
    - T017 says "apply size, weight **and colour** of §2 to every kind", not only where a `font-size` exists.

## Worth fixing

- **T015 / T025, `tests/e2e/design-accessibility.spec.ts` line 27** (FR-005, FR-017). This merged spec expects the sidebar focus ring in `--component-sidebar-text`. T015 removes that override, so the spec will fail on screens with a sidebar. No task says to change the line, and CR-F052-01 D does not list the file, so T027's "each changed assertion has its D row" cannot be met. Fix: T014 changes it to `--color-focus-ring` and lists it in `implementation-notes.md` as an addition to D.
- **T026, `package.json` `test:e2e:second-brand`** (FR-015; TS-12; contract §6). TS-12 says the V3 checks pass under the second brand. The script runs only `shell-colour-signals`, `design-brand-switch` and `design-shell-theme`. Fix: T026 adds `design-theme-checks.spec.ts` to the script.
- **T010** (threat T-52-01). The threat model names TS-05 for "a bad value in each new colour is not applied". T008 tests only the schema refusal. Fix: add the apply-step refusal case for the five new colours to T010.
- **T003, T029** (FR-011 "in either density"). The layout comparison runs in comfortable density only, as research R-06 says. Nothing compares compact sizes with the base. Fix: capture a few dense screens (list, record, form) in compact too, or have the approver record that comfortable is enough.
- **T030** (Story 4 sc. 7; FR-025). The scenario checks names in the screenshots **and the target**. The cast check reads only the screenshots. Fix: run it over `design/target.html` too.
- **T016** (FR-006; analysis C1). Add the secondary button's white fill, outline and heading-colour label.
- **T028** (Story 5 sc. 5; analysis C2). Also fail on a breakpoint other than 768 and 1200 px.

## For the approver

- **Analysis I1 (More panel, 3 pictures instead of 6).** The G3-approved plan already states this under "Screens". Recording it at G4 stops SC-004 reading as failed.
- **Analysis G1.** `test-strategy.md`, the two ADRs and the two CRs are not pinned by G3. Pinning them at G4 is sensible.
- **Assumed defaults.**

| Question | Default | State |
|---|---|---|
| Q6: primary button in the dark set | Light navy-blue fill `#A9BCEB`, label `#101A33` | Accepted under DLG-001 (OI-F052-02). `spec.md` still says "assumed - pending review" |

## Checked and found sound

- The 33 tasks match the plan's 33 rows. The order holds: screen list, `before.json`, size pins, re-colouring, tokens, then the contrast report. The stop after T018 matches FR-024.
- Both points carried by G3 are in the tasks (OI-F052-04 a; the selected timeline entry).
- The screen states T001 names cover the "Add" column of the plan's "Screens" table.
- Failing-test-first is stated for the behaviour changes, and the tasks that leave a test red until a later task say so.
- The V3 look checks, the version 2 value check, the token-use extension and the layout comparison each have a planted failure.
- Unhappy paths: profile refusal of `font.size.body`, CSS injection in the new colours (schema), a failing contrast pair, loading, empty and error states.
- No access rule or connector changes, so there are no new refusal or fault tests. Nothing needs sandbox mode.
- No task skips or deletes an existing test, writes a human-owned file or runs a speed test. Data is the synthetic pack only.

## Not run

- Tests, build, lint, type check, the browser suites and the contrast report. No coverage report exists at this stage.
- The G4 gate check, as the review rules require.
- Only this file was written.
