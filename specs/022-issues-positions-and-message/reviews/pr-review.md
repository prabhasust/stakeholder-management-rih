# Independent review: pr gate

Pass: 7

Blocking findings: 1

Gate state: G3 STALE (plan documents the tasks told the implementer to update) and G4 STALE (`tasks.md`) are expected; a person re-approves them. I relied on the G0 record and did not run the G5 check. This round changed tests `record-cursor`, `f009-roles`, `f022-store-budgets`, the budget table in `nfr-verification-plan.md`, the notes and the pack; no access code (Observed: `git diff HEAD --stat`).

Tests I ran (Observed): `record-cursor`, `f009-roles`, `f022-store-budgets` together: 2 files passed, 1 failed; 19 of 20 tests passed. The failure is `f022-store-budgets.test.ts:128`, `discardOpenDraftUnseen: expected 11 to be less than or equal to 4`. Not run by me: the 14-file set, build, lint, type check, security scan, browser specs, smoke set, full `npm test`.

## Earlier findings (pass 6)

| Earlier finding | State |
|---|---|
| record-cursor fr_009 red | **Fixed** by DEC-F022-15. Passes (Observed). Every id it expects 404 for is chosen by the answer key's `userSeesRecord` with the kept scope. |
| f009-roles ROLE-02 | **Fixed** by DEC-F022-16. Passes (Observed). It now covers the named approver allowed and a non-approver role holder `not_allowed`. |
| Six store budgets | **Fixed** by DEC-F022-BUDGETS-2. The plan table and the test carry the six numbers as ruled. The position-door test passes (Observed). |

## Blocking
- `tests/system/f022-store-budgets.test.ts:128` (nfr_001 createIssue, updateIssue and the blind discard): red. `discardOpenDraftUnseen` measures 11 against a budget of 4 (`nfr-verification-plan.md`, row `discardOpenDraftUnseen`). Past rounds never reached this line because the test stopped at `updateIssue`. NFR-001 / SC-010 is unmet for this door and the test fails at a gate. The builder rightly did not raise it, since the rulings named only six budgets. Fix: the owner or tech lead rules either to raise `discardOpenDraftUnseen` to 11 with a recorded decision (as DEC-F022-BUDGETS-2 did), or to have the builder cut the read-back calls. The pack lists it as item 12 and needs the ruling.

## Worth fixing
- `tests/system/record-cursor.test.ts` fr_009: the 404 ids come from the same `userSeesRecord` rule as the answer key, and only the first ten are opened. The test is a parity check with the key, not an independent proof of scope. Ruled by DEC-F022-15; note it in the pack. `splice(10)` is a request-limit workaround and is commented.
- `tests/integration/f009-roles.test.ts`: the first and last `approve(..., user)` assertions return `not_allowed` for lacking the role, so they do not exercise the named-approver rule. The new `someoneElse` assertion does. This is fine, but the comment could say so.
- Pass 6 items unchanged: the pack should list interaction-every-surface, accountability-list and role-lens-faults as known load failures, with the coordinator's laptop re-run as the source. I did not reproduce that. The `updatePositionVersion` key entry for ML-202, the weakened "author who is also approver" spec and T085 pictures not looked at also remain.
- Open item OI-F022-CURSOR is recorded in the notes and the pack, as ruled.

## Checked and found sound
- No access code, answer key or seed changed this round; the diff covers tests, the plan table and documents only.
- The six budgets in the test and the plan table match the ruling's numbers exactly. No other budget changed.
- The F-009 test change is named in the notes' "How to read this change" for the shared-code owner.
- No credential-like value, real data, live connector or non-Australian region appears in the changed lines; `someoneElse` is a synthetic id.
- The notes report the failing test honestly instead of claiming a pass.
