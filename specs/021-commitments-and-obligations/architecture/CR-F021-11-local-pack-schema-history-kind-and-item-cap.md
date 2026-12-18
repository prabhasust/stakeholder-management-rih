# CR-F021-11 — Local data pack (F-048): `commitment-history` kind and a larger item cap

**Status**: Proposed (G3), raised under T110. **Owning feature**: F-048 (merged). Same route F-023 took for its
`risk-escalation` and `escalation-event` kinds.

## Why (Observed, `npm test -- tests/contract/local-pack.test.ts`)
- `data/synthetic/hub-records.ts` (T024) writes the history rows of a commitment as kind `commitment-history`; F-048's
  `kind` enum does not list it (7 items refused).
- The schema caps `items` at 2000. The built pack now holds more than that (the first refused index is 2051), because
  F-021's cases, F-023 and F-018 add items. **PROPOSAL:** raise the cap to 3000. The cap is not stated in F-048's
  spec or data model (**Observed**: no match for 2000 there), so no requirement changes.

## Change
`specs/048-local-data-pack-at/contracts/local-pack.schema.json`: add `commitment-history` to the `kind` enum, after
`commitment`; `items.maxItems` from 2000 to 3000. Nothing else.

## Tests
`npm test -- tests/contract/local-pack.test.ts`; the two wrappers (TS-31, T-OFF-01).

## Rollback
Revert with F-021 and regenerate the previous pack.
