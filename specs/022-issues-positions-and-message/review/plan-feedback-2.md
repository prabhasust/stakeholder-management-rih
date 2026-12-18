# plan gate feedback #2

Plan gate decision for F-022, pass 2 review, product owner (also security lead under WVR-001), 8 Dec 2026. **Not approved.** The ten pass 1 findings are fixed. Fix the one new blocking finding below, apply the "worth fixing" item and decide the open default as written, then return to this gate.

## Blocking
- **B11, the audit design must fit F-006's published schemas.** Take the smallest change to published contracts:
  - **`return` stays internal.** Do not add it to F-006's published `Action` list, `areas.ts` or the my-access reply. Returning a version needs the existing `approve` right and logs as action `approve` with `positionEvent: returned`. Say this in `data-model.md` and the change request.
  - **`positionEvent`**: add the new `detail` key to CR-F022-01 in all three places that close the key list (`packages/canonical-model/schemas/access-log-entry.schema.json`, `specs/006-access-model/contracts/access-bff.openapi.yaml` near line 524, `specs/006-access-model/data-model.md` near line 155), the same way F-019 added `aiOutcome`. Add `access-log-entry.schema.json` to the project structure.
  - **Give one table**: every store call, including refusals, against the `action`, `outcome` and `positionEvent` it writes, and which side writes it. Use only existing `action` values.
  - **The state check `srih_PositionOpenVersionState`** is a read. Say what it writes, using an existing value (for example action `view` with no `positionEvent`). If it writes nothing, change T-AUDIT-01 to match and say why.

## Worth fixing
- Name RS-20 to RS-24 and RS-26 as the condition for lifting the refusal outside simulated mode (`contracts/record-store-delta.md` §4, CR-F022-03). RS-25 is already named.

## Decision on an open default
- **DEC-F022-13: a restarted draft is blank**, numbered 1. Discarded wording is not copied (FR-019: a Discarded version is seen by no one). Update the decision, the data model and the test.

## Before this gate
- Run the contract parse named in the G3 pack §7 and record the result. The pack stays "Needs input" until it passes.
- The E09 review (FR-032, FR-018 against F-028 FR-013) runs before G3. The coordinator arranges it after this revision; the builder does not.
