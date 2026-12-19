# Independent review: tasks gate

Pass: 3

Blocking findings: 0

Reviewed: the changes to `tasks.md`, `analysis.md` and `test-strategy.md` against `review/tasks-feedback-2.md` and the pass 2 review. I relied on the G3 record and did not run G4, which is under review. The run changed no human-owned file. The diff touches only the three named files and the new feedback file. **Observed** by reading the files. I did not run any build or test, because this is a tasks gate.

## Earlier findings (pass 2)
| Finding | State |
|---|---|
| Blocking: T108, T109, T111 assume the blocked job; match TS-36 and TS-37 in T006 | Fixed. T108 lists four surfaces, says the notice surface is blocked, and fails when one of the four is missing. T109 leaves the trigger out, does not edit `scripts/hub-job-triggers.ts`, and changes `served-contracts.ts` only for built contracts. T111 says T096 is not a door fault run and the count stays 9. T006 and TS-36 (line 62) and TS-37 (line 63) in `test-strategy.md` now match. |
| Worth fixing 1: analysis.md line 1 and Metrics disagree on the count | Fixed. Line 1, the title, Metrics and the update section all say 133 tasks and 0 open critical. |
| Worth fixing 2: unmet set incomplete | Fixed. The tasks header (line 16) and T123(a) name FR-016, FR-020, FR-022, SC-008, SC-009 and the notice part of NFR-001. The coverage table marks FR-020, FR-022 and SC-009 as "Blocked (not met)" and NFR-001 as "Partial". |
| Worth fixing 3: T099 tests | Fixed. T099 says its tests are split out and, once unblocked, written first. |

## Blocking
None.

## Worth fixing
1. `tasks.md` line 7 says "Ready for review", while `analysis.md` line 1 says "Blocked — 133 tasks, 0 open critical". The "Blocked" is the blocked notice scope, not an open critical issue. A one-clause note on line 1 would stop an approver misreading it.
2. The T123 test line names FR-016, SC-008, FR-009, Story 3 scenario 8, SC-005, FR-004 and OI-F031-DEC01, but not FR-020, FR-022 or SC-009, which the task text now lists. Add them to the test so it checks the whole unmet set.
3. `tasks.md` T110 still says the `weekly-digest-notices` trigger is "served by `npm run start:local`". The task text marks that part as blocked, so it is consistent, but the test sentence could say the trigger is not asserted.

## Checked and found sound
- The task count stays at 133. Scope is not split, and `plan.md` was not edited again.
- The blocked set (T086, T088, T089, T092 to T102, T132, T133) is listed the same way in the header, the coverage table and the dependency section. No task builds a blocked item.
- Tests still come before the builds that make them pass (T108 before T109). T108 can fail first and go green with T109 without weakening.
- The Moved gap and position create remain recorded as partial and carried in T123, not claimed.
- The ADR and the `plan.md` addendum from pass 2 were not changed and are still consistent with the tasks.

## Assumed defaults for the approver
| Default | Source | Status |
|---|---|---|
| DEC-F031-01 stays open. The notice machinery is blocked and no notice is sent. | Coordinator ruling under DLG-001 (tasks feedback #1 and #2) | The owner confirms or overturns it. |
| FR-009 mover rule, Story 3 scenario 8 and SC-005 are partial and carried. | Same ruling | The owner records it in the spec. |
| FR-004 position create is partial, carried to F-022. | Same ruling | The owner records it in the spec. |
| The task count stays 133 and scope is not split. | Same ruling | Open item for the owner. |
| DEC-F031-02 to -19 as Proposal defaults. | G3 record | Confirmed at G3. |
