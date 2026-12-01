# Specification Analysis Report

| ID | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|
| C1 | RESOLVED | spec.md:L95; tasks.md:T007,T011,T033 | FR-003 requires preserving caller identity and excluding connector business/access decisions. T007 now covers signed-in propagation, approved-catalogue service identity and the connector decision boundary before T011 implementation and T033 documentation. | T007 is the failing-test task; T011 remains the implementation task. |
| C2 | RESOLVED | spec.md:L110; tasks.md:T036,T038-T039,T086 | FR-018 requires an integration path between the corresponding connector and mock in simulated mode. T036 now includes end-to-end reachability through the connector with an unchanged caller contract before T038-T039 implementation. | T036 is the failing integration/contract test task. |
| H1 | RESOLVED | spec.md:L94; tasks.md:T020-T022,T025-T032 | FR-002 requires named D11/catalogue fields to be read and applied, including missing and invalid values. T020-T022 now provide fixture-backed tests for `Time-out`, `Retries and back-off`, `Retry-After` and `Circuit breaker` before T025-T032 implementation. | Named-source fixture coverage is recorded in T020-T022. |
| H2 | RESOLVED | tasks.md:T086 | T086 now uses the observed script form `--feature 002 --stage tasks`. | T086 is corrected. |
| M1 | RESOLVED | spec.md:L106; tasks.md:T048,T054,T076,T082 | FR-014 requires a visible statement of simulated limitations. T048 tests the status/quickstart limitation, T054 adds the visible field and T076 verifies the quickstart evidence. | Visible limitation coverage is recorded in T048, T054 and T076. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 | Yes | T002,T004,T006,T011,T012,T019,T033,T081-T084,T086,T087,T089 | Covered |
| FR-002 | Yes | T002,T020-T022,T025-T032,T079,T082-T084 | Fixture-backed named D11/catalogue field sourcing and missing/invalid values are covered |
| FR-003 | Yes | T007,T011,T033 | Signed-in identity, approved service identity and no connector business/access decision are covered |
| FR-004 | Yes | T008,T014,T028,T029 | Covered, including target-location refusal |
| FR-005 | Yes | T007,T013,T024,T030,T073,T082 | Covered |
| FR-006 | Yes | T009,T015,T035-T041,T082,T084,T088 | Covered |
| FR-007 | Yes | T003-T005,T042-T044,T049,T058,T069,T083-T085,T089 | Covered |
| FR-008 | Yes | T003,T016-T018,T046,T048,T050-T055,T062,T071,T074,T084 | Covered |
| FR-009 | Yes | T023,T031,T047,T055-T056,T063-T067,T082-T085,T089 | Covered |
| FR-010 | Yes | T045,T052,T070,T074,T082,T084 | Covered |
| FR-011 | Yes | T010,T016,T048,T050,T054,T057 | Mock persona scope and visible simulated limitations are covered |
| FR-012 | Yes | T001,T059-T060,T068-T069,T072,T080,T083-T085,T089 | Covered |
| FR-013 | Yes | T034,T061,T070,T075,T081,T084,T088 | Covered |
| FR-014 | Yes | T048,T054,T076,T082 | Visible limitation evidence is tested in status/quickstart output |
| FR-015 | Yes | T017,T042,T047-T048,T054,T058,T076,T082,T084 | Covered |
| FR-016 | Yes | T028,T032,T041,T079 | Covered |
| FR-017 | Yes | T061,T077 | Scoped to local suite and deferred host evidence |
| FR-018 | Yes | T036,T038-T039,T086 | End-to-end simulated connector-to-mock reachability and unchanged caller contract are covered |
| SC-001 | Yes | T004,T019-T024,T029-T030,T073,T083-T084 | Covered |
| SC-002 | Yes | T062-T067,T083-T084 | Covered |
| SC-003 | Yes | T001,T059-T060,T068-T069,T072,T080,T083-T084 | Covered |
| SC-004 | Yes | T009,T035-T040,T084,T088 | Covered |
| SC-005 | Yes | T045,T052,T070,T074-T075,T084 | Covered |

**Constitution Alignment Issues:**

- P1 Traceable requirements: PASS. FR-003 and FR-018 now map to executable test tasks before implementation.
- P10 Test first: PASS. Identity boundary, simulated connector-mock reachability, named reliability fields and simulated-limit evidence have failing tests before implementation.
- P18 Connector/mocks: No live or deployed mock scope is introduced by F-002; the split remains consistent.

**Unmapped Tasks:** None found by traceability for F-002.

**Metrics:**

- Total Requirements: 23
- Functional Requirements: 18
- Success Criteria: 5
- Total Tasks: 89
- Coverage %: 100% (23 of 23 keys have at least one task)
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 0

**Observed Checks:**

- G3 gate: passed.
- Baseline hash check: passed.
- Traceability check: passed with feature number `002`.
- The task T086 command spelling was observed to fail with `F-002` and pass with `002`.

**Sources used**

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| specs/002-connector-framework-and-mock/spec.md | Feedback-applied draft, 2026-12-01 | `2f74236774ef` |
| specs/002-connector-framework-and-mock/plan.md | G3 plan, 2026-12-01 | `c6bd4b11002a` |
| specs/002-connector-framework-and-mock/tasks.md | Task baseline | No manifest hash |
| .specify/memory/constitution.md | 1.1.0 | No manifest hash |

## Next Actions

- C1, C2, H1, H2 and M1 are resolved in `tasks.md`; no open critical findings remain.
- Run `/speckit.analyze` again and then prepare or review the G4 pack for human approval.

Critical Issues Count: 2
