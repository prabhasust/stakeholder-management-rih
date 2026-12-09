# Contract — commitment screens (UI)

**Status**: Proposal for G3. Source: FR-003, FR-010, FR-012, FR-017 to FR-026, FR-030, FR-031, FR-034, NFR-002; FS 9.2 to
9.8, FS 9.4 S1, S4, S5, S7, S8 @ Functional Specification v1.5; design reference sections 1.2, 1.3, 4, 5;
`design/design-system.md` (version 2, theme version 3, the design reference of constitution P21). Message wording is
**Proposal** (DEC-F021-14), confirmed with G3. Doors: `commitment-bff.openapi.yaml`. Identifiers: `data-model.md`.

## UI-01 Building blocks (FR-030; P3, P21)

Every F-021 screen is built from the shared parts. No screen restyles a shared part, and F-021 invents no local styling.
Tokens are the only source of colour, size and spacing (F-050's lint).

| Screen | Shared pattern (`design/design-system.md`) |
|---|---|
| Every screen and dialog | §8 shared components; §13 rules for every later screen |
| List (S-1), removed list (S-8) | §9 list pattern |
| Commitment page (S-3) | §12.1 record-page pattern |
| Form (S-4) and dialogs (S-5 to S-7) | §12.4 form pattern |
| Home card, hero part and tile (S-9) | §10 Home |

Parts reused (**Observed** in this checkout):

| Part | Where | Use |
|---|---|---|
| `Card` with `KINDS.commitment` (icon `commitments`, word "Commitment") | `apps/web/src/shared/theme-components/Card.tsx` | the type marker on every commitment card, list row and board card (FR-030) |
| `StatusPill` / `StatusChip` | `apps/web/src/shared/components/StatusPill.tsx`, `status-tones.ts` | tones `open` and `in-progress` → steady, `overdue` → overdue, `done` → good. **Proposal**: `cancelled` → steady with its own icon and the word "Cancelled" (a value added to `status-tones.ts`) |
| `OVERDUE_WORD`, `DUE_SOON_WORD` | `apps/web/src/shared/design-messages.ts` | the words "Overdue" and "Due soon" |
| `SensitivityBadge` | `apps/web/src/shared/components/SensitivityBadge.tsx` | Sensitive and "Ministerial – restricted" |
| `Avatar` (initials) | `apps/web/src/shared/components/Avatar.tsx` | owner on board cards and rows |
| `ListPager` | `apps/web/src/shared/records/ListPager.tsx` | list and removed list paging (25 a page, F-013) |
| `CountTiles` (`status` overdue / due-soon) | `apps/web/src/shared/records/CountTiles.tsx` | the two pinned-group counts above the list |
| `OwnerPicker` (internal people via F-014 `listStakeholders`) | `apps/web/src/features/register/OwnerPicker.tsx` | owner, consulted and informed pickers |
| `registerHomeCard({row: "due-soon"})` | `apps/web/src/shared/records/home-card-registry.ts` | S-9 "Due soon" card |
| Home tile `check-commitments` | `apps/web/src/features/shell/components/pages/HomeTiles.tsx` | shown once the `my-commitments` page is registered |
| `registerEntryKindDisplay("commitment", …)` | `apps/web/src/shared/timeline/entry-kind-display.ts` | the timeline entry |
| `registerTimelineQuickAction({key: "new-commitment"})`, `registerFollowUpPlace({place: "add-commitment"})` | `apps/web/src/shared/timeline/timeline-place.ts` | FR-003 |
| `registerQuickCreate({label: "Commitment"})` | as F-023's `risk-registrations.tsx` | "New commitment" in the shell's quick create |

**New shared web parts, named for later features** (none exists today, **Observed**):

| Part | Job |
|---|---|
| `apps/web/src/shared/records/Board.tsx` | Columns of cards with a heading and count, each card a `Card`; drag by pointer; a "Move to…" menu button on every card the user may move; keyboard handling (UI-05); "Show all <n> in the table" link per column |
| `apps/web/src/shared/records/PinnedGroups.tsx` | The "Overdue" and "Due soon" headed groups above the rest of a list, each group in due-date order |
| `apps/web/src/shared/records/WorkRecordHighlights.tsx` | The work-record highlights panel: four facts, one primary action, the sensitivity badge |

The web feature folder is `apps/web/src/features/commitments/`. Pages register through
`registerFeaturePage("my-commitments", { ownsSubPaths: true, render })` (F-010 mechanism, unchanged).

## UI-02 Screens

| Screen | Path | Door(s) | Layout and rules |
|---|---|---|---|
| S-1 List | `/my-commitments` | `listCommitments` | Heading "Commitments (n)" with `total`. `CountTiles` for overdue and due soon from `groupTotals`. "Overdue" group, then "Due soon" group (`PinnedGroups`), then the rest in the chosen sort (`due-date`, `title`). Row: type marker, title (link to S-3), made by ("Client" / "Stakeholder"), owner (avatar + name), due date, status pill, the overdue icon and word when `dueState = overdue`, the sensitivity badge when not General. Filter bar: owner (`OwnerPicker`), status (Open default; "Include closed" = `all`; Done; Cancelled), Overdue, Due soon, made by, due from and to, role, keyword (title only). The active filters in words above the rows. "Show as board" toggle. "New commitment" button only when the user may create. `complete: false` → M-15 |
| S-2 Board | `/my-commitments/board` | `getCommitmentBoard`, `changeCommitmentStatus` | Four columns in order Open, In progress, Overdue, Done (`Board`). Heading per column: word and `total`. Card: type marker, title, owner's initials avatar and name, due date, status pill. Up to 25 cards per column; when `total` is more: link "Show all <n> in the table" → S-1 with `column=<column>`. Cancelled commitments are on no column. Same filter bar as S-1 (without status and sort). "Show as table" → S-1 with the same filters. Moves: UI-05 |
| S-3 Commitment page | `/my-commitments/<id>` | `getCommitment` | Header `WorkRecordHighlights`: title with type marker; four facts: Due date, Status (pill; plus "Overdue" icon and word when overdue), Owner, "Made to" (UI-03); one primary action (Close when open and `mayChangeStatus`; Reopen when closed and allowed; else Edit); sensitivity badge when not General. Sections: Details (title, made by, description, due date, status, closure note, closed by and on), People (Owner; Consulted; Informed; Linked people with role chips and link dates), Source interaction (link to the interaction, or the section says "None recorded."), History (due date, owner and status changes, newest first, each with who, when, earlier and new value and the closure note given). Headings carry the counts the door returned: "Linked people (n)", "History (n)"; no other number. Secondary actions shown by `actions`: Edit, Change owner, Consulted and informed, Link a person, End link, Start / Move to…, Cancel, Soft delete, Archive, Restore |
| S-4 Form | `/my-commitments/new`, `/my-commitments/<id>/edit` | `createCommitment`, `updateCommitment` | One column under 768 px. Fields: Title (required, 200), Made by (Client / Stakeholder, required), Description (optional, 4,000), Owner (`OwnerPicker`, required; starts at the signed-in user when they may own it), Due date (required), Status (Open default, or In progress; create only), Team ("Network" or "Retail-facing", F-014's `TEAM_CHOICES`; sent as `scope`; create only) and Sensitivity (starts at General; create only), Consulted and Informed (multi-pick, optional), Linked people (person + role, optional), Source interaction (read only when opened from an interaction). Opened from an interaction (FR-003): source set, each person of the interaction listed with the role they held there, each removable before saving. Required markers in words. Errors beside the field and in a summary at the top |
| S-5 Close dialog | on S-3 and on a board move to Done | `changeCommitmentStatus` (`done`) | "Closure note" (required, 4,000). Save is refused in the dialog with M-05 when empty; nothing is sent |
| S-6 Cancel dialog | on S-3 | `changeCommitmentStatus` (`cancelled`) | "Reason for cancelling" (required, 4,000), kept as the closure note. Empty → M-06 |
| S-7 Owner dialog; Consulted and informed dialog | on S-3 | `changeCommitmentOwner`; `changeConsultedAndInformed` | Owner: `OwnerPicker`, M-03 on `owner_cannot_own`. Consulted and informed: two multi-picks that replace the current lists; M-04 on `name_not_allowed` names the list, never the person |
| S-8 Removed list | `/my-commitments/removed` | `listRemovedCommitments`, `restoreCommitment` | Shown in the page menu only to a user holding a removal right. Rows: title, due date, "Soft deleted" or "Archived" (icon + word), removed on; "Restore" per row. Empty: "No removed commitments." |
| S-9 Home | Home | `getMyCommitmentsSummary` | **Hero part**: "<n> commitments due this week" ("1 commitment due this week") from `dueThisWeek`; no commitment part when 0 or `mayOpenList` is false (hero registry: CR-F021-05). **"Due soon" card** (row `due-soon`): up to 5 `dueSoon` rows, overdue first, each with title, due date, status word ("Overdue" or "Due soon") and type marker; link "Open commitments"; empty state "Commitments due in the next 7 days will appear here." with no count. **Tile** "Check commitments": shown when the role may open the list (F-051 rule) |

Additions to other features' screens:

| Where | Change | Door |
|---|---|---|
| Person and organisation pages, commitments list (`LinkedRecordsSection`) | each row: title, status pill, due date, and the overdue icon and word when overdue; "Open commitments only" toggle (Open and In progress) (CR-F021-03) | F-014's register door with `dueState` added (CR-F021-03) |
| Person and organisation pages | "Commitments" tab, filled with the open commitments of the person or the organisation's people; "Next steps" quick link opens it (CR-F021-03) | F-014's register door, as above. **Assumption**: no `person` filter is added to `listCommitments`; the tab reads the same linked list as the commitments section |
| Timeline | commitment entry: commitment icon, title (link to S-3), due date, people with role chips, status pill; "Overdue" icon and word under "Upcoming and overdue"; Done entries under "History" by `closedOn` | F-016 `getTimeline` with the `commitment` kind |
| Interaction page | "Add commitment" (follow-up place) | opens S-4 pre-linked |
| Timeline block | "New commitment" quick action | opens S-4 with the subject person linked |

## UI-03 Showing values (FR-012, FR-024, FR-030; FS 9.2, 9.5, 9.6)

- Status, overdue, due soon, removal and sensitivity each show an icon and a word, never colour alone. Overdue uses
  `color.alert.overdue` with the overdue icon and `OVERDUE_WORD` in every view of FR-012. A commitment due today is "Due
  soon", never "Overdue".
- Dates read like "27 Nov 2026", in Canberra time (F-013 date formatter).
- "Made to" (`madeTo`): `named` → the person's name, plus "and <n> more" when `more` > 0; `hidden` → the lock icon and
  "Hidden"; `none` → "None recorded".
- Masked description or closure note: F-050 `MaskedValue` with its words. Empty description: "None yet."
- A consulted, informed or linked person the viewer may not see is not shown at all, never as "Hidden" (TB-W3 rule).
- The word "scope" never appears. Team values show as "Network" and "Retail-facing".
- No colour, size or spacing literal in any F-021 file (SC-011).

## UI-04 States every screen draws (P21 named states)

| State | Where | What is shown |
|---|---|---|
| Loading | S-1, S-2, S-3, S-8, S-9 | F-013 loading message; no numbers |
| Empty | S-1: "No commitments yet." with "New commitment" when allowed; S-2: each empty column says "None"; S-8 as UI-02; S-9 card empty state | no count of hidden records |
| No match | S-1, S-2 with filters | "No commitments match these filters." + "Clear all filters" |
| Error | every screen | M-17 / M-18 / M-19 words with "Try again" |
| Masked field | S-3 Details and History | `MaskedValue` |
| Removed | S-3 when `removal` set | banner "This commitment was soft deleted." / "This commitment was archived." with Restore when `mayRestore` |
| Hidden "Made to" | S-3 | lock icon + "Hidden" |
| Overdue | S-1, S-2, S-3, S-9, register lists, timeline | overdue colour, icon and "Overdue" |
| Closed | S-3 | status pill Done or Cancelled, closure note, closed by and on |

## UI-05 Keyboard, board moves and responsive (FR-020, NFR-002; FS 9.7)

- Every action by keyboard with a visible focus indicator. Dialogs trap focus and return it to the control that opened
  them.
- Board: each card is focusable; arrow keys move between cards in a column and between columns; each card the user may
  move has a "Move to…" menu button listing `actions.moveTargets` (Open, In progress, Done) minus its current status.
  The Overdue column is never a target, by pointer or menu. A card the user may not move has no menu and cannot be
  dragged. Moving to Done opens S-5 first; nothing is sent without a note. An overdue card moved to In progress stays
  in the Overdue column with an "In progress" pill. After a move, focus stays on the moved card. A 412 → M-16 and the
  board reloads so the card shows its current column.
- Widths: 1200 px and over: full shell; 768 to 1199 px: navigation collapses to icons; under 768 px: bottom bar, forms
  in one column, board columns stacked one under another, each with its heading and count.

## UI-06 Messages (plain English; what happened and what to do next; FR-034)

| Id | When (reason, `data-model.md` §5) | Words (Proposal) |
|---|---|---|
| M-01 | `required` | "Enter a {field}." |
| M-02 | `not_on_list` (made by, status, including "Overdue") | "Choose a {field} from the list." |
| M-03 | `owner_cannot_own` | "This person can't own this commitment. The owner must be able to open it and update commitments — an engager, an S&E lead or a data steward." |
| M-04 | `name_not_allowed` | "One of the people in {field} can't be named. Only hub users who can open this commitment can be consulted or informed." |
| M-05 | `closure_note_required` | "Add a closure note to say what was done." |
| M-06 | `cancel_reason_required` | "Add a reason for cancelling." |
| M-07 | `commitment_removed` | "This commitment was removed, so it can't be changed. Restore it first." |
| M-08 | `not_on_this_commitment`, or the commitment is gone (404) | F-013's not-found words, with Reload |
| M-09 | `record_not_found` (person or interaction) | "We can't find that record. Choose another." (same for hidden and missing) |
| M-10 | `wrong_side_role` | "That role doesn't fit this person. Choose a {side} role." |
| M-11 | `retired_value` | "That {field} is no longer in use. Choose another." |
| M-12 | `source_not_openable` | "That interaction can't be used as the source. Choose another or leave it empty." |
| M-13 | `bad_date` | "Enter the {field} as a date, for example 27 Nov 2026." |
| M-14 | `already_removed` / `not_removed` | "This commitment has already changed. Reload the page." |
| M-15 | `complete: false` on S-1 or S-2 | "This may not show every matching commitment. Add a filter to narrow it." |
| M-16 | 412 conflict | F-013's "Someone changed this first. Nothing was changed." + Reload |
| M-17 | 503 `unavailable` on a read | F-013's "Something went wrong getting these records. Try again." |
| M-18 | 429 `throttled` | F-013's "The hub is busy right now…" with the wait from `Retry-After`; input kept |
| M-19 | 503 `outcome_unknown` | F-013's "The hub could not confirm the change." + "Open the record again…"; input kept |
| M-20 | 503 `unavailable` or `log_unavailable` on a write | F-013's save-failed words; input kept, nothing half saved |
| M-21 | 403 `not_allowed` (other), including `never_deleted` | F-013's "You can't do this." with the action named; for delete: "Commitments can't be deleted. An S&E lead can soft delete one, or a data steward can archive it." |
| M-22 | 413 `payload_too_large`; text over its limit before sending | "The {field} can be up to {n} characters. Shorten it." (said before anything is sent; what was typed is kept) |
| M-23 | success: closed / cancelled / reopened / moved | "Marked as Done." / "Cancelled." / "Reopened." / "Moved to {column}." |

TS-32 checks that every reason of `data-model.md` §5 maps to exactly one message.

## UI-07 Pictures for P21 (TS-35)

Taken from the system started by `npm run start:local`, in simulated mode, and compared side by side with
`design/design-system.md`. Every difference is fixed or recorded as a decision with its reason.

| Screen | Viewports | Themes | Named states |
|---|---|---|---|
| S-1 List | 1440 × 900, 1024 × 768, 390 × 844 | light, dark, contrast | loaded with both pinned groups, empty, no match, error, `complete: false` |
| S-2 Board | same | light, dark, contrast | loaded, a column over 25 ("Show all"), "Move to…" menu open, empty column |
| S-3 Page | same | light, dark, contrast | open overdue, closed (Done), removed, masked description, "Made to" hidden, "Made to" none |
| S-4 Form | same | light | new, from an interaction (pre-linked), errors shown |
| S-5, S-6, S-7 Dialogs | 1440 × 900, 390 × 844 | light | open, refused |
| S-8 Removed list | 1440 × 900, 390 × 844 | light | loaded, empty |
| S-9 Home | 1440 × 900, 390 × 844 | light | with count and items, empty |
| Person page additions, timeline entry | 1440 × 900, 390 × 844 | light | overdue entry, open-only toggle on |

A check is never moved to another size, theme or state to pass; a case that cannot be met is recorded for G5.

## UI-08 Not built (FR-022; Q4 confirmed at G2)

- No saved-views menu: the place is kept in the list header, unshown, until F-027 fills it.
- No quick-view drawer and no inline cell editing: opening a commitment opens S-3.
- No reminder schedule screen (F-034) and no reminder delivery (F-032).
- No "Needs attention" or "Recent changes" Home rows (A-08).

## Sources used

As `plan.md` "Sources used".
