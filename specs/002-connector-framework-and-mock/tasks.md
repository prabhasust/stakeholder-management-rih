# Tasks: Connector Framework and Mock Framework

**Input**: Approved feature documents under `/specs/002-connector-framework-and-mock/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/mock-control.openapi.yaml`, `quickstart.md`

**Tests**: Test tasks are included because FR-001 to FR-018 and SC-001 to SC-005 require executable evidence.

**Organization**: Tasks are grouped by user story so each priority increment can be tested independently.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the F-001 foundation and prepare the F-002 source paths.

- [x] T001 Confirm the existing F-001 root quality commands and `start:local` script in `package.json` cover the F-002 source paths; trace FR-012, SC-003.
- [x] T002 [P] Create `connectors/shared/` source placeholders in `connectors/shared/`; trace FR-001, FR-002.
- [x] T003 [P] Create `mocks/shared/` source placeholders in `mocks/shared/`; trace FR-007, FR-008.
- [x] T004 [P] Create contract-test paths in `tests/contract/`, integration-test paths in `tests/integration/` and unit-test paths in `tests/unit/`; trace FR-001, FR-007, SC-001, SC-002.
- [x] T005 [P] Confirm the mock-control contract is the source of truth at `specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml`; trace FR-007, API-01.

**Checkpoint**: F-001 foundation and F-002 source layout are identified.

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build shared types and test fixtures that every user story must use.

**CRITICAL**: No user-story implementation starts until this phase passes.

- [x] T006 [P] Add failing shared result and error-category tests in `tests/unit/connector-result.test.ts`; trace FR-001, SC-001.
- [x] T007 [P] Add failing request-context, signed-in identity propagation, approved-catalogue service identity and connector decision-boundary tests in `tests/unit/request-context.test.ts` and `tests/unit/identity.test.ts`; trace FR-003, FR-005, CHK022.
- [x] T008 [P] Add failing data-class filter tests in `tests/unit/data-class-filter.test.ts`; trace FR-004, CHK021.
- [x] T009 [P] Add failing mode guard tests in `tests/unit/mode.test.ts`; trace FR-006, SC-004.
- [x] T010 [P] Add failing synthetic persona and seed fixture tests in `tests/unit/synthetic-data.test.ts`; trace FR-011, CHK037.
- [x] T011 Implement shared connector types in `connectors/shared/types.ts`; trace FR-001, FR-003, SIM-CON-01.
- [x] T012 Implement shared result and nine-category error types in `connectors/shared/result.ts` and `connectors/shared/errors.ts`; trace FR-001, SIM-CON-06.
- [x] T013 Implement UUID v4 request context and caller correlation propagation in `connectors/shared/request-context.ts`; trace FR-005, CHK022.
- [x] T014 Implement data-class filtering and target-location refusal in `connectors/shared/data-class-filter.ts`; trace FR-004, CHK021.
- [x] T015 Implement simulated/sandbox/live mode selection and live guard in `connectors/shared/mode.ts`; trace FR-006, SC-004.
- [x] T016 [P] Add fixed synthetic personas and seeds under `data/synthetic/` for mock runs; trace FR-008, FR-011, D-04, D-05.
- [x] T017 [P] Add payload-free mock request-log types in `mocks/shared/request-log.ts`; trace FR-008, FR-015.
- [x] T018 Add mock run lifecycle types and isolated run identifiers in `mocks/shared/run-manager.ts`; trace FR-008, CHK029.

**Checkpoint**: Shared types, guard behavior and synthetic fixtures are ready for user-story work.

## Phase 3: User Story 1 - Build Connectors Consistently (Priority: P1)

**Goal**: Provide one predictable result, retry, timeout, circuit-breaker and diagnostic behavior for every connector.

**Independent Test**: Run `tests/unit/connector-*.test.ts`, `tests/unit/retry.test.ts`, `tests/unit/circuit-breaker.test.ts`, `tests/unit/data-class-filter.test.ts` and confirm shared outcomes and payload-free diagnostics without any backend.

