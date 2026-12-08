# Implementation notes: F-052 theme version 3

## Decisions taken by default

- ASSUMPTION: no commits are made by the builder. `tasks.md` says "one task per commit", but
  `prompts/implement-guardrails.md` (named by the person who started this run) says the workflow commits. The guardrails
  were followed.
- ASSUMPTION: the "form refused" state of the screen list is a 403 on save, as `plan.md` "Screens" says, not the
  "you may not log an interaction" page.
- ASSUMPTION: the token schema is versioned in `specs/010-web-app-shell/contracts/` (the published copy the product
  reads). The identical copy in the F-050 folder is left as that feature approved it, and the F-050 contract test now
  points at the published one.
- ASSUMPTION (gap in the plan, for the coordinator): `theme-v3-ui.md` §2 draws the product name in the heading colour,
  but a profile may bring a dark sidebar (the second brand does), where that slate is about 2:1 and fails WCAG 1.4.3.
  So `apply-tokens.ts` gives the name the heading colour on the package sidebar and the sidebar's own text colour when
  the profile sets `color.sidebar.background`. Tested in `apply-tokens.test.ts`.
- ASSUMPTION: the margin rules for the privacy notice and style guide headings sit in `theme/base.css`, because the
  token-use check allows `--margin-*` only in the theme folder and the check was not changed.
- ASSUMPTION: the current item's tint in the bottom bar and More panel is widened with a shadow, not padding, so no
  item changes size (FR-011).
- Risk count line box: 29.4px, F-023's 20 px count at 1.47 (calculated from the version 2 tokens, not measured). It
  replaced the 58.8px of the three-band grid, which the base merge removed.
- ASSUMPTION (convergence feedback 2): on Home's risk matrix the count takes the number role (20 px, 500) and the band
  word keeps chip size in regular weight; both take the ink of the cell's tint, and a cell with no tint has its count
  in the heading colour.
- ASSUMPTION (convergence feedback 2): the two band **component** tokens and their three contrast pairs are removed.
  The semantic roles `color.band.ink` and `color.band.ink.risk` stay, because they are in the token and profile
  contracts approved at G3; the contrast report lists them as not drawn.
- ASSUMPTION: the F-023 register matrix and risk page also take the roles (medium weight, 11 px labels and axis words),
  as FR-013 asks of every screen merged before G5 (OI-F052-03, option (a)).

## Failing runs seen before the code (test first)

| Task | Command | What failed |
|---|---|---|
| T001 | `npm test -- tests/unit/design-screen-list.test.ts` | 24 missing "row N: state" entries |
| T003 | `npm test -- tests/unit/compare-layout.test.ts` | the module `scripts/compare-layout.ts` did not exist |
| T008 | `npm test -- tests/contract tests/unit/environment-profile-tokens.test.ts` | schema titles, the five new colours, report 1.2.0 and the profile's refusal of `font.size.body` |
| T010 | `npm test -- packages/design-tokens tests/unit/design-tokens apps/web/src/shared/theme` | version 3 values, new roles, re-points, `resolveColour`, version 2 values still present (87 failures) |
| T004 | `npm test -- tests/unit/theme-v3-sizes.test.ts` | `11ch` in `theme-components.css` |
| T012 | `npm test -- packages/design-tokens/contrast.test.ts tests/unit/design-tokens/contrast.test.ts` | 10 failures: new pairs, 7:1, `notChecked`, removed pairs |
| T019 | `npm run test:e2e -- design-theme-checks` | the loading list had no card; the planted faults (serif title, wrong sidebar, dark label, hidden pill, line on a tint, 12 px field) are each caught |
| T023 | `npm test -- scripts/check-token-use.test.ts` | 2 failures: weight and family literals were not reported |
| T025 | `npm run test:e2e -- design-accessibility` | forced colours: the selected row had no mark |
| T028 | `npm test -- tests/unit/theme-v3-design-document.test.ts` | 6 failures: version 2 words and breakpoints in `design-system.md` |
| T030 | `npm test -- tests/unit/check-evidence-names.test.ts` | the module `scripts/check-evidence-names.ts` did not exist |
| Merge fallout (T017) | `npm run test:e2e -- theme-v3-text-roles` | 4 failures: Home had 27 elements heavier than medium and a 13 px count; the register matrix axis and the risk page labels were 12 px |
| Merge fallout (T013) | `npm test -- packages/design-tokens/contrast.test.ts packages/design-tokens/theme-tokens.test.ts` | 3 failures: band pairs still reported, not listed as undrawn, band component tokens still there |

