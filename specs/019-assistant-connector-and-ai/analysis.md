# Specification Analysis Report — F-019 Assistant Connector and AI Controls

**Ready for review.** Analyze stage, run 1, 2026-12-05, role B07. Read-only for `spec.md`, `plan.md` and `tasks.md`: none of them was changed.

Critical Issues Count: 0

**Re-check after tasks feedback 1** (`review/tasks-feedback-1.md`, Decision TF1, 2026-12-05). `tasks.md` was revised in place (now `951fd7c4cd86`); this report was re-checked against it and the count above still holds. Finding states now:

| ID | State after TF1 |
|---|---|
| Review blocking 1 (`listAiFieldModes` not built or tested) | **Resolved**: T029 builds it, T028 tests it (T-CTL-13), T-START-01 checks all six contract operations (T010, T035) |
| Review blocking 2 (read rule for the AI controls without grant or refusal test) | **Resolved**: T028 T-CTL-12 (U1 grant on three reads; U5, no hub role, 403 and logged on each) |
| H1 | **Decided** (TF1 item 11): written G4 condition; lint result due by G5 for the tech lead (T001, T037). P5 still not passed until a person lints |
| M1 | **Resolved**: T028 T-CTL-11 |
| M2 | **Resolved**: T024 T-PERM-05 (U6, first `ust-support-administrator` in file order) |
| M3 | **Resolved**: T001 and T035 point the start-path routes' first-failing row to T019, T020, T028 |
| M4 | **Resolved**: STOP after T022 at the Phase 5 checkpoint |
| M5 | **Decided** (TF1 item 10): the coordinator lists the hashes in the G4 record; no task |
| L1 | Open, human-owned record (`G3.yaml`) |
| L2 | **Applied**: T001 seeds the G5 wording proposal in `implementation-notes.md` |
| L3 | **Applied**: T019 T-ASK-05 names the `bad_request` entry |
| L5 | **Applied**: T037 names F-028 as carrier for the web-app hop |
| L4, L6, L7 | Unchanged; no action |
| Review worth-fixing: T-INJ-01 counts and trap guard; T-ID-01 both calls; T-FLT-05 clock | **Applied** in T019 and T030 (F-002 `CircuitBreaker` clock seam, T032 passes the clock) |

Task count after TF1: 39 (G3 limit 40). New test ids not in `test-strategy.md` (`T-CTL-11` to `T-CTL-13`, `T-PERM-05`) are listed for the strategy's next revision by T039; approved plan documents were not edited (assumption, most restrictive option).

## Inputs checked

| Check | Result |
|---|---|
| `check_gate.py --feature 019 --gate G3` | **Observed** `GATE CHECK PASSED` (waiver WVR-001 in force) |
| `check_traceability.py --feature 019 --stage tasks` | **Observed** `TRACEABILITY PASSED`: no requirement without a task, no task without a trace ID, no ID outside the spec |
| Hashes of `spec.md`, `plan.md`, `data-model.md`, `test-strategy.md`, `connector-specification.md`, `mock-specification.md`, `architecture/change-requests.md`, `docs/architecture/architecture.md` against G3-pack §1 | **Observed** all equal |
| Every file that tasks.md names as existing (generator, probe, start path, F-003/F-006 artefacts, test helpers, `vitest.offline.config.ts`) | **Observed** all present |
| Test IDs in `test-strategy.md` against `tasks.md` | **Observed** every `T-…` ID of the strategy appears on a task |
| Unresolved placeholders (`NEEDS CLARIFICATION`, `TODO`, `???`) in spec, plan, tasks | **Observed** none |
| G3 conditions: 40 tasks or fewer; no task edits `spec.md`; first task parses contracts | **Observed** 39 tasks; no task writes `spec.md`; T001 parses all four contracts (lint see H1) |
| `.specify/scripts/bash/check-prerequisites.sh` | **not run** (execution not permitted in this session); the feature folder and the three files were confirmed present by listing |

## Findings

