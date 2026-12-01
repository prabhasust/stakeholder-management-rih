# Tasks: Repository Skeleton and Delivery Pipeline

**Input**: Design documents from `/specs/001-repository-skeleton-and-delivery`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md

**Tests**: The feature specification requires test coverage for placeholders, local commands, and delivery events. Test tasks come before implementation tasks that satisfy the same behavior.

**Traceability**: Task descriptions cite functional requirements (FR), success criteria (SC), NFR IDs, and acceptance scenarios (AC) where applicable.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Pin the minimal repository toolchain and create shared configuration.

- [x] T001 [FR-001, FR-002, FR-007, SC-001] Confirm the approved package manager, runtime, compiler, test runner, and package versions for G3 implementation decisions in package.json and `.nvmrc` — package.json
- [x] T002 [P] [FR-001, FR-006, BI-004, BI-005, SIM-PRN-05, SC-001, SC-005] Create the nine approved work-area directories with build-accepted placeholders in `apps/web/`, `services/bff/`, `services/background/`, `connectors/`, `mocks/`, `contracts/`, `infra/`, `data/`, and `tests/` — root repository layout
- [x] T003 [P] [FR-006, FR-007, NFR-ARC-03, SC-005] Configure dependency boundary rules for web, services, connectors, mocks, and vendor imports in `.dependency-cruiser.cjs` — `.dependency-cruiser.cjs`
- [x] T004 [P] [FR-003, SC-002] Add repository-root scripts for the public developer commands lint, type-check, test, and local start in `package.json`; retain build as an implementation and pipeline primitive, not a public developer command — package.json

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish the test and build base that every user story depends on.

**CRITICAL**: No user-story work begins until this phase is complete.

- [x] T005 [P] [FR-002, FR-007, NFR-MNT-02, SC-001] Add a foundation build entrypoint that validates every placeholder without starting infrastructure in `scripts/validate-foundation.ts` — scripts/validate-foundation.ts
- [x] T006 [P] [FR-003, FR-007, SC-002] Configure strict TypeScript, test discovery, lint, and formatting rules for the foundation in `tsconfig.json`, test configuration, and lint configuration — root configuration
- [x] T007 [P] [FR-006, NFR-SEC-D07, SC-005] Add a synthetic-data guard and repository seed policy with no real people, domains, addresses, or business records in `tests/synthetic-data.test.ts` and `data/` — tests/synthetic-data.test.ts
- [x] T008 [P] [FR-007, NFR-ARC-06] Add `scripts/check-repository-layout.ts` to report each missing area or layout violation as `repository-layout: missing=<comma-separated paths>` or `repository-layout: violation=<comma-separated paths>`, and exit non-zero when either list is non-empty — scripts/check-repository-layout.ts

**Checkpoint**: Shared tooling and placeholder validation are ready; user-story implementation may proceed.

## Phase 3: User Story 1 - Start feature work in a consistent repository (Priority: P1)

**Goal**: Provide all nine approved work areas with minimal, build-accepted placeholders and no business behavior or cloud resources.

**Independent Test**: From a fresh checkout, run the foundation build and verify all nine areas, their placeholders, dependency boundaries, and absence of cloud or business behavior.

### Tests for User Story 1

- [x] T009 [P] [US1] [FR-001, FR-007, SC-001, AC-US1-1] Write a unit test that fails when any of the nine required work-area directories is missing in `tests/unit/repository-layout.test.ts` — tests/unit/repository-layout.test.ts
- [x] T010 [P] [US1] [FR-002, FR-006, SC-001, SC-005, AC-US1-2] Write a build test that fails if any placeholder is not build-accepted or introduces business behavior or cloud resources in `tests/unit/foundation-placeholders.test.ts` — tests/unit/foundation-placeholders.test.ts
- [x] T011 [P] [US1] [FR-006, NFR-SEC-D07, SC-005] Write a synthetic-data test that fails if placeholder files contain real-looking business records or personal data in `tests/unit/synthetic-data.test.ts` — tests/unit/synthetic-data.test.ts

### Implementation for User Story 1

