# F-051 implementation notes

Branch `sdd/F-051`. Nothing is committed or pushed by the builder (implement guardrails). Evidence is **Observed** (run in this
session) unless marked **Inferred** or **not run**.

## Progress

| Task | Time (7 Dec 2026) | Command and result |
|---|---|---|
| T001 | 08:20 | `npm test -- tests/contract/families-contracts.test.ts`: schema block passes; token block red until T005; count-door block red until T013 (phase 1b), as the task says |
| T002 | 08:20 | `npm test -- tests/unit/families-pack.test.ts`: first run 7 failed, 6 passed (no generator wiring) |
| T003 | 08:20 | `npm run generate`, `validate`, `reconcile` pass; pack test 13 passed |
| T004 | 08:24 | `npm test -- packages/design-tokens`: first run 33 failed. Browser part (`tests/e2e/design-theme.spec.ts`) runs with the end-to-end suite at T019 |
| T005 | 08:24 | `npm test -- apps/web/src/shared packages/design-tokens tests/unit/records tests/unit/shell`: 791 passed. Both contrast reports, `npm run lint` and `npm run type-check` pass |
| T006 | 08:26 | `npm test -- apps/web/src/shared/theme-components ViewToggle Icon.test ProductMark`: first run 5 files failed |
| T007 | 08:29 | `npm test -- apps/web/src tests/unit scripts packages`: 3,639 passed; lint and type check pass |
| T008, T009 | end of run | `npm run test:e2e` (`design-shell-theme.spec.ts` included) and the component tests pass; see "Checks at the stop" |
| T017, T018 | end of run | `design-register-theme.spec.ts` and the register component tests pass |
| T039, T040 | end of run | `StakeholderListPage.test.tsx` 16 passed (written first); `design-register-list.spec.ts` passes |
| T019 | end of run | `npm run test:e2e:shots-families`: 10 passed, 30 images; defects and side-by-side written |
| T016 | 12:00 | `npm test -- tests/unit/design-screen-list.test.ts`: first run 4 failed, 2 passed; now 6 passed. `npm run test:e2e`: 961 passed, 224 skipped, 0 failed. `npm run test:e2e:second-brand`: 62 passed |
| T010, T011 | 13:00 | `npm test -- SignInPage`: first run 13 failed; now 14 passed. `npm run test:e2e -- design-shell-theme sign-in.spec`: 10 passed |
| T012, T013 | 13:15 | `npm test -- tests/unit/register/count-by-organisation-type`: first run 18 failed, 1 passed (no door); now 19 passed. Contract, probe and ring-fence suites pass |
| T014, T015 | 13:55 | Home tests first run: 3 files failed (no modules). `npm test -- apps/web/src tests/unit tests/contract tests/performance/bundle-size.test.ts`: pass after two count updates and the bundle fix. `npm run test:e2e -- design-home shell-*`: pass. Lint and type check pass |
| T020, T021 | 14:10 | `npm test -- shell-pages`: first run 6 failed; then `npm test -- apps/web/src tests/unit/shell tests/unit/records`: 859 passed. `npm run test:e2e -- design-shell-theme shell-`: pass after 3 old title and timing expectations were updated |
| T022, T023 | 14:50 | The organisation screens were themed in T018, so most checks in `design-register-theme.spec.ts` were written after the code and passed at once. The new "every column fits at 1280" checks failed first (122 and 114 px of sideways scroll) and pass after the table wraps below 1440 px |
| T024, T025 | 14:50 | `register-dialogs.test`, `register-forms.test`, `form-parts.test` failed first; now pass. `npm run test:e2e -- design-register register-journeys register-accessibility design-people`: 64 passed |
| T028 | 14:55 | `npm test -- tests/unit/design-screen-list`: passes (it runs `routesWithoutRow` of `scripts/list-routes.ts`). `main` has no commit this branch lacks. **No further screen reached the base**: F-016's interaction screens and F-028's Ask pane are not on it (rows 25 and 26 stay "not on the base") |

## T016 and the second run (7 Dec 2026)

**What it built.** `tests/e2e/design-screens.ts` now has 51 entries (was 12): every row and named state of the plan's
"Screens" table. Rows 25 (Ask pane), 26 (interaction screens) and 27 (other screens) are "not on the base".
`tests/e2e/design-screen-states.ts` says how the harder states are reached. `scripts/list-routes.ts` is the route check.
No entry is left out of any spec by id.

**Found and fixed.** A stored "Compact" choice was not applied while the privacy notice was up, because only the user
menu applied it. `apps/web/src/main.tsx` now applies it at start.

