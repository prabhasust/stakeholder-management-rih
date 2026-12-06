# Moved to F-051 "Design system families for work items and the feed" (proposed id)

**Ready for review.**

Source: `review/tasks-feedback-1.md` (coordinator agent under DLG-001, 6 Dec 2026): F-050 is capped at 40 tasks
(bd04161). User stories 4, 5, 6 and 7 move to a follow-up feature. The roadmap entry for F-051 is the product owner's
to add (`features.yml` is human-owned; the coordinator has drafted it). This file holds the work, with the task text as
it was written in F-050's `tasks.md` revision 1 (68 tasks). **Task numbers below are those old F-050 numbers**; F-051
renumbers them from T001. Cross-references inside the text point at old F-050 numbers; the table at the end says where
each one now sits.

## Requirement ids carried to F-051

| Story | Requirement and success ids | Baseline ids it serves |
|---|---|---|
| US4 work record family | FR-029, FR-030, FR-031, FR-032, FR-033, FR-034, FR-035; SC-010 | FS §9.4 S8 to S12, FS-COM-03, FS-COM-05, FS-NOT-01, FS-RSK-01, FS-ACC-02, FS-RPT-06 (place only, F-027 fills it), A-03 |
| US5 light social feed family | FR-036, FR-037, FR-038, FR-039, FR-040, FR-041; SC-011 | FS §9.4 S2, S6, S7, S21, FS-SOC-01 to FS-SOC-06, BRU-02 (FR-040), BRU-12, BRU-14, NFR-PRV-04, NFR-SEC-D08 |
| US6 keyboard shell | FR-020, FR-021; the slim header and collapsible navigation groups of FR-019; the board, matrix and Ask pane layouts of FR-049; the Ask pane, drawer and feed-expander motion of FR-007 | FS §9.3, FS §9.7, NFR-UX-06 |
| US7 adoption guide | FR-044 | FS §9.4 S1 to S21 not yet built |
| Threat model | T-11 (command bar entries), T-12 (board moves) | `threat-model.md` |
| Tests | TS-14, TS-16, TS-18 and the adoption part of TS-11 | `test-strategy.md` |

**Stays in F-050** (so F-051 builds on it): FR-045 and FR-052 (the style guide page and its sample, with F-050's
sections only), the whole of US9 (pack 2.7.0 holds the work-record, feed and shell cases), FR-061 (the conversation
list, a Story 10 pattern), the shell theme (FR-019 theme and SIMULATED DATA tag, FR-042), the preview card, the trust
strip, density and reduced motion for F-050's own components. F-051 adds its sections to the style guide, adds its
families to the proof harness (`tests/e2e/design-screens.ts`, the screenshot, accessibility and performance specs) and
photographs its own patterns.

## Tasks moved whole (text as written)

### US4 — work record family (was Phase 8)

