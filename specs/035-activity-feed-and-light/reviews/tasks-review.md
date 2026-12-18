# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Checked: the change from the pass-1 `tasks.md` (`git diff`, 17 lines changed) against `review/tasks-feedback-1.md`, and what those changes touch. I did not run the G3 or G4 checks in this pass; the pass-1 record (G3 PASSED, traceability PASSED) is relied on and the diff does not touch task IDs or requirement IDs (**Inferred**).

## Earlier findings
| Pass-1 finding | Status |
|---|---|
| Blocking 1: kept reply after lost access (T033; T044, T057, T062) | **Fixed.** T044, T057 and T062 each add: send the write, remove the caller's access, send the same key again, expect the one 404 body, an access-log entry and no kept reply. The follow, mention and mark writes are all covered. |
| Blocking 2: not-sent mention outcome in change history (FR-023, Story 6 sc. 8, SC-007) | **Fixed in the tests, with a gap in the build task** (see worth fixing 1). DEC-F035-12 records the coordinator decision (spec outranks plan, A4). T007, T030 and T057 now assert the change-history entry for a not-sent outcome, and the access-log entry stays. |
| DEC-F035-04 as a G4 condition | Fixed. The row says decided; T004 records it and does not stop; the dependency line (line ~"T004 comes before…") agrees. |
| T046 and T058 on feed items | Fixed. |
| T036 notifications control absent | Fixed. |
| T021 and T035 leaver-author case | Fixed. T035 asserts the name, the same words and Follow and Mention still usable. |
| DEC-F035-05 row IDs | Fixed. Names T009, T017, T018, T034, T037, T038, states it is not delegated and the security lead confirms at the code gate. |
| T075 names the UST sandbox | Fixed. |
| Expected-red runs recorded (T025 to T030) | Not changed; the instruction was "change nothing else". Still a note for the implementer. |

## Worth fixing
- `tasks.md` T060 (build for T057): it still says "not-sent outcomes logged with `refuseLogged`" and makes no mention of the change-history entry that DEC-F035-12 and T057 now require. `data-model.md` §3 line 69 and R-15 still say "Not sent outcomes are in the F-006 access log only", and DEC-F035-12 defers their correction to the code gate. An implementer reading T060 and the approved data model would build the access-log path, then be forced by T057 to find a way to write a change-history entry for an outcome that has no row. Fix: add to T060 "and write each not-sent outcome's change-history entry (DEC-F035-12)" and name the mechanism (an audit entry through the F-014 call context, not a new row type). If the only way is a new row type or column, that is a schema change and needs a G3 change request, so say so in the DEC row. This does not change what the tests demand, so I do not count it as blocking.
- `analysis.md` was not re-run. It still lists C1 and I1 as open, so the approver reading it alone sees stale findings. Read this review with it, or re-run the analysis step.
- The "How to read" count line says 84 tasks; the diff did not change the count, so this still holds.

## Assumed defaults for the approver
| Item | Default built | Status |
|---|---|---|
| DEC-F035-05 | `activity` entry written as the user (option a) | Interim by coordinator; the security lead confirms at the code gate. If (b) is chosen, T009, T018, T034, T037, T038 change |
| DEC-F035-04 | CR-F035-06 accepted as written | Decided by the coordinator under DLG-001 |
| DEC-F035-12 | Not-sent outcomes in change history and access log | Decided by the coordinator under DLG-001; `data-model.md` §3 and R-15 corrected at the code gate |
| DEC-F035-01 to -03, -06 to -09, -11; OI-F035-01 | As in pass 1 | Unchanged |

## Checked and found sound
- The diff touches only the places the feedback named. No task was added, removed or renumbered, so traceability and test-before-build ordering stand as in pass 1.
- The new clauses assert what a caller observes (404 body, log entry, no kept reply), and each would fail if the check before a kept reply were missing.
- No task writes a human-owned file; `data-model.md` and R-15 are left for the code gate by an explicit statement, not edited by a task.
