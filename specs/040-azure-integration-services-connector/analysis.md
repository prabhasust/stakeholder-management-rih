# Specification Analysis Report — F-040 Azure Integration Services Connector

**Ready for review (G4).** Run 2, 2026-12-08, after tasks feedback 1 (`review/tasks-feedback-1.md`). Run 1 was by the analyze agent (role B07). This re-check was made by the agent that applied the feedback, so it is **not** an independent review of those edits.

Critical Issues Count: 0

**Checks behind this report** (**Observed** in this session unless marked):

- `python3 governance/scripts/check_gate.py --feature 040 --gate G3` → `GATE CHECK PASSED`.
- `python3 governance/scripts/check_traceability.py --feature 040 --stage tasks` → `TRACEABILITY PASSED`; `traceability.md` regenerated from it.
- `test-strategy.md` has 66 test rows: 64 simulated test IDs plus T-SBX-00 and T-SBX-01. `tasks.md` adds one more, T-PAR-01 (T045, which adds its row).
- `governance/decisions/` holds `WVR-E2E-01-full-test-runs.md` and `WVR-PERF-01-speed-tests-end-to-end.md` (merge `d1f5e9b`). The summary in `tasks.md` "Which tests to run" was compared with both files and with DEC-TEST-LOAD-01.
- No build, test, lint or type check was run (planning only).

## Tasks feedback 1: where each point went

| Point | Where |
|---|---|
| B1 data-class filter on a workflow call | T033 (both cases), T034 |
| B2 sandbox parity suite | T045 (new, before T040); T040 names the command; T045 updates the quickstart |
| Mover check, `"F-040"`, `checkedBy` | T035 |
| Ajv 2020 for the seed schema | T013, T018, T019 |
| T-SEED-07 before-values and mutation | T006, T013 |
| `local-start-simulation.test.ts` | T022 |
| Four unhappy paths | T029 to T032 |
| Request id on listing and forward | T029 |
| Both halves of T-LIM-01 | T030 |
| Loopback guard in a shared setup | "Tests" paragraph, T036, T045 |
| "`general` is approved" wording; T039's list | T004, T039 |
| Task numbers in "Required task types"; T043 as the full run; test ID count | `tasks.md` table and "Which tests to run"; this report |
| H1 change request | T044 (new, before T009); T011 and T012 keep F-004's tests passing |
| M3, M4, L5 | `tasks.md` "Tasks gate decisions"; T001, T040 |

**Reviewer notes** (for the approver):

1. **B1, second case.** All six message fields are classed `general`, so no required field can be unapproved while `["general"]` is approved. T033 tests that case by approving only `general-personal`; the planted-field case uses `["general"]` as asked. T026 arranges T-DCF-04 the same way.
2. **Documents the feedback asks to change.** `quickstart.md`, `data-model.md`, `contracts/messaging-port.md` and `threat-model.md` are G3-approved, so they are changed by tasks (T004, T045), not at this gate. The stale G3 report that follows is the expected kind (AGENTS.md).
3. **Mover check.** The ring-fencing pack's own mover token comes from a fake verifier, which any mock would refuse. T035 therefore issues the mover's token from the identity mock that the messaging mock trusts.

**Also found and fixed in this re-check**: F-040's vendor contract is not listed in `scripts/local-system/served-contracts.ts`, so `tests/contract/served-contracts.test.ts` is expected to fail on this branch (**Inferred** from reading both; fixed in T001). The pack is at 2.11.0 since the base merge while T006 said 2.10.0 (T006, T042 corrected). One mock access-rule reference pointed at the wrong task (T017, now T021).

