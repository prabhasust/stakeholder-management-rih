# ADR-F022-03 — "Change in progress" and the S&E Lead's blind discard as store actions called as the user

**Status**: Proposed (G3). **Owner**: architect; security lead consulted. **Source**: FR-033, FR-034; Story 4 sc. 5 to 7; constitution P6; research R-03.

## Context
A user with the update right who cannot see an open version must be told only "This position has a change in progress.
Ask the position owner." (FR-033), and an S&E Lead may discard an open Draft without seeing it (FR-034). Reading as
that user cannot find the hidden row (ADR-F022-02). P6 forbids a service identity reading or writing business records.
F-006 already uses a store action bound to a record and called as the user for scope changes (**Observed**:
`changeScopeAndSensitivity`, `mocks/record-store/scope-change.ts`).

## Decision
Two bound actions on `srih_position`, called as the user through a new `PositionStorePort`:
`srih_PositionOpenVersionState` returns `{open, visibleToCaller, openStatus?}` and no content; `srih_DiscardOpenDraft`
discards the open **Draft** for an S&E Lead holding the position's scope and clearance and refuses an In review one.
The store also refuses any change to the position by a caller outside the open version's audience (RS-23), so the
backend's check is not the only one.

## Options
1. **Bound actions as the user (chosen)**: the reuse of F-006's pattern; no new identity; no text leaves the store.
2. A count by F-006's count-only service identity plus a service write for the discard: the write breaks P6.
3. Show the S&E Lead the draft: breaks BRU-03.

## Consequences
The real store needs a custom API with a synchronous plug-in (**[Confirm]**, DEC-F022-05); until confirmed the
connector refuses both outside simulated mode and the doors answer 503. Needs CR-F022-03.
