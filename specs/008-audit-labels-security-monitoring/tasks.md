# Tasks: Audit, Labels, Security Monitoring and Privileged Access (F-008)

**Input**: `specs/008-audit-labels-security-monitoring/` — `plan.md`, `spec.md`, `data-model.md`, `research.md`, `quickstart.md`, `test-strategy.md`, `nfr-verification-plan.md`, `connector-specifications.md`, `mock-specifications.md`, `contracts/`, `architecture/` (ADR-001 to ADR-005).

**Status**: Ready for review (G4). Statements are labelled **Source** (with ID), **Assumption** or **Proposal**.

**Task line format**: `- [ ] T### [P?] [Story?] [FR-###, US#-#] Description — path; test T###`. A task that starts "Write failing test" writes a test and runs it to see it fail; the build task that follows names it ("test T###") and makes it pass. Test IDs (`TS-…`) are those of `test-strategy.md`; test names start with the trace ID (`it("US1-15 FR-004: …")`). A task marked `[P]` touches no file that another open task touches.

**Mode**: simulated only (NFR-001). No connector is set to live, nothing signs in to a client tenant, nothing is deployed. Sandbox runs are made by a person (T097).

**Commands** (Source: plan "Exact commands"): build `npm run build`; test `npm test`; lint `npm run lint`; type check `npm run type-check`; generate `npm run generate`; validate pack `npm run validate`; start mocks `npm run start:local`; residency `python3 governance/scripts/check_residency.py`; Graph scopes `python3 governance/scripts/check_graph_scopes.py`; traceability `python3 governance/scripts/check_traceability.py --feature 008 --stage tasks`; one test file `npx vitest run tests/integration/elevation-lifecycle.test.ts`.

**Never written by a task** (human-owned, AGENTS.md): `AGENTS.md`, `CLAUDE.md`, `.github/**`, `governance/**`, `prompts/**`, `.dependency-cruiser.cjs`, `.spectral.yaml`, `policy/**`. Things a person must do first are in T001 to T003 and in `handoff.md` (T115): the base-branch merge and the import rule (added on the base branch; this branch takes it before implement), the Spectral install, the Graph register entries and the confirmation of each Graph fact (both before T086), and the glossary terms. T123 edits three plan-document lines (`data-model.md`, `docs/architecture/architecture.md`); these are plan documents the approved tasks tell the implementer to update, not human-owned files.

