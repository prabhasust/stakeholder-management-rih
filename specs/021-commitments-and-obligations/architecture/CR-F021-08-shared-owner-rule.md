# CR-F021-08 — Risk register (F-023): the owner rule moves to one shared module

**Status**: Proposed (G3); decision DEC-F021-02 (architect). **Owning feature**: F-023 (merged). No change in
behaviour.

## Why
FR-005 applies the owner rule of F-014 FR-015 and F-023 FR-007 to commitments: the named owner must be able to open
the record and, as its owner, change it. F-023 defines the rule as `mayOwnRisk(named, facts)`, which is
`decideAction(view) && decideAction(edit)` (**Observed** `services/bff/src/risks/risk-owner.ts:6`, used at
`services/bff/src/api/risk-write-doors.ts:9,20`).

The body has nothing to do with risks. Copying it would be a second definition, which breaks constitution P3.

## Change
- The rule moves to `services/bff/src/access/may-own.ts` as `mayOwnRecord(named, facts)`, with a doc comment stating
  the rule.
- `risk-write-doors.ts` calls `mayOwnRecord`, and `risk-owner.ts` is removed.
- F-021's `commitments/commitment-owner.ts` calls the same function with the commitment's facts and the proposed
  `responsiblePerson`.
- The refusal reason stays `owner_cannot_own`, spelled the same way for both.

## Tests
TS-09: commitment owners. TS-38: F-023's owner tests pass unchanged.

## Rollback
Revert with F-021. `risk-owner.ts` returns.