## Failures on the unchanged product (found by new screen entries)

| Screen entry | Check | Fixed in |
|---|---|---|
| `register-stakeholder-loading` | `design-theme-checks.spec.ts` (b) "at least one card": the loading bars sit on the canvas | T021 |
| `person-history`, `person-history-empty`, `organisation-history` | `design-accessibility.spec.ts` focus ring: one unnamed control in the history filters is outlined in the text colour | T021 |
| `interaction-new-form-foot`, `interaction-source-panel`, `-error` | reflow test looked for the "Simulated data" tag while the page was scrolled to a lower part. A test fault, not a product one: the test now scrolls up first for these entries | T002 |

The T002 browser run was `design-theme-checks.spec.ts` over every entry and `design-accessibility.spec.ts` in light over
the 24 new entries, not the whole `npm run test:e2e`: only the specs that read the screen list see a new entry, and the
whole run is made at T018. The other failures of that run were the sidebar focus ring, seen failing for T015.

## Failures still open at the end of phase 1

All closed. Phase 2 fixed the first two. The coordinator accepted the layout differences
(`evidence/layout/coordinator-decision.md`).

| Failure | Closes in |
|---|---|
| `design-theme-checks.spec.ts`, `register-stakeholder-loading` (b) "at least one card" (1 test) | T021 |
| `design-accessibility.spec.ts` focus ring on `person-history`, `person-history-empty`, `organisation-history`, three themes (9 tests) | T021 |
| `npm run layout:compare`: 239 failing differences, summarised in `evidence/phase1/defects.md` | T029 |

The first two were seen on the unchanged product (table above). The layout items were sorted in
`evidence/layout/triage.md`.

## Tests of this feature corrected after they were written

- `version-2-values.test.ts` planted the light set's old colour into the dark set; it now plants each set's own.
- `theme-v3-sizes-and-tints.spec.ts` expected the title role of `.nav-group-title`; T005 gives it the metadata role.
- `theme-v3-text-roles.spec.ts` had rows for elements the screens do not draw; they now point at the drawn ones, and
  the panel chip is checked on a planted chip.
- `scripts/compare-layout.ts` now lists, without failing, the height of an inline box with an unchanged line box and of
  a table cell that follows its row (two new tests, seen failing first). The capture records `inline` for this.
- `theme-v3-contracts.test.ts`: the colour name given to `buttonBackgroundToken` is held in a constant, because the
  secret scan read the literal as a secret. The scan was not changed.

## Changed look assertions (FR-017)

| File | Old assertion | New assertion | Task |
|---|---|---|---|
| `tests/unit/environment-profile-tokens.test.ts` | a profile may set `font.size.body` to 14 to 16 px | `font.size.body` is refused whatever its value | T008 |
| `tests/unit/design-tokens/tokens.test.ts` | body text is 14 to 16 px | body text is 12px | T010 |
| `tests/unit/design-tokens/apply-tokens.test.ts` | a text size outside 14 to 16 px is not applied | no profile text size is applied | T010 |
| `packages/design-tokens/theme-tokens.test.ts` | version 2 values, serif display family | version 3 values in all three sets, interface stack for titles | T010 |
| `tokens.test.ts` and the three contract tests | token document and schema 2.1.0, report 1.1.0 | 2.2.0 and 1.2.0 | T008, T010 |
| `packages/design-tokens/theme-tokens.test.ts` | pairs for the amber button; white counts on bands at 3:1; `PAIRS_LEFT_OUT` | band ink pairs as text; the "not checked" list is asserted in `contrast.test.ts` | T012 |
| `theme-tokens.test.ts`, `contrast.test.ts` | band component tokens and band ink pairs as text | no band component token; the pairs are gone and both inks are listed as not drawn | merge fallout |
| `tests/e2e/theme-v3-text-roles.spec.ts` | a planted three-band risk grid: 20 px count in the band ink, 58.8px line box | F-023's real matrix: 20 px count and 11 px word in the tint ink, 29.4px and 19.11px line boxes | merge fallout |
| `tests/unit/design-tokens/contrast.test.ts` | nine F-010 pairs first; text needs 4.5 in every set | eight (secondary text on `surface.alt` is no longer drawn); 7 in the contrast set | T012 |
| `tests/e2e/design-shell-theme.spec.ts` | page title in a serif family | page title in the interface family | T014 |
| `tests/e2e/shell-colour-signals.spec.ts` | current item weight 700 | weight 500, with `aria-current` and the bar still asserted | T014 |
| `tests/e2e/design-theme.spec.ts` | title 40px serif 600 in brand green; amber button; green sidebar | 18px, interface family, 500, heading slate; navy button; pale sidebar | T016 |
| `tests/e2e/design-register-theme.spec.ts`, `design-style-guide-theme.spec.ts`, `design-framework-record.spec.ts` | name or title in a serif family | the interface family (`^system-ui`, since "sans-serif" would match `/serif/`) | T016 |
| `tests/e2e/design-polish.spec.ts`, `design-theme-checks.spec.ts` | current item 700; card titles 600 or more | 500; card titles exactly 500 | T016 |
| `tests/e2e/design-accessibility.spec.ts` (CR-F052-01 D) | a sidebar control's focus ring is the sidebar text colour | `color.focus.ring`, like every other control | T015 |
| `tests/e2e/design-theme-checks.spec.ts` | run at 1280 × 800 | run at 1440 × 900 and 390 × 844, the sizes of `theme-v3-ui.md` §6 | T019 |
| `tests/e2e/design-shell-theme.spec.ts` | no assertion on the bottom bar's current text | `color.sidebar.current.text` (see "Decisions", T026) | T026 |
| `tests/e2e/design-brand-switch.spec.ts` | no package value is drawn under the second brand | the same, leaving out a value that a role the profile does not override also holds; button, focus ring, sidebar, link and tile asserted positively | T026 |