### Tests for User Story 1

- [x] T019 [P] [US1] Add failing success and nine shared-error mapping tests in `tests/unit/connector-result.test.ts`; trace FR-001, SIM-CON-04, SC-001.
- [x] T020 [P] [US1] Add failing fixture-backed retry eligibility, attempt-cap and back-off tests that read `Retries and back-off` values from connector-specification fixtures in `tests/unit/retry.test.ts`; include missing and invalid fixture values; trace FR-002, SIM-CON-05, TM-10.
- [x] T021 [P] [US1] Add failing fixture-backed timeout and Retry-After seconds/date tests that read `Time-out` and target response guidance from connector-specification fixtures in `tests/unit/retry.test.ts`; include missing and invalid values; trace FR-002, NFR-INT-03, CHK033.
- [x] T022 [P] [US1] Add failing fixture-backed circuit-breaker open-period tests that read `Circuit breaker` from the connector specification or approved catalogue fixture in `tests/unit/circuit-breaker.test.ts`; include missing and invalid values; trace FR-002.
- [x] T023 [P] [US1] Add failing duplicate replay/idempotency tests in `tests/unit/duplicate.test.ts`; trace FR-002, FR-009, SIM-CON-08, TM-09.
- [x] T024 [P] [US1] Add failing diagnostic leak tests in `tests/unit/request-context.test.ts`; trace FR-005, TM-04.

### Implementation for User Story 1

- [x] T025 [P] [US1] Implement bounded retry with eligible timeout, unavailable and throttled categories in `connectors/shared/retry.ts`; trace FR-002, TM-10.
- [x] T026 [P] [US1] Implement timeout and `Retry-After` handling in `connectors/shared/retry.ts`; trace FR-002, CHK033.
- [x] T027 [P] [US1] Implement circuit-breaker state and named open-period input in `connectors/shared/circuit-breaker.ts`; trace FR-002.
- [x] T028 [US1] Add target limit and processing-location inputs to `connectors/shared/types.ts`; trace FR-002, FR-004, FR-016, SIM-CON-02.
- [x] T029 [US1] Apply data-class omission without returning a partial result as complete in `connectors/shared/data-class-filter.ts`; trace FR-004, NFR-INT-08, SIM-MCK-10.
- [x] T030 [US1] Add payload-free correlation diagnostics to `connectors/shared/request-context.ts`; trace FR-005, SIM-MCK-12, TM-04.
- [x] T031 [US1] Prevent duplicate delivery from causing loss or replay in `connectors/shared/result.ts`; trace FR-002, FR-009.
- [x] T032 [US1] Define framework validation for missing D11 target limits or location in `connectors/shared/types.ts`; trace FR-002, FR-016.
- [x] T033 [US1] Document the shared connector port and later adapter boundary in `connectors/README.md`; trace FR-001, FR-003, SIM-CON-10.
- [x] T034 [US1] Add connector package-layer test to prove no vendor SDK or mock import exists in `tests/unit/connector-boundary.test.ts`; trace FR-013, NFR-INT-10.

**Checkpoint**: The shared connector behavior is independently testable; no backend-specific connector is introduced.

## Phase 4: User Story 2 - Select Connector Modes Safely (Priority: P1)

**Goal**: Allow simulated, sandbox and live contexts without code or local environments enabling live.

**Independent Test**: Run mode guard tests and attempt live selection from simulated code; confirm refusal and no contact, while later D11 certification evidence remains the only live gate.

### Tests for User Story 2

- [x] T035 [P] [US2] Add failing live refusal tests for developer and simulated environments in `tests/unit/mode.test.ts`; trace FR-006, NFR-INT-05, SIM-MCK-08, SIM-PRN-10, SC-004.
- [x] T036 [P] [US2] Add failing mode-equivalence contract tests and an end-to-end test that reaches the corresponding mock through its connector in simulated mode with the caller-facing contract unchanged in `tests/contract/mode-contract.test.ts` and `tests/integration/simulated-connector-mock.test.ts`; trace FR-006, FR-018.
- [x] T037 [P] [US2] Add failing live-activation test for missing named authority and approval evidence in `tests/unit/mode.test.ts`; trace FR-006, CHK025.

