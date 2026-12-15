# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Reviewed the revised `tasks.md` (hash `b6528fb429a5`) and `analysis.md` against E05, `prompts/author-self-check.md` and the pass-1 review. I read the files; I did not re-run the gate or traceability scripts. I did not run the G4 check. I relied on the earlier **Observed** G3 pass.

## Earlier findings
| # | Finding | Status |
|---|---|---|
| B1 | T028 tested one refused role in three | Fixed. T028 runs `admin`, the compliance reviewer and a UST support administrator, counts three and fails on fewer. T007 adds the support-administrator user. |
| B2 | No task validated replies against the contract schemas | Fixed. T001 exposes `validateAccountabilityReply`, which refuses undeclared properties. New T063 runs it over every reply of TS-02 to TS-15 and fails on a count of 0. T027, T038, T039 and T044 also call it. |
| W1 | The two e2e specs of TS-14 and TS-22 had no task | Fixed in T029 and T030, with the commands. |
| W2 | No hidden direct read check | Fixed in T020 (GET for `ACV-CANARY` against GET for a random id, expected result from `refusals`). |
| W3 | T020 and T026 disagreed on when T020 is green | Fixed. Both say T026. |
| W4 | `logged` was ambiguous | Fixed in T008 and T051 (every restricted row the store returned, per R-11). |
| W5 | Bare requirement ids of other features | Fixed. The format rules and the tags use `F-021 FR-023`, `F-050 FR-030` and so on. |
| W6 | T044 compared two live replies | Fixed. The paired totals sit in `views` entries (T008), and T044 compares with the key. |
| W7 | A contract fix made G3 stale | Fixed in T001. |
| W8 | No reading-level check | Fixed in T030. It counts the messages scored and fails on 0. |
| W9 | T059 did not say what to do with a threat that had no run test | Fixed. It reports `not run`. |

## Blocking
None.

## Worth fixing
- `analysis.md` line 97 says "Total tasks: 62". `tasks.md` has 63 (T001 to T063). The "Sources used" row in `analysis.md` (line 118) still gives the old `tasks.md` hash `dbdcb60bd440`. The file is now `b6528fb429a5`. The revision note says the report was re-read, not re-run. Fix: update the count and the hash. This does not change what gets built.
- `tasks.md` T041 says that after it "only the board door's parts of T016 to T023 are still red". T063 is also still red there (its board part goes green at T048). Add T063 to that sentence so a task in that span is not read as broken.
- `tasks.md` T063 and the owners-door entry: it says "owners door at T042" and the T063 test file is parallel with T024 to T026. Its error-reply half is "green at T026", while the handlers answer 501. This works only if 501 is outside the replies counted for the error bodies. Say that T063 excludes the interim 501.

## Assumed defaults for the approver
| Item | Default | Where |
|---|---|---|
| Pack version is the next free minor, settled at merge | Set only in `pack.json` (CR-F026-05) | `tasks.md` Base table |
| SC-007 95% measure left to the end-to-end pass | WVR-PERF-01 | T057 |
| Sandbox parity is a person's run | T060 hand-off note | T011, T060 |
| Issue rows are not links until F-022 | OI-F026-06 | T029, T040 |
| T023 has no TS row | Recorded in the notes | T023 |

## Checked and found sound
- Tests come before the code they prove, with a named task at which each goes green. T063 sits before T024 to T026. P10 failing-first evidence is required in the notes, and T005 and T057 show a planted failure first.
- Each of FR-001 to FR-020 and NFR-001 to NFR-003 has a task and a test task. SC-001 to SC-010 each map to a task. The coverage table agrees with the task list.
- Each test says what a caller observes (a status, a body, a count against the answer key). Zero-count failures are in place.
- The ring-fence has both the refusal and the grant tested (T017, T018, T039, T020). The same holds for the three refused roles (T028). The five fault modes are covered (T011, T019). Sandbox is a person's run (T060). Data is synthetic. No new connector or mock.
- No task writes a human-owned file. The edits to F-010's navigation catalogue and `PinnedGroups` are declared change requests with their own tests.
- `analysis.md` carries one critical count (0).
