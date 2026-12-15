# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Reviewed `tasks.md` (85 tasks), `analysis.md`, `implementation-notes.md`, `plan.md` Constitution Check and "P21 screen list", and `test-strategy.md` T-PIC-01 against E05 and the tasks and analyze items of `prompts/author-self-check.md`. Constitution is 1.6.0.

**Stale approvals (first item).** `check_gate.py --feature 022 --gate G3` → GATE CHECK FAILED, STALE for exactly two files: `plan.md` and `contracts/issues-positions-ui.md` (**Observed**). Tasks feedback 1 told the author to change both (P21 list, constitution 1.6.0). A person or the delegate re-approves them. `test-strategy.md` (T-PIC-01 row) and `nfr-verification-plan.md` are not in the G3 record's list; `tasks.md` Sources already says so. G4 was not checked (gate under review).
`check_traceability.py --feature 022 --stage tasks` → TRACEABILITY PASSED, 0 requirements without tasks, 0 unknown IDs. `grep -c "^- \[ \] T"` → 85 (**Observed**).

## Earlier findings (pass 1)
| Finding | State |
|---|---|
| Blocking 1: P21 not met | **Fixed.** `plan.md` has a P21 row and a screen list (S1 to S9, viewports 1280/1024/375, themes, named states). Picture tasks T076 to T084 and comparison task T085 sit after T064, run on `startSystem()`, which uses the same `startLocalSystem` as `npm run start:local` (`tests/helpers/started-system.ts` header). Needs the G3 re-approval above. |
| Blocking 2: P10 answer-key rule | **Fixed.** "Rules that apply to every task" now has the count-and-fail-on-zero rule and names the case kinds. The kinds match the schema enum (`message-library-answer-key.schema.json` L45). The listed tasks (T026, T035, T040, T041, T042, T046, T050, T052, T053) read expected values from cases, and T021 writes them. |
| Blocking 3: analysis says Blocked | **Fixed.** `analysis.md` shows 0 critical and no Blocked. |
| Worth fixing: constitution 1.5.0 / 1.4.0 | Fixed (1.6.0 in both). |
| T040 open-Draft and neither-owner-nor-author cases | Fixed. |
| T027 / T042 service identity list | Fixed (F-006 `plan.md` P6 and `role-rights-copy.ts`; fails on empty). |
| T065 "Year 8" measure | Fixed (Flesch-Kincaid grade ≤ 8 per message; whole screens stay a manual G5 item). |
| UI contract "no design-system.md" | Fixed. |
| "Observed in this session" wording | Fixed (L10 to 13 say the G3 run was not repeated). |

## Blocking
None. The two pass-1 blockers are fixed, and the fixes introduced nothing that would build the wrong thing or weaken a control.

## Worth fixing
- `tasks.md` T076 to T084: nine tasks are marked `[P]` but all edit one file, `tests/e2e/f022-screenshots.spec.ts`. Rule L42 defines `[P]` as different files. Drop `[P]` or give each screen its own spec file.
- `tasks.md` T076 to T084: "failing first" is weak. A picture test passes as soon as the screens exist, which they do after Phases 4 to 6. State the first failing run honestly (the file or a state is missing), or have the first run fail on a state not yet reachable. Record what was seen.
- `tasks.md` T066 and T068 run after T085. A fix to a screen after the comparison makes the pictures stale, and P21 counts a screen as built from pictures of the screen as it ships. Add to T066 and T068 (or T074): re-run `f022-screenshots.spec.ts` and update the T085 table when any picture changed.
- `tasks.md` T021 says the schema fields are added "through T002's route", but T002 runs in Phase 1 and fixes T001 findings only. Name the route plainly: T021 edits the contract file and lists it for re-approval. T020's answer-key tests are written before T021 adds the fields, so say which of them wait for T021.
- Task count: 85 against a limit of 40. The coordinator ruling (DLG-001) was applied and OI-F022-TASKS-01 records the reason. Not blocking, but the owner must accept 85 or choose scope to move when approving. See the table below.
- `plan.md` P21 row: "No catalogue control" is true, but the row's evidence is "PASS for the list at plan" for a list a person has not yet re-approved. Mark it "pending G3 re-approval".

## Assumed defaults and decisions for the approver
| Item | Where | Note |
|---|---|---|
| 85 tasks (limit 40), no split, no dropped scope | OI-F022-TASKS-01 | Owner decides to accept or move scope. |
| Picture widths 1280, 1024, 375 differ from design-system §11 (1440, 390, 1024) | OI-F022-TASKS-03, plan P21 | Recorded as a decision at T085. Does not weaken P21: no check is moved to pass. |
| Optional answer-key fields (version number, next review date, identity) | OI-F022-TASKS-02 | Contract file change, re-approved at the code gate. |
| Reading level checked by grade formula, whole screens manual at G5 | OI-F022-TASKS-04 | Acceptable. |

## Checked and found sound
- Test-first order: every build task has a test task with a lower number, and the Dependencies section agrees. T065 follows T085; T074 follows T073.
- E05 check 1: every FR, NFR and SC is in the Coverage table with a test task; test tasks state what a caller observes (replies, refusals, counts, end states).
- E05 checks 2 to 4: no skipped or weakened tests; unhappy paths and the refusal beside each grant are covered (T014, T040 to T042, T053, T059).
- E05 check 5: contract tests, five fault types (T012), mode refusal, request-id passthrough, and nothing lost on failure (`log_unavailable`, `outcome_unknown`).
- E05 check 6: synthetic data only, from the generator, with no hand-written fixtures; the safety check is in T020 and T022.
- E05 check 7: sandbox-only checks are listed for a person (T071); no connector goes live.
- No task writes a human-owned file. CI goes under `pipeline/proposed/` (T069). `tasks.md` is changed only by ticking boxes; notes are in `implementation-notes.md`. No new packages.
- Each task names requirement IDs, files and a test. Commit format, parallel list and dependency list match the numbers.
- Served-when-started (P10): T004, T063, T064.
- Human-owned files: `git diff HEAD --stat` over `design`, `governance`, `prompts` and `AGENTS.md` shows no change by the run.
