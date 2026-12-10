# Independent review: tasks gate

Pass: 2

Blocking findings: 1

Scope: `tasks.md` (87 tasks) and `analysis.md` as revised after `review/tasks-feedback-1.md`. Pass 1 had 0 blocking and 11 worth-fixing items. Here I checked each one for a fix and checked what the fixes broke. Earlier gate: I relied on the G3 record (passed in pass 1) and did not run the G4 check. **Observed**: `python3 governance/scripts/check_traceability.py --feature 020 --stage tasks`.

## Blocking
- `tasks.md` T016a, T033a, T037a, T037b, T037c (ids) and `governance/scripts/check_traceability.py` line 31: the script reads a task line only if it matches `T\d{3,4}\b`. A lettered id such as `T037b` has no word boundary after the digits, so these five tasks are not parsed. T037b was the only task that carried `BRU-12` and `FS-AIG-05` after the split. The run now ends **TRACEABILITY FAILED: Requirements without tasks: BRU-012, FS-AIG-05**. Pass 1 and `analysis.md` reported traceability as passed, so the revision caused this. Approving would leave the traceability check red for the implement stage, and T016a, T033a and T037a to T037c would be invisible to it. Fix: use plain numeric ids for the five new tasks. Renumbering is the cleaner fix, and you must then update every "Test:", "green at" and coverage-table reference to them. The minimum is to add `BRU-12` and `FS-AIG-05` to the brackets of T037 and use numeric ids for the rest. Then re-run the script and update the "traceability passed" statements in `analysis.md`.

## Earlier findings
| # | Finding | Status |
|---|---|---|
| 1 | T019 ordering | Fixed. T018 and T019 say green at T037c. |
| 2 | T017 and seed schema | Fixed by T016a, which comes before T017. T013 names T016a. |
| 3 | T004 and waiver | Fixed. Recorded as filed (`d64ed02a`), T-SBX-03 still open. |
| 4 | Mover test | Added as T033a, but see worth-fixing 1. |
| 5 | Plan documents list | Fixed (line 199 lists them all). |
| 6 | F-018 ids | Fixed. |
| 7 | `source_gone` case | Fixed in T028. |
| 8 | Four contracts | Fixed in T001 and line 16. |
| 9 | `test:perf` check | Fixed in T003 and T070. |
| 10 | FS-ACC-09 leaver | Fixed in T077. |
| 11 | Split T037, name T062 parts | Done, but it caused the blocking finding. T062 now names parts (a) to (c). |

## Worth fixing
1. `tasks.md` T033a and T034: T033a says it is "expected to fail until T034 (view and confirm)". T034 builds the checks only. The refused confirm is built in T044 (`confirm-ai-part.ts`). The "shown at the next view" part is reachable only through the door (T037c). `rejected` at close is T047. Fix: say T033a goes green after T037c, T044 and T047, and change T034's "Test:" to name only its own parts of T033a. The same door-level wording applies to T029 and T030, which say "until T034" but run through the door. This was already so in pass 1.
2. `analysis.md` "Resolved in tasks review round 1": once the ids are fixed, update the traceability and 87-task statements.
3. `analysis.md` C8 to C10 stay deferred as agreed. No action needed.

## Checked and found sound
- All other pass-1 sound items still hold. The new T016a and T033a follow test-first (T033a is a failing test written before T034 and T047).
- T037 to T037c split is coherent: request, lock, door, routes. Each names its files and the tests it turns green. T035 and T036 come before T037b.
- Task count: 87 task lines (**Observed**, grep). The header, analysis and impact note all say 87.
- No task writes a human-owned file. The `impact.md` addition says only `tasks.md` and `analysis.md` changed, and the git diff agrees (plus the untracked feedback file).
- The stale-approval list (line 199) now covers every plan document the tasks update.

## Assumed defaults for the approver
None.
