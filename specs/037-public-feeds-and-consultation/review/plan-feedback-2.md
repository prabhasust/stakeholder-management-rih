# plan gate feedback #2

Plan gate decision for F-037, pass 2 review, product owner, 8 Dec 2026. **Not approved.** The four pass 1 findings are fixed. Fix the one new blocking finding as below, apply the "worth fixing" items, then return to this gate.

## Blocking
- **B5, sample identifiers the scenario engine refuses: leave F-043 unchanged.** Do not widen F-043's merged contracts. Give the four new kinds `PACK-ITEM-` identifiers in a range the simulation cast does not use, and say which range and how you checked it is unused. Rewrite the F-037 contracts, `data-model.md` §2 "Fixed identifiers", both mock specifications' "Scenario engine intake", DEC-F037-12 and CR-F037-03 to match. Add a test that a step naming one of the new items validates, plays and is logged. Confirm `tests/integration/samples.test.ts` and `scenario-engine-repeat.test.ts` still pass with no change to F-043's files. Record this in `review/impact.md`.

## Worth fixing (both accepted)
- **G2 conditions.** Quote the whole G2 sentence. OI-02 and OI-04 are conditions on this gate. Until the product owner, catalogue owner and compliance owner answer them, the plan keeps the most restrictive reading for both and relies on neither. Put both in the G3 pack as questions for the approver, each with the restrictive default stated.
- **Lint.** Run the Spectral lint named in the G3 pack §7, and the OpenAPI parse, and record both results in the pack. The pack stays "Needs input" until they pass.

## Tests (WVR-E2E-01)
This round is planning only and runs no test suites.
