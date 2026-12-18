# Independent review: tasks gate

Pass: 3

Blocking findings: 0

Reviewed `tasks.md` and `analysis.md` as revised after `review/tasks-feedback-2.md`, against the Pass 2 review, E05 and `prompts/author-self-check.md`. **Observed**: `check_gate.py --feature 032 --gate G3` printed GATE CHECK PASSED; `check_traceability.py --feature 032 --stage tasks` printed TRACEABILITY PASSED; `tasks.md` has 128 task lines, matching `analysis.md`. The G4 check was not run (it is the gate under review). Only `tasks.md`, `analysis.md` and the feedback file differ from the commit (**Observed**, git status).

## Earlier findings (Pass 2)
| # | Finding | Status |
|---|---|---|
| B1 (Pass 2) | T127/T099 relied on consulted recipients in F-021's answer key that no task added | **Fixed.** T128 (`tasks.md:231`) edits `data/synthetic/commitment-answer-key.ts` to add consulted recipients to overdue reminders, filtered by `sees`, derived from the generated pack (P10), runs `npm run generate` and `npm run validate`, and leaves F-021's expectations unchanged. It names the OI-F032-CONSULTED dependency and the expected-blocked rule. T127 (`:232`) is ordered after T128. `consultedIds` exists in the pack layout (`data/synthetic/commitment-layout.ts:52`), so derivation is possible. |
| W (G5 list) | `due-reminders.ts` and F-021 contract/tests missing from the re-approval list | **Fixed** (`tasks.md:285`; `analysis.md` "Plan documents the tasks change"). |
| W (`[P]` on T127) | Say so in the hand-offs | **Fixed** (`tasks.md:286`). |
| W (analysis counts) | Counts must match | **Fixed.** 128 tasks, 0 critical, one place. |
| Pass 1 items | B1 to B5, W1 to W9 | Remain fixed; nothing in them changed in this round. |

## Blocking
None.

## Worth fixing
- `tasks.md:231` (T128): the task writes derived test data but has no failing test of its own. T127 acts as the test and runs after it. Acceptable; say in `implementation-notes.md` that T128's output is checked by `npm run validate` and T127.
- `tasks.md:231` (T128) is out of number order (after T098, before T127). The dependencies section records it. Hard to find when reading by phase only.
- Size: 128 tasks is over MAX_TASKS 40. Disclosed and held for the owner (`analysis.md` Z1); the approver decides at the gate.
- The SYS-006 catalogue record (OI-F032-SVC-OUTBOX, OI-F032-CONSULTED) is not yet on the branch. Hand-offs say G4 should not be approved until it is. G5 evidence for FR-002 consulted part, FR-007, NFR-001 and NFR-PERF-08 cannot be Observed until then.
- T084 and T125 paths stay open ("to be found"; sandbox marks). Accepted as disclosed.

## Checked and found sound
- Every test task precedes its build task and states an observable result; failing runs are recorded first (E05 check 1).
- Refusals and grants are both tested (E05 check 4). Unhappy paths covered: fault modes, hold-aside, outcome-unknown, race, store outage, refused live mode (E05 check 3).
- Connector tests cover the five fault types, data class filter and request id (E05 check 5).
- Synthetic data only; no credential-like values in the tasks (E05 check 6). Sandbox-run tests are named and marked (T070, T125) (check 7).
- No task writes a human-owned file. Catalogue and register changes are handed off.
- No test is skipped, weakened or deleted; F-021 tests are explicitly never weakened. Expected-blocked tests are never counted as passing.
- Coverage table covers 47 FRs and 5 NFRs; FS-COM-02 is "Covered (blocked until OI-F032-CONSULTED closes)".
- Plan documents changed by tasks are listed for G5 re-approval; approved G3 documents are unchanged here.

## Assumed defaults for the approver
No question in `tasks.md` carries an `(assumed - pending review)` default. The interim G3 choices (DEC-F032-09, DEC-F032-11, OI-F032-RACE, DEC-F032-13) are carried unchanged.
