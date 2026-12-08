# Tasks: Theme across every screen (F-051)

**Ready for review.** Revised after tasks feedback 1 (`review/tasks-feedback-1.md`).

**Size**: 38 tasks (T001 to T038), within the project cap of 40. T001 to T019 are **build phase 1** and end with a **STOP** for the coordinator's screenshot review (FR-045). T020 to T038 are **build phase 2** and start only after that review. The task numbers equal the rows of `plan.md` "Task estimate and the 40-task cap", so a reader can compare the two lists row for row. The screen list moved into phase 1 (now T016), so the earlier T016 to T026 are now T017 to T027.

**Input**: `spec.md` (revised after plan feedback 1), `plan.md`, `research.md`, `data-model.md`, `contracts/` (`families-ui.md`, `families-answer-key.schema.json`, `families-sample.schema.json`), `architecture/` (ADR-F051-01 to 03, CR-F051-01 to 04), `test-strategy.md` (TS-01 to TS-22), `threat-model.md`, `nfr-verification-plan.md`, `ring-fencing-residency.md`, `connector-impact.md`, `privacy-assessment.md`, `cost-model.md`, `quickstart.md`, `checklists/open-items.md`, `design/target.html` (the acceptance picture), `review/tasks-feedback-1.md`, `reviews/tasks-review.md`.

**Prerequisites**: G3 was valid when this list was first written (`python3 governance/scripts/check_gate.py --feature 051 --gate G3` printed GATE CHECK PASSED). Tasks feedback 1 then had plan documents edited (`review/impact.md`), so G3 reports those files as STALE until a person re-approves them. Setup note: `.specify/scripts/bash/setup-tasks.sh` could not run (no permission); the feature folder and the template were read by hand. The agent-context update step is skipped because `AGENTS.md` and `CLAUDE.md` are human-owned.

**Decisions carried by these tasks**:

| Decision | Where it is carried |
|---|---|
| G3 1. The header accent line and the four type strips are decorative (each strip also has an icon and a word). They are left out of the 3:1 pair list, with the reason written in CR-F051-01; the target's amber `#EF9F27` and strip colours stay as default light values | T004 (test: the pair list holds neither, and the reason is stated), T005 (values) |
| G3 2. Sidebar group titles use the paler tint `#E1F5EE` on `#0F6E56` (about 5.5:1) at the target's size; the pair stays in the list at 4.5:1; sidebar item text stays near-white | T004, T005 |
| G3 3. The risk grid's middle band is `color.status.cooling` (amber), not `color.status.steady`; the white counts are large text, so the green, amber and red pairs are checked at 3:1; a pair below 3:1 takes a darker value of the same hue, never slate | T004, T005, T014, T015 |
| Tasks feedback 1, B1: one view toggle. The existing `shared/records/ViewToggle.tsx` is restyled; no second component | T006, T007 |
| Tasks feedback 1, B2: performance is measured on every screen of the screen list | T033 |
| Tasks feedback 1, B3 (DEC-F051-14, **decided**): a capped page walk over the list door's own read, as the user. No aggregate, no new connector operation, no mock grouping read. At the cap the chart card shows a message with a link to the list, never a partial number. The cap is a setting | T012, T013, T014, T015 |
| Tasks feedback 1, B4: the count read's logging and data faults are tested | T012, T036 |
| Tasks feedback 1, B5: the screen list holds every row and named state of the plan's "Screens" table | T016; used by T029, T032, T033, T035 |
| OI-F051-09: sign-in mark letter uses `appName` when loaded, else "S" | T010, T011 |
| OI-F051-11: the Home help line may be dropped at the phase-1 review | T014, T015, T019 |
| D14 and REG-004 interim defaults stand for the compliance owner at G5 | T036, T038 list them in the G5 evidence list |

## Amendment A: the product owner's design-foundation brief (7 Dec 2026). Overrides the order and the stop below where they differ.

The product owner asked for a design foundation first, applied first to the stakeholder (contacts) list and a record detail panel, reviewed in the browser by the owner, before the design reaches any other screen. The design decisions are in `design/design-system.md` (repository root). Read it before T004. The coordinator re-planned this list; the product owner re-approves G2, G3 and G4.

**Build order:**
1. **Phase 1a, the foundation and the first screen** (then STOP for review): T001 to T009 (pack, tokens, components, shell), T016 (screen list), T017 and T018 (stakeholder list and person page), **T039 and T040 (new: list toolbar, selection, detail panel and states)**, then **T019** as amended below.
2. **Phase 1b, after the owner accepts the first screen**: T010 and T011 (sign-in), T012 to T015 (count read and Home).
3. **Phase 2**: T020 to T038, as written.

**Changes to existing tasks:**
- **T004 and T005:** the values are those of `design/design-system.md` §5 to §7. That includes the new `font.weight.medium` 500, `button.primary.case` "none" (the validator accepts "none"), card radius 10 px, and cards on `elevation.1` with no border.
- **T007:** icons as `design/design-system.md` §3. Also build the shared `Toolbar`, `SearchField`, `FilterSelect`, `FilterChips`, `GhostButton` and `IconButton` of §8.
- **T009:** also fixes causes C7, C8 and C10 of §2: even shell gutters without the negative margin, the header without "Mode: simulated" and with the quiet tag, and the footer reduced to one quiet line. Every F-010 rule on what is shown stays.
- **T019:**
  - **Viewports:** 1440 × 900 and 390 × 844, plus a 1024 × 768 sanity pass.
  - **Images:**
    - the list in table view and in card view;
    - a selected row with the detail panel open;
    - the loading, empty (no records), no-match and error states;
    - keyboard focus on a row and inside the panel;
    - the person page.

    Each in light at both viewports, and the list and the panel also in dark and contrast.
  - **Run the app, look at every image and fix what is wrong** before stopping:
    - overflow, clipping, misalignment;
    - a missing focus ring;
    - text or contrast faults;
    - a control that cannot be reached by keyboard.

    List each defect found and how it was fixed in `evidence/phase1/defects.md`.
  - Write `evidence/phase1/side-by-side.md` against `design/target.html` panel 2 and `design/design-system.md` §9.
  - **Then STOP** with `STATUS: partial` and `NEXT HUMAN ACTION: coordinator reviews evidence/phase1/, then the product owner reviews the working screen in the browser and records acceptance in review/owner-acceptance.md.` Do not start phase 1b until `review/owner-acceptance.md` records the owner's acceptance.

**New tasks:**
- [X] T039 [US0] (FR-059, FR-060, FR-061, FR-062) Write the failing tests for the stakeholder list's toolbar, selection, detail panel and states (`design/design-system.md` §9). The tests compare with the register answer key as each seeded user:
  - **Toolbar:** search by name. Filters for organisation, owner, status and kind, using only parameters the existing list door accepts. Active filters show as removable chips, and "Clear filters" clears them.
  - **Count line:** the result count is counted only over records the user may open.
  - **Selection:**
    - a click on a row, or Up/Down then Enter, selects it;
    - the selected row shows the brand tint and a left bar, and has `aria-selected`;
    - the detail panel shows the header, the trust strip, the key facts, the linked counts and "Open full record";
    - "Edit" shows only where the backend allows it;
    - Escape closes the panel and returns focus to the row.
  - **Panel position:** at 1440 px the panel is beside the list. At 1024 px it overlays the list from the right. At 390 px it is a full-screen sheet with a back button.
  - **States:**
    - loading: skeleton rows and a skeleton panel;
    - empty: "No stakeholders yet";
    - no match: "No stakeholders match these filters", with "Clear filters";
    - error: the hub cannot be reached, with "Try again";
    - a masked field: "Hidden", with a lock.
  - **Focus ring:** the 2 px brand focus ring is visible on every control.
  - **Existing behaviour kept:** the F-014 list tests keep their assertions.

  — `tests/e2e/design-register-list.spec.ts`, `apps/web/src/features/register/*.test.tsx` — FR-043, FR-056, design-system §9 — test: TS-12 (part)
