# Contract — accountability screens (UI)

**Status**: Proposal for G3. Source: FR-001 to FR-016, NFR-002; FS 9.3, 9.4 S12, 9.5 to 9.8 @ Functional Specification
v1.5; design reference section 1.3 (active filter stated in words); `design/design-system.md` (version 2 with theme
version 3, §0; the design reference of constitution P21). Message wording is **Proposal** (DEC-F026-05), confirmed with
G3. Doors: `accountability-bff.openapi.yaml`. Identifiers: `data-model.md`.

## UI-01 Building blocks (FR-013; P3, P21)

Every F-026 screen is built from the shared parts. No screen restyles a shared part, F-026 invents no local styling,
and tokens are the only source of colour, size and spacing (F-050's lint). `apps/web/src/features/accountability/`
holds no `.css` file.

| Screen | Shared pattern (`design/design-system.md`) |
|---|---|
| S-1 list, S-3 board's table | §9 list pattern (toolbar, filter chips stated in words, rows, pager) |
| S-2 board | §8 shared components; F-021's `Board` |
| Every screen | §13 rules for every later screen; F-051's `Page` and `SectionTitle` |

Parts reused (**Observed** in this checkout), none copied:

| Part | Where | Use |
|---|---|---|
| `Page`, `SectionTitle`, `Toolbar`, `FilterChips`, `RemovableChip`, `EmptyNote`, `Callout` | `apps/web/src/shared/theme-components/` | page frame, owner and column headings, active filters in words with a clear action, empty state, notes |
| `Card` with `KINDS.issue`, `KINDS.commitment`, `KINDS.risk` (icon tile and word) | `apps/web/src/shared/theme-components/Card.tsx` | the type strip on every card and the type marker on every row (FR-001, FR-007) |
| `ListRow` | `apps/web/src/shared/theme-components/ListRow.tsx` | list and board-table rows |
| `Board` (no `canDrag`, no `onDropCard`, no `cardControls`) | `apps/web/src/shared/records/Board.tsx` (F-021) | S-2; it then offers no drag handle and no "Move to…" menu (FR-008) |
| `PinnedGroups` with `showCount={false}` (CR-F026-01) | `apps/web/src/shared/records/PinnedGroups.tsx` (F-021) | "Overdue" and "Due soon" inside each owner group, with no number |
| `ViewToggle` | `apps/web/src/shared/records/ViewToggle.tsx` | "List" / "Board" switch, and "Show as table" on the board |
| `ListPager` | `apps/web/src/shared/records/ListPager.tsx` | 25 rows a page (F-013) |
| `StatusPill` and `status-tones.ts` | `apps/web/src/shared/components/` | the status pill. Commitments as F-021 (Open, In progress, Done, Cancelled); risks as F-023 (Open, Closed); an issue shows its stored word with the steady tone (Q1) |
| `OVERDUE_WORD`, `DUE_SOON_WORD` | `apps/web/src/shared/design-messages.ts` | "Overdue", "Due soon" |
| `SensitivityBadge` | `apps/web/src/shared/components/SensitivityBadge.tsx` | every restricted (and sensitive) row and card |
| `Avatar` (initials) | `apps/web/src/shared/components/Avatar.tsx` | owner on cards and rows |
| `RecordSearch` pattern over F-014 `searchStakeholders` | `apps/web/src/features/risks/RecordSearch.tsx` | stakeholder picker: people and organisations the user may open only |
| role choices from F-014 `listReferenceValues("role", {pageSize: 100})` | as `CommitmentFilterBar.tsx` `useRoleChoices` | role picker, retired roles included |
| `problem-messages.ts` | `apps/web/src/shared/records/problem-messages.ts` (F-013) | the busy, error and retry words |
| `registerFeaturePage("accountability", {ownsSubPaths: false, …})` | `apps/web/src/shared/shell/feature-pages.ts` (F-010) | the page; navigation item built by CR-F026-02 |
| `featurePageOf("issues")` | same file | an issue row or card is a link only when a page for `issues` is registered (F-022); today it is not |

No new shared part.

## UI-02 Addresses

- `/accountability`: S-1 with the default filters.
- Filters are kept in the address so a link can be saved and shared (FR-006): `owner`, `stakeholder`,
  `stakeholderKind`, `role`, `status` and `view` (`list` default, `board`, `table`), and `column` with `view=table`.
  Mapping to the contract: `view=list` is `arrange=owner`; `view=board` calls the board door; `view=table` is
  `arrange=column`, and `column` is the same `column`.
  Only ids and fixed words go in the address; no typed keyword and no name.
- A commitment row or card opens `/my-commitments/{id}` (F-021); a risk opens `/risks/{id}` (F-023).

## UI-03 S-1 List (FR-001 to FR-006, FR-012 to FR-015)

- Heading "Accountability". Under it, the total in words: "12 items" or "1 item" (FR-014), and no other number.
- Toolbar: Owner, Stakeholder, Role and Status pickers; the view switch "List" / "Board". The saved-views place of the
  §9 list pattern is left empty: no menu is drawn until F-027 (FR-004).
- Active filters in words above the list, one chip each with a clear button: "Owner: <name>", "Stakeholder: <name>",
  "Role: <name>", and the status in words: "All open items" (default, no clear button), "Open column", "In progress",
  "Overdue", "Due soon", "Closed items", "Open and closed items". A "Clear filters" action clears all.
- Rows grouped by owner. Each group heading is the owner's initials avatar and name, and nothing else: no number, rank or
  other measure (FR-004). The last group is "No owner" when any item has none.
- Inside a group: `PinnedGroups` "Overdue" then "Due soon", without numbers, then the other rows.
- A row: type marker (icon and "Issue", "Commitment" or "Risk"), title, owner name, the due date as "27 Nov 2026" or the
  words "No due date", the status pill, the "Overdue" or "Due soon" marker with its icon when it applies, and the
  sensitivity badge when restricted or sensitive. A commitment or risk row is a link to its page; an issue row is plain
  text until F-022 (FR-008).
- When an owner group runs past a page, the next page repeats the heading with "(continued)".

## UI-04 S-2 Board (FR-007 to FR-009, FR-014)

- Four columns in order Open, In progress, Overdue, Closed. Each heading is its name and its number in words: "Open, 6
  items" (FR-014).
- A card: `Card` with the type strip (icon and word), the title, the owner's initials avatar and name, the due date or
  "No due date", and the status pill; the sensitivity badge when it applies. An overdue commitment's card also has the
  overdue icon and the word "Overdue" (FR-003).
- No drag handle, no "Move to…" menu, no editable field (FR-008). Choosing a commitment or risk card opens its page; an
  issue card is not a link until F-022.
- A column with more than 25 shows 25 and then the button "Show all <n> in the table", which opens S-3 for that column
  with the board's current `status`, so the n shown equals the rows opened (FR-009).
- Under the default filter, the Closed column holds the sentence "Closed items are not included." and the action
  "Include closed items", which sets the status to "Open and closed items" (DEC-F026-01).
- Under the board, one line: "Cancelled commitments are not on the board. Include closed items and use the list to see
  them." (DEC-F026-01).
- "Show as table" opens S-3 with the same filters.
- At 768 px and under the columns stack, each with its heading (F-021's `Board`).

## UI-05 S-3 Board's table (FR-007, FR-009)

- The same items as the board, in the same order: a `SectionTitle` per column with its number in words, then its rows
  (UI-03's row). Paged by 25 (`ListPager`). With `column`, one column only, and the status chip reads "<Column name>
  column".

## UI-06 Keyboard and screen readers (NFR-002; NFR-UX-05)

- Every picker, chip, row, card, column and pager control is reachable by Tab, in reading order, with the visible focus
  ring of the theme.
- On the board, arrow keys move between cards (F-021's `Board`); Enter opens a card that is a link.
- Each column is a labelled region "Open, 6 items"; each owner group is a labelled region named for the owner.
- Type, status, overdue, due soon and sensitivity are each an icon and a word; never colour alone (NFR-UX-03).

## UI-07 States and messages (FR-006, FR-015, FR-016; NFR-UX-09, NFR-UX-10)

| State | What the user sees (words are **Proposal**, DEC-F026-05) |
|---|---|
| Loading | F-013's loading rows |
| Nothing matches (or nothing visible) | "No issues, commitments or risks match these filters." with one action "Clear filters". No number. The same whether nothing exists or nothing is visible (FR-015) |
| A filter dropped (`droppedFilters` ≥ 1) | "One filter could not be applied, so it was left out." (or "2 filters could not be applied, so they were left out."), without naming it (FR-006) |
| Cut short (`complete` false) | "This list may not show everything: there were too many items to read. Add a filter to narrow it." |
| Store busy (429) | F-013's "The hub is busy right now. Try again in a minute." with "Try again" |
| Store down, slow, bad data (503) | F-013's "Something went wrong getting these records. Try again." with "Try again" |
| Access log not written (503 `log_unavailable`) | F-013's `log_unavailable` words |
| Role may not use the view (403) | The shell's own refusal page (F-010): "You do not have access to this page." with "Go to Home" |
| Closed column under the default | "Closed items are not included." + "Include closed items" |

The word "scope" is never shown (FS 9.6).

## UI-08 Pictures (P21; FR-013, Story 3 sc. 8)

Taken from the system started by `npm run start:local`, compared with `design/design-system.md` before G5, each
difference fixed or recorded with its reason.

| Screen | Viewports | Themes | Named states |
|---|---|---|---|
| S-1 list | 1440 × 900, 1024 × 768, 390 × 844 | light, dark, contrast | default for `engagerGeneral` with stakeholder S1; nothing matches; a filter dropped; store busy |
| S-2 board | 1440 × 900, 1024 × 768, 390 × 844 | light, dark, contrast | default (Closed column note); open and closed items; a column with "Show all" (COM-PAGE) |
| S-3 board's table | 1440 × 900 | light | one column (`column=open`) |

The G5 pack holds at least the six pictures FR-013 names: the list and the board at 1440 × 900 in light, dark and
contrast.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/026-accountability-view/spec.md` | G2-approved | `8278dd7878a7` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `design/design-system.md` | Version 2 + theme version 3 | `6f085aed772e` |
| `apps/web/src/shared/records/Board.tsx` | merged F-021 | `3aed660fa010` |
| `apps/web/src/shared/records/PinnedGroups.tsx` | merged F-021 | `9d71d2ff5670` |