## Findings still open

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| L1 | Inconsistency (within spec) | LOW | `spec.md` FR-028 vs FR-004 and Story 5 scenario 3 | FR-028 gives only the test-only-class result for the malformed fixture. T016 asserts both results | Align at the next spec revision |
| L3 | Terminology | LOW | `spec.md` FR-006; `contracts/messaging-port.md` | Plain-English error and state names differ from code names; the mapping is written in `data-model.md` §1 | No change; T039 checks it |
| L4 | Open vendor facts | LOW | **[Confirm]** markers in the plan documents | Not yet checked against Microsoft documentation (DEC-F040-09); no effect in simulated mode | T040 carries them to the sandbox hand-off |
| L6 | Coverage note | LOW | T035 | T-RFP-01 and TS-F009-RFP-01 belong to F-009's pack, not `test-strategy.md` | No change |
| L7 | Record wording | LOW | `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | The file still opens "Needs input" and has no "Approved by" line, although it quotes the owner's decisions. F-040 runs no load test either way | A person tidies the record |

Closed since run 1: H1 (decided; T044), M1 (numbers corrected), M2 (waivers in the checkout), M3 and M4 (decided), L2 (`[P]` markers match the parallel list), L5 (decided).

## Coverage summary

**Requirements**

| Requirement | Task IDs (build; test) |
|---|---|
| FR-001 | T024, T028, T034; T023, T026, T033 |
| FR-002 | T044, T009, T011, T012, T022, T027; T010, T022, T026 |
| FR-003 | T019, T028; T018, T026 |
| FR-004 | T005, T019, T031; T018, T029 |
| FR-005 | T028, T032, T034; T030, T033 |
| FR-006 | T027, T028; T023, T026 |
| FR-007 | T025, T031, T034; T023, T026, T029, T033 |
| FR-008 | T014, T025; T013, T023 |
| FR-009 | T014, T019, T025; T013, T018, T023, T035 |
| FR-010, FR-011 | T024; T023 |
| FR-012 | T020, T027; T018, T026, T029, T033, T045 |
| FR-013 | T004, T024, T039; T023, T039 |
| FR-014 | T001, T021; T001, T007, T018, T023 |
| FR-015 | T024; T023 |
| FR-016 | T032, T045; T030, T045 (sandbox run by a person: T040) |
| FR-017 | T024, T034; T023, T033 |
| FR-018 to FR-022 | T001, T012, T019 to T022; T018, T022, T035, T036 |
| FR-023 to FR-027 | T014, T015, T042; T013, T018, T042, T043 |
| FR-028 | T017; T016, T036 |
| FR-029 | T015, T039, T040; T013 |
| NFR-001, NFR-004 | T024; T023 |
| NFR-002 | T008, T032; T008, T023, T030 |
| NFR-003 | T043; T036, T043 |

**Success criteria**: SC-001 T026; SC-002 T026, T029; SC-003 T018, T030; SC-004 T023, T026, T029, T033; SC-005 T023; SC-006 T013; SC-007 T016; SC-008 T022; SC-009 T026, T029, T033; SC-010 T010, T018, T026; SC-011 T042; SC-012 T018.

**Acceptance scenarios** (all 52)

| Scenario | Test, in order of scenario number |
|---|---|
| Story 1, 1 to 7 | T-PUB-01; T-PUB-02; T-REC-02; T-DUP-01; T-REC-03; T-ID-01 and T-ID-02; T-OPS-01 and T-OUT-01 |
| Story 2, 1 to 8 | T-MAL-01 and T-MAL-02; T-HELD-01; T-FLT-01 and T-MCK-07; T-FLT-02; T-FLT-03; T-FLT-04; T-FLT-05; T-FLT-06 |
| Story 3, 1 to 4 | T-WFL-01; T-WFL-01; T-WFL-01; the data-class cases of T033 |
| Story 4, 1 to 9 | T-MCK-01; T-CTR-01 and T-CTR-02; T-SEED-02 and T-SEED-03; T-MCK-08; T-SEED-03 and T-SEED-06; T-SEED-04; T-SEED-01; T-SEED-02 and T-DCF-03; T-SEED-03 |
| Story 4, 10 to 17 | T-MCK-04; T-MCK-06; T-MCK-02; T-RID-01; T-MCK-05; T-MCK-03; T-MCK-09; T-SEED-05 and T043 |
| Story 5, 1 to 4 | T-KEY-01; T-KEY-01; T-KEY-01; T-KEY-02 |
| Story 6, 1 to 6 | T-DCF-03; T-DCF-04; T-MODE-01; T-MODE-02; T-MODE-03; T-PAR-01 (sandbox half by a person) |
| Story 6, 7 to 12 | T039 (document check) with T023's defaults case; T-CTR-02; T-MAP-01; T-TLS-01; T-LIM-01; T-OFF-01 |

**Edge cases**: nine of the ten map to a test (T-DCF-03 and T033; T-SEED-06 and T-SCOPE-01; T-KIND-01; T-DUP-01; T-HELD-01; T-HELD-02; T-SIZE-01; T-MCK-08; T-MCK-02). The tenth, "the connector promises no order", is a non-promise with nothing to assert; it is written in `connector-specification.md` §10.

**Requirements without tasks**: none. **Out-of-scope or partial baseline IDs**: carried to hand-off notes by T040, as the spec's coverage table says.

## Constitution alignment

No breach found.

- P1: every FR, NFR and SC has a task and a test task.
- P3: the one change to another feature's approved artifact now has a change request (T044).
- P5: T001 and T007 check the contracts before code; the contract lint is still a G5 item (DEC-F040-10).
- P6, P7, P19: refusals (T023 to T025) are built before any send path.
- P10: failing tests come before code; tests that pass from the start are named regression guards with one mutation.
- P18: mock before connector; live refused; sandbox run by a person.
- Part B Art. 2.4: no task writes a human-owned file.

## Unmapped tasks

None.

## Metrics

- Total requirements: 45 (FR-001 to FR-029, NFR-001 to NFR-004, SC-001 to SC-012); coverage 100%.
- Total tasks: 45 (T001 to T045, 10 phases).
- Open findings by severity below critical: HIGH 0, MEDIUM 0, LOW 5.

## Next actions

- A person decides G4. After approval, implement follows.
- LOW items wait for the next revision of their files.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/040-azure-integration-services-connector/tasks.md` | after tasks feedback 1 | `1ce05eee21b8` |
| `specs/040-azure-integration-services-connector/spec.md` | re-approved with G3 | `9975a6e7c998` |
| `specs/040-azure-integration-services-connector/plan.md` | G3 approved | `fb6fbbad3d49` |
| `specs/040-azure-integration-services-connector/data-model.md` | G3 approved | `7d476d44458b` |
| `specs/040-azure-integration-services-connector/contracts/messaging-port.md` | G3 approved | `5bfeb41691a9` |
| `specs/040-azure-integration-services-connector/test-strategy.md` | plan stage | read, not hashed |
| `specs/040-azure-integration-services-connector/review/tasks-feedback-1.md` | 2026-12-08 | read, not hashed |
| `governance/decisions/` (WVR-E2E-01, WVR-PERF-01, DECISIONS.md) | 2026-12-08 | read, not hashed |