- [X] T040 [US0] (FR-059, FR-060, FR-061, FR-062) Build the toolbar, row selection, `DetailPanel` and the list states by composing the shared components of `design/design-system.md` §8.
  - The panel reads the full record through the existing person and organisation read doors, so each selection writes one access-log entry, and shows only the items FR-061 lists.
  - No new door, and no change to what the list does today.

  — `apps/web/src/features/register/**`, `apps/web/src/shared/theme-components/DetailPanel.tsx`, `apps/web/src/shared/records/**` — FR-043, FR-056, design-system §9 — test: TS-12 (part)

The list is now 40 tasks, which is the cap.

## Amendment B: theme version 2 (product owner, 7 Dec 2026, about 08:30). Overrides the look in every task below.

- **Values and target:** every token value, colour, shape and component look comes from `design/design-system.md` version 2
  and `design/target.html` version 2.
- **Rework:** work already done in the snapshot (72f18db) is kept where it fits and changed where version 2 differs:
  - the teal values become deep green, mint and amber;
  - the round title badges become plain titles plus row icon tiles;
  - the kind strips become icon tiles with a kind chip;
  - the header becomes the top bar;
  - the donut chart becomes `StatusBar` rows.
- **Tests:** the assertions that version 2 changes, in T004, T006, T008, T014 and T039, follow version 2:
  - "sidebar background equals the brand token": deep green;
  - "titled cards show a badge": plain title, and rows have an icon tile;
  - "accent line": none;
  - "primary button filled brand": amber with dark text;
  - "page title serif from the display stack".
- **T007** also builds `KpiStrip`, `ListRow`, `IconTile`, `FilterPills`, `Select`, `StatusBar`, `Breadcrumb`, `SidebarUser`
  and `SimulatedPill` (FR-065). The task count does not change, so the cap of 40 holds.
- **T017 and T018 (person and organisation pages):** follow `design/design-system.md` §12.1 ("Before F-016 is merged"):
  - `RecordHeader` with the large mint circle and the serif name;
  - the "Roles across linked records" chips with counts, from the existing roles-seen read, counted only over records the
    user may open;
  - `PillTabs` over the existing sections;
  - the two-column frame, with the existing sections as cards on the left and key facts, owners and the trust strip on the
    right.

  Actions appear only where their feature is merged.
- **The phase-2 forms task:** the new person and organisation forms and their dialogs follow §12.4, with `FormField`,
  `TextInput`, `SelectField`, `DateField`, `TextArea`, `RemovableChip`, `Callout` and `ActionBar`.
- **The rebase task (T028):** when F-016's interaction screens are on the base, theme them to §12.1 (timeline and selected
  interaction).
- **Out of scope:** §12.2 (briefing) and §12.3 (capture) are patterns for F-019/F-030 and F-018. F-051 does not build them.

**Stale approvals (expected)**: T005, T007, T009, T013 and T015 edit the contract text of F-050, F-010, F-013 and F-014 as CR-F051-01 to -04 allow (G3 approved them). Any task may update `plan.md`, `data-model.md` or `contracts/` wording only if the code shows a plan fault; each edit is listed in `implementation-notes.md`. G3 may report STALE for those files and G4 for `tasks.md` itself; a person re-approves them at the code gate (AGENTS.md "Stale approvals").

**Tests**: Included. Every requirement has a task that writes a failing test, placed before the task that makes it pass. Each test task says what a caller observes (a response, a refusal, a value, a computed style, text on a screen). Test ids `TS-nn` are from `test-strategy.md`, which holds each pass and fail criterion in full; a test task names the TS rows it writes and must meet every criterion in them. Where a check can only pass from the start (a scan or a run that guards what must not be added), the same task also plants one bad example and shows the check finds it, so the test is seen to fail first.

**Organization**: By user story, in **dependency order**, not story number. Stories (spec.md): **US2** the synthetic pack and the contract checks (first, because every later test reads the answer key); **US0** the theme on every screen (tokens, components, shell, sign-in, count read, Home, the screen list, the lists and pages, then the rest); **US1** the proof (contrast, accessibility, performance, words, evidence). The closing tasks carry no story label.

## Task line format

`- [ ] T### [P?] [US#?] Description — path(s) — trace IDs — test: TS-nn`

`[P]` means different files and no dependency on an incomplete task. Task numbers in "Dependencies" and "Parallel examples" match this list.

## Rules that apply to every task

- One task per commit, message `T### [FR-###] short summary` (AGENTS.md). A task that joins a test part and a build part is committed as two commits with the same task number, test part first.
- Follow `governance/standards/code-readability-standard.md` and the `readable-code` skill: small files named for their job, glossary names (stakeholder, organisation, interaction, commitment, risk, role, trust strip, token, Home card, type strip, design target), comments that say why. Plain React and plain CSS.
- A test must be seen to fail before the code that makes it pass. Record the first failing run (command and failure seen) in `specs/051-design-system-families-for/implementation-notes.md` as **Observed**.
- Every test that needs the running system uses `startSystem()` from `tests/helpers/started-system.ts` (P10). Every test that shows records signs in as a seeded user and compares with `data/synthetic/generated/families-answer-key.json` (or the register or framework answer key). No hand-written record fixture: where a record case is missing, extend the generator in T003, never the test. Two inputs are not records and are made in the test: the donut component's group list (more than 8 groups, built by a loop with names "Type 1", "Type 2" and so on) and the count cap, set low through the setting.
- Colours, sizes, spacing, radii and durations come only from tokens (FR-021, FE-26). No primitive is restyled for one screen; no F-050 primitive is forked.
- Behaviour, data, access rules and DOM text of existing screens do not change (FR-043). A test that asserts visual structure the theme replaces (for example "There is nothing on your Home page yet") is updated mechanically and listed in `implementation-notes.md` for the code owners; no `expect` line about roles, allowed keys, 403 or 404 is changed.
- Every word added follows FS §9.6 (second person, buttons name the action, no "scope" or "persona", dates as "27 Nov 2026"), in sentence case (FR-032).
- No task writes a human-owned file: nothing under `.github/`, `governance/`, `prompts/`, `policy/`, `.claude/`, `.specify/memory/`; not `AGENTS.md`, `CLAUDE.md`, `.dependency-cruiser.cjs`, `.spectral.yaml`, `.gitleaks.toml`. If a task finds it needs one changed, it lists the change in `implementation-notes.md` for a person and carries on. A CI workflow goes under `pipeline/proposed/` (T037). The G5 pack under `governance/packs/` is written by the pack skill, not by a task.
- Synthetic data only; people only from the invented cast; new invented text only under WVR-002 (FR-029).
- Do not edit `tasks.md` except to tick boxes. Notes go in `implementation-notes.md`.

---

## Build phase 1 (T001 to T019), then STOP

### Pack and contract checks (US2, first: every later test reads the answer key)

**Goal**: Both new schemas compile; the pack, answer key and sample hold every Story 0 case, rebuilt byte for byte.

**Independent test**: Run the generator twice and compare; run `npm test -- tests/contract/families-contracts.test.ts` (its schema parts pass after T003; see T001).