- [x] T012 [P] [US1] [FR-001, FR-002, SC-001] Add a minimal build-accepted placeholder package or inert build marker in `apps/web/` — apps/web/
- [x] T013 [P] [US1] [FR-001, FR-002, SC-001] Add a minimal build-accepted placeholder package or inert build marker in `services/bff/` — services/bff/
- [x] T014 [P] [US1] [FR-001, FR-002, SC-001] Add a minimal build-accepted placeholder package or inert build marker in `services/background/` — services/background/
- [x] T015 [P] [US1] [FR-001, FR-002, SC-001] Add a build-accepted placeholder and a no-connector policy marker in `connectors/` — connectors/
- [x] T016 [P] [US1] [FR-001, FR-002, SC-001] Add a build-accepted placeholder and a no-mock-service policy marker in `mocks/` — mocks/
- [x] T017 [P] [US1] [FR-001, FR-002, SC-001] Add a declarative placeholder for future contracts in `contracts/` — contracts/
- [x] T018 [P] [US1] [FR-001, FR-006, SC-001, SC-005] Add an inert infrastructure placeholder that creates no resource in `infra/` — infra/
- [x] T019 [P] [US1] [FR-001, FR-002, NFR-SEC-D07, SC-001] Add a data placeholder containing no records in `data/` — data/
- [x] T020 [P] [US1] [FR-001, FR-002, SC-001] Add build-accepted unit and integration test placeholders in `tests/unit/` and `tests/integration/` — tests/unit/, tests/integration/
- [x] T021 [US1] [FR-002, FR-007, NFR-ARC-03, SC-001] Run the repository layout, foundation placeholder, and dependency-boundary checks; emit the `repository-layout` report fields defined by T008 for missing areas or violations and exit non-zero before US1 passes; fix only violations that affect US1 — scripts/, tests/

**Checkpoint**: US1 is independently usable: the nine areas exist and the complete foundation build passes.

## Phase 4: User Story 2 - Work locally with one command per common task (Priority: P1)

**Goal**: Provide exactly one root command for lint, type-check, test, and local start without tenant or Azure requirements.

**Independent Test**: From a fresh checkout, run each root command and test local-start continuation and failure reporting with successful and failing runnable placeholders.

### Tests for User Story 2

- [x] T022 [P] [US2] [FR-003, FR-007, SC-002, AC-US2-1] Write integration tests for root lint, type-check, and test commands in `tests/integration/root-quality-commands.test.ts` — tests/integration/root-quality-commands.test.ts
- [x] T023 [P] [US2] [FR-004, SC-004, AC-US2-2] Write an integration test that runs local start with no tenant, Azure subscription, or secret in `tests/integration/local-start.test.ts` — tests/integration/local-start.test.ts
- [x] T024 [P] [US2] [FR-004, SC-004, AC-US2-3, CHK010, CHK011, CHK013] Write a local-start test with one failing and one successful runnable placeholder; verify remaining placeholders run, every result is reported to standard error, and overall exit is non-zero in `tests/integration/local-start-failure.test.ts` — tests/integration/local-start-failure.test.ts

### Implementation for User Story 2

- [x] T025 [P] [US2] [FR-003, SC-002] Implement the public repository-root lint and type-check developer commands in `package.json` and `scripts/run-quality-checks.ts`; build remains a pipeline primitive — package.json, scripts/run-quality-checks.ts
- [x] T026 [P] [US2] [FR-003, SC-002] Implement the public repository-root test developer command and test discovery in `package.json` and test configuration; build remains a pipeline primitive — package.json, tests/
- [x] T027 [US2] [FR-004, SIM-TEN-08, SIM-MCK-14, SC-004, CHK010, CHK011, CHK012, CHK013] Implement `start:local` in `scripts/start-local.ts` to attempt every runnable placeholder, continue after failure, report every result, and exit non-zero if any fails — scripts/start-local.ts
- [x] T028 [US2] [FR-004, NFR-INT-09, SC-004] Verify the local-start path performs no external calls and requires no tenant or Azure credential — scripts/start-local.ts

**Checkpoint**: US2 is independently usable: four root commands exist and local start is tenant-free with explicit success/failure reporting.

## Phase 5: User Story 3 - Get consistent checks on each change (Priority: P1)

**Goal**: Run visible build, lint, type-check, and test checks for every branch push and pull request update.

