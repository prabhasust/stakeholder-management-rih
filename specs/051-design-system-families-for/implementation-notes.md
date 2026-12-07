# F-051 implementation notes

Branch `sdd/F-051`. Nothing is committed or pushed by the builder (implement guardrails). Evidence is **Observed** (run in this
session) unless marked **Inferred** or **not run**. The latest results are in "PR feedback 4 round", at the end.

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

| T026, T027 | 18:50 | `style-guide-sample.test.tsx` failed first (no section), now 2 passed; `design-style-guide-theme` passes; `npm run test:e2e:mode-live` 1 passed, 4 skipped |
| T029, T030 | 18:50 | `design-theme-checks` first found the privacy notice and duplicate-warning heading sizes and the style guide; all entries pass. Second brand 65 passed; lint passes |
| T031, T032 | 18:50 | Contrast tests 55 passed; `design-accessibility` over every entry in the full browser run |
| T033 | 19:20 | Every-screen run deferred by the owner: see "Speed (T033)". `test:perf:themed` 2 passed, 7 skipped; bundle test 2 passed |
| T034, T035 | 18:50 | Scans 40 passed; `test:e2e:shots-families-after` 60 passed; `evidence/after/side-by-side.md` written |
| T036, T037, T038 | 19:00 | See "Final checks" and "NFR evidence" at the end |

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

## Speed (T033): the every-screen run is deferred

The product owner deferred the every-screen speed run to the end-to-end performance pass after all features
(7 Dec 2026; amended T033; `governance/approvals/051-design-system-families-for/G4.yaml`). The reason: one sign-in held
for about an hour outlived the login. WVR-F051-01 and WVR-PERF-01: owner decision 7 Dec 2026, record pending (the owner
places both). WVR-F051-01 expires at F-036 pilot readiness. The per-user tests and the completeness check are marked
`test.skip`. Run now: the pre-sign-in screen (with its font-request check), the planted slow reply and the bundle
budget; all pass.

Partial figures measured before the deferral (20 loads each, simulated mode, 29 of the 39 loadable screens): highest
95th percentile
1,429 ms (stakeholder list) against 3,000; highest LCP 516 ms against 2,500; highest layout shift 0.085 against 0.1;
highest input response 16 ms against 200 where timed; 0 font requests.
**Not measured**: the person page and its two tabs, the organisation page, the archive, confirm, move and owner-picker
dialogs, the framework record and "not ready: admin". First load is inside 173,532 bytes gzip (bundle test passes).

Two faults of this run's own test were fixed on the way, for the later pass: the privacy-notice entry left the notice
open, which hung the run until the two-hour background limit stopped it; and the planted delay first named the wrong
address, then stacked its delays. One fix is still needed before the later pass: each user's screens must sign in again
before the login expires.

## Final checks (Observed, simulated mode)

| Command | Result |
|---|---|
| `npm run build`, `npm run lint`, `npm run type-check` | pass |
| `npm test` | 792 files passed, 1 failed: `register-offline`, because one internal-people list test inside it failed once. Run again on their own, both files pass (6 tests). Treat as intermittent |
| `npm run test:e2e` | 1,046 passed, 285 skipped, 1 failed (compact target size on the style guide). Fixed, and that spec re-run with the theme checks: 119 passed. Specs touched later were re-run: 169 passed. The whole suite was not run again |
| `npm run test:e2e:second-brand` | 65 passed |
| `npm run test:e2e:mode-live` | 1 passed, 4 skipped |
| `npm run tokens:contrast` | pass |
| `npm run probe` | `result=incomplete`: document and Outlook doors pass; record and assistant doors `not-tested`, as at the phase-1 stop |
| Foundation scan, theme threat tests, bundle budget | 18 passed |
| Residency, Graph scopes, G4 check | pass |
| `gitleaks detect` | **not run**: the command needs an approval this session cannot give |
| `check_traceability.py` | **fails**: FR-059 to FR-062, FR-064 and FR-065 (spec amendments) have no task, and T039 and T040 carry no trace id. Task wording is not this run's to change |

## NFR evidence (D05)

