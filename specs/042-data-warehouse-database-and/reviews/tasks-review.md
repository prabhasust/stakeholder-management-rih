# Independent review: tasks gate

Pass: 1
Blocking findings: 5

Reviewed `tasks.md` and `analysis.md` against `E05-test-adequacy-review.prompt.md` and the "Tasks and analyze" list of `prompts/author-self-check.md`. I re-checked the analysis report's main claims against this checkout (**Observed** below) and did not rely on the report alone. The G4 approval does not exist yet; that is not a finding.

## Blocking

- `tasks.md` T008 (and T007, plan CR-F042-01): the task defines routing rules R12, R13 and R14. They already exist. **Observed** in `data/synthetic/config/seed-routing.json`: R12 is SYS-013, R13 is SYS-023, R14 is SYS-020, and R15 and R16 exist too. Building T008 as written duplicates or overwrites three merged features' routing, and its "only `sys-016/025/026.json` change" check would fail. (analysis C1) Fix: re-plan CR-F042-01 with the next free ids (R17 onward), re-approve G3, then update T007 and T008.
- `tasks.md` T001, T012, T014, T016, T031 (plan DEC-F042-09): the tasks give the mocks ports 3448, 3449 and 3450. **Observed** in `scripts/local-system/system-definition.ts`: 3448 is held by the F-041 SaaS mock, 3449 by the F-027 reports mock, and 3450 by the F-037 consultation-portal mock. T001's own port check would stop the build at the first task. The T-DIR-01 mutation string `127.0.0.1:3448` is wrong too. (analysis I2) Fix: choose free ports in the plan, then update the tasks.
- `tasks.md` L26 and T035 against `plan.md` DEC-F042-01: the plan records, as decided, that the pack-version task comes early. The tasks put it last and label that a Proposal for G4. A task list cannot override an approved plan (A4 rule 1), so approving G4 does not settle it. (analysis I1) Fix: either amend DEC-F042-01 at G3 to accept the late bump, or move T035 early.
- `tasks.md` L7, T009 and the answer-key test tasks (T017, T019, T021, T023, T025, T027): constitution 1.6.0 P10 (**Observed** at `.specify/memory/constitution.md` L167) requires every test that checks seeded records to count the answer-key cases it ran and fail when the count is zero. No task asks for this. The plan's Constitution Check was made against 1.4.0. (analysis D1) Fix: add the count-and-fail-on-zero rule to each answer-key test task, or add one shared helper task before T017. Re-run the Constitution Check against 1.6.0.
- `tasks.md` T009 (T-KEY-02 exemption), T019 (`CT-WH-LOAD-OWN`), T027 (`CT-RP-PUSH-OWN-NARROWER`), T031 (T-DCF-01): these tests take expected results from a record made up at run time, or from a made-up eight-class record. P10 says expected results come from the answer key. This matches the F-041 case the amendment log cites. (analysis D2) Fix: seed the `own-G` commitment and the eight-class item through the generator, with answer-key entries, and remove the exemption. Alternatively, record a person's decision before G4 that these tests are outside P10.

## Worth fixing

- `tasks.md` T001 and T035: "**Observed** `2.10.0`, giving `2.11.0`" is wrong. **Observed** in `data/synthetic/config/pack.json`: `2.31.0`. The "Observed" label is false even though the tasks say to re-read the value. Correct it to 2.31.0 and 2.32.0. (analysis I3)
- FR-007a is not tagged in any task or in the Coverage table (only FR-007b is). The work is present in T023 and T024, but the traceability check reads task IDs, so FR-007a would show as uncovered. Add it to T023, T024 and the table. (analysis U1)
- Spectral contract lint has not run, although the plan required it before G3 (P5). T002 and T038 defer it to a person. A person should run it and record the result before G4. (analysis G1)
- `spec.md` SC-011 includes "integration console sample calls", but the console belongs to F-047 and no task here tests it. Note in T038 that F-047 carries that part. (analysis G2)
- T029 T-RATE-01 reads "a limit of 4 a minute holds back the third call" without saying it is 2 per user. Add "(2 a user)". (analysis A1)
- T038 should list the nine proposed glossary terms in its hand-offs. T035 and T037 name files not in the plan (`tests/helpers/pack-version.ts`, `S/sandbox-handoff.md`, `docs/runbook-f042.md`, `docs/release-notes/F-042.md`); list them under "Plan documents updated". Mark T005 and T006 `[P]` consistently with the "Parallel opportunities" text. (analysis U2, U3, F1)
- `analysis.md` is internally consistent: it states "Critical Issues Count: 4" in one place. This review counts 5 because I split D1 and D2 and added the pack-order and port items as separate blockers. The 4 critical findings in the analysis stand; I1 and I2 are blocking here.

## Checked and found sound

- Tests come before the build in every pair (T003/T004 through T037); the regression guards are named, each with one mutation (E05 check 2).
- Every access rule has both a grant and a refusal test: T019 (`exec-R`, `own-G`), T023 (`retail-G`, `net-G2`, 401, 403) and T027 (`retail-G`, `own-G`).
- Each connector has contract tests, the five fault modes (T029), a data class filter test (T017, T021, T025, T031) and a request identifier test (T019, T031); a failed load does not report success (E05 check 5).
- Tests use synthetic data only (T007 name screening and no customer, premises or government identifier checks).
- The sandbox hand-off is recorded in T031 (T-PAR-01 `not run, no sandbox`), T037 and T038 (E05 check 7).
- No task writes a human-owned file; the catalogue is read only; no CI workflow is needed; no new package. The count is 38, within the 40-task limit.
- Every task names its requirement IDs, files and test. Each task row in the Coverage table has a matching task, and every test task is placed before its build task.
- G3 passes as the analysis recorded; I relied on that record and did not re-run the gate for G4.