**Changes to how F-050's specs check (for the code owners):**

- `design-accessibility.spec.ts`: the style guide's separate copy is gone (it is an entry now). On the slow sign-in
  screen the one button is switched off, so the spec checks that no enabled control exists instead of walking them.
- `design-motion-density.spec.ts`: where a dialog or panel covers the user menu, the choice is stored before the screen
  opens. When one Tab leaves a one-control dialog for the browser's own bar, a second Tab is pressed.
- `themed-pages.perf.ts`: still measures F-050's 12 screens and the style guide. **T033 must widen it to every entry.**
- Entries for the person page's tabs, the duplicate warning and the dialogs scroll back to the top, where the SIMULATED
  DATA tag is. The tag scrolls away with the page; it is not fixed in place.

**Limits.**

- `duplicate` and `guest_account` look the same as `bad_data` and `not_allowed`, so each pair shares one entry.
- The slow and time-limit screens are reached from the button press. In the development server, React's strict mode
  clears the sign-in timers on the way back from the identity service (F-004's `useSignIn`). Inferred: a built app does
  not do this. Not changed here; worth a look by F-004's owner.
- `design-screenshots.spec.ts` was not run with `DESIGN_SHOTS`: it would overwrite F-050's evidence. F-051's own
  pictures of every entry are T035.
- `test-results/contrast-report-e2e-profile.json` was rewritten by the browser run; putting it back needs an approval
  this session cannot give.

**Checks in this run (Observed, simulated mode).**

- `npm run build`, residency and Graph-scope checks, bundle budget, G4 check: pass.
- `npm test`: 12 files failed, 768 passed, the same failures the first run recorded apart from the bundle budget, now
  fixed: 2 count-door tests (wait for T013), the offline and `root-quality-commands` suites (no local `node_modules`),
  `mock-boundary`, `web-direct-call-boundary` and `f009-on-demand`.
- **`npm run lint` and `npm run type-check`: not run.** Their scripts call `./node_modules/.bin/…`, which this worktree
  does not have, and running the tools directly needs an approval. The code of T016 has not been linted or type-checked.
- gitleaks: **not run** (needs an approval).

## Phase-1 review outcome

The build stopped after phase 1a, as Amendment A says
(`governance/stops/2026-12-07-051-owner-acceptance-of-first-screen.md`). The product owner then accepted the first
screen (`review/owner-acceptance.md`), and phases 1b and 2 were built.

## Checks at the phase-1 stop (history; the final checks are at the end)

- `npm run build`, `npm run lint`, `npm run type-check`: pass.
- `npm test -- apps/web/src tests/unit scripts packages`: 3,680 passed. Bundle budget: 2 passed (see below).
- `npm run test:e2e`: 551 passed, 68 skipped, 1 failed (`shell-requests`); that spec was then fixed and passed on its
  own. The whole suite was not run again after that one test edit. `shell-responsive` "collapsing is kept" timed out
  waiting for the sign-in box in one earlier full run, then passed 3 times out of 3 and in the next full run.
- `npm run test:e2e:second-brand`: 23 passed. Contrast reports: pass.
- `npm test` (everything), run before the bundle fix: 6,712 passed, 19 failed in 13 files:
  - 1 bundle budget: **was ours**, fixed since (first load was 175,403 bytes against 173,532).
  - 2 count-door contract tests: expected until T013 (phase 1b).
  - 13 in the `*-offline` suites and `root-quality-commands`: they start tools from a `node_modules` folder that this
    worktree does not have, so **the offline-network proof was not run here**.
  - 2 `mock-boundary` tests, plus `web-direct-call-boundary` failing to load: failing at the start of this run too.
  - 1 `f009-on-demand`: compares two equal millisecond times; this feature does not touch it.
- `npm run probe`: `result=incomplete` (document and Outlook doors pass; record and assistant doors `not-tested`).
- `tests/security/foundation-scan.test.ts`: pass. Residency and Graph-scope checks: pass. G4 check: pass.
- gitleaks: **not run** (the command needs an approval this session cannot give).
- Playwright empties `test-results/`; the tracked files there were put back from `main`, and `contrast-report.json` was
  regenerated.

## Decisions taken by default

- ASSUMPTION: **`Page` has no title prop.** The shell's one `h1` is the page title (F-010 FR-003), so `Page` holds the
  description, the actions and the content.
- ASSUMPTION: **The existing list search and filter bar are built from the new `SearchField`, `FilterSelect` and
  `FilterChips`**, so there is one set of controls and every list gets removable chips. The "Showing: …" sentence stays
  for screen readers.

- ASSUMPTION: **The pack version stays 2.9.0** (T003 says to raise it). F-051 adds no item and no seed row, so the pack's
  records are byte for byte the same. A raised version would need a person's identity-generation review before the suites
  pass, and F-050's sample schema only accepts 2.7 to 2.9. OI-F051-06 stays open for a person.
- ASSUMPTION: **The theme sample is its own file**, `data/synthetic/generated/theme-sample.json`, not a `theme` block inside
  `style-guide-sample.json` (`families-sample.schema.json` describes the latter). F-050's sample schema refuses undeclared
  properties. The new file matches `families-sample.schema.json` exactly. The contract test reads this path.
- ASSUMPTION: **Theme version 2 colours** (Amendment B). Input borders are darker (`#8A877B`) than the design's hairline,
  which is below 3:1. The warning status colour stays `#A96A12` for the same reason. A card's thin border is the elevation
  token drawn as a 1px ring (none in the contrast set).
- ASSUMPTION: **Extra tokens** beyond `data-model.md` §1: sidebar, table header and tile colours, the amber hover and its
  text, the display font, chip size, tile radius and list row heights. The two token schemas and the environment-profile
  schema name them (top-level limit 200 raised to 260). The second brand overrides them too. The four "kind" colours are
  no longer drawn.
- ASSUMPTION: **The dark set keeps a deep green sidebar.**
- ASSUMPTION: **F-010's frame rules win where the design differs**: under 768px the bottom bar and "More" stay (the design
  shows a drawer); the sidebar becomes a rail below 1200px (design: 1280); Reports and Settings stay in the catalogue's
  groups; "Mode: simulated" is kept for screen readers and not drawn.
