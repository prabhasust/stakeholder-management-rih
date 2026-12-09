# Independent review: tasks gate

Pass: 3

Blocking findings: 0

Reviewed `tasks.md` (36 tasks, **Observed** by count) and `analysis.md` after tasks feedback 2, against the pass 2 review, `E05` and the "Tasks and analyze" list in `prompts/author-self-check.md`. Relied on the G3 record (the analysis shows `check_gate.py` G3 passing). The G4 check was not run, because G4 is the gate under review.

## Earlier findings (pass 2)
| Finding | Status |
|---|---|
| Blocking: T001 edited `spec.md` OI-02 | **Fixed.** **Observed:** `tasks.md` line 49 (T001) now says it "does not edit `S/spec.md`". It records the OI-02 move to G5 in `implementation-notes.md` and in the plan row at line 376 only. Line 5 (condition 2) and line 18 say that no task edits `spec.md` and that wording changes go to `implementation-notes.md`. The tasks list `spec.md` only in the G2-approved hash table (line 312). T028 also sends wording changes to `implementation-notes.md`. |
| Worth fixing: plan line 103 named in T001 | **Fixed.** T001 names line 376 only. **Observed:** line 376 of `plan.md` holds "Before G4". |
| Worth fixing: G4 record repeats FR-012, FR-015 and FR-022 as partly met | Unchanged. This is the approver's step, and T031 carries the facts. |
| Worth fixing: `analysis.md` showed H1, H2 and M4 as open | **Fixed.** The Findings table marks H1, H2 and M4 as resolved in place, and names T001, T003/T004 and T019. See the new item below for one stale sentence. |

The feedback changed 13 lines in `tasks.md` (**Observed** by `git diff`). I found no new defect in them: the task count is still 36, the trace-tag and test-first order from pass 1 are intact, and no human-owned file is written.

## Blocking
None.

## Worth fixing
- `analysis.md` line 103 (the update section) still says T001 records the move "in spec OI-02 and plan lines 103 and 376". After feedback 2 it is the `implementation-notes.md` and plan line 376 only. Lines 24 and 108 are right. Fix: change the sentence to match. It does not change what gets built.
- `tasks.md` line 312 area (cross-feature dependencies, F-019 "Needed and missing" (b)) still says "due before G4" for the security lead's confirmation of DEC-F019-05. T001 now moves the due gate to G5. Fix: say "due by G5 (moved at tasks feedback 1)". A reader could take the two as a conflict.
- The G4 record should repeat that OI-02's due gate moved to G5, that the spec row still reads "Before G4" until G2 is re-approved at G5, and that FR-012, FR-015 and FR-022 are partly met (document link-opens to F-024; seven-year rule not built, DEC-F028-06 and DEC-F028-07).
- Items L1, L5, L6 and L7 stay as the analysis says (no task change).

## Assumed defaults for the approver
No question in these tasks was answered with an `(assumed - pending review)` default. Open items are named decisions: OI-02 (due gate now G5, by tasks feedback 1), OI-03, DEC-F028-06 and DEC-F028-07.

## Checked and found sound
- **Test-first order** holds in every phase (unchanged from pass 2): each test task sits before the build tasks it proves.
- **Behaviour assertions:** the tests name what a caller sees (bodies, statuses, counts, log entries, alerts, on-screen text).
- **Refusal and grant** are covered for each access rule (T010, T012, T020, T021).
- **Regression guards** are recorded honestly with one named mutation each. The F-019 data-class guard (T003 part f) fails first on a planted untagged property and passes after T004.
- **Fault coverage:** the five fault types and the fault-wins order are covered (T008, T010). No new connector is built.
- **Synthetic data** comes only from the generator, with counts checked against the specified numbers (T005).
- **Sandbox hand-off:** T026 lists T-HAND-01 to T-HAND-08, and T032 checks that each appears.
- **No human-owned file and no `spec.md`** is written by any task. Hand-offs go to `implementation-notes.md`.
- **Honest closing:** T036 runs the checks, ticks only what ran, and reports `not run` otherwise.
- **Analysis report:** one current critical count (0).
