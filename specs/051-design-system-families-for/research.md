# Research: Design system families for work items and the feed (F-051)

**Ready for review.** Phase 0 of `/speckit.plan`. Every decision is labelled **Source** (with id), **Assumption** or **Proposal**. No `NEEDS CLARIFICATION` remains: each gap is either decided here (with the most restrictive, cheapest-to-reverse option) or listed as an open item with an owner and a gate (`checklists/open-items.md`).

Code facts below were **Observed** by reading the files in this checkout (hashes in "Sources used").

## R-01 Task count and the board and matrix (FR-045)

- **Decision**: the board (FR-004) and the risk matrix (FR-005) move to F-021 and F-023, with every part listed in `review/moved-out.md`.
- **Rationale**: the estimate is 42 tasks with them and 38 without (`plan.md`, "Task estimate"). FR-045 and G2 condition 1 say that above 40 they move together; Story 0 stays whole.
- **Alternatives**: keep them by merging test and build tasks (breaks the "tests first, one task per commit" rule in `AGENTS.md`); cut parts of Story 0 (FR-045 forbids it).

## R-02 Sentence case: a token value, and a conflict with FS §9.2 (FR-032)

- **Observed**: `packages/design-tokens/tokens.ts` sets `"button.primary.case": "uppercase"`. Its `SAFE_VALUE` check allows only `^uppercase$`. F-050's token contract fixes the value with `const: "uppercase"`, and its description says "P-01 (sentence case) would change this const by a later CR if the product owner chooses it".
- **Decision**: CR-F051-01 changes the semantic token `button.primary.case` to `none`, its safe-value check to `^none$`, and the contract to `const: "none"`. It also adds `button.secondary.case` and `tab.label.case` (semantic, `none`) and the component tokens `component.button.secondary.case` and `component.tab.label.case`. The SIMULATED DATA tag keeps its own rule (it is not a button). DOM text does not change; only the CSS `text-transform` changes.
- **Conflict noted (not chosen by the agent)**: FS §9.2 (`button.primary.case`: "Capitals, as on the site"), FS §9.5 ("Primary button | Green, capitals") and FS §9.4 S1 ("**LOG AN INTERACTION**") ask for capitals. The product owner decided sentence case on 7 Dec 2026 (owner P-01), and G2 approved FR-032 with it. Under A4 rule 4 this is raised, not settled, as **OI-F051-01** (owner: product owner with the baseline owner; due G5): record a baseline change note for FS §9.2, or reverse. Reversal is one token value. The plan follows the G2-approved spec in the meantime, and does not mark the item as passed.
- **Alternatives**: stop the plan (the owner has already decided, and the change can be reversed with one value); leave capitals (contradicts the approved spec).

## R-03 Type roles as component tokens (FR-033)

- **Observed**: semantic tokens `font.family`, `font.size.small|body|title.1|title.2|title.3`, `font.weight.regular|strong`, `font.numeric` and `line.height.body|title` exist. ADR-F050-01 sets three tiers (base → semantic → component), and component tokens refer to semantic ones.
- **Decision**: add component tokens, one named set per role: `component.type.heading.size|weight|line`, `component.type.body.size|weight|line`, `component.type.label.size|weight`, `component.type.number.size|variant`. Each refers to a semantic token. Add the semantic `font.weight.medium` (`500`) for labels. Refine `font.family` to a system stack of at most 120 characters that keeps "Segoe UI" (contract pattern): `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`. Each name is a font already on the device. No `@font-face`, no font file and no font service (F-050 FR-012 holds; TS-02 checks the network list). All of this is in CR-F051-01 (token contract 2.1.0).
- **Alternatives**: new semantic role tokens (this duplicates the sizes, and P3 asks for one definition); a web font (forbidden).

## R-04 Product mark built from tokens (FR-034, FR-037)

- **Observed**: `Header.tsx` shows `<img src={shell.logo.path} alt={shell.logo.altText.value}>` and `shell.appName`. The second-brand profile changes `appName` ("Second Brand Hub (placeholder)") and the logo alt text, and overrides `color.brand.primary`.
- **Decision**: `ProductMark.tsx` (new, `apps/web/src/features/shell/components/`) is a rounded square drawn in CSS. Its fill is `color.brand.primary`, its letter is `color.brand.onPrimary`, and the letter is the first letter of `shell.appName`. It keeps `data-testid="shell-logo"`, `role="img"` and the accessible name `shell.logo.altText`, so the F-010 tests that find the logo still find it. With the second brand, the name, the letter and the colour change and no code changes. The same mark is on the sign-in card. `shell.logo.path` stays in the profile (F-010 contract) and is no longer drawn by the header. That is recorded in CR-F051-02, and nothing is removed from the profile schema.
- **Alternatives**: keep the image (FR-034 asks for a mark built from tokens); an SVG asset per brand (a file per client, not a token).

