# Independent review: tasks gate

Pass: 1

Blocking findings: 5

Reviewed `tasks.md` (hash `b3c1e893aa79`, the same as the one `analysis.md` cites) and `analysis.md`. I used E05 and the tasks/analyze list in `prompts/author-self-check.md`. **Observed**: `check_gate.py --feature 032 --gate G3` printed GATE CHECK PASSED. I re-checked the analysis findings against the files and they hold. The analysis report rates only C1 as critical. I rate the items below as blocking because approving them as written would build the wrong thing or leave a decision undecided.

## Blocking
- `tasks.md:172` (T074), `:186` (T085); `test-strategy.md:52` (T-PIC-01): P21 requires pictures of every state `plan.md:134` lists. The plan lists seven: loading, empty, unread, all read, error, **capture summary shown** and risk escalation fixed. T074 lists six and omits "capture summary shown". It also does not say the pictures come from the system started by `npm run start:local`, and it does not name the light theme. Fix: edit T074, T085 and T-PIC-01 to all seven states, the light theme of `design/design-system.md`, and pictures from the started system.
- `tasks.md:131-132` (T055, T056) against `:143` (T064): T064 must record T055 and T056 as passing at the end of Phase 5. T055 needs the notification operations that T080 builds in Phase 7. T056 needs one delivery of each of the 6 kinds, and those raise paths are built in Phases 8 to 11 (T087/T088, T091, T094, T101). T064 cannot be met as ordered, or the tests would be wired by hand. Fix: move T055 and T056, or their pass record, to a closing run after Phase 11 (T108 or a new task). Alternatively, split each into a Phase 5 part (mock and job) and a closing part (doors and per-kind).
- `tasks.md:131, :272` (T055, hand-offs); `analysis.md` U1: OI-F032-SVC-OUTBOX is still open (SYS-006 `acts_as` does not list the job's use), so the `notification-send` job is refused at registration. Only T097 is marked expected-blocked, but many tests need the sending job: T035/T107, T051, T053, T054, T056, T086, T090, T093, T096 and T104. No task says how these run while the job is refused. This is a G3 condition for this gate. Fix: a person closes OI-F032-SVC-OUTBOX before implement starts. Otherwise `tasks.md` marks every job-dependent test expected-blocked, as T097 is, and says they are not counted as passing.
- `governance/approvals/032-notifications/G3.yaml` notes against `plan.md:476`: G3 required that the tasks stage change `plan.md` line 476 to "six operations on five paths". `plan.md:476` still reads "Five doors and two screens", and no task makes the change. The wording also clashes with `plan.md:46` and T080. Fix: add a task (or a person makes the edit) for that one line, and list it as a plan document to re-approve at G5.
- `tasks.md:231-232` (T099, T100); `change-requests.md:47-56` (CR-F032-03): the change request also requires F-021's TS-15 and TS-16 answer-key expectations to gain consulted recipients, and a `readReminderConsulted` read in CON-08. No task does either. T099 changes F-021's rule R-4 without updating F-021's tests, so those tests go red or get weakened to pass. T100 names the background adapter and RS-23 but not `connectors/record-store/`. Fix: add both to T099/T100 or a new task, with a test written before the build.

## Worth fixing
- `tasks.md:228` (T096); `spec.md:408` (A-02); `data-model.md:32,:120`; `plan.md` DEC-F032-10: the spec says reminder local time is the hub's configured time zone setting, but the tasks and plan fix it to "Canberra" (`canberraDay`). That puts a client-specific value in code (P16). Fix: read the time zone setting, or record Canberra as that setting's default, and word T096 to match.
- `tasks.md:101` (T044) and `:246` (T106): both register the three probe door ids in the same file, and T044 does it before the doors exist (T080). `npm run probe` may fail at the Phase 3 to 6 checkpoints. Fix: keep one registration, after T080.
- `tasks.md:217,:219,:243`: `BRU-008` and `BRU-012` should be `BRU-08` and `BRU-12`, as in the spec.
- `tasks.md:256-257` (T111, T112): both are `[P]` but write the same file, `implementation-notes.md`. Remove `[P]` from one.
- `tasks.md:255` (T110), `:265` (T120), `:245` (T105): the tags are wrong. T110 should be tagged FR-027 and SIM-MCK-12. T120 is tagged FR-032. T105 lacks FR-013, although the coverage table lists it there.
- `tasks.md:185` (T084), `:259` (T114): the file paths are "to be found". The G4 pack discloses this. Accept it, or fill them in.
- `tasks.md:229` (T097): FS-COM-02 cannot pass until OI-F032-CONSULTED closes, although the spec's coverage row says "Covered". The approver should know this (I2 in `analysis.md`).
- `analysis.md` line 3 and line 10 agree on one critical count. After the fixes above, the report should be regenerated, and the count line should match the findings table.
- E05 check 7 (which tests a person runs in sandbox): T070 and the hand-offs name them, but `test-strategy.md` has no per-test marker. This is advisory (ADVISORY).

## Checked and found sound
- Every test task comes before its build task, and each test task states an observable result (a response, a refusal, a count). Several record a failing run first. E05 check 1.
- Refusals and grants are both tested: T017, T054, T072, T103 to T105. E05 check 4.
- Unhappy paths are covered: fault modes (T050), hold-aside and outcome-unknown (T053), the race (T054), store outage 503 (T072), refused live mode and non-Australian location (T065, T067).
- Seeded-data tests take expected results from the answer key and fail at a count of 0 (T030, T046). The tests use synthetic data only, and T029 includes the safety scan. E05 checks 5 and 6.
- No task writes a human-owned file. T115 correctly writes no file. Catalogue and register changes are handed off to a person.
- `tasks.md` carries a coverage table for 47 FRs and 5 NFRs. `check_traceability.py` passed in the analysis run. The commands and the feature number `032` are correct.
- No skipped or deleted tests. T097 is the one expected-blocked test and is stated openly.

## Assumed defaults for the approver
No question is answered with an `(assumed - pending review)` default in `tasks.md`. The interim G3 choices (DEC-F032-09, DEC-F032-11, OI-F032-RACE, DEC-F032-13) are carried unchanged.
