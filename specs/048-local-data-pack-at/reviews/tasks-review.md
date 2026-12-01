# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Gate check relied on: G3 passes (`check_gate.py --gate G3 --feature 048-local-data-pack-at`: GATE CHECK PASSED, WVR-001 notice; **Observed**). G4 not checked, as the rules say. `check_traceability.py --feature 048 --stage tasks`: TRACEABILITY PASSED (**Observed**). `tasks.md` hash is `3ef2b2072780`, the same as in `analysis.md` (**Observed**).

## Earlier findings (pass 1)
| Finding | State |
|---|---|
| Blocking: T058 forbade the literal 2 but the contract exits 2 | Fixed. T058 now forbids only literals that appear as a target in the required-values table, and allows exit codes 0, 1, 2 |
| Blocking: T005 named a build-day argument the contract lacks | Fixed. T005 and T070 name one function, `readToday`, in `office-holder-list.ts`, for list-date checks only, written to no output; no argument added |
| Blocking: T062 omitted the data-model §1.4 integrity rules | Fixed. T062 lists them, and T060 tests each broken copy |
| T046 lacked "Needs T045" | Fixed |
| F-004 ordering note | Fixed (Dependencies and T080) |
| DEC-18 shown as open | Fixed as a task: T078 records it as decided. `plan.md` line 461 and `generator-cli.md` line 26 still say "Proposal" until the build runs T078 (**Observed**); this is expected |
| T001 and WVR-002 | Fixed. WVR-002 on this branch now names F-048 (**Observed**: one match); T001 stays as a confirmation |
| T010, T073/T074, spec "Draft" text | Left as pass 1 judged: no behaviour change, approver's call |

## Blocking
None. The fixes introduced no blocking problem.

## Worth fixing
- `tasks.md` T005 (line 38) and T008 (line 41): T008 says "so that T005 passes", but T005 also tests the callers of `readToday`, which exists only after T070 (Phase 6). Either the test fails until T070, or it passes without checking anything. Fix: move the `readToday` caller test to T065 or T068, or say in T005 that it covers `readToday` only once T070 exists.
- `tasks.md` T058 (line 130): "no file read other than its three arguments" while T062 reads the pack, plants, seeds and table. Say which three arguments, so the test and the code agree on what a seeds argument is.
- `tasks.md` T078 (line 174): it edits `plan.md` and `contracts/generator-cli.md`, which are approved G3 documents. The gate rules treat this as expected and a person re-approves them at G5; T078 already says so.

## Assumed defaults for the approver
| Default | Where | Note |
|---|---|---|
| List-age warning default 365 days (DEC-18) | T068, T078 | Decided at G3; the documents still say "Proposal" until T078 |

## Checked and found sound
- Every FR-001 to FR-020, NFR-001, NFR-002 has an implementation task and a test task before it (coverage table, lines 187 to 210). TS-01 to TS-24 and NV-01 to NV-03 map to tasks.
- Tests come first in each phase and each states a result a caller can see (a count, exit code, refusal code, file content, or absence of a name); none only checks that a field exists.
- Unhappy paths and refusals: T006, T013, T030 (six broken copies), T036 (failed build writes nothing), T038 (wrong `packVersion`), T060 (mutations, each restored to exit 0), T065 to T069 (each guard, no fallback to the test list). Access rule: T032 tests both grant and refusal and labels itself early warning, not proof.
- T060's mutation test would fail if reconciliation did not read from the table: volumes, shares, plant counts and an empty-category share are each mutated.
- Count arithmetic rechecked: T029 rows sum to 150, 500 and 20; source items 53+66+9 = 128; cast 6+6+4×4+3×4 = 40 with 12 Evoenergy = 52; `namesScreened` 53; 24 seeds × 2 fault fixtures = 48; access plants 12+3+2+2+1 = 20.
- Synthetic data only (T019, T035, T069). No task writes a human-owned file; glossary and WVR-002 are handed to a person. No new package, service or CI workflow.
- No connector or mock service is added, so the five fault-type and sandbox checks of E05 do not apply; T080 says no sandbox test is needed.
- `analysis.md` has one critical count (0), consistent with its table.

Verdict: Ready for human decision.
