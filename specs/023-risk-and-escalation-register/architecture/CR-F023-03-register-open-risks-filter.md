# CR-F023-03 — Stakeholder register (F-014): "Open risks only" on person and organisation pages

**Status**: Approved (plan feedback 1, 7 Dec 2026, coordinator under DLG-001; DEC-F023-05). **Owning feature**: F-014 (merged).
Additive; no contract change.

## Change
- `apps/web/src/features/register/LinkedRecordsSection.tsx` (risks part): an "Open risks only" toggle that keeps rows
  whose `status` is `open` (F-023's value, data-model §2). F-014 FR-003 already hands the "open" filter to F-021 to
  F-024; this is F-023's part.
- `specs/014-stakeholder-register-and-organisation/contracts/register-screens-ui.md`: one line naming the toggle.
- `services/bff/src/register/register-facts.ts:54` is unchanged: it reads `title`, `status`, `modifiedOn` for risks and
  no rating (**Observed**), which FR-018 and FR-022 need.

## Limit
The toggle filters the at most 100 risks the page returns (`LINKED_LIST_LIMIT`, **Observed**); `more: true` keeps its
link to the register, which F-023 makes filterable by owner and role.

## Tests
TS-24 (person and organisation pages: open filter, no rating, band or word "rating").