- ASSUMPTION: **The search box says "Search people, records and topics"** as the design does. It opens F-010's palette,
  which today finds pages and records on screen only. **Point for the owner.**
- ASSUMPTION: **No column sorting** on the stakeholder list: the list door takes no sort, and no new door is allowed.
  Sorting only the page shown would mislead. **Point for the owner.**
- ASSUMPTION: **The count line says "More than 25 stakeholders"** while there are further pages: the list door gives no
  total, and no extra requests are made to count.
- ASSUMPTION: **Beside the open panel the table shows name, organisation and status**; position, last contact and owner
  are in the panel. On a phone the table still scrolls sideways inside its card, as before; the card view does not.
- ASSUMPTION: **Cards keep the person's initials circle** (not the design's person icon tile), and the owner is a name
  without a second circle, so a card has one avatar as F-050's tests expect.
- ASSUMPTION: **Person and organisation pages**: the right column holds the linked counts, a "Key facts" card with the
  trust strip, and the owners. Owners are now visible on every tab.
- ASSUMPTION: **The checkbox stays 32px**: `density.css` sets that minimum target size.
- The token-use check was already in fail mode; `scripts/check-token-use.test.ts` already proves a planted literal is found,
  so no second `tests/unit/token-use.test.ts` was written.
- ASSUMPTION: **The avatar and loading-bar fill is `#E3EDE6`**, one step off the "good" status tint `#E4EEE7`. A brand
  replaces the first and not the second, so the second-brand check could not tell them apart when they were equal.
- ASSUMPTION: **T019 follows Amendment A**: 30 images at 1440 × 900, 390 × 844 and 1024 × 768 replace the 13 images and
  the Home and sign-in shots of the older task text (those screens are phase 1b). Run with
  `npm run test:e2e:shots-families`.

- ASSUMPTION: **Home follows design-system §10 and FR-064** where the older task text differs: bar rows instead of
  donuts (with no hidden table), icon tiles instead of round badges, the card "Needs your attention", fixed empty cards
  for "Upcoming engagement" and "Weekly digest", no period control, and the figures labelled "Stakeholders" and
  "Organisations". The breadcrumb and browser tab still say "Home". A Home card that gives no `sensitivity` is shown as
  the most restrictive level.
- ASSUMPTION: **The count door answers `count_limit_reached`** above 50 organisation types, and shows no partial count.
- ASSUMPTION: **The Home board is loaded on demand**, to keep the first load inside F-010's budget.
- ASSUMPTION: **The five register steps are native modal dialogs now**: Escape cancels, focus stays inside, and the
  button that opened one stays on the page and takes the focus back. `useModalDialog` moved to `shared/components`.
- ASSUMPTION: **Forms put Cancel before Save** (design-system §12.4), and have the new section titles "About the
  person", "About the organisation" and "Who can see it and who looks after it".
