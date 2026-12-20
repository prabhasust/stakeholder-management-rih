# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Scope: `tasks.md` (revised after tasks feedback 1) and `analysis.md`, against `spec.md`, `plan.md` and `test-strategy.md`, using E05 and the tasks items of `prompts/author-self-check.md`. I relied on **Observed** `check_gate.py --feature 039 --gate G3` printing `GATE CHECK PASSED` (WVR-001 note). I did not run the G4 check or any tests (read-only review).

## Earlier findings (pass 1)

| Finding | Status | Evidence |
|---|---|---|
| Blocking: T001/T003 guard red from T001 to T036 | **Fixed** | T001 now runs first. It lists the two vendor slices in `EXCLUDED_CONTRACTS` and `f039-bff.openapi.yaml` in `SERVED_CONTRACTS`. It adds 501 stubs with `F039_DOORS_NOT_BUILT` and a test that fails if a built door stays listed. "Done means `npm test` fully green after T001". T003 now says the base check is made "with T001's listing in place". **Observed**: the files and patterns it names exist (`scripts/local-system/served-contracts.ts`, `tests/system/door-inventory.test.ts` with its 501 allowance, `tests/support/*-doors.ts`). T036 and T048 shrink the list. |
| T021/T023 no-sensitivity run-time case | Fixed | Both now carry the case: most restrictive level, only the responsible person gets the item. |
| T032 token expiry mid-read | Fixed | Expiry on page 2 gives `not_signed_in`, no mock call after page 1, and page 1 is not presented as complete. |
| T035 zero-visibility user | Fixed | T018 names the user in the key. T035 expects 200 with an empty list from the answer key. |
| T044/T047 `bad_request` and `bad_data` | Fixed | T047 holds one mapping table. T044 asserts both the HTTP form and the connector category. |
| T035 test client in place of the web app | Fixed | Stated as a PROPOSAL, recorded under "Hand-offs". The approver accepts it by approving G4. |
| T049 token per door | Fixed | `power-app` on app actions, `web-app` on Dynamics routes, and one refusal each way. |
| T049, T051, T054 tests-first | Fixed | Each names one mutation, run once, seen failing, then reverted. |
| T060/T064 SIM §13 hand-off and regression-guard list | Fixed | Both are present. |
| `analysis.md` points | Fixed | One critical count (0), stated consistently. H1 is shown as resolved. The "Resolution after tasks feedback 1" table is accurate. The `tasks.md` hash it cites (`6fcf385b0069`) is **Observed** to match the file. The `spec.md` and `plan.md` hashes also match. |

## Blocking
None.

## Worth fixing
- `tasks.md` T036 and T049: T036 says to "register the routes for the probe's plan", and T049 then registers the same doors for the probe. State which task owns the registration, so the T-PROBE-01 "missing before this task" step is meaningful. This does not change what gets built.
- `tasks.md` T001 is a large task: five edits across four files, plus the allowance and the stubs. It is one commit. It is acceptable because the green-from-the-start rule needs it, but the implementer should keep the "How to read this change" note clear about it.
- `tasks.md` T002 is marked `[P]` while Phase 1 says "in order T001, T002, T003". Drop the `[P]` or leave it. It is harmless, because T001 is first in the listed order.

## Checked and found sound
- Coverage: the table lists every FR-001 to FR-035, the NFRs and SC-001 to SC-008, each with a build task and a test task. **Observed** `check_traceability.py` passed in the analysis. NFR-INT-11 is a review item and NFR-INT-12 is out of scope.
- E05 checks 1 and 3: tests assert caller-visible values (503, 30 of 30 handed on, empty list, mock request-log counts, canary phrases absent). Answer-key tests fail on 0 cases run.
- E05 check 4: the grant and the refusal are both tested (T035 U1/U2, T043 CALLER-01 to 07, T045 role refusals, T049 both directions).
- E05 check 5: each connector has contract tests, faults (CON-20 has bad data and duplicate only, by design A-03, listed in the mock description), a data-class filter test and a request-id test. The exactly-once and nothing-lost checks are in T038.
- E05 check 6: synthetic data only. Seeds come from the pack with no new name. The feedback's "no credential-like values" rule is covered by T012, T029 and T055.
- E05 check 7: sandbox runs are handed to a person (T053). `live` is refused in T031, T037, T044 and T050. No connector is set to live.
- No task writes a human-owned file, edits `spec.md`, adds a package or writes a CI workflow. Each test sits before its code. Each mock is built before its connector.
- The 64-task size is held as a product owner decision, with per-story task groups listed. Nothing is dropped, as the feedback asked.

| Assumed default for the approver | Where |
|---|---|
| OI-01 stays open; the build is fail-closed with a test-only catalogue view | tasks.md header, T035, T041, T045 |
| Contract lint recorded as `not run` | T001, T003, DEC-F039-17 |
| Pack version raised last, after a person reviews the seeds | T061, DEC-F039-08 |
| Test client stands in for the web app in T-RID-01 | T035 |
| T001 adds the Dynamics 503 allowance to the door inventory | T001 |
| 64 tasks, no split until the product owner decides | Size section |