- [X] T001 [US2] Write the failing contract test. It compiles `families-answer-key.schema.json` and `families-sample.schema.json` with ajv 8.17.1 and ajv-formats; for each it accepts a good example and refuses a bad one; for the answer key it refuses one bad example per `kind` whose `expected` has another kind's shape (a `greeting` entry holding a tile list); it validates a good count-door reply (`GET /api/v1/register/summary/by-organisation-type`) and refuses an undeclared property, a group count that does not sum to `total`, and more than 50 groups; it parses token contract 2.1.0 and checks it holds every name of `data-model.md` §1. If a schema fails to compile, fix the schema in this task and list the change in `implementation-notes.md`. The test is written in three `describe` blocks that turn green at different tasks: the two schemas at T003, the token contract at T005, the count door at T013. Until then the later blocks stay red, which is expected. — `tests/contract/families-contracts.test.ts`; `specs/051-design-system-families-for/contracts/*.json` (only to fix a compile fault) — FR-030, FR-031; SC-010; CR-F051-01 to -04 — test: TS-01
- [X] T002 [US2] Write the failing pack tests. Run the generator twice and expect byte-identical pack, style-guide sample and answer key; expect each FR-029 case present with an answer-key entry that names the tests using it: seeded users with different Home tile sets (one sees only "Find a stakeholder", one sees none), a seeded user with a first name, the fixed clocks 09:00, 14:00 and 19:00 Canberra time on `2026-12-01` (`FAM-HOME-CLOCK-*`), tiles (`FAM-HOME-TILES-*`), Home rows with and without a registered test card (`FAM-HOME-ROWS-*`), header controls for each switch state (`FAM-HDRCTL-1`), organisation types for at least three types (`FAM-ORGTYPE-1`) with **a person with no organisation** (counted as "No type set") and **an archived person and an archived organisation** that the expected counts leave out, a seeded user who **may open the register but no record** (profile `register-no-records`, `FAM-ORGTYPE-NONE`, answered 200 with zeros), a seeded user with no register role (profile `no-register`, answered 403), a seeded user whose openable records include a restricted or ring-fenced one (for the access log), and one record of each kind of item (interaction, commitment, issue, risk); every person from the invented cast, simulation-domain addresses only, screening passes, the WVR-002 log present; each merged feature's pack test still passes. — `tests/unit/families-pack.test.ts` — FR-029, FR-030, FR-031; NFR-003; NFR-SEC-D07; NFR-INT-09; NFR-INT-10; SYN-SAF-01; SYN-SAF-06; SYN-SAF-09; SYN-SAF-10; SYN-GEN-03; SYN-GEN-06; SYN-TIM-01; SYN-KEY-01; SYN-KEY-04; SYN-KEY-06; SIM-DAT-01; SIM-DAT-03; SC-010 — test: TS-21
- [X] T003 [US2] Build the generator extension: `data/synthetic/config/families-plan.json` (new invented text under WVR-002, logged and screened), `data/synthetic/families-items.ts`, `data/synthetic/families-answer-key.ts`, `data/synthetic/theme-sample.ts`, and wire them in `data/synthetic/generate-pack.ts`; raise the pack version to the next free minor (OI-F051-06, R-16) and note it. Run `npm run generate`, `npm run validate`, `npm run reconcile`. The answer key is never loaded into the hub or a mock. The records mock seed gets the new rows through the generator only. — `data/synthetic/**`, `data/synthetic/generated/families-answer-key.json` — FR-029, FR-030, FR-031; NFR-003; SYN-SEED-01; SYN-PRN-07; SIM-PRN-08; SC-010 — test: TS-21, TS-01

### Tokens (US0)

**Goal**: Token contract 2.1.0 holds the theme: brand, accent, canvas, card, badge, four kind strips, chip, toggle, type roles, case none, with dark and contrast values.

**Independent test**: `npm run tokens:contrast` passes with every new pair; computed `text-transform` is none on buttons, tabs and menu items.

- [X] T004 [US0] Write the failing token tests. (a) Computed `text-transform` is `none` for the primary button, secondary button, tab label and a menu item, and their DOM text is unchanged; (b) each type role (headings, body, labels, numbers) uses its token, the page title is 24 px and medium weight, the font family is the system stack, and the network list shows 0 font files and 0 font-service requests; (c) the contrast report lists every new pair in 3 sets × 2 densities, text at 4.5:1 or more and large text and parts at 3:1 or more, under the default and the second-brand profile, and fails the build on a failing pair; a profile that overrides a component token is refused (T-51-15); **the pair list holds the sidebar group title pair (`#E1F5EE` on `#0F6E56`, 4.5:1), and the green, amber and red white-count pairs at 3:1 with the middle band `color.status.cooling`, and holds neither the accent line nor the four strips, with the reason stated (G3 decisions 1 to 3)**; (d) the token-use check, in fail mode, finds 0 colour, size or radius literals in `apps/web/src`, and a planted literal is found. The tests fail first because tokens 2.1.0 do not exist. — `packages/design-tokens/*.test.ts`, `tests/e2e/design-theme.spec.ts`, `tests/unit/token-use.test.ts` — FR-024, FR-032, FR-033, FR-053, FR-054; NFR-UX-03; SC-006, SC-013 — test: TS-02, TS-03, TS-04
- [X] T005 [US0] Build token contract 2.1.0 (CR-F051-01, ADR-F051-02): values per set and density in `packages/design-tokens/tokens.ts`, `component-tokens.ts`, `token-pairs.ts`; set the three case tokens to none; add the type-role and theme tokens; the second-brand profile overrides only the brand and accent semantic colours (F-050 rule, A-12); apply them in `apps/web/src/shared/theme/component-tokens.css` and `base.css`; patch F-050's `design-tokens.schema.json` text as CR-F051-01 states; make `scripts/check-token-use.ts` fail on a literal and widen its folders. A failing contrast pair changes its base value only, in the same hue (G3 decision 3), and each change is recorded in `implementation-notes.md`. Run `npm run tokens:contrast`, the same with `-- --profile tests/fixtures/environment-profiles/second-brand.json`, and `npm run lint`. — `packages/design-tokens/**`, `apps/web/src/shared/theme/*.css`, `scripts/check-token-use.ts`, `specs/050-design-system-and-modern/contracts/design-tokens.schema.json` — FR-021, FR-024, FR-032, FR-033, FR-046, FR-047, FR-048, FR-049, FR-050, FR-051, FR-052, FR-053, FR-054; SC-006, SC-013 — test: TS-02, TS-03, TS-04

### Components (US0)

**Goal**: The three components every screen is made of exist, with outline icons and the product mark, and the one view toggle has the new look.

**Independent test**: `npm test -- apps/web/src/shared/theme-components apps/web/src/shared/records/ViewToggle.test.tsx` passes.

- [X] T006 [US0] Write the failing component tests. `Card` with a title shows a round brand-colour badge holding an icon, then the title in the brand colour, and TypeScript refuses a title with no icon (a type test); `Card` with `kind` shows a 4 px top strip in that kind's token and shows the kind's icon and word; a card with no title shows no badge; `Page` shows the canvas background, the large brand-colour title and its actions; `SectionTitle`. **The existing `shared/records/ViewToggle.tsx`**: two joined buttons that each show an icon (`list` for table, `grid` for cards), the selected one filled in the brand colour with `aria-pressed="true"`; the accessible names stay "Table" and "Cards", the group stays "View", the test ids `view-toggle` and `view-words` stay, and the words "Showing as a table" and "Showing as cards" are still read by a screen reader (they may be visually hidden). Also: primary buttons filled, secondary outlined, inputs with a hairline border, chips rounded with a word; `ProductMark` is built from tokens, has the same test id and accessible name as the old logo and changes under the second brand; the 22 new icons draw from inline paths and no package; every item of `NAVIGATION_CATALOGUE` has an icon. — `apps/web/src/shared/theme-components/*.test.tsx`, `apps/web/src/shared/records/ViewToggle.test.tsx`, `apps/web/src/shared/components/Icon.test.tsx`, `apps/web/src/features/shell/components/ProductMark.test.tsx` — FR-021, FR-034, FR-046, FR-049, FR-050, FR-051, FR-052; SC-016 — test: TS-06, TS-04
- [X] T007 [US0] Build `Page.tsx`, `Card.tsx`, `SectionTitle.tsx` in `apps/web/src/shared/theme-components/`; restyle the existing `shared/records/ViewToggle.tsx` in place (**no second view toggle**; its props do not change, so `RecordList` and `StakeholderListPage`, and every list built on them, get the new look at once); extend `Icon.tsx` with `icon-paths.ts` and `icon-name.ts` (22 outline icons drawn for the hub, A-10, OI-F051-10 option A); add `ProductMark.tsx`; restyle the F-050 primitives through tokens only (no fork, no prop change); patch F-013's `building-blocks-ui.md` text as CR-F051-03 states. `RecordHeader` and `RecordList` keep their props. — `apps/web/src/shared/theme-components/**`, `apps/web/src/shared/records/ViewToggle.tsx`, `apps/web/src/shared/records/records.css`, `apps/web/src/shared/components/**`, `apps/web/src/features/shell/components/ProductMark.tsx`, `specs/013-record-screens-framework/contracts/building-blocks-ui.md` — FR-021, FR-034, FR-046, FR-049, FR-050, FR-051, FR-052; SC-016 — test: TS-06, TS-04