| NFR | Command | Result | Held in |
|---|---|---|---|
| NFR-UX-01, -05, -06 | `npm run test:e2e` (`design-accessibility`, `design-motion-density`) | pass after the fix above | the specs |
| NFR-UX-03 | `npm run tokens:contrast`; `theme-tokens.test.ts` (both brands) | pass | `test-results/contrast-report.json` |
| NFR-UX-04 | `design-accessibility` forced colours; `design-shell-theme` | pass | the specs |
| NFR-UX-07 | `npm run lint`; `design-theme-checks` | 0 findings; every entry passes | the specs |
| NFR-UX-09, -10 | `design-words`, `design-banned-patterns` | pass | the tests |
| NFR-PERF-02 | `npm run test:perf:themed` | **deferred** by the owner; 29 screens measured before, all inside budget | "Speed" above |
| NFR-PERF-11, FE-32, FE-33 | same, and `bundle-size.test.ts` | figures for 29 screens; first-load budget passes | "Speed" above |
| NFR-SEC-D07 | pack tests in `npm test` | pass | `data/synthetic/` |
| NFR-INT-09, -10 | all suites on loopback, offline suites included | pass, bar the intermittent test above | this table |

## Open items for G5

- D14 interim default (OI-F051-04), REG-004 interim default (OI-F051-05) and the glossary terms (OI-F051-07) stand for
  their owners.
- Evidence list: `evidence/after/` (pictures and `side-by-side.md`), `evidence/phase1/` (first screen and `defects.md`),
  this file, `sandbox-handoff.md` (what a person runs in sandbox mode) and `pipeline/proposed/f051-theme-checks.*`
  (a code owner installs it). F-016 and F-028 screens are not on the base.
- The last test runs left four tracked files in `test-results/` deleted or rewritten
  (`contrast-report-e2e-profile.json`, `debug-t016.txt`, `register-duplicate-timing.json`, `register-performance.json`).
  Restoring them needs an approval this session cannot give: run `git restore test-results/` before committing.
- After the 19:00 snapshot commit, `tests/performance/themed-pages.perf.ts`, `tasks.md` and this file have changes that
  are not committed (this run does not commit).

## Verification failure of 7 December (full run started 19:15)

**Cause: ports in use on this computer. No code or test was changed.** (Observed)

- Full run: 791 of 793 test files passed; 6,874 tests passed, 2 failed, 23 skipped, 4 todo.
- `tests/system/start-command.test.ts` (FR-001, FR-002): `EADDRINUSE 127.0.0.1:3000`.
- `tests/integration/tls-web-dev-server.test.ts`: `Port 5173 is already in use`, so its 4 tests did not run.
- Both files re-run alone at 19:28: 9 of 9 passed. At 19:20 the first file still failed on port 3000.
- What held the ports is not known: this session could not list processes.
- The whole suite was not run again, so there is no single all-green run. `.sdd-verify/verify.log` still shows the
  failure.
- ASSUMPTION: a local system or dev server was running at the same time. Stop it before verifying again.

## PR feedback 2 round (7 Dec 2026). This replaces "Final checks" and the open items above

Simulated mode, synthetic data. **Observed** unless marked.

### Merge and commits

- The merge of `chore/sdd-factory-setup` (`0978795`) is **still open**: `git commit` was denied in this session. Staged
  files are the resolved merge. Unstaged and untracked files are this round's work. No task commit was made.
- Commit order for a person: the staged merge first, with the message and trailer of the feedback; then the rest. Do not
  add anything under `test-results/` (`git restore` also needed an approval).

### What this round changed

| Feedback | Change | Test |
|---|---|---|
| 1 | Ask button and pane wired into the themed shell; unions resolved | `shell-frame`, `ask-pane-*` specs |
| 3 | Ask pane themed: cards, serif title, source chips, amber on send only | `ask-pane-theme.test.tsx` |
| 4 | T041 to T045 | `HomePage.test.tsx`, `home-answer-key.test.tsx`, `PersonRecordPage.test.tsx` |
| 5.1 to 5.3 | Organisations pill drops role and status; no empty "Title" column; F-014's word "Title" restored | `StakeholderListPage.test.tsx` |
| 5.4 | A risk grid with no trust facts is dropped | `HomePage.test.tsx` |
| 5.5 | Framework record: serif title, timeline and AI columns on cards | `design-framework-record.spec.ts` |
| 5.6 | Dark and contrast pictures in the browser frame | `families-after-screenshots.spec.ts` |
| 5.7 | No code change: no "Reports" or "Settings" at the sidebar foot while no such page exists; the detail panel uses the full record read (one access-log entry per selection). The coordinator words FR-064 and FR-061 | - |

**Inferred:** the tests for items 3, 4 and 5.1 to 5.5 were written first by the earlier, paused run; this session did not
see them fail.

Found by the full browser runs and the pictures, and fixed in this session (each check was seen to fail first):