**Independent Test**: Execute pipeline trigger and status tests for success and every non-success state, then confirm required merge checks block merge.

### Tests for User Story 3

- [x] T029 [P] [US3] [FR-005, FR-007, SC-003, AC-US3-1] Write pipeline configuration tests for branch-push and pull-request-update triggers in `tests/integration/pipeline-triggers.test.ts` — tests/integration/pipeline-triggers.test.ts
- [x] T030 [P] [US3] [FR-005, SC-003, AC-US3-2, CHK019] Write pipeline status tests for success, failure, cancellation, timeout, skip, and unable-to-start states in `tests/integration/pipeline-status.test.ts` — tests/integration/pipeline-status.test.ts
- [x] T031 [P] [US3] [FR-005, SC-003, AC-US3-3, CHK020] Write merge-protection tests that fail if any required check is not successful in `tests/integration/merge-protection.test.ts` — tests/integration/merge-protection.test.ts
- [x] T032 [P] [US3] [FR-005, CHK021, CHK032] Write fork and rapid-event tests verifying secret-free read-only fork runs and independent pipeline runs per event in `tests/integration/pipeline-security.test.ts` — tests/integration/pipeline-security.test.ts

### Implementation for User Story 3

- [x] T033 [US3] [FR-005, NFR-ARC-05, SIM-ENV-06, SC-003, CHK032] Create a proposed branch-push and pull-request-update delivery workflow at `pipeline/proposed/ci.yml`; do not create or edit any file under `.github/` — pipeline/proposed/ci.yml
- [x] T034 [P] [US3] [FR-005, SC-003, CHK019] Add independent build, lint, type-check, and test pipeline jobs with visible failure and non-success handling to `pipeline/proposed/ci.yml`; build is the pipeline primitive and lint, type-check, test, and start:local are public developer commands — pipeline/proposed/ci.yml
- [x] T035 [P] [US3] [FR-005, SC-003, CHK020] Add a branch-protection hand-off in `pipeline/proposed/required-checks.md` naming the exact required checks (`build`, `lint`, `type-check`, `test`), name the product owner as the person who applies the repository branch rule, and include a person-verification step after the proposed workflow is installed — pipeline/proposed/required-checks.md
- [x] T036 [P] [US3] [FR-005, CHK021] Configure proposed fork pull-request jobs in `pipeline/proposed/ci.yml` to have no secrets or tenant credentials and no deployment or external-system access; do not create or edit any file under `.github/` — pipeline/proposed/ci.yml

**Checkpoint**: US3 is independently usable: every approved event triggers four visible checks and merge protection rejects non-success states.

## Phase 6: Polish and Cross-Cutting Concerns

**Purpose**: Complete governance evidence, documentation, verification, and closing checks.

