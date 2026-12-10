# ADR-F026-03 — One status filter, two layouts, and the board's rules for closed and cancelled items

**Status**: Proposed (G3); the product owner decides as DEC-F026-01. **Owner**: architect. **Feature**: F-026.

## Context
The G2 record carries four points to the plan ("worth fixing" 1 to 4 of the spec review): the status filter against
the board columns; whether the Closed column is filled by default; the two meanings of "Open"; and the Closed column's
"Show all" link. The answer key needs one answer for each.

## Decision
1. One parameter, `status`: `all-open` (default), `open`, `in-progress`, `overdue`, `due-soon`, `closed`, `all`
   (data-model §5). `open`, `in-progress` and `overdue` are exactly the board columns. The state "open" of FR-002 is
   `all-open`, worded "All open items"; the bare word "Open" means the column only.
2. The board applies the same `status` as the list. Under `all-open`, the Closed column is shown empty, with "Closed
   items are not included." and the action "Include closed items".
3. A Cancelled commitment is listed only in the owner list (`arrange=owner`) under `closed` or `all`. It is never on
   the board or in the board's table, and the board says so in one line.
4. Two layouts from one door: `arrange=owner` (FR-004 order) and `arrange=column` (board order). "Show as table" opens
   `arrange=column`, so it shows the board's items in the board's order (FR-007).
5. `column` is accepted only with `arrange=column`; with it, `status` is not applied, so "Show all <n> in the table" on
   the Closed column shows the closed items (as F-021: "with column, status is ignored").

## Consequences
- Every filter value is a set the answer key can list (TS-07, TS-09).
- The board and the owner list differ in one stated way (Cancelled), shown to the user in words.

## Alternatives considered
1. A separate `includeClosed` switch: two parameters that can contradict each other (rejected).
2. A Closed column filled by default: the board would not apply the list's default filter, against Story 3 sc. 3
   (rejected).
3. "Show as table" opens the owner list: a different order from the board, against FR-007 (rejected).

## Sources
G2 record (2026-12-10) notes; `reviews/spec-review.md` items 1 to 4; spec FR-002, FR-005, FR-007, FR-009, Story 3
sc. 3 and 4; F-021 contract `ColumnFilter`; research R-03, R-04.