### Implementation for User Story 2

- [x] T038 [US2] Implement environment eligibility and named-authority live guard in `connectors/shared/mode.ts`; trace FR-006, SIM-CON-09, CHK025.
- [x] T039 [US2] Ensure mode selection changes configuration only and never caller-facing behavior in `connectors/shared/mode.ts`; trace FR-006, FR-018.
- [x] T040 [US2] Add a live-mode refusal and no-contact integration test in `tests/integration/live-mode-refusal.test.ts`; trace FR-006, SC-004.
- [x] T041 [US2] Document live activation evidence, simulated-versus-sandbox limits and later D11/NFR-INT-12 boundary in `specs/002-connector-framework-and-mock/quickstart.md`; trace FR-006, FR-014, FR-016, SIM-MCK-07, SIM-MCK-09, NFR-INT-12.

**Checkpoint**: Live mode is unavailable in code and simulated environments; no live target is contacted.

## Phase 5: User Story 3 - Run Repeatable Mocks Without a Tenant (Priority: P1)

**Goal**: Start a self-contained local mock suite from one command with isolated runs, synthetic personas, reset, status and five faults.

**Independent Test**: Run contract, integration and offline-start tests; create two runs, isolate/reset/fault/state/status, verify real-token refusal and confirm readiness within five minutes.

### Contract and access tests for User Story 3

- [x] T042 [P] [US3] Add provider contract tests for create/reset/fault/status against `specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml` in `tests/contract/mock-control-provider.test.ts`; trace FR-007, FR-015, SIM-MCK-01, SIM-MCK-17.
- [x] T043 [P] [US3] Add consumer contract tests for create/reset/fault/status in `tests/contract/mock-control-consumer.test.ts`; trace FR-007.
- [x] T044 [P] [US3] Add 400/401/403/404/409/429 and input-limit tests for every mock-control operation in `tests/contract/mock-control-security.test.ts`; trace FR-007, CHK048.
- [x] T045 [P] [US3] Add wrong-persona, wrong-run, unauthenticated and real-credential refusal tests for create in `tests/contract/mock-control-access.test.ts`; trace FR-010, SIM-MCK-04, SIM-MCK-18, TM-11.
- [x] T046 [P] [US3] Add wrong-persona, wrong-run, unauthenticated and real-credential refusal tests for reset in `tests/contract/mock-control-access.test.ts`; trace FR-008, TM-12.
- [x] T047 [P] [US3] Add wrong-persona, wrong-run, unauthenticated and real-credential refusal tests for fault and status in `tests/contract/mock-control-access.test.ts`; trace FR-009, FR-015, TM-13, TM-14.
- [x] T048 [P] [US3] Add payload-free log/status, out-of-scope record and visible simulated-limitation tests in `tests/unit/mock-request-log.test.ts`; the tests must prove the status or quickstart output states that mock evidence cannot prove real access, report security, platform limits or AI behavior; trace FR-011, FR-014, FR-015, NFR-SEC-D03, TM-07.

### Mock framework implementation for User Story 3