- [x] T037 [P] [FR-007, NFR-INT-09] Mark contract files and contract tests as not applicable: F-001 has no external interface or public API in `specs/001-repository-skeleton-and-delivery/tasks.md` — specs/001-repository-skeleton-and-delivery/tasks.md
- [x] T038 [P] [FR-006, SC-005] Mark mock service and seed work as not applicable: F-001 has placeholders only, with no backend or synthetic business fixture in `specs/001-repository-skeleton-and-delivery/tasks.md` — specs/001-repository-skeleton-and-delivery/tasks.md
- [x] T039 [P] [FR-006, SC-005] Mark connector specification, mapping, contract, fault-mode, and data-filter tests as not applicable: no integration-catalogue entry or real connector is in scope in `specs/001-repository-skeleton-and-delivery/tasks.md` — specs/001-repository-skeleton-and-delivery/tasks.md
- [x] T040 [P] [FR-006, FR-007] Mark access grant/refusal, AI, accessibility, ring-fencing, and report-security evidence as not applicable: F-001 adds no user surface or business record in `specs/001-repository-skeleton-and-delivery/tasks.md` — specs/001-repository-skeleton-and-delivery/tasks.md
- [x] T041 [P] [FR-007, NFR-SEC-D07] Add a secret, real-data, and synthetic-data scan task for all foundation and test files in `tests/security/` — tests/security/
- [x] T042 [P] [FR-007, NFR-SEC-D07] Run the security scan and threat-model checks covering no secrets, no real data, no external processing, and no Azure resource in `specs/001-repository-skeleton-and-delivery/threat-model.md` — specs/001-repository-skeleton-and-delivery/threat-model.md
- [x] T043 [P] [FR-007, NFR-ARC-03] Add observability to pipeline and local-start failures by requiring identifiable job or placeholder names, with no correlation, telemetry, or production service introduced in `scripts/start-local.ts` and the proposed `pipeline/proposed/ci.yml`; do not create or edit any file under `.github/` — scripts/start-local.ts, pipeline/proposed/ci.yml
- [x] T044 [P] [FR-006, NFR-ARC-02, SC-005] Mark residency and infrastructure as not applicable for runtime components: F-001 adds no Australian or other cloud region or deployable infrastructure in `specs/001-repository-skeleton-and-delivery/ring-fencing-residency.md` — specs/001-repository-skeleton-and-delivery/ring-fencing-residency.md
- [x] T045 [P] [FR-007, NFR-MNT-02] Mark performance tests as not applicable: no performance budget or runnable production process is introduced in `specs/001-repository-skeleton-and-delivery/nfr-verification-plan.md` — specs/001-repository-skeleton-and-delivery/nfr-verification-plan.md
- [x] T046 [P] [FR-005, FR-006] Draft the runbook, rollback, monitoring, and no-deployment instructions in `docs/runbook-f001.md` — docs/runbook-f001.md
- [x] T047 [P] [FR-001, FR-007] Update the architecture document and repository-layout ADR with the implemented structure in `docs/architecture/architecture.md` and `specs/001-repository-skeleton-and-delivery/architecture/ADR-001-repository-layout.md` — docs/architecture/architecture.md, specs/001-repository-skeleton-and-delivery/architecture/ADR-001-repository-layout.md
- [x] T048 [P] [FR-003, FR-004, FR-007] Draft the feature documentation and release note for the root commands and pipeline in `README.md` and `docs/release-notes/f-001.md` — README.md, docs/release-notes/f-001.md
- [x] T049 [P] [FR-007, NFR-ARC-03, NFR-MNT-02] Add a "How to read this change" note to the pull-request handoff explaining layout, root commands, pipeline, and boundaries in `specs/001-repository-skeleton-and-delivery/implementation-notes.md` — specs/001-repository-skeleton-and-delivery/implementation-notes.md
- [x] T050 [FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, FR-007, SC-001, SC-002, SC-003, SC-004, SC-005] Run quickstart validation and complete the NFR verification evidence in `specs/001-repository-skeleton-and-delivery/quickstart.md` and `specs/001-repository-skeleton-and-delivery/nfr-verification-plan.md` — specs/001-repository-skeleton-and-delivery/quickstart.md

## Required Task Coverage

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T002, T012-T020 | T009 |
| FR-002 | T003, T005, T012-T020 | T009-T011 |
| FR-003 | T004, T025-T026 | T022 |
| FR-004 | T027-T028 | T023-T024 |
| FR-005 | T033-T036 | T029-T032 |
| FR-006 | T002, T007, T015-T18, T037-T045 | T010-T011 |
| FR-007 | T005-T008, T021, T041-T050 | T009-T011, T022-T024, T029-T032 |
| NFR-ARC-03 | T003, T021, T043, T047 | T010, T029 |
| NFR-ARC-05 | T033 | T029-T032 |
| NFR-MNT-02 | T005, T045, T047-T049 | T010 |
| NFR-SEC-D07 | T007, T011, T019, T041-T042 | T011 |
| NFR-INT-09 | T028, T037, T050 | T023-T024 |
| SC-001 | T002, T005, T012-T021 | T009-T011 |
| SC-002 | T004, T022, T025-T026 | T022 |
| SC-003 | T033-T036 | T029-T032 |
| SC-004 | T027-T028 | T023-T024 |
| SC-005 | T002, T007, T010-T018, T038-T044 | T010-T011 |

## Required Task Types

