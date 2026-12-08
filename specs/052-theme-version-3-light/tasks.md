# Tasks: Theme version 3, light slate theme on every screen (F-052)

**Ready for review.**

**Size**: 33 tasks (T001 to T033). The task numbers equal the rows of `plan.md` "Phase plan and task estimate", so every
"plan task N" in the plan documents is T0NN here. **Build phase 1** is T001 to T018 and ends with a **STOP** for the
coordinator's review (FR-024). **Build phase 2** is T019 to T033 and starts only after that review.

**Input**: `spec.md`, `plan.md`, `research.md` (R-01 to R-17), `data-model.md`, `contracts/theme-v3-ui.md`,
`architecture/` (ADR-F052-01, ADR-F052-02, CR-F052-01, CR-F052-02), `test-strategy.md` (TS-01 to TS-19), `threat-model.md`,
`nfr-verification-plan.md`, `quickstart.md`, `checklists/open-items.md`, `design/target.html` (the acceptance picture),
`reviews/plan-review.md`, `governance/approvals/052-theme-version-3-light/G3.yaml`.

**Prerequisites**: `python3 governance/scripts/check_gate.py --feature 052 --gate G3` printed GATE CHECK PASSED (8 Dec 2026).
Setup note: `.specify/scripts/bash/setup-tasks.sh` could not run (no permission), so the feature folder and the templates
were read by hand. The agent-context update step is skipped: `AGENTS.md` and `CLAUDE.md` are human-owned.

**Carried by the G3 approval**

| Point | Where it is carried |
|---|---|
| OI-F052-04, option (a): error text on `color.surface.alt` is listed as not drawn; V3-F fails if it is ever drawn | T012, T013, T019 |
| The selected timeline entry's summary and people names take body text, not the selected-toggle navy (`timeline.css` line 63) | T006, T007 |

## Rules for every task

- **Test first.** Run the new or changed test, see it fail for the stated reason, then build. Record the failing run (command
  and the failing assertion) in `implementation-notes.md`. A task that only guards unchanged behaviour says so.
- **One task per commit**, message `T### [FR-###] short summary`.
- **Old look assertions move with their change.** The task that changes a value or a look also updates the merged assertions
  of CR-F052-01 D that it breaks. Never change what a test asserts about behaviour, data, access rules or words (FR-017).
  Keep a running list in `implementation-notes.md`: file, old assertion, new assertion, task.
- **Never skip a test** to get a pass. Never add `.skip`, `.fixme` or `.only` to an existing test (FR-023).
- **Layout does not move** (FR-011). Look changes only through tokens, `layout.css` measures, the shell and shared
  components (FR-014). Line numbers quoted below are those of base commit `0f299759`.
- **Commands.** Use npm scripts and `npm test -- <files>`; `npx` and inline environment variables may be refused in an
  unattended run, so T003, T018 and T030 add npm scripts for the evidence runs. A Playwright run clears `test-results/`,
  which holds tracked files: copy them aside first and put them back before committing.
- **Names** come from `data-model.md` and the glossary. New files get a header comment that says why they exist.
- `tasks.md` is changed only by ticking boxes. Notes go in `implementation-notes.md`.
- No task writes anything under `.github/`, `governance/` or `prompts/`, or `AGENTS.md` or `CLAUDE.md`.

## User stories

| Story | Priority | Tasks | Independent test |
|---|---|---|---|
| US1 Every screen shows the version 3 type and colours | P1 | T008 to T011, T014 to T017, T019 to T022 | On each FR-013 screen the computed title, text, sidebar, current item and button styles equal FR-001 to FR-006 |
| US2 Nothing moves, shrinks or is scaled | P1 | T003 to T005, T029 | `compare.md` shows 0 failing differences against `0f299759` at 1440, 1024 and 390 |
| US3 The values the owner did not give are shown and proved | P1 | T006, T007, T012, T013 | The contrast report has 0 failing rows in 3 sets × 2 densities; the version 2 value check passes |
| US4 The theme is proved by screenshots beside the target | P1 | T001, T002, T018, T025, T027, T030 | Every screen has its pictures beside the target; accessibility and merged suites pass |
| US5 Later features inherit the theme | P2 | T023, T024, T026, T028 | The token-use check finds 0 literals; the second brand changes with no code change |

The stories share one theme, so they are built in dependency order, not story by story: the "before" measurement must come
first, and tokens must come before any screen. Each task carries its story label.

---

## Build phase 1

### 1A. Screen list and "before" measurement (no product code changes)