- Ask source chips were 27 px high in Compact, under the minimum target.
- From 1200 px the open Ask pane was a window high but started under the top bar, so its end was cut off.
- The stakeholder list split dates over two lines at 1280 px. It had passed only because records left by earlier specs
  changed the table's contents.

### Test changes for the code owners

- `design-polish.spec.ts` (F-050): "status chips share one line" is now checked at 1440 px, not 1280. At 1280,
  "Current" beside "Ministerial – restricted" cannot share a line while every column stays in view. **Confirm.**
- `design-shell-theme.spec.ts`: it expected no Ask button; F-028 is on the base, so it now expects the secondary button.
- `design-home.spec.ts`: resets the records mock before comparing counts with the answer key.

### Pack 2.11.0

`npm run generate`, `validate` and `reconcile` pass. Against the base, the two identity seeds differ only in these fields:
`packVersion`, and `generationId` (GEN-016 to GEN-017) or `reviewRecordId` (GEN-009-R6 to GEN-009-R7).

| Seed | SHA-256 |
|---|---|
| `data/synthetic/seeds/sys-001.json` | `ab9720790a71822e9ed3cdde472e50de19638ad119d0cab57e3dd9c5f8a7c94c` |
| `data/synthetic/seeds/sys-001-changes.json` | `ea9cad34366531e5f0236e863002f6f3c310d954f1b2eb0824c20845b0414245` |

The F-006 and F-009 contracts now hold 2.11.0. No approval file was written.

### Checks of this round

The system does not start at 2.11.0 without the two review records, so every check that starts it ran on **2.10.0** with
the final code. Only version and id fields changed afterwards.

| Check | Data | Result |
|---|---|---|
| `npm run test:e2e`, full, after the last code change | 2.10.0 | 1,136 passed, 299 skipped, 0 failed |
| Second brand; live-mode refusal | 2.10.0 | 68 passed; 1 passed, 4 skipped |
| After pictures | 2.10.0 | 66 passed, 65 images |
| `npm test`, full | 2.10.0 | 807 files passed, 10 failed under load; those and the other infra files re-run alone: 16 files, 107 tests passed |
| Record doors with `register-counts`; assistant door (`tests/system/access-probe-*`, `assistant-ring-fence-probe`) | 2.10.0 | 10 passed |
| `npm run probe` (no plan file) | 2.10.0 | `incomplete`: document and Outlook doors pass; record and assistant doors need a plan, covered by the row above |
| `test:perf:themed` (quick part); bundle size | 2.10.0 | 2 passed, 8 skipped; 2 passed. Long runs deferred (WVR-PERF-01) |
| `npm test`, full | 2.11.0 | 722 files passed, **93 failed**, 2 skipped; see below |
| Build, lint (token-use 0), type check, `tokens:contrast` | 2.11.0 | pass |
| Residency; Graph scopes; traceability | 2.11.0 | pass (12 processing locations unrecorded) |
| `gitleaks detect` | - | **not run**: not installed |
| Gate check | - | G2 **stale** (`spec.md`, renumbered in `1ea213a`); G4 **stale** (`tasks.md`) |

### The 93 files that fail at 2.11.0

- **4 are slow under load**, not wrong: `tests/infra/hosting-template-{budget-scale,isolation,tags}` and
  `tests/unit/records-mock-access-decision`. They hit the 5 s limit (load average about 25). With
  `--testTimeout=120000`, the infra folder and that file give 81 of 81.
- **89 are expected** until the review records exist ("The seed GEN-017 has no review record yet"):
  - `tests/system/`: every failing file there (`register-*`, `record-*`, `access-probe-*`, `internal-people-sync*`,
    `design-system-started`, `door-inventory`, `elevation-routes-started`, `framework-form`, `request-id-path`,
    `start-command`, `started-system-helper`, `trust-facts`).
  - `tests/security/`: `assistant-ai-controls-refusal`, `assistant-answer-key-isolation`, `assistant-ring-fence-probe`,
    `assistant-token-audience`, `design-system-ring-fence`, `internal-people-sync-identity`, `register-hidden-levels`,
    `register-history-not-shown`, `register-ring-fence`, `start-token`, `theme-threats`.
  - `tests/integration/`: `access-started-backend`; `ask-declined-alerts`, `ask-declined-mock`, `ask-declined-route`,
    `ask-pane-recorded-replies`, `ask-permission-pack`, `ask-suggested-questions`; `assistant-ai-controls`,
    `assistant-ai-query-entry`, `assistant-ask`, `assistant-faults`, `assistant-mock`, `assistant-mover`,
    `assistant-outside-send`, `assistant-performance`, `assistant-permission-pack`, `assistant-source-check`,
    `assistant-start`; `f009-every-change-kind`; `local-start`, `local-start-f008`, `local-start-simulation`,
    `local-start-simulation-failure`; `outlook-mocks-started`, `outlook-ring-fence-probe`; `records-seed-version`;
    `start-background`; and the offline wrappers of `access`, `ask`, `assistant`, `design-system`, `outlook`, `records`
    and `register`.
  - `tests/unit/register/count-by-organisation-type`.