## R-05 Header controls that exist only when their feature does (FR-036)

- **Observed**: `Header.tsx` has four reserved places (`search`, `ask`, `capture-inbox`, `notifications`), each an empty element with `aria-hidden`. F-010 Q4 says a header control whose feature is not built is not shown. No Ask or capture switch exists in `web-settings.ts`.
- **Decision**: (a) the `search` place becomes the **search entry**, a button "Search and create" with the key hint "Ctrl K". It opens the command bar of FR-015 (R-07). (b) A new registry, `apps/web/src/shared/shell/header-controls.ts`, follows the `quick-create-registry.ts` pattern: `registerHeaderControl({ place: "ask" | "capture-inbox", render })` returns its own removal. The header draws a place only when a control is registered there. F-028 registers Ask and F-018 registers the capture inbox count (G2 condition 3: F-010 FR-009 is the Ask switch only, and the count is absent until F-018 is merged). (c) `notifications` cannot be registered in this build: the type does not allow it, so the place stays empty until a notifications feature (F-032) adds it by a change request. ADR-F051-01; CR-F051-02.
- **Alternatives**: profile switches (these would show a control with no feature behind it); leave the places empty (FR-036 needs Ask and the count to show when their features exist).

## R-06 User menu behind an initials avatar (FR-035)

- **Observed**: `UserMenu.tsx` button shows `view.displayName`; menu holds name, roles (FS §2.2 labels), density ("Spacing" group), Sign out.
- **Decision**: the button shows F-050's `Avatar` (initials from `initials.ts`, no photo) and keeps its accessible name `User menu, <name>`. The menu keeps exactly what it holds today: the name, the roles, the Spacing choice and Sign out. Nothing is added. "The large name button is gone" means the visible name moves inside the menu. Its text stays in the DOM in the menu (FR-043).
- **Alternatives**: none that meet FR-035.

## R-07 One command bar: F-010's palette, grown (FR-015)