- [ ] T040 [P] [US4] Write the failing tests (TS-14 component part). `apps/web/src/shared/records/pinned-order.test.ts`: overdue first under "Overdue", then due within 7 days under "Due soon", then the rest in the chosen sort; equal to the answer key for every list case; the boundary day (due in exactly 7 days) is "Due soon", 8 days is not. `apps/web/src/shared/families/work-record/*.test.tsx`: header highlights are at most 4 and those of design reference §5 for the record type, exactly one primary action, a status pill and no stage bar; a related-list heading states the number of rows the user may open and no other; saved-views place renders nothing in this build; Board has the columns Open, In progress, Overdue, Done, "Show as table" gives the same items in the same order, a card shows title, owner avatar and name, due date and status pill, a move by pointer and by keyboard "Move to…" menu is offered only with `edit` in `allowedActions` and neither otherwise, a column over one page links to the matching table; RiskMatrix is a 5 by 5 table (likelihood 5 to 1 by consequence 1 to 5), each cell states "<n> risks" in words and lists them, the shade is from the sequential tokens and each rating is also in words, and a matching table holds the same risks; QuickView drawer: focus moves in, Escape closes, focus returns to the opener, shows the header, trust strip and key facts only. All fail now. — `apps/web/src/shared/records/pinned-order.test.ts`, `apps/web/src/shared/families/work-record/*.test.tsx` — FR-029, FR-030, FR-031, FR-032, FR-033, FR-034, FR-035, SC-010, FS-COM-03, FS-COM-05, FS-NOT-01, FS-RSK-01, FS-ACC-02, FS-RPT-06, NFR-UX-04 — test: TS-14
- [ ] T041 [US4] Build `apps/web/src/shared/records/pinned-order.ts` (the one definition of the pinned groups; due soon is 7 days, A-03), work-record header highlights and the related-list heading count in `apps/web/src/shared/families/work-record/WorkRecordHeader.tsx` and `RelatedList.tsx` (compact sortable table from `RecordList`, inline edit only with `edit`), and `SavedViewsPlace.tsx` (renders nothing; its look is shown by the style guide). T040's pinned order, header, related list and saved-views parts pass. — `apps/web/src/shared/records/pinned-order.ts`, `apps/web/src/shared/families/work-record/WorkRecordHeader.tsx`, `RelatedList.tsx`, `SavedViewsPlace.tsx` — FR-029, FR-030, FR-031, FR-035 — test: T040
- [ ] T042 [US4] Build `apps/web/src/shared/families/work-record/Board.tsx` (native pointer drag and a keyboard "Move to…" menu, no library) and `RiskMatrix.tsx` (a table, no library, a matching table view). At under 768 CSS pixels both open in their table view (FR-049 Proposal). T040's board and matrix parts pass. — `apps/web/src/shared/families/work-record/Board.tsx`, `RiskMatrix.tsx` — FR-032, FR-033, FR-049 — test: T040
- [ ] T043 [US4] Build `apps/web/src/shared/families/work-record/QuickViewDrawer.tsx` (reuses `useModalDialog` from F-010 for focus in, Escape and focus back). T040's drawer part passes. — `apps/web/src/shared/families/work-record/QuickViewDrawer.tsx` — FR-034, FR-007 — test: T040

### US5 — light social feed family (was Phase 9)

- [ ] T044 [P] [US5] Write the failing tests (TS-16 component part) `apps/web/src/shared/families/social-feed/*.test.tsx`: FeedCard shows the avatar and name, the type icon with a word, a relative time in `<time datetime>` whose exact date ("27 Nov 2026") and Canberra time are given on hover, on focus and in the accessible name, a two-line summary with "Show more" and "Show less" (`aria-expanded`) by pointer and keyboard, people chips each naming the role held in that interaction (two people in one interaction with different roles show different chips), the trust strip, and a status pill when present; the system entry has a different surface, the word "System" and no avatar; a captured email or calendar item shows its icon with the word "Email" or "Calendar" and the AI label until confirmed and not after; the only acknowledgements are "Noted" and "Follow" (a source scan of the family finds 0 like, reaction or emoji controls); sentiment is an icon and a word from the FS 5.4 scale and "Hidden" when masked; a card, a preview and notification text built from it show no hidden field and no opinion about a named person, carry the sensitivity badge and offer no share control; Composer shows "Log an interaction" and "Add a note", a mentions listbox after "@", an attachment preview (file name, type, size), an email preview (sender, subject, date), threaded notes, renders `<b>x</b>` as text, and renders nothing until its feature switches it on and the role allows it; ConversationList rows have an avatar, name, one-line preview and relative time as FeedCard, an unread mark that is an icon with the word "Unread" for a screen reader, and a preview of a hidden field shows nothing hidden. All fail now. — `apps/web/src/shared/families/social-feed/FeedCard.test.tsx`, `Acknowledgements.test.tsx`, `Composer.test.tsx`, `ConversationList.test.tsx` — FR-036, FR-037, FR-038, FR-039, FR-040, FR-041, FR-061, SC-011, FS-SOC-01, FS-SOC-02, FS-SOC-03, FS-SOC-04, FS-SOC-05, FS-SOC-06, BRU-12, BRU-14, NFR-PRV-04, NFR-SEC-D08, NFR-UX-04 — test: TS-16
- [ ] T045 [US5] Build `apps/web/src/shared/families/social-feed/FeedCard.tsx` (with the exact-time tooltip from `apps/web/src/shared/format/date-time.ts`), `Acknowledgements.tsx`, `SystemEntry.tsx` and `CapturedItem.tsx`. T044's card, acknowledgement, system and captured parts pass. — `apps/web/src/shared/families/social-feed/FeedCard.tsx`, `Acknowledgements.tsx`, `SystemEntry.tsx`, `CapturedItem.tsx` — FR-036, FR-038, FR-039, FR-040, FR-041, FR-007 — test: T044
- [ ] T046 [US5] Build `apps/web/src/shared/families/social-feed/Composer.tsx` and `ConversationList.tsx`. T044's composer and conversation parts pass. — `apps/web/src/shared/families/social-feed/Composer.tsx`, `ConversationList.tsx` — FR-037, FR-061, FR-041 — test: T044