Re-run `npm test` and `npm run test:e2e` once the two records are written.

### Added to "How to read this change"

The Ask pane: `features/ask/ask-pane.css` (layout by width, then the look), then the class names added in
`features/ask/components/`. Nothing about what it does or says changed.

## PR feedback 3 round (8 Dec 2026)

Simulated mode, synthetic data. **Observed** unless marked.

**Full suite and browser suite at 2.11.0 run after the owner's records; evidence so far is at 2.10.0.**

### What changed (three style sheets)

| Feedback | Change | Check, seen to fail first |
|---|---|---|
| Page name cut at 1280 px | `shared/shell/shell.css`: from 1200 px the search box gives up width before the breadcrumb. The breadcrumb may take 36% of the bar | `design-shell-theme.spec.ts`: rendered width of 4 page names |
| Chip pair on one line at 1280 px | `features/register/register.css`: chips wrap only below 1280 px; closer cells below 1440 px; the chip's doubled margin removed in the table | `design-polish.spec.ts`, back at 1280 px, and it now also asks that no column is out of view |
| Home with the Ask pane | `features/shell/components/pages/home.css`: one column while the pane is open below 1600 px | `design-home.spec.ts` at 1280, 1440 and 1680 px |

`spec.md` FR-061 and FR-064 are worded as built. The pictures in `evidence/after/` are retaken.

### Cases that do not fit at 1280 px

- **Three marks on one row** (for example "Current", "Sensitive" and "Unverified") wrap below 1440 px. Cause: the six
  columns of the stakeholder list leave no room for a third chip. A pair does not wrap. **Inferred** from the column
  widths measured at 1280 px (952 px of table); the browser check passes on the rows the seeded user sees.
- **The search box words end in "…"** beside a long page name (the framework proving pages; slightly on
  "Organisations"). This is the order the feedback asked for.

### Checks of this round

| Check | Data | Result |
|---|---|---|
| `npm run test:e2e`, full, after the last code change | 2.10.0 | 1,143 passed, 299 skipped, 0 failed |
| `test:e2e:second-brand`; `test:e2e:mode-live` | 2.10.0 | 72 passed; 1 passed, 4 skipped |
| `test:e2e:shots-families-after` | 2.10.0 | 66 passed |
| `npm test`, full | 2.10.0 | **not run** this round (last run: round 2, before these style changes) |
| `npm test`, full, twice | 2.11.0 | **failing**: 89 files, then 90. The 89 are those listed for round 2 (no review record). The extra one, `record-store-fault-throttled`, passed run again |
| Record doors and assistant door tests (below) | 2.10.0 | round 2 result: 10 passed. Not run again; no server code changed |
| `npm run probe` | 2.10.0 | round 2 result: `incomplete` for the record and assistant doors |
| Build, lint, type check, `tokens:contrast`, bundle size, theme and design unit tests | 2.11.0 | pass |
| Residency; Graph scopes; traceability (default stage) | 2.11.0 | pass (12 processing locations unrecorded) |
| Traceability with `--stage implement` | 2.11.0 | **fails**: lists BRU-014, FS-COM-03, FS-COM-05, FS-NOT-01, FS-POS-07, FS-RSK-01 and FS-SOC-01 as without tests. `spec.md`'s coverage table puts them out of scope |
| Secret scan | - | **gitleaks not run**: `package.json` has no script for it |
| Speed, long runs | - | deferred (WVR-F051-01, WVR-PERF-01: owner decision 7 Dec 2026, record pending). T033 stays deferred |
| Gate check G4 | - | G2 and G4 **stale** (`spec.md`, `tasks.md`) |

The 10 tests that cover what `npm run probe` leaves untested: `tests/system/access-probe-register.test.ts` (1),
`tests/system/access-probe-records.test.ts` (4) and `tests/security/assistant-ring-fence-probe.test.ts` (5).

### How the 2.10.0 runs were made