- [x] T049 [P] [US3] Implement contract loading and contract-version verification in `mocks/shared/contract-loader.ts`; trace FR-007, Edge Case contract mismatch.
- [x] T050 [P] [US3] Implement synthetic seed loading with fixed approved personas in `mocks/shared/seed-loader.ts` and `mocks/shared/persona.ts`; trace FR-008, FR-011, SIM-PRN-07, SIM-MCK-06, SIM-MCK-15, CHK037.
- [x] T051 [P] [US3] Implement isolated in-memory run state and lifecycle transitions in `mocks/shared/run-manager.ts`; trace FR-008, D-02, D-04.
- [x] T052 [P] [US3] Implement run-bound mock credential issuance and real-credential rejection in `mocks/shared/persona.ts`; trace FR-010, CHK035, CHK036.
- [x] T053 [P] [US3] Implement payload-free request metadata and run-end destruction in `mocks/shared/request-log.ts`; trace FR-008, CHK030.
- [x] T054 [P] [US3] Implement payload-free status summaries with an accurate visible simulated-limitation field that cannot prove real access, report security, platform limits or AI behavior in `mocks/shared/status.ts`; trace FR-011, FR-014, FR-015, SIM-MCK-07, SIM-MCK-16, TM-07.
- [x] T055 [P] [US3] Implement create/reset/fault/status behavior in `mocks/shared/run-manager.ts`; trace FR-008, FR-009.
- [x] T056 [P] [US3] Implement `down`, `slow`, `throttled`, `bad_data`, `duplicate` and `none` fault modes in `mocks/shared/fault-modes.ts`; trace FR-009, SC-002.
- [x] T057 [US3] Implement persona scope and run ownership checks before every create/reset/fault/status operation in `mocks/shared/run-manager.ts`; trace FR-011, TM-11 to TM-14.
- [x] T058 [US3] Implement the mock-control HTTP service in `mocks/shared/` from the OpenAPI contract; trace FR-007, FR-015.
- [x] T059 [US3] Implement loopback-only local mock startup and readiness checks in `scripts/start-local.ts`; trace FR-012, SIM-MCK-03, CHK043.
- [x] T060 [US3] Add single root command wiring for all mocks in `package.json`; trace FR-012, SC-003.
- [x] T061 [US3] Document self-contained local mock deployment boundaries in `mocks/README.md`; trace FR-013, FR-017, SIM-MCK-02, SIM-PRN-12, SIM-PRN-13.

### Fault, isolation and startup tests for User Story 3

- [x] T062 [P] [US3] Add two-run isolation and selected-run reset tests in `tests/integration/mock-run-isolation.test.ts`; trace FR-008, SIM-MCK-01, SIM-MCK-06, SIM-MCK-15, SC-002, TM-05.
- [x] T063 [P] [US3] Add down-fault unavailable tests in `tests/integration/mock-faults.test.ts`; trace FR-009, SIM-MCK-05, SC-002.
- [x] T064 [P] [US3] Add 10-second slow-fault timeout tests in `tests/integration/mock-faults.test.ts`; trace FR-009, SIM-MCK-05, SC-002.
- [x] T065 [P] [US3] Add throttled HTTP 429 and Retry-After tests in `tests/integration/mock-faults.test.ts`; trace FR-009, SIM-MCK-05, SC-002.
- [x] T066 [P] [US3] Add bad-data malformed-reply tests in `tests/integration/mock-faults.test.ts`; trace FR-009, SIM-MCK-05, SC-002.
- [x] T067 [P] [US3] Add duplicate replay tests in `tests/integration/mock-faults.test.ts`; trace FR-009, SIM-MCK-05, SC-002, TM-09.
- [x] T068 [P] [US3] Add offline, tenant-free startup tests in `tests/integration/local-start.test.ts`; trace FR-012, SC-003, NFR-INT-09, SIM-MCK-14, SIM-TEN-08, CHK043.
- [x] T069 [P] [US3] Add five-minute timeout and failed/contract-mismatch readiness tests in `tests/integration/local-start-failure.test.ts`; trace FR-007, FR-012, TM-08.
- [x] T070 [P] [US3] Add mock/connector package-separation and no-real-data scans in `tests/security/mock-boundary.test.ts`; trace FR-010, FR-013, SC-005.
- [x] T071 [US3] Add process-exit destruction tests for runs and logs in `tests/integration/mock-run-isolation.test.ts`; trace FR-008, CHK029, CHK030.

**Checkpoint**: A tenant-free local mock suite is repeatable, isolated and safely controlled.