Not a look assertion, a wait: `design-screen-states.ts` now waits for the loading bars inside the stakeholder list, not
for the first loading bars on the page, which were the app's own while the list's code arrived.

T027 read the test diff against `0f299759`: no assertion about behaviour, data, access rules or words changed, and no
`.skip`, `.fixme` or `.only` was added to an existing test. The new specs that run only when asked for are
`f052-layout-capture.spec.ts` and `theme-v3-screenshots.spec.ts`.

## Phase 2 decisions

- T019: the sidebar's current item is required only where the sidebar has a link to the page shown (a refused page has
  none).
- T026: `theme-v3-ui.md` §3.3 names `color.text.heading` for the bottom bar's current item. The build uses the current
  item's own text colour: the same value in light and dark, and black on the contrast set's yellow, where heading slate
  would not be the checked pair.
- T028: the app also switches the detail panel at 1279 px (`register.css`). The task allows only 768 and 1200 in the
  design document, so the panel is described there without a number.
- T029: `--size-privacy-notice` and `--size-remove-confirm` keep two boxes that were as wide as their words.
- T030: `data/synthetic/seeded-users.ts` holds no name; it reads files made from the identity seed, so the cast is read
  from `data/synthetic/seeds/` alone. "Hub user", the app's word for an unnamed owner, is not read as a name. One extra
  picture (`attention-pill`) shows the amber pill the phase 1 review asked for.
- Phase 1 review item 4 (follow-up): the phone top bar's avatar still wraps to a second line. Its five items and gaps
  are wider than the 358 px there is, so keeping one line needs a size or spacing the owner fixed to change.
- Follow-up, as before this feature: the command palette runs off the right edge at 390 px
  (`evidence/after/side-by-side.md`, C).

## Last build round (convergence feedback 2)

- The coordinator merged the base (`0c66553e`: F-023, F-041) and decided the layout triage (`bd702918`).
- T029 ticked on `evidence/layout/coordinator-decision.md`. The comparison script and `before.json` are unchanged, so
  the F-023 screens are checked by pictures and the theme checks, not by the comparison.
- T030: pictures of `risk-register-table`, `risk-page`, `risk-new-form` and the new entry `home-risk-matrix`. The cast
  check now also reads the owner and the linked people of the risk screens.
- Six `shell-not-ready-risks-*` pictures (with their name lists) are out of date: the page no longer exists. Deleting
  them was not permitted in this run.

## Not done, and why

- **One commit per task** was not kept. The feedback asked for it, but `git commit` was refused in the last round, and
  a snapshot job commits the working tree while the builder runs (for example `8febb431` holds the risk matrix fix).
  Files by task:

| Task | Files |
|---|---|
| T019 | `tests/e2e/design-theme-checks.spec.ts`, `theme-v3-look-checks.ts` |
| T020 to T022 | `register.css`, `component-tokens.css`, `design-screen-states.ts` (the other screens passed) |
| T023, T024 | `scripts/check-token-use.ts`, `.test.ts` |
| T025 | `tests/e2e/design-accessibility.spec.ts`, `register.css` |
| T026 | `design-brand-switch.spec.ts`, `design-shell-theme.spec.ts`, `package.json` |
| T028 | `design/design-system.md`, `tests/unit/theme-v3-design-document.test.ts` |
| T029 | `base.css`, `layout.css`, `interactions.css`, `evidence/layout/` |
| T030 | `scripts/check-evidence-names.ts`, `tests/unit/check-evidence-names.test.ts`, `theme-v3-screenshots.spec.ts`, `package.json`, `evidence/after/` |
| T032 | `docs/architecture/architecture.md`, `docs/runbook-f052.md`, `docs/release-notes/f052.md` |
| Merge fallout | `home.css`, `risks.css`, `layout.css`, `component-tokens.css`, `component-tokens.ts`, `token-pairs.ts`, their two tests, `theme-v3-text-roles.spec.ts` |
| T030, last round | `design-screens.ts`, `theme-v3-screenshots.spec.ts`, `evidence/after/` |
| T031, last round | `scripts/run-e2e-with-profile.ts`, `test-results/contrast-report*.json` |
| T033, last round | `docs/architecture/architecture.md`, `docs/runbook-f052.md`, these notes, `review/impact.md`, the G5 pack |

## Phase 2 results (8 Dec 2026, observed)

| Check | Result |
|---|---|
| `npm run build`, `type-check`, `lint` (token-use 0 findings) | pass, on the final code |
| `npm run tokens:contrast`, package and second brand | exit 0 |
| `npm test -- --maxWorkers=3` | 903 of 904 files passed; `mock-boundary.test.ts` failed (below) |
| `mock-boundary`, `check-evidence-names`, `foundation-scan`, `design-system-scans` (no font file), `bundle-size` | after the fix, 35 passed |
| `npm run test:e2e` (whole suite, once) | 1715 passed, 4 failed, 1184 skipped (gated and per-project skips) |
| The 4 failures, run again | 3 phone theme checks passed alone (load); the 200% zoom check was a test fault, fixed, then 81 passed |
| `npm run test:e2e:second-brand` | 279 passed |
| `npm run evidence:names` | 80 screens, 0 problems |
| `gitleaks` | not run: a person runs it |
| `test:perf:*` | not run, by decision (WVR-PERF-01) |

- `mock-boundary.test.ts`: the new name script imported the screen list from `tests/`, which brought a cycle between two
  existing test helpers into the boundary scan. The screenshot run now writes `evidence/after/screens.json` and the
  script reads that. The scan and its settings are unchanged.
- The zoom check opened screens 450 px tall, so reaching the card-view button scrolled the "Simulated data" tag away.
  It now opens them 900 px tall and then shortens the window.

The table above is the phase 2 round, before the base merge. The table below replaces it as the evidence for G5.

## T031: full checks on the merged code (8 and 9 Dec 2026, observed)

