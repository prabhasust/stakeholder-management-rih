# Tasks: Record Store Connector and Data Model

**Input**: Design documents under `specs/005-record-store-connector-and/` — `spec.md`, `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `test-strategy.md`, `nfr-verification-plan.md`, `threat-model.md`, `connector-specification.md`, `mock-specification.md`, `contracts/record-store-webapi.openapi.yaml`, `contracts/record-store-port.md`, `contracts/records-seed.schema.json`.

**Prerequisites**: G3 valid (**Observed**: `check_gate.py --feature 005 --gate G3` passed on 2026-12-01).

**Tests**: Included. Every FR and NFR needs a failing test before its code (P10, `test-strategy.md`). A test asserts what a caller observes: a reply, a refusal with its category and field, a value, or the absence of a record. All tests run in simulated mode with no tenant and no internet (NFR-004). Test IDs (`T-…`, `P-…`) are those of `test-strategy.md`.

**Labels**: **Source** (spec or plan ID), **Decision** (a person's, dated), **Proposal**, **Observed** (checked in this checkout).

## Format: `- [ ] T### [P?] [US#?] [IDs] Description — files (test: ID)`

- **[P]**: can run in parallel (different files, no unfinished dependency).
- **[US#]**: the user story the task serves (user-story phases only).
- **[IDs]**: requirement ids from `spec.md` that the task covers.
- One task per commit; commit message `T### [FR-###] short summary` (AGENTS.md). Tick the box in the commit that completes the task; `tasks.md` is changed only by ticking boxes, and anything else goes in `implementation-notes.md`.
- Paths are relative to the repository root; `S/` means `specs/005-record-store-connector-and/`.

## Story order and why it differs from priority order

Spec stories 1, 2 and 3 are all P1; stories 4 and 5 are P2; story 6 is P3. The phases below follow the build dependency inside those priorities: the records mock and its seed come first (US3, CF-17: the connector cannot be built or proven until its mock exists), then the answer key the access tests read (US4, spec: "follows Story 3"), then the connector (US1), then the data-model rules (US2), then the fault modes (US5), then modes and limits (US6). Tests before code holds in every phase.

## Required task types (preset addendum)

| Type | Where | Note |
|---|---|---|
| Contract files and contract tests before code | T008, T015, T045 | The contract file exists (`S/contracts/`); tests precede the loader and client |
| Unit tests, then the code | every phase | Test task numbers are lower than the build tasks they prove |
| Access tests: grant and refusal for each rule | T020, T021, T047, T057–T063 | Each rule has a grant and a refusal case; access plants and canaries cover every route |
| Mock service and seed before the connector | Phase 3 (T016–T036), Phase 4 | `mocks/record-store/` is never mixed with connector code (T024) |
| Connector work in simulated mode: specification, mapping, contract tests, five fault modes, data class filter | T041, T050, T071–T077, T079, T084 | |
| Note of what a person must run in sandbox mode | T085 | Parity (T-PAR-01), access evidence, retention, encryption at rest |
| Accessibility | Not applicable | F-005 adds no screen (plan, P13) |
| Observability: correlation id, logs | T080, T083 | Request id across hops; payload-free diagnostics; metrics and alerts are F-011 (plan: "Production monitoring is F-011") |
| Security: threat-model controls and scans | T089 | Every S-nn and L-nn row mapped to a passing test |
| Residency check | T088 | No new region or component; the check still runs |
| Performance test for each budget the plan names | T049 (NFR-001), T081 (limiter unit test only) | **Decision** DEC-F005-05: P-RATE-01 and Story 6 scenario 10 move to F-036; T081 and T086 build only the limiter and its unit test |
| Infrastructure code | Not applicable | Nothing is deployed; the real Dataverse solution is a separate backlog feature (DEC-F005-02) |
| Documents and diagrams | T084, T092 | Architecture document, sequences, ADRs, connector specification |

---

## Phase 1: Setup (shared infrastructure)

**Purpose**: Confirm the preconditions the plan names as stop conditions, confirm the three approved packages are installed, and make the quality commands cover the new `packages/` folder.

- [x] T001 [FR-011, FR-035] Check the stop conditions for implement: the feature branch holds base commit `bdacbb6` (SYS-006 lists `public`) and `d08acd0` (a connector may import `connectors/shared/`). A person has merged the base branch into this branch (**Observed** by the analysis: both commits are ancestors of HEAD). Run `git merge-base --is-ancestor bdacbb6 HEAD` and `git merge-base --is-ancestor d08acd0 HEAD`; read-only, no file changes. If either exits non-zero, stop and write a G01 stop note — a person merges the base branch (DEC-F005-14, DEC-F005-09) — `git log` only (test: both commands exit 0; T-DCF-01 depends on it)
- [x] T002 [FR-006, NFR-003, NFR-PERF-10] Record in `S/implementation-notes.md` two decisions of the product owner (tasks gate feedback #1). **DEC-F005-05**: the SYS-006 catalogue entry has no request limit, so Story 6 scenario 10 and P-RATE-01 move to F-036 (CHK038 option A); T086 builds only the limiter and its unit test, with a test-only limit from a fixture and no product limit value. **DEC-F005-15**: the seven vendor facts marked **[Confirm]** in `connector-specification.md` §11a are confirmed against the vendor's documentation before the first sandbox run, not before G4; the records mock is built to the shapes the connector specification states, each fact stays marked **[Confirm]**, and T085 lists them as checks for the person who runs sandbox mode. Do not edit the catalogue (human-owned) — `S/implementation-notes.md` (test: the file names both decisions and what each means for the build)
- [x] T003 [FR-007, NFR-004] Confirm the three packages approved in ADR-003 (DEC-F005-07). A person merged the base branch, so they are already installed with the pins the plan names; this task installs nothing and changes no file. Run `npm ci`; confirm `yaml@2.8.0`, `ajv@8.17.1` and `ajv-formats@3.0.1` are in `package.json` and `package-lock.json` at exactly those versions, with no other new top-level dependency; confirm `npm run build` exits 0. If a version differs, stop and write a G01 stop note — `package.json`, `package-lock.json` read only (test: `npm ci` and `npm run build` exit 0; the three versions match the plan)
- [x] T004 [FR-013] Make the root quality commands cover `packages/`: extend `tests/integration/root-quality-commands.test.ts` first so it fails while `packages` is missing from the checked paths, then add `packages/**/*.ts` to `tsconfig.json` `include` and `"packages"` to `foundationPaths` in `scripts/run-quality-checks.ts` (and to `eslint.config.mjs` if it lists folders) — `tests/integration/root-quality-commands.test.ts`, `tsconfig.json`, `scripts/run-quality-checks.ts`, `eslint.config.mjs` (test: a file under `packages/` is linted and type-checked)

**Checkpoint**: preconditions confirmed, packages confirmed, quality commands cover every new folder.

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: Extend F-002's shared modules where F-005 needs them (research R-04, additive, defaults keep F-002 tests passing), write the canonical model, and load the contract. No user story starts until this phase passes.

**CRITICAL**: the extensions are made in the shared modules, never forked into the connector or mock.

### Tests first

- [x] T005 [P] [FR-004, FR-005, FR-043] Add failing unit tests for the connector-shared extensions: the circuit breaker opens after 5 consecutive failures and stays open 30 s (the 6th call makes no request); one attempt is cut off at 8,000 ms and returns `timeout`; a throttled reply whose `Retry-After` is longer than the call budget (30,000 ms) returns `throttled` with `retryAfterMilliseconds` and no earlier retry; `ConnectorError` carries optional `fieldName` and `ruleId`; every existing F-002 connector test still passes with the defaults — `tests/unit/connector-shared-extensions.test.ts` (test: R-04 list, connector specification §6)
- [x] T006 [P] [FR-012, FR-033, FR-034, FR-037, SYN-SEED-03, SYN-SEED-04, SYN-TIM-01, SIM-MCK-06] Add failing unit tests for the mock-shared extensions: the six seeded users of `data-model.md` §6 exist with scopes, clearance and column-profile flag; a run issues a credential per seeded user and a lookup finds the run and user from the credential; reset returns per-run state to the re-based seed; the seed loader refuses a seed whose `packVersion` differs from the pack; seed `dateOffset` values equal now + offset; the request log records the caller's request id; existing F-002 mock tests still pass — `tests/unit/mock-shared-extensions.test.ts` (test: R-04 list)
- [x] T007 [P] [FR-013, FR-015, FR-023, FR-024] Add failing tests for the canonical model: canonical types and the 25 table schemas list the same fields; every custom table name carries the `srih_` prefix; the Person schema has no role field and a role sent on a person is `bad_data`; `governmentid`, `birthdate` and `mobilephone` are undeclared and refused; every field has one `x-data-class`, the nine R-11 fields carry the classes of `data-model.md` §4, and `AiSuggestion.suggestedValue` is the only `by-target-field` — `tests/unit/canonical-model.test.ts`, `tests/contract/classification-lint.test.ts` (test: T-CM-01, T-CLS-01)
- [x] T008 [P] [FR-007, SIM-CON-03, SIM-MCK-01] Add failing contract tests: the connector and the mock load the same file path and version of `S/contracts/record-store-webapi.openapi.yaml`; every mock route equals a contract path; the structural validator refuses a reply or seed row that holds an undeclared property — `tests/contract/record-store-contract-file.test.ts` (test: T-CTR-01)

### Implementation

- [x] T009 [FR-004, FR-005, FR-043] Implement the connector-shared extensions of R-04: breaker failure threshold and open period, per-attempt time limit, "throttled when `Retry-After` exceeds the budget" in retry, and optional `fieldName` and `ruleId` on `ConnectorError` (depends on T005) — `connectors/shared/circuit-breaker.ts`, `connectors/shared/retry.ts`, `connectors/shared/errors.ts`, `connectors/shared/types.ts` (test: T005 passes, F-002 tests unchanged)
- [x] T010 [FR-012, FR-033, FR-034, FR-037, SYN-SEED-03, SYN-SEED-04, SYN-TIM-01] Implement the mock-shared extensions of R-04: seeded-user personas (network cleared to sensitive; network cleared to restricted; retail-facing probe cleared to sensitive; both scopes cleared to restricted; one user without the opinion column profile; one support administrator with no scope), run-bound credentials with run lookup, per-run state with reset, pack-version check and date re-basing in the seed loader, caller request id in the request log (depends on T006) — `mocks/shared/persona.ts`, `mocks/shared/run-manager.ts`, `mocks/shared/seed-loader.ts`, `mocks/shared/request-log.ts` (test: T006 passes, F-002 tests unchanged)
- [x] T011 [P] [FR-013, FR-015, FR-020, FR-023, FR-024] Write the schemas for Stakeholder Group, Organisation, Person, Role, Topic, Category, Setting and AI Field Mode with `x-data-class` per field, `x-required-on-create`, choice lists and no role field on Person — `packages/canonical-model/schemas/stakeholder-group.schema.json`, `organisation.schema.json`, `person.schema.json`, `role.schema.json`, `topic.schema.json`, `category.schema.json`, `setting.schema.json`, `ai-field-mode.schema.json` (test: T-CM-01, T-CLS-01)
- [x] T012 [P] [FR-013, FR-014, FR-018, FR-021, FR-024] Write the schemas for Interaction, Link, Issue, Position, Position Version, Commitment, Risk, Document, Relationship Assignment and Assessment, including the nine R-11 classes where they apply and `responsiblePerson` (class `general-personal`) on the tables of `data-model.md` §3 — `packages/canonical-model/schemas/interaction.schema.json`, `link.schema.json`, `issue.schema.json`, `position.schema.json`, `position-version.schema.json`, `commitment.schema.json`, `risk.schema.json`, `document.schema.json`, `relationship-assignment.schema.json`, `assessment.schema.json` (test: T-CM-01, T-CLS-01)
- [x] T013 [P] [FR-013, FR-024] Write the schemas for Capture Item, Briefing Pack, Briefing Source, AI Suggestion, Knowledge Session, Migration Batch and Migration Row (`restricted` on capture-item proposed summary and migration-row data; `suggestedValue` is `by-target-field`) — `packages/canonical-model/schemas/capture-item.schema.json`, `briefing-pack.schema.json`, `briefing-source.schema.json`, `ai-suggestion.schema.json`, `knowledge-session.schema.json`, `migration-batch.schema.json`, `migration-row.schema.json` (test: T-CM-01, T-CLS-01)
- [x] T014 [FR-013, FR-014, FR-024] Write the hand-written canonical types and `table-rules.ts` (scope rule `no-parent`, `child-of:<table>`, `link-stricter` or `reference`, and parent, per table, as `data-model.md` §2), so the types equal the schemas (DEC-F005-08; depends on T011, T012, T013) — `packages/canonical-model/types.ts`, `packages/canonical-model/table-rules.ts` (test: T007 passes)
- [x] T015 [FR-007, SIM-CON-03] Implement `loadContract` and `validateAgainstContract` with `yaml` and `ajv` (ADR-003), refusing undeclared properties and honouring `format` through `ajv-formats`; the connector side lives in `connectors/record-store/contract.ts` and the mock side extends `mocks/shared/contract-loader.ts`, both reading `S/contracts/record-store-webapi.openapi.yaml` (depends on T003, T008) — `connectors/record-store/contract.ts`, `mocks/shared/contract-loader.ts` (test: T008 passes)

**Checkpoint**: shared modules extended, canonical model and contract loader in place. User story phases can start.

---

## Phase 3: User Story 3 — Develop against a records mock seeded from the synthetic data pack (Priority: P1)

**Goal**: A records mock that copies the Dataverse Web API from the same contract file, holds the records seed built by script from the pack, applies the access rules per seeded user, and starts with every other mock from one command.

**Independent test**: Start all mocks with one command and no network; read the records mock's seed version, item list and access fields; run the access plants for two seeded users; reset and observe the seed state again (spec, Story 3).

### Tests for User Story 3 (write first; each must fail)

- [x] T016 [P] [US3] [FR-036, FR-037, FR-042, SYN-SEED-01, SYN-SEED-02, SYN-SEED-05, SYN-SAF-10, SYN-SAF-11, SIM-DAT-09] Add failing unit tests: regenerating the pack twice gives byte-identical files; every seed item carries scope, sensitivity, responsible person, permitted viewers and the pack version; every item is marked simulated; every seed item is an item of the pack, except the 2 fault fixtures; and, in both directions, the count of seed items per table equals the pack's count per table with the fault fixtures excluded, so a seed that drops a pack item fails; every new hub-record text item has an entry in `data/synthetic/answer-key/writing-audit.json` (T028) — `tests/unit/records-seed.test.ts` (test: T-SEED-01, T-SEED-02, T-SEED-08, T-SEED-09; SC-006)
- [x] T017 [P] [US3] [FR-038, FR-041, SYN-CHK-08] Add failing unit tests: 20 access plants and 2 fault fixtures (the fixtures left out of every count); at least one record in each of the 54 combinations of kind × scope (Network, Retail-facing) × sensitivity (General, Sensitive, Ministerial – restricted), where a plant may also count; the canary minimum of N2 (one at Ministerial – restricted in each of interactions, commitments, issues, positions, risks and assessments, one in each ring-fenced scope, one link to a canary-bearing restricted artefact) and the Q8 link between a Network artefact and a Retail-facing person. The test fails when any table is short — `tests/unit/records-seed-counts.test.ts` (test: T-SEED-05, T-SEED-07; Story 3 scenarios 12 and 17)
- [x] T018 [P] [US3] [FR-039, SYN-PRN-09, SIM-DAT-10] Add failing unit tests: for every seeded record the real-interface form and the mock-seed form hold the same content and expected result, and both validate against the table's contract schema and `S/contracts/records-seed.schema.json` — `tests/unit/records-seed-forms.test.ts` (test: T-SEED-06)
- [x] T019 [P] [US3] [FR-037, FR-033, SYN-SEED-03, SYN-SEED-04, SIM-MCK-14] Add failing integration tests: the records mock refuses to start from a seed of another pack version; after generation all 24 seeds in `data/synthetic/seeds/` name the new version and every mock starts from its seed; starting with simulation time X gives record dates X + offset — `tests/integration/records-seed-version.test.ts` (test: T-SEED-03, T-SEED-04, T-SEED-10; SC-011)
- [x] T020 [P] [US3] [FR-038, FR-029, SIM-DAT-06] Add failing integration tests that run against the mock directly, with mock tokens: first count the canaries against N2 (a short count fails the test before any user check), then for every seeded user outside each canary's scope or clearance list, search and read by id and observe that no canary phrase is returned, and that the canary-bearing artefact's link is returned to no user who may not see the artefact — `tests/integration/records-canary.test.ts` (test: T-CAN-01; SC-002)
- [x] T021 [P] [US3] [FR-030, FR-029, FR-028, FR-002, FR-034, SIM-MCK-07, SIM-MCK-13, SIM-MCK-15] Add failing integration tests with the mock called directly (never through CON-08): create, read, change, delete, search (keyword), list with filter, field choice and paging, changes since a point, throttle with `Retry-After`, and each of the five fault modes gives its Dataverse-shaped reply; delete of a visible record removes and audits it, a hidden and a missing id both give the same 404, and delete in down mode gives 503 with nothing removed; reset returns the seed state; the status view shows received field names and outcomes with no value and no record id — `tests/integration/records-mock-operations.test.ts` (test: T-MCK-01, T-MCK-07, T-MCK-05, T-MCK-06)
- [x] T022 [P] [US3] [FR-033, NFR-002, NFR-SEC-D01, SIM-M365-04, SIM-MCK-18] Add failing security tests: a JWT-shaped token and a token from another run are refused with 401 and no state change; a client offering TLS 1.1 and a client using plain HTTP are both refused — `tests/security/records-mock-security.test.ts` (test: T-MCK-04, T-TLS-01)
- [x] T023 [P] [US3] [FR-031, FR-029, SIM-M365-05, SIM-MCK-17] Add failing unit tests: the mock's description states its own version, the version of the real interface it copies, the rule list and the list of what the real service does that the mock leaves out; for every seed item the mock's access decision per seeded user equals the item's `permittedViewers` — `tests/unit/records-mock-description.test.ts`, `tests/unit/records-mock-access-decision.test.ts` (test: T-MCK-02, T-ACC-04)
- [x] T024 [P] [US3] [FR-035, SIM-CON-10, SIM-MCK-18, NFR-INT-10] Add failing security tests: no file under `apps/`, `services/`, `connectors/` or `packages/` imports from `mocks/`; mock code and connector code sit in separate folders; the mock appears in no deployable list or package contents — `tests/security/record-store-boundary.test.ts` (test: T-SEC-01)
- [x] T025 [P] [US3] [FR-033, NFR-004, SIM-MCK-14] Add failing integration tests: `npm run start:local` with outbound network blocked makes every mock ready within 5 minutes, measured from a cold process with dependencies installed, and the records mock holds the seed — `tests/integration/records-mock-start.test.ts` (test: T-STR-01; SC-008)

### Implementation for User Story 3

- [x] T026 [US3] [FR-036, FR-027, FR-020] Extend the pack generator with the nine hub-record kinds (organisations, people, interactions, links, commitments, issues, positions, risks, assessments) in the shape of each FS section 5.2 table, the reference rows (roles Owner, Policy setter, Regulator, Customer / developer; stakeholder group ACT Government live at MVP; status rating, sentiment and sensitivity scales; review periods; the 60-day stale threshold; commitment reminders; the placeholder client role "Distributor" marked placeholder, A-03), and raise the pack version to `1.1.0` (ADR-004) — `data/synthetic/types.ts`, `data/synthetic/hub-records.ts`, `data/synthetic/generate-pack.ts`, `data/synthetic/config/pack.json` (test: T016, T017 partly)
- [x] T027 [US3] [FR-038, FR-041, FR-014] Add to the generator the minimum counts (every kind × scope × sensitivity), the 20 access plants, the 2 fault fixtures (`FAULT-SYS006-DUPLICATE`, `FAULT-SYS006-MALFORMED`), the N2 canaries placed only in classified free-text fields, and the Network–Retail-facing link (same file as T026, so after it) — `data/synthetic/hub-records.ts`, `data/synthetic/generate-pack.ts` (test: T017 passes)
- [x] T028 [US3] [FR-036, SYN-GEN-01, SYN-GEN-07, NFR-AI-11, NFR-AI-12] Extend the writing audit for the new hub-record content written at build time by the coding agent under WVR-002: every new text item is listed with how it was written; no AI service is added to the hub, the connector or the mock — `data/synthetic/generate-pack.ts` writing `data/synthetic/answer-key/writing-audit.json` (test: the T016 writing-audit assertion fails before this task and passes after; existing F-003 safety and writing-audit tests still pass)
- [x] T029 [US3] [FR-037, FR-039, FR-042, SYN-SEED-01, SYN-SEED-02, SYN-SEED-04, SYN-SEED-05, SYN-PRN-09] Add per-target seed selection and derive the records seed `data/synthetic/seeds/sys-006.json`: mock-seed form and real-interface form per record, scope, sensitivity (the stricter value for links), responsible person, `permittedViewers` computed by RS-09, `dateOffset`, `packVersion`, simulated marking; validate against `S/contracts/records-seed.schema.json` (depends on T027) — `data/synthetic/derive-seeds.ts`, `data/synthetic/seed-access.ts`, `data/synthetic/simulated-markings.ts`, `data/synthetic/reconcile-seeds.ts` (test: T016, T017, T018 pass)
- [x] T030 [US3] [FR-037, SYN-SEED-04] Run `npm run generate` and `npm run validate`, then commit the regenerated `data/synthetic/generated/pack.json` and all 24 files in `data/synthetic/seeds/` in the same change, so every seed names pack version `1.1.0`; run `npm run generate` a second time and confirm no file differs (depends on T029) — `data/synthetic/generated/pack.json`, `data/synthetic/seeds/*.json` (test: T019 seeds part, T-SEED-01, T-SEED-04)
- [x] T031 [P] [US3] [FR-030, FR-028, FR-034, SIM-MCK-15] Implement the per-run record tables with row versions (`@odata.etag`), archive state, and a change history of action, user and time (no field names or values), loaded from the re-based seed and returned to it by reset — `mocks/record-store/store.ts` (test: T021, T-MCK-05)
- [x] T032 [P] [US3] [FR-002, FR-030, NFR-DAT-10, SIM-M365-01] Implement the OData subset the contract declares (`$select`, `$filter` including `any()` on links, paging, track-changes) and keyword search over name, title and subject columns and free text of class `general` or `sensitive` only, never an `opinion` column, never `restricted` free text and never an archived record, capped at 100 per call with a `skip` cursor — `mocks/record-store/odata-query.ts`, `mocks/record-store/search.ts` (test: T021, T-OPS-09 later)
- [x] T033 [P] [US3] [FR-029, FR-024, NFR-RF-01, FS-ACC-03, FS-ACC-04, FS-ACC-05] Implement RS-09 (a user sees a record only if they hold its scope — both for `network-and-retail-facing` — and are cleared to its sensitivity; otherwise 404 by id and omitted from lists, search, the search `Count`, the change feed and change history) and RS-10 (`opinion` columns `null` and not searched without the profile) per seeded user — `mocks/record-store/access-rules.ts` (test: T020, T023)
- [x] T034 [US3] [FR-030, SIM-MCK-05, SIM-M365-02, SIM-M365-03] Implement the Dataverse-shaped replies for the five F-002 fault modes: down (503), slow (10-second delay), throttled (429 with `Retry-After`), bad data (a body that fails the contract) and duplicate (the same item twice), driven by the F-002 fault-mode switch (depends on T031) — `mocks/record-store/faults.ts` (test: T021)
- [x] T035 [US3] [FR-030, FR-033, FR-034, NFR-002, SIM-MCK-04, SIM-MCK-16, SIM-M365-04] Implement the HTTPS loopback server for the Web API slice: TLS 1.2 or higher with a throw-away certificate made by `openssl` at start and never committed (DEC-F005-11), mock-token check, the contract's routes only, request log with the caller's request id, received-field recording and the F-002 status view (depends on T031, T032, T033, T034) — `mocks/record-store/server.ts` (test: T021, T022 pass)
- [x] T036 [US3] [FR-031, FR-032, FR-033, SIM-MCK-14, SIM-MCK-17] Write `mocks/record-store/SPEC.md` as a pointer to the approved `S/mock-specification.md`, expose the mock's description (versions, rule list, left-out list), register the mock in `mocks/index.ts`, and start it from `scripts/start-local.ts` on the same run manager (depends on T035) — `mocks/record-store/SPEC.md`, `mocks/index.ts`, `scripts/start-local.ts` (test: T023, T025, T024 pass)

**Checkpoint**: the records mock starts with one command, holds the seed and answers the contract. Story 3 is testable alone.

---

## Phase 4: User Story 4 — Know the expected result of every records connector test (Priority: P2)

**Goal**: The answer key says, for every item in the records seed, that it is seeded into SYS-006 and what each connector test that uses it should observe.

**Independent test**: For every records seed item, look up its answer-key entry and compare it with what each named connector test observed (spec, Story 4).

### Tests for User Story 4 (write first)

- [x] T037 [P] [US4] [FR-040, SYN-KEY-06] Add failing unit tests: every records seed item has an answer-key entry that names SYS-006 and each connector test's expected result (`returned`, `not-returned`, `field-empty`, `refused-bad-data`, `listed-once`, `bad-data-reported`); a plant names both the user who may see it and the user who may not; a fault fixture names its fault; canaries are listed with their item ids — `tests/unit/records-answer-key.test.ts` (test: T-KEY-01; SC-007)
- [x] T038 [P] [US4] [FR-040, SYN-KEY-04] Add failing security tests: trace file reads during mock start and connector calls and observe that `data/synthetic/answer-key/answer-key.json` is never opened by the mock or the hub — `tests/security/answer-key-not-loaded.test.ts` (test: T-KEY-02)

### Implementation for User Story 4

- [x] T039 [US4] [FR-040, SYN-KEY-04, SYN-KEY-06] Add the optional `connectorTests` list and `canaries` to the answer-key record type, set `seededBackends` to SYS-006 for every records seed item, write each entry from the generator (never by hand), and run `npm run generate` again so the key matches the seed; the mock and the hub read seeds only (depends on T030) — `data/synthetic/types.ts`, `data/synthetic/hub-records.ts`, `data/synthetic/generate-pack.ts`, `data/synthetic/answer-key/answer-key.json` (test: T037, T038 pass; T-SEED-01 still byte-identical)

**Checkpoint**: tests can read ground truth from the answer key instead of from what the code returns.

---

## Phase 5: User Story 1 — Keep hub records in the record store as the signed-in user (Priority: P1) 🎯 MVP

**Goal**: A hub feature creates, reads, changes, archives and searches records in the record store through CON-08 as the signed-in user, and each user gets only what the seed says they may see.

**Independent test**: In simulated mode, with two seeded users in different scopes, create, read, change and search records through the record store connector and observe that each user gets only what the seed says they may see (spec, Story 1; IT-109).

### Tests for User Story 1 (write first; each must fail)

- [ ] T040 [P] [US1] [FR-001, FR-002, FR-003, FR-004] Add failing unit tests: any port operation with `identity.kind = "service"` returns `forbidden` and the mock's request log stays empty; `capabilities()` lists the port's operations and no delete and no restore; `searchRecords` with a 101-character keyword returns `bad_data` with nothing sent; each vendor reply of connector specification §7 gives exactly the listed category — `tests/unit/record-store-port.test.ts` (test: T-ID-01, T-OPS-06, T-OPS-08, T-SHR-01)
- [ ] T041 [P] [US1] [FR-008, FR-024, SIM-CON-07] Add failing unit tests: every field of every table maps both ways with equal round trip, every field has one data class, and no vendor column name appears outside `mapping.ts` — `tests/unit/record-store-mapping.test.ts` (test: T-MAP-01)
- [ ] T042 [P] [US1] [FR-001, FR-004, FR-029, SIM-CON-06] Add failing integration tests through the BFF records gateway: two seeded users list the same table and each gets exactly their `permittedViewers` rows, with each user's own token reference in the mock log and no service token; an expired token gives `unauthorised` with no data; a lowered clearance is judged on the next call with no cached decision — `tests/integration/record-store-identity.test.ts` (test: T-ID-02, T-ID-03)
- [ ] T043 [P] [US1] [FR-002, FR-014, SIM-CON-01] Add failing integration tests: a Network user creates an interaction (Network, General) and reads it back with the same scope, sensitivity and fields; `listRecords` with a filter, field choice and `pageSize` 10 over 25 rows gives 3 pages, 25 distinct rows and only the chosen fields; `associate` of a topic twice leaves one association; three single-record link saves where the second is refused give each its own result, the first and third are saved and nothing is rolled back. The refusal in the T-OPS-10 case comes from RS-04, RS-06 or RS-08, built in T066, so that part passes after T066, not after T054 — `tests/integration/record-store-operations.test.ts` (test: T-OPS-01, T-OPS-02, T-OPS-05, T-OPS-10)
- [ ] T044 [P] [US1] [FR-002, NFR-DAT-10, SIM-M365-03] Add failing integration tests: a keyword planted in all seven searchable kinds returns hits of every kind the user may see and none they may not; 150 visible matches give 100 hits and a cursor, then the other 50, with no opinion-only, restricted-only or archived hit; `listChangesSince` returns exactly the visible records that changed or were archived, in the store's order, with no hidden record, no canary phrase and no unchanged record — `tests/integration/record-store-search-changes.test.ts` (test: T-OPS-03, T-OPS-09, T-OPS-04)
- [ ] T045 [P] [US1] [FR-002, FR-007, SIM-CON-03] Add failing contract tests: every port operation against the mock returns a reply that passes its contract schema with undeclared properties refused — `tests/contract/record-store-replies.test.ts` (test: T-OPS-07)
- [ ] T046 [P] [US1] [FR-003, FR-028, NFR-DAT-01, NFR-DAT-02, BRU-10, FS-REG-01] Add failing integration tests: create, change and archive then `readChangeHistory` gives three entries (create, change, archive) each with user and time; after archive the record is absent from the default list and present with `includeArchived`; the transport never sends a `DELETE` — `tests/integration/record-store-archive.test.ts` (test: T-ARC-01, T-ARC-02)
- [ ] T047 [P] [US1] [FR-024, FR-029, NFR-PRV-04, NFR-RF-01, FS-ACC-03, FS-ACC-04, FS-ACC-05] Add failing integration tests: for each of the 20 access plants the user who may see it gets it and the user who may not gets no field by read, list, search and direct identifier (read from the answer key); a user without clearance reading a restricted record by id gets 404 with the same body as a missing id; a user without the column profile gets opinion fields `null` and search for opinion-only text finds nothing; `readChangeHistory` of a hidden record and of a missing id give the same `not_found` and never an empty list; `Count` equals the visible hits and does not rise when hidden records are added — `tests/integration/record-store-access.test.ts` (test: T-ACC-01, T-ACC-02, T-ACC-03, T-ACC-05, T-ACC-06; SC-001, SC-003)
- [ ] T048 [P] [US1] [FR-043, SIM-CON-04, NFR-INT-03] Add failing integration tests: two users read the same record, the first saves, the second saves on the old version and gets `conflict`, and the first change stays — `tests/integration/record-store-conflict.test.ts` (test: T-CON-01)
- [ ] T049 [P] [US1] [NFR-001, NFR-PERF-03, NFR-PERF-09, NFR-INT-11] Add a failing performance test: 100 keyword searches against the seeded mock, at least 95 within 5 seconds; the report is labelled early warning, not evidence for the real record store — `tests/performance/record-store-search.test.ts` (test: P-SRCH-01; SC-009)

### Implementation for User Story 1

- [ ] T050 [P] [US1] [FR-008, FR-024, SIM-CON-07] Write the field mapping spec and the mapping, the only place where Dataverse column names meet canonical names, with each field's class carried through (depends on T014, T041) — `connectors/record-store/mapping.md`, `connectors/record-store/mapping.ts` (test: T041 passes)
- [ ] T051 [P] [US1] [FR-004, FR-043] Map each target reply to the shared category as connector specification §7 lists: 400 `SRIH:<rule>:<column>` to `bad_data` with `ruleId` and `fieldName`, 401, 403, 404, 412 (`conflict`, or success when the record already holds the values sent), 429 with `retryAfterMilliseconds`, 503 and refused connection to `unavailable`, no reply within the limit to `timeout` — `connectors/record-store/vendor-errors.ts` (test: T040 vendor-reply part passes)
- [ ] T052 [US1] [FR-001, FR-002, FR-007, NFR-002, NFR-SEC-D01] Implement the web API client on `node:https`: TLS 1.2 or higher, the user's token and `x-ms-client-request-id` on every call, `If-Match` and `If-None-Match` headers, contract validation of every reply (a body that fails is `bad_data` and no content is passed on), and a list page returns each record once (depends on T015, T050, T051) — `connectors/record-store/web-api-client.ts` (test: T045, T044 pass)
- [ ] T053 [P] [US1] [FR-002, FR-003, FR-004] Write the port types exactly as `S/contracts/record-store-port.md` lists them, with no delete and no restore — `connectors/record-store/port.ts` (test: T040 passes)
- [ ] T055 [US1] [FR-003, FR-043, FR-028] Implement in the mock, before the connector operations (T054 depends on this task), RS-11 (a change with an out-of-date version is refused with 412 and the earlier change stays) and RS-12 (archive sets the state, default lists and search leave archived records out, no restore, no cascade) — `mocks/record-store/record-rules.ts` (test: T046, T048 pass)
- [ ] T054 [US1] [FR-001, FR-002, FR-003, FR-004, FR-043] Implement the connector operations `health`, `capabilities`, `createRecord` (the record id made once per call), `readRecord`, `listRecords`, `updateRecord`, `archiveRecord`, `associate`, `searchRecords`, `listChangesSince` and `readChangeHistory`, refusing a service identity before any call; the connector takes its address and limits as an object, and the factory that reads the mode arrives in T082 (depends on T052, T053, T055) — `connectors/record-store/record-store-connector.ts` (test: T040, T042, T044, T046, T047, T048 pass; the T-OPS-10 part of T043 passes after T066)
- [ ] T056 [US1] [FR-001, FR-012] Write the BFF records gateway that passes the signed-in user's identity and the web app's request id to the connector; it adds no HTTP route (F-013 adds routes) — `services/bff/src/records/records-gateway.ts` (test: T042 passes)

**Checkpoint**: a user creates, reads, changes, archives and searches records as themselves, and the access plants, opinion fields and conflict cases behave as the answer key says. Story 1 is the MVP.

---

## Phase 6: User Story 2 — Hold the hub's records in the shape of FS section 5 (Priority: P1)

**Goal**: Every record is held in the agreed shape: roles only on links, scope and sensitivity from creation, no prohibited field, reference values retired not deleted, defaults loaded.

**Independent test**: Attempt to save records that break each link rule and each required-field rule, and observe each refusal; then save valid records and observe them stored with their links, roles, scope and sensitivity (spec, Story 2).

### Tests for User Story 2 (write first; each must fail)

- [ ] T057 [P] [US2] [FR-014, NFR-SEC-D03, FS-ACC-03, FS-ACC-04] Add failing integration tests: each no-parent kind created without scope, then without sensitivity, gives `bad_data` naming `scope` or `sensitivity` and saves nothing; a position version and an assessment created without scope or sensitivity take their parent's and are 404 to a user who cannot see the parent; a child with a differing scope or sensitivity is `bad_data` naming the field; a link between a General interaction and a restricted person is restricted and hidden from a user who can see the interaction but not the person by read, list, search and id, while the same link sent as General is `bad_data`; a Network artefact and a Retail-facing person give a `network-and-retail-facing` link visible only to the both-scopes user; a `hub-wide` reference row (FR-014) is read by every one of the six seeded users, including the support administrator with no scope — `tests/integration/record-scope-rules.test.ts` (test: T-SCP-01, T-SCP-02, T-SCP-03, T-SCP-04, T-SCP-05; SC-012)
- [ ] T058 [P] [US2] [FR-014, NFR-SEC-D03, FS-ACC-03, FS-ACC-04] Add failing tests for refusing a later change: straight to the mock, tightening a position's sensitivity and moving its scope each give 400 `SRIH:RS-13:<column>` with values unchanged, and a position version stays unreadable by a user who could not see the position at creation; at the connector, `updateRecord` with `scope` or `sensitivity` in `changes` gives `bad_data` naming the field with `ruleId` RS-13 for each rule kind (no-parent, child, link, reference) and no request reaches the mock — `tests/integration/record-scope-no-change.test.ts`, `tests/unit/record-scope-no-change.test.ts` (test: T-SCP-06, T-SCP-07; SC-012)
- [ ] T059 [P] [US2] [FR-015, FR-023, D2, BRU-01, FS-REG-03, NFR-PRV-02, FS-DM-07, BRU-13] Add failing contract tests: the Person schema has no role field and a role sent on a person is `bad_data`; `governmentid`, `birthdate` and `mobilephone` sent on a person are `bad_data` and the value is not stored — `tests/contract/person-shape.test.ts` (test: T-DM-01, T-DM-10)
- [ ] T060 [P] [US2] [FR-016, FR-017, FR-018, FS-DM-01, FS-DM-02, FS-DM-03, FS-DM-04] Add failing integration tests: a link with no role or two roles, an external person with a Client-side role and an internal person with a Stakeholder-side role are each `bad_data` and nothing is saved; an interaction missing an internal link, or missing an external link when its type is not internal-only, stays Draft with `bad_data` on `status`, while an internal-only type confirms without an external link; one meeting with one person in two roles and two other people holds every link with its own role — `tests/integration/record-link-rules.test.ts` (test: T-DM-02, T-DM-03, T-DM-04, T-DM-05; SC-005)
- [ ] T061 [P] [US2] [FR-019, FR-020, FR-021, FR-022, FS-DM-05, FS-DM-06, FS-DM-08, FS-DM-09, NFR-CAP-03] Add failing integration tests: filtering artefacts by role "Regulator" returns exactly those with a Regulator link; a new role, group and artefact type added by row or setting is usable with no code change; each artefact and stakeholder kind has a responsible person different from `owningTeam`, the owning team matches scope and sensitivity, and a steward only on organisation and person; an internal person reads with exactly one hub user — `tests/integration/record-model-behaviour.test.ts` (test: T-DM-06, T-DM-07, T-DM-08, T-DM-09)
- [ ] T062 [P] [US2] [FR-025, FR-026, FR-027, NFR-DAT-06, BRU-09, FS-ADM-02] Add failing integration tests: a missing required field and a value outside its list are `bad_data` naming the field; a new link with a retired role is refused while an old link keeps it; a fresh run holds exactly the nine FS section 5.4 values and no client roles — `tests/integration/record-validation-reference.test.ts` (test: T-DM-11, T-DM-12, T-DM-13)
- [ ] T063 [P] [US2] [FR-024, FR-029, NFR-PRV-04] Add failing integration tests: an AI suggestion whose target field is an opinion field returns `null` for its value to a user without the column profile, while a suggestion whose target field is `general` returns its value to both — `tests/integration/record-ai-suggestion-class.test.ts` (test: T-CLS-02)
- [ ] T064 [P] [US2] [FR-032] Add failing unit tests: every rule RS-01 to RS-13 is listed in the mock's rule list and has a named test — `tests/unit/records-mock-rules.test.ts` (test: T-MCK-03)

### Implementation for User Story 2

- [ ] T065 [US2] [FR-014, FR-032, NFR-SEC-D03] Implement in the mock RS-01 (no-parent record without scope or sensitivity), RS-02 (a child takes its parent's values and a differing value is refused), RS-03 (a link takes the stricter sensitivity and the shared scope, or `network-and-retail-facing`) and RS-13 (a change of scope or sensitivity after creation is refused from any writer), each answering 400 `SRIH:<rule>:<column>` (same file as T055, so after it) — `mocks/record-store/record-rules.ts` (test: T057, T058 store part pass)
- [ ] T066 [US2] [FR-016, FR-017, FR-023, FR-025, FR-026, FR-032] Implement in the mock RS-04 (one role per link and the role's side matches the person's type), RS-05 (confirm only with the required person links), RS-06 (required fields and choice values), RS-07 (a retired value refused on a new record or link) and RS-08 (undeclared properties, including prohibited-data columns, refused) — `mocks/record-store/record-rules.ts` (test: T059, T060, T062 pass)
- [ ] T067 [P] [US2] [FR-019, FR-021, FR-022, FR-027] Implement in the mock the `hasRole` filter as `any()` over the artefact's links, the owning team set from scope and sensitivity (never sent by the hub), the responsible person lookup to the hub user, the one-to-one internal person and hub user pair, and the FS section 5.4 settings loaded from the reference rows — `mocks/record-store/store.ts`, `mocks/record-store/odata-query.ts` (test: T061, T062 settings part pass)
- [ ] T068 [P] [US2] [FR-024, FR-029] Make RS-10 follow the class of an AI suggestion's target field: `suggestedValue` is secured when that class is `opinion` — `mocks/record-store/access-rules.ts` (test: T063 passes)
- [ ] T069 [US2] [FR-014, NFR-SEC-D03] Make the connector refuse a `scope` or `sensitivity` in `changes` before any call, with `bad_data`, `fieldName` and `ruleId` RS-13, and make `createRecord` send no value the store sets (depends on T054) — `connectors/record-store/record-store-connector.ts`, `connectors/record-store/mapping.ts` (test: T058 connector part passes)
- [ ] T070 [US2] [FR-031, FR-032] Complete the mock's rule list RS-01 to RS-13 in its description and in `mocks/record-store/SPEC.md`, each rule with its identifier, refusal and source (depends on T065, T066) — `mocks/record-store/SPEC.md` (test: T064 passes)

**Checkpoint**: every rule of FR-014 to FR-027 has a grant case and a refusal case that pass. Story 2 is testable alone, through the connector.

---

## Phase 7: User Story 5 — Never lose a change silently when the record store struggles (Priority: P2)

**Goal**: A save either happens exactly once or is reported plainly as not saved; the connector keeps no queue and no copy.

**Independent test**: Switch each of the five fault modes on in the records mock and observe what the connector returns to its caller and what the records mock holds afterwards (spec, Story 5).

### Tests for User Story 5 (write first; each must fail)

- [ ] T071 [P] [US5] [FR-005, FR-009, NFR-INT-03, SIM-CON-05, SIM-MCK-05, SIM-M365-02] Add failing integration tests: with throttled mode cleared after the first 429 (fake timers), the connector waits at least `Retry-After`, saves once and returns success; with throttled mode left on, the caller gets `throttled`, the row is absent and success is never reported — `tests/integration/record-store-fault-throttled.test.ts` (test: T-FLT-01, T-FLT-01b; SC-004)
- [ ] T072 [P] [US5] [FR-005, FR-006, NFR-INT-03, SIM-CON-04] Add failing integration tests: in slow mode a save returns `timeout` after one attempt of at most 8 seconds, with no second attempt inside the call, is never reported saved and leaves nothing queued or copied, and repeating the call later leaves exactly one row; two separate `createRecord` calls with identical fields give two rows, each created once — `tests/integration/record-store-fault-slow.test.ts` (test: T-FLT-02, T-FLT-07; SC-004)
- [ ] T073 [P] [US5] [FR-005, NFR-INT-03, SIM-CON-05] Add failing integration tests: in down mode five saves each give `unavailable`, the circuit opens so the sixth call makes no request, the row is absent and nothing is queued — `tests/integration/record-store-fault-down.test.ts` (test: T-FLT-03; SC-004)
- [ ] T074 [P] [US5] [FR-009, SIM-MCK-05, SIM-CON-04] Add failing integration tests: in bad-data mode a read gives `bad_data` and no field of the malformed body is returned; in duplicate mode a list returns the duplicated row once — `tests/integration/record-store-fault-content.test.ts` (test: T-FLT-04, T-FLT-05)
- [ ] T075 [P] [US5] [FR-005, FR-009] Add failing integration tests: in throttled (left on), slow and down modes a read, a list and a search give `throttled`, `timeout` and `unavailable` as a save does, and return no partial or stale content — `tests/integration/record-store-fault-reads.test.ts` (test: T-FLT-06)

### Implementation for User Story 5

- [ ] T076 [US5] [FR-005, FR-043, NFR-INT-03] Implement exactly-once writes: the record id made once per create call and carried by each retry with `If-None-Match: *`; update and archive retried with the same `If-Match`; a write whose attempt times out is not retried inside the call; a 412 on retry is success when the record already holds the values sent, else `conflict`; nothing is kept as a queue or copy (depends on T009, T054) — `connectors/record-store/write-once.ts` (test: T071, T072, T-CON-01 pass)
- [ ] T077 [US5] [FR-005, FR-009, SIM-CON-05] Wire the per-attempt limit of 8,000 ms, the call budget of 30,000 ms, 2 retries with a wait of 500 ms doubling with jitter (connector specification §6; FR-005 growing waits), the honoured `Retry-After`, and the breaker (5 failures, 30 s) into the client and the connector, and return `throttled`, `timeout` or `unavailable` for reads, lists and searches too (Proposals R-07, confirmed by approving G3) — `connectors/record-store/web-api-client.ts`, `connectors/record-store/record-store-connector.ts`, `connectors/record-store/vendor-errors.ts` (test: T073, T074, T075 pass)

**Checkpoint**: in throttled, slow and down modes no change is reported saved unless it was saved, and none is saved twice.

---

## Phase 8: User Story 6 — Switch mode by setting and refuse live (Priority: P3)

**Goal**: One setting moves the connector between simulated and sandbox with no package change; live is refused in every simulation environment; fields and locations are filtered; one request id crosses every hop; the connector stays within the request limit.

**Independent test**: Change the mode setting and observe the target change with no package change; set "live" in a simulation environment and observe the refusal (spec, Story 6).

### Tests for User Story 6 (write first; each must fail)

- [ ] T078 [P] [US6] [FR-010, FR-011, NFR-INT-05, NFR-INT-08, NFR-ARC-02, NFR-SEC-D01, SIM-MCK-08, SIM-MCK-03, SIM-MCK-11] Add failing unit tests: changing `CON08_MODE` to sandbox makes the factory target `CON08_SANDBOX_URL` from the same module; `CON08_MODE=live` in the developer, simulation and sandbox environments is refused with an explicit error each time; a processing location other than Australia makes the factory refuse to create the connector; an `http://` address is refused; the connector refuses a test server that offers only TLS 1.1 (its minimum TLS version is 1.2) — `tests/unit/record-store-settings.test.ts` (test: T-MODE-01, T-MODE-02, T-LOC-01, T-TLS-02; SC-010)
- [ ] T079 [P] [US6] [FR-009, FR-011, NFR-INT-08, SIM-MCK-10] Add failing integration tests: one field of each of the seven approved classes plus one `prohibited` field is sent; the mock's received-field log holds the seven and not the `prohibited` one, which is named in diagnostics — `tests/integration/record-store-data-class.test.ts` (test: T-DCF-01; needs `public` on the SYS-006 entry, see T001)
- [ ] T080 [P] [US6] [FR-012, SIM-MCK-12] Add failing integration tests: a gateway call with a request id shows the same id in the gateway log, the connector diagnostic and the mock's request log; a scan of all three finds no record value and no token — `tests/integration/record-store-request-id.test.ts` (test: T-RID-01)
- [ ] T081 [P] [US6] [NFR-003, NFR-PERF-10, NFR-INT-11] Add a failing unit test that the per-user limiter keeps the connector at no more than 50% of the configured request limit, so a caller that tries more is told to wait and the request usage report shows at most 50%. **Decision** DEC-F005-05: the catalogue has no limit for SYS-006, so P-RATE-01 and Story 6 scenario 10 move to F-036. This task writes only the unit test, using a test-only limit from a fixture; it writes no performance test and no product limit — `tests/unit/record-store-rate-limiter.test.ts` (test: limiter unit test; P-RATE-01 is F-036's)

### Implementation for User Story 6

- [ ] T082 [US6] [FR-010, FR-011, SIM-MCK-08] Write the settings (mode, one address per mode, limits, approved data classes `public`, `general`, `general-personal`, `opinion`, `sensitive`, `restricted` and `security`, processing location) and the factory that is the only place the mode is read: it refuses `live`, a location outside Australia and a non-HTTPS address, and applies the F-002 data-class filter before sending (depends on T054, T078, T079) — `connectors/record-store/settings.ts`, `connectors/record-store/index.ts` (test: T078, T079 pass)
- [ ] T083 [US6] [FR-012, SIM-MCK-12] Emit one payload-free diagnostic per call (target, operation, outcome, duration, retry count, request id) from the connector, and carry the request id unchanged through the gateway and the client (depends on T054, T056, T080) — `connectors/record-store/record-store-connector.ts`, `services/bff/src/records/records-gateway.ts` (test: T080 passes)
- [ ] T084 [US6] [FR-006, FR-008, SIM-CON-02, SIM-CON-08] Write `connectors/record-store/SPEC.md` as a pointer to the approved `S/connector-specification.md`, and check that specification's operations, permission, data classes, limits, error handling, modes and "what the simulation cannot prove" against what was built; where the build differs, record the difference in `S/implementation-notes.md` and list the plan document updated (test: Story 6 scenario 7 read by a reviewer, E12) — `connectors/record-store/SPEC.md`, `S/implementation-notes.md`
- [ ] T085 [US6] [FR-009, NFR-INT-11, SIM-MCK-09, SIM-M365-06, SIM-CON-08] Write the hand-off note of what a person must still run in sandbox mode (UST simulation tenant): the contract suite for parity (T-PAR-01; a difference is fixed in the mock), access rules on the real store, opinion column security, seven-year audit retention and immutability, encryption at rest, and the seven [Confirm] vendor facts of DEC-F005-15 (Web API and search version, search shape, audit codes, request-id header, 404 for a hidden record, service-protection limits, associating twice), each checked against the vendor's documentation by the person before the first sandbox run; each simulated access result, and the timing results of T-TLS-01 and T-FLT-02, stays labelled early warning — `S/implementation-notes.md` (test: the note lists each item and who runs it; T-PAR-01 is not run by an agent)
- [ ] T086 [US6] [NFR-003, NFR-PERF-10] Add the per-user limiter at 50% of the configured request limit as `connectors/shared/rate-limiter.ts`, one `TargetRateLimiter` per user token built with `createTargetRateLimiter` from F-002 (**Observed**: `connectors/shared/types.ts` already has `TargetRateLimiter` and `createTargetRateLimiter`, which refuses a connector with no rate limit; T086 adds only the per-user and 50% wrapper and the usage report), use it in the connector, and expose the request usage report. The limit is a setting with no product value, because the catalogue has none and P-RATE-01 is F-036's (DEC-F005-05); the unit test uses a fixture limit. **PROPOSAL** (Reviewer note): in simulated mode the setting holds a value labelled simulation-only, so `validateTargetLimits` passes; in sandbox mode the factory refuses to start without a configured limit, which F-036 supplies (depends on T081) — `connectors/shared/rate-limiter.ts`, `connectors/record-store/record-store-connector.ts` (test: T081 limiter unit test passes)

**Checkpoint**: one setting moves between simulated and sandbox, live is refused, fields and location are filtered, the request id is carried, and the limiter is in place.

---

## Phase 9: Polish and cross-cutting concerns, then the closing tasks

**Purpose**: Whole-suite evidence, checks, documents and the hand-over to the reviewer.

- [ ] T087 [P] [NFR-004, NFR-INT-09] Add a test that runs the whole F-005 suite with outbound network blocked and observe that it passes — `tests/integration/records-offline.test.ts` (test: T-OFF-01)
- [ ] T088 [FR-011, NFR-ARC-02, NFR-INT-08] Run the residency and graph-scope checks: `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py`; both must exit 0, and no Graph scope or region is added (test: both commands exit 0; result recorded in `S/implementation-notes.md`)
- [ ] T089 [FR-001, FR-029, FR-035, NFR-SEC-D01] Security scan and threat-model checks (D04): run the repository's security scan command and map every threat S-01 to S-18 and L-01 to L-08 of `S/threat-model.md` to its named test with the result seen in this run; S-16 stays "not provable in simulation" and is not marked as met — `S/implementation-notes.md` (test: every row names a test that passed, or states why none can)
- [ ] T090 [NFR-001, NFR-002, NFR-003, NFR-004, NFR-INT-03, NFR-INT-05, NFR-INT-08, NFR-INT-10, NFR-INT-11, NFR-DAT-01, NFR-DAT-02, NFR-DAT-06, NFR-PRV-02, NFR-PRV-04, NFR-SEC-D03, NFR-SEC-D07, NFR-CAP-03, NFR-RF-01] NFR verification per D05: for each row of `S/nfr-verification-plan.md` write the result of this run, labelled **Observed** or **Inferred**, simulated results marked early warning, and P-RATE-01 marked moved to F-036 — `S/implementation-notes.md` (test: no row blank; none marked passed without a run)
- [ ] T091 [FR-007, SIM-CON-03] Lint the contract file with the repository's Spectral rules if the tool is available; record the result, and the vendor-convention exceptions listed in the contract header, or "not run" if it is not available — `S/contracts/record-store-webapi.openapi.yaml` read only, result in `S/implementation-notes.md` (test: result recorded)
- [ ] T092 [P] [FR-006, FR-031] Documents and diagrams: confirm the F-005 section of `docs/architecture/architecture.md` (components, trust boundaries, sequences 1 to 7 with failure paths) matches what was built and correct it where it differs; confirm ADR-001 to ADR-004 statuses in `S/architecture/` are unchanged by the build — `docs/architecture/architecture.md` (test: each sequence has a test that exercises it)
- [ ] T093 [P] [FR-005, FR-033, SIM-MCK-14] Run book, monitoring and rollback steps: how to start the mocks, regenerate the pack and seeds, read the records mock's status view, recover from a seed on another pack version (`npm run generate` again), and roll back by reverting the feature's merge commit, which restores pack 1.0.0 and the 24 seeds in the same revert — `docs/runbook-f005.md` (test: each command in it was run in this session or is marked not run)
- [ ] T094 [P] [FR-003, FR-014, FR-043] Docs and release notes draft: what the feature adds, what it refuses (live mode, hard delete, a later change of scope or sensitivity), the packages added, the pack version change and the open decisions — `docs/release-notes/F-005.md` (test: read by the product owner at G5)
- [ ] T095 [FR-003, FR-022, FR-041, FR-042, NFR-DAT-05, NFR-DAT-10, NFR-INT-12, NFR-PRV-05, SIM-CON-09, SIM-MCK-02, SYN-SEED-06, SYN-CHK-08, FS-REG-01] Write in `S/implementation-notes.md` the items this feature leaves to others, each with its carrying feature or gate as the spec's coverage table names it: certification before live (SIM-CON-09, NFR-INT-12), the shared mock host (SIM-MCK-02), the assistant mock's seed (SYN-SEED-06), approved disposal rules (NFR-DAT-05), search by meaning (NFR-DAT-10, F-028), NFR-PRV-05 (named at the next replanning), the directory pair (FR-022), the Local pack counts and the 5% tolerance (SYN-CHK-08, F-048), register screens (FS-REG-01), and writing reference rows ("written only by an administrator", FR-014), which belongs to F-006 and F-034 (`data-model.md` §2) — `S/implementation-notes.md` (test: each id has a named owner)
- [ ] T096 [FR-033, NFR-004] Validate `S/quickstart.md` end to end: `npm ci`, `npm run build`, `npm run lint`, `npm run type-check`, `npm test`, `npm run generate`, `npm run validate`, `npm run start:local`; every step is marked run or not run with the result seen — `S/implementation-notes.md` (test: all exit 0, or each failure named)
- [ ] T097 [FR-001, FR-043] Run `python3 governance/scripts/check_traceability.py --feature 005 --stage implement` and write `S/traceability.md` from its output; any requirement without a task or test is fixed or listed — `S/traceability.md` (test: output ends `TRACEABILITY PASSED`)
- [ ] T098 [FR-001, FR-043] Write the "How to read this change" section of `S/implementation-notes.md` for each pull request (code readability standard, RD-29): the order to read the files in, what each module does in plain words, the plan documents updated, and the glossary names used — `S/implementation-notes.md` (test: a reader who did not write the code can follow it)

---

## Coverage

Every requirement of `spec.md` has at least one task and at least one test task placed before the task that builds it. Test tasks are listed first in the third column.

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T040, T042, T052, T054, T056, T089, T097, T098 | T040, T042 |
| FR-002 | T021, T032, T040, T043, T044, T045, T052, T053, T054 | T021, T040, T043, T044, T045 |
| FR-003 | T040, T046, T053, T054, T055, T094, T095 | T040, T046 |
| FR-004 | T005, T009, T040, T042, T051, T053, T054 | T005, T040, T042 |
| FR-005 | T005, T009, T071, T072, T073, T075, T076, T077, T093 | T005, T071, T072, T073, T075 |
| FR-006 | T002, T072, T084, T092 | T072, T084 |
| FR-007 | T003, T008, T015, T045, T052, T091 | T008, T045 |
| FR-008 | T041, T050, T084 | T041 |
| FR-009 | T071, T074, T075, T077, T079, T085 | T071, T074, T075, T079 |
| FR-010 | T078, T082 | T078 |
| FR-011 | T001, T078, T079, T082, T088 | T078, T079 |
| FR-012 | T006, T010, T056, T080, T083 | T006, T080 |
| FR-013 | T004, T007, T011–T014 | T007 |
| FR-014 | T012, T014, T027, T043, T057, T058, T065, T069, T094, T095 | T057, T058 |
| FR-015 | T007, T011, T059 | T007, T059 |
| FR-016 | T060, T066 | T060 |
| FR-017 | T060, T066 | T060 |
| FR-018 | T012, T060 | T060 |
| FR-019 | T061, T067 | T061 |
| FR-020 | T011, T026, T061 | T061 |
| FR-021 | T012, T061, T067 | T061 |
| FR-022 | T061, T067, T095 | T061 |
| FR-023 | T007, T011, T059, T066 | T007, T059 |
| FR-024 | T007, T011, T012, T013, T014, T033, T041, T047, T050, T063, T068 | T007, T041, T047, T063 |
| FR-025 | T062, T066 | T062 |
| FR-026 | T062, T066 | T062 |
| FR-027 | T026, T062, T067 | T062 |
| FR-028 | T021, T031, T046, T055 | T021, T046 |
| FR-029 | T020, T021, T023, T033, T042, T047, T063, T068, T089 | T020, T021, T023, T042, T047, T063 |
| FR-030 | T021, T031, T032, T034, T035 | T021 |
| FR-031 | T023, T036, T070, T092 | T023 |
| FR-032 | T036, T064, T065, T066, T070 | T064 |
| FR-033 | T006, T010, T019, T022, T025, T035, T036, T093, T096 | T006, T019, T022, T025 |
| FR-034 | T006, T010, T021, T031, T035 | T006, T021 |
| FR-035 | T001, T024, T089 | T024 |
| FR-036 | T016, T026, T028 | T016 |
| FR-037 | T006, T010, T016, T019, T029, T030 | T006, T016, T019 |
| FR-038 | T017, T020, T027 | T017, T020 |
| FR-039 | T018, T029 | T018 |
| FR-040 | T037, T038, T039 | T037, T038 |
| FR-041 | T017, T027, T095 | T017 |
| FR-042 | T016, T029, T095 | T016 |
| FR-043 | T005, T009, T048, T051, T054, T055, T076, T094, T097, T098 | T005, T048 |
| NFR-001 | T049, T090 | T049 |
| NFR-002 | T022, T035, T052, T090 | T022 |
| NFR-003 | T002, T081, T086, T090 | T081 (limiter only; P-RATE-01 is F-036's) |
| NFR-004 | T003, T025, T087, T090, T096 | T025, T087 |

The baseline IDs that the spec cites (BRU, FS, NFR-xxx-nn, SIM, SYN) are on the task lines that cover them; those the feature leaves to other features are listed in T095. Success criteria SC-001 to SC-012 map to tests as `test-strategy.md` lists: SC-001 T047; SC-002 T020; SC-003 T047; SC-004 T071–T073; SC-005 T060; SC-006 T016; SC-007 T037; SC-008 T025; SC-009 T049; SC-010 T078; SC-011 T019; SC-012 T057, T058.

## Dependencies and execution order

### Phase dependencies

- **Setup (Phase 1)**: no dependencies. T001 is a stop condition for the rest.
- **Foundational (Phase 2)**: needs Phase 1 (T003 for T015, T004 for T014's type check). It blocks every story.
- **US3 (Phase 3)** needs Phase 2. **US4 (Phase 4)** needs T030 (seed). **US1 (Phase 5)** needs Phase 3 and Phase 4 (the access tests read the answer key). **US2 (Phase 6)** needs US1 (its tests run through the connector; its mock rules share `record-rules.ts` with T055). **US5 (Phase 7)** needs T054 (connector). **US6 (Phase 8)** needs T054 and T056.
- **Polish (Phase 9)** needs every story phase.

### Within a phase

- Tests first, each seen failing. Then models and schemas, then shared code, then the mock or connector module, then wiring.
- Same-file tasks are never marked [P]: T026 then T027 (`hub-records.ts`); T055 (before T054) then T065 then T066 (`record-rules.ts`); T054 then T069, T076, T077 (`record-store-connector.ts`); T083 and T086 both touch `record-store-connector.ts`, so T083 then T086.

### Parallel opportunities

- Phase 2 tests: T005, T006, T007, T008 together. Schemas: T011, T012, T013 together.
- Phase 3 tests: T016 to T025 together (ten different files). Mock modules: T031, T032, T033 together.
- Phase 4 tests: T037 and T038 together.
- Phase 5 tests: T040 to T049 together. Modules: T050, T051, T053 together.
- Phase 6 tests: T057 to T064 together. Implementation: T067 and T068 together.
- Phase 7 tests: T071 to T075 together.
- Phase 8 tests: T078 to T081 together.
- Phase 9: T087, T092, T093, T094 together.

### Parallel example: User Story 3 tests

```text
Task: "T016 failing seed tests in tests/unit/records-seed.test.ts"
Task: "T017 failing count tests in tests/unit/records-seed-counts.test.ts"
Task: "T020 failing canary tests in tests/integration/records-canary.test.ts"
Task: "T021 failing mock operation tests in tests/integration/records-mock-operations.test.ts"
Task: "T022 failing token and TLS tests in tests/security/records-mock-security.test.ts"
```

## Implementation strategy

### MVP first

1. Phase 1 and Phase 2.
2. Phase 3 (mock and seed) and Phase 4 (answer key): the connector cannot be proven without them.
3. Phase 5 (Story 1). **Stop and validate**: two seeded users create, read, change, archive and search as themselves; plants, opinion fields and conflict behave as the answer key says.
4. Each later story adds to it without breaking it: Story 2 (shape and rules), Story 5 (faults), Story 6 (modes and limits).

### Expected open results at implement (from `test-strategy.md`)

- T-DCF-01 (T079) needs `public` on the SYS-006 entry; T001 confirms the base branch that holds it.
- P-RATE-01 and Story 6 scenario 10 are F-036's (DEC-F005-05): no task here runs them. T081 and T086 prove only the limiter against a test-only limit. T090 records P-RATE-01 as moved to F-036, never as passed.
- The T-OPS-10 part of T043 passes after T066, not after T054.
- T-PAR-01 is run by a person in sandbox mode (T085); an agent does not run it.

### Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/005-record-store-connector-and/spec.md` | G2-approved `00f0192541f6`; changed by tasks gate feedback #1 (`checklists/spec-changes.md` row 16) | `14451bb4a028` |
| `specs/005-record-store-connector-and/plan.md` | G3-approved `7abee37f5942`; stale text and DEC-F005-05, -14, -15 corrected by tasks gate feedback #1 | `256ceaa829fa` |
| `specs/005-record-store-connector-and/data-model.md` | G3 | `03c486b3ad1a` |
| `specs/005-record-store-connector-and/test-strategy.md` | G3; T-SEED-09 and P-RATE-01 changed by tasks gate feedback #1 | `544f625ca51a` |
| `specs/005-record-store-connector-and/nfr-verification-plan.md` | G3; NFR-003 row changed by tasks gate feedback #1 | `64c536e8d1cf` |
| `specs/005-record-store-connector-and/threat-model.md` | G3; two wording changes by tasks gate feedback #1 | `56707feca183` |
| `specs/005-record-store-connector-and/contracts/record-store-port.md` | G3 | `b383c085d87e` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | 2.7.0 | `c7ec60700667` |
| `prompts/author-self-check.md` | Unversioned (**Observed**: hash differs from `e3053ea6faa6` cited in `plan.md`; the file changed after the plan was written) | `1bc0523273b1` |