### US6 — keyboard shell (was Phase 10; its T050, the theme of the rest of the shell, stayed in F-050 as T021)

- [ ] T047 [P] [US6] Write the failing shell tests `tests/e2e/design-shell.spec.ts` and `apps/web/src/features/shell/components/AskPaneFrame.test.tsx` (TS-18): Ctrl-K (and Cmd-K) opens the command bar from any page, including from inside a text field, with focus in its box; entries are in the groups "Pages", "This record" and "Create" and equal, for each seeded user, the pages the roles allow, the record actions the backend allows on the current record and the quick create actions a merged feature registered and the role allows (extra entry fails); Enter runs the same function as the button; Escape closes and focus returns to the text field with its text unchanged; the bar is announced as a dialog "Search and create"; `/design-system` is not in the bar or in the navigation; each navigation group collapses and expands by pointer and keyboard with `aria-expanded` and the state announced; the current item is marked by the bar and bold, not colour alone; the SIMULATED DATA tag is in view in each set, each density, at 1200, 1000 and 375 CSS pixels and at 200% zoom while the mode is not live; the Ask pane frame is absent until a feature switches it on, slides in from the right beside the page at 1200 or wider, overlays from 768 to 1199, moves focus in on opening and back on closing, and has duration 0 under reduced motion. All fail now. — `tests/e2e/design-shell.spec.ts`, `apps/web/src/features/shell/components/AskPaneFrame.test.tsx` — FR-019, FR-020, FR-021, FR-049, SC-006, NFR-UX-05, NFR-UX-06, SIM-PRN-08 — test: TS-18
- [ ] T048 [US6] Build the shell changes: `apps/web/src/features/shell/components/Header.tsx` (slim), `Navigation.tsx` (group collapse buttons, current item marker), `CommandPalette.tsx` with named groups over `apps/web/src/shared/records/palette-hook.ts` and `quick-create-registry.ts` (no new registry), `BottomBar.tsx` and `MorePanel.tsx` themed; F-010 rules on what is shown to whom unchanged. T047's navigation and command-bar parts pass; F-010 shell suites pass unchanged. — `apps/web/src/features/shell/components/Header.tsx`, `Navigation.tsx`, `CommandPalette.tsx`, `BottomBar.tsx`, `MorePanel.tsx` — FR-019, FR-020, FR-042 — test: T047
- [ ] T049 [US6] Build the Ask pane frame `apps/web/src/features/shell/components/AskPaneFrame.tsx` (a frame that holds `AssistantPanel`; no Ask pane exists in the web app yet, so this creates the frame and its switch, off in this build), `useModalDialog` for focus, layout widths from FS §9.7. T047's Ask pane part passes. — `apps/web/src/features/shell/components/AskPaneFrame.tsx`, `apps/web/src/features/shell/components/Shell.tsx` — FR-021, FR-049, FR-007 — test: T047

### US7 — adoption guide (was Phase 11; the style guide, the mode check and their specs stayed in F-050 as T031 and T032)

- [ ] T054 [P] [US7] Write the failing adoption-guide test `tests/unit/adoption-guide.test.ts`: `docs/design-system/adoption-guide.md` has one table row for each screen S1 to S21 of `governance/baseline/functional-spec.md` §9.4 that is not built by a merged feature (the list is read from the spec and the built list from `packages/navigation-catalogue/navigation-catalogue.ts` at test time), each row names the family, the components to compose, the tokens to use, what must not be restyled, and the accessibility rules the components meet and those that stay with the feature; the guide names the style guide address; fails now (no file). — `tests/unit/adoption-guide.test.ts` — FR-044 — test: TS-11 (adoption part), G5 review of the S1–S21 rows
- [ ] T055 [US7] Write `docs/design-system/adoption-guide.md` with the table rows T054 requires, from the components, tokens and rules built in this feature (`contracts/design-system-ui.md` §10). T054 passes. — `docs/design-system/adoption-guide.md` — FR-044 — test: T054