- ASSUMPTION: **List tables wrap their values below 1440px** (was 1280px): at 1280 the last column was cut off.
- ASSUMPTION: **A long page name is cut with an ellipsis in the breadcrumb**, so the top bar stays one line; the page
  title under it says the name in full.
- ASSUMPTION: **"Hub unavailable" has no page title.** It is one message and one button; adding a heading would add words
  to a screen whose words FR-043 keeps. T029's title check says so for that one entry, and still asks for its card.
- ASSUMPTION: **T029 (c) reads as version 2 does**: a card title is plain bold text with no badge (`tasks.md`
  Amendment B), where the task's older words ask for an icon badge.
- ASSUMPTION: **The after pictures have their own spec** (`families-after-screenshots.spec.ts`) rather than extending
  `families-screenshots.spec.ts`, so the phase-1 pictures cannot be overwritten by it.
- ASSUMPTION: **The style-guide sample test is `.test.tsx`**, not `.ts` as T026 names it: it draws a component, and the
  type check reads JSX only from `.tsx`.
- ASSUMPTION: **Speed is not measured on the 11 sign-in message states or "hub unavailable"**: each load would need a new
  sign-in (the identity mock limits them) or a second takeover of the page clock. The results file names them.

- ASSUMPTION: **The second-brand check leaves out the style guide's preview**, which F-050 draws in the package's own
  placeholder values whatever the profile says. The check passed before only because the screen entry did not wait for
  the lazy page to load. The page around the preview is still checked. **Code owners to confirm**, or ask for the preview
  to take the brand (the token table would then need a decision too).

## Design review against design reference §2 (T034)

Reviewed on the pictures in `evidence/after/` and by `tests/unit/design-banned-patterns.test.ts`: no stage bar,
probability or campaign metric, photo of a person, decorative many-coloured tile, score or rating of a person, or other
product's name or logo. Second person, no "scope" or "persona" in the words F-051 adds. **0 findings open.**

## Seen and not changed (for the coordinator)

- Dates use the browser's Australian short month, which gives "Sept", "June" and "July" where FS §9.6's example form is
  "27 Nov 2026". The formatter is F-013's and was not changed.
- The proving record page of an organisation shows type and status as internal identifiers. It did so before F-051; the
  page exists in simulated mode only.
- `spec.md` uses the numbers SC-019 and SC-020 twice.
- `tasks.md` T038 lists FR-063 as moved out. `review/moved-out.md` does not list it, and `spec.md` (Amendment A) has an
  FR-063 of its own, "the browser review comes before propagation", which this build followed. The list in T038 needs
  correcting.
- T038's moved-out check: every other id it names is in `review/moved-out.md`, except FS-NOT-01, NFR-AI-06 and
  NFR-DAT-10. `spec.md`'s trace table records all three as out of scope. No task here builds any of the ids.
- `tests/unit/zz-debug-t016.test.ts` is a leftover debug probe that is already on `main`. It asserts nothing and writes
  `test-results/debug-t016.txt`. This run did not delete it; a code owner can.
- `test-results/` holds tracked files that every browser run empties. Consider taking the folder out of git.

## Tests written after the code

The rule is test first. These three browser specs were written after the code they check, so they were never seen to
fail: `tests/e2e/design-shell-theme.spec.ts` (T008), `tests/e2e/design-register-list.spec.ts` (T039, browser part) and
`tests/e2e/design-register-theme.spec.ts` (T017, person page). The component tests of T039
(`StakeholderListPage.test.tsx`) were written first.

In phase 2 these also passed the first time they ran, because the look they check was already built: the organisation
page and form checks in `design-register-theme.spec.ts` (T022, T024), the contrast and dark-set checks (T031), the
banned-pattern and word scans (T034, each proved with a planted example), and the forced-colours check (T032).

## Existing tests changed (for the code owners)

No `expect` line about roles, allowed keys, 403 or 404 changed (TS-22, checked by diff against `main`).

- `tests/e2e/design-accessibility.spec.ts`: focus ring 2px (was 3px, design-system §9); the ring on sidebar controls is
  the sidebar text colour.
- `tests/e2e/register-accessibility.spec.ts`: the one tab stop on a list row counts as an action; the view toggle is
  pressed with Enter.
- `tests/e2e/shell-colour-signals.spec.ts`: page padding is four space units.
- `tests/e2e/design-people-directory.spec.ts`: the two preview-card tests move the pointer away before hovering. Signing
  in left it exactly where the first name now loads, so no "pointer arrived" event happened. Assertions unchanged.