| ID | Category | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|---|
| H1 | Constitution / gate condition | HIGH | `tasks.md:28`, `tasks.md:48` (T001); `plan.md:120` (P5); `governance/approvals/019-assistant-connector-and-ai/G3.yaml:32` | The G3 note's condition (2) says "the first task parses **and lints** all contract files". T001 parses and validates them, but runs Spectral only if it is already installed, otherwise records `not run`; T037 hands the lint to the tech lead by G5 (DEC-F019-11). Tasks follow the plan, so this is not a tasks-versus-plan contradiction, but the gate condition is only half met and P5 (contract lint under GTE-ARCH-03) stays not passed. | The G4 approver either accepts the G5 deadline for the lint as a written condition (as F-007 did) or makes Spectral available before implement. No task change needed in either case. |
| M1 | Coverage gap (edge case) | MEDIUM | `spec.md:247` (edge case, P-03); `test-strategy.md`; `tasks.md` T028 | "AI is switched off while a question is in flight: the answer is still returned after the same source check; the next question gets 'AI switched off'" has no test in `test-strategy.md` and no case in any task. | Add a case to T028 (switch off between the mock's reply and the answer; expect the answer for that question and `ai_switched_off` for the next), or record it as an accepted gap at G4. |
| M2 | Coverage gap (edge case) | MEDIUM | `spec.md:246`; `plan.md:327`; `tasks.md:137` (T024 cites FS-ACC-10) | The edge case "a UST support administrator asks a question → no business record" has no test. T024 lists FS-ACC-10 but asks only as U1 to U4. **Observed**: `seeded-hub-users.json` holds two `ust-support-administrator` users, so a fixed user can be named by the A-13 rule. | Add a case to T024 (first `ust-support-administrator` in file order; every known question → `no_sources_found`), or record FS-ACC-10 as covered only through U4 by analogy. |
| M3 | Constitution (P10 test first) | MEDIUM | `tasks.md:82` (T010), `tasks.md:191` (T035) | The "five BFF routes answer through the started backend" part of T-START-01 is written in T035, after T022 and T029 build the routes; it is to be "seen failing" only by a test seam. P10 says a test written after its code is a P10 gap. Mitigated: T019, T020 and T028 already reach the routes through `startSystem()` and fail before the code. | In the first-failing-run table, point the start-path routes to T019, T020 and T028 as the failing-first evidence, and report the T035 part honestly at G5 if it is not seen failing before code. |
| M4 | Gate condition (process) | MEDIUM | `G3.yaml:32` ("The coordinator reviews at about half the tasks"); `tasks.md` | No task or checkpoint stops the run for the coordinator's mid-point review. | Make it a G4 condition: the implementer stops at the Phase 5 checkpoint (after T022, about half of 39) for the coordinator's review. |
| M5 | Inconsistency (approval record) | MEDIUM | `G3.yaml:9-31`; G3-pack §1 | `G3.yaml` hashes 11 files; the G3 pack lists 28, including `spec.md`, `test-strategy.md`, `connector-specification.md`, `mock-specification.md`, `change-requests.md` and the five ADRs, which tasks build from. `check_gate.py` therefore cannot detect drift in those files. **Observed**: their current hashes equal G3-pack §1. | List these files with their hashes in the G4 approval record (G4-pack §1 gives them). |
| L1 | Inconsistency (approval record) | LOW | `G3.yaml:8`, `G3.yaml:32` | `conditions: []` while the notes text sets two conditions. Human-owned file. | A person records the conditions in the structured field when next editing the record. |
| L2 | Terminology drift | LOW | `spec.md:240` (edge case "refused with 'bad data'"); `data-model.md:20`; `tasks.md` T019, T003 | The spec calls an empty or too-long question "bad data"; the data model, contract and tasks use `400 bad_request`, while `bad_data` (502, CR-F019-04) means a malformed reply from the assistant. An implementer may confuse the two. | Follow `data-model.md` §1 (it maps the spec phrase to `bad_request`). Propose the spec wording change in `implementation-notes.md` for G5 (DEC-F019-14). |
| L3 | Underspecification | LOW | `tasks.md:116` (T019 T-ASK-05); `test-strategy.md:17` | T019's T-ASK-05 omits the strategy's "one AI query entry `bad_request`" assertion. It is covered by T020 T-LOG-01 ("each outcome of data-model §1"). | None needed; the implementer reads T-ASK-05 from `test-strategy.md`. |
| L4 | Constitution (P10) | LOW | `tasks.md:48` (T001) | T001 tests existing approved files, so it may pass at its first run. The task records the reason and a deliberately broken copy failing. Not a behaviour change. | Accept; recorded in the first-failing-run table. |
| L5 | Underspecification | LOW | `spec.md:89` (Story 1 s6), FR-016 | "From the web app" — F-019 has no web app; T-RID-01 starts at the test client. The web-app hop is proved when F-028 builds the Ask pane. | Add F-028 as carrier for the web-app hop in T037's list. |
| L6 | Duplication | LOW | `spec.md:316`, `spec.md:318` | NFR-001 restates FR-008 and NFR-003 restates FR-015; both say so and cite the FR. | None; intentional cross-reference. |
| L7 | Style | LOW | `tasks.md:100` (T016) | T016 is marked `[P]` although it is the only test task in Phase 4. | None. |

## Coverage summary

| Requirement | Has task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 | Yes | T018, T019, T021, T022 | |
| FR-002 | Yes | T006, T018, T021 | |
| FR-003 | Yes | T018, T019, T021, T022 | |
| FR-004 | Yes | T023, T026 | Decision PF1 cases in T-SCK-06 |
| FR-005 | Yes | T007, T011, T024, T026 | |
| FR-006 | Yes | T019, T022, T024 | |
| FR-007 | Yes | T003, T005, T020, T022 | |
| FR-008 | Yes | T019, T022, T030, T032, T035 | NFR-PERF-05 [Proposed] |
| FR-009 | Yes | T003, T005, T018, T030, T031, T032 | |
| FR-010 | Yes | T028, T029, T030, T032 | |
| FR-011 | Yes | T033, T034, T038 | |
| FR-012 | Yes | T001, T004, T006, T018, T021 | |
| FR-013 | Yes | T030, T031, T033 | Sandbox half by a person (T037) |
| FR-014 | Yes | T004, T006, T033, T034 | |
| FR-015 | Yes | T004, T006, T033, T034, T036 | |
| FR-016 | Yes | T019, T021, T022, T038 | See L5 |
| FR-017 | Yes | T033, T034 | |
| FR-018 | Yes | T028, T029 | M1 closed by T-CTL-11 |
| FR-019 | Yes | T003, T005, T028, T029 | |
| FR-020 | Withdrawn | T037 | Carrier recorded (OI-05, OI-09, F-034) |
| FR-021 | Yes | T012, T018, T019, T021, T022 | |
| FR-022 | Yes | T018, T019, T021, T036 | |
| FR-023 | Yes | T004, T006, T037 | |
| FR-024 | Yes | T008, T009, T013, T014, T030, T038 | |
| FR-025 | Yes | T008, T009, T013 | |
| FR-026 | Yes | T001, T008, T013, T014 | |
| FR-027 | Yes | T008, T009, T010, T015, T035 | |
| FR-028 | Yes | T002, T003, T005, T007, T011 | |
| FR-029 | Yes | T007, T011, T012 | |
| FR-030 | Yes | T016, T017 | |
| FR-031 | Yes | T002, T007, T012, T039 | |
| FR-032 | Yes | T007, T011, T037 | |
| FR-033 | Yes | T002, T024, T026, T037 | Sandbox run by a person |
| FR-034 | Yes | T025, T027 | |
| NFR-001 | Yes | T019, T035 | |
| NFR-002 | Yes | T010, T015, T035 | |
| NFR-003 | Yes | T004, T036 | |
| NFR-004 | Yes | T002, T035, T039 | |
| SC-001 to SC-015 | Yes | per `tasks.md` "Success criteria to test tasks" | SC-013 sandbox part by a person (T-WRT-03) |

Requirements without tasks: none. Tasks without a mapped requirement: none.

## Constitution alignment

No principle is breached. Conditions, not breaches: P5 lint not run (H1); P10 start-path part written after code (M3, mitigated); P14 AI spend cap not built here, kept by the sandbox block and carried by OI-05 / OI-09 (**Decision SF1** Q4, **Decision SF3**); P6, P7, P9, P12 conditions as listed in the plan's Constitution Check.

## Metrics

- Total requirements: 38 (FR-001 to FR-034, FR-020 withdrawn; NFR-001 to NFR-004); success criteria: 15
- Total tasks: 39
- Coverage: 100% (37 of 37 active requirements have at least one task; FR-020 carried by T037); 15 of 15 success criteria mapped to test tasks
- Ambiguity count: 1 (L2)
- Duplication count: 1 (L6)
- Critical issues: see the count at the top of this report (the only place it is stated)

## Next actions

- No CRITICAL finding: implement may start once G4 is approved.
- H1, M4 and M5 are decided by TF1 (see the re-check table): the G4 record carries the Spectral condition (due by G5) and the hash list; `tasks.md` carries the Phase 5 stop.
- M1 and M2 are closed by the tasks revision (T028 T-CTL-11, T024 T-PERM-05).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` | re-approved at G3 | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/plan.md` | G3-approved | `c208ad21735d` |
| `specs/019-assistant-connector-and-ai/tasks.md` | run 1 read `fbbd32f30563`; revised after TF1 | `951fd7c4cd86` |
| `specs/019-assistant-connector-and-ai/review/tasks-feedback-1.md` | Decision TF1, 2026-12-05 | `7cb7b98e89b3` |
| `specs/019-assistant-connector-and-ai/data-model.md` | G3-approved | `f6b9c6df9588` |
| `specs/019-assistant-connector-and-ai/test-strategy.md` | G3 pack | `a6d5fe2e7916` |
| `specs/019-assistant-connector-and-ai/architecture/change-requests.md` | G3 pack | `a528ee34e31a` |
| `.specify/memory/constitution.md` | 1.4.0 | not hashed |
| `governance/approvals/019-assistant-connector-and-ai/G3.yaml` | 2026-12-05 | not hashed |
| `prompts/analyze-report.md` | Unversioned | not hashed |