## Parts of kept tasks that move (text removed from F-050)

| F-050 task now | Old number | What moved |
|---|---|---|
| T013 | T017 | The quick-view drawer as a surface in `tests/security/ring-fencing-surfaces.ts`, with its grant case and refusal case |
| T014 | T018 | The feed item and the quick-view drawer as surfaces that carry the same strip (the strip was compared on 5 surfaces: record header, card, feed item, quick-view drawer, preview card; F-050 compares 3) |
| T017 | T023 | The reduced-motion duration check of the Ask pane frame, a drawer and the feed expander |
| T017 | T024 | The quoted words "Noted", "Show more", "Show less", "Show as table" and "On this page a move changes nothing in the hub."; the allow-list for the word "rating" on a risk (analysis C5) |
| T032 | T053 | The style-guide sections Work record, Light social feed and Shell |
| T037 | T062 | Threat tests T-11 (command-bar entries equal the answer key and the server decides again on each) and T-12 (board moves), with TS-14 and TS-18 |

The two end-to-end specs below were part of old T051 (the style-guide specs, now F-050 T031) and move whole, as written:

- `tests/e2e/design-work-record.spec.ts` (TS-14): on the style guide the pinned order, board columns, "Show as table", the move offered by pointer and keyboard only for the sample user with `edit` and the line "On this page a move changes nothing in the hub.", the matrix cells and their table, the drawer focus, and the related-list count equal the answer key; no saved-views menu on a real list and its look on the style guide with "Filled by F-027". Trace: FR-029 to FR-035, SC-010.
- `tests/e2e/design-social-feed.spec.ts` (TS-16): feed card, relative time hover, Show more and Show less, only Noted and Follow with 0 reaction or emoji controls in the built app (a scan of the served pages), the system entry, the captured items in both states, 0 hidden fields, the composer showing `<b>x</b>` as text, the conversation rows with the unread icon and word. Trace: FR-036 to FR-041, SC-011. (The conversation-row check stays in F-050 T022, FR-061.)

Pulled the other way: the conversation list (FR-061, from old T044 and T046) stays in F-050 as part of T022 and T024,
because FR-061 is a Story 10 pattern and SC-015 needs rows 1 to 10 of design impression 1.

## Where old cross-references now sit

| Old F-050 number | Now |
|---|---|
| T025 (primitives), T029 (record page frame), T031 (assistant panel), T028 (patterns) | T018, T023, T024, T022 |
| T026 (density and motion) | T019 |
| T015 (pack) and the answer key | T012 |
| T053 (style guide build), T051 (style guide specs) | T032, T031 |
| T058 (screenshots), T057 (performance) | T034, T033 |
| T061 (accessibility and token-use run) | T035 |
| T062 (security tests) | T037 |

## Notes for the F-051 author

- F-051 reuses `Board`-adjacent primitives built here: Chip, StatusPill, Avatar, Tabs, TrustStrip, PreviewCard,
  `status-tones.ts`, `InAppLink`, `ConversationList` and the style guide's section mechanism.
- Analysis findings that move with the work: C4 (position highlight facts undefined for FR-029), C5 (the word "rating"
  on a risk versus the banned-word scan), C15 (command bar dependency).
- The SIMULATED DATA tag, the focus ring, reduced motion and density are F-050's; F-051's components take them from the
  tokens and are covered by F-050's proof specs once their screens are added to `design-screens.ts`.

- **BRU-14 (added by F-050 T044, coordinator ruling of 7 Dec 2026).** "Assessments and sentiment about individuals must be
  professional and factual; the form shows this reminder." The reminder belongs to the forms that capture an assessment or
  a sentiment, so it is F-051's composer's to show (FR-041 and Story 5 scenario 7 name the feed side). The feature that
  owns the sentiment field is F-025: for the spec owner to confirm that F-025's form also shows the reminder. F-050 builds
  no such form, so it builds no reminder. BRU-12 is not moved: it is covered here for the Email quick action (see
  `implementation-notes.md`, "For the spec owner"), and F-051 covers it for the feed.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/050-design-system-and-modern/tasks.md` (revision 1, 68 tasks, as read before the split) | tasks stage | `95eb92c4e045` |
| `specs/050-design-system-and-modern/review/tasks-feedback-1.md` | 6 Dec 2026 | see file |
