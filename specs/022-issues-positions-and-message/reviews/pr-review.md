# Independent review: pr gate

Pass: 8

Blocking findings: 0

Gate state: G3 STALE (plan documents the tasks told the implementer to update) and G4 STALE (`tasks.md`) are expected; a person re-approves them. I relied on the G0 record and did not run the G5 check. This round changed only `nfr-verification-plan.md` (one table row), `tests/system/f022-store-budgets.test.ts` (one number and a comment), `tests/integration/f009-roles.test.ts` (one comment) and the G5 pack (Observed: `git diff --stat`). No access code, answer key or seed changed.

Tests I ran (Observed): `f022-store-budgets`, `record-cursor` and `f009-roles` together: 3 files passed, 20 of 20 tests. Not run by me: the 14-file set, build, lint, type check, security scan, browser specs, smoke set, full `npm test`. The pack says build, lint, type check and scan were not re-run this round; that is honest, and the change is a number, comments and documents.

## Earlier findings (pass 7)

| Earlier finding | State |
|---|---|
| Blocking: `discardOpenDraftUnseen` 11 against budget 4 | **Fixed.** Ruled by DEC-F022-BUDGETS-3 (pr feedback 8). The plan row and the test both say 11, with the comment naming the decision and "the ceiling, any later rise fails". The test passes (Observed). |
| record-cursor fr_009 is a parity check with the key | **Fixed** in pack item 13. |
| f009-roles comment on the first and last refusals | **Fixed**: comment added at `f009-roles.test.ts:58`. Pack item 13. |
| Known load failures listed in the pack | **Fixed**: pack item 14 (coordinator's figures, labelled as the coordinator's observation). |
| OI-F022-CURSOR | Recorded in pack item 15 and the notes. |

## Blocking
None.

## Worth fixing
- DEC-F022-BUDGETS-3 appears only in the feedback file, the plan row, the test and the pack. I found no record of it under `governance/decisions/` (human-owned, so the builder rightly did not write one). The owner or coordinator should record it there, as was done for the earlier rulings, so the plan row cites a decision a person can find.
- Pass 6 items still open and unchanged: the `updatePositionVersion` answer-key entry for ML-202, the weakened "author who is also approver" spec, and T085 pictures not looked at. None changes what gets built this round.
- 11 store calls for a blind discard is high against the original 4; the owner chose to accept it. A later feature could cut the read-back calls.

## Checked and found sound
- The change matches the ruling exactly: `discardOpenDraftUnseen` 4 to 11 in the two named files, nothing else changed in them. No other budget moved.
- The test would fail if the door made one more store call (the assertion is `toBeLessThanOrEqual(11)` on a measured count), so it is a real ceiling.
- The `f009-roles` change is a comment only; the F-009 test change is already named for the shared-code owner.
- No credential-like value, real data, live connector or non-Australian region in the changed lines.
- No human-owned file was changed by the run (`git diff --stat HEAD` for baseline, harness, `AGENTS.md`, `CLAUDE.md`, `.github`: empty).
- The pack reports what ran and what did not, and does not claim a full pass.
