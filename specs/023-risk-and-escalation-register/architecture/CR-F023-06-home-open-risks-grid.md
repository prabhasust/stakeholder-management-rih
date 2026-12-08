# CR-F023-06 — Home (F-051): the "Open risks" grid is the full 5 × 5

**Status**: Proposed (decided by pr feedback 1, coordinator under DLG-001; a person confirms at G5). **Owning feature**:
F-051 (merged). No backend contract, store or access change.

## Why
FR-031 asks for the full 5 × 5 matrix. F-051's registry accepted only a 3 × 3 grid with low, medium and high words, and
asked for trust facts, which a reply of counts does not have.

## Change
- `apps/web/src/shared/records/home-card-registry.ts`: `HomeRiskGrid` is 25 cells (count, band word, tone), a link in
  the hub and notes. No trust facts.
- `apps/web/src/features/shell/components/pages/HomeRowCards.tsx` and `home.css`: draw the 5 × 5 grid, its link and
  notes, with tokens only.
- `HomeBoard.tsx` calls F-023's `useOpenRisksCard()`, which registers the card there rather than at the shell's start,
  so the first load stays inside F-010's size budget.
- F-051's `data-model.md` §2.2 and `contracts/families-ui.md` say the same.

## Reviewer note
The card shows no trust strip. The risk matrix door sends no source or "as at" facts (a risk has no source system), and
none are made up.

## Tests
TS-39. F-051's two tests of the 3 × 3 grid are replaced by tests of the 5 × 5 one; one of them dropped a grid with no
trust facts, a rule this change removes.

## Rollback
Revert F-023; Home keeps F-051's empty "Open risks" note.
