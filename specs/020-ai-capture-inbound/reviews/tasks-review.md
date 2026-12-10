# Independent review: tasks gate

Pass: 3

Blocking findings: 0

Scope: `tasks.md` and `analysis.md` as revised after `review/tasks-feedback-2.md`. I relied on the G3 record from earlier passes and did not run the G4 check. **Observed**: `python3 governance/scripts/check_traceability.py --feature 020 --stage tasks` ends **TRACEABILITY PASSED** with "Requirements without tasks: none", "Tasks without trace IDs: none" and "IDs in tasks not in spec: none". 87 task lines match `^- [ ] T\d{3}` (grep). A grep for `T016a`, `T033a` and `T037a` to `T037c` in the feature's non-review files finds nothing.

## Blocking
None.

## Earlier findings (pass 2)
| # | Finding | Status |
|---|---|---|
| Blocking | Lettered ids unreadable by `check_traceability.py` | Fixed. The five tasks are now T083 (seed schema), T084 (mover test), T085 (lock and claim), T086 (door), T087 (routes). T083 sits before T017, T084 before T034, T085 to T087 after T037. The "Test:" lines, the coverage table (FR-001, FR-002, FR-005, FR-008, FR-016, FR-024, FR-026, FR-035), the stale-approval list and the US1 line all use the new numbers. |
| WF 1 | T033a goes green at T044, not T034 | Fixed for the mover test. T084 says "green at T044, not at T034", and T034's "Test:" names only the view part of T084. |
| WF 2 | `analysis.md` statements | Fixed. Line 65 says 87 tasks with plain three-digit ids, all traced. |
| WF 3 | C8 to C10 deferred | No action, as agreed. |

## Worth fixing
1. `tasks.md` T029 and T030: both say "expected to fail until T034", but they run through the door, which is only served at T087. This text predates this round. Fix: say they go green at T087, as the US1 line (196) already says for T026 to T032. It does not change what gets built.
2. `tasks.md` FR-005 row (line 222): the order "T029, T030, T084, T034, T036" lists the test T084 before T034. This is harmless.

## Checked and found sound
- The renumbering changed only ids and their references. The task count is still 87, and the header, analysis and impact note agree.
- Test-first order holds. T083 comes before T017. T084 comes before T034 and T047. T085 to T087 build the door in the order of the contract. T019 and T018 stay red until T087 and say so.
- Only `tasks.md` and `analysis.md` differ from the last commit, plus the untracked feedback file. No human-owned file was written by the run.

## Assumed defaults for the approver
None.
