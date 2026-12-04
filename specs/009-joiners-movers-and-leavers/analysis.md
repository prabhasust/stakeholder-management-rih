# Specification Analysis Report — 009-joiners-movers-and-leavers

**Ready for review.** Read-only analysis of `spec.md`, `plan.md` and `tasks.md` (with `data-model.md` and
`test-strategy.md` for test ids), run 2026-12-04 under `prompts/analyze-report.md`. No artifact was changed.

Critical Issues Count: 0

## Re-check after tasks feedback 1 (2026-12-04)

`tasks.md` was revised for `review/tasks-feedback-1.md` (still 60 tasks; no task added). The report below is the
original run; this table says which findings still hold. **Observed** this session: `check_traceability.py
--feature 009 --stage tasks` → TRACEABILITY PASSED (report regenerated to `traceability.md`);
`check_gate.py --feature 009 --gate G3` → GATE CHECK PASSED (WVR-001 note).

| ID | Status | Where |
|---|---|---|
| I1 | Decided by the product owner: "exactly one" means one per replica when hosted; the single-replica suite asserts exactly one. Recorded for the next spec revision | `checklists/spec-changes.md` SC-1; no task change |
| C1 | Resolved | T025 (`account_disabled`, `token_predates_change`) and T029 (`membership_unconfirmed`, 503 tested directly) assert one F-004 FR-011 log entry with reason and request identifier and no name, address or token; T031 builds it |
| C2 | Resolved | T046 runs `every-change-kind.yaml` and each `elevation-*.yaml` and asserts 100% actual = expected in each run report; T052 ELV-01 uses `elevation-never-approved.yaml` |
| D1 | Resolved | Task-format note: first failing run recorded in `implementation-notes.md` as Observed |
| X1 | Still holds (Observed: the F-006 and F-007 paths are absent). T001 now also checks `access-decision-source.ts`, `ring-fencing-surfaces.ts` and `access-ring-fencing-pack.test.ts` | T001 |
| D2 | Covered by the task-format note (a case not seen to fail is reported as a P10 gap) | Task-format note |
| C3 | Resolved | T028 ROLE-01 names the `acting_role_start` / `acting_role_end` records and answer-key entries |
| C4 | Resolved | T007 GEN-03 asserts `SYS-001` on change entries and `SYS-012` on elevation entries |
| U1 | Resolved | T016 splits `throttled` into within and beyond `retryLimit` |
| U2 | Resolved | T005 cites the schema's `baseUrl` pattern |
| U3 | Resolved | T001 (as X1) |
| I2 | Resolved | Coverage row FR-019 lists T046 (and T052) |
| I3 | Resolved | T052 has no `[P]`; Dependencies and Parallel examples say it starts after T048 |
| I4 | Still holds (LOW; accept or note as a plan deviation at implement) | T010 |
| I5 | Still holds (LOW); recorded for the next spec revision | `checklists/spec-changes.md` SC-2 |

Also applied from the independent review (`reviews/tasks-review.md` pass 1), not in this report's findings:
`getUserAccount` fault modes and 404 in T016 and T018; request identifier for both new reads in T015 and T018; delta
rows copied into the F-004 files in T056.