## Phase 6: Cross-Cutting and Polish

**Purpose**: Complete observability, performance, residency, security, documentation and closing validation.

- [x] T072 [P] Add performance budget test for all mocks ready within five minutes in `tests/integration/local-start.test.ts`; trace FR-012, SC-003.
- [x] T073 [P] Add observability metadata assertions for target, operation, outcome, duration and retry count in `tests/unit/request-context.test.ts`; trace FR-005, QP-24 to QP-26.
- [x] T074 [P] Add synthetic-data-only and real-address/domain refusal checks in `tests/security/synthetic-data.test.ts`; trace FR-008, FR-010, SYN-SAF-09, SC-005.
- [x] T075 [P] Add package-boundary and mock-not-deployable checks in `tests/security/mock-boundary.test.ts`; trace FR-013, NFR-INT-11, SIM-PRN-01, SIM-PRN-13, SIM-MCK-13, SIM-MCK-18, SC-005.
- [x] T076 [P] Add accessibility not-applicable review evidence and verify the visible simulated-limitation field in `specs/002-connector-framework-and-mock/quickstart.md`; trace FR-014, FR-015, P13, no UI is added.
- [x] T077 [P] Add residency and local-processing evidence to `specs/002-connector-framework-and-mock/ring-fencing-residency.md`; trace FR-017, NFR-ARC-02, NFR-INT-11.
- [x] T078 [P] Add dependency and mock package scan to `tests/security/foundation-scan.test.ts`; trace NFR-INT-10, TM-01.
- [x] T079 [P] Add rate-limit and Retry-After assertions for every mock-control operation in `tests/contract/mock-control-security.test.ts`; trace FR-002, FR-016, CHK048.
- [x] T080 Add quickstart startup and validation steps to `specs/002-connector-framework-and-mock/quickstart.md`; trace FR-012, SIM-PRN-04, SC-003.
- [x] T081 Update feature architecture evidence for shared connector and mock boundaries in `specs/002-connector-framework-and-mock/architecture/architecture.md` and add P15 and P17 entries to the Constitution Check in `specs/002-connector-framework-and-mock/plan.md`; trace FR-001, FR-013, P15, P17.
- [x] T082 Update threat-model evidence links for TM-01 to TM-14 and add the LINDDUN privacy-threat table covering synthetic state, mock-control inputs, status and log surfaces, and persona and seed flows in `specs/002-connector-framework-and-mock/threat-model.md`; trace FR-001, FR-002, FR-005, FR-006, FR-009, FR-010, FR-015, SIM-PRN-09, SIM-MCK-09, SIM-MCK-12, SIM-MCK-13.
- [x] T083 Update test evidence and closing results in `specs/002-connector-framework-and-mock/test-strategy.md`; trace FR-001, FR-007, FR-009, FR-012, SC-001, SC-002, SC-003, SC-004, SC-005.
- [x] T084 Run build, test, lint, type-check and security scan commands from `package.json`; trace FR-001, FR-002, FR-006, FR-007, FR-008, FR-009, FR-010, FR-012, FR-013, FR-015, SC-001, SC-002, SC-003, SC-004, SC-005.
- [x] T085 Run mock offline startup, contract and fault-suite validation from `specs/002-connector-framework-and-mock/quickstart.md`; trace FR-007, FR-009, FR-012.
- [x] T086 Run `python governance/scripts/check_traceability.py --feature 002 --stage tasks`; trace FR-001 to FR-018.
- [x] T087 Review the implementation against `governance/standards/code-readability-standard.md` and split any unreadable or oversized file; trace FR-001, RD-01 to RD-31.
- [x] T088 Confirm no mock package, mock import or live target is present in `package.json` product build configuration; trace FR-006, FR-013, SC-004, SC-005.
- [x] T089 Prepare the closing evidence summary in `specs/002-connector-framework-and-mock/tasks.md`; trace FR-001, FR-007, FR-009, FR-012, SC-001, SC-002, SC-003, SC-004, SC-005.