- **Observed**: `CommandPalette.tsx` is a native `<dialog>` named "Go to a page", opened by Ctrl+K only (`useCommandPaletteShortcut.ts` checks `ctrlKey`). It lists allowed pages, then `usePaletteEntries()` (F-013 FR-044: "Go to record" and the record's allowed actions). Quick create is a separate header button (`QuickCreate`, F-013 FR-021).
- **Decision**: extend the same component, with no second one. Its name becomes "Search and create". It shows three groups, each a `role="group"` with a heading, inside the listbox: "Pages" (the same allowed pages), "This record" (`usePaletteEntries()`, unchanged), and "Create" (`allowedQuickCreates(useQuickCreateEntries(), myAccess.actions)`, the same list the header "+" shows). Cmd+K is added (`metaKey`), and the shortcut also works from inside a text field. It already does, because the listener is on `window` and calls `preventDefault`. Escape returns focus through `useModalDialog`. An entry runs the same `run()` as its button, so every door decides again (FR-028). The style guide is not in `NAVIGATION_CATALOGUE`, so it is never listed. The name change alters the dialog's accessible name. That is required by FR-015, so the tests that assert "Go to a page" are changed and listed as mechanical (TS-10). DOM text that is not this name is unchanged.
- **"Go to record" (spec review pass 1)**: this is F-013 FR-044's existing entry, registered by the record page on screen. It returns to the top of the current record. It is not record search, so it stays. Record search remains out of scope.
- **Alternatives**: a new command component (two definitions, P3).

## R-08 Navigation groups that collapse (FR-016, FR-038)

- **Observed**: `Navigation.tsx` draws each group as `<section>` + `<h2>` + list. `useNavigationCollapse` collapses the **whole** menu (F-010 FR-023, session mark `srih.navigationCollapsed` in `browser-marks.ts`, cleared at sign-out with the other `SESSION_MARK_KEYS`). The current item has `aria-current="page"`, a bar mark and bold text.
- **Decision**: each group heading becomes a button inside the `h2`, with `aria-expanded` and `aria-controls` pointing at its list. Pressing it hides or shows the list. The state is announced through `aria-expanded`. The group that holds the current item starts expanded. The open or closed groups are kept for the session under one new key, `srih.navGroups`, which holds only group keys from the catalogue. It is added to `SESSION_MARK_KEYS` in `browser-marks.ts` so sign-out clears it, as F-010 does for its other keys. The whole-menu collapse of F-010 FR-023 stays. The current item stays marked by the bar and bold text, not colour alone.
- **Alternatives**: no persistence (a collapsed group would reopen on every page; not required by the spec, but cheap and in keeping with F-010).

## R-09 Home: "My work" (FR-039 to FR-042)

- **Observed**: `HomePage.tsx` shows `SHELL_MESSAGES.homeEmpty` ("There is nothing on your Home page yet. Go to a page in the menu.") with the action "Open the menu". The assertions are in `tests/unit/shell/shell-messages.test.ts` and `tests/unit/shell/components/EmptyState.test.tsx`. `feature-pages.ts` registers a feature's page against a navigation item.
- **Greeting** (Q6, assumed - pending review; A-07): the hour in Australia/Sydney time (Canberra) comes from F-013's `format/date-time.ts` (the existing Canberra formatter). The hour comes from an injectable `now()`, so tests fix the clock (Playwright `page.clock`, Vitest fake timers; no new package). Before 12 the greeting is "Good morning", 12 to 16 is "Good afternoon", and 17 onwards is "Good evening". The first name is the first word of `view.displayName`. With no name the greeting reads "Good morning" with no comma.
- **Summary line** (A-06): absent. The features that supply it are **F-018** (meetings to confirm) and **F-021** (commitments due this week). Each adds its part by registering a Home card in the "To confirm" or "Due soon" row (R-10). The plan adds no count.
- **Tiles** (FR-040): each tile is tied to a navigation item. "Log an interaction" goes to `interactions`, "Prepare a briefing" to `briefings`, "Check commitments" to `my-commitments` and "Find a stakeholder" to `stakeholders`. A tile shows only when the item is in the user's allowed keys (`allowedGroups`, F-010 FR-029) **and** a feature page is registered for it (`featurePageOf(itemKey)`). Otherwise the tile is absent. With the merged features, only "Find a stakeholder" can show.
- **Hero button** (Q7, P-04, accepted at G2): "Log an interaction" in sentence case, shown by the same rule as its tile.
- **Help strip** (FR-042): one sentence and no link to a page that does not exist (words in `contracts/families-ui.md` §2.6).
- **Alternatives**: tiles tied to quick-create entries (a label match is fragile, and the S1 tiles are pages).

## R-10 Home cards: a framework registry, not a door (FR-041; A-08)

- **Decision**: add a new framework module, `apps/web/src/shared/records/home-card-registry.ts`, beside `quick-create-registry.ts` with the same shape. `registerHomeCard({ row, id, load })` takes one of the rows `to-confirm`, `due-soon` or `needs-attention`. `load()` is the registering feature's own call to **its own existing door, as the signed-in user**. The Home row shows only what `load()` returns, so a record the user may not open never arrives (its door returns 404 or leaves it out of the list, F-006). Until something is registered, each row shows its designed empty state. A failed `load()` shows F-013's problem message for that row only.
- **Is this a public interface change?** It adds a new exported front-end interface that later features call. It is additive: nothing existing changes and no HTTP contract changes. Under A-08 it is recorded as **ADR-F051-01** and **CR-F051-03** (F-013 building-blocks contract), both for decision at this G3.
- **Alternatives**: a backend "home" door (a new door, which the spec forbids); Home reads every feature's list itself (Home would need to know every feature).

## R-11 Sign-in page (FR-037)

- **Observed**: `SignInPage.tsx` holds an `h1` "Stakeholder Relationship Intelligence Hub", any message, and the button "Sign in with your organisation account".
- **Decision**: wrap them in a centred card with the `ProductMark`, keep the `h1` text, and add one sentence: "One trusted place to manage your stakeholder relationships." The button, the flow and every message stay as they are. **Assumption**: the profile's `appName` is not loaded before sign-in on every path, so the `h1` keeps its fixed text and the mark letter uses the same `appName` the shell loads at start. If no settings are loaded, the mark shows the letter "S" from the fixed name. Recorded in CR-F051-02.

## R-12 Work-record family (FR-001 to FR-003, FR-006, FR-007)

- **Header** (FR-001): `WorkRecordHeader.tsx` composes F-013's `RecordHeader` (title row and band, F-050) with a `highlights` list of at most four, in the FR-001 order for each record type. It takes one `primaryAction` and the status as a `StatusPill`. A masked fact (`null` and listed in `maskedFields`, as F-013 views do) shows as "Hidden" with the lock (`MaskedValue`). There is no stage bar, and a component test checks that none renders.
- **Key facts in the drawer** (spec review pass 1, "undefined"): **Decision**: the drawer's key facts are the same highlights as the header for that record type, together with the title and status pill. One definition, `highlight-facts.ts`, serves both.
- **Related list** (FR-002): `RelatedList.tsx` wraps F-013 `RecordList` (sortable by every column it shows; inline edit only when `allowedActions` holds `edit`). Its heading count is the number of rows the door returned for the user. The door returns only rows the user may open, so the count is exactly that. No other number is shown.
- **Saved views** (FR-003): `SavedViewsPlace.tsx` renders nothing in this build. Its look appears on the style guide with "Filled by F-027".
- **Pinned groups** (FR-007): `apps/web/src/shared/records/pinned-order.ts` is the one definition. It takes `isClosed(record)` from the owning feature. For the pack and the style guide, `status === "done"` is closed (F-050 board column rule). **Cancelled commitments** (spec review pass 1): the owning feature passes `isClosed`, so F-021 decides whether cancelled counts as closed. The pack has no cancelled status. Overdue means due before today and not closed. "Due soon" means 0 to 7 days after today, both ends included. Each group is in due-date order, and the rest follow in the chosen sort.
- **Quick-view drawer** (FR-006): `QuickViewDrawer.tsx` uses F-010's `useModalDialog` (focus in, Escape, focus back). It reads through **existing doors only**: F-013 `GET /api/v1/records/{table}/{id}?fields=` with only the drawer's fields, or F-014's `view=card` for a person or organisation. A 404 shows F-013's not-found words. Other failures show F-013's problem message for that type.

## R-13 Light social feed family (FR-008 to FR-014)

- `FeedCard.tsx`, `SystemEntry.tsx`, `CapturedItem.tsx`, `Acknowledgements.tsx`, `Composer.tsx`, `NotesThread.tsx` in `apps/web/src/shared/families/social-feed/`. `ConversationList` is F-050's (`shared/components/ConversationList.tsx`), and the family re-exports it with no copy (FR-014).
- **Relative and exact time**: from `format/date-time.ts` (Canberra). `<time dateTime>` carries an accessible name that holds the exact date and time.
- **Notification text built from a card** (spec review pass 1): F-051 builds no notification. **Decision**: one function, `feed-preview-text.ts`, builds the preview and notification text from unmasked fields only. Opinion fields (sentiment, stakeholder views, notes, comments) are never inputs. F-032 and F-035 must use it. That is recorded in the adoption guide and in CR-F051-03.
- **Composer**: it renders nothing unless its `enabled` prop (from the owning feature) is true **and** the role check that feature passes in is true. The mentions list is a `listbox` opened by "@". Previews show the file name, type and size, or the sender, subject and date. The BRU-14 reminder (Q4) shows while the composer is open for "Log an interaction" or "Add a note". The mention outcome comes from the owning feature's callback, and the words for a refused mention are in the contract. All user text renders as React text, and the source scan refuses `dangerouslySetInnerHTML`.
- **Notes** (Q3): one level deep, oldest first, with a count. A note has no reply control.
- **Acknowledgements**: only "Noted" and "Follow". A source scan of the built app finds 0 like, reaction or emoji controls.
- **BRU-14 wider than the baseline** (spec review pass 1): kept as the G2-accepted Q4 default. It changes presentation only.

## R-14 Ask pane frame and reduced motion (FR-017, FR-019)

- `AskPaneFrame.tsx` holds F-050's `AssistantPanel`. It opens only through the Ask control that F-028 registers (R-05). At 1200 px or wider it sits beside the page and the page reflows. From 768 to 1199 px it overlays. Below 768 px it overlays full width (FS §9.7; the bottom bar holds Ask once F-028 registers it). Focus uses `useModalDialog`. Motion comes from F-050's `motion.css` tokens, and `prefers-reduced-motion: reduce` sets the duration to 0 for the frame, the drawer and the feed expander.

## R-15 Pack and answer key (FR-029 to FR-031)

- **Observed**: pack 2.9.0 already holds `DS-NAME-*`, `DS-ROLE-1`, `DS-FEED-1/2`, `DS-CAP-1..4`, `DS-BOARD-1..6`, `DS-RISK-1..10`, `DS-CONV-1`, `DS-MASK-1` and the others (`design-system-plan.json`).
- **Decision**: add a new config file, `data/synthetic/config/families-plan.json`, and generator modules `families-items.ts`, `families-answer-key.ts` and `families-sample.ts`. They add only the cases FR-029 lists that are missing. The case ids are `FAM-*` (`data-model.md` §4). The answer key is a new file, `families-answer-key.json`, valid against `contracts/families-answer-key.schema.json`. The style-guide sample gains a `families` block (`contracts/families-sample.schema.json`). Any new invented text is written under WVR-002, logged in `writing-audit.json` and screened. People come only from the existing cast.
- **Pack version**: the next free minor version at build time (2.10.0 unless another merge has taken it). The order is the coordinator's to decide (DLG-001). Merged features' pack tests read expected counts from their answer keys, and the literal version strings move as F-050's rebase did.
- **Story 0 cases**: the tile sets come from existing seeded users (`testUserProfiles`) plus test registrations of feature pages. No new person is needed for "only Find a stakeholder" (a user whose role allows the register) or "none" (a user whose role does not). The fixed clock times are 09:00, 14:00 and 19:00 Canberra time on 2026-12-01.

## R-16 Proof harness reuse (FR-024, FR-025, FR-044)

- Reuse F-050's harness: `tests/e2e/design-screens.ts`, the screenshot, accessibility and performance specs, `npm run test:perf:themed`, `npm run tokens:contrast` and `scripts/check-token-use.ts` (extended to `apps/web/src/shared/families/**`, `features/shell/**` and `features/style-guide/sections/**`).
- **"A visible change" (FR-044, SC-012; G2 condition 2)**: there is no pixel threshold. `contracts/families-ui.md` §2.9 lists the expected visible changes for each screen. Every screen gets sentence-case buttons and tabs, the type scale, and the slim header with the product mark, the search entry and the avatar menu. shell-home also gets the S1 layout (greeting, tiles, three rows, help strip), and shell-sign-in gets the centred card. The coordinator checks each listed change at the stop after phase 1 and again at G5. A listed change that is not visible fails that screen. The screenshot spec writes 12 after-images (4 screens × 3 sets) to `specs/051-design-system-families-for/evidence/after/` and a list file pairing each with F-050's before and after images.

## R-17 Spec review items answered

| Item (review pass) | Answer |
|---|---|
| Board move targets (1) | Moved out with the board (R-01) |
| Cancelled commitments (1) | `isClosed` comes from the owning feature (R-12) |
| Drawer "key facts" undefined (1) | Same as the header highlights (R-12) |
| Notification text (1) | One function, `feed-preview-text.ts` (R-13) |
| Board move under reduced motion (1) | Moved out with the board |
| "Go to record" (1) | Existing F-013 entry, not search (R-07) |
| BRU-14 wider than the baseline (1) | Kept, as accepted at G2 (R-13) |
| "in the F-013 framework" (1, advisory) | Components in `apps/web/src/shared/families/` (ADR-F050-04) |
| Board and matrix conditional (2) | Moved out (R-01, `review/moved-out.md`) |
| "A visible change" (2) | Listed changes, checked by the coordinator (R-16) |
| Capture inbox count switch (2) | Absent until F-018 registers it (R-05) |
| FR-032 CSS names (2, advisory) | Carried in CR-F051-01 (R-02) |
| FR-042 changed tests (2) | Listed in TS-10 and the G5 pack |
| FR-040 tiles in the answer key (2) | `FAM-HOME-*` entries for each seeded user (R-15) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | G2-approved | `e8e1218eda3d` |
| `governance/approvals/051-design-system-families-for/G2.yaml` | 7 Dec 2026 | `294b0e93da01` |
| `specs/051-design-system-families-for/reviews/spec-review.md` | pass 2 | `bef5461f5274` |
| `governance/baseline/functional-spec.md` | v1.5 (§9.1, §9.2, §9.4 S1, §9.5, §9.7) | `40af607252ed` |
| `governance/baseline/design-reference.md` | draft 30 Nov 2026 | `52f9b07ea5d1` |
| `specs/050-design-system-and-modern/plan.md` | F-050 plan | `70e7e881c8bd` |
| `specs/050-design-system-and-modern/contracts/design-tokens.schema.json` | 2.0.0 | `b0c6991bd199` |
| `specs/050-design-system-and-modern/review/moved-to-F-051.md` | 6 to 7 Dec 2026 | `d6fd2167a1f7` |
| `packages/design-tokens/tokens.ts` | as merged | `a601766fd4d1` |
| `apps/web/src/features/shell/components/Header.tsx` | as merged | `10e1456e5074` |
| `apps/web/src/features/shell/components/CommandPalette.tsx` | as merged | `8ee286accb64` |
| `apps/web/src/features/shell/components/pages/HomePage.tsx` | as merged | `d7e8b965f664` |
| `apps/web/src/shared/records/quick-create-registry.ts` | as merged | `841375264c1a` |
| `apps/web/src/shared/shell/feature-pages.ts` | as merged | `a442be2672db` |
| `data/synthetic/config/design-system-plan.json` | pack 2.9.0 | `5b8a75dc4309` |
