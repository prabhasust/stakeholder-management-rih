# Independent review: tasks gate

Pass: 2
Blocking findings: 1

Reviewed `tasks.md` (39 tasks, hash `51407e753dd9`) and `analysis.md` against `E05-test-adequacy-review.prompt.md`, the "Tasks and analyze" list of `prompts/author-self-check.md` and `review/tasks-feedback-1.md`. Observed means I checked it in this checkout. The G4 approval does not exist yet; that is not a finding. G3 is stale for the plan change request (the analysis says so); a person re-approves it before G4. I did not run the gate check for G4.

## Pass-1 findings

| Pass-1 finding | Status |
|---|---|
| T007/T008 reuse R12 to R14 | **Fixed.** New rules are R17 to R19; **Observed** `seed-routing.json` ends at R16 and R12 to R16 are other features' rules. |
| Ports 3448 to 3450 taken | **Fixed.** Ports 3455 to 3457 are used in T001, T012, T014, T016 and in the T-DIR-01 mutation string in T031. **Observed** `system-definition.ts` mentions no port above 3454. |
| Pack-version task late, against DEC-F042-01 | **Fixed.** T035 sits after T002, the "Proposal for G4" label is gone, and L26 says so. |
| P10 count-and-fail-on-zero rule missing | **Mostly fixed.** L7 states the rule and T039 adds one shared helper, built test first, before T009. T009, T017, T019, T021, T023, T025, T027 and T031 use it. Not all seeded-record tests do; see the blocking finding. |
| Made-up `own-G` and eight-class records | **Fixed.** T008 seeds both through the generator, T010 writes their answer-key entries, the T009 exemption is gone, and T019, T027 and T031 read them. |
| Worth fixing: pack 2.31.0 to 2.32.0 in T001 and T035; FR-007a tags in T023, T024 and Coverage; T029 "(2 a user)"; T005 and T006 `[P]`; "Plan documents updated" lists in T035 and T037; nine glossary terms, F-047 note and Spectral `not run` in T038 | **All fixed** (read in `tasks.md`). |
| Spectral lint `not run` | **Not fixed, and not the author's to fix.** T038 hands it to a person before G4 and `analysis.md` marks it open. Listed below for the approver. |

## Blocking

- `tasks.md` T013 (DB-01), with L7: the P10 rule (constitution 1.6.0, L342 amendment log; G4 "tasks name the answer-key cases") covers every test that checks seeded records. T013 lists no T039 use, and DB-01 says the mock "returns only rows the token's person may see by the seed's rules". That is a test whose expected rows come from the mock's own rule, not the answer key. This is the pattern 1.6.0 was written for, and L7 names the tasks that use the helper without naming T013. Fix: have T013's DB-01 (and the paging and `duplicate` row checks that count seeded rows) take their expected rows from the `CT-DB-PAGES-<requester>` answer-key entries, count them through the T039 helper, fail on 0, and add T013 to the list in L7.

## Worth fixing

- `tasks.md` T007 (T-SEED-06, T-SEED-07, T-SEED-08), T011 and T015 (T-MCK-05 flags), T033 (T-RFP-01): these also check seeded records, and none says where its expected results come from or counts its cases. `analysis.md` D1 named T-SEED-06 as one to cover. T-SEED tests check generator output against the pack, so a person may rule that they are outside P10. If so, say that in L7. Otherwise add the helper to them.
- `tasks.md` T008: the own-G commitment goes into the pack after T035. T035's two review records name the seed hashes and generation ids of that run. If T008 changes `generation-log.json`, the records would no longer match. Say in T008 that it re-checks the generation ids against the T035 records and stops with a G01 note if they moved.
- `plan.md` L67, L520 to L524, `research.md` L19 to L27, L241 and L261 to L268, `data-model.md` L95 and L186: the counts and the sources table still show pack 2.10.0 hashes. The files are labelled illustrations and T001 and T007 recount from the pack, so no task is wrong. Refresh them at the G3 re-approval so the hashes in the pack match the base.
- Spectral contract lint (plan P5, `analysis.md` G1): still `not run`. A person runs `quickstart.md` step 9a and records the result before approving G4. This is the person's action, not a defect in the task list.

## Assumed defaults for the approver

None. No question in `tasks.md` is answered by an assumed default.

## Checked and found sound

- Tests come before the build in every pair: T003/T004, T005/T006, T007/T008, T039 before T009/T010, T011/T012, T013/T014, T015/T016, T017/T018, T019/T020, T021/T022, T023/T024, T025/T026, T027/T028, T029/T030, T031/T032, T033/T034. The regression guards are named, each with one mutation (E05 check 2).
- Access rules have both grant and refusal tests: T019 (`exec-R`, `own-G` refused, `net-G`), T023 (`net-G`, `retail-G`, `net-G2`, 401 and 403) and T027 (`exec-S`, `retail-G`, `own-G`) (E05 check 4).
- Each connector has contract tests, the five fault modes (T029), a data class filter test (T017, T021, T025, T031) and a request identifier test (T019, T031); a failed load never reports success (E05 check 5).
- Tests use synthetic data only; T007 checks names, customer, premises, metering and identifier content, and T-SEED-07 covers screening (E05 check 6).
- The sandbox hand-off is recorded in T031 (T-PAR-01 `not run, no sandbox`), T037 and T038 (E05 check 7).
- No task writes a human-owned file; the catalogue and glossary are read only and glossary terms are handed off; no CI workflow; no new package.
- The count is 39, within `MAX_TASKS = 40` (**Observed** `tools/sdd.py` L427). Every task names requirement ids, files and a test, and the Coverage table matches the task list. T035 and T039 sit out of numeric order on purpose and the build order is stated.
- `analysis.md` states one critical count (0) and its status table matches the feedback.
- `plan.md` carries R17 to R19, the ports, DEC-F042-01 unchanged and the Constitution Check against 1.6.0, consistent with `tasks.md`.
