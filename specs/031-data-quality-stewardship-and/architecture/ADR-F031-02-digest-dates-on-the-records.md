# ADR-F031-02 — The digest reads three dates held on the records, never the change history

**Status**: Proposed (architect; the compliance owner decided the reading scope, FB2-B6, confirmed at G2). **Date**:
2026-12-15. **Feature**: F-031. **Resolves**: spec OI-09, A-16.

## Context

FR-017 and Q8 (FB2-B6): the digest must not read the change history (class `security`). It reads, at each record's own
class, when an interaction was **confirmed**, when the record was last **changed** and when it was last
**recertified**. `modifiedOn` exists on every table (**Observed**); no confirmed-on or last-recertified field exists.

## Decision

- `interaction.confirmedOn` (date-time, `general`, read-only to users): set by the backend in the same write that sets
  `status = confirmed`, on every path (CR-F031-06): F-016's `confirmInteractionDoor` and F-016/F-018's
  `confirmedInteractionWrites` (a create already confirmed, capture confirm). Never changed afterwards.
- `lastRecertifiedOn` (date-time) on person (`general-personal`), organisation and position (`general`): set only by
  `recertifyRecord`, in the same write as the new `nextReviewDate`.
- `modifiedOn` is used as it is. **A-16 for the mock: Observed** (`mocks/record-store/store.ts` sets `modifiedon` on
  every create and change of the row, and on no other row). For Dataverse: **Inferred** from the platform's system
  columns; a person confirms in sandbox (OI-F031-05). The digest uses `modifiedOn` only on external people and
  organisations, only for the **changed** kind.

## Consequences

- A confirmed interaction made before this change has no `confirmedOn` and is never "new"; the pack is regenerated
  with the field.
- An edit to a hidden field on the same row moves `modifiedOn`, so the digest shows **changed** with no field name and
  no value (spec OI-09, the owner's noted consequence).
- Three schema additions need this ADR and CR-F031-02 part B.

## Alternatives rejected

`occurredAt` (FB1-B5); the interaction's `modifiedOn` (moves on later edits); the change history (Q8).
