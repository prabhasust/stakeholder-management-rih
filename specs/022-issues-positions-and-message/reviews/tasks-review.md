# Independent review: tasks gate

Pass: 3

Blocking findings: 0

Reviewed `tasks.md`, `analysis.md`, `implementation-notes.md`, `plan.md` P21 row and screen list, and `contracts/issues-positions-ui.md` against E05 and the tasks items of `prompts/author-self-check.md`, and against `review/tasks-feedback-2.md`.

**Stale approvals (first item).** `check_gate.py --feature 022 --gate G3` → STALE for exactly `plan.md` and `contracts/issues-positions-ui.md` (**Observed**). Both were changed on purpose by tasks feedback 2 (picture widths, P21 row). A person re-approves them. G4 not checked (gate under review). `check_traceability.py --feature 022 --stage tasks` → PASSED (**Observed**). `git status` over `governance`, `prompts`, `AGENTS.md`, `design` shows no change by the run (**Observed**).

## Earlier findings (pass 2) and feedback 2 items
| Finding | State |
|---|---|
| T076 to T084 `[P]` on one file | **Fixed.** All nine say "not [P]"; Dependencies and Parallel examples (L244, L286, L297) say run in order. |
| "Failing first" weak | **Fixed.** Each names the first failing run (no picture exists; the run names the first missing picture or unreachable state). |
| T066 / T068 stale pictures | **Fixed.** Both re-run `f022-screenshots.spec.ts`, retake pictures and update the T085 table; T068 also re-runs T065. |
| T021 route / which T020 tests wait | **Fixed.** T021 edits the contract file, lists it for re-approval at the code gate, and says T-PACK-01 answer-key checks and T-PACK-06 wait for T021; T-PACK-02 to 04 wait for T022 to T024. |
| P21 row "PASS at plan" | **Fixed.** Now "pending G3 re-approval". |
| Picture widths | **Fixed.** 1440, 1024, 390 in `plan.md` L185 to 187, UI contract L13, tasks L243, T065 and T085. Change recorded in `implementation-notes.md` L31 and `analysis.md` T3. |
| Analyze 0 critical | **Fixed.** `analysis.md` L55: Critical Issues Count 0. |
| Task count 85 | Left open for the owner, as feedback 2 required (OI-F022-TASKS-01). |

## Blocking
None.

## Worth fixing
- `tasks.md` T065 is marked `[P]` and listed in the Phase 9 parallel line (L297) with T059, T061, T063 and T067, but L286 says T065 runs after T085. Drop T065 from that parallel group, or say it is parallel only with T067. Does not change what gets built.
- `reviews/tasks-review.md` is replaced by this file; `reviews/E04-nfr-review.md` L28 still says widths 1280, 1024 and 375. It is a plan-stage review and is history, but the approver should not read it as the current widths.

## Assumed defaults and decisions for the approver
| Item | Where | Note |
|---|---|---|
| 85 tasks (limit 40), no split, no dropped scope | OI-F022-TASKS-01 | Owner accepts the count or chooses scope to move. This is the one open choice. |
| Optional answer-key fields (version number, next review date, identity) | OI-F022-TASKS-02, T021 | Contract file change, re-approved at the code gate. |
| Reading level by grade formula; whole screens manual at G5 | OI-F022-TASKS-04 | Acceptable. |

## Checked and found sound
- Test-first order holds; Dependencies agree with task numbers.
- Every FR, NFR and SC has a test task stating a caller-observable result; unhappy paths and refusals sit beside each grant; connector fault types, mode refusal and nothing-lost-on-failure are covered.
- Synthetic data only, from the generator; answer-key rule counts cases and fails on zero.
- Sandbox-only checks are listed for a person (T071); no connector goes live; no task writes a human-owned file; no new packages.