- [X] T001 [US4] [FR-013, FR-056] Write the failing screen-list completeness test for every FR-013 state — `tests/unit/design-screen-list.test.ts` — test: TS-10
  - Add to `NAMED_STATES` (rows are F-051's, `specs/051-design-system-families-for/plan.md` "Screens"), keeping every existing name:
    - row 12: `detail panel`, `card selected`, `loading`, `empty`, `no match`, `error`;
    - rows 16 and 17: `error`;
    - row 26: `engager view`, `form error`, `form refused`, `form foot`, `edit form`, `edit form error`, `remove confirmation`, `removed empty`, `source panel`, `source panel error`, `interaction not found`, `person history`, `person history empty`, `person history error`, `person history no match`, `organisation history`.
  - Expected failure: the test lists each missing "row N: state".
- [X] T002 [US4] [FR-013] Add the missing screen entries so the completeness test and the route check pass — `tests/e2e/design-screens.ts`, `tests/e2e/design-screen-states.ts`, `scripts/list-routes.ts` — test: TS-10
  - Tests only: no file under `apps/` or `packages/` changes.
  - A state the running app cannot be asked for is forced with `page.route`, as F-051 does: held reply (loading), empty page (empty), aborted reply (error), 403 on save (refused).
  - Mark a loading entry with a new `DesignScreen` flag (for example `staysLoading`) so no spec waits for it to finish. The foot state scrolls after the "Simulated data" check.
  - Keep F-050's 12 entries first and in order.
  - Run `npm run test:e2e`. A new entry also runs in other specs; record any failure on the unchanged product in `implementation-notes.md` with the later task that fixes it. Never skip it.
- [X] T003 [US2] [FR-004, FR-011, FR-012, FR-021] Build the layout capture and comparison, test first, and capture `before.json` on unchanged product code — `tests/unit/compare-layout.test.ts`, `scripts/compare-layout.ts`, `tests/e2e/f052-layout-capture.spec.ts`, `package.json`, `specs/052-theme-version-3-light/evidence/layout/before.json` — test: TS-06
  - Failing test first, on small hand-made capture objects: the comparison **fails** on a 1 px change of any declared size of FR-011, on a changed line box, on changed element text, on changed document order and on a page zoom or scale other than 1; it **lists without failing** a content-sized width (button, chip, pill, tab, automatic table column) and a shorter card whose height follows its text.
  - The capture spec runs only when `F052_LAYOUT=before|after` (a new gated spec). Shape: `data-model.md` §6. Every entry of the screen list at 1440 × 900, 1024 × 768 and 390 × 844; one seeded user per entry; light set, comfortable density, clock fixed with `page.clock`.
  - Also capture `register-stakeholder-list`, `register-person-page` and `register-new-person-form` in **compact** density at the same three viewports (FR-011 "in either density"; set `srih.density` as `design-accessibility.spec.ts` does). Each record names its `density`. The comparison pairs records by route, viewport and density, and the failing test also fails when a compact record is missing on one side.
  - Add npm scripts `test:e2e:layout-before`, `test:e2e:layout-after` and `layout:compare`.
  - Before capturing, confirm `git diff --stat 0f299759 HEAD -- apps packages services` is empty. Record the commit in the file. Commit `before.json`.

### 1B. Pin text-relative sizes and move secondary text off tints (before any token value changes)

- [ ] T004 [US2] [FR-003, FR-004, FR-011] Write the failing tests for sizes that follow the text size — `tests/unit/theme-v3-sizes.test.ts`, `tests/e2e/theme-v3-sizes-and-tints.spec.ts` — test: TS-18
  - Unit: no length in `apps/web/src/**/*.css` uses `em`, `ex`, `ch` or `lh` (fails today on `11ch`, `theme-components.css` line 171).
  - Browser: every `h2` to `h4` on the privacy notice, style guide, duplicate warning, owner picker, move dialog, owners block and source panel takes one of the roles of `theme-v3-ui.md` §2. Compare its computed size with the page's own custom property for that role, so the test holds before and after the values change (fails today on headings at browser sizes).
  - Browser guard (passes today, must stay): the block margins of the privacy notice paragraphs and `h2`, an unsized `h2`, `h3` and `h4`, and the status row's last column width equal the pixel values in `before.json`.
- [ ] T005 [US2] [FR-003, FR-004, FR-011] Pin the sizes that follow the text size and give every heading a role (research R-16) — `apps/web/src/shared/theme/layout.css`, `apps/web/src/shared/theme/base.css`, `apps/web/src/shared/theme-components/theme-components.css`, `apps/web/src/shared/shell/shell.css`, `apps/web/src/features/style-guide/style-guide.css` — test: TS-18
  - `layout.css`: `--margin-text`, `--margin-heading-2`, `-3`, `-4`, `--margin-privacy-title`, `--margin-guide-subtitle`, `--size-status-count`, and the `--line-box-*` values of `data-model.md` §3. Each value is read from `before.json`, not from arithmetic.
  - `base.css`: `p, ul, ol, dl` take `--margin-text` (nested lists 0); `h2` and `h3` take the section-heading role, `h4` the row-title role, each with its line box and margin. Element rules only, so every existing class margin still wins.
  - Class rules keep their FR-003 role: `.nav-group-title` metadata; `.panel-name` row title; `.title-row-name`, `.record-header-name` record name.
  - Pin any other margin that `before.json` shows to follow its text size, and list it in `implementation-notes.md`.
- [ ] T006 [US3] [FR-008, FR-022] Write the failing tests for secondary text on tinted surfaces — `tests/e2e/theme-v3-sizes-and-tints.spec.ts` — test: TS-19
  - Each colour equals the page's resolved custom property:
    - a selected stakeholder card with its panel open: both secondary lines are `color.text`;
    - the "Simulated data" pill: `color.text`, still visible with its accessible name;
    - a selected timeline entry: its date, type, **summary and people names** are `color.text`;
    - both table header rows (`.list-table thead th`, `.timeline-participants thead th`): `component.title.text`.
  - Fails today: the colours are muted or brand primary.
- [ ] T007 [US3] [FR-003, FR-008] Re-colour every place of research R-17 — `apps/web/src/shared/components/primitives.css`, `apps/web/src/shared/records/records.css`, `apps/web/src/shared/timeline/timeline.css`, `apps/web/src/shared/theme/base.css` — test: TS-19
  - Selected card `.people-grid-line` and `.people-grid-facts`; both header rows; `.simulated-data-marker`.
  - `timeline.css` lines 63 to 65: the selected entry's **own** colour becomes `color.text` (G3 carried point), as do its date and type lines. The tint and the "Details" `aria-pressed` mark stay.

### 1C. Contracts, tokens and contrast report

- [X] T008 [P] [US1] [FR-007, FR-018, FR-027] Write the failing contract tests for CR-F052-01 — `tests/contract/theme-v3-contracts.test.ts`, `tests/unit/environment-profile-tokens.test.ts` — test: TS-01
  - The three schemas compile with ajv. A profile with `font.size.body` (`14px` or `12px`) is **refused**. A profile with the five new colour roles in hex is **accepted**. `url(x)`, `;` or `}` in any of the five is **refused** (T-52-01).
  - A contrast report with `required: 7` and a `notChecked` list validates. An undeclared property is refused in each of the three documents.
  - The token document validates against 2.2.0 (stays red until T011; say so in the failing-run note).
  - Update the old "14 to 16 px is accepted" assertion.
- [X] T009 [US1] [FR-007, FR-018, FR-027] Apply CR-F052-01 parts A, B and C to the published schemas — `specs/010-web-app-shell/contracts/design-tokens.schema.json`, `specs/010-web-app-shell/contracts/environment-profile.schema.json`, `specs/010-web-app-shell/contracts/contrast-report.schema.json` — test: TS-01
  - Exactly the tables of CR-F052-01. `schemaVersion` values of profiles do not change.
  - Update version assertions in `tests/contract/f010-contracts.test.ts`, `design-system-contracts.test.ts` and `families-contracts.test.ts` where they name 2.1.0 or 1.1.0.
- [X] T010 [US1] [FR-001, FR-002, FR-003, FR-006, FR-007, FR-010, FR-015, FR-027] Write the failing token tests: values, re-points, version 2 check, resolver and profile refusal — `packages/design-tokens/theme-tokens.test.ts`, `packages/design-tokens/tokens.test.ts`, `packages/design-tokens/version-2-values.test.ts`, `tests/unit/design-tokens/tokens.test.ts`, `tests/unit/design-tokens/apply-tokens.test.ts`, `apps/web/src/shared/theme/apply-tokens.test.ts` — test: TS-02, TS-03, TS-05
  - Every token of `data-model.md` §1 has its light and dark value; every contrast value of an existing token equals the base commit's; every type size has its `data-model.md` §1.6 value (`font.size.body` 12 px, `small` and `chip` 11, `title.3` 12, `title.2` 13, `title.1` 18, `number` 20, `input.touch` 16); `font.family.display` holds no serif family.
  - The component re-points of `data-model.md` §2 resolve as stated (primary button fill `#28375D`, hover `#1C2745`, label `#FFFFFF`; dark `#A9BCEB` with `#101A33`).
  - Version 2 check (`data-model.md` §5): lists (a) and (b). A planted version 2 value in each of the three sets fails and names the role and the set.
  - `resolveColour`: profile accent only → the bar is the accent; accent and bar → the bar override; neither → the package value. `font.size.body` in a profile is not applied.
  - Apply-step refusal (T-52-01, TS-05), for each of `color.text.heading`, `color.sidebar.current.bar`, `color.progress.track`, `color.band.ink` and `color.band.ink.risk`: a profile value of `url(x)`, or one holding `;` or `}`, is not applied and the property holds the package value; a hex value is applied.
- [X] T011 [US1] [FR-001, FR-002, FR-003, FR-006, FR-007, FR-010, FR-015, FR-027] Change the token values, add the new roles and `resolveColour` — `packages/design-tokens/base.ts`, `semantic-names.ts`, `tokens.ts`, `component-tokens.ts`, `apps/web/src/shared/theme/apply-tokens.ts`, `apps/web/src/shared/theme/component-tokens.css` — test: TS-01, TS-02, TS-03, TS-05
  - `data-model.md` §1 and §2; `tokenSetVersion` 2.2.0; `SAFE_VALUE` and the overridable list lose `font.size.body` (ADR-F052-02); `resolveColour(set, name, overrides)` in `tokens.ts`, called by the apply step.
  - `component-tokens.css` declares `--component-band-ink`, `--component-band-ink-risk` and `--component-progress-track`. T016 tests that the screens read them and T017 makes them do so.
  - TS-01 to TS-03 and TS-05 now pass. The existing contrast tests stay red until T013 changes the pair list; name them in the notes.
- [X] T012 [US3] [FR-008, FR-009, FR-010, FR-015, FR-018, NFR-UX-03] Write the failing contrast report tests — `packages/design-tokens/contrast.test.ts`, `tests/unit/design-tokens/contrast.test.ts` — test: TS-04, TS-05
  - Every pair of `data-model.md` §4 in 3 sets × 2 densities, with its ratio and threshold; every contrast-set text row requires 7; error text is a text pair on surface and canvas.
  - `notChecked` holds each pair of the §4 table with its reason, `color.status.risk` on `color.surface.alt` as not drawn (OI-F052-04 a), and the `set` field for the contrast-only bar pair. The removed pairs are absent.
  - The report and the apply step give the same bar colour for the same profile (T-52-03).
  - The second-brand profile passes; a planted failing pair makes the report command exit non-zero.
- [X] T013 [US3] [FR-008, FR-009, FR-010, FR-015, FR-018] Update the pair list and the report, and complete the second-brand profile — `packages/design-tokens/token-pairs.ts`, `packages/design-tokens/contrast.ts`, `packages/design-tokens/write-contrast-report.ts`, `tests/fixtures/environment-profiles/second-brand.json` — test: TS-04, TS-05
  - Do this only after T007: the secondary-on-tint pairs are removed because no screen draws them any more.
  - Report 1.2.0; profile values from `data-model.md` §4 "Second-brand test profile".
  - If a value fails: move it to the nearest passing value of the same hue (FR-009), never an owner value of FR-001 or FR-005; add it to the "FR-009 list" row of `plan.md` and to `data-model.md` §1, and name both files in `implementation-notes.md` (G3 will read them as stale).
  - Run `npm run tokens:contrast`, then `npm run tokens:contrast -- --profile tests/fixtures/environment-profiles/second-brand.json`.

### 1D. Shell, type and the first themed screens

- [ ] T014 [US1] [FR-005, FR-011, FR-012, FR-015, FR-038, NFR-UX-04] Write the failing shell tests — `tests/e2e/design-shell-theme.spec.ts`, `tests/e2e/shell-colour-signals.spec.ts` — test: TS-07
  - At 1440 and 1024: sidebar and rail background, items 12 px, group headings 11 px; the current item has `aria-current="page"`, weight 500, the current tint and a 3 × 15 px bar in the resolved bar colour. Widths stay 264 and 72 px.
  - A link and a button focused by keyboard in the sidebar show an outline in the resolved `color.focus.ring`.
  - The product mark is drawn in brand primary on the sidebar and the sign-in card. The More panel's current item sits on the pale tint with the bar.
  - At 390: on Home the bottom bar's Home item has `aria-current="page"`, the tint, weight 500 and the bar; on any other page no bottom bar item is current. Height, items, order and words are unchanged.
  - Sidebar colours, each equal to the resolved property: an item's text `color.sidebar.text`; the current item's text `color.sidebar.current.text`; a hovered item's background `color.sidebar.hover`; group headings, tagline and the user's role `color.sidebar.muted` at 11 px and weight 400.
  - At 390, the bottom bar: background `color.surface`; the Home (off Home) and More labels 12 px, weight 400, `color.text`; on Home the current item's text is `color.text.heading`.
  - The F-010 colour-signal assertion moves from weight 700 to 500 and still asserts `aria-current` and the bar.
  - The serif assertion of `design-shell-theme.spec.ts` (line 72) becomes the interface family.
- [ ] T015 [US1] [FR-005, FR-011, FR-012, FR-015] Theme the shell and apply CR-F052-02 — `apps/web/src/shared/shell/shell.css`, `apps/web/src/shared/theme/layout.css`, `apps/web/src/features/sign-in/components/sign-in.css`, `apps/web/src/features/shell/components/BottomBar.tsx`, `specs/010-web-app-shell/contracts/shell-ui.md`, `specs/050-design-system-and-modern/contracts/design-system-ui.md`, `specs/051-design-system-families-for/contracts/families-ui.md`, `tests/e2e/design-accessibility.spec.ts` — test: TS-07
  - `theme-v3-ui.md` §3. `--size-current-bar: 15px` replaces the bar's `var(--font-size-body)` height (line 153).
  - First change the focus-ring line of `design-accessibility.spec.ts` (line 27) so a sidebar control expects `--color-focus-ring` like every other control, and correct the comment above the test (lines 55 and 56). See it fail on the sidebar, then remove the override. List the change in `implementation-notes.md` (CR-F052-01 D).
  - Remove the sidebar focus-ring override (lines 48 to 51) and the sign-in mark's letter colour.
  - The three contract files change in words only, exactly as the CR-F052-02 patch table says.
- [ ] T016 [US1] [FR-001, FR-002, FR-003, FR-004, FR-006, FR-026, FR-037, NFR-UX-02] Write the failing text-role tests on Home, the list with its panel, the person page and a form — `tests/e2e/theme-v3-sizes-and-tints.spec.ts`, `tests/e2e/design-theme.spec.ts`, `design-register-theme.spec.ts`, `design-framework-record.spec.ts`, `design-style-guide-theme.spec.ts`, `design-theme-checks.spec.ts`, `design-polish.spec.ts` — test: TS-09
  - For **every row** of `theme-v3-ui.md` §2 that has an element on the base: computed size, weight **and colour** equal the table (colour = the page's resolved property), and the line height equals the element's base line box. This includes:
    - page title, record name and the `h1` line above it; card, section, panel and dialog titles, and the weight and colour of the unsized `h2` to `h4` of T004; row titles;
    - table header and cells; form field labels (a create form, a list filter and a timeline filter); tab labels, selected and not; primary and secondary button labels;
    - body, input, select, navigation item, and the breadcrumb with its current page;
    - chips; metadata (KPI and count-tile labels, form hints, footer, keyboard hint); the product name and tagline;
    - avatar initials, on the neutral fill and on the brand tint; the large record circle 20 px at 1440 and the phone record initials 11 px at 390;
    - field error text and a form error message; KPI numbers and count-tile numbers, a tile with a status included;
    - Home's count-bar words and counts (the chart-label row); "Collapse menu".

    The bottom bar row is asserted in T014.
  - The secondary button has fill `color.surface`, a 1 px edge in `component.button.secondary.border` and its label in `color.text.heading`.
  - Home's count bars: each track's background is the resolved `component.progress.track`.
  - Risk grid (no feature on the base fills it): on Home, plant a `ul.risk-grid` with one `li.risk-cell` for each of `risk-band-low`, `-medium` and `-high`. First read the count's base line box: `home.css` is still unchanged here, so set `--font-size-title-1: 40px` (its base value) on the planted grid and read the cell's computed line height (calculated about 58.8 px; use the reading). Record it in `implementation-notes.md` for T017, then remove the setting. Each count is 20 px, weight 500, and its line height equals that reading, written as a number in the test (not `--line-box-number`: the note under the `theme-v3-ui.md` §2 table lets an element keep its own base height); low and medium take `component.band.ink` and high takes `component.band.ink.risk`. The package gives the risk ink the same value as the old colour, so also set `--component-band-ink-risk` to a probe colour and see the high cell follow it.
  - At 1440 × 900 and 390 × 844: phone page title and record name 18 px; inputs, selects, text areas, search fields and the command palette field 16 px at 390 and 12 px at 1440; control heights unchanged.
  - The collapsed menu button and the five former label-size users are 11 px. No element is weight 600 or 700.
  - The primary button on hover keeps a white label on the darker navy. A title too long for its line is still shortened with the full title on focus and to a screen reader.
  - Update the version 2 look assertions in the six merged specs listed (serif, 40 px, amber, brand-coloured titles, weight 600; the weight 700 current item of `design-polish.spec.ts` line 83, which becomes 500), so no old assertion is left for the phase-1 run.
- [ ] T017 [US1] [FR-001, FR-002, FR-003, FR-004, FR-006, FR-011, FR-026, FR-037] Apply the text roles and line boxes in the shared CSS — `apps/web/src/shared/**/*.css`, `apps/web/src/features/**/*.css` — test: TS-09
  - Apply the size, weight **and colour** of `theme-v3-ui.md` §2 to every kind of text, whether or not its rule has a `font-size` or a colour today. Each `font-size` is paired with its `--line-box-*` (add a named measure in `layout.css` where one element's base height differs from its role's).
  - Rules known to need a colour or size they do not set today (T016 finds any other): `.tabs-tab` (`primitives.css`); `.form-label` (`form.css`), `.form-field label` (`records.css`), `.filter-select label` and `.filter-pills-label` (`theme-components.css`); `.shell-app-name` (`shell.css`); `.breadcrumb` and `.breadcrumb strong` (both `color.text`); `.count-tile-label` and `.form-hint` (metadata size); `.status-row` words and counts; the status-tile colour rule (`records.css` line 165), which no longer overrides the number or label colour; `.header-band-who .avatar` (`font.size.number`).
  - `home.css`: `.risk-cell` reads `component.band.ink` and `.risk-band-high` reads `component.band.ink.risk`; the count takes `font.size.number`, medium and `--line-box-risk-count`, a new named measure in `layout.css` holding the base line box that T016 read.
  - `theme-components.css`: `.status-track` reads `component.progress.track`.
  - Every `var(--font-weight-strong)` use and the seven `bold` literals (`shell.css` 70, 146, 705; `register.css` 12, 17; `primitives.css` 209, 242) become medium; `strong`, `b`, `th` are medium in `base.css`, except in the breadcrumb.
  - The five users of `component.type.label.size` move to `component.type.meta.size` (`data-model.md` §2).
  - The three untokened sizes (research R-04): phone `h1` (`base.css` 38), phone record name (`register.css` 165), collapsed menu button (`shell.css` 515). Also the phone record initials.
  - Phone inputs read `component.type.input.touch` under 768 px; `.command-palette input` (`shell.css` 685) needs its own phone rule.
  - Change a feature stylesheet only where its size, weight or colour differs from the §2 role (research R-01). No screen gets a value of its own.
- [ ] T018 [US4] [FR-024, FR-063] Take the phase-1 screenshots, fix what they show, run the checks and **STOP** for the coordinator — `tests/e2e/theme-v3-screenshots.spec.ts`, `package.json`, `specs/052-theme-version-3-light/evidence/phase1/` — test: TS-15 (phase 1)
  - The new spec runs only when `THEME_V3_SHOTS` is set. `phase1`: shell, Home, stakeholder list with the detail panel (table, and card selected), person page; 1440 × 900 and 390 × 844; light. Add npm scripts `test:e2e:shots-theme-v3-phase1` and `test:e2e:shots-theme-v3-after`.
  - **Open every image** beside `design/target.html` (items T1 to T8, `theme-v3-ui.md` §7). Fix overflow, clipping, misalignment, a missed old size or colour, and a missing focus ring. List each defect and its fix in `evidence/phase1/defects.md`.
  - Run `npm run build`, `npm test -- --maxWorkers=3`, `npm run lint`, `npm run type-check`, `npm run test:e2e`. Name every failure still open in `implementation-notes.md` with the phase-2 task that closes it.
  - **STOP** with `STATUS: partial` and `NEXT HUMAN ACTION: coordinator compares evidence/phase1/ with the target and writes a dated evidence/phase1/review.md`. The implementer does not write `review.md`. The product owner is not waited for (spec Q4).

---

## Build phase 2 (starts only when `evidence/phase1/review.md` exists and is dated)

Fix every defect that review lists first, each as part of T019 to T022; note any changed phase-1 value in
`implementation-notes.md`.

### 2A. Standing look checks on every screen

- [ ] T019 [US1] [FR-002, FR-005, FR-006, FR-008, FR-021, FR-022, FR-026, FR-057, SIM-PRN-08] Write the V3 look checks V3-A to V3-G with their planted failures — `tests/e2e/design-theme-checks.spec.ts` — test: TS-08
  - Exactly `theme-v3-ui.md` §6, over every entry of the screen list; V3-A at 1440 and 390; V3-G at 390. F-051's checks stay (no capitals by style; no colour, size or radius outside the tokens; at least one card; card titles with no badge, now weight 500).
  - Each plant (serif title, wrong sidebar, dark label, hidden pill, secondary line on a tint, 12 px field) makes its check fail and name the route. V3-F also fails on error text on a tint.
  - Record the clean run's real failures by route; T020 to T022 fix them.
- [ ] T020 [US1] [FR-002, FR-005, FR-006, FR-013, FR-021, FR-022, FR-026] Fix what the V3 checks find on the shell pages and sign-in states — `apps/web/src/shared/shell/shell.css`, `apps/web/src/features/shell/components/**`, `apps/web/src/features/sign-in/components/sign-in.css` — test: TS-08
  - Fix in the shared component or stylesheet; never loosen a check.
- [ ] T021 [US1] [FR-013, FR-014] Fix what the V3 checks find on register lists, organisation screens, forms and dialogs — `apps/web/src/features/register/register.css`, `apps/web/src/shared/theme-components/**`, `apps/web/src/shared/records/records.css` — test: TS-08
- [ ] T022 [US1] [FR-013, FR-014] Fix what the V3 checks find on interactions, the Ask pane, the style guide and the proving pages — `apps/web/src/features/interactions/interactions.css`, `apps/web/src/features/ask/ask-pane.css`, `apps/web/src/features/style-guide/style-guide.css`, `apps/web/src/shared/timeline/timeline.css` — test: TS-08
  - A screen that composes no shared component is listed in `implementation-notes.md` and brought onto the shared components, not styled on its own. After this task the whole V3 spec passes.

### 2B. Token use, accessibility, brand and merged suites

- [ ] T023 [P] [US5] [FR-014] Write the failing token-use tests for weight and font family literals — `scripts/check-token-use.test.ts` — test: TS-13
  - Fail mode reports a planted `font-weight: 600`, `font-weight: bold` and `font-family: Georgia` outside `packages/design-tokens/` and `apps/web/src/shared/theme/`, naming file and line; token references pass.
- [ ] T024 [US5] [FR-014, NFR-UX-07] Extend the token-use check and remove any literal left — `scripts/check-token-use.ts`, `apps/web/src/**/*.css` — test: TS-13
  - `npm run lint` finds 0 colour, size, radius, weight or font literals.
- [ ] T025 [US4] [FR-019, NFR-001, NFR-UX-01, NFR-UX-05, NFR-UX-06] Extend the accessibility checks to every route and fix what they find — `tests/e2e/design-accessibility.spec.ts`, `apps/web/src/shared/**` — test: TS-11
  - On every screen-list entry: axe WCAG 2.1 AA with 0 violations; keyboard walk-through; names and announcements; visible focus; reduced motion; 200% zoom and 320 CSS px with no loss and no sideways scroll for reading; forced colours (current item, selected row and status pills still readable).
  - Add only the checks this spec does not already make. A failure is fixed in the shared component.
  - The sidebar focus-ring line was changed in T015: confirm every control, sidebar included, expects `--color-focus-ring`, in all three sets.
- [ ] T026 [US5] [FR-015, BI-02] Prove the brand switch with the second-brand profile — `tests/e2e/design-brand-switch.spec.ts`, `tests/e2e/design-shell-theme.spec.ts`, `package.json` — test: TS-12
  - First add `design-theme-checks.spec.ts` to the `test:e2e:second-brand` script, so the V3 checks also pass with the second brand's resolved values (TS-12).
  - `npm run test:e2e:second-brand`: primary button, links, focus ring (sidebar included) and bar take the second brand; headings stay `color.text.heading`; the mark stays the placeholder; no code change.
  - The "no package placeholder is still drawn" assertion leaves out only a value that a role the profile does not override also holds; assert sidebar text, current text and tile icon positively (TS-12).
- [ ] T027 [US4] [FR-017, FR-023, FR-043] Finish the merged-suite look updates and prove no behaviour assertion or skip changed — `tests/**`, `specs/052-theme-version-3-light/implementation-notes.md` — test: TS-14
  - Guard task, no new behaviour. `npm test` and `npm run test:e2e` pass.
  - Read the whole test diff against `0f299759`: each changed assertion is in the list with its CR-F052-01 D row; none is about behaviour, data, access rules or words (masked "Hidden" and access assertions unchanged, T-52-06, T-52-08).
  - No new `.skip`, `.fixme` or `.only` in an existing test. The two new gated specs are named as new, not skipped.

### 2C. Design document and G5 evidence

- [ ] T028 [P] [US5] [FR-016] Bring `design/design-system.md` to version 3, test first — `tests/unit/theme-v3-design-document.test.ts`, `design/design-system.md` — test: TS-17
  - Failing test first: in sections 1 to 13 there is no "serif" (the word "sans-serif" is allowed), "amber", "mint" or "deep green"; section 1 names `specs/052-theme-version-3-light/design/target.html`; section 4 states the breakpoints 768 and 1200 px; no section from 1 to 13 names another breakpoint. A breakpoint is a width in "at N px and over", "under N px" or "N to M px"; only 768 and 1200 are allowed, with 767 and 1199 as the top of a range (fails today on 1280 and 1279).
  - Then edit sections 1, 3, 4, 5, 6, 8, 9, 10, 12 and 13 (research R-13). Section 0 is the owner's record: do not edit it. In section 12 change only the look; keep the owner's screen patterns for later features.
- [ ] T029 [US2] [FR-004, FR-011, FR-012, FR-021] Capture `after.json`, compare, and fix every failing difference — `specs/052-theme-version-3-light/evidence/layout/after.json`, `specs/052-theme-version-3-light/evidence/layout/compare.md`, `apps/web/src/shared/**/*.css` — test: TS-06
  - First check for new base commits (`git log HEAD..chore/sdd-factory-setup`). If a screen was added or changed there (OI-F052-03): merge the base, add the screen to the list, and measure it against the rebased base **without** F-052's styles, recording that commit. If that measurement cannot be made inside this worktree, stop and ask the coordinator.
  - `npm run test:e2e:layout-after`, then `npm run layout:compare`: 0 differences in declared sizes, line boxes, words or order, in comfortable density and in the compact captures of the list, record and form screens. Content-sized differences stay listed.
- [ ] T030 [US4] [FR-020, FR-025, FR-044, NFR-SEC-D07] Take every screen's pictures, write the side-by-side page and check counts and cast — `tests/unit/check-evidence-names.test.ts`, `scripts/check-evidence-names.ts`, `tests/e2e/theme-v3-screenshots.spec.ts`, `package.json`, `specs/052-theme-version-3-light/design/target.html` (read only), `specs/052-theme-version-3-light/evidence/after/` — test: TS-15
  - Failing test first: the check fails on a planted name that is not in the cast, and on a screen with fewer pictures than required (6; the More panel has its 3 phone pictures, plan "Screens").
  - The harness writes, beside each picture, the text of every element that shows a person (rows, cards, panel and record names, owners, participants, user menu). The cast is read from `data/synthetic/seeds/` and `data/synthetic/seeded-users.ts`. No data is written by hand.
  - The same check reads `design/target.html` (Story 4 scenario 7): the person names in `.namecell`, `.panel-name`, `.rec-name`, `.user b`, each dialog's `aria-label` and the greeting's first name are all in the cast. The failing test also plants an unknown name in a copy of that markup.
  - `after`: every screen-list entry × light, dark, contrast × 1440 × 900 and 390 × 844 (dark and contrast applied with the app's own `applyTokens`, as F-051 does). Add npm script `evidence:names`.
  - `evidence/after/side-by-side.md`: each picture beside its target panel (plan "Screens") or the section 0 values, with items T1 to T8 and every defect. **Open the pictures** and fix defects, then retake them and rerun T029's comparison if a stylesheet changed.

### 2D. Closing

- [ ] T031 [FR-002, FR-023, NFR-002, NFR-INT-09, NFR-INT-10] Run the full checks, the security checks and the size and font checks — `specs/052-theme-version-3-light/implementation-notes.md` — test: TS-14, TS-16
  - `npm run build`; `npm test -- --maxWorkers=3`; `npm run lint`; `npm run type-check`; `npm test -- tests/security/foundation-scan.test.ts`; `npm test -- tests/performance/bundle-size.test.ts`; `npm run tokens:contrast` (default and second brand); `npm run test:e2e`; `npm run test:e2e:second-brand`.
  - The no-font-file check passes (T-52-09). `data/` is unchanged. No `test:perf:*` run.
  - Record each result as Observed or not run. `gitleaks` is run by a person: list it as not run.
- [ ] T032 [FR-014, FR-027] Update the architecture view as built, write the run book and the release note — `docs/architecture/architecture.md`, `docs/runbook-f052.md`, `docs/release-notes/f052.md` — test: none (documents)
  - Architecture §16: from proposal to as built, with both text sequences and their failure paths.
  - Run book: how to check the theme, the profile refusal of `font.size.body` (a client profile that sets it must drop it), monitoring (nothing new), and rollback (revert the merge; contracts return to 2.1.0 and 1.1.0; no data migration).
- [ ] T033 [FR-017, FR-023, NFR-PERF-02, NFR-PERF-11] Write the implementation notes and the G5 evidence list — `specs/052-theme-version-3-light/implementation-notes.md` — test: TS-14
  - "How to read this change" (the same text goes in the pull request).
  - The changed look assertions (FR-017); stale plan documents, if any; the NFR verification result for each row of `nfr-verification-plan.md`; each threat T-52-01 to T-52-11 and L-52-01 to L-52-03 with the test that passed.
  - G5 evidence list: contrast reports, `compare.md`, phase-1 review, `side-by-side.md`; the statement that no dedicated speed run or load test was made and no existing test was skipped, citing WVR-PERF-01 and the owner's decision of 8 Dec 2026; open items OI-F052-01 and OI-F052-03; the owner opens the working app at G5 (SC-005).

---

## Dependencies and order

- T001 → T002 → T003: the screen list is complete before `before.json`, and `before.json` exists before any style change.
- T003 → T004 → T005 and T006 → T007: pins and re-colouring come before token values.
- T008 → T009 → T010 → T011 → T012 → T013. T013 also needs T007.
- T014 → T015 and T016 → T017 need T011. T018 needs T001 to T017.
- **STOP after T018.** T019 needs `evidence/phase1/review.md`.
- T019 → T020 → T021 → T022. T023 → T024 (T024 after T022). T025 and T026 after T022. T027 after T016 to T026.
- T029 after every task that changes a stylesheet (T005 to T026). T030 after T029. T031 after T028 to T030. T032 → T033.

## Parallel work

One builder, one commit per task. Only these three can safely run beside others (different files, no shared run):

| Task | Can run beside | Why |
|---|---|---|
| T008 (contract tests, US1) | T004 to T007 | touches only contract and profile tests |
| T023 (token-use tests, US5) | T020 to T022 | touches only `scripts/check-token-use.test.ts` |
| T028 (design document, US5) | T025 to T027 | touches only the design document and its test |

US2, US3 and US4 have no parallel tasks: they share the stylesheets, the pair list or the screen list. Run one browser
suite at a time.

## Implementation strategy

**First increment**: build phase 1 (T001 to T018): the theme on the shell, Home, the stakeholder list with its panel and
the person page, proved by the contrast report and reviewed by the coordinator. It is not mergeable on its own: FR-013
needs every screen. **Then** phase 2 brings every other screen, the standing checks and the G5 evidence.

## Traceability (governed-sdd)

"Test first in" is the task that writes the failing test; it comes before the build task. "Guard" means the requirement
keeps something unchanged, so its test passes before and after.

| FR / NFR ID | Test first in | Built or proved in |
|---|---|---|
| FR-001 | T010, T016 | T011, T017 |
| FR-002 | T010, T016, T019 | T011, T017, T020, T031 |
| FR-003 | T004, T010, T016 | T005, T007, T011, T017 |
| FR-004 | T003, T004, T016 | T005, T017, T029 |
| FR-005 | T014, T019 | T015, T020 |
| FR-006 | T010, T016, T019 | T011, T017, T020 |
| FR-007 | T008, T010 | T009, T011 |
| FR-008 | T006, T012 | T007, T013 |
| FR-009 | T012 | T013 |
| FR-010 | T010, T012 | T011, T013 |
| FR-011 | T003, T004, T014 | T005, T015, T017, T029 |
| FR-012 | T003, T014 | T015, T029 |
| FR-013 | T001 | T002, T020, T021, T022 |
| FR-014 | T019 (computed values), T023 (literals) | T021, T022, T024, T032 |
| FR-015 | T010, T012, T014 | T011, T013, T015, T026 |
| FR-016 | T028 | T028 (target drawn at plan) |
| FR-017 | T027 (guard) | T027, T033 |
| FR-018 | T008, T012 | T009, T013 |
| FR-019 | T025 | T025 |
| FR-020 | T030 | T030 |
| FR-021 | T003, T019 | T020, T029 |
| FR-022 | T006, T019 (guard) | T007, T020 |
| FR-023 | T027 (guard) | T031, T033 |
| FR-024 | T018 (review) | T018 |
| FR-025 | T030 | T030 |
| FR-026 | T016, T019 | T017, T020 |
| FR-027 | T008, T010 | T009, T011, T032 |
| NFR-001, NFR-UX-01, NFR-UX-05, NFR-UX-06 | T025 | T025 |
| NFR-002, NFR-INT-09, NFR-INT-10 | T031 (guard) | T031 |
| NFR-UX-02 | T016 | T017 |
| NFR-UX-03 | T012 | T013 |
| NFR-UX-04 | T014 | T015 |
| NFR-UX-07 | T023 | T024, T026 |
| NFR-SEC-D07 | T030 | T030 |
| NFR-PERF-02, NFR-PERF-11 | none: deferred (WVR-PERF-01) | T033 states it |
| SIM-PRN-08 | T019 | T020 |
| BI-02 | T026 | T026 |

**Ids of earlier features that `spec.md` cites as sources**, carried so that they are not lost: F-013 FR-037 (T016, T017);
F-051 FR-038 (T014), FR-043 (T027), FR-044 (T030), FR-056 (T001), FR-057 (T019), FR-063 (T018).

Success criteria: SC-001 T019, T031; SC-002 T029; SC-003 T010, T012; SC-004 T018, T030; SC-005 T033 (owner at G5);
SC-006 T027; SC-007 T025; SC-008 T024; SC-009 T026; SC-010 T027, T033; SC-011 T008, T019.

## Required task types

| Type | Where, or why not applicable |
|---|---|
| Contract files and tests | T008, T009; UI contract words T015 |
| Unit tests then code | T001 to T017, T023, T024, T028, T030 |
| Access grant and refusal tests; ring-fencing pack | Not applicable: no access rule and no new surface (FR-012). Existing access suites run unchanged (T027) |
| Mock service and seed | Not applicable: no backend is added or changed (`connector-impact.md`) |
| Connector work and fault modes | Not applicable: no connector is touched (`connector-impact.md`) |
| Sandbox-mode note | Nothing to run in sandbox mode. A person runs `gitleaks` (T031) |
| Accessibility | T025 (every screen), T014, T016 |
| Observability | Not applicable: no new request, log or metric; CSS and token values only |
| Security: threat-model controls and scans | T008, T012, T019, T027, T030, T031, T033 |
| Residency check | Not applicable: no new component, region, service, font or fetch (plan "Processing location") |
| Performance test | Not applicable: the owner ruled out speed runs (FR-023, WVR-PERF-01). The existing size check runs (T031) |
| Infrastructure code | Not applicable: none |
| Documents and diagrams | T015, T028, T032 |
| Closing: NFR verification, security checks, run book and rollback, release note, "How to read this change" | T033, T031, T032, T032, T033 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/052-theme-version-3-light/spec.md` | G2 approved | `fef2170da7a6` |
| `specs/052-theme-version-3-light/plan.md` | G3 approved | `da6822c0957f` |
| `specs/052-theme-version-3-light/research.md` | G3 approved | `fbe2e6114c15` |
| `specs/052-theme-version-3-light/data-model.md` | G3 approved | `8d5b8e04ea13` |
| `specs/052-theme-version-3-light/contracts/theme-v3-ui.md` | G3 approved | `3b84adfbc26e` |
| `specs/052-theme-version-3-light/test-strategy.md` | plan | `8aa9481ab87f` |
| `specs/052-theme-version-3-light/threat-model.md` | G3 approved | `d8da8455176f` |
| `governance/approvals/052-theme-version-3-light/G3.yaml` | 8 Dec 2026 | see G4 pack |
