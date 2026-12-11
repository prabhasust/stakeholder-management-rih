# CR-F026-01 — Pinned groups (F-021 shared part): an option to show a group without its number

**Status**: Proposed (G3); decision DEC-F026-02 (product owner). **Owning feature**: F-021 (merged).

## Why
F-026 shows "Overdue" and "Due soon" inside each owner group (FR-004). A number there would be a count of one person's
overdue items, which FR-004 and Q3 forbid ("no count, rank or any other measure of that person"). `PinnedGroups`
always writes the number in its heading: ``{`${group.title} (${group.count})`}`` (**Observed**,
`apps/web/src/shared/records/PinnedGroups.tsx:28`). Its only other user is F-021's `CommitmentsPage.tsx` (**Observed**).

## Change
- `PinnedGroups` takes `showCount?: boolean`, default `true`. With `false`, the heading is the icon and the title only.
- `count` still decides whether a group is drawn (a group with none is not drawn), as today.
- F-021's call is unchanged, so its screens are unchanged.

## Tests
TS-23: F-021's existing `PinnedGroups` and commitments-list tests pass unchanged; a new test shows that with
`showCount={false}` the heading holds no digit, and that a group with count 0 is still not drawn.

## Rollback
Revert with F-026; the prop is removed and F-021 is unaffected.
