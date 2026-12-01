# Tasks: Synthetic Data Pack and Seed Files

**Input**: Design documents from `/specs/003-synthetic-data-pack-and/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Test tasks are included because repository governance requires test-first evidence for behaviour changes.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish the synthetic-data feature directories and root commands.

- [X] T001 Create the F-003 data directories `data/synthetic/config/`, `data/synthetic/world-facts/`, `data/synthetic/organisations/`, `data/synthetic/persons/`, `data/synthetic/timeline/`, `data/synthetic/answer-key/` and `data/synthetic/seeds/` (FR-001, FR-002).
- [X] T002 [P] Create F-003 test directories `tests/unit/`, `tests/contract/` and `tests/integration/` (NFR-001, NFR-002).
- [X] T003 [P] Add F-003 package scripts for generate and validate commands in `package.json` (FR-003, NFR-001).

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Create contracts and shared fixtures before any user-story implementation.

**CRITICAL**: No user-story work can begin until these tasks complete.

- [X] T004 Create fixed pack configuration and seed in `data/synthetic/config/pack.json` (FR-001, FR-002, FR-003).
- [X] T005 [P] Create public world-fact fixtures with source and checked date in `data/synthetic/world-facts/world-facts.json` (FR-002, FR-018, SYN-PRN-03, SYN-PRN-04, SYN-PRN-10, SYN-SAF-05, SYN-CHK-04, SYN-CHK-05).
- [X] T006 [P] Create organisation reference fixtures using published organisation names and structures in `data/synthetic/organisations/organisations.json` (FR-018, SYN-ORG-01, SYN-ORG-02, SYN-ORG-03, SYN-ORG-04).
- [X] T007 [P] Add synthetic cast fixtures with scope and sensitivity in `data/synthetic/persons/cast.json` (FR-012, SYN-PPL-01, SYN-PPL-02, SYN-PPL-03, SYN-PPL-04, SYN-PPL-05, SYN-PPL-06, SYN-CHK-06, SYN-CHK-07).
- [X] T008 [P] Add timeline, rebasing and working-friction configuration in `data/synthetic/timeline/timeline.json` (FR-015, FR-019, FR-020, SYN-TIM-01, SYN-TIM-02, SYN-TIM-03).
- [X] T009 [P] Add fail-first pack determinism and prohibited-data unit tests in `tests/unit/synthetic-pack.test.ts` (FR-003, FR-004, NFR-001, NFR-002).
- [X] T010 [P] Add contract tests for both JSON contracts, including accepted-pack approval fields and separate pending/rejected states, in `tests/contract/synthetic-data-contract.test.ts` (FR-017, FR-022, FR-023, SYN-GEN-06).
- [X] T011 [P] Add catalogue reconciliation tests in `tests/unit/catalogue-reconciliation.test.ts` (FR-008, FR-014, SYN-SEED-01).
- [X] T012 Implement the shared synthetic-data types in `data/synthetic/types.ts` from `specs/003-synthetic-data-pack-and/data-model.md` (FR-022, SYN-KEY-01, SYN-CHK-10).
- [X] T013 Implement canonical JSON serialization and fixed-seed hashing and decision/repetition/voice checks in `data/synthetic/canonical-json.ts` (FR-003, FR-013, NFR-001, SYN-CHK-12, SYN-CHK-13, SYN-CHK-14).
- [X] T014 Implement pack safety validation in `data/synthetic/validate-safety.ts` (FR-004, FR-005, FR-006, FR-010, SYN-SAF-03, SYN-SAF-04, SYN-SAF-07, SYN-SAF-08, SYN-SAF-09, SYN-SAF-11).
- [X] T015 Implement seed reconciliation and catalogue derivation in `data/synthetic/reconcile-seeds.ts` (FR-008, FR-014, SYN-SEED-01).

**Checkpoint**: Contracts, fixtures and failing acceptance tests are ready; user-story implementation can begin.

## Phase 3: User Story 1 - Prepare a Safe, Repeatable Data Pack (Priority: P1)

**Goal**: Generate one deterministic, synthetic-only pack with source-traced facts, simulated markings and review evidence.

**Independent Test**: Re-run the generator from identical inputs and confirm identical canonical hashes, safety validation, answer-key coverage and a blocked showcase status.

### Tests for User Story 1

- [X] T016 [P] [US1] Add fail-first determinism tests for identical rebuild hashes in `tests/unit/generate-pack.test.ts` (FR-003, NFR-001, SIM-DAT-04).
- [X] T017 [P] [US1] Add fail-first name and prohibited-data screening tests in `tests/unit/name-safety.test.ts` (FR-004, SYN-SAF-01, SYN-SAF-02, SYN-CHK-01, SYN-CHK-02, SYN-CHK-11).
- [X] T018 [P] [US1] Add fail-first world-fact, hypothetical-claim and phone-omission tests in `tests/unit/world-facts.test.ts` (FR-002, FR-005, FR-012, D-001, SYN-SAF-04, SYN-SAF-05, SYN-SAF-06).
- [X] T019 [P] [US1] Add fail-first simulated-marking and review-sign-off tests, asserting a specified footer for every email, document, transcript and export, a specified watermark for every letter and PDF, `approvedBy` and `approvedAt` for accepted packs and separate `pending`/`rejected` outcomes, in `tests/unit/pack-review.test.ts` (FR-006, FR-017, FR-023, FR-024, SYN-GEN-06, SYN-SAF-10, SYN-SAF-12, SYN-VER-01, SYN-VER-02, SYN-VER-03).
- [X] T020 [P] [US1] Add fail-first working-friction, mess-distribution and solved-problem-tag tests, plus reconciliation of every source-defined pack volume and distribution with failure beyond 5 percent, in `tests/unit/mess-cases.test.ts` (FR-015, FR-016, FR-020, SC-004, SYN-CHK-08, SYN-CHK-09, SYN-MSY-01, SYN-MSY-02, SYN-MSY-03, SYN-MSY-04, SYN-MSY-05, SYN-MSY-06, SYN-MSY-07, SYN-MSY-08, SYN-MSY-09, SYN-MSY-10, SYN-MSY-11, SYN-MSY-12, SYN-MSY-13, SYN-MSY-14, SYN-PRN-02, SYN-PRN-05).

### Implementation for User Story 1

- [X] T021 [US1] Implement the deterministic pack generator entry point in `data/synthetic/generate-pack.ts` (FR-001, FR-003, FR-024, SYN-PRN-01, SYN-PRN-03, SYN-PRN-04, SYN-PRN-06, SYN-PRN-07, SYN-PRN-08, SYN-PRN-09, SYN-PRN-10, SIM-DAT-01, SIM-DAT-02, SIM-DAT-03).
- [X] T022 [US1] Implement world-fact loading, source checks and hypothetical marking in `data/synthetic/world-facts-loader.ts` (FR-002, FR-005).
- [X] T023 [P] [US1] Implement invented-person name and office-holder screening in `data/synthetic/name-screening.ts` (FR-004, SYN-SAF-01).
- [X] T024 [P] [US1] Implement phone-range omission and incomplete-field marking in `data/synthetic/phone-safety.ts` (FR-004, FR-012, D-001).
- [X] T025 [P] [US1] Implement the format-specific simulated footer for email, document, transcript and export items and watermark for letters and PDFs in `data/synthetic/simulated-markings.ts` (FR-006, SYN-SAF-10, SYN-CHK-03).
- [X] T026 [US1] Implement pack review and showcase-blocking state in `data/synthetic/pack-review.ts` (FR-017, FR-024).
- [X] T027 [P] [US1] Implement writing-friction and solved-problem case generation in `data/synthetic/mess-cases.ts` (FR-015, FR-016, FR-020).
- [X] T028 [US1] Generate the initial `SyntheticDataPack` and static content under `data/synthetic/generated/` (FR-001, FR-002, FR-022, SYN-PRN-04, SYN-PRN-09).
- [X] T029 [US1] Implement the pack validator entry point in `data/synthetic/validate-pack.ts` (FR-004, FR-006, FR-010, NFR-002).
- [X] T030 [US1] Add answer-key and writing-audit-trail generation in `data/synthetic/answer-key/` (FR-022, FR-023, SYN-GEN-01, SYN-GEN-02, SYN-GEN-03, SYN-GEN-04, SYN-GEN-05, SYN-GEN-06, SYN-GEN-07).

**Checkpoint**: One independently validated pack can be regenerated with identical hashes and remains showcase-blocked until named review.

## Phase 4: User Story 2 - Supply Seeds to Data-Holding Mocks (Priority: P1)

**Goal**: Derive aligned, catalogue-reconciled seeds for every data-holding mock and keep answer-key data outside runtime.

**Independent Test**: Run catalogue reconciliation and F-002 mock loading; verify pack/item alignment, access metadata, 60+ questions and answer-key isolation.

### Tests for User Story 2

- [X] T031 [P] [US2] Add fail-first seed derivation and pack-mismatch tests in `tests/unit/mock-seed.test.ts` (FR-007, FR-008).
- [X] T032 [P] [US2] Add fail-first access-metadata and responsibility tests in `tests/unit/seed-access.test.ts` (FR-008, SYN-SEED-02).
- [X] T033 [P] [US2] Add fail-first assistant question-set and six-week-case tests in `tests/unit/assistant-seed.test.ts` (FR-009, FR-022, NFR-AI-07, SYN-KEY-01, SYN-KEY-02, SYN-KEY-03, SYN-KEY-04, SYN-KEY-05, SYN-KEY-06).
- [X] T034 [P] [US2] Add fail-first seed-loader integration tests using F-002 behavior in `tests/integration/mock-seed-loader.test.ts` (FR-008, SYN-SEED-03, SYN-SEED-04, SYN-SEED-05, SYN-SEED-06, SIM-MCK-15, SIM-MCK-16).
- [X] T035 [P] [US2] Add fail-first wider-backend catalogue and filter-plant tests with named positive assertions at every listed position, negative assertions outside those positions and coverage over every catalogue backend in `tests/integration/wider-backends.test.ts` (FR-011, FR-014, SYN-EXT-01, SYN-EXT-02, SYN-EXT-03, SYN-EXT-04, SYN-EXT-05, SYN-CHK-17, SYN-CHK-18).
- [X] T036 [P] [US2] Add fail-first FR-023 audit-trail completeness tests that reject missing or null `writingRunId`, `promptText`, `modelSetting`, `sourceFactIds`, `safetyDecisionIds`, `generatedOutput`, `handEdit`, `actorId`, `approvedBy` or `approvedAt`, and prove answer-key/payload exclusions, in `tests/unit/answer-key-isolation.test.ts` (FR-009, FR-023, NFR-003, SYN-GEN-01 to SYN-GEN-07).

### Implementation for User Story 2

- [X] T037 [US2] Implement the pack-to-mock seed derivation module in `data/synthetic/derive-seeds.ts` (FR-007, FR-008, SYN-SEED-04, SYN-SEED-05).
- [X] T038 [P] [US2] Implement seed access metadata in `data/synthetic/seed-access.ts` (FR-008, SYN-SEED-02).
- [X] T039 [P] [US2] Implement relative-date rebasing metadata in `data/synthetic/seed-rebasing.ts` (FR-008, FR-019, SYN-SEED-03).
- [X] T040 [US2] Generate one seed for each qualified data-holding catalogue target under `data/synthetic/seeds/` (FR-008, FR-014, SYN-SEED-01, SYN-SEED-04, SYN-SEED-06, SYN-CHK-15, SYN-CHK-16, SYN-CHK-19).
- [X] T041 [US2] Generate the SYS-009 assistant seed with at least 60 question/answer/source records in `data/synthetic/seeds/sys-009.json` (FR-009, FR-022, SYN-SEED-06, SYN-KEY-04, SYN-KEY-05).
- [X] T042 [P] [US2] Mark FR-021 as deferred conditional work owned by the product owner, generate only generic catalogue-qualified mappings now for SYS-001 to SYS-010 and SYS-013, SYS-016, SYS-018 and SYS-021 to SYS-026 under `data/synthetic/seeds/`, and gate redesign at G3 of the feature that assigns the wider backend a real product (FR-008, FR-011, FR-021, SYN-EXT-05).
- [X] T043 [US2] Keep answer-key and expected-connector results test/reviewer-only under `data/synthetic/answer-key/` (FR-009, FR-022).
- [X] T044 [US2] Integrate F-002's existing seed loader with F-003 seeds in `tests/integration/mock-seed-loader.test.ts` without adding a second loader (FR-008, NFR-003).

**Checkpoint**: The generated seed set reconciles to the pack and catalogue, loads through F-002, and isolates answer-key content from runtime.

## Phase 5: Mock, Connector and Contract Completion

**Purpose**: Complete the cross-cutting mock, contract, access, fault and connector-evidence tasks for F-003.

**Scope boundary**: Per-connector fault-mode, data-class and request-identifier tests required by SIM-CON-08 are out of scope for F-003 and belong to each connector's own feature. F-003 provides catalogue reconciliation and shared seed fixtures only.

- [X] T045 [P] Add mock seed fixtures before connector test execution in `mocks/fixtures/f003/` (FR-008, FR-014).
- [X] T046 [P] Add contract tests for SYS/CON mappings and seed forms in `tests/contract/connector-seed-contract.test.ts` (FR-007, FR-008).
- [X] T047 [P] Add allowed-view and denied-view access tests for seed items in `tests/integration/seed-ring-fencing.test.ts` (FR-008, FS-ACC-03, FS-ACC-04, SYN-SEED-02).
- [X] T048 [P] Add catalogue-derived target and fault-mode reconciliation tests in `tests/integration/connector-seed-fault.test.ts` (FR-008, FR-014).
- [X] T049 [P] Add answer-key and source-reference isolation checks to `tests/unit/answer-key-isolation.test.ts` (FR-009, FR-023).

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Finish documentation, observability, residency, performance and release safeguards.

- [X] T050 [P] Update F-003 feature documentation and task execution evidence in `specs/003-synthetic-data-pack-and/quickstart.md` (FR-003, FR-024).
- [X] T051 [P] Add payload-free generator and reconciliation audit logging in `data/synthetic/observability.ts` (FR-022, FR-023, NFR-002).
- [X] T052 [P] Add residency and build-time external-AI disclosure checks in `tests/unit/residency.test.ts` (NFR-001, NFR-003, SYN-SAF-12).
- [X] T053 [P] Add repeatability performance checks for pack and seed generation in `tests/integration/generation-performance.test.ts` (NFR-001).
- [X] T054 [P] Add no-UI/accessibility not-applicable evidence to `specs/003-synthetic-data-pack-and/nfr-verification-plan.md` (NFR-001).
- [X] T055 [P] Add mock-only and answer-key exclusion checks to package and build validation in `tests/unit/synthetic-package-boundary.test.ts` (NFR-002, NFR-003, NFR-INT-09, NFR-INT-10, NFR-INT-11, NFR-SEC-D07, SIM-MCK-18).
- [X] T056 Run the F-003 quickstart generate, validate, rebuild-hash and F-002 mock-loading sequence (FR-001, FR-003, FR-008).
- [X] T057 Run `npm test`, `npm run lint`, `npm run type-check`, `npm run build`, `python3 governance/scripts/check_residency.py --strict` and `python3 governance/scripts/check_graph_scopes.py` from the repository root (P1-P4, NFR-001, FS-DM-07).
- [X] T058 Add the F-003 closing convergence evidence note to `specs/003-synthetic-data-pack-and/implementation-notes.md` (FR-024, NFR-002, NFR-003).
- [X] T059 [P] Reconcile `specs/003-synthetic-data-pack-and/cost-model.md` and `specs/003-synthetic-data-pack-and/privacy-assessment.md` with ADR-003's build-time writer, static repository boundary and client-review condition (FR-023).
- [X] T060 [P] Verify that `specs/003-synthetic-data-pack-and/threat-model.md` records pass and fail thresholds for prompt injection, source trace and answer-key isolation and add assertions to the corresponding tests (FR-023, NFR-AI-07).

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup; blocks all user stories.
- **User Story 1 (Phase 3)**: Depends on Phase 2 and can proceed independently after the foundation.
- **User Story 2 (Phase 4)**: Depends on Phase 2 and F-003 pack types plus F-002 seed-loader behavior.
- **Mock and Connector Completion (Phase 5)**: Depends on pack and seed implementation.
- **Polish (Phase 6)**: Depends on all feature tasks and mock/connector completion.

### User Story Dependencies

- **User Story 1 (P1)**: Independent of User Story 2 after the Foundation phase.
- **User Story 2 (P1)**: Uses the User Story 1 pack contract but does not require its static showcase review to be complete.

### Within Each User Story

- Contract and unit tests are written before implementation.
- Schemas, types and shared validation precede generators.
- Generator work precedes seed derivation.
- Seed reconciliation precedes mock integration.
- Story completion is independently validated before moving to the next priority.

## Parallel Opportunities

- T002 and T003 can run in parallel with Setup.
- T005-T011 can run in parallel after the data and test directories exist.
- T016-T020 can run in parallel within User Story 1.
- T023-T025 and T027 can run in parallel after shared types and validation exist.
- T031-T036 can run in parallel within User Story 2.
- T038-T039 and T042-T043 can run in parallel after seed derivation types exist.
- T045-T049 can run in parallel after seeds exist.
- T050-T055 can run in parallel in the polish phase.

## Parallel Example: User Story 1

```text
T023 Implement invented-person name screening
T024 Implement fictional phone-range omission
T025 Implement simulated markings
T027 Implement working-friction and solved-problem cases
```

## Parallel Example: User Story 2

```text
T038 Implement seed access metadata
T039 Implement seed rebasing metadata
T042 Generate wider-backend seed mappings
T043 Keep answer-key content test/reviewer-only
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phases 1-2.
2. Complete User Story 1.
3. Stop and validate determinism, safety and review blocking.
4. Do not proceed to client showcase use.

### Incremental Delivery

1. Complete Setup and Foundation.
2. Add User Story 1 and validate the pack independently.
3. Add User Story 2 and validate catalogue reconciliation and mock loading.
4. Complete contract, mock, documentation and cross-cutting tasks.
5. Run all quality checks before human gate review.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/003-synthetic-data-pack-and/spec.md` | F-003 revised draft | `694a649f2e71` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 plan | `Not separately calculated` |
| `specs/003-synthetic-data-pack-and/data-model.md` | F-003 data model | `Not separately calculated` |
| `specs/003-synthetic-data-pack-and/contracts/synthetic-pack.schema.json` | F-003 contract | `Not separately calculated` |
| `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` | F-003 contract | `Not separately calculated` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `Not separately calculated` |

## Phase 7: Convergence

- [ ] T061 Record or resolve the processing locations for the 12 SYS catalogue entries reported by the strict residency check, then rerun `python3 governance/scripts/check_residency.py --strict` per T057 (P9, NFR-001, FS-DM-07) (partial)
- [X] T062 Add dedicated prompt-injection and source-trace assertions that enforce the threat-model pass and fail thresholds in the corresponding tests per T060 (FR-023, NFR-AI-07) (partial)