- `tests/e2e/shell-requests.spec.ts`: waits for the stakeholder list before leaving it. The list page is now loaded on
  demand (`register-registrations.tsx`) to keep the first load inside F-010's budget. The allowed calls are unchanged.
- `tests/e2e/shell-frame.spec.ts`, `shell-responsive.spec.ts`, `design-theme.spec.ts`: the version 2 frame and values.
- `Header.test.tsx`, `shell-theme.test.tsx`, `Card.test.tsx`, `theme-tokens.test.ts`: the version 2 frame, account
  button name and token values. `UserMenu.test.tsx`: the focused item's ARIA role may be any `menuitem…`.
- Phases 1b and 2: `shell-messages.test.ts` (the old Home sentences are gone); `shell-frame`, `shell-refused`,
  `shell-accessibility`, `shell-teams` (Home's title is the greeting); `shell-requests`, `shell-faults` (Home makes the
  count call and draws its charts late); `outcome-unknown-problem` (the new problem kind); `record-door-conventions`,
  `register-bff-contract`, `register-door-inventory` (19 doors become 20); `owner-picker.test.tsx` and
  `register-accessibility.spec.ts` (the picker is a modal dialog); `themed-pages.perf.ts` and
  `design-accessibility.spec.ts` (every screen of the list).

## Plan documents updated

- `specs/010-web-app-shell/contracts/shell-ui.md` (CR-F051-02), including the Home and sign-in parts.
- The F-014 register contract and the F-006 contract (the count door and its problem kind).
- `specs/013-*/contracts/building-blocks-ui.md` (the Home card registry).
- The two design-token schemas (010 and 050) and the environment-profile schema (010): names of the new tokens.
- `docs/architecture/architecture.md` §14, as built.

## How to read this change

1. `packages/design-tokens/base.ts` and `component-tokens.ts`: every colour, size and shape of theme version 2.
2. `apps/web/src/shared/theme-components/`: the shared building blocks the screens are made of.
3. The shell: `apps/web/src/features/shell/components/` and `shared/shell/shell.css`.
4. The stakeholder list: start at `features/register/StakeholderListPage.tsx`, then `useRowSelection.ts` (mouse and
   keyboard on a row) and `StakeholderPanel.tsx` (the detail panel). `edit-request.ts` carries "Edit" from the panel to
   the person page.
5. The record pages: `PersonRecordPage.tsx`, `OrganisationRecordPage.tsx` and `register.css`.
6. What it looks like: `evidence/phase1/` (images, `side-by-side.md`, `defects.md`).
7. The screen list: `tests/e2e/design-screens.ts` (what is checked), then `design-screen-states.ts` (how each harder
   state is reached) and `tests/unit/design-screen-list.test.ts` (what makes the list complete).
8. Sign-in and Home: `features/sign-in/components/SignInPage.tsx`; `features/shell/components/pages/HomePage.tsx`, then
   `HomeBoard.tsx`. The one new server read is `services/bff/src/register/organisation-type-counts.ts`: read it for the
   access rule and the cap.
9. Forms and dialogs: `shared/theme-components/form-fields.tsx` and `ModalCard.tsx`, then `features/register/PersonForm.tsx`.
10. Style guide: `features/style-guide/sections/UseTheTheme.tsx` shows how a new screen is composed.
11. The checks that stop an unthemed screen: `tests/e2e/design-theme-checks.spec.ts`.

## Verification fix (7 Dec 2026, `prompts/fix-failures.md`; Observed, simulated mode)

Fixed:

- `StakeholderListPage.tsx`: lint read the panel's width rule as a raw length; it is now a named breakpoint, as in
  `RecordPage.tsx`. Type check: an absent `business` action list now means "may not create".
- `StakeholderListPage.test.tsx` and `families-answer-key.ts`: two type errors (`read` is not a record action; role
  names needed their type).
- `tests/integration/f009-on-demand.test.ts` (F-009's test): it needed "now" to be before Monday 09:00, 7 Dec 2026, so
  it began failing that morning, and took `records-offline` with it. Its date is now fixed; assertions are unchanged.

Left failing: the 2 count-door tests in `tests/contract/families-contracts.test.ts`. The door is T013 (phase 1b), which
waits for the owner's acceptance of the first screen (`review/owner-acceptance.md`).

Results: lint and type check passed. The full `npm test` (780 files: 777 passed, 3 failed) started before the type and
date fixes. Afterwards the affected files were re-run: 59 tests passed, and only the 2 count-door tests failed. Another
session was editing the record page at the same time, so these results do not cover its later changes.