| Check | Result |
|---|---|
| `npm run build`, `type-check`, `lint` (token-use 0 findings) | pass |
| `npm test -- --maxWorkers=3` (whole suite) | 986 files passed; 9077 tests passed, 0 failed, 19 skipped, 4 todo |
| `foundation-scan`, `mock-boundary`, `design-system-scans` (no font file), `bundle-size`, run again by name | 4 files, 28 passed |
| `npm run test:e2e` (whole suite, once, 1.4 h with another feature's tests running) | 1799 passed, **94 failed**, 1273 skipped |
| The 16 files holding the 94 failures, run again on their own | 139 passed, 0 failed |
| `npm run test:e2e:second-brand` | first run stopped at its one-hour limit with every sign-in failing; after the fix below, 288 passed |
| `npm run tokens:contrast`, package and second brand | exit 0 |
| `npm run evidence:names` | 83 screens, 0 problems |
| `check_traceability.py --stage implement`; `check_gate.py` G4 and `--baseline` | pass |
| `gitleaks` over `chore/sdd-factory-setup..HEAD` | no leaks, run by the coordinator at 23:27 on 8 Dec (not observed by the builder). **Commits after that are not scanned** |
| `test:perf:*` | not run, by decision (WVR-PERF-01) |
| `data/` | unchanged in this round |

- The 94 browser failures: all in files from `risk-form` onwards, many with a 401 or "We could not confirm your
  sign-in". Inferred, not proven: the shared started system stopped accepting sign-ins late in a very long run under
  load. The same files pass together on their own.
- Second brand, merge fallout: the base now starts browser tests on free ports, but a run with a named profile keeps
  that profile's identity address (port 3101). `scripts/run-e2e-with-profile.ts` now asks for the settings ports, so
  these runs need ports 5173 and 3101 free. The `test:e2e:mode-*` scripts use the same file and were not run.

## NFR verification (`nfr-verification-plan.md`)

| NFR | Result |
|---|---|
| NFR-UX-01 | Pass: axe, keyboard, focus and reflow in `design-accessibility.spec.ts`, every screen of this branch |
| NFR-UX-02 | Pass for 16 px phone inputs (V3-G); the device matrix stays deferred to F-036 |
| NFR-UX-03 | Pass: contrast reports, no failing row |
| NFR-UX-04 | Pass: `shell-colour-signals.spec.ts`, forced-colours checks |
| NFR-UX-05, NFR-UX-06 | Pass: keyboard walk, 200% zoom, 320 px |
| NFR-UX-07 | Pass: second-brand run, token-use check |
| NFR-PERF-02, NFR-PERF-11 | Not measured, by decision (WVR-PERF-01, owner 8 Dec 2026) |
| FE-33 | Pass: `bundle-size.test.ts` |
| NFR-SEC-D07, NFR-INT-09, NFR-INT-10 | Pass: cast check, `data/` unchanged, simulated mode only |

These results hold on the merged code, the F-023 risk screens included. F-041 has no screen.

## Threats and the test that passed

| Threat | Test |
|---|---|
| T-52-01 | `theme-v3-contracts.test.ts`, `apply-tokens.test.ts` (bad value in each new colour) |
| T-52-02 | `environment-profile-tokens.test.ts`, `apply-tokens.test.ts` |
| T-52-03 | `contrast.test.ts` and `apply-tokens.test.ts` (one `resolveColour`); sidebar focus ring in `design-accessibility.spec.ts` |
| T-52-04 | V3-E in `design-theme-checks.spec.ts`; contrast report |
| T-52-05 | `shell-colour-signals.spec.ts`; forced colours in `design-accessibility.spec.ts` |
| T-52-06, T-52-08, L-52-03 | merged behaviour, masking and access suites, assertions unchanged |
| T-52-07 | contrast report; reflow and zoom checks |
| T-52-09 | `design-system-scans.test.ts` (no font file) |
| T-52-10, L-52-01 | `npm run evidence:names` and `check-evidence-names.test.ts` |
| T-52-11 | `version-2-values.test.ts`, `compare-layout.test.ts`; the comparison script's rules are unchanged in phase 2 |
| L-52-02 | every picture is taken by `theme-v3-screenshots.spec.ts` from the started system |

## G5 evidence list

- Contrast reports: `test-results/contrast-report.json`, `contrast-report-e2e-profile.json`.
- `evidence/layout/compare.md` with `triage.md`.
- `evidence/phase1/review.md`.
- `evidence/after/side-by-side.md` and the pictures beside it.
- No dedicated speed run or load test was made, and no existing test was skipped (WVR-PERF-01; owner's decision of
  8 Dec 2026).
- `evidence/layout/coordinator-decision.md`.
- Open: OI-F052-01 (baseline change note, G7). OI-F052-03 (screens added at the base): done by option (a), except the
  layout measurement, which the coordinator's decision leaves out; it closes at G5.
- Follow-up, not in this feature (coordinator): the command palette runs off the right edge at 390 px.
- At G5 the product owner opens the working app (SC-005).

## How to read this change

Read in this order. Nothing here changes what a screen does or says; it changes type and colour.

1. `packages/design-tokens/base.ts` and `tokens.ts`: the version 3 values, the six new token names and
   `resolveColour`, the one rule both the page and the contrast report use for a colour.
2. `component-tokens.ts`: which role each part now takes (navy button, slate titles, warm bar).
3. `token-pairs.ts` and `contrast.ts`: what is checked, and the new list of what is not and why.
4. `apps/web/src/shared/theme/layout.css`: the line boxes and margins. Text got smaller, so each rule that sets a text
   size also sets its old line height from here. That is why so many CSS files have a one-line change.
5. `base.css`, then `shell.css` (current item, bottom bar, More panel), then the other style files (text roles only).
   `home.css` and `risks.css` give F-023's risk matrix and risk screens the same roles.
6. The only changes outside styles and tokens: `BottomBar.tsx` marks Home as the current page, and `apply-tokens.ts`
   chooses the product name's colour.
7. The checks that keep the look: `theme-v3-look-checks.ts` (one function per rule, used on every screen by
   `design-theme-checks.spec.ts`), `check-token-use.ts` (no weight or font written out by hand) and
   `check-evidence-names.ts` (pictures show invented people only).

## Plan documents updated

- `docs/architecture/architecture.md` §17 (numbered 16 before the base merge): from proposal to built (T032, T033).
- `specs/010-web-app-shell/contracts/design-tokens.schema.json`, `environment-profile.schema.json`,
  `contrast-report.schema.json` (CR-F052-01 A to C, T009).
- `specs/010-web-app-shell/contracts/shell-ui.md`, `specs/050-design-system-and-modern/contracts/design-system-ui.md`,
  `specs/051-design-system-families-for/contracts/families-ui.md` (CR-F052-02, words only, T015).

## Progress

- T001, 8 Dec: `npm test -- tests/unit/design-screen-list.test.ts`, 6 passed.
- T002, 8 Dec 16:50: screen list test and route check pass; accessibility on the 24 new entries, 53 passed, 19 failed
  (listed above).
- T004, T006, T014, T016, 8 Dec 16:40: failing-first browser run of the new theme specs on unchanged product code,
  46 failed, 19 passed. The margin guards of T004 pass on the base, as meant.
- T003, 8 Dec 16:07: `npm test -- tests/unit/compare-layout.test.ts`, 17 passed; `npm run test:e2e:layout-before`
  measured 247 pages into `evidence/layout/before.json` (8.5 MB). Product code was the base commit's
  (`git diff --stat 0f299759 HEAD -- apps packages services` empty; only test files differed in the working tree). One
  page failed on a slow list reply in the full run and was measured again alone.
- T008 to T013, 8 Dec 16:45: `npm test -- packages/design-tokens tests/unit/design-tokens apps/web/src/shared/theme
  tests/contract ...`, 1304 passed; one planted-value test of this feature was wrong (it planted the light set's old
  colour into the dark set) and was corrected to plant each set's own; one contract suite timed out in a hook under load
  and passed alone. `npm run tokens:contrast`, package and second brand, exit 0 (no failing row). `npm run type-check`
  passes. No value needed the FR-009 fallback.
- T004 to T007, T014 to T017, 8 Dec: their specs pass in the whole browser run below.
- T018, 8 Dec: `npm run test:e2e:shots-theme-v3-phase1`, 11 passed; images checked (`evidence/phase1/defects.md`).
  `npm test -- --maxWorkers=3`: 8307 passed, 2 failed (the secret scan, fixed; `access-offline`, killed under load).
  Both pass alone, 22 passed with the contract test. `npm run test:e2e`: 1536 passed, 14 failed, 1179 skipped; two
  defects fixed, then the accessibility, motion and density, shell theme and shell closing specs: 831 passed, 9 failed
  (open, above). The whole browser run was not repeated after those two style fixes. On the final code: `npm run build`,
  `npm run type-check`, `npm run lint` (token-use 0 findings) pass, and the web app, token package, unit, security,
  bundle size and theme contract tests give 5181 passed, 0 failed.
- Verification failure, 8 Dec (`prompts/fix-failures.md`): no code or test changed. Full `npm test` in
  `.sdd-verify/verify.log`: 902 files, 3 failed; 8306 tests passed, 3 failed, 19 skipped, 4 todo. Under DEC-TEST-LOAD-01
  the three files were run again on their own, one at a time: 3 files, 22 tests passed.
  - `tests/integration/access-offline.test.ts`: the child run ended with status 143 (terminated).
  - `tests/integration/register-offline.test.ts`: the child run had one 5000 ms timeout, in
    `tests/unit/register-pack-items.test.ts`.
  - `tests/unit/register/count-by-organisation-type.test.ts`: 5000 ms timeout.
  - The full run began on `2cb5b3e5`; `f6b36cb2`, committed before the re-run finished, adds only the stop note and
    the phase-1 review.


## Follow-up after G5 (9 Dec 2026)

The checks skipped when the code gate round was cut short were run on `chore/f052-followup`: see
`evidence/followup-2026-12-09.md` (FU-F052-01 and FU-F052-02).