The system does not start at 2.11.0 without the two review records. For the browser runs this session set the two pack
settings, the three F-006 and F-009 schemas and the generation log back to 2.10.0, regenerated, and afterwards restored
them. The restored data, schemas and scenario file are identical to commit `8466606`. **The coordinator's snapshot
`9d80b86` (00:45) holds the temporary 2.10.0 files**; the 01:15 snapshot `e9d7829` holds 2.11.0 again. Do not take data
from `9d80b86`.

### Seen and not changed

The mock assistant's answer in `ask-pane-answer-1440x900.png` repeats one sentence and one source three times. It is
F-028's reply, not a matter of the theme.

## PR feedback 4 round (8 Dec 2026). This replaces the check results of rounds 2 and 3

Simulated mode, synthetic data, pack **2.11.0**. **Observed** unless marked.

### What changed

- **No app code changed.**
- `data/synthetic/directory/generation-log.json`: `npm run generate` recorded GEN-017 and GEN-009-R7 as approved.
  Until then the system still refused the identity seed. The seeds are unchanged.
- `tasks.md` T040: the panel note now says what FR-061 says.
- `tests/e2e/design-polish.spec.ts`: a check at 1280 px on the two widest rows.
  - "Current" with "Ministerial – restricted" shares one line and every column stays in view.
  - "Current", "Sensitive" and "Unverified" wrap at 1280 px and share one line at 1440 px.
  - It passed on first run, because the style was already built. Proved with planted faults: letting pairs wrap failed
    the pair check; forcing three marks onto one line hid 12 px of the table. So the "wraps below 1440 px" default stays.
- `tests/infra/compile-template.ts` (F-003): both templates are compiled as a suite loads. The first compile used to
  run inside a test and overran its 5 s on a busy machine. New `compile-template.test.ts`, seen to fail first. No time
  limit or assertion changed.
- `test-results/contrast-report.json`: now the report `npm run tokens:contrast` writes (no brand profile).

### Full runs

| Command | Result |
|---|---|
| `npm run test:e2e` | **1,144 passed, 299 skipped, 0 failed** (31.8 min) |
| `npm test -- --maxWorkers=3` | **818 of 818 files; 7,110 tests passed, 19 skipped, 4 todo** (18.5 min) |

**`npm test` with the default number of workers did not pass on this computer** (8 processors, 6 users logged in, load
average up to 18). Each failure was a 5 s time-out, in a different place each time:

| Run | Failed files | Where |
|---|---|---|
| 1 | 1 of 817 | `access-offline` (two started-backend tests inside it) |
| 2 | 2 of 817 | `hosting-template-isolation`, `-tags` (cause fixed, above) |
| 3 | 2 of 818 | `proxy-log`, `internal-people-sync` |
| 4 | 3 of 818 | `internal-people-sync`, `register-pack-internal-people`, `register-offline` |

A trial cap of half the processors in `vitest.config.ts` gave 1 failed file (`register-offline`) and was removed; the
file is as it was. Run alone with one worker, the files of runs 3 and 4 and of the trial passed; the single tests that
had timed out took 0.9 to 2.8 s, except the tree test (`sys_org_04`), which took 8.2 s and passed. None of these test
files is changed by this branch. **Inferred:** the suite starts more processes than the computer can serve in 5 s.

### Other checks

| Check | Result |
|---|---|
| `test:e2e:second-brand`; `test:e2e:mode-live` | 72 passed; 1 passed, 4 skipped |
| `test:perf:themed` (quick part) | 2 passed, 8 skipped. Long runs deferred (WVR-F051-01, WVR-PERF-01) |
| Build, lint (token-use 0), type check, `tokens:contrast` | pass |
| Residency; Graph scopes; baseline hashes; traceability (default stage) | pass (12 processing locations unrecorded) |
| Traceability with `--stage implement` | **fails** for the same 7 out-of-scope ids (accepted in feedback 4) |
| `npm run probe` | `incomplete`: document and Outlook doors pass; record and assistant doors need a plan. The 10 tests that cover them are in the full run above |
| Secret scan | **gitleaks not run**: `package.json` has no script for it |
| `check_gate.py` G4 | **stale** for `tasks.md` (the T040 wording) |

After-pictures in `evidence/after/` were not retaken: no style or screen changed.

### Left in the working tree

`test-results/themed-performance.json` is untracked output of the speed check. Leave it out.

### Added to "How to read this change"

For this round read the new test "5. the widest marks" in `design-polish.spec.ts`, then the last four lines added to
`tests/infra/compile-template.ts`.