### Shell (US0)

**Goal**: The shell has the full-height brand sidebar with icons and groups, the white header with the accent line, the search box that opens the existing palette, the initials avatar menu and the quiet SIMULATED DATA tag.

**Independent test**: `npm run test:e2e -- design-shell-theme` and `npm run test:e2e:second-brand`.

- [X] T008 [US0] Write the failing shell tests, on every screen that shows the shell (sign-in, access refused and hub unavailable have none). The page-title colour is asserted here only on Home; T029 asserts it on every screen once all are restyled. Sidebar: computed background equals the brand token, text is white, each item has an icon, the current item has the darker band, the left bar and `aria-current`; groups collapse and expand by pointer and keyboard with `aria-expanded` announced; `srih.navGroups` holds only catalogue keys and is cleared at sign-out; at 1280 the sidebar is full, at 1000 icons only, at 375 a menu button. Header: white with a 3 px bottom border in the accent token, search box shows "Search" and "Ctrl K" and opens the existing palette (its name and entries unchanged), and at 375 px it is an icon button that opens the same palette; the avatar shows initials and no photo and opens a menu holding exactly the name, roles, Spacing and Sign out. Header controls follow `FAM-HDRCTL-1`: with nothing registered Ask and the capture inbox count are absent; **with a test Ask control registered it shows, and with a test capture-inbox count registered it shows**; there is no notifications control; a refused header-control registration shows nothing. The SIMULATED DATA tag is visible, small, in the muted colour with no fill, above the page title, with its accessible name. Under the second brand the sidebar, accent line, mark and app name change with no code change; no organisation's logo appears. — `apps/web/src/features/shell/components/Navigation.test.tsx`, `Header.test.tsx`, `UserMenu.test.tsx`, `tests/e2e/design-shell-theme.spec.ts`; `package.json` spec list for `test:e2e:second-brand` — FR-016, FR-034, FR-035, FR-036, FR-038, FR-046, FR-047, FR-048; NFR-UX-04; NFR-UX-05; SC-016 — test: TS-05
- [X] T009 [US0] Build the shell: sidebar (`Navigation`), `Header`, `UserMenu`, `Shell`, `PageArea`, the SIMULATED DATA tag restyle (restyled, never removed or hidden, DEC-F051-10), `shared/shell/header-controls.ts` (new registry, ADR-F051-01), `browser-marks.ts` (`srih.navGroups`), `shell.css`; the Ctrl-K palette is unchanged (DEC-F051-05); patch F-010's `shell-ui.md` text as CR-F051-02 states. Every F-010 rule on what is shown, to whom and when stays. — `apps/web/src/features/shell/components/**`, `apps/web/src/shared/shell/header-controls.ts`, `apps/web/src/shared/shell/browser-marks.ts`, `apps/web/src/shared/shell/shell.css`, `specs/010-web-app-shell/contracts/shell-ui.md` — FR-016, FR-034, FR-035, FR-036, FR-038, FR-046, FR-047, FR-048; SC-016 — test: TS-05

### Sign-in (US0)

**Independent test**: `npm test -- SignInPage` and the F-004 and F-010 sign-in suites pass.

- [X] T010 [US0] Write the failing sign-in tests. A centred card on the canvas shows the product mark, the app name, one sentence on what the hub is for, and the existing sign-in button; every `SignInMessage` state shows inside the card with its existing words; the mark letter is `appName` when loaded, else "S" (OI-F051-09); no sidebar or header; the flow is unchanged. — `apps/web/src/features/sign-in/components/SignInPage.test.tsx`, `tests/e2e/design-shell-theme.spec.ts` — FR-037, FR-026 — test: TS-07
- [X] T011 [US0] Build the sign-in page and `SignInMessage` as a card on the canvas. — `apps/web/src/features/sign-in/components/SignInPage.tsx`, `SignInMessage.tsx` — FR-037, FR-026 — test: TS-07

### Count read (US0)

**Goal**: One new read-only door returns counts of stakeholders and organisations by organisation type, counting only records the user may open (ADR-F051-03, CR-F051-04). Method (DEC-F051-14, decided): the door walks the same F-006 read the list door uses, as the signed-in user, in pages of 100, up to a cap. No aggregate, no new connector operation, no change to the records mock.

**Independent test**: `npm test -- tests/unit/register/count-by-organisation-type.test.ts`; `npm run probe`.

