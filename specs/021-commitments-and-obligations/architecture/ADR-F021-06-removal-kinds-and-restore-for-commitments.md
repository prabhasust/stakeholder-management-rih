# ADR-F021-06 — Soft delete, archive and restore for commitments, as F-016 does for interactions

**Status**: Proposed (G3). **Owner**: architect; product owner as F-006 owner. **Source**: FR-011; Story 3 sc. 6; FS
2.2, BRU-10; F-016 FR-035 and ADR-F016-05 (reused); research R-08.

## Context
FR-011 needs three things:
- an S&E Lead may soft delete a commitment in their scope;
- a Data Steward may archive a commitment in their scope;
- the role that removed a commitment may restore it.

What exists today (**Observed**):
- **Restore**: only an interaction can be restored (RS-12 in `mocks/record-store/SPEC.md:33`; `port.ts:235-236`;
  `mapping.ts:400-401`).
- **Removal kind**: a commitment has no `removal` field.
- **Rights**: the removal rights decide the kind only on interactions; on any other table they always pass
  (`packages/access-model/decide-action.ts:116-124`). An S&E Lead could therefore archive a commitment, and a Data
  Steward could soft delete one.

F-023 chose "archive only, no restore" for risks (DEC-F023-04). FR-011 does not allow that for commitments.

## Decision
Reuse F-016's pattern, with the same meaning:
- **New field** `commitment.removal` (`archived` | `soft-deleted` | null), written together with `state: archived`
  (CR-F021-01 A).
- **Restore**: RS-12 and `restoreBody` also accept `srih_commitment` (CR-F021-01 D).
- **Rights**: `removalAllowed` decides `srih_commitment` as it decides interactions (CR-F021-02 A).
- **Hard delete**: `deleteCommitment` always answers 403 `never_deleted`.

## Consequences
- A removed commitment keeps its links, associations and history.
- Until it is restored, it leaves every list, board, count, Home card, timeline and reminder.
- Interactions behave as before.

## Alternatives
- **F-023's one archive action with no restore**: breaks FR-011.
- **A status value "removed"**: mixes the lifecycle with removal, and the status is needed again after a restore.
