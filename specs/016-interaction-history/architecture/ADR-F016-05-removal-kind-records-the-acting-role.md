# ADR-F016-05 — Archive and soft delete as one removed state with its kind; restore by the same right

**Status**: Proposed (schema change: CR-F016-01 part B; rights: CR-F016-02 part B). **Source**: FR-035; FS 2.2; BRU-10;
NFR-DAT-01; G2 conditions 1 and 2.

## Context
FS 2.2 gives "Soft delete" to SRIH S&E Lead and "Archive" to SRIH Data Steward; BRU-10 says records are archived,
never deleted. F-006's `delete` action means archive and both roles hold it in scope; CON-08 has no restore and the
mock refuses one (RS-12). G2 asks how the acting role is recorded and what happens when that person changes role.

## Decision
- Both actions set `state = archived` (every existing list already leaves archived rows out) and a new optional field
  `removal` = `archived` | `soft-deleted`.
- **The kind is the record of the acting role**: each kind belongs to exactly one role's right (FS 2.2). Who and when
  are in the change history. No separate "role" field.
- Rights in F-006's one matrix: `delete` on `interaction` with grant condition `soft-delete` (held by `se_lead`) or
  `archive` (held by `data_steward`), in scope. **Restore** is decided with the condition equal to the record's
  `removal`. No F-016 code tests a role name.
- **A person who changes role** no longer holds the right and cannot restore; any current holder of that right whose
  scope covers the interaction can.
- CON-08 `restoreRecord` for `interaction` only; RS-12 keeps refusing every other restore. Restore list
  `listRemovedInteractions` for holders of the kind's right, a new ring-fence surface.

## Options considered
1. A `removedByRole` field — a second record of what the kind already fixes. Rejected.
2. Restore only by the person who removed it — contradicts "the role", and strands records when people move. Rejected.
3. Two `state` values (`archived`, `soft-deleted`) — changes the common `statecode` every table shares. Rejected.

## Consequences
Other tables keep "archived is final". F-014's stakeholder archive is unchanged (its `delete` grant has no condition).