- [X] T012 [US0] Write the failing door tests against `startSystem()`. **Counts**: the reply for each seeded profile equals `FAM-ORGTYPE-1` (only records the user may open; archived left out; a person with no organisation, or whose organisation the user may not open, is under "No type set"); the `register-no-records` user gets **200 with totals of 0**; the `no-register` user gets **403** `not_allowed` and no count (the two replies differ; only the screen looks the same, T014). The reply holds no undeclared property and no record id or name; group counts sum to `total`; at most 50 groups. **Refusals and limits**: **401** with no token; **400** for any query parameter; **429** with `Retry-After`. **Cap**: with the setting `register.countRecordCap` set to 1 (through the started system), the reply is **503** with type `urn:srih:problem:count_limit_reached` and no count; with the setting absent or invalid the cap is 5,000 per kind and the pack's counts come back. **Access log (T-51-07)**: for the user whose records include a restricted or ring-fenced one, the access log gains the same `read` entry the list door writes for those rows; with the access log not writable (`setAccessLogWritable(false)`) that user gets **503** `log_unavailable` and no count. A reply holding only general records follows the list door's rule (the entry is held, AM-14). **Store faults**: `down` gives 503, `throttled` 429, `slow` 503 at the timeout, `bad_data` **503 with no partial count**, and `duplicate` gives 200 with **each record counted once** (equal to `FAM-ORGTYPE-1`). The request id appears in the log and the log holds no record name. **Surface**: add the door to `tests/security/ring-fencing-surfaces.ts` with a grant case and a refusal case. — `tests/unit/register/count-by-organisation-type.test.ts`, `tests/contract/families-contracts.test.ts`, `tests/security/ring-fencing-surfaces.ts`, `tests/helpers/started-system.ts` (only if it has no way to set a setting row) — FR-041; FS-ACC-05; NFR-002; SC-018 — test: TS-09, TS-01, TS-20
- [X] T013 [US0] Build the door as a capped page walk: the route and handler in the register backend, reading people and organisations with `reader.listAll` (the list door's F-006 read: role step, store as the user, second check, masking, access-log entry, failing closed, each id once), stopping at the cap and answering `count_limit_reached` when a kind has more rows than the cap; read the cap from the setting as `records.listPageSize` is read; add the problem type `count_limit_reached` (503); add the operation to `register-bff.openapi.yaml` as CR-F051-04 states, run `npm run generate:api-types`, and update the register door inventory the contract tests read. One request from the browser. Run `npm test` and `npm run probe`. — `services/bff/src/api/register-doors.ts`, `services/bff/src/api/problem.ts`, `services/bff/src/register/**`, `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml`, `apps/web/src/features/register/register-types.ts`, `tests/support/register-doors.ts` — FR-041; SC-018 — test: TS-09, TS-01

### Home (US0)

**Goal**: Home is the "My work" page: the greeting, the tiles, the designed empty states, the risk grid and the two donut charts, with the Home card registry.

**Independent test**: `npm test -- HomePage home-card-registry DonutChart` and `npm run test:e2e -- design-home`.

- [x] T014 [US0] Write the failing Home tests, using Playwright `page.clock`. **Greeting and tiles**: the page title at 09:00, 14:00 and 19:00 Canberra time equals `FAM-HOME-CLOCK-*`, and has no name when the session holds none; no summary line of counts; tiles per profile equal `FAM-HOME-TILES-*` (merged-only and all-four-test-pages) as cards with round badges, 0 disabled tiles, the hero button "Log an interaction" only where that tile shows. **Rows**: "Due soon", "Recent changes", "To confirm", "Needs attention" and "Open risks" each show a designed empty state with no count, record or link (`FAM-HOME-ROWS-none`). **Registry rule, one test per outcome** (`FAM-HOME-ROWS-*`): a test card shows for an allowed user with its type strip; a refused read (403 and 404) draws nothing and no text and the row shows its empty state; an unavailable read (**429**, 503 and a network failure) shows F-013's general message in that row only, naming no record; a `load()` returning `[]` draws nothing; the strip equals the facts in the read's reply and an item with no `trust` is dropped; an `https://` or `javascript:` href is dropped; **a title holding markup shows as plain text** (T-51-03); **at most 5 items per row**; one `load()` per card per visit. **Risk grid**: each cell is stated in words, middle band amber; **a reply with a missing cell shows the empty state**. **Charts**: each legend line in words with its percentage, the total, a visually hidden table with the same numbers, and "Other types" beyond 8 groups (component test with a generated group list); counts equal the answer key; a user who may open none sees total 0 and the empty sentence; **a 403 from the count read shows the same empty state with no explanation** (T-51-05); **a 429 or 503 shows F-013's general message in the two chart cards only**; **`count_limit_reached` shows in each chart card "There are too many records to chart here." with the link "Open the stakeholder list" or "Open the organisation list", and no number**; **exactly one count request per Home visit** (T-51-06). **Words**: the help line is present; "There is nothing on your Home page yet" occurs 0 times in `dist` and the DOM. — `apps/web/src/features/shell/components/pages/HomePage.test.tsx`, `apps/web/src/shared/records/home-card-registry.test.ts`, `apps/web/src/shared/theme-components/DonutChart.test.tsx`, `tests/e2e/design-home.spec.ts` — FR-026, FR-039, FR-040, FR-041, FR-042, FR-055; SC-014, SC-018, SC-019 — test: TS-08, TS-09
- [x] T015 [US0] Build Home: `HomePage.tsx` with the greeting (A-07: before 12:00, 12:00 to 16:59, from 17:00, Canberra time), tiles from navigation items and registered feature pages (R-13), the hero "Log an interaction" button with its tile (P-04), the empty-state cards, the risk grid, `DonutChart.tsx` in inline SVG with no chart package, the chart cards' general and cap messages, the help line (OI-F051-11), `shared/records/home-card-registry.ts` with the one outcome rule (ADR-F051-01, R-14), the Home words in `shell-messages.ts`, and the count read call; update the old-placeholder test in F-010 mechanically and list it for the code owners. — `apps/web/src/features/shell/components/pages/HomePage.tsx`, `apps/web/src/shared/theme-components/DonutChart.tsx`, `apps/web/src/shared/records/home-card-registry.ts`, `apps/web/src/shared/shell/shell-messages.ts` — FR-026, FR-039, FR-040, FR-041, FR-042, FR-055; SC-014, SC-018, SC-019 — test: TS-08, TS-09

### The screen list (US0, before the stop, so it exists for every later check)

- [X] T016 [US0] Write the completeness test first, see it fail on today's 12 entries, then fill the list. **Test**: every entry of `tests/e2e/design-screens.ts` names its row of the `plan.md` "Screens" table and its state; the test reads the row numbers from the table and fails when any row, or any named state of a row, has no entry. States: every sign-in message state (one per `Situation` that `SignInMessage` shows); access refused; Home; not found; refused; each of the 12 not-ready pages; hub unavailable; privacy notice; more panel (375 wide); user menu; command palette; stakeholder and organisation lists in card and table view; person and organisation record pages with each named section; both new forms; the archive, confirm, move-organisation, duplicate-warning and owner-picker dialogs; the style guide; the framework proving list, record and page. Rows 25 and 26 (Ask pane, interaction screens) need an entry when the screen is on the base and are listed "not on the base" when it is not. `scripts/list-routes.ts` reads the routing table and fails if a route has no row. Each entry opens its state in simulated mode through the app (a failing or refused reply is produced with Playwright `page.route`). Keep the 12 existing entries first and in order, because F-050 specs pick them by position. The F-050 specs that loop over the list (accessibility, brand switch, polish, motion and density, screenshots) are run; raise their timeouts where needed. A failure on a new entry is fixed in the component; if it needs that screen's restyle, note it in `implementation-notes.md`, leave that entry out of that one spec by id, and remove the exclusion in the screen's phase-2 task (none remain at T029). — `tests/e2e/design-screens.ts`, `tests/unit/design-screen-list.test.ts`, `scripts/list-routes.ts` — FR-044, FR-056; SC-007, SC-017 — test: TS-14

### Stakeholder list and person page (US0)

**Independent test**: `npm test -- apps/web/src/features/register` (F-014 suites unchanged in what they assert) and `npm run test:e2e -- design-register-theme`.

- [X] T017 [US0] Write the failing screen tests for the stakeholder list (card view and table view) and the person record page with its sections (summary, details, roles seen, linked records, owners): each is a `Page` of `Card`s with the theme (titled cards have the badge; the view toggle is the restyled `ViewToggle` of T007; status shows as a chip with a word; the trust strip stays); behaviour, data, access and DOM text equal what F-014's suites assert; a masked field still shows "Hidden" with a lock. — `apps/web/src/features/register/**/*.test.tsx`, `tests/e2e/design-register-theme.spec.ts` — FR-043, FR-056; SC-016 — test: TS-12 (part)
- [X] T018 [US0] Restyle the stakeholder list and the person page by composing `Page`, `Card`, `SectionTitle`, `StatusChip` and `TrustStrip`; no prop change to `RecordList`, `RecordHeader` or `ViewToggle`. — `apps/web/src/features/register/**` — FR-043, FR-056; SC-016 — test: TS-12 (part)
- [X] T019 [US0] Write the F-051 screenshot spec (a new file; F-050's `design-screenshots.spec.ts` is not changed in what it writes), run only when `FAMILIES_SHOTS` is set, viewport 1280 by 800. With `FAMILIES_SHOTS=phase1` it writes shell-home, sign-in, the stakeholder list (card view and table view) and the person page in light (5 images), and shell-home, sign-in, the stakeholder list (card view) and the person page in dark and contrast (8 images), 13 in all, under `specs/051-design-system-families-for/evidence/phase1/`, and fails if the count is not 13. Write `evidence/phase1/side-by-side.md` placing Home, the list and the person page beside panels 1, 2 and 3 of `design/target.html` and listing what matches (items S, H, C, B, K, T, F of `contracts/families-ui.md` §7). **Before the stop run**: `npm run build`, `npm test`, `npm run lint`, `npm run type-check`, `npm run test:e2e`, `npm run test:e2e:second-brand`, `npm run probe`, `npx vitest run tests/security/foundation-scan.test.ts`, `gitleaks detect --source . --config .gitleaks.toml --no-banner` (`not run`, with the reason, if not installed); check by diff that 0 `expect` lines about roles, allowed keys, 403 or 404 changed (TS-22). **Then STOP**: write the status block with `STATUS: partial` and `NEXT HUMAN ACTION: coordinator reviews evidence/phase1/ against design/target.html and decides whether phase 2 starts.` Do not start T020. — `tests/e2e/families-screenshots.spec.ts`, `specs/051-design-system-families-for/evidence/phase1/**` — FR-043, FR-044, FR-045; SC-015, SC-017 — test: TS-10, TS-22

**Checkpoint (STOP)**: The coordinator's screenshot review of phase 1. A phase-2 task never changes a phase-1 token without a note in `implementation-notes.md`.

---

## Build phase 2 (T020 to T038), after the coordinator's review

### Every other screen (US0)

**Goal**: Every screen in the "Screens" table of `plan.md` has the theme.

**Independent test**: `npm run test:e2e -- design-shell-theme design-register-theme design-style-guide-theme`.

- [x] T020 [US0] Write the failing tests for the shell pages: access refused, not found, refused, not ready yet (one for each menu item whose feature is not built: `capture-inbox`, `my-commitments`, `priority-map`, `interactions`, `issues`, `positions`, `risks`, `accountability`, `dashboards`, `briefings`, `data-quality`, `admin`), hub unavailable, privacy notice, the more panel (phone) and the command palette surface. Each is a `Page` of `Card`s (or a card alone where there is no shell) with the theme; the words and behaviour are unchanged; the palette's entries and keys are unchanged. — `apps/web/src/features/shell/components/pages/*.test.tsx`, `tests/e2e/design-shell-theme.spec.ts` — FR-056, FR-043; SC-016 — test: TS-11
- [x] T021 [US0] Restyle those pages and the palette surface with `Page`, `Card`, `EmptyState`, `ErrorState`, `PlaceholderLabel` and card tokens. — `apps/web/src/features/shell/components/pages/**`, `CommandPalette.tsx` (style only) — FR-056; SC-016 — test: TS-11
- [X] T022 [US0] Write the failing tests for the organisation list (card and table views), the organisation record page with its sections (people, tree, owners) and `OrganisationTree`: theme as T017; behaviour, data, access and DOM text equal F-014's suites. — `apps/web/src/features/register/**/*.test.tsx`, `tests/e2e/design-register-theme.spec.ts` — FR-056, FR-043 — test: TS-12
- [X] T023 [US0] Restyle the organisation screens. — `apps/web/src/features/register/**` — FR-056 — test: TS-12
- [X] T024 [US0] Write the failing tests for the new person form, the new organisation form and the five dialogs (archive, confirm, move organisation, duplicate warning, owner picker): each form is a `Page` with `Card`s; each dialog is a modal `Card` with the theme; focus is trapped and returns to its opener; the words, validation messages and behaviour are unchanged. — `apps/web/src/features/register/**/*.test.tsx`, `tests/e2e/design-register-theme.spec.ts` — FR-056, FR-043 — test: TS-12
- [X] T025 [US0] Restyle the forms and the dialogs (modal surfaces through `useModalDialog` and card tokens only). — `apps/web/src/features/register/**` — FR-056 — test: TS-12
- [X] T026 [US0] Write the failing tests for the style guide, the framework proving pages (list, record, page) and the "Use the theme" section: the section names `Page`, `Card` and `SectionTitle`, shows them (with each kind of `Card`) in light, dark and contrast and both densities, from the `theme` sample only (a scan compares the rendered text with the sample); the style guide keeps F-050's access rule (open by address to any signed-in user, not in the navigation, unreachable in live mode: `npm run test:e2e:mode-live`). — `tests/e2e/design-style-guide-theme.spec.ts`, `tests/unit/style-guide-sample.test.ts` — FR-056, FR-058, FR-031; SC-020 — test: TS-13
- [X] T027 [US0] Build the "Use the theme" section (`apps/web/src/features/style-guide/sections/UseTheTheme.tsx`) and restyle the style guide and the proving pages through `Page` and `Card`; the section is part of the lazy style-guide chunk. — `apps/web/src/features/style-guide/**`, `apps/web/src/features/framework-proving/**` — FR-056, FR-058, FR-031; SC-020 — test: TS-13
- [X] T028 [US0] After the rebase, run `npx tsx scripts/list-routes.ts` and the completeness test of T016. For each screen that reached the base (F-028's Ask pane, F-016's interaction screens, any other): add its entries to the list and write its failing theme test, then theme it (the Ask pane's surfaces keep F-028's behaviour; interaction screens use `Card` with `kind="interaction"`; any other screen uses `Page` and `Card`). If none reached the base, end the task with the run and a note in `implementation-notes.md` that says so, and the G5 evidence list repeats it. — `apps/web/src/**` (screens found), `tests/e2e/design-screens.ts` — FR-056; A-11 — test: TS-14

### Automated checks and sets (US0)

- [X] T029 [US0] Write the failing automated checks over every entry of the screen list: (a) the sidebar's computed background equals the brand token wherever the shell shows; (b) every screen has one page title in the brand colour and **at least one `Card`**, so a screen left unthemed fails even with no card title; (c) every card title has an icon badge; (d) no button, tab or menu item has text-transform uppercase; (e) no element has a colour, size or radius value that does not come from the tokens. **Plant one bad example for each of (a) to (e)** and show each is found. No entry is excluded from any spec that loops over the list. — `tests/e2e/design-theme-checks.spec.ts` — FR-057, FR-021; NFR-UX-07; SC-016, SC-006 — test: TS-15
- [X] T030 [US0] Fix what the checks of T029 find, in the component and never by loosening a test; run `npm run lint` and `npm run test:e2e:second-brand`. — `apps/web/src/**` — FR-057, FR-046, FR-047, FR-048, FR-049, FR-050, FR-051, FR-052; SC-016 — test: TS-15

### The proof (US1)

**Goal**: Contrast, accessibility, performance, words and the screenshots, from simulated mode on synthetic data.

- [X] T031 [US1] Write the failing final contrast check: every element of FR-046 to FR-053 has a dark and a contrast value, and every pair passes in 3 sets × 2 densities with the default and the second-brand profile (plant one missing value and show it is found). Then complete the values. A failing pair changes the base value only, in the same hue; record each change in `implementation-notes.md`. The dark and contrast pictures are taken in T035. — `packages/design-tokens/**`, `tests/e2e/design-theme.spec.ts` — FR-024, FR-054; SC-006 — test: TS-16, TS-03
- [X] T032 [US1] Extend F-050's accessibility spec and run it over every entry of the screen list (the style guide is now an entry, so its separate copy is removed): axe with 0 violations, keyboard walk-through, screen-reader names and announcements, visible focus, reduced motion, 200% zoom, 320 px with no loss, forced colours (current item, chips and strips stay readable). Plant a button with no name and show the run fails. Raise the timeout if needed. Fix every finding in the component. — `tests/e2e/design-accessibility.spec.ts` — FR-025, NFR-001; NFR-UX-01; NFR-UX-04; NFR-UX-05; NFR-UX-06; SC-007 — test: TS-17
- [X] T033 **DEFERRED by the product owner, 7 Dec 2026 17:55 (waiver WVR-F051-01 drafted, expires at F-036 pilot readiness):** do NOT run the every-screen speed run now. In `tests/performance/themed-pages.perf.ts` mark the per-user page-load tests `test.skip` with the reason "Deferred to the end-to-end performance pass after all features (product owner, 7 Dec 2026)"; keep running the pre-sign-in test, the font-request check and the planted-delay test; record the deferral and the reason (a one-hour single sign-in outlived the login) in `implementation-notes.md`; then tick this task. Original text: [US1] Measure **every screen of the screen list that can be loaded**: `themed-pages.perf.ts` already loops over `DESIGN_SCREENS`; make it measure every entry with no signed-in user (today it takes only the first) and drop its separate style-guide entry. Any state it cannot load 20 times is named in the results file and in `implementation-notes.md` with the reason; a state is never left out silently (a test fails if measured plus named does not equal the list). Raise the 30-minute timeout in `playwright.themed.config.ts` as needed. Fail if the 95th percentile of any screen exceeds 3 s or the first load exceeds 173,532 bytes gzip (FE-33); report LCP, INP and CLS against 2.5 s, 200 ms and 0.1; 0 font requests. Plant a reply delayed past 3 s and show the run fails. Run `npm run test:perf:themed` and `npm test -- tests/performance/bundle-size.test.ts`. — `tests/performance/themed-pages.perf.ts`, `tests/performance/playwright.themed.config.ts`, `tests/performance/bundle-size.test.ts` — FR-025; NFR-002; NFR-PERF-02; NFR-PERF-11; SC-008 — test: TS-18
- [X] T034 [US1] Write and run the words scan and the banned-pattern scan, and record the design review. Words: second person, no "scope" or "persona", dates as "27 Nov 2026", every quoted F-051 string present. Banned: 0 stage bars, probabilities, campaign metrics, photos of a person, decorative multi-colour tiles, scores or ratings of a person, and no other product's name or logo. Plant one banned word and one banned pattern and show each scan finds it. Write the design review against design reference §2 in `implementation-notes.md` with 0 findings open (a finding is fixed in the component). — `tests/unit/design-words.test.ts` (extended), `tests/unit/design-banned-patterns.test.ts` — FR-026, FR-027; NFR-UX-09; NFR-UX-10; BI-02; SC-011 — test: TS-19
- [X] T035 [US0] Take the after-screenshots with `FAMILIES_SHOTS=after`: every entry of the screen list at 1280 by 800 in light, and shell-home, sign-in, the stakeholder list and the person page in dark and contrast, under `evidence/after/`; the spec fails if a file is missing for any entry. Write `evidence/after/side-by-side.md` placing each beside the target and listing what matches (items S, H, C, B, K, T, F); note any screen "not on the base". — `tests/e2e/families-screenshots.spec.ts` (extended), `specs/051-design-system-families-for/evidence/after/**` — FR-044; SC-011, SC-017 — test: TS-19

### Polish and closing tasks

- [X] T036 Security, residency and regression. **Security:** add `tests/security/theme-threats.test.ts` covering T-51-01 (the count reply matches the list's visible records), T-51-02 (a refused Home card shows no text), T-51-04 (a registering feature's own trust values are ignored), **T-51-07** (the count read writes the list door's access-log entry, and answers `log_unavailable` with no count when it cannot), T-51-10 (the SIMULATED DATA tag is present on every entry of the screen list) and T-51-14 (`package.json` gains no dependency); 0 `dangerouslySetInnerHTML` in `apps/web/src`; the answer key appears 0 times in `dist` or a mock seed; each scan is shown to find a planted example. Run `npm run probe`, `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (`not run`, with the reason, if gitleaks is not installed). **Residency:** run `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py`; no new region, service, font or package. **Regression:** run `npm test` and `npm run test:e2e`; list every changed line under `tests/` and in the F-010, F-013, F-014 and F-050 test files since T001 (`git diff <T001 commit> -- '*.test.ts' '*.test.tsx' 'tests/e2e'`), classify each as mechanical, and check by diff that 0 `expect` lines about roles, allowed keys, 403 or 404 changed; write the list for the code owners in `implementation-notes.md`. — `tests/security/**`, `implementation-notes.md` — FR-025, FR-041, FR-042, FR-043; NFR-003; SC-007, SC-018, SC-019 — test: TS-20, TS-22
- [X] T037 Documents, run book and hand-offs. Update `docs/architecture/architecture.md` §14 to the as-built state (four text sequences with failure paths, the count door with its cap, the registries); write `docs/runbook-f051.md` (what the theme does, how to change a brand with a profile, how to read the contrast report, what to check if the sidebar colour or the tag is missing, what the cap message means and how the setting `register.countRecordCap` is read, monitoring: no new metric or alert because no new service, rollback as `plan.md` says: revert the merge, which restores token contract 2.0.0 and the F-010, F-013 and F-014 contract text, removes the count door, and needs no data migration); write a release-notes draft in `docs/release-notes/f051.md`; write the sandbox hand-off `specs/051-design-system-families-for/sandbox-handoff.md` (what a person runs in sandbox mode: the access probe and the access-log entry of the count door against the UST test store, and the second-brand check; evidence for access rules is from real services, never from the mock); write the CI hand-off `pipeline/proposed/f051-theme-checks.yml` and `pipeline/proposed/f051-theme-checks.md` (runs `npm test`, `npm run lint`, `npm run tokens:contrast`, `npm run test:e2e` (which holds the FR-057 checks), `npm run test:e2e:second-brand`, `npm run test:e2e:mode-live`, `npm run test:perf:themed`; says a code owner must install it). Infrastructure code: not applicable (no hosting change; cost is zero). — `docs/architecture/architecture.md`, `docs/runbook-f051.md`, `docs/release-notes/f051.md`, `specs/051-design-system-families-for/sandbox-handoff.md`, `pipeline/proposed/f051-theme-checks.*` — P17; FR-044, FR-057 — test: TS-22 (every command named in the run book and the CI file is run in T038)
- [X] T038 NFR verification (D05), then run every check and write the result. Fill the "Evidence" column of `nfr-verification-plan.md` as rows in `implementation-notes.md` (not by editing the plan): the command run, the result and the file that holds it. Write `implementation-notes.md` with a "How to read this change" section for each pull request (code readability standard RD-29; each PR description copies it), the plan documents updated, the phase-1 review outcome, the mechanical test list of T036, the open items for G5 (D14 OI-F051-04, REG-004 OI-F051-05, glossary OI-F051-07) and the G5 evidence list. Run in this session and report each as ✔, ✘ or `not run`: `npm run build`, `npm test`, `npm run lint`, `npm run type-check`, `npm run test:e2e`, `npm run test:e2e:second-brand`, `npm run test:e2e:mode-live`, the security scan, `python3 governance/scripts/check_residency.py`, `python3 governance/scripts/check_graph_scopes.py`. **Moved-out check (verification only, not coverage):** confirm that every id the earlier spec claimed and that moved out is still listed in `review/moved-out.md` with its carrying feature, and that no task here builds it: FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, FR-007, FR-008, FR-009, FR-012, FR-013, FR-014, FR-015, FR-017, FR-019, FR-020, FR-022, FR-023, FR-028, FR-063, BRU-02, BRU-12, BRU-14, FS-COM-03, FS-COM-05, FS-NOT-01, FS-POS-07, FS-RPT-06, FS-RSK-01, FS-SOC-01, NFR-AI-06, NFR-DAT-10, NFR-PRV-04, NFR-SEC-D08. Check also the three ids that sit inside the ranges of `review/moved-out.md` and are not spelled out above: numbers 010, 011 and 018 of the FR series (written this way because the traceability script reads a literal id as a claim). Do not write the G5 pack. — `specs/051-design-system-families-for/implementation-notes.md` — NFR-001, NFR-002, NFR-003; SC-006 to SC-008, SC-010, SC-011, SC-013 to SC-020 — test: TS-01 to TS-22 (final run)

**Mandatory closing tasks**: NFR verification (D05) is T038. Security scan and threat-model checks (D04) are T036. Run book, monitoring and rollback, docs and release notes are T037. The "How to read this change" note for each pull request is T038.

---

## Dependencies

- **T001** first (no dependency). T002 after T001. T003 after T002; **T003 blocks every test that reads the answer key** (T008 to T019, T022 to T035). T001's token block turns green at T005 and its count-door block at T013.
- **T004** [P] with T002 (different files). T005 after T004. T006 after T004 (tests may be written while T005 runs; they run after it). T007 after T005 and T006. T008 after T006. T009 after T007 and T008.
- **T010** after T006; T011 after T007, T009 and T010.
- **T012** after T003. T013 after T012. (T012 [P] with T008, T010.)
- **T014** after T003 and T012; T015 after T007, T009, T013 and T014.
- **T016** after T003, T011 and T015 (its entries open the themed sign-in, shell and Home).
- **T017** after T006 and T016; T018 after T007, T009 and T017.
- **T019** after T011, T015, T016 and T018: **STOP**.
- **Build phase 2 starts only after the coordinator's review.** T020 after T019; T021 after T020. T022 after T019; T023 after T022. T024 after T019; T025 after T024. T026 after T019; T027 after T026. T028 after T019.
- T029 after T021, T023, T025, T027 and T028 (every screen is restyled); T030 after T029.
- T031 after T030. T032 after T030. T033 after T030. T034 after T030.
- T035 after T031, T032 and T034 (screenshots are taken when the screens are final). T036 after T030. T037 after T036. T038 last, after T033, T035, T036 and T037.

### User story dependencies

- **US2 (pack and contracts)** blocks every test that reads records or the answer key.
- **US0 (theme)**: tokens (T004, T005) block components (T007), which block the shell, sign-in, Home and every screen. The count read (T013) blocks Home (T015). The screen list (T016) blocks the checks that run over it (T029, T032, T033, T035).
- **US1 (proof)** needs every screen of US0.

## Parallel examples

- T002 and T004 together (pack tests and token tests: different files, no overlap).
- T008, T010 and T012 together once T006 and T003 are done (shell tests, sign-in tests, door tests: different files).
- T020, T022, T024 and T026 together after T019 (tests for different screens; each build follows its own test).
- T031, T032, T033 and T034 together after T030 (different spec files).

## Implementation strategy

**MVP**: Build phase 1 (T001 to T019): the pack, the tokens that pass contrast, the three components, the shell, sign-in, Home with the count read, the full screen list, and the stakeholder list and the person page. That is a complete, testable increment, and the screenshot review comes at its end (FR-045). Then phase 2 themes every other screen, adds the automated checks of FR-057, and produces the proof.

**Order of risk**: the contrast report (T004, T005) and the contract compile (T001) come first, because a failing colour or a schema that does not compile changes everything built on them. The token-use fail mode (T005) lands early so that each later task shows 0 literals in its own files.

## Required task types (governed-sdd)

| Task type | Where |
|---|---|
| Contract files and contract tests before any code | T001 (schemas, count door, token contract); the CR patches to F-010, F-013, F-014 and F-050 contract text are in T005, T007, T009 and T013, each after its test |
| Unit tests, then the code | each test task precedes its build task (see "Coverage") |
| Access tests: the grant and the refusal; new surfaces in the ring-fencing test pack | T012 (door grant and refusal; `ring-fencing-surfaces.ts` in the same phase as the door), T014 (Home card refusal), T013, T019 and T036 (`npm run probe`) |
| Mock service and its seed data | **No mock change** (DEC-F051-14: the walk uses reads the records mock already answers); new seed rows come from the generator in T003 |
| Connector work in simulated mode (D11), five fault-mode tests, data class filter test | **No new connector or operation** (`connector-impact.md`). The count read uses CON-08's existing reads as the user; the five fault modes (`down`, `throttled`, `slow`, `bad_data`, `duplicate`), the refusals and the "no record name or id in the reply" check are in T012 |
| Note of what a person runs in sandbox | T037 (`sandbox-handoff.md`) |
| Accessibility checks for each new screen | T008, T017, T020, T022, T024, T026 (assertions per screen) and T032 (every entry of the screen list) |
| Observability: correlation ID, logs, metrics, alerts | Request id, log content and access log of the count read: T012. No new metric or alert, because no new service (stated in T037) |
| Security: threat-model controls and tests; scans | T012, T036; scans also at T019 |
| Residency check for any new component or region | T036 (`check_residency.py`; none new) |
| Performance test for each budget the plan names | T033 |
| Infrastructure code | **Not applicable**: no hosting change, zero new spend (`cost-model.md`). The CI hand-off is in T037 |
| Documents and diagrams: architecture document, sequence diagrams, ADRs, connector specification | T037 (architecture §14 as built). ADR-F051-03 records the decided counting method; no connector specification changes |

## Coverage

Each FR, NFR and SC id with its test task(s) first, then its build task(s).

| FR / NFR / SC | Test tasks | Build tasks |
|---|---|---|
| FR-016, FR-038 | T008 | T009 |
| FR-021 | T004, T006, T029 | T005, T007, T030 |
| FR-024 | T004, T031 | T005, T031 |
| FR-025 | T032, T033, T036 | T032, T033, T035 |
| FR-026 | T010, T014, T034 | T011, T015 |
| FR-027 | T034 | T034 (findings fixed in the component) |
| FR-029 | T002 | T003 |
| FR-030 | T001, T002 | T003 |
| FR-031 | T001, T002, T026 | T003, T027 |
| FR-032, FR-033 | T004 | T005 |
| FR-034 | T006, T008 | T007, T009 |
| FR-035, FR-036 | T008 | T009 |
| FR-037 | T010 | T011 |
| FR-039, FR-040 | T014 | T015 |
| FR-041 | T012, T014, T036 | T013, T015 |
| FR-042 | T014, T036 | T015 |
| FR-043 | T017, T020, T022, T024, T036 | T018, T021, T023, T025 |
| FR-044 | T016, T019, T035 | T016, T019, T035 |
| FR-045 | T019 (stop) | this task order; SC-015 |
| FR-046, FR-047, FR-048 | T004, T006, T008 | T005, T007, T009 |
| FR-049, FR-050, FR-051, FR-052 | T006 | T007 |
| FR-053 | T004 | T005 |
| FR-054 | T004, T031 | T005, T031 |
| FR-055 | T014 | T015 |
| FR-056 | T016, T017, T020, T022, T024, T026, T028 | T018, T021, T023, T025, T027, T028 |
| FR-057 | T029 | T030 |
| FR-058 | T026 | T027 |
| NFR-001 | T032 | T032 |
| NFR-002 | T033 | T033 |
| NFR-003 | T002, T036 | T003 |
| SC-006 | T004, T029, T031 | T005, T030 |
| SC-007 | T016, T032, T036 | T032 |
| SC-008 | T033 | T033 |
| SC-010 | T001, T002 | T003 |
| SC-011 | T034, T035 | T035 |
| SC-013 | T004 | T005 |
| SC-014 | T014 | T015 |
| SC-015 | T019 | this file (38 tasks, phase 1 ends with a stop) |
| SC-016 | T006, T008, T029 | T007, T009, T030 |
| SC-017 | T016, T019, T035 | T019, T035 |
| SC-018 | T012, T014, T036 | T013, T015 |
| SC-019 | T014, T036 | T015 |
| SC-020 | T026 | T027 |
| FR-059 | T039 | T040 |
| FR-060 | T039 | T040 |
| FR-061 | T039 | T040 |
| FR-062 | T039 | T040 |
| FR-063, SC-021 | T019 | T019 |
| FR-064 | T014, T041, T042, T043 | T015, T041, T042, T043 |
| FR-065, SC-022 | T017, T045 | T018, T045 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | revised after plan feedback 1 | `4c5c8f30f3dc` |
| `specs/051-design-system-families-for/plan.md` | revised after tasks feedback 1 | recorded in the G4 pack |
| `specs/051-design-system-families-for/test-strategy.md` | revised after tasks feedback 1 | recorded in the G4 pack |
| `specs/051-design-system-families-for/checklists/open-items.md` | revised after tasks feedback 1 | recorded in the G4 pack |
| `specs/051-design-system-families-for/review/tasks-feedback-1.md` | Tasks feedback 1, 7 Dec 2026 | recorded in the G4 pack |
| `governance/approvals/051-design-system-families-for/G3.yaml` | 7 Dec 2026 | recorded in the G4 pack |
| `specs/050-design-system-and-modern/tasks.md` | F-050 format | not hashed |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | as in repo | not hashed |
| `prompts/author-self-check.md` | unversioned | `1bc0523273b1` |

## Phase 3: Convergence

- [x] T041 Show the kind's word in a chip beside the icon tile on every Home row item that has a `kind`, test first, in `apps/web/src/features/shell/components/pages/HomeRowCards.tsx`, so the icon is never the only signal per FR-064, FR-051 and US0/AC6 (partial)
- [x] T042 Draw Home's KPI strip as one white bordered card with hairline dividers, test first, without nesting a card inside the stakeholder detail panel, and retake the Home pictures in light, dark and contrast per FR-064 and `design/design-system.md` §8 and §10 (partial)
- [x] T043 Add the "Recent interactions" card to Home's left column with a designed empty state (no number, record or link) until F-016 supplies the table, test first, and retake the Home pictures per FR-064 and `design/design-system.md` §10 (missing)
- [x] T044 Make the Home and header behaviour tests read their expected results from the answer key (greeting clocks, tiles for every seeded profile including the all-pages case, rows with and without a test card, header controls) in place of typed-in values per FR-030, FR-029 and SC-014 (partial)
- [x] T045 (FR-065, SC-022) Add the information control that explains "Roles across linked records" (roles come from linked records the user may open) to the person page, test first, per `design/design-system.md` §12.1 and Amendment B for T018 (partial)