- [x] Contract files and contract tests: not applicable; F-001 has no external interface or integration contract.
- [x] Unit tests, then code: T009-T021 cover repository layout and placeholders; T022-T028 cover local commands.
- [x] Access tests: not applicable; F-001 adds no user, role, data surface, or ring-fencing rule.
- [x] Mock service and seed data: not applicable; mocks is a placeholder only and no backend exists.
- [x] Connector work in simulated mode: not applicable; no integration-catalogue entry or real connector exists.
- [x] Sandbox and live evidence: not applicable; no sandbox or live system is used.
- [x] Accessibility checks: not applicable; F-001 adds no screen or interactive product surface.
- [x] Observability: T043 provides local-start and pipeline failure identification only; no production telemetry is in scope.
- [x] Security: T041-T042 cover secret, synthetic-data, and threat-model checks.
- [x] Residency: not applicable; T044 confirms no cloud component or region is introduced.
- [x] Performance: not applicable; T045 confirms no product performance budget or runnable production process exists.
- [x] Infrastructure code: not applicable for deployment; T018 provides an inert infrastructure placeholder only.
- [x] Documents and diagrams: T047-T049 cover architecture, release, and pull-request reading guidance.

## Mandatory Closing Tasks

- T041: NFR verification evidence and synthetic-data scan.
- T042: Security scan and threat-model checks.
- T046: Runbook, monitoring, and rollback instructions.
- T047-T049: Architecture, release, and pull-request documentation.
- T050: Quickstart and full feature verification.

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; can start immediately.
- **Foundational (Phase 2)**: Depends on Setup; it blocks every user story.
- **User Story 1 (Phase 3)**: Depends on Foundational and is the MVP increment.
- **User Story 2 (Phase 4)**: Depends on Foundational and uses US1 placeholders.
- **User Story 3 (Phase 5)**: Depends on Foundational and can proceed independently of US1 and US2 implementation.
- **Polish (Phase 6)**: Depends on all desired user stories.

### User Story Dependencies

- **US1 (P1)**: No dependency on US2 or US3.
- **US2 (P1)**: Uses the US1 placeholders; independently testable from the repository root.
- **US3 (P1)**: Validates the shared foundation and root commands; independently testable through pipeline configuration.

### Parallel Opportunities

- T002-T004 in Setup can run in parallel after the toolchain decisions are settled.
- T005-T008 in Foundational can run in parallel after setup is complete.
- T009-T020 within US1 can run in parallel by area after tests are failing.
- T022-T026 within US2 can run in parallel once test and placeholder files exist.
- T029-T036 within US3 can run in parallel between trigger/status tests and workflow implementation.
- US1, US2, and US3 implementation teams can work independently after Phase 2, while US2 and US3 integration points remain in their own test tasks.

## Parallel Example: User Story 1

```text
T009: repository-layout unit test
T012: apps/web placeholder
T013: services/bff placeholder
T014: services/background placeholder
T015: connectors placeholder
T016: mocks placeholder
T017: contracts placeholder
T018: infra placeholder
T019: data placeholder
T020: tests placeholders
```

## Parallel Example: User Story 2

```text
T022: root quality-command integration test
T023: tenant-free local-start integration test
T024: local-start failure integration test
T025: lint/type-check commands
T026: test command
T027: local-start implementation
```

## Parallel Example: User Story 3

```text
T029: pipeline trigger tests
T030: pipeline status tests
T031: merge-protection tests
T032: fork and rapid-event tests
T034: independent pipeline jobs
T036: fork secret-free configuration
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational.
3. Complete Phase 3: US1.
4. Run US1 independently and stop if its fresh-checkout build fails.
5. Add US2 and US3 incrementally.

### Incremental Delivery

1. Complete Setup and Foundational.
2. Add US1 and verify the repository skeleton.
3. Add US2 and verify all four root commands.
4. Add US3 and verify every push and pull-request update.
5. Complete Polish and close with quickstart and NFR evidence.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/001-repository-skeleton-and-delivery/spec.md` | Draft | `85e9c1a6e136` |
| `specs/001-repository-skeleton-and-delivery/plan.md` | Draft | Not yet recorded |
| `specs/001-repository-skeleton-and-delivery/data-model.md` | Draft | Not yet recorded |
| `specs/001-repository-skeleton-and-delivery/research.md` | Draft | Not yet recorded |
| `specs/001-repository-skeleton-and-delivery/quickstart.md` | Draft | Not yet recorded |
