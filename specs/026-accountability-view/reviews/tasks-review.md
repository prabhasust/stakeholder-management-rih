# Independent review: tasks gate

Pass: 1

Blocking findings: 2

Reviewed `tasks.md` (hash `dbdcb60bd440`, matches the analysis) and `analysis.md` against E05 and the tasks list in `prompts/author-self-check.md`. `check_gate.py --feature 026 --gate G3` passed (**Observed**; I relied on that record). I did not run the G4 check.

## Blocking
- `tasks.md` T028 (and TS-11, T-10, FR-011, SC-006): FR-011 and threat T-10 refuse three roles: hub administrator, compliance reviewer and UST support administrator. T028 tests only `admin`. SC-006 and the refusal half of the access rule (E05 check 4) are proved for one role in three. `analysis.md` C1 found this and rated it MEDIUM, but it leaves a control unproved. Fix: T028 also runs the seeded `compliance_reviewer` and the UST support administrator on all three doors (403 `not_allowed`) and checks navigation. Have T007 add the support-administrator user where it is missing (FR-018 item 9 allows this), or state in T028 that this role is a recorded gap that a person accepts.
- `tasks.md` T001 and every door test (TS-01 pass condition; contract `additionalProperties: false`; `analysis.md` C5): TS-01 requires that every reply of TS-02 to TS-15 validates against its schema, with undeclared properties refused. No task does this. T001 checks the contract file only, and T027, T038, T044 and T042 compare with the answer key but never validate a reply's shape. A door could return an extra field, for example a description or a per-owner number, and every listed test would still pass. That is the leak P-02 and P-04 guard against. Fix: T001 exposes a reply validator over the three response schemas. T027, T038, T042, T044 and T023 run each reply through it, and an undeclared property fails the test.

## Worth fixing
- `tasks.md` T029, T030 (TS-14, TS-22): `test-strategy.md` names two e2e specs, `tests/e2e/accountability-states.spec.ts` and `tests/e2e/accountability-open-record.spec.ts`. No task writes either (**Observed**, grep count 0). Unit tests cover part of the behaviour. Add them to T030 and T029, or record the omission in the notes.
- `tasks.md` T020 and `analysis.md` C2: FR-010 and the answer-key minimum require a "hidden direct read" refusal. No task sends GET for a hidden id (for example `ACV-CANARY` as `engagerGeneral`) and compares the answer with GET for a random id. T005 only checks that `refusals` is not empty, and nothing reads it. Add this GET pair and take the expected status and body from `refusals`.
- `tasks.md` T020 and T026: T020 says "fully green at T048", but T026 lists "T020 green". The read-only test needs no board door. Make the two agree (green at T026).
- `tasks.md` T051, T008 and `analysis.md` A1: "each restricted item the view returned" is ambiguous. R-11 says every restricted row read is logged, including rows off the page. Define `logged` in T008 and T051 as the rows the store returned for that request. Otherwise the test is written to whichever meaning the implementer picks.
- `tasks.md` tags (T018, T023, T025, T029, T030, T031, T034, T035, T039, T044, T045, T049, T055; `analysis.md` I1): FR-021 to FR-051 are other features' IDs written bare. F-026 has FR-001 to FR-020, so a commit `T### [FR-030]` cites a requirement the feature does not have. Write them as `F-050 FR-030` and so on, or drop them.
- `tasks.md` T044 and `analysis.md` C3: the paired column-total check compares two live replies, not the answer key, and the G3 note asked for a key field. Put the paired totals in existing `views` entries in T008, or let the approver accept it.
- `tasks.md` T001 and `analysis.md` C8: a contract fix in `contracts/` makes G3 stale for that file. Say in T001 that the fix is listed and re-approved at the code gate.
- `tasks.md` T030, T033 and `analysis.md` C6: NFR-002 asks for a Year 8 reading level and no task checks it. Add a check of `accountability-messages.ts`, or leave it as a G5 review item.
- `tasks.md` T059: it runs the named tests for T-01 to T-18 and P-01 to P-06. T-11 (TS-24, TS-09) and T-18 are tested only in the later phases. Say that T059 reports a threat with no run test as `not run`.

## Assumed defaults for the approver
| Item | Default | Where |
|---|---|---|
| Pack version is the next free minor (2.17.0 or later), settled at merge | Set only in `pack.json` (CR-F026-05) | `tasks.md` Base table |
| SC-007 95% measure left to the end-to-end pass | WVR-PERF-01 | T057, C4 |
| Sandbox parity is a person's run | T060 hand-off note | T011, T060 |
| Issue rows are not links until F-022 | OI-F026-06 | T029, T040 |

## Checked and found sound
- Tests come before the code they prove. Test tasks T012, T014, T016 to T023, T027 to T030, T038 to T040, T044 to T046 and T051 sit before their build tasks. Each names the task at which it must be green. P10 failing-first evidence is required in the notes, and T005 and T057 show a planted failure first.
- Every FR-001 to FR-020 and NFR-001 to NFR-003 has a task and a test task. Each success criterion SC-001 to SC-010 maps to a task. Traceability passes, and I agree with the "none missing" finding.
- Expected values come from the answer key, with a zero-count failure and an "answer-key minimum" table. The isolation test (T005) keeps the key out of services, mocks and apps.
- Refusal and grant are both tested for the ring-fence (T018, T039, T017) and for read-only (T020). The cursor and query limits are covered (T021). Fault tests cover all five modes against `connectorTests` (T011, T019). The sandbox hand-off is a person's run (T060). No new connector or mock. Data is synthetic only. The offline and residency check is T058.
- No task writes a human-owned file. T003 adds a script only, with no dependency. The edits to F-010's navigation catalogue and tests (T037) and to the shared `PinnedGroups` (T014, T015) are declared change requests (CR-F026-01 to 05) with their own tests.
- `analysis.md` has one critical count (0) and a coverage table that agrees with `tasks.md`. Its findings match what I saw, except that I rate C1 and C5 as blocking.