**Checkpoint**: F-002 implementation evidence is complete and ready for `/speckit.analyze` and human G4 review.

## Dependencies & Execution Order

### Phase Dependencies

- Setup (Phase 1) has no dependencies.
- Foundational (Phase 2) depends on Setup and blocks all user stories.
- User Story 1 (Phase 3) depends on Foundational.
- User Story 2 (Phase 4) depends on Foundational and may run after or alongside US1.
- User Story 3 (Phase 5) depends on Foundational and shares connector behavior with US1.
- Cross-cutting (Phase 6) depends on all selected user-story phases.

### User Story Dependencies

- **US1 (P1)**: Independent after Foundational; no backend-specific implementation.
- **US2 (P1)**: Independent after Foundational; uses shared mode types from US1 foundations.
- **US3 (P1)**: Independent after Foundational; uses shared types but supplies mock-only state and controls.

### Within Each User Story

- Test tasks come before implementation tasks.
- Models/types precede services.
- Contract tests precede mock-control implementation.
- Access/refusal tests precede run-manager and HTTP implementation.
- Core implementation precedes integration and quickstart validation.

## Parallel Opportunities

- T002-T005 can proceed independently after Setup starts.
- T006-T010 can proceed independently within Foundational.
- US1 tests T019-T024 can run together; implementations T025-T031 can run together when file ownership is separated.
- US2 tests T035-T037 can run together.
- US3 contract tests T042-T047 can run together; run-manager, loader, persona and fault files T049-T056 can run in parallel after fixtures exist.
- Cross-cutting security, residency, accessibility and observability tasks T072-T079 can run together.

## Parallel Example: User Story 1

```text
T019: shared result/error tests
T020: fixture-backed retry eligibility and back-off tests
T021: fixture-backed timeout and Retry-After tests
T022: fixture-backed circuit-breaker tests
T023: duplicate replay tests
T024: diagnostic leak tests
```

## Parallel Example: User Story 3

```text
T042: mock-control provider contract tests
T043: mock-control consumer contract tests
T045: create access refusal tests
T046: reset access refusal tests
T047: fault/status access refusal tests
T062: mock run isolation tests
T068: offline startup tests
```

## Implementation Strategy

### MVP First (User Story 1)

1. Complete Setup and Foundational.
2. Complete US1 connector behavior tests and implementation.
3. Validate US1 independently.
4. STOP and confirm US1 evidence before starting mock behavior.

### Incremental Delivery

1. Complete Setup and Foundational.
2. Add US1 connector behavior and validate it.
3. Add US2 mode guards and validate live refusal.
4. Add US3 mock suite and validate offline startup, faults and access.
5. Complete cross-cutting evidence and close the feature.

## Implementation Closing Summary

- Shared connector and mock framework source is implemented in `connectors/shared/` and `mocks/shared/`.
- Unit, contract, integration and security tests cover the shared behavior and pass in this session.
- Loopback mock startup was verified and the F-002 traceability check passed.
- Residency and Graph-scope checks passed for the feature scope.
- Remaining shared-host, sandbox and live certification items stay outside F-002 implementation.

## Notes

- [P] means the task changes independent files and has no dependency on another incomplete task.
- User-story labels are used only in user-story phases.
- No task enables a shared Australian host, live target, real credential or backend-specific connector; those remain outside F-002.
- Commit one task or logical task group per repository convention `T### [FR-###] short summary`.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/002-connector-framework-and-mock/spec.md` | Feedback-applied draft, 2026-12-01 | `2f74236774ef` |
| `specs/002-connector-framework-and-mock/plan.md` | G3 plan, 2026-12-01 | `c6bd4b11002a` |
| `specs/002-connector-framework-and-mock/data-model.md` | G3 plan, 2026-12-01 | `2ce5f08280b4` |
| `specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml` | 1.0.0 | `a2b68142e4cb` |