Findings now open: 3 (X1 MEDIUM, a precondition handled by T001's stop; I4 and I5 LOW). CRITICAL 0, HIGH 0.

## Checks run (Observed, this session)

| Check | Result |
|---|---|
| `python3 governance/scripts/check_gate.py --feature 009 --gate G3` | GATE CHECK PASSED (WVR-001 note) |
| `python3 governance/scripts/check_gate.py --baseline` | GATE CHECK PASSED |
| `python3 governance/scripts/check_traceability.py --feature 009 --stage tasks` | TRACEABILITY PASSED: no requirement without a task, no task without a trace id, no id outside the spec |
| `plan.md` hash against `G3.yaml` | Match (`46a531946b71`) |
| Every `TS-F009-*` id in `test-strategy.md` (65 ids) appears in a task | Yes (checked by grep, then by hand against tasks.md) |
| `.specify/scripts/bash/check-prerequisites.sh` | **Not run**: the file is not executable and running it through `bash` was refused by this session's permission settings. The feature folder was taken from `.specify/feature.json`, and the three files were confirmed present by hand |

## Findings

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| I1 | Inconsistency | MEDIUM | spec.md SC-007, FR-025 "Once per outage", SC-011; plan.md "Cost, run and support impact"; test-strategy TS-F009-EVT-03, HLT-06; tasks T021 | The spec says "exactly one" `permission.change` per observed change (SC-007) and one `flow.failed` per outage (FR-025, SC-011). Plan feedback 1 item 4 (a person's decision) accepts that two hosted replicas may each send one, and EVT-03 and HLT-06 assert "at most 1 per replica". The simulated suites run one replica, so T042 and T043 still assert exactly one. The spec text was not updated, so the approved spec and the approved plan say different things for hosted runs | Approver: confirm at G4 that SC-007 and SC-011 mean "per replica" when hosted. Record a spec change for the next spec revision. No task change |
| C1 | Coverage gap | MEDIUM | spec.md FR-011 ("Each request refused because of an access change MUST be logged as F-004 FR-011 says"); tasks T025 to T030 | No task asserts that refusals log their new reasons (`membership_unconfirmed`, `account_disabled`, `token_predates_change`, data-model §3). T030 checks only what is *not* logged (no record contents, no directory id) | Add an assertion to T025 and T029 (or T030): each refusal writes one F-004 FR-011 log entry with its reason and no name, address or token |
| C2 | Coverage gap | MEDIUM | spec.md SC-009, FR-019 item 10; tasks T046, T048, T052 | SC-009 requires a scenario run that plays **every** FR-019 change kind and shows 100% actual = expected in the run report. T048 puts items 1 to 9 in `every-change-kind.yaml`, and T046 runs only that file. The item 10 elevation files are used by T052, but no task checks their engine run report | Extend T046 to run the elevation scenario files too, or add to T052 an assertion that each elevation file's run report shows 100% actual = expected |
| D1 | Constitution (P10) | MEDIUM | tasks.md task-format note (line 12); T057, T058 | P10 says "Record that first failing run (the command and the failure seen) as Observed evidence." The tasks say "runs it and sees it fail", but no task says where to record it. This is a gap in what the tasks ask for. Nothing in them conflicts with P10 | Add one line to the task-format note: record each first failing run (command and failure) in `implementation-notes.md` |
| X1 | Precondition (Observed) | MEDIUM | plan DEC-F009-06; tasks T001 | These F-006 and F-007 paths are absent on `sdd/F-009`: `packages/access-model/`, `services/bff/src/access/access-controlled-records.ts` and `services/bff/src/documents/` (Observed with `ls`). Implement will stop at T001, as the tasks intend. This is not a defect in the artifacts | Coordinator: merge F-006 and F-007 into `sdd/F-009` before implement |
| D2 | Constitution (P10) | LOW | tasks T040 | T040 (TS-F009-RFP-01) is written after the seam (T031). Its mover cases for record surfaces may pass on the first run, and only the documents case fails until T041 | When T040 runs, report any case not seen to fail as a P10 gap |
| C3 | Coverage | LOW | spec.md Story 4 sc. 1, FR-006; data-model §2; tasks T028 (TS-F009-ROLE-01) | The pack has no lasting role gain or loss kind, only `acting_role_start` / `acting_role_end`. T028 does not say which pack record ROLE-01 uses, but the brief says all test data comes from the pack | Name the `acting_role_*` records (or the answer-key entry) as the source of ROLE-01's user |
| C4 | Coverage | LOW | spec.md FR-021; tasks T008, T010; TS-F009-GEN-03 | FR-021 names the backends for each entry: SYS-001, SYS-006, SYS-004 and SYS-012 for elevations. T010 adds SYS-004 and SYS-006. Nothing asserts SYS-001 on change entries or SYS-012 on elevation entries | Add `seededBackends` assertions for SYS-001 and SYS-012 to GEN-03 in T007 |
| U1 | Ambiguity | LOW | tasks T016 (`throttled`) | "then succeeds or reports `throttled`" leaves the expected outcome open, so the test is non-deterministic | Split into two cases: 429 within the retry limit → success; 429 beyond it → `throttled` |
| U2 | Ambiguity | LOW | tasks T005 | "or any other host pattern" is unclear. The rule is the `baseUrl` pattern in `contracts/environment-profile-directory-pickup.schema.json` plus "loopback only in a simulated profile" | Cite the schema pattern instead |
| U3 | Underspecification | LOW | tasks T001, T033, T040 | T001 checks three F-006/F-007 paths. T033 also needs F-006's `services/background/src/adapters/access-decision-source.ts`, and T040 needs `ring-fencing-surfaces.ts` | Add both paths to T001's checklist |
| I2 | Inconsistency | LOW | tasks.md Coverage row FR-019; traceability.md | The tasks.md Coverage table lists T007, T009 and T048 for FR-019. The generated `traceability.md` also lists T046 | Add T046 to the FR-019 row |
| I3 | Inconsistency (ordering) | LOW | tasks T052 `[P]`; "Story phases … independent" | T052 is marked `[P]` ("waits on no open task") but uses T048's elevation scenario files (US5). The Dependencies section notes this, but the `[P]` marker and "independent" contradict it | Drop `[P]` from T052, or say US6 starts after T048 |
| I4 | Inconsistency | LOW | plan "F-005 records … Extended by configuration for FR-020"; tasks T010 | T010 edits `data/synthetic/hub-records.ts`, a code file that exists (Observed). The plan says configuration only | Accept, or note it in `implementation-notes.md` as a plan document deviation |
| I5 | Terminology / status | LOW | spec.md Q6, Q7, FR-025, FR-027, A-05 | The spec still marks Q6 and Q7 "(assumed - pending review)". G2.yaml decided them, and plan "G2 carry-ins" records that | None now. Clear the marks at the next spec change |

## Coverage summary

All 29 FRs, 3 NFRs and 13 SCs have at least one task. Every SC is reached through its `TS-F009-*` tests.

| Requirement | Has task? | Task ids | Notes |
|---|---|---|---|
| FR-001 | Yes | T001, T002, T019, T022, T025, T031–T034 | |
| FR-002 | Yes | T002, T003, T025, T031, T032, T034 | |
| FR-003 | Yes | T002, T020, T024, T025, T031, T032, T034 | |
| FR-004 | Yes | T019, T022, T026, T031, T037, T038 | |
| FR-005 | Yes | T001, T027, T031, T032, T039–T041 | |
| FR-006 | Yes | T026, T028, T031–T033 | C3 |
| FR-007 | Yes | T005, T006, T019, T029, T031, T060 | |
| FR-008 | Yes | T030, T035, T036 | |
| FR-009 | Yes | T027 | Test only; no write path is added |
| FR-010 | Yes | T016, T018–T020, T022, T024, T029–T031 | U1 |
| FR-011 | Yes | T020–T023, T025, T029, T031, T042, T044 | C1 resolved (refusal logging in T025, T029) |
| FR-012 | Yes | T017, T018, T024, T030, T056, T058, T060 | |
| FR-013 | Yes | T020, T024, T045, T047 | |
| FR-014 | Yes | T011, T013 | |
| FR-015 | Yes | T011, T013, T015, T016, T018, T056 | |
| FR-016 | Yes | T011, T013, T056 | |
| FR-017 | Yes | T012, T014, T046–T048 | |
| FR-018 | Yes | T046, T049 | |
| FR-019 | Yes | T007, T009, T046, T048, T052 | I2 resolved |
| FR-020 | Yes | T007, T010 | I4 |
| FR-021 | Yes | T007, T008 | C4 |
| FR-022 | Yes | T007, T009 | |
| FR-023 | Yes | T007, T009, T060 | |
| FR-024 | Yes | T007, T009 | |
| FR-025 | Yes | T005, T006, T021, T023, T043, T044, T059 | I1 |
| FR-026 | Yes | T001, T051, T052, T054, T055 | |
| FR-027 | Yes | T005, T006, T017, T050, T053 | |
| FR-028 | Yes | T052, T054, T055 | |
| FR-029 | Yes | T052, T053, T055 | |
| NFR-001 | Yes | T005, T029, T057 | |
| NFR-002 | Yes | T035, T057 | Reading level checked by a person at G5 |
| NFR-003 | Yes | T007, T057 | |
| SC-001 | Yes | T025, T032 | CONF-02, CONF-03, CONF-09, JOB-01, JOB-02 |
| SC-002 | Yes | T026 | JNR-01, JNR-02 |
| SC-003 | Yes | T027, T039 | MOV-01, MOV-02 |
| SC-004 | Yes | T028 | ROLE-03 |
| SC-005 | Yes | T025 | LVR-01 |
| SC-006 | Yes | T027 | MOV-04 |
| SC-007 | Yes | T042 (T021 for replicas) | I1 |
| SC-008 | Yes | T007 | GEN-01 to GEN-03 |
| SC-009 | Yes | T046, T048, T052 | C2 resolved after tasks feedback 1: item 10 run reports checked in T046 |
| SC-010 | Yes | T019, T029 | CONF-01, CONF-08 |
| SC-011 | Yes | T021, T043 | I1 |
| SC-012 | Yes | T015, T016 | |
| SC-013 | Yes | T050–T052 | ELV-01 to ELV-08, MCK-05 |

**Requirements without tasks**: none. **Unmapped tasks**: none. T004 and T049 to T060 carry out-of-scope ids,
documents or a person's actions, as tasks.md "Coverage" states.

## Constitution alignment

No principle is breached. P10 has a gap in what the tasks ask for (D1) and one likely gap at run time (D2). The
tasks follow the plan's Constitution Check rows P1 to P20. Observed: no task writes a human-owned file, and the
`environments/` profiles are left to a person (DEC-F009-07). T002 and T003 change G3-approved plan documents
because G3's notes tell them to. AGENTS.md "Stale approvals" covers this.

## Metrics

- Total requirements: 45 (29 FR, 3 NFR, 13 SC)
- Total tasks: 60 (T001–T060)
- Coverage: 100% of requirements have ≥ 1 task (SC-009 fully since tasks feedback 1)
- Ambiguity count: 2 (U1, U2)
- Duplication count: 0
- Critical Issues Count: 0
- Findings at the first run: 15 (0 CRITICAL, 0 HIGH, 5 MEDIUM, 10 LOW); open after tasks feedback 1: 3 (X1, I4, I5)

## Next actions

(First run. After tasks feedback 1 the suggested edits below are applied; see "Re-check after tasks feedback 1".)

- No CRITICAL or HIGH finding. The approver may take G4. C1, C2 and D1 are each one-line task edits a person may
  ask for before approving. I1 needs the approver to confirm the reading, not a task change.
- Implement cannot start until DEC-F009-06 is met (X1). T001 will stop otherwise.
- Suggested edits (for a person to request; this stage changes nothing): add refusal-log assertions to T025/T029
  (C1); run the elevation files' run reports in T046 or T052 (C2); add a "record first failing run" line to the
  task format (D1); fix U1, U2, U3, I2 and I3 in the same pass.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |
| `specs/009-joiners-movers-and-leavers/plan.md` | G3 approved | `46a531946b71` |
| `specs/009-joiners-movers-and-leavers/tasks.md` | For G4, after tasks feedback 1 (first run read `3d9825a568be`) | `481c47686643` |
| `specs/009-joiners-movers-and-leavers/review/tasks-feedback-1.md` | Tasks feedback 1 | `a33de75376df` |
| `specs/009-joiners-movers-and-leavers/data-model.md` | G3 approved | `f2210ab560e6` |
| `specs/009-joiners-movers-and-leavers/test-strategy.md` | G3 | `3922bd57392d` |
| `specs/009-joiners-movers-and-leavers/traceability.md` | Tasks stage, regenerated after tasks feedback 1 | `a735fd9a9b10` |
| `governance/approvals/009-joiners-movers-and-leavers/G3.yaml` | 2026-12-04 | `73c6ee832a63` |
| `.specify/memory/constitution.md` | 1.2.0 | `37cd950b5362` |
| `prompts/analyze-report.md` | Analyze protocol | `32fb37175111` |