**Stop conditions for the implementer** (Source: plan "Task ordering", OD-1 to OD-5, CHK035; tasks feedback 1): T001 fails → stop (OD-5). T002 fails → no task under `packages/security-domain/` starts (CHK035). The import rule is added on the base branch by a person, and this branch takes the base branch before implement, so T002 passes (tasks feedback 1). T003 shows OD-2 or OD-3 unmet → no CON-12 task (T086 to T096) starts; both are conditions that hold before T086, not conditions of G4 (OD-2 and OD-3 as changed in the plan's decisions table). T003 shows F-005 not merged → the last phase (Dataverse adapters, T104 to T107, T124) does not start; every other task, including the closing tasks T108 to T122, goes ahead. T003 shows Spectral not installed → T111's contract lint step is held, nothing else.

**Task numbers**: the task added by tasks feedback 1 (T123, plan-document key change) and the one that closes the adapter rows (T124) take the next free numbers so no existing number changes. T123 is the first task to run; T124 is the last.

## Coverage

Every ID the spec carries is listed. A "—" in Test tasks means the ID is carried by a document, a scan or a person's action, not by a failing test (see T115). Three IDs have no failing test and rest on scans or a clock used by later tests: NFR-SEC-A06 and NFR-SEC-A11 (the Graph-scope scans T096 and T111, and the register entries a person approves before T086) and SIM-RT-08 (the run clock, T022, proved by T046 and T067). Test tasks are the "Write failing test" tasks.

| FR / NFR / baseline ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T002, T004, T020, T063, T064, T067, T073, T075, T085, T121 | T063, T064, T067 |
| FR-002 | T017, T018, T062, T067, T070, T072, T083 | T017, T062, T067, T070 |
| FR-003 | T017, T018, T019, T063, T065, T068, T069, T073, T076, T079, T080, T107, T114, T120 | T017, T019, T063, T065, T068, T069 |
| FR-004 | T017, T018, T022, T031, T062, T063, T067, T068, T072, T073, T079, T082, T085 | T017, T062, T063, T067, T068 |
| FR-005 | T064, T067, T074, T075, T079, T082, T085, T119 | T064, T067 |
| FR-006 | T065, T067, T076, T077, T079 | T065, T067 |
| FR-007 | T067, T068, T069, T079, T082, T084, T114 | T067, T068, T069 |
| FR-008 | T017, T018, T019, T020, T021, T064, T070, T071, T074, T081, T083, T104, T105, T107, T110, T113, T124 | T017, T019, T064, T070, T071, T104, T110 |
| FR-009 | T041, T046, T048, T061 | T041, T046 |
| FR-010 | T041, T048, T069, T070, T080, T083, T120, T123 | T041, T069, T070 |
| FR-011 | T041, T048, T118 | T041 |
| FR-012 | T019, T020, T021, T022, T046, T049, T058, T061, T104, T106, T109, T114, T119 | T019, T046, T104 |
| FR-013 | T017, T030, T042, T043, T050, T051, T052, T053, T054, T055 | T017, T042, T043 |
| FR-014 | T044, T056 | T044 |
| FR-015 | T044, T056 | T044 |
| FR-016 | T047, T059, T089, T094, T114 | T047, T089 |
| FR-017 | T028, T088, T089, T093, T096 | T088, T089 |
| FR-018 | T017, T018, T029, T087, T090 | T017, T087 |
| FR-019 | T001, T029, T089, T093, T096 | T089 |
| FR-020 | T087, T090 | T087 |
| FR-021 | T047, T059, T089, T091, T094, T110 | T047, T089, T110 |
| FR-022 | T038, T057, T078, T093, T102 | T038 |
| FR-023 | T010, T016, T038, T046, T057, T058, T078, T093, T102, T108, T109, T119 | T010, T038, T046, T108 |
| FR-024 | T017, T018, T039, T057, T078, T093, T110 | T017, T039, T110 |
| FR-025 | T003, T060, T084, T095, T101, T103, T120, T121 | T101 |
| FR-026 | T038, T039, T045, T057, T066, T078, T088, T093, T102 | T038, T039, T045, T066, T088 |
| FR-027 | T001, T018, T039, T045, T057, T078, T093, T111, T118 | T039, T045 |
| FR-028 | T005, T011, T040, T044, T056, T065, T066, T077, T086, T092, T099, T103 | T005, T040, T044, T065, T066, T086 |
| FR-029 | T002, T005, T011, T040, T044, T056, T077, T092, T098, T099, T100, T102 | T005, T040, T044, T098, T100 |
| FR-030 | T065, T068, T076, T077 | T065, T068 |
| FR-031 | T086, T092, T095 | T086 |
| FR-032 | T040, T056, T077, T092 | T040 |
| FR-033 | T007, T008, T009, T013, T014, T015, T024, T028, T029, T033, T034, T037, T092 | T007, T008, T009, T024 |
| FR-034 | T006, T012, T023, T025, T027, T030, T031, T037 | T006, T023, T025 |
| FR-035 | T025, T035 | T025 |
| FR-036 | T009, T015, T024, T025, T032, T033, T036, T091 | T009, T024, T025 |
| FR-037 | T023, T027, T036 | T023 |
| FS-ACC-03 | T115 | — |
| FS-ACC-04 | T087, T090 | T087 |
| FS-ACC-07 | T115 | — |
| FS-ACC-08 | T115 | — |
| FS-ACC-10 | T064, T067, T073 | T064, T067 |
| FS-DOC-04 | T115 | — |
| NFR-001 | T039, T100, T110, T122 | T039, T100, T110 |
| NFR-002 | T060, T084, T095, T101 | T101 |
| NFR-003 | T039, T057, T111 | T039 |
| NFR-004 | T097, T117 | — |
| NFR-005 | T026, T037, T117 | T026 |
| NFR-AI-05 | T043, T054 | T043 |
| NFR-ARC-02 | T111 | — |
| NFR-DAT-01 | T017, T113, T119 | T017 |
| NFR-DAT-02 | T019, T021, T071, T104, T105, T113, T117 | T019, T071, T104 |
| NFR-DAT-03 | T087, T089, T117 | T087, T089 |
| NFR-DAT-04 | T115 | — |
| NFR-DAT-05 | T115 | — |
| NFR-INT-01 | T115 | — |
| NFR-INT-02 | T039 | T039 |
| NFR-INT-03 | T038, T046, T049, T058, T106, T108, T117 | T038, T046, T108 |
| NFR-INT-05 | T039, T117 | T039 |
| NFR-INT-08 | T039, T118 | T039 |
| NFR-INT-09 | T117 | — |
| NFR-INT-10 | T040, T100 | T040, T100 |
| NFR-INT-11 | T097, T117 | — |
| NFR-INT-12 | T115 | — |
| NFR-INT-13 | T116 | — |
| NFR-LIC-02 | T116 | — |
| NFR-RF-03 | T064, T117 | T064 |
| NFR-RF-05 | T115 | — |
| NFR-SEC-A05 | T064, T117 | T064 |
| NFR-SEC-A06 | T003, T093, T096, T111, T118 | — |
| NFR-SEC-A11 | T003, T093, T096, T118 | — |
| NFR-SEC-A13 | T115 | — |
| NFR-SEC-D05 | T017, T042, T050 | T017, T042 |
| NFR-SEC-D07 | T023 | T023 |
| NFR-SEC-L01 | T046, T117 | T046 |
| NFR-SEC-L02 | T046, T117 | T046 |
| NFR-SEC-L03 | T042, T043, T051, T117 | T042, T043 |
| NFR-SEC-L04 | T115 | — |
| NFR-SEC-S08 | T115 | — |
| SIM-CON-01 | T038 | T038 |
| SIM-CON-02 | T060, T084, T095, T101 | T101 |
| SIM-CON-03 | T060, T084 | — |
| SIM-CON-04 | T038 | T038 |
| SIM-CON-05 | T010, T016, T038 | T010, T038 |
| SIM-CON-06 | T060, T084, T095, T101 | T101 |
| SIM-CON-07 | T039, T045, T066, T088 | T039, T045, T066, T088 |
| SIM-CON-08 | T038 | T038 |
| SIM-CON-09 | T115 | — |
| SIM-CON-10 | T040, T103 | T040 |
| SIM-DAT-04 | T026, T037 | T026 |
| SIM-ENV-04 | T039 | T039 |
| SIM-M365-01 | T086 | T086 |
| SIM-M365-02 | T086 | T086 |
| SIM-M365-04 | T086 | T086 |
| SIM-M365-05 | T086, T095 | T086 |
| SIM-M365-06 | T097 | — |
| SIM-MCK-01 | T040, T098 | T040, T098 |
| SIM-MCK-02 | T115 | — |
| SIM-MCK-03 | T039 | T039 |
| SIM-MCK-04 | T040 | T040 |
| SIM-MCK-05 | T038 | T038 |
| SIM-MCK-06 | T040 | T040 |
| SIM-MCK-07 | T040, T044, T056 | T040, T044 |
| SIM-MCK-08 | T039 | T039 |
| SIM-MCK-09 | T097 | — |
| SIM-MCK-10 | T039, T040 | T039, T040 |
| SIM-MCK-11 | T039 | T039 |
| SIM-MCK-12 | T039, T108 | T039, T108 |
| SIM-MCK-13 | T005, T011, T056, T098 | T005, T098 |
| SIM-MCK-14 | T098, T099, T112 | T098 |
| SIM-MCK-15 | T024 | T024 |
| SIM-MCK-16 | T009, T015, T089, T091 | T009, T089 |
| SIM-MCK-17 | T040 | T040 |
| SIM-MCK-18 | T040 | T040 |
| SIM-PRN-04 | T039 | T039 |
| SIM-PRN-08 | T023 | T023 |
| SIM-RT-08 | T022 | — |
| SYN-CHK-15 | T024, T034 | T024 |
| SYN-CHK-16 | T024, T034 | T024 |
| SYN-CHK-18 | T025, T036 | T025 |
| SYN-CHK-19 | T025, T032, T036 | T025 |
| SYN-KEY-04 | T025, T035 | T025 |
| SYN-KEY-06 | T025, T035 | T025 |
| SYN-PRN-01 | T023, T027 | T023 |
| SYN-PRN-03 | T023, T027 | T023 |
| SYN-PRN-07 | T026, T037 | T026 |
| SYN-PRN-09 | T024 | T024 |
| SYN-PRN-10 | T006, T025 | T006, T025 |
| SYN-SAF-01 | T023 | T023 |
| SYN-SAF-09 | T023 | T023 |
| SYN-SAF-10 | T023 | T023 |
| SYN-SAF-11 | T023 | T023 |
| SYN-SEED-01 | T006, T012, T033 | T006 |
| SYN-SEED-02 | T009, T024, T033, T089 | T009, T024, T089 |
| SYN-SEED-03 | T008, T014, T024, T033 | T008, T024 |
| SYN-SEED-04 | T007, T013, T024, T026, T033, T092 | T007, T024, T026 |
| SYN-SEED-05 | T024, T034 | T024 |
| SYN-SEED-06 | T115 | — |
| SYN-TIM-01 | T008, T014, T024, T092 | T008, T024 |

## Required task types

Each type the preset names is covered, or marked not applicable with the reason.

- Contract files and contract tests before code: `contracts/` exists (plan); contract tests T006, T044, T065, T070, T086 come before the code they prove
- Unit tests, then the code: every build task names its test
- Access tests, the grant and the refusal for each rule: T062, T063, T070, T071, T086, T089; new surfaces are added to F-006's ring-fencing test pack by F-006 (GTE-RF-01 is `not_built` here; recorded in `handoff.md`, T115)
- Mock service and its seed, before the connector, in `mocks/`: T056 before T057 (CON-13); T076, T077 before T078 (CON-14); T091, T092 before T093 (CON-12); the seed is T028, T029, T033
- Connector work in simulated mode: specification (T060, T084, T095), mapping tests (T045, T066, T088), the five fault-mode tests and the data-class filter test (T038, T039)
- A note of what a person must run in sandbox mode: T097
- Accessibility checks for each new screen — **not applicable**: no screen is added; the report page is F-034 (plan P13, D-Q4)
- Observability: T108, T109
- Security: threat-model controls and tests T110, T118; scans T111
- Residency check: T039 (location refusal), T111 (scan)
- Performance test for each budget the plan names: only SIM-MCK-14 (five-minute start): T098, T112
- Infrastructure code (plan only; a person applies): T018 (settings placeholder), T113 (Dataverse tables and role)
- Documents and diagrams: T060, T084, T095 (connector specifications), T114 (architecture document and sequences), T119 to T121

## Phase 1: Setup and preconditions

**Purpose**: confirm what a person had to do first, and prepare the paths.

- [X] T123 [FR-010] First task, before T005. Change the three remaining uses of `reason=` in an event detail to `refusal=`, keeping the key in all three: `data-model.md` line 118 (`action=approve_elevation;refusal=<HubApprovalRefusal>`), `docs/architecture/architecture.md` line 276 (`step=refused_at_submission;refusal=tool_unavailable`) and line 362 (`action=approve_elevation;refusal=<code>`). A plan-document update the tasks allow (AGENTS.md "Stale approvals"; the G3 approval note); a person re-approves the files at the code gate. Then `grep -n "reason=" specs/008-audit-labels-security-monitoring/data-model.md docs/architecture/architecture.md` finds no event detail. Record the three edits in `implementation-notes.md` — `specs/008-audit-labels-security-monitoring/data-model.md`, `docs/architecture/architecture.md`; test: none (documents); the proof is that the builder test T041 refuses `reason=` and the documents now describe the same grammar
- [X] T001 [FR-019, FR-027] Read `governance/semantics/integration-catalogue.yaml` and confirm SYS-010 and SYS-011 list data class `general` (the base-branch commit `bdacbb6` is merged into `sdd/F-008`, OD-5). Read-only. If not, stop with a G01 stop note — `governance/semantics/integration-catalogue.yaml`; test T039 (data-class filter passes a label identifier)
- [X] T002 [FR-001, FR-029] Read `.dependency-cruiser.cjs` and confirm it has the rule that forbids `packages/security-domain` from importing `connectors/**`, `mocks/**`, `services/**` or an HTTP module (CHK035, ADR-005). Read-only. The rule is added on the base branch by a person and this branch takes the base branch before implement, so the rule is present. If absent, no task under `packages/security-domain/` starts — `.dependency-cruiser.cjs`; test T100
- [X] T003 [NFR-SEC-A06, NFR-SEC-A11, FR-025] Record in `implementation-notes.md` the state of each gate condition at the start of implement: OD-2 (four CON-12 entries approved by a person in `governance/standards/graph-permission-register.yaml`), OD-3 (each Graph fact in ADR-003 confirmed by a person against the vendor's documentation), OD-4 (Spectral installed, `.spectral.yaml` override), F-005 merged (OD-1), F-004 authenticator merged. OD-2 and OD-3 are conditions that hold before T086 (plan decisions table), and T086 to T096 stay held until both are recorded as met. Read-only checks; the file is written by this task — `specs/008-audit-labels-security-monitoring/implementation-notes.md`; test: none (recorded state)
- [X] T004 [P] [FR-001] Add `packages/**/*.ts` to `include` in `tsconfig.json` and confirm lint, type check and Vitest pick up `packages/security-domain/` and the new `tests/` files — `tsconfig.json`; test: `npm run type-check` and `npm run lint` accept a file under `packages/security-domain/src/` (the proof is T017, which imports from it)

## Phase 2: Foundational (blocks every user story)

**Purpose**: the six additive changes to F-002 shared modules, the settings, the ports and test adapters, the pack additions that every test uses, and the conformance tests that fail until each connector and mock exists.

**CRITICAL**: no story phase starts until T005 to T040 are done.

### A. Additive changes to F-002 (Source: plan "Cross-feature dependencies"; F-002's own contract file and tests are not edited)

- [X] T005 [P] Write failing test (TS-MOCK-01): a route registered through the backend router answers on the mock server; control routes behave as before — `tests/unit/backend-router.test.ts` [FR-029, FR-028, SIM-MCK-13]
- [X] T006 [P] Write failing test (TS-PACK-05): `POST /v1/seedless-mock-runs` starts a run with no seed for `sys-011` and `sys-012`, refuses `sys-010`, and answers as `contracts/seedless-mock-runs.openapi.yaml` declares (undeclared properties refused) — `tests/contract/seedless-mock-runs-contract.test.ts` [FR-034, SYN-SEED-01, SYN-PRN-10, US4-5]
- [X] T007 [P] Write failing test (TS-PACK-02): `loadMockSeed` with `expectedPackVersion` refuses a seed from another pack version and loads a matching one; without the option it behaves as before — `tests/unit/seed-pack-version.test.ts` [FR-033, SYN-SEED-04, US4-3]
- [X] T008 [P] Write failing test (TS-PACK-04): seed dates held as offsets from T are re-based to the run's T at start — `tests/unit/seed-rebase.test.ts` [FR-033, SYN-TIM-01, SYN-SEED-03, US4-2]
- [X] T009 [P] Write failing test (TS-AUD-02): `filterByPermittedViewers` returns an item to a persona in `permittedViewers` and not to one outside it, for items that carry no sensitivity `synthetic` — `tests/unit/persona-viewers.test.ts` [FR-033, FR-036, SIM-MCK-16, SYN-SEED-02, US3-5]
- [X] T010 [P] Write failing test (TS-CONN-FAULT): with `jitterRatio` the back-off delay varies within the ratio; without it the delay is unchanged — `tests/unit/retry-jitter.test.ts` [FR-023, SIM-CON-05, US4-8]
- [X] T011 Add `mocks/shared/backend-router.ts` and one registration hook in `mocks/shared/mock-control-server.ts`; test T005 passes — `mocks/shared/backend-router.ts`, `mocks/shared/mock-control-server.ts` [FR-029, FR-028, SIM-MCK-13]
- [X] T012 Add `MockRunManager.createSeedless(personaId, backend)` and the `POST /v1/seedless-mock-runs` route (after T011, same server file); test T006 passes — `mocks/shared/run-manager.ts`, `mocks/shared/mock-control-server.ts` [FR-034, SYN-SEED-01]
- [X] T013 [P] Add optional `expectedPackVersion` to `loadMockSeed`; test T007 passes — `mocks/shared/seed-loader.ts` [FR-033, SYN-SEED-04]
- [X] T014 [P] Add `rebaseSeedDates` that turns offsets from T into dates at run start; test T008 passes — `mocks/shared/seed-rebase.ts` [FR-033, SYN-TIM-01, SYN-SEED-03]
- [X] T015 [P] Add `filterByPermittedViewers`; test T009 passes — `mocks/shared/persona.ts` [FR-033, FR-036, SIM-MCK-16]
- [X] T016 [P] Add optional `jitterRatio` to `RetryOptions`; test T010 passes and the F-002 retry tests still pass — `connectors/shared/retry.ts` [FR-023, SIM-CON-05]

### B. Settings (Source: research R-15; `data-model.md`)

- [X] T017 Write failing test (TS-SET-01, FR-002 fail-closed P-13, FR-008 retention): invalid settings refuse start naming the field; no support role list or no maximum accepts no request; no approver group lets no approval give access; retention reads seven years with no value; export threshold defaults to 500; sensitivity-label mapping is a setting; monitoring and privileged-access addresses are settings; a live mode value is refused — `tests/unit/security-settings.test.ts` [FR-002, FR-003, FR-004, FR-008, FR-013, FR-018, FR-024, NFR-DAT-01, NFR-SEC-D05, US1-12, US1-14, US1-17]
- [X] T018 Implement `SecuritySettings` load and validation, and the placeholder simulation settings file for a person to place (no client name, placeholder roles); test T017 passes — `packages/security-domain/src/settings.ts`, `infra/profiles/proposed/security-settings.simulation.json` [FR-002, FR-003, FR-004, FR-008, FR-018, FR-024, FR-027]

### C. Ports, test adapters and the clock (Source: plan "Source Code"; ADR-001, ADR-005; OD-1)

- [X] T019 Write failing test (TS-RPT-02b, TS-OBX-01, TS-OBX-02): the in-memory audit adapter has no update or delete method and refuses one if called; a lapse, an approval and a failed CON-14 call each add a step row and leave the request row byte-identical; the outbox accepts an update of `status`, `attempts`, `nextAttemptAt`, `lastErrorCategory` and refuses `event` and `eventKey`, with no delete; the cursor store accepts `cursor` and `updatedAt` and refuses `feed`, with no delete, and returns the tool's string unchanged — `tests/unit/audit-store-append-only.test.ts` [FR-008, FR-012, FR-003, NFR-DAT-02, US1-17]
- [X] T020 Define the ports: `ElevationRecordStore` (append, read; no update or delete), `SecurityEventOutbox` (insert, list due, record delivery; no delete), `ReadCursorStore` (read, save; no delete), `PrivilegedAccessPort`, `SecurityMonitoringPort`, `AuditLabelsPort`, `CallerAuthenticator`, `Clock` — `packages/security-domain/src/ports/`; test T019 (it compiles against these ports) [FR-001, FR-008, FR-012]
- [X] T021 Implement the in-memory store, outbox and cursor adapters (test-only); test T019 passes — `tests/support/in-memory-elevation-store.ts` [FR-008, FR-012, NFR-DAT-02]
- [X] T022 Add a fake clock for tests (advance by minutes, used for the 30-minute outage and the lapse tests) and make the mocks take their time from the run's clock; runs after T012 (same file, `mocks/shared/run-manager.ts`), so it is not `[P]`. It has no test of its own in this phase: its proof is T046 (the 30-minute outage runs on it) and T067 (lapse at minute M), which come later — `tests/support/fake-clock.ts`, `mocks/shared/run-manager.ts`; test T046, T067 [FR-004, FR-012, SIM-RT-08]

### D. Pack additions (Source: FR-033 to FR-037; `contracts/pack-additions.schema.json`; research R-13, R-14)

- [X] T023 Write failing test (TS-PACK-08): eight staff accounts, role-only (no personal name), each with `directoryId`, persona, scope and simulated marking; two are UST support administrators with no scope by default; name screening passes; every added item is marked simulated; no AI-written content — `tests/unit/f008-pack.test.ts` [FR-037, FR-034, SYN-PRN-01, SYN-PRN-03, SYN-SAF-01, SYN-SAF-09, SYN-SAF-10, SYN-SAF-11, SIM-PRN-08, NFR-SEC-D07, US4-13]
- [X] T024 Write failing test (TS-PACK-01, TS-PACK-03, TS-PACK-04): the SYS-010 seed holds 31 audit events and the document labels; every item has scope, sensitivity, responsible person and permitted viewers; the pack version is recorded; dates are offsets from T; the seed has no item outside the pack except fault fixtures; exactly 20 access plants — `tests/unit/f008-pack.test.ts` (after T023, same file) [FR-033, FR-036, SYN-SEED-02, SYN-SEED-03, SYN-SEED-04, SYN-SEED-05, SYN-CHK-15, SYN-CHK-16, SYN-TIM-01, SYN-PRN-09, SIM-MCK-15, US4-2, US4-4, SC-007]
- [X] T025 Write failing test (TS-PACK-05, TS-PACK-06, TS-PACK-07): no seed for SYS-011 and SYS-012; inputs cover the ten event types, both thresholds (501 and 500 rows; five denials in ten minutes, four, and five over more than ten), the four negative cases, and one elevation input for every US1 outcome (at least 18); every item a connector test uses has an answer-key entry with `seededBackends` and expected results; the answer key is under no product path; exactly two fault fixtures per mock, outside volume counts — `tests/unit/f008-pack.test.ts` (after T024) [FR-034, FR-035, FR-036, SYN-CHK-18, SYN-CHK-19, SYN-KEY-04, SYN-KEY-06, SYN-PRN-10, US4-5, US4-6, US4-7]
- [X] T026 Write failing test (TS-PACK-09, TS-PACK-02): two builds from the same configuration and seed are byte-identical; a seed built from another pack version is refused at mock start — `tests/unit/f008-pack.test.ts` (after T025) [NFR-005, SYN-PRN-07, SIM-DAT-04, SYN-SEED-04, US4-3, US4-17]
- [X] T027 Implement the staff accounts step (eight, role-only, fixed values); test T023 passes — `data/synthetic/staff-accounts.ts` [FR-037, FR-034, SYN-PRN-01, SYN-PRN-03]
- [X] T028 [P] Implement the 31 audit-event items (`AUDIT-001` to `AUDIT-031`: reads, changes, exports, permission changes, administrator actions; each with `operation`, `actorPersonId`, `objectItemId`); test T024 — `data/synthetic/audit-items.ts` [FR-033, FR-017]
- [X] T029 [P] Implement the document-label items (one per document item: sensitivity, `driveId`, `itemId`); test T024 — `data/synthetic/document-labels.ts` [FR-033, FR-018, FR-019]
- [X] T030 [P] Implement the security-event inputs (one per type, each threshold and negative case, each with `expectedAlerts`); test T025 — `data/synthetic/security-event-inputs.ts` [FR-034, FR-013]
- [X] T031 [P] Implement the elevation inputs (at least 18, one per US1 outcome, with `approvalAt` offset, approver, `pamFault`, expected outcome and active windows); test T025 — `data/synthetic/elevation-inputs.ts` [FR-034, FR-004]
- [X] T032 [P] Implement the six fault fixtures (`FAULT-SYS-010-DUP`, `FAULT-SYS-010-BAD`, `FAULT-SYS-011-DUP`, `FAULT-SYS-011-BAD`, `FAULT-SYS-012-DUP`, `FAULT-SYS-012-BAD`; IDs from `mock-specifications.md`) and write `faults.json`; test T025 — `data/synthetic/fault-fixtures.ts`, `data/synthetic/answer-key/faults.json` [FR-036, SYN-CHK-19]
- [X] T033 Wire the new steps into the generator and the seed derivation: replace the generic SYS-010 items, mark the 20 access plants, record the pack version, keep dates as offsets from T; tests T024, T026 — `data/synthetic/generate-pack.ts`, `data/synthetic/derive-seeds.ts` [FR-033, FR-036, SYN-SEED-01, SYN-SEED-02, SYN-SEED-03, SYN-SEED-04]
- [X] T034 Call `reconcileSeedWithPack` with the SYS-010 audit-event and document-label item set so SYN-CHK-15 and SYN-CHK-16 stay green; test T024 — `data/synthetic/reconcile-seeds.ts` [FR-033, SYN-SEED-05, SYN-CHK-15, SYN-CHK-16, US4-4]
- [X] T035 Extend the answer key with `seededBackends` and `expectedConnectorResults` for each item a connector test uses; the key is not loaded into the hub; test T025 — `data/synthetic/answer-key/answer-key.json`, `data/synthetic/derive-seeds.ts` [FR-035, SYN-KEY-06, SYN-KEY-04, US4-6]
- [X] T036 Add the checks to the pack validator: counts (31, 8, 20, 2 per mock), every item marked simulated, schema `contracts/pack-additions.schema.json`; test T025 — `data/synthetic/validate-pack.ts` [FR-036, FR-037, SYN-CHK-18, SYN-CHK-19, SC-007]
- [X] T037 Run `npm run generate` then `npm run validate`, regenerate `data/synthetic/seeds/sys-010.json` and `data/synthetic/inputs/`, run the generator twice and compare; tests T023 to T026 pass — `data/synthetic/seeds/sys-010.json`, `data/synthetic/inputs/sys-011-events.json`, `data/synthetic/inputs/sys-012-requests.json` [NFR-005, SYN-PRN-07, SIM-DAT-04, FR-033, FR-034]

### E. Conformance tests shared by the three connectors and mocks (they fail until each exists)

- [X] T038 [P] Write failing test (TS-CONN-01, TS-CONN-FAULT): for each of `audit-labels`, `security-monitoring`, `privileged-access`: `health()` and `capabilities()` list the operations; each fault mode in turn (down; slow 10 s against a 5 s time-out; throttled with `Retry-After`; bad data; duplicate) gives a shared error category and loses no item; a duplicate is taken once; a malformed reply is rejected and reported; after three failures the breaker stops calls for 30 s — `tests/integration/connector-faults.test.ts` [FR-022, FR-023, FR-026, SIM-CON-01, SIM-CON-04, SIM-CON-05, SIM-CON-08, SIM-MCK-05, NFR-INT-03, SC-008, US4-8]
- [X] T039 [P] Write failing test (TS-CONN-MODE, TS-CONN-DC, TS-CONN-RID, TS-CONN-LOC): live is refused in simulation for each connector; CON-12 moves simulated to sandbox by one setting; a field of an unapproved class is not sent and the mock's received-fields confirms it; the request identifier appears in the mock request log; a processing location recorded outside Australia cannot be enabled — `tests/integration/connector-modes-and-classes.test.ts` [FR-024, FR-026, FR-027, NFR-001, NFR-003, NFR-INT-02, NFR-INT-05, NFR-INT-08, SIM-ENV-04, SIM-MCK-03, SIM-MCK-08, SIM-MCK-11, SIM-MCK-12, SIM-MCK-10, SIM-CON-07, SIM-PRN-04, US2-10, US4-9, US4-10, US4-11]
- [X] T040 [P] Write failing test (TS-MOCK-02, TS-MOCK-04, TS-MOCK-05, TS-MOCK-07): for each mock: reset returns it to its starting state; the request log is readable; a real-looking token is refused and a mock token does not work outside the mock; the status page shows what was received and the version of the mock and of the interface it copies; a field of an unapproved class arriving makes the test fail — `tests/integration/mock-conformance.test.ts` [FR-028, FR-029, FR-032, SIM-MCK-01, SIM-MCK-04, SIM-MCK-06, SIM-MCK-07, SIM-MCK-10, SIM-MCK-17, SIM-MCK-18, SIM-CON-10, NFR-INT-10, US4-12, US4-16]

**Checkpoint**: shared additions, settings, ports, pack and conformance tests are in place. Tests T038 to T040 fail on purpose.

## Phase 3: User Story 2 — the client's security team sees the hub's security events and alerts (Priority: P1)

**Goal**: every one of the ten event types reaches the monitoring mock once, with none lost; the six alert rules raise alerts for their positive cases and none for the negatives; audit events are forwarded once. US1 sends its events through this path, so this phase comes first.

**Independent test**: send the pack's event inputs through CON-13, then the threshold sequences and negatives, then repeat with the mock down for 30 minutes and throttled; compare received events and alerts with the answer key (`npx vitest run tests/integration/security-event-dispatch.test.ts tests/unit/siem-rules`).

### Tests for User Story 2 (written first, seen to fail)

- [X] T041 [P] [US2] Write failing test (TS-EVT-01, 02, 03, 03b, 07): the builder emits exactly the nine fields; `user` is a directory identifier with no `@`; an extra field, a key outside the list, free text, a value outside `[A-Za-z0-9_.:-]` or over 64 characters, a detail over 512 characters, and any detail carrying `reason=` are refused before the outbox; a detail with `door` and no `requestId` (or the reverse) is refused; a refused approval attempt carries `action=approve_elevation;refusal=<code>` — `tests/unit/security-event.test.ts` [FR-009, FR-010, FR-011, US2-1, US2-2, US2-13]
- [X] T042 [P] [US2] Write failing test (TS-SIEM-01, 02, 03): 501 rows alert and 500 none at the default; with the setting at 1,000, 501 none and 1,001 alert; five denials in ten minutes alert, four none, five over more than ten minutes none, a sixth inside the window raises no second alert, five after the window raise their own — `tests/unit/siem-rules/threshold-rules.test.ts` [FR-013, NFR-SEC-D05, NFR-SEC-L03, US2-5, US2-6, SC-003]
- [X] T043 [P] [US2] Write failing test (TS-SIEM-04 to 08): one alert each for an elevation start, an administrator reading a restricted record (`ust_support_admin` and `hub_admin`), an AI permission-test failure and a flow failure; the four near-miss events raise none — `tests/unit/siem-rules/single-event-rules.test.ts` [FR-013, NFR-SEC-L03, NFR-AI-05, US2-7, US2-12, SC-003]
- [X] T044 [P] [US2] Write failing test (TS-MOCK-01, TS-SIEM-09, 10, TS-EVT-02): each operation answers as `contracts/security-monitoring-mock.openapi.yaml` declares; an event with an extra field is 400; an alert record names the rule and the triggering events and the alert record and status page hold the channel message; filter by type, user and window returns exactly the matches; the status page shows an elevation and its end — `tests/contract/security-monitoring-mock-contract.test.ts` [FR-014, FR-015, FR-028, FR-029, SIM-MCK-07, US2-8, US2-9]
- [X] T045 [P] [US2] Write failing test (TS-CONN-MAP): CON-13 mapping round trip; one idempotency key per batch; only `security` fields are mapped — `tests/unit/security-monitoring-mapping.test.ts` [FR-026, FR-027, SIM-CON-07]
- [X] T046 [US2] Write failing test (TS-EVT-01, 05, 06): 10 of 10 event types arrive once; with the mock down 30 minutes on the fake clock the received count equals the sent count and the outbox has no attempt cap; with the mock throttled the connector waits at least `Retry-After`; in duplicate mode each event is stored once — `tests/integration/security-event-dispatch.test.ts` [FR-009, FR-012, FR-023, NFR-INT-03, NFR-SEC-L01, NFR-SEC-L02, SC-001, SC-002, US2-1, US2-3, US2-4]
- [X] T047 [P] [US2] Write failing test (TS-AUD-04): with a fake `AuditLabelsPort`, every audit event read is forwarded once with `origin=m365_audit;auditId=<id>`, a read after a failure resumes from the last time window, and the audit source sends nothing itself — `tests/unit/audit-forwarding.test.ts` [FR-016, FR-021, US2-11]

### Implementation for User Story 2

- [X] T048 [US2] Implement the event builder and detail grammar; test T041 passes — `packages/security-domain/src/events/security-event.ts` [FR-009, FR-010, FR-011]
- [X] T049 [US2] Implement the outbox rules (enqueue, list due, record delivery, hold; no attempt cap; updates only the four delivery columns); tests T019, T046 — `packages/security-domain/src/events/outbox.ts` [FR-012, NFR-INT-03]
- [X] T050 [P] [US2] Implement the mass-export rule (threshold from settings); test T042 — `mocks/sys-011-security-monitoring/rules/mass-export.ts` [FR-013, NFR-SEC-D05]
- [X] T051 [P] [US2] Implement the repeated-denials rule (ten minutes counted from the first of five); test T042 — `mocks/sys-011-security-monitoring/rules/repeated-denials.ts` [FR-013, NFR-SEC-L03]
- [X] T052 [P] [US2] Implement the privilege-elevation rule (start step only); test T043 — `mocks/sys-011-security-monitoring/rules/privilege-elevation.ts` [FR-013]
- [X] T053 [P] [US2] Implement the administrator-reading-a-restricted-record rule; test T043 — `mocks/sys-011-security-monitoring/rules/admin-restricted-read.ts` [FR-013]
- [X] T054 [P] [US2] Implement the AI permission-test-failure rule; test T043 — `mocks/sys-011-security-monitoring/rules/ai-permission-test-failure.ts` [FR-013, NFR-AI-05]
- [X] T055 [P] [US2] Implement the flow-failure rule; test T043 — `mocks/sys-011-security-monitoring/rules/flow-failure.ts` [FR-013]
- [X] T056 [US2] Implement the monitoring mock: state, routes (events one or many with the exact-field and detail-grammar check, list by type, user and window, alerts, status page, received fields, reset), five fault modes, mock token, version and `copiesInterface`; mounted through the backend router; no seed; sends nothing to any other mock; tests T044, T040 — `mocks/sys-011-security-monitoring/state.ts`, `mocks/sys-011-security-monitoring/routes.ts`, `mocks/sys-011-security-monitoring/index.ts` [FR-028, FR-029, FR-032, FR-014, FR-015, SIM-MCK-07, SIM-MCK-13]
- [X] T057 [US2] Implement CON-13: `index.ts` (health, capabilities, send one or many, idempotency key per batch, mode and location guard), `mapping.ts`, `limits.ts` (5,000 ms, three retries from 500 ms with jitter, 30,000 ms stop period; location recorded "client to confirm" so enabling is refused until it says Australia); tests T045, T038, T039 — `connectors/security-monitoring/index.ts`, `connectors/security-monitoring/mapping.ts`, `connectors/security-monitoring/limits.ts` [FR-022, FR-023, FR-024, FR-026, FR-027, NFR-003]
- [X] T058 [US2] Implement the dispatch job: list due outbox entries, send, record delivery, hold with an error log for the run team, run on the reconcile interval; test T046 — `services/background/src/jobs/dispatch-security-events.ts` [FR-012, FR-023, NFR-INT-03]
- [X] T059 [US2] Implement audit forwarding in the domain; test T047 — `packages/security-domain/src/events/audit-forwarding.ts` [FR-016, FR-021]
- [X] T060 [P] [US2] Write the CON-13 specification and the monitoring mock specification from `connector-specifications.md` and `mock-specifications.md`, with the twelve sections, limits and "what the simulation cannot prove" — `connectors/security-monitoring/SPEC.md`, `mocks/sys-011-security-monitoring/SPEC.md` [FR-025, NFR-002, SIM-CON-02, SIM-CON-03, SIM-CON-06]
- [X] T061 [US2] Run T046, and T038 to T040 for `security-monitoring` and `sys-011`, and fix until they pass — `tests/integration/security-event-dispatch.test.ts` [FR-009, FR-012, SC-001, SC-002, SC-003, SC-008]

**Checkpoint**: US2 stands alone: events and alerts work with no elevation code.

## Phase 4: User Story 1 — UST support reaches business records only through an approved, time-limited elevation (Priority: P1)

**Goal**: no standing access; an elevation needs a request, a client approver, and ends on the hub's own clock; the hub enforces the approval rules itself; every step is an event; the compliance reviewer gets an append-only access report.

**Independent test**: with the pack's elevation inputs, play every outcome against the privileged access mock and compare the access report with the steps played (`npx vitest run tests/integration/elevation-lifecycle.test.ts`).

### Tests for User Story 1 (written first, seen to fail)

- [X] T062 [P] [US1] Write failing test (TS-ELEV-03, 12, 14; fail-closed): no reason or minutes is 400 naming the item and records nothing; reason of exactly 500 characters after trimming is accepted and 501 is refused; zero, negative or non-whole minutes refused; role not on the list is `role_not_on_list`; M + 1 minutes is `over_maximum` with `maximumMinutes` and exactly M is accepted; no role list or maximum accepts nothing — `tests/unit/submit-request.test.ts` [FR-002, FR-004, US1-3, US1-12, US1-14]
- [X] T063 [P] [US1] Write failing test (TS-APPR-01 to 06): support-group approver (including the requester and one also in the approver group), approver outside the group, requester approving own request are each refused with the right code; `S <= A < S + M` accepted, `A = S + M` and later refused; the hub's clock decides and `toolDecidedAt` is kept as evidence; a 60-minute request approved at minute 59 is active 59 to 119, never beyond 2M − 1 — `tests/unit/approval-check.test.ts` [FR-001, FR-003, FR-004, US1-5, US1-13, US1-15]
- [X] T064 [P] [US1] Write failing test (TS-RPT-05, TS-ELEV-19, 20, 08, 09): outcome derived from steps, first terminal step wins and a later one is listed; `hasActiveElevation` returns `active`, `scopes` and `levels`, the union for two overlapping, empty for none; false at `approvedEnd` even when removal failed; `openedBy` is the union — `tests/unit/derive-and-active.test.ts` [FR-001, FR-005, FR-008, FS-ACC-10, NFR-SEC-A05, NFR-RF-03, US1-1, US1-8, US1-9, US1-19]
- [X] T065 [P] [US1] Write failing test (TS-MOCK-01, TS-PAM-02 to 05): each operation answers as `contracts/privileged-access-mock.openapi.yaml` declares; the mock refuses each bad approval and logs the attempt with an `attemptId`; support-group member added on approval and removed at end; the three fault modes (`approval_never_arrives`, `removal_fails`, `approval_check_off`) behave as specified; `GET /pam/requests` and `GET /pam/approval-attempts` take and return `cursor`, 401 for a non-mock token, 429 with `Retry-After` when throttled, 400 for a cursor it did not issue, and 400 for a cursor it issued before a reset (a reset clears the cursors the mock issued) — `tests/contract/privileged-access-mock-contract.test.ts` [FR-006, FR-028, FR-030, FR-003, US1-5, US1-13, US1-20]
- [X] T066 [P] [US1] Write failing test (TS-CONN-MAP): CON-14 mapping round trip, including the approver's group membership and the tool's timestamp kept as evidence — `tests/unit/privileged-access-mapping.test.ts` [FR-026, FR-028, SIM-CON-07]
- [X] T067 [US1] Write failing test (TS-ELEV-01, 02, 04, 06, 07, 08, 09, 10, 16, 18; TS-EVT-04): no approval gives no access; submit gives `awaiting_approval` and one `privilege.elevated step=requested` at the monitoring mock; approval starts access at the approval time with the group added; deny, lapse (minute M), expiry, failed removal and early end each give the outcome and event in the spec; monitoring mock down at approval still starts the elevation and each event arrives once after recovery; a full lifecycle sends each step once with `source=srih-hub`, the privileged access mock sends nothing, one alert; no event carries the reason — `tests/integration/elevation-lifecycle.test.ts` [FR-001, FR-002, FR-004, FR-005, FR-006, FR-007, FS-ACC-10, US1-1, US1-2, US1-4, US1-6, US1-7, US1-8, US1-9, US1-10, US1-16, US1-18, SC-004]
- [X] T068 [P] [US1] Write failing test (TS-APPR-01 to 05 integration, TS-ELEV-15): with `approval_check_off` the mock lets through a support-group approval, an outsider's approval and a late approval, and the hub refuses each (`approval_refused_by_hub`), starts nothing and sends the refusal event; a 60-minute request approved at minute 50 is active 50 to 110; at minute 60 and 61 the mock refuses and, with the check off, the hub refuses by its own clock — `tests/integration/elevation-approvals.test.ts` [FR-003, FR-004, FR-007, FR-030, US1-5, US1-13, US1-15, SC-004]
- [X] T069 [P] [US1] Write failing test (TS-ELEV-13, TS-ATT-01, 02, TS-CUR-01, 02): a tool request the hub never made is never active and sends one `unmatched` event (no step row), including one stamped earlier than the last read but visible after it; a refused approval attempt reaches the monitoring mock once as `access.denied` with `action=approve_elevation;refusal=…` and a second read adds none; the cursor is stored only after every page is queued; a stored cursor answered 400 is cleared and re-read from the first page with no event twice; after a mock reset (which clears the cursors the mock issued) the hub's stored cursor gets 400, the hub re-reads from the first page and sends no event twice; a second 400 is held as bad data — `tests/integration/pam-attempts-cursors.test.ts` [FR-003, FR-007, FR-010, US1-20]
- [X] T070 [P] [US1] Write failing test (TS-ELEV-02b, 02c, 03, 17; TS-RPT-02, 03): contract tests for the BFF against `contracts/elevation-api.openapi.yaml` with a test-only `CallerAuthenticator`: a body with `user` is 400 and the record holds the token's `directoryId`; a non-support caller is 403 and one `access.denied` with `door=bff;requestId=…`; a body over 4 KB is 413; a malformed `requestId` is 400; 429 with `Retry-After` past the caller limit; PUT, PATCH and DELETE are 405 with `Allow: GET` and the audit tables are unchanged; a non-reviewer reading the report is 403 and another's request is 404; undeclared properties refused — `tests/contract/elevation-api-contract.test.ts`, `tests/support/test-authenticator.ts` [FR-002, FR-008, FR-010, US1-2, US1-3, US1-17, US2-13]
- [X] T071 [P] [US1] Write failing test (TS-RPT-01, 03, 04): every played elevation and every refused, lapsed or over-maximum request is listed with all FR-008 fields and the count equals the played count; a period outside retention is 400; no retention value reads seven years — `tests/integration/access-report.test.ts` [FR-008, NFR-DAT-02, US1-11, US1-17, SC-004]

### Implementation for User Story 1

- [X] T072 [US1] Implement submission rules (validation, role list, maximum, step `refused_at_submission`, step `requested`); test T062 — `packages/security-domain/src/elevation/submit-request.ts` [FR-002, FR-004]
- [X] T073 [US1] Implement the hub approval check on the hub's clock; test T063 — `packages/security-domain/src/elevation/approval-check.ts` [FR-001, FR-003, FR-004, FS-ACC-10]
- [X] T074 [US1] Implement the derived view from the appended steps; test T064 — `packages/security-domain/src/elevation/derive-view.ts` [FR-008, FR-005]
- [X] T075 [US1] Implement `hasActiveElevation` and `openedBy` (after T074); test T064 — `packages/security-domain/src/elevation/active-check.ts` [FR-001, FR-005]
- [X] T076 [US1] Implement the privileged access mock's approval rules and the three fault modes; test T065 — `mocks/sys-012-privileged-access/approval-rules.ts` [FR-003, FR-030, FR-006]
- [X] T077 [US1] Implement the privileged access mock: state and routes (create, read, list with cursor, approve, deny, end, refused attempts with cursor, groups set-up, status, reset; a reset clears the cursors the mock issued, so an earlier cursor gets 400), mounted through the backend router, no seed, sends nothing to the monitoring mock; tests T065, T040 — `mocks/sys-012-privileged-access/state.ts`, `mocks/sys-012-privileged-access/routes.ts`, `mocks/sys-012-privileged-access/index.ts` [FR-028, FR-029, FR-032, FR-006, FR-030]
- [X] T078 [US1] Implement CON-14: operations, mapping, limits, location "client to confirm", mode guard; tests T066, T038, T039 — `connectors/privileged-access/index.ts`, `connectors/privileged-access/mapping.ts`, `connectors/privileged-access/limits.ts` [FR-022, FR-023, FR-024, FR-026, FR-027]
- [X] T079 [US1] Implement reconcile: read approvals and requests with the stored cursor, run the hub check, append steps, enqueue one event per step, lapse and expire by the hub's clock, record `unmatched` as an event only; tests T067, T068 — `packages/security-domain/src/elevation/reconcile.ts` [FR-003, FR-004, FR-005, FR-006, FR-007]
- [X] T080 [US1] Implement the refused-attempts read (Proposed, P-16: stored cursor, clear on 400, one `access.denied` per attempt, duplicates ignored by `eventKey`); test T069 — `packages/security-domain/src/elevation/approval-attempts.ts` [FR-003, FR-010]
- [X] T081 [US1] Implement the access report; test T071 — `packages/security-domain/src/elevation/access-report.ts` [FR-008]
- [X] T082 [US1] Implement the reconcile job (plain interval until F-012); test T067 — `services/background/src/jobs/reconcile-elevations.ts` [FR-004, FR-005, FR-007]
- [X] T083 [US1] Implement the four BFF operations and the three refused ones (requester from the token only, 4 KB limit, per-caller rate limit, refusals logged as `access.denied` with `door` and `requestId`); routes are exercised only through tests until F-004's authenticator is merged; test T070 — `services/bff/src/api/elevation-routes.ts` [FR-002, FR-008, FR-010, US1-17]
- [X] T084 [P] [US1] Write the CON-14 specification (including that the hub is the one sender of elevation events, the client's tool MUST NOT also forward them or must add a dedupe rule keyed on the elevation request, the approval checks the hub makes, and the Proposed read of refused attempts) and the privileged access mock specification — `connectors/privileged-access/SPEC.md`, `mocks/sys-012-privileged-access/SPEC.md` [FR-025, FR-007, NFR-002, SIM-CON-02, SIM-CON-03, SIM-CON-06, US4-15]
- [X] T085 [US1] Run T067 to T071, and T038 to T040 for `privileged-access` and `sys-012`, and fix until they pass — `tests/integration/elevation-lifecycle.test.ts` [FR-001, FR-004, FR-005, SC-004, SC-008]

**Checkpoint**: US1 plays every outcome; access never starts on a refused approval; the report matches the steps.

## Phase 5: User Story 3 — the hub reads Microsoft 365 audit events and reads and applies labels (Priority: P2)

**Goal**: audit events read through CON-12 match the answer key; labels are listed, applied and read back; unmapped labels are refused; the access copy returns only what a caller may see.

**Independent test**: start the audit and labels mock from its seed, read the audit events and compare with the answer key, then apply a label and read it back (`npx vitest run tests/integration/audit-labels.test.ts`).

**Gate**: no task T086 to T096 starts until T003 records OD-2 (a person approved the four CON-12 register entries) and OD-3 (a person confirmed each Graph fact against the vendor documentation) as met. Both hold before T086; neither is a condition of G4 (tasks feedback 1). No code requests a Graph permission before the register entries are approved.

### Tests for User Story 3 (written first, seen to fail)

- [ ] T086 [P] [US3] Write failing test (TS-MOCK-01, TS-MOCK-03): each operation answers as `contracts/audit-labels-mock.openapi.yaml` declares, with Graph field names, paging by `@odata.nextLink` and the Graph error body; a throttled reply carries `Retry-After`; only mock tokens accepted — `tests/contract/audit-labels-mock-contract.test.ts` [FR-031, FR-028, SIM-M365-01, SIM-M365-02, SIM-M365-04, SIM-M365-05, US3-6, US4-12]
- [ ] T087 [P] [US3] Write failing test (TS-LBL-01, 03): sensitivity labels map one to one to the three levels and the mapping is a setting; retention labels are listed; an unmapped label is refused before any call and the document's labels are unchanged — `tests/unit/label-mapping.test.ts` [FR-018, FR-020, FS-ACC-04, NFR-DAT-03, US3-2, US3-4]
- [ ] T088 [P] [US3] Write failing test (TS-CONN-MAP): CON-12 mapping round trip for audit records and labels — `tests/unit/audit-labels-mapping.test.ts` [FR-026, FR-017, SIM-CON-07]
- [ ] T089 [US3] Write failing test (TS-AUD-01, 02, 03, 04; TS-LBL-02, 04): 31 audit events read match the answer key with 0 differences; a non-permitted caller is refused and each of the 20 plants goes to the permitted caller only; throttled waits at least `Retry-After` and a duplicate is taken once; every audit event read is forwarded once to the monitoring mock and the audit mock sends nothing; applied labels read back identical; a caller who may see the record gets labels and another gets not found; a label on a document the hub does not hold is not found; no audit event is sent to an AI target — `tests/integration/audit-labels.test.ts` [FR-017, FR-019, FR-016, FR-021, NFR-DAT-03, SIM-MCK-16, SYN-SEED-02, IT-113, US3-1, US3-3, US3-5, US3-6, US3-7, US3-8, SC-005]

### Implementation for User Story 3

- [ ] T090 [US3] Implement the label mapping; test T087 — `packages/security-domain/src/labels/label-mapping.ts` [FR-018, FR-020, FS-ACC-04]
- [ ] T091 [US3] Implement the audit mock's access copy by `permittedViewers` (audit records left out, document label reads 404); test T089 — `mocks/sys-010-audit-labels/access-copy.ts` [FR-036, FR-021, SIM-MCK-16, D-LBL]
- [ ] T092 [US3] Implement the audit and labels mock: state loaded from the seed with the pack-version check and re-based dates, routes (audit query and records, labels list, assign, read, extract, status, received fields), five fault modes, fixtures served only in duplicate and bad-data modes; tests T086, T040 — `mocks/sys-010-audit-labels/state.ts`, `mocks/sys-010-audit-labels/routes.ts`, `mocks/sys-010-audit-labels/index.ts` [FR-028, FR-029, FR-031, FR-032, FR-033, SYN-SEED-04, SYN-TIM-01]
- [ ] T093 [US3] Implement CON-12: `graph-client.ts`, `mapping.ts`, `limits.ts`, `index.ts` with the least application permissions in ADR-003, simulated, sandbox and live modes (live refused), data classes `security` and `general`; tests T088, T089, T038, T039 — `connectors/audit-labels/graph-client.ts`, `connectors/audit-labels/mapping.ts`, `connectors/audit-labels/limits.ts`, `connectors/audit-labels/index.ts` [FR-017, FR-019, FR-022, FR-023, FR-024, FR-026, FR-027, NFR-SEC-A06, NFR-SEC-A11]
- [ ] T094 [US3] Implement the forward job: read audit events through CON-12 from the last time window and enqueue each for CON-13; test T089 — `services/background/src/jobs/forward-audit-events.ts` [FR-016, FR-021]
- [ ] T095 [P] [US3] Write the CON-12 specification and the audit and labels mock specification, with "Leaves out" (SIM-M365-05) and what the simulation cannot prove — `connectors/audit-labels/SPEC.md`, `mocks/sys-010-audit-labels/SPEC.md` [FR-025, FR-031, NFR-002, SIM-CON-02, SIM-CON-06, SIM-M365-05]
- [ ] T096 [US3] Run `python3 governance/scripts/check_graph_scopes.py`, then T089 and T038 to T040 for `audit-labels` and `sys-010`, and fix until they pass; record the scan output in `implementation-notes.md` — `tests/integration/audit-labels.test.ts` [NFR-SEC-A06, NFR-SEC-A11, FR-017, FR-019, SC-005, SC-008]
- [X] T097 [US3] Write the sandbox note: what a person runs (CON-12 contract tests against the simulation tenant, the Graph facts left "Confirm" in ADR-003, parity with the simulated results) and what the agent must not do (no sign-in, no tenant) — `specs/008-audit-labels-security-monitoring/sandbox-handoff.md` [NFR-004, NFR-INT-11, SIM-MCK-09, SIM-M365-06, US4-14]

**Checkpoint**: US3 reads, lists, applies and reads back; the 20 plants hold.

## Phase 6: User Story 4 — developers and testers run all three connectors with no tenant, on data from the pack (Priority: P1)

**Goal**: one start command brings up every mock in five minutes with no network; the boundaries hold; each connector's written specification says what it must.

**Independent test**: run `npm run start:local` with the network to Microsoft blocked, then T038 to T040 for all three (`npx vitest run tests/integration/local-start-f008.test.ts`).

- [ ] T098 [P] [US4] Write failing test (TS-MOCK-06): with no network, `npm run start:local` prints a ready line for the control server and for `sys-010`, `sys-011` and `sys-012` within 300 s — `tests/integration/local-start-f008.test.ts` [FR-029, SIM-MCK-14, SIM-MCK-13, SIM-MCK-01, IT-101, SC-006, US4-1]
- [ ] T099 [US4] Register the three mocks in the one start command and export the three connectors; test T098 passes — `scripts/start-local.ts`, `mocks/index.ts`, `connectors/index.ts` [FR-029, FR-028, SIM-MCK-14]
- [X] T100 [P] [US4] Write failing test (T-MCK-01, TS-MOCK-04): product code imports nothing under `mocks/`; `packages/security-domain` imports no connector, mock, service or HTTP module (runs dependency-cruiser); a mock token is refused by a real-looking target — `tests/security/f008-boundary.test.ts` [FR-029, NFR-INT-10, NFR-001, US4-12]
- [ ] T101 [P] [US4] Write failing test (documentation check, FR-025 requires these statements): each `SPEC.md` has the twelve sections (identity, pattern, operations, permissions, data, limits, errors, modes, tests, what the simulation cannot prove, operations, certification checklist); the CON-14 one states "MUST NOT also forward" and the dedupe rule — `tests/unit/connector-spec-sections.test.ts` [FR-025, NFR-002, SIM-CON-02, SIM-CON-06, US4-15]
- [ ] T102 [US4] Run T038 to T040 for all three connectors and mocks together, then T098 and T100, and fix until they pass; record the counts (31 audit events, 8 staff accounts, 20 plants, 6 fixtures) in `implementation-notes.md` — `tests/integration/connector-faults.test.ts` [FR-022, FR-023, FR-026, FR-029, SC-006, SC-007, SC-008]
- [X] T103 [P] [US4] Update the connector and mock folder READMEs to list the three new connectors and mocks and where their specifications are — `connectors/README.md`, `mocks/README.md` [FR-028, FR-025, SIM-CON-10]

**Checkpoint**: the whole simulated suite starts and passes with no tenant.

## Phase 7: Polish and cross-cutting concerns (before the adapters; none of it waits for F-005)

- [X] T108 Write failing test: each job and connector call logs target, operation, outcome, duration, retry count and the correlation identifier, and never the payload, the reason text or a token — `tests/integration/observability.test.ts` [FR-023, SIM-MCK-12, NFR-INT-03]
- [X] T109 Implement the logging the test needs in the three jobs and the connector wrappers; a `held` outbox batch logs an error for the run team; test T108 — `services/background/src/jobs/dispatch-security-events.ts`, `services/background/src/jobs/reconcile-elevations.ts`, `services/background/src/jobs/forward-audit-events.ts` [FR-023, FR-012]
- [ ] T110 Write failing test (T-MCK-02, T-STO-01, TS-CONN-MODE): live is refused on every path (settings, environment, direct call); a real-looking token is refused by all three mocks; audit events and elevation reasons never reach an AI target or a screen; the audit store refuses change and delete — `tests/security/f008-security.test.ts` [NFR-001, FR-021, FR-024, FR-008, US3-8, US4-9, US4-12]
- [X] T111 Run the residency check, the Graph-scope check and the contract lint (the contract lint only once T003 shows Spectral installed); record the output in `implementation-notes.md` — `python3 governance/scripts/check_residency.py` [NFR-003, NFR-ARC-02, NFR-SEC-A06, FR-027]
- [ ] T112 Measure the five-minute start on a clean run and record the time — `tests/integration/local-start-f008.test.ts` [SIM-MCK-14, SC-006]
- [X] T113 Write the Dataverse proposal for a person to apply: the four tables (`srih_elevationrequest`, `srih_elevationstep`, `srih_securityeventoutbox`, `srih_readcursor`), columns from `data-model.md` §2, and the security role that grants create and read only on the two audit tables (ADR-001, CR-F008-03). Plan only, nothing is deployed — `infra/dataverse/proposed/srih-security-tables.md` [FR-008, NFR-DAT-02, NFR-DAT-01]
- [X] T114 Check `docs/architecture/architecture.md` §F-008 against what was built (containers, trust boundaries, sequences S-1 to S-7 with failure paths) and correct any difference — `docs/architecture/architecture.md` [FR-007, FR-012, FR-016, FR-003]
- [X] T115 Write `handoff.md` for people: (a) person actions (import rule on the base branch, Spectral install, register entries and Graph facts before T086, glossary terms, `features.yml` dependencies, secret scan in the pipeline, the `reason` to `refusal` key change for F-009 and F-043 per CR-F008-05); (b) each out-of-scope baseline ID of the spec's Scope coverage table with its carrier: FS-ACC-07 and FS-DOC-04 (F-007, F-024); FS-ACC-03 is not a row of that table (it appears only under the spec's "Terms used", analysis L3), so T115 records it as having no carrier yet and asks the spec's next revision to name one — it is not claimed as covered, FS-ACC-08 and NFR-RF-05 (F-006), NFR-DAT-04 and NFR-DAT-05 (new records retention feature), NFR-INT-01 and NFR-INT-12 and SIM-CON-09 (client environment, release), NFR-SEC-A13 (open item N24), NFR-SEC-L04 (client platform), NFR-SEC-S08 (open item OI-4), SIM-MCK-02 (F-011), SYN-SEED-06 (F-019); (c) the ring-fencing test pack surfaces F-006 must add — `specs/008-audit-labels-security-monitoring/handoff.md` [FS-ACC-03, FS-ACC-07, FS-ACC-08, FS-DOC-04, NFR-DAT-04, NFR-DAT-05, NFR-INT-01, NFR-INT-12, NFR-RF-05, NFR-SEC-A13, NFR-SEC-L04, NFR-SEC-S08, SIM-CON-09, SIM-MCK-02, SYN-SEED-06]
- [X] T116 Cost check: confirm no new dependency, licence, Azure resource or SaaS tier was added and that `cost-model.md` still holds; record any difference — `specs/008-audit-labels-security-monitoring/cost-model.md` [NFR-LIC-02, NFR-INT-13]

### Mandatory closing tasks

- [X] T117 NFR verification per D05: run each check in `nfr-verification-plan.md` that can run in simulated mode and record the result against each row; the rows that need the Dataverse adapters (NFR-DAT-02 and NFR-INT-03 against T104 to T107) read "held for F-005" and T124 fills them — `specs/008-audit-labels-security-monitoring/nfr-evidence.md` [NFR-SEC-A05, NFR-RF-03, NFR-SEC-L01, NFR-SEC-L02, NFR-SEC-L03, NFR-DAT-02, NFR-DAT-03, NFR-INT-03, NFR-INT-05, NFR-INT-09, NFR-INT-11, NFR-004, NFR-005]
- [X] T118 Security scan and threat-model checks per D04: run each test named in `threat-model.md` and record pass or fail against each threat (T-BFF, T-PAM, T-EVT, T-C12, T-STO, T-CFG, T-MCK, T-GEN); a threat whose test needs a Dataverse adapter reads "held for F-005" and T124 fills it — `specs/008-audit-labels-security-monitoring/threat-model-results.md` [NFR-SEC-A06, NFR-SEC-A11, NFR-INT-08, FR-011, FR-027]
- [X] T119 Write the run book, monitoring and rollback steps: revert the merge commit, run `npm run generate` to restore the F-003 SYS-010 seed, remove `infra/profiles/proposed/security-settings.simulation.json`; the four Dataverse tables are kept after any future deployment — `specs/008-audit-labels-security-monitoring/runbook.md` [FR-005, FR-012, FR-023, NFR-DAT-01]
- [X] T120 Draft the docs and release notes: what was added, the settings, the Proposed items (P-16 read of refused attempts, `refusal` key) still awaiting a person — `specs/008-audit-labels-security-monitoring/release-notes-draft.md` [FR-003, FR-010, FR-025]
- [X] T121 Write the "How to read this change" section of `implementation-notes.md` (order to read the files, the plan documents updated, the required task types marked not applicable and why, accessibility included) and list each plan document the tasks updated (T123: `data-model.md`, `docs/architecture/architecture.md`) — `specs/008-audit-labels-security-monitoring/implementation-notes.md` [FR-001, FR-025]
- [X] T122 Run build, test, lint, type check, residency and Graph-scope checks, and `check_traceability.py --feature 008 --stage implement`; record each result as observed; this run covers everything except the adapters, and T124 repeats it once they exist — `specs/008-audit-labels-security-monitoring/implementation-notes.md` [NFR-001, SC-006, SC-008]

## Phase 8: Dataverse adapters (the last phase; starts only after F-005 is merged, OD-1)

**Purpose**: replace the in-memory adapters with the real ones behind the same ports, over CON-08 in simulated mode. Hold this phase, and only this phase, if T003 shows F-005 not merged: the closing tasks T108 to T122 do not wait for it.

- [ ] T104 Write failing test (TS-RPT-02b, TS-OBX-01, TS-OBX-02 against the adapters): the same assertions as T019 run against each Dataverse adapter using the CON-08 mock — the audit tables accept create and read only, the outbox updates only its four columns, the cursor table only `cursor` and `updatedAt` — `tests/integration/dataverse-adapters.test.ts` [FR-008, FR-012, NFR-DAT-02, US1-17]
- [ ] T105 [US1] Implement the `ElevationRecordStore` adapter over CON-08. **Proposal**: the plan names no folder for adapters, so they sit outside the domain so the import rule (T002) holds; recorded in `implementation-notes.md`; test T104 — `services/background/src/adapters/dataverse-elevation-store.ts` [FR-008, NFR-DAT-02]
- [ ] T106 [US2] Implement the `SecurityEventOutbox` adapter over CON-08; test T104 — `services/background/src/adapters/dataverse-outbox.ts` [FR-012, NFR-INT-03]
- [ ] T107 [US1] Implement the `ReadCursorStore` adapter over CON-08; test T104 — `services/background/src/adapters/dataverse-read-cursor.ts` [FR-003, FR-008]
- [ ] T124 [FR-008, FR-012, NFR-DAT-02] Last task. After T104 to T107 pass, fill the adapter rows that T117, T118 and T122 held: the NFR-DAT-02 and NFR-INT-03 rows of `nfr-evidence.md` against the Dataverse adapters, the T-STO rows of `threat-model-results.md`; run build, test, lint, type check, residency, Graph-scope and `check_traceability.py --feature 008 --stage implement` again and record each result as observed in `implementation-notes.md`. Until F-005 merges these rows read "held for F-005", never passed — `specs/008-audit-labels-security-monitoring/nfr-evidence.md`, `specs/008-audit-labels-security-monitoring/threat-model-results.md`, `specs/008-audit-labels-security-monitoring/implementation-notes.md`; test T104 (the adapter tests it re-runs)

## Dependencies and execution order

- **Phase 1** first, and T123 before everything (it runs before T005). T001 gates everything; T002 gates `packages/security-domain/`; T003 gates T086 to T096 (OD-2 and OD-3 must be met before T086) and Phase 8 (F-005).
- **Phase 2** blocks all stories. Within it: T005 to T010 (tests) then T011 to T016; T012 follows T011 (same server file); T022 follows T012 (same run-manager file). T017 then T018. T019 then T020 to T021. T023 to T026 share one file and run in order; T027 to T032 follow them; T033 to T037 follow T027 to T032. T038 to T040 can be written once the ports and pack exist.
- **Phase 3 (US2)** after Phase 2. T048 and T049 before T058; T050 to T055 before T056; T056 before T057; T061 last. US1 needs US2's sending path, so US1 starts after T061.
- **Phase 4 (US1)** after Phase 3. T074 before T075; T076 and T077 before T078; T072 to T075 before T079; T085 last.
- **Phase 5 (US3)** after Phase 3 and the T003 gate (T089 and T094 need the forwarding T059, the monitoring mock T056, CON-13 T057, the outbox T049 and the dispatch job T058); it can run beside Phase 4 (different folders).
- **Phase 6 (US4)** after Phases 3 to 5.
- **Phase 7 (polish and closing tasks)** after Phase 6; T117 to T122 last in the phase, in order. It does not wait for F-005.
- **Phase 8 (Dataverse adapters)** is the last phase: after Phase 7 and after F-005 is merged. T104 first, then T105 to T107; T124 closes the adapter rows of T117, T118 and T122.

## Parallel examples

- **Phase 2 A**: T005, T006, T007, T008, T009, T010 together; then T013, T014, T015, T016 together (T011 then T012 in order).
- **Phase 2 D**: T028, T029, T030, T031, T032 together after T027.
- **Phase 3 tests**: T041, T042, T043, T044, T045, T047 together; then T050, T051, T052, T053, T054, T055 together.
- **Phase 4 tests**: T062, T063, T064, T065, T066, T068, T069, T070, T071 together; T067 is not marked `[P]` (it shares helpers with T068 and T069), so write it first and then those two.
- **Phase 5 tests**: T086, T087, T088 together.
- **Phase 6**: T098, T100, T101, T103 together.

## Implementation strategy

1. **MVP**: Phases 1 and 2, then US2 (Phase 3). This proves the pack, the three shared conformance tests for `security-monitoring`, and the no-loss event path, which every other story relies on.
2. Add US1 (Phase 4): the whole elevation lifecycle on top of that path. Stop and check SC-004 here; this is the control the client cares most about.
3. Add US3 (Phase 5) only once OD-2 and OD-3 are met (before T086).
4. Add US4 (Phase 6), then the closing tasks (Phase 7), then the Dataverse adapters (Phase 8) once F-005 is merged, and T124.
5. Run all checks before the code gate (G5). Each task is one commit, message `T### [FR-###] short summary`.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/spec.md` | G3 re-approval draft | `a94371522242` |
| `specs/008-audit-labels-security-monitoring/plan.md` | Ready for review (G3) | `ce81b16f1028` |
| `specs/008-audit-labels-security-monitoring/data-model.md` | F-008 | `7cace2a32524` |
| `specs/008-audit-labels-security-monitoring/test-strategy.md` | F-008 | `2c817bbe5629` |
| `specs/008-audit-labels-security-monitoring/nfr-verification-plan.md` | F-008 | `eb9dd1bca958` |
| `specs/008-audit-labels-security-monitoring/connector-specifications.md` | F-008 | `d676692a7fe5` |
| `specs/008-audit-labels-security-monitoring/mock-specifications.md` | F-008 | `aa7ce0ee344c` |
| `specs/008-audit-labels-security-monitoring/checklists/open-items.md` | F-008 | `da39205dbcf2` |
| `governance/approvals/008-audit-labels-security-monitoring/G3.yaml` | G3 record | `ceaa7557efea` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | preset 2.7.0 | `c7ec60700667` |
| `prompts/author-self-check.md` | Unversioned | `1bc052327310` |
