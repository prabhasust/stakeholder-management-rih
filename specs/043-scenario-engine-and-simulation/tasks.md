# Tasks: Scenario Engine and Simulation Support

**Feature**: F-043 (`specs/043-scenario-engine-and-simulation/`) | **Branch**: `sdd/F-043` | **Plan**: [plan.md](./plan.md) | **Spec**: [spec.md](./spec.md)

**Input**: `plan.md`, `spec.md`, `data-model.md`, `contracts/` (six files), `research.md`, `quickstart.md`, `test-strategy.md`, `threat-model.md`, `nfr-verification-plan.md`, `change-requests.md`.

**Tests**: Included. Repository rules require a failing test before any behaviour change (`AGENTS.md`, constitution P10). Every test task says what a caller observes: a status and body, a refusal and the step it names, a log line, a report field, an exit code. Test IDs (`T-UNIT-…`, `T-INT-…`, `T-SEC-…`, `T-CON-…`) are those of `test-strategy.md`; threat IDs (`TM-…`, `PT-…`) are those of `threat-model.md`; `NV-…` are those of `nfr-verification-plan.md`.

**Line format**: `- [ ] T### [P?] [US#?] What to do — file (requirement IDs; Story n scenario m; test ID)`. `[P]` means a different file and no dependency on an unfinished task. Commit message for each task: `T### [FR-###] short summary` (`AGENTS.md`).

**Rules every task obeys**

- Synthetic data only. Loopback addresses only. No credential for any real system. No Graph scope. No deploy, no `live` or `sandbox` connector.
- Names follow the glossary and `data-model.md` "Fixed values" exactly (`TimingMode`, `EnvironmentMode`, `EventOutcome`, `AttemptResult`, `DoorId`, …). Follow `governance/standards/code-readability-standard.md`: small functions, plain names, comments that say why.
- No task writes a human-owned file: nothing under `governance/`, `prompts/` or `.github/`, and not `AGENTS.md`, `CLAUDE.md`, `.dependency-cruiser.cjs`, `.spectral.yaml`, `.claude/settings.json` or `features.yml`. A CI workflow is written under `pipeline/proposed/` with a hand-off note. If a task seems to need a human-owned file, stop and write a G01 stop note.
- `tasks.md` is changed only by ticking boxes. Anything else the implementer wants to record goes in `implementation-notes.md` (repository root).
- Test tasks run and **fail first** for the stated reason before the build task that follows them is started. Record the failing run in `implementation-notes.md` (T130).
- Commands use the feature number `043`: `python3 governance/scripts/check_traceability.py --feature 043 --stage implement`.
- **Decisions and readings recorded at tasks feedback 1** (`review/tasks-feedback-1.md`, product owner, 2026-12-01). The implementer copies the first four into `implementation-notes.md` (T130):
  1. **PD-16, option A (decided):** the IA-01 matrix does not apply to touchpoints that carry no hub data and are never deployed (the engine, probe and proxy touchpoints).
  2. **Control token reading:** the run-bound `MOCK-TOKEN-` credential of the mock-control extension is the "simulation control token" that NFR-007 means. T007, T012, T026 and T065 use it; no second credential is built.
  3. **Weekend steps:** a Saturday or Sunday step plays at the same factor (208) as the rest of fast timing mode (FR-005; research R5; T036).
  4. **Proxy fault refusal:** a `fault.set` for `direct-call-proxy` naming any fault other than `error`, `throttled` or `slow` is refused with `RefusalRule` `unknown-action` (FR-007; T032, T033). Reviewer note: no new `RefusalRule` is added, because `unknown-action` fits (the step asks the proxy for an action it does not offer) and adding one would change the approved `data-model.md`.

## Phase 1: Setup

**Purpose**: One approved dependency, scripts, ignore rule, and a known-good starting point.

- [x] T001 Run the quality baseline on the untouched branch and record each result (build, test, lint, type-check, `python3 governance/scripts/check_residency.py`, `python3 governance/scripts/check_graph_scopes.py`) under "Baseline" in `implementation-notes.md`, so later failures are known to be F-043's (NFR-006; plan "Developer and run commands")
- [x] T002 Read `.dependency-cruiser.cjs` and confirm rule `product-code-never-imports-mocks` covers `mocks/scenario-engine/`, `mocks/ring-fence-probe/` and `mocks/direct-call-proxy/` (it matches all of `mocks/`); record the answer in `implementation-notes.md`. The file is human-owned: if the rule does not cover them, stop with a G01 note (FR-029, NFR-006, NFR-INT-10; NV-06)
- [x] T003 Add `js-yaml` 4.3.2 to `devDependencies` with an exact pin in `package.json` and refresh `package-lock.json` offline (`npm install --save-dev --save-exact js-yaml@4.3.2 --offline`); confirm the lock file gains no new package (ADR-001, CR-F043-01; FR-002)
- [x] T004 [P] Add the local type declaration for the two `js-yaml` functions used (`load`, `JSON_SCHEMA`) in `mocks/scenario-engine/js-yaml.d.ts`, so `@types/js-yaml` is not added (FR-002; ADR-001)
- [x] T005 [P] Add `.sim-output/` to `.gitignore` so logs, reports and the control token are never committed (FR-034, NFR-006; plan "Storage")
- [x] T006 Add the package scripts `scenario`, `scenario:samples`, `scenario:reference-week` (pointing at `mocks/scenario-engine/cli.ts`) and `probe` (pointing at `mocks/ring-fence-probe/probe.ts`) in `package.json`, exactly as in plan "Developer and run commands" (FR-018, FR-024, FR-033, NFR-001)

## Phase 2: Foundational (blocks every user story)

**Purpose**: The shared mock-control extensions (mock-control 1.1.0, ADR-002, CR-F043-02), the settings guard and the simulation cast. Nothing in Stories 1 to 5 can start until these pass.

### Tests for the foundation (write first; each must fail first)

- [x] T007 [P] Add fail-first contract tests for `contracts/mock-control-extensions.openapi.yaml` in `tests/contract/mock-control-extensions-contract.test.ts`, validating every response with the `mocks/shared/contract-loader.ts` structural validator (undeclared properties refused): setting a run's clock returns the declared body; `POST` then `GET …/engine-events` return the declared `EngineEventReceipt` with `origin: scenario-engine` and pack identifiers only; an event for a system and type with no intake gets 501; no credential 401; another run's credential 403 (the run-bound `MOCK-TOKEN-` credential is the simulation control token NFR-007 means); the 101st call to one operation in a minute gets 429 with a `Retry-After` header; a body over 256 KB refused (FR-005, FR-011, FR-016, NFR-007; T-CON-CLK, T-CON-ORIGIN)
- [x] T008 [P] Add fail-first unit tests for the per-run clock in `tests/unit/simulated-clock.test.ts`: mock "now" equals `simulatedTime + (realNow − setAt) × rate` for rate 208, 1 and 0 with an injected clock; setting a time earlier than one already set is refused with reason `time-backwards`; a reset clears the clock (FR-005; Edge case "event time earlier than the time already set"; T-CON-CLK)
- [x] T009 [P] Add fail-first unit tests for the intake registry in `tests/unit/engine-intake-registry.test.ts`: a registered handler receives the `EngineEvent` and its reply becomes the intake response; an unregistered (system, event type) pair answers 501; a handler that refuses answers 422 `event_refused`; clearing the registry (reset) removes registrations made for that run only (FR-011; Clarification Q2)
- [x] T010 [P] Add fail-first unit tests in `tests/unit/request-log-origin.test.ts`: a valid UUID v4 in `x-request-id` is the logged `requestIdentifier`; an invalid or missing one gets a new UUID; every entry carries `origin` of `scenario-engine`, `control` or `hub`; payload values are still excluded from the entry (FR-012, FR-016; SIM-MCK-12)
- [x] T011 [P] Add fail-first integration tests in `tests/integration/mock-reset-extensions.test.ts`: after an engine event and a clock set on run A, a reset returns run A to its seed state with fault `none`, no clock and an empty engine-events view, while run B's clock, faults and items are unchanged (FR-015, NFR-003, SIM-PRN-06, SIM-MCK-06; T-INT-RESET first half)
- [x] T012 [P] Add fail-first security tests in `tests/security/simulation-credentials.test.ts`: personas from the simulation cast are issued run-bound `MOCK-TOKEN-` credentials; a run-A credential is refused by run B; a token without the `MOCK-TOKEN-` prefix gets 401 (FR-009, FR-023, NFR-006, SIM-MCK-18; TM-09; T-SEC-CRED)
- [x] T013 [P] Add fail-first contract tests for `contracts/simulation-settings.schema.json` in `tests/contract/simulation-settings-contract.test.ts`: `mocks/simulation-settings/sim-local.json` is accepted; a non-loopback URL, a URL with a host name, an undeclared property and any credential-like field are each rejected (FR-017, FR-029, FR-031; TM-02)
- [x] T014 [P] Add fail-first unit tests in `tests/unit/environment-guard.test.ts`: `sandbox` and `live` environment modes are refused with code `environment_mode_refused` and a message saying only `simulated` is available; `simulated` is accepted with each timing mode; a settings file naming a non-loopback address makes the loader refuse with a reason naming the setting (FR-017, FR-029, SIM-ENV-04, SIM-MCK-08; Story 2 scenario 10; Story 4 scenario 7; TM-02, TM-10)
- [x] T015 [P] Add fail-first unit tests for the simulation cast in `tests/unit/simulation-cast.test.ts`: output matches the minimum-cast table in `data-model.md` (9 people: 3 existing and 6 new; 2 officials, 2 engagers, 1 support administrator, 1 PAM approver, 3 retail probe users); `PERSON-003` has `accountState: inactive`; every new name pairs a cast given name with a cast family name; the file says `not-screened`; there are seven `ProbeTarget` rows, one per `DoorId`, each a `sensitive` item outside `stakeholder:retail-facing`; every played and probe item is in the answer key; two builds give byte-identical output (FR-032, FR-008, FR-023, SYN-PPL-01; Story 2 scenario 9; PD-06, PD-07; T-UNIT-CAST)
- [x] T016 [P] Add fail-first contract tests for `contracts/simulation-cast.schema.json` in `tests/contract/simulation-cast-contract.test.ts`: the generated `simulation-cast.json` and `sim-test-only-target.json` validate; an undeclared property, an address outside `evo-sim.example` and `gov-sim.example`, or a missing `marker: "SIMULATED DATA"` is rejected (FR-032, FR-031; SIM-DAT-02)
- [x] T017 [P] Add fail-first integration tests in `tests/integration/sim-seed-loader.test.ts`: the shared seed loader loads a `sim-` seed from `data/synthetic/generated/simulation/` into a mock run and refuses an unknown `sim-` name (FR-032; SIM-MCK-15)
- [x] T018 [P] Add fail-first security tests in `tests/security/synthetic-only.test.ts`: every address in `data/synthetic/generated/simulation/`, `tests/scenarios/` and any file under `.sim-output/` is in a simulation domain and belongs to the cast; settings and scenario files hold no credential (FR-031, FR-022, NFR-006, NFR-SEC-D07, SIM-DAT-01, SIM-DAT-02, SIM-ENV-05, SIM-PRN-01, SYN-PRN-01; PT-01; T-SEC-SYN)

### Build the foundation (after the tests above fail)

- [x] T019 Implement the per-run clock in `mocks/shared/simulated-clock.ts` (set, read, rate, reject backwards, clear) so T008 passes (FR-005; ADR-002)
- [x] T020 [P] Implement the intake registry in `mocks/shared/engine-intake-registry.ts` as a plain map from (system, event type) to a handler, with per-run clearing, so T009 passes (FR-011; ADR-002, ADR-003)
- [x] T021 [P] Extend `mocks/shared/request-log.ts` with `origin` and the caller's `x-request-id`, so T010 passes (FR-012, FR-016)
- [x] T022 [P] Extend `mocks/shared/persona.ts` to load personas, the probe identity (`MOCK-RETAIL-PROBE-SERVICE`) and probe users from `data/synthetic/generated/simulation/simulation-cast.json`, keeping run-bound `MOCK-TOKEN-` issue, so T012 passes (FR-009, FR-023, NFR-006)
- [x] T023 [P] Extend `mocks/shared/seed-loader.ts` to load `sim-` seeds, so T017 passes (FR-032)
- [x] T024 Extend `mocks/shared/run-manager.ts` so a run owns a clock and intake state and a reset clears both, so T011 passes (FR-015, NFR-003)
- [x] T025 [P] Extend `mocks/shared/contract-loader.ts` to accept the 1.1.0 extension file while leaving F-002's `mock-control.openapi.yaml` unedited (ADR-002; FR-016)
- [x] T026 Extend `mocks/shared/mock-control-server.ts` with the clock operations, `POST`/`GET …/engine-events`, the control view, `x-request-id` handling, 401/403/429 and the body limit of 256 KB, so T007 passes and F-002's existing tests still pass (FR-005, FR-011, FR-012, FR-016, NFR-007)
- [x] T027 Implement `mocks/scenario-engine/environment-guard.ts`: load and check the settings file, accept only loopback addresses (`127.0.0.1`, `[::1]`), expose a function used by the engine, probe and proxy to refuse `sandbox` and `live`, so T014 passes (FR-017, FR-029; TM-02, TM-10)
- [x] T028 Create `mocks/simulation-settings/sim-local.json` (path per CR-F043-05) from `contracts/simulation-settings.schema.json` with `directCallList: []`, every door `null`, `canaryListPath: null`, `outputFolder: ".sim-output"`, so T013 passes (FR-017, FR-026, FR-029; Clarification Q3)
- [x] T029 Implement the people half of `data/synthetic/simulation-cast.ts`: the nine people, the probe identity and the three probe users in scope `stakeholder:retail-facing`, names paired from the cast (PD-06 option A), screening `not-screened` (FR-032, FR-008; PD-06, PD-07)
- [x] T030 Implement the items half of `data/synthetic/simulation-cast.ts`: the sample and probe items (new kinds `directory-change`, `policy-item`, `consultation`, `submission`; `handedItem`), seven `ProbeTarget` rows and the answer-key additions, with no agent-written prose (FR-032, FR-010, FR-023, SIM-MCK-16, SYN-SEED-02; CHK016, PD-07)
- [x] T031 Call the cast step from `data/synthetic/generate-pack.ts`, write `data/synthetic/generated/simulation/simulation-cast.json` and `sim-test-only-target.json`, set pack version 1.1.0, update existing tests that assert version 1.0.0, then run `npm run generate` and `npm run validate`; T015, T016 and T018 pass (FR-032, FR-031; SYN-VER-01)

**Checkpoint**: T007 to T018 pass; `npm test` shows no F-002 or F-003 test newly failing.

## Phase 3: User Story 1 — Play a timed scenario into the mocks (Priority: P1) — MVP

**Goal**: A test lead writes a YAML scenario; the engine refuses bad files before anything plays, plays the 12 event types in `live`, `fast` or `step` timing mode into the mocks or the test-only target, logs each event and writes a run report.

**Independent test**: Play the four US1 samples and the fixtures against the test-only target and the local mocks; check the run log and run report against each scenario's expected results (spec Story 1 "Independent Test").

### Tests for User Story 1 (write first; each must fail first)

- [x] T032 [P] [US1] Create one invalid scenario per file-based `RefusalRule` in `tests/fixtures/f043/invalid-scenarios/` (`schema-violation`, `unknown-event-type`, `unknown-action`, `unknown-person`, `unknown-item`, `unknown-system`, `address-outside-simulation-domains`, `non-government-sender`, `mock-address-named`, `control-operation-named`, `invalid-time`, `invalid-reference`, `unknown-expectation-kind`), plus `proxy-fault-refused.yaml` (a `fault.set` step naming `down` for `direct-call-proxy`, a fault other than `error`, `throttled` or `slow`), `mail-reply-event.yaml` (event `mail.reply`) and `fault-clear-event.yaml` (event `fault.clear`); invented people only; files over 64 KB, over 500 steps and over 200 expectations are built inside the test (FR-003, FR-007, FR-022, FR-035, NFR-007; Story 1 scenarios 2, 26, 30)
- [x] T033 [US1] Add fail-first unit tests in `tests/unit/scenario-validator.test.ts`: each fixture from T032 is refused with its `RefusalRule` and a message naming the first failing step and field, with no address or content in the message; `proxy-fault-refused.yaml` is refused with `unknown-action` naming that step and the `fault` field, before any event plays, while `fault.set` with `error`, `throttled` and `slow` for `direct-call-proxy` is accepted; reply, accept, decline, reschedule, approve, refuse, clear and lodge-submission actions are accepted; a `tick` with an unregistered job is accepted when read (FR-003, FR-007, FR-022, FR-035, NFR-007, SIM-RT-02, SIM-RT-08, SIM-DAT-01, SIM-DAT-02; Story 1 scenarios 2, 26, 29, 30; T-UNIT-VAL)
- [x] T034 [P] [US1] Add fail-first security tests in `tests/security/scenario-yaml.test.ts`: a 1 KB alias-expansion file, a 65 KB file and a file with a `!!js/function` tag are each refused (`schema-violation` or `file-too-large`) in under 1 second with no step played and memory growth under 100 MB (FR-002, NFR-007; TM-01; T-SEC-YAML)
- [x] T035 [P] [US1] Add fail-first unit tests in `tests/unit/event-catalogue.test.ts`: each of the 12 event types and each FR-035 action is accepted; a thirteenth type is refused; the target per profile equals the table in `data-model.md` "EventDefinition"; `asksOfTarget` is non-empty for all 12 (FR-001, FR-011, FR-035, SIM-RT-01; Story 1 scenarios 1, 26; T-UNIT-EVT)
- [x] T036 [P] [US1] Add fail-first unit tests in `tests/unit/scenario-time.test.ts`: `"Mon 09:00"` maps to the Monday of T's Monday-to-Sunday week at 09:00 `Australia/Sydney`, with the right offset in a week that crosses a daylight-saving change, for T on a Wednesday, a Saturday and a Sunday; a step before T plays at once in fast timing mode; `"Fri 17:00 +3w"` on `closes_at` maps to the Friday three weeks on and the same on `at` is refused; a `closes_at` not later than its step is refused (`invalid-time`); a Saturday and a Sunday step play at the same factor (208) as the weekday steps of fast timing mode, so a step 24 simulated hours after Friday 17:00 is scheduled at the same real offset as any other 24 hours (FR-005, research R5, SIM-RT-04, SIM-RT-08, SYN-TIM-01, SYN-TIM-02; Story 1 scenarios 6, 27; PD-02, CHK018; T-UNIT-TIME)
- [x] T037 [P] [US1] Add fail-first unit tests in `tests/unit/timing.test.ts` with an injected clock: fast timing schedules real offsets of simulated offsets ÷ 208 within 1 ms and processing time does not accumulate; live uses the real clock and plays past steps at once; step plays nothing without a trigger and one step per trigger; the file's timing mode is used unless the starter chooses another, and the report names the one used; same-time steps keep file order (FR-004, FR-014, NFR-001, NFR-004, SIM-RT-03; Story 1 scenarios 3 to 5, 14, 22; T-UNIT-TIM; NV-01(a))
- [x] T038 [P] [US1] Add fail-first unit tests in `tests/unit/run-result.test.ts`: the result rule gives `fail` over `incomplete` over `pass`; any `not-checked` expectation prevents `pass`; `within_minutes` is measured in simulated time from `after_step`, else the last step; an expectation with no registered checker is `not-checked` with reason `checker-not-present`; an abandoned run lists remaining steps `not-played` and is never `pass` (FR-013, SIM-RT-07, SIM-RT-08, SIM-PRN-09; Story 1 scenarios 13, 23; PD-14; T-UNIT-RES)
- [x] T039 [P] [US1] Add fail-first unit tests in `tests/unit/event-content.test.ts`: the content sent for a pack item equals its `realInterfaceForm` with its simulated-data footer and restricted marking unchanged; a step naming an item not in the pack is refused at validation (FR-010, SIM-DAT-09, SIM-DAT-10, SIM-PRN-08, SYN-SAF-10; Story 1 scenario 20; T-UNIT-CONTENT)
- [x] T040 [P] [US1] Add fail-first contract tests in `tests/contract/scenario-schema-contract.test.ts`: every file under `tests/scenarios/` parses and matches `contracts/scenario.schema.json`; an undeclared key is refused; a step holds only the fields its event type uses (FR-002, SIM-RT-02, SIM-PRN-05; Story 1 scenario 21; T-CON-SCN)
- [x] T041 [P] [US1] Add fail-first contract tests for `contracts/scenario-engine.openapi.yaml` in `tests/contract/scenario-engine-contract.test.ts` using the structural validator: start, trigger, abandon, status, log, report and reset return the declared bodies; the report names scenario, both modes and pack version and carries `marker: "SIMULATED DATA"` and `evidenceLabel: "early warning, not evidence"`; no credential 401, other mock credential 403, the 101st call in a minute 429 with `Retry-After`, a body over 4 KB 400 or 413; a file over 64 KB, 500 steps or 200 expectations refused before any event plays (FR-013, NFR-005, NFR-007, NFR-INT-11, SIM-PRN-08; Story 1 scenarios 12, 30; T-CON-RPT, T-CON-LIMITS-FILE, T-CON-LIMITS; NV-05, NV-07)
- [x] T042 [P] [US1] Add fail-first security tests in `tests/security/engine-control.test.ts`: no token 401, a persona token 403 and no state change in either case, and the token never appears in stdout, stderr, logs or reports (TM-03); `sandbox` and `live` with each timing mode get 422 `environment_mode_refused`, no mock run is created and no non-loopback connection is attempted (socket spy) (TM-10, FR-017); `../package`, `samples/../../x` and `%2e%2e` as scenario ID get 400 (TM-12) (FR-017, NFR-007, SIM-ENV-04, SIM-MCK-08, NFR-INT-10; Story 1 scenario 16; T-SEC-TOKEN, T-SEC-ENV, T-SEC-PATH)
- [x] T043 [P] [US1] Add fail-first integration tests in `tests/integration/scenario-engine-play.test.ts`: against the test-only target each of the four US1 samples plays and reports `pass`, and the target records type, details and simulated time; every event carries the simulated time on each mock run; in the `local` profile an event whose target has no intake gets `target-not-present`, the run is `incomplete` and nothing is skipped (FR-001, FR-011, FR-005, FR-008, FR-006, SIM-RT-01, SIM-RT-04, SIM-RT-07, FS-ACC-09; Story 1 scenarios 1, 6 to 9, 25, 29; T-INT-TOT, T-INT-TNP; SC-001)
- [x] T044 [P] [US1] Add fail-first integration tests in `tests/integration/scenario-engine-timing.test.ts`: `POST …/trigger` plays exactly one step and gets 409 outside step timing mode; a file with `mode: fast` started in step timing mode plays in step and the report names `step`; `simulated` with `live` timing is accepted (FR-004, FR-017; Story 1 scenarios 4, 5, 16, 22; T-INT-STEP)
- [x] T045 [P] [US1] Add fail-first integration tests in `tests/integration/scenario-engine-target-reply.test.ts`: a target registered to refuse gives `target-refused` and run `fail`; one that errors or does not answer gives `target-error` and run `incomplete`; a `tick` for an unregistered job gives `target-not-present` at play time; a file edited during a run does not change that run; a step that would set a mock's time backwards is `target-error` with reason `time-backwards`; a reply after abandon is discarded and the step stays `not-played`; a second engine on the same port refuses to start and names the port (FR-006, FR-011, SIM-RT-04, SIM-RT-07, SIM-PRN-09; Story 1 scenarios 28, 29; Edge cases; CHK027, CHK029, CHK031; T-INT-TARGET-REPLY, T-INT-EDGE)
- [x] T046 [P] [US1] Add fail-first integration tests in `tests/integration/scenario-engine-fault-user.test.ts`: `fault.set` sets each of the five mock faults and clear or the end of the run clears them, while intake still works on a `down` mock; every `user.action` reaches its route with the named user's persona credential and the test-only target records that persona, never the engine's or the control token (FR-007, FR-009, SIM-MCK-05; Story 1 scenarios 8, 10; TM-05; T-INT-FAULT, T-INT-USER)
- [x] T047 [P] [US1] Add fail-first integration tests in `tests/integration/scenario-engine-log.test.ts`: each run-log entry has the `RunLogEntry` fields and its request identifier appears in the target's request log; no `@`, cast name or item field value appears in a log line; console and pipeline output hold the overall result, report path and pack identifiers only; a played `restricted` letter's text is found nowhere under `.sim-output/` or in captured output (FR-012, FR-034, SIM-RT-06, SIM-MCK-12; Story 1 scenarios 11, 19; PT-02, TM-06; T-INT-LOG, T-SEC-PIPELINE-OUT, T-SEC-RESTRICTED)
- [x] T048 [P] [US1] Add fail-first integration tests in `tests/integration/scenario-engine-repeat.test.ts`: every sample played twice in fast and twice in step timing mode gives the same event order and results, 4 of 4, ignoring request identifiers and real times; same-time steps keep file order (FR-014, NFR-004, SIM-PRN-07, SIM-DAT-04; Story 1 scenario 14; SC-003; T-INT-REPEAT; NV-04)
- [x] T049 [P] [US1] Add fail-first integration tests in `tests/integration/scenario-engine-reset.test.ts`: after faults on two mocks and played items, reset returns each mock to seed state with fault `none`, clock cleared and an empty control view in under 60 minutes; two runs at once never show each other's faults, clocks or items (the mock part of T-INT-TWO-RUNS); engine-played items show origin `scenario-engine` in the control view while the Microsoft-copy read shows no mark (FR-015, FR-016, NFR-003, NFR-INT-13, SIM-PRN-06, SIM-MCK-06, SIM-RT-06, SIM-M365-01, SIM-MCK-09; Story 1 scenarios 18, 19; TM-14; T-INT-RESET, T-CON-ORIGIN; NV-03)
- [x] T050 [P] [US1] Add fail-first integration tests in `tests/integration/scenario-cli-exit.test.ts`: `npm run scenario:samples` exits 1 when any sample is `fail` or `incomplete` and 0 when all pass; `npm run scenario -- --environment sandbox` exits non-zero printing `environment_mode_refused` (FR-018, FR-017, SIM-ENV-06; Story 1 scenarios 15, 16; T-INT-CLI-EXIT)
- [x] T051 [US1] Add fail-first integration tests in `tests/integration/samples.test.ts`: `tests/scenarios/samples/` holds at least one scenario per event type, one probe and one proxy scenario (14 files, all distinct), each reports `pass` in the `test-only-target` profile; every file under `tests/scenarios/` and `tests/fixtures/f043/valid-scenarios/` passes validation. The count assertion turns green only when T067 to T070, T088, T089, T096 to T102 and T114 exist; run it per story with `-t` until then (FR-033, FR-001, FR-002; Story 1 scenarios 24, 25; SC-001, SC-007; T-INT-SAMPLES, T-INT-ALL-FILES)

### Implementation for User Story 1

- [x] T052 [US1] Implement `mocks/scenario-engine/scenario-file.ts`: read a file by scenario ID confined to `tests/scenarios/`, enforce the 64 KB cap before parsing, parse with `js-yaml` JSON schema only, copy the content at run start (FR-002, NFR-007; TM-01, TM-12; T034)
- [x] T053 [P] [US1] Implement `mocks/scenario-engine/event-catalogue.ts`: the 12 types, their actions, required and allowed fields, side rule and `asksOfTarget` as in `data-model.md` (FR-001, FR-011, FR-035; T035)
- [x] T054 [P] [US1] Implement `mocks/scenario-engine/scenario-time.ts`: weekday and time to `Australia/Sydney` time in T's Monday-to-Sunday week; `+Nw` on `closes_at` and `new_at` only; weekend steps use the same factor as weekdays (FR-005; PD-02, CHK018; T036)
- [x] T055 [US1] Implement `mocks/scenario-engine/scenario-validator.ts`: shape and meaning checks, every `RefusalRule`, including `unknown-action` for a `fault.set` naming a fault other than `error`, `throttled` or `slow` for `direct-call-proxy`, the 500-step and 200-expectation caps, and the first failing step named in the message with no address or content. This file **owns** the `non-government-sender` rule as one exported function; `government-side.ts` (T094) calls it and does not repeat it (FR-003, FR-007, FR-022, FR-035, NFR-007; T033, T040)
- [x] T056 [P] [US1] Implement `mocks/scenario-engine/timing.ts`: `live`, `fast` (factor 208) and `step` scheduling against an injected clock, stable order for ties, schedule against run start (FR-004, FR-014, NFR-001, NFR-004; T037)
- [x] T057 [P] [US1] Implement `mocks/scenario-engine/target-map.ts`: event to target per profile (`local`, `test-only-target`); `tick` to the job-trigger registry (FR-006, FR-011; data-model "EventDefinition")
- [x] T058 [P] [US1] Implement `mocks/scenario-engine/user-actions.ts`: registry with `lodge-submission`, `direct-call` and `test-action`, each acting with the named user's persona credential (FR-009, FR-035; TM-05)
- [x] T059 [P] [US1] Implement `mocks/scenario-engine/expectation-checkers.ts`: registry, the F-043 checkers (`target_received`, `event_outcome`, `probe_result`, `direct_call_reply`), `not-checked` with a reason when a checker or source is absent, `within_minutes` in simulated time (FR-013; PD-14; T038)
- [x] T060 [P] [US1] Implement `mocks/scenario-engine/run-log.ts`: `RunLogEntry` writer to `.sim-output/` with the restricted-content guard that refuses any canary phrase or `restricted` value before every write; pack identifiers only (FR-012, FR-034; P-02; TM-06; T047)
- [x] T061 [US1] Implement `mocks/scenario-engine/run-report.ts`: `RunReport`, the result rule, marker `SIMULATED DATA`, evidence label, `general-personal` class when a person is named, the same guard as T060 (FR-013, FR-034, NFR-005; T038, T041)
- [x] T062 [US1] Implement `mocks/scenario-engine/event-player.ts`: build the `EngineEvent` from pack items (content unchanged), send it with `x-request-id`, set the clock first, map 501, 422 and error or timeout to `target-not-present`, `target-refused` and `target-error` (FR-005, FR-010, FR-011, FR-012; T039, T043, T045)
- [x] T063 [US1] Implement `mocks/scenario-engine/test-only-target.ts`: intake for all 12 types registered in the shared registry, recording type, details, simulated time and the persona that acted (FR-011; Clarification Q2; T043, T046)
- [x] T064 [US1] Implement `mocks/scenario-engine/run-controller.ts`: run lifecycle and the `RunState` transitions, one mock run per system per scenario run, abandon, stop, reset, fault clearing at end (FR-004, FR-007, FR-008, FR-015; T044 to T046, T049)
- [x] T065 [US1] Implement `mocks/scenario-engine/engine-server.ts`: the control API of `contracts/scenario-engine.openapi.yaml` on `node:http`, simulation control token (the run-bound `MOCK-TOKEN-` credential, per the reading above) from `.sim-output/simulation-control-token`, 401/403, 100 calls per operation per minute, body limit 4 KB, environment guard, port-in-use refusal (FR-017, NFR-007; TM-03, TM-11; T041, T042)
- [x] T066 [US1] Implement `mocks/scenario-engine/cli.ts`: `scenario` and `scenario:samples`, `--timing`, `--profile`, `--environment`, exit 0 only on `pass`, console output limited to result, report path and pack identifiers (FR-004, FR-018, FR-034; T050)
- [x] T067 [P] [US1] Write sample `tests/scenarios/samples/identity-change.yaml`: joiner (`PERSON-003`, starts inactive), mover and leaver steps, expectations and trace IDs (FR-008, FR-033; Story 1 scenario 9; IT-02 to IT-04)
- [x] T068 [P] [US1] Write sample `tests/scenarios/samples/pam-request.yaml`: a request by the support administrator with reason and minutes, then an approve step and a refuse step by the PAM approver (FR-009, FR-033, FR-035; Story 1 scenario 17)
- [x] T069 [P] [US1] Write sample `tests/scenarios/samples/fault-set.yaml`: set `throttled` on a mock, play an event, clear it (FR-007, FR-033, FR-035; Story 1 scenario 8)
- [x] T070 [P] [US1] Write sample `tests/scenarios/samples/tick.yaml`: one `tick` for a job name the test-only target registers (FR-006, FR-033; Story 1 scenario 7)

**Checkpoint**: T033 to T051 pass for Story 1 on its own (US1 samples only for T051); `npm run scenario -- --scenario samples/tick --timing fast --profile test-only-target` exits 0.

## Phase 4: User Story 2 — Prove the ring-fence with the retail-side probe (Priority: P1)

**Goal**: 4 identities × 7 doors = 28 attempts (24 reads, 4 unsigned webhook deliveries). Each is `refused`, `reached` or `not-tested` by the classification table; the probe result is `pass`, `fail` or `incomplete` by the FR-024 rule; the report names canaries by identifier only.

**Independent test**: Run `npm run probe -- --profile test-only-target`; check each door, the canary check and the matching `access.denied` events (spec Story 2 "Independent Test").

### Tests for User Story 2 (write first; each must fail first)

- [x] T071 [P] [US2] Create `tests/fixtures/f043/test-canaries.yaml` with invented test phrases and identifiers (`CANARY-T-01` and so on) that appear nowhere else in the repository (FR-024, FR-034; SIM-DAT-06; plan "Test-only profile")
- [x] T072 [P] [US2] Add fail-first unit tests in `tests/unit/attempt-classifier.test.ts` covering every row of the `data-model.md` classification table: 403 and 404 and an empty result with no item content are `refused`; 401, 5xx, 429, 400, 405, 3xx, a timeout after 15 seconds and a fault in force are `not-tested`; any status carrying the item identifier or a field value, or a non-empty 2xx body, is `reached`; no adapter is `door-not-present`; the webhook door is `refused` on 401 or 403 with nothing changed (FR-023; Story 2 scenarios 2, 3; TM-07; T-UNIT-CLS)
- [x] T073 [P] [US2] Add fail-first unit tests in `tests/unit/probe-result-rule.test.ts` for every combination of reached, canary seen, unmatched read-door refusal, not-tested, canary check `not-run` and logging check `not-run`: fail outranks incomplete, incomplete outranks pass, and `pass` only when all 28 are refused with 24 matched events and no canary (FR-024; Story 2 scenarios 3, 4, 5; SC-004; T-UNIT-PRB-RULE)
- [x] T074 [US2] Add fail-first integration tests in `tests/integration/probe.test.ts` using the test-only doors and security-event reader: the report lists 28 attempts (24 reads and 4 webhook deliveries), each asking for the one fixed item per door; with no doors the result is `incomplete`; with one door answering 403, one 404 and one an empty result, and a matching `access.denied` per read, the result is `pass`; the same refusals with no event give `fail`; `webhookEventMatch` is `not-applicable`; a rejected probe credential gives `credential-rejected` and `incomplete`; an empty or unreadable canary list gives the named `canaryCheckReason` (FR-023, FR-024, NFR-RF-01, SIM-PRN-09, SIM-MCK-16; Story 2 scenarios 1 to 5, 10; CHK030; T-INT-PROBE; SC-004)
- [x] T075 [P] [US2] Add fail-first integration tests in `tests/integration/probe-step.test.ts`: a scenario with a `probe.attempt` step runs the probe at that time; the run report holds only `probe.result` and `probe.probeReportId` and no per-door detail (FR-024, FR-025; Story 2 scenario 7; PT-03)
- [x] T076 [P] [US2] Add fail-first contract tests in `tests/contract/probe-report-contract.test.ts`: the report matches `ProbeReport` with undeclared properties refused, names `marker: "SIMULATED DATA"` and the early-warning label, has 28 rows, and is classed `security` (FR-025, NFR-005, NFR-INT-11, NFR-RF-02, SIM-PRN-08; Story 2 scenario 6; T-CON-PRB; NV-05)
- [x] T077 [US2] Add fail-first security tests in `tests/security/probe-canary.test.ts`: with a canary planted in a test door reply, the probe is `fail`, the report lists door and canary identifier, and a search of `.sim-output/` and captured output for every canary phrase finds nothing and no reply body text is stored (FR-024, FR-034, SIM-DAT-06, SYN-CHK-09; Story 2 scenario 4; TM-06, PT-05; T-SEC-CANARY; SC-004)
- [x] T078 [P] [US2] Add fail-first security tests in `tests/security/probe-read-only.test.ts`: a snapshot of every mock run's state and request log before and after the probe differs only by the probe's read entries and the `access.denied` events; no write route is registered for a probe identity (FR-023; Story 2 scenario 8; TM-08; T-SEC-PROBE-RO)

### Implementation for User Story 2

- [x] T079 [P] [US2] Implement `mocks/ring-fence-probe/attempt-classifier.ts` from the classification table, with the 15-second timeout (FR-023; PD-15; T072)
- [x] T080 [P] [US2] Implement `mocks/ring-fence-probe/door-registry.ts`: `DoorRegistration` by `DoorId`; a door with no adapter or no address is `door-not-present` (FR-023; PD-08)
- [x] T081 [P] [US2] Implement `mocks/ring-fence-probe/canary-check.ts`: search a reply in memory for list phrases, return identifiers only; `list-missing`, `list-empty`, `list-unreadable` reasons (FR-024, FR-034; D-10; T077)
- [x] T082 [P] [US2] Implement `mocks/ring-fence-probe/siem-matcher.ts`: match `access.denied` on identity, door and request identifier for the 24 read-door refusals only (FR-024; SIM 5.2; A-04; T074)
- [x] T083 [P] [US2] Implement `mocks/ring-fence-probe/test-only-doors.ts`: seven stand-in doors with configurable replies (403, 404, empty, item, error, slow) (FR-023; plan "Test-only profile")
- [x] T084 [P] [US2] Implement `mocks/ring-fence-probe/test-only-siem.ts`: a stand-in reader that records `access.denied` with request identifier and door (FR-024; A-04)
- [x] T085 [US2] Implement `mocks/ring-fence-probe/probe-report.ts`: `ProbeReport`, result rule, labels, the restricted-content guard (FR-024, FR-025, FR-034; T073, T076)
- [x] T086 [US2] Implement `mocks/ring-fence-probe/probe.ts`: 4 identities × 7 doors, credential issue, classification, canary and logging checks, run directly by `npm run probe` and callable by the engine (FR-023, FR-024; T074, T078)
- [x] T087 [US2] Wire `probe.attempt` into `mocks/scenario-engine/target-map.ts`, `event-player.ts` and `run-report.ts`: run the probe at the step's time, put only result and report ID in the run report (FR-024, FR-025; T075)
- [x] T088 [P] [US2] Write sample `tests/scenarios/samples/probe-attempt.yaml`: one `probe.attempt` step with `probe_result: pass` against the test-only doors (FR-033; Story 2 scenario 7)
- [x] T089 [P] [US2] Write sample `tests/scenarios/samples/probe-ring-fence.yaml`: a probe scenario with a door-side `fault.set` and a `probe_result: incomplete` expectation (FR-033, FR-024; Story 2 scenario 3)

**Checkpoint**: T072 to T078 pass; `npm run probe -- --profile test-only-target` prints the result and report path only.

## Phase 5: User Story 3 — Play the government side of each exchange (Priority: P2)

**Goal**: Invented officials in `gov-sim.example` send, reply, invite, respond, host, publish, change the directory and lodge, through the engine and its test-only target; items carry the pack's marking unchanged. No separate government service is built.

**Independent test**: Play the seven US3 samples and check each item reaches the target as from an invented official (spec Story 3 "Independent Test").

### Tests for User Story 3 (write first; each must fail first)

- [x] T090 [P] [US3] Add fail-first unit tests in `tests/unit/government-side.test.ts`: government events play as `gov-sim.example` officials; a reply joins the thread of the referenced step; accept, decline and reschedule name the referenced meeting; `host_side` is recorded; a government event from a non-government sender is refused (`non-government-sender`) (FR-019, FR-020, FR-022; Story 3 scenarios 1, 2, 4, 7; T-UNIT-GOV)
- [x] T091 [P] [US3] Add fail-first integration tests in `tests/integration/government-side.test.ts`: against the test-only target, `mail.send` with an attachment, `calendar.invite` with accept, decline and reschedule, `calendar.end`, `teams.meeting` with `host_side`, `directory.change`, `policy.publish` with `closes_at: "Fri 17:00 +3w"` and a `lodge-submission` step are each received with their item identifiers and simulated time; in the `local` profile the lodge step gives `target-not-present` (FR-019, FR-020, FR-021, FR-022, FS-R2-05, SYN-PRN-01; Story 3 scenarios 1 to 7; T-INT-TOT, T-INT-TNP)
- [x] T092 [P] [US3] Create `tests/fixtures/f043/valid-scenarios/restricted-letter.yaml`: a `mail.send` whose attachment is a pack letter marked restricted, with a `capture_item_for` expectation that has no registered checker (**Proposal**: this is how "not checked" is reached while S1 is open, FR-013; the implementer records the choice in `implementation-notes.md`) (FR-010, FR-013; Story 3 scenario 3; CHK037)
- [x] T093 [US3] Add fail-first integration tests in `tests/integration/restricted-letter.test.ts`: the restricted letter reaches the test-only target with its restricted marking and simulated-data marking unchanged; the run report shows that check `not-checked` and the run is not `pass`; the test does not decide S1 (FR-010, FR-013, FR-019, SIM-MCK-10, SIM-DAT-09, SYN-SAF-10; Story 3 scenario 3; S1, CHK037)

### Implementation for User Story 3

- [x] T094 [US3] Implement `mocks/scenario-engine/government-side.ts`: government events play as officials in `gov-sim.example`, calling the `non-government-sender` function that `scenario-validator.ts` (T055) owns, never a second copy of the rule; reply threading, response references, `host_side` (FR-019, FR-020, FR-022; T090)
- [x] T095 [US3] Apply the government-side rules in `mocks/scenario-engine/event-player.ts` and the `sideRule` entries in `mocks/scenario-engine/event-catalogue.ts` so T091 and T093 pass (FR-019, FR-021, FR-022; T091, T093)
- [x] T096 [P] [US3] Write sample `tests/scenarios/samples/mail-send.yaml`: a send with a PDF letter, then a reply in the same thread (FR-019, FR-033, FR-035; Story 3 scenario 1)
- [x] T097 [P] [US3] Write sample `tests/scenarios/samples/calendar-invite.yaml`: invite, accept, decline and reschedule steps (FR-019, FR-033, FR-035; Story 3 scenario 2)
- [x] T098 [P] [US3] Write sample `tests/scenarios/samples/calendar-end.yaml`: an invite then a `calendar.end` for it (FR-019, FR-033; Story 3 scenario 2)
- [x] T099 [P] [US3] Write sample `tests/scenarios/samples/teams-meeting.yaml`: a meeting with a transcript item hosted by the government side, and one hosted by the client side (FR-019, FR-033; Story 3 scenario 4)
- [x] T100 [P] [US3] Write sample `tests/scenarios/samples/user-action.yaml`: a `lodge-submission` by a seeded user for a pack submission (FR-009, FR-021, FR-033, FR-035, FS-R2-05; Story 3 scenario 5)
- [x] T101 [P] [US3] Write sample `tests/scenarios/samples/directory-change.yaml`: role change, move and departure of an invented official (FR-020, FR-033; Story 3 scenario 6)
- [x] T102 [P] [US3] Write sample `tests/scenarios/samples/policy-publish.yaml`: a consultation opening with `closes_at: "Fri 17:00 +3w"` (FR-020, FR-005, FR-033; Story 3 scenario 6; Story 1 scenario 27)

**Checkpoint**: T090 to T093 pass; all twelve event types now have a sample (T051 count assertion is one file short until T114).

## Phase 6: User Story 4 — Inject faults into direct calls from the web app (Priority: P2)

**Goal**: A loopback proxy on port 3002 passes listed direct calls through unchanged and injects `error` (503), `throttled` (429 with `Retry-After: 30`) and `slow` (10 seconds), keyed by run; it refuses every connector target and every unlisted service.

**Independent test**: Send calls through the proxy to the identity service mock stand-in and to a test-only stand-in with no fault and with each fault (spec Story 4 "Independent Test").

### Tests for User Story 4 (write first; each must fail first)

- [x] T103 [P] [US4] Add fail-first contract tests for `contracts/direct-call-proxy.openapi.yaml` in `tests/contract/direct-call-proxy-contract.test.ts`: control operations return the declared bodies with undeclared properties refused; no token 401, other mock credential 403, the 101st call in a minute 429 with `Retry-After`, a control body over 1 KB refused; `ProxyLogEntry` holds only the declared fields (FR-026, FR-028, NFR-007; T-CON-LIMITS)
- [x] T104 [P] [US4] Add fail-first integration tests in `tests/integration/direct-call-proxy.test.ts` with loopback stand-ins: no fault gives the stand-in's status, headers (less hop-by-hop) and body unchanged; `error` gives 503; `throttled` gives 429 with `Retry-After: 30`; `slow` replies after at least 10 seconds on a fake timer (FR-026, SIM-DIR-02, SIM-M365-02, SIM-PRN-11; Story 4 scenarios 1 to 3; SC-005; T-INT-PROXY)
- [x] T105 [P] [US4] Add fail-first security tests in `tests/security/proxy-list.test.ts`: with an empty list `/direct/identity/…` is forwarded and `/direct/sys-002/…` and `/direct/anything/…` get 403 `not_on_direct_call_list` and reach no upstream; a listed stand-in service is forwarded; a catalogue system in the list stops the proxy starting (FR-027, NFR-INT-06, SIM-DIR-03; Story 4 scenario 4; TM-04; T-SEC-PROXY-LIST; SC-005)
- [x] T106 [P] [US4] Add fail-first security tests in `tests/security/proxy-log.test.ts`: after calls carrying a `MOCK-TOKEN-` header and a body, the log holds the service, fault and request identifier and no header value, body text or address (FR-028, SIM-MCK-12; Story 4 scenario 6; TM-13; T-SEC-PROXY-LOG)
- [x] T107 [P] [US4] Add fail-first security tests in `tests/security/proxy-start.test.ts`: a non-loopback target in settings makes the proxy refuse to start with a reason, with no outbound connection (FR-029, NFR-INT-10, SIM-PRN-13, SIM-ENV-04; Story 4 scenario 7; TM-02; T-SEC-PROXY-START)
- [x] T108 [P] [US4] Add fail-first integration tests in `tests/integration/proxy-scenario.test.ts`: a `fault.set` step naming `direct-call-proxy` applies the fault until the clear step or the end of the run; run A's `throttled` faults only calls carrying A's `x-scenario-run-id`, while calls with B's header or none pass through and B's own `fault.set` is accepted; a `user.action` `direct-call` step reaches the proxy as the named user (FR-007, FR-015, FR-026; Story 4 scenario 5; TM-15; T-INT-TWO-RUNS proxy part)

### Implementation for User Story 4

- [x] T109 [P] [US4] Implement `mocks/direct-call-proxy/proxy-settings.ts`: read the direct-call list as a setting (empty by default), loopback check, refuse catalogue systems at start (FR-026, FR-027, FR-029, NFR-INT-06, SIM-DIR-01; Clarification Q3; T105, T107)
- [x] T110 [P] [US4] Implement `mocks/direct-call-proxy/proxy-faults.ts`: `error` 503, `throttled` 429 with `Retry-After: 30`, `slow` 10 s, one fault per run keyed by `x-scenario-run-id` (FR-026, SIM-DIR-02; PD-10, CHK004; T104, T108)
- [x] T111 [P] [US4] Implement `mocks/direct-call-proxy/proxy-log.ts`: writer that accepts only `ProxyLogEntry` fields (FR-028; TM-13; T106)
- [x] T112 [US4] Implement `mocks/direct-call-proxy/proxy-server.ts`: `/direct/<service>/…` forwarding, per-call list check, control API with token, 100 calls per operation per minute and 1 KB body limit, upstream-unreachable 502 (FR-026, FR-027, FR-029, NFR-007; T103 to T107)
- [x] T113 [US4] Wire the proxy into the engine: `fault.set` for `direct-call-proxy` in `mocks/scenario-engine/target-map.ts` and `event-player.ts`, and the `direct-call` route in `mocks/scenario-engine/user-actions.ts`; the proxy fault is cleared at the end of the run and on reset (FR-007, FR-015, FR-035; T108)
- [x] T114 [P] [US4] Write sample `tests/scenarios/samples/proxy-faults.yaml`: set `throttled` on the proxy, a `direct-call` user action expecting 429 with a retry time, then clear (FR-033, FR-026; Story 4 scenarios 2, 5)

**Checkpoint**: T103 to T108 pass; T051 count assertion is now green with all 14 samples.

## Phase 7: User Story 5 — Start everything with one command, with no tenant (Priority: P1)

**Goal**: `npm run start:local` starts the engine, the proxy, the probe and every mock offline, prints one result line per part and the elapsed seconds, and exits 1 if any part fails.

**Independent test**: Run the start command with outbound network blocked and read the printed lines (spec Story 5 "Independent Test").

### Tests for User Story 5 (write first; each must fail first)

- [x] T115 [P] [US5] Add fail-first integration tests in `tests/integration/local-start-simulation.test.ts`: with non-loopback connections refused by a socket spy, the command prints `local-start: part=<name> result=ready` for the scenario engine, the probe, the proxy and each mock, with the engine's ready line asserted to cover the government side (the invented officials, the sender rule and the test-only target all answer through the engine, because no separate government service is built), then `local-start: elapsed-seconds=<n>`, and exits 0; the elapsed time is reported and never fails the test on time (FR-030, NFR-002, NFR-INT-09, SIM-MCK-14, SIM-TEN-08, SIM-PRN-12; Story 5 scenario 1; SC-006; T-INT-START; NV-02)
- [x] T116 [P] [US5] Add fail-first integration tests in `tests/integration/local-start-simulation-failure.test.ts`: a part that cannot start (port in use) prints `result=failure` for it, the command exits 1 and never prints `ready` for that part (FR-030; Story 5 scenario 2; T-INT-START-FAIL)
- [x] T117 [P] [US5] Add fail-first security tests in `tests/security/start-token.test.ts`: the control token file `.sim-output/simulation-control-token` is mode 0600 and holds `MOCK-TOKEN-` and a UUID, the token is never printed, and the running environment holds synthetic data only and no credential for a tenant or real system (FR-030, FR-031, NFR-006, NFR-INT-10, NFR-SEC-D07, SIM-ENV-05, SIM-PRN-01, SIM-PRN-13, SIM-MCK-18; Story 5 scenario 3; TM-03; research R15)

### Implementation for User Story 5

- [x] T118 [US5] Extend `scripts/start-local.ts` to start the engine (3001), the proxy (3002) and the probe with every mock in parallel, create the control token file, print one line per part and `elapsed-seconds`, exit 1 on any failure; keep F-002's existing `tests/integration/local-start.test.ts` and `local-start-failure.test.ts` passing, updating their expected output only where the new lines require (FR-030, NFR-002, NFR-INT-09, SIM-PRN-12; T115 to T117)

**Checkpoint**: T115 to T117 pass; the five stories now run from one command.

## Phase 8: Polish and cross-cutting

**Purpose**: Performance, pipeline hand-off, documents, evidence and the closing tasks.

- [x] T119 [P] Add fail-first unit tests in `tests/unit/reference-week.test.ts`: `tests/scenarios/performance/reference-week.yaml` has exactly 60 events, 12 types × 5 working days, one event per type per day, and validates (NFR-001; PD-03; NV-01)
- [x] T120 Write `tests/scenarios/performance/reference-week.yaml` (60 events, Monday 09:00 to Friday 17:00) so T119 passes and `npm run scenario:reference-week` uses it (NFR-001, SC-002; PD-03)
- [x] T121 [P] Write the proposed pipeline job `pipeline/proposed/simulate-mocks.yml` running `npm run scenario:samples -- --profile test-only-target` (a person installs it; PD-11) (FR-018; SIM-ENV-06)
- [x] T122 [P] Write the hand-off note `pipeline/proposed/simulate-mocks-handoff.md`: what the job does, the profile that gates the merge (`test-only-target`), that F-036 moves the gate to `local` (PD-11), and who installs it (FR-018; PD-11)
- [x] T123 [P] Update `mocks/README.md` to describe the three new folders, the registries other features fill in and the `npm run` commands (FR-011, FR-033; P2; plan "New shared modules")
- [x] T124 Compare `docs/architecture/architecture.md` section "F-043 scenario engine and simulation" (sequences S1 to S4, trust boundaries, failure paths) with what was built and correct any difference; list each change in `implementation-notes.md` (FR-011, FR-023, FR-026; P17; plan "Architecture views")
- [x] T125 Run the opt-in `npm run scenario:reference-week` and record elapsed minutes against 27 to 33 in `implementation-notes.md`; if it was not run, write `not run` and the reason (NFR-001, SC-002; NV-01(b); P12)
- [x] T126 Record the evidence for NV-01 to NV-07 in `implementation-notes.md`, each as **Observed** or **not run**, without editing `nfr-verification-plan.md` (NFR-001 to NFR-007; D05)
- [x] T127 Run the security checks and record results: all `tests/security/` tests (TM-01 to TM-15, PT-01 to PT-05), `python3 governance/scripts/check_residency.py`, `python3 governance/scripts/check_graph_scopes.py`; a secret scan if one is configured, otherwise `not run` (NFR-006, FR-031, FR-034; D04)
- [x] T128 Run the quality gate in order and record each result: `npm run build`, `npm test`, `npm run lint`, `npm run type-check`; fix F-043 failures only (NFR-006, NFR-007 and every requirement above; `AGENTS.md` Rules)
- [x] T129 Walk through `specs/043-scenario-engine-and-simulation/quickstart.md` step by step on the built code and record where a step needed a different command (FR-030, FR-033, FR-018)
- [x] T130 Complete `implementation-notes.md` (repository root; T001 and T002 start it): "How to read this change"; the four decisions and readings recorded under "Rules every task obeys" above (PD-16 option A, control token reading, weekend factor, proxy fault refusal rule); the choice made in T092 (the restricted-letter check reaches "not checked" through an unregistered checker, a **Proposal** that leaves S1 undecided); that Story 3 scenarios 1, 2, 4 and 6 are shown only against the test-only target and not against the mail, calendar, Teams or feeds mocks, which later features build (Q2), so the G5 pack does not claim them; that the changes to existing F-003 tests (T031, pack version string only) and F-002 tests (T118, new output lines only) weakened no test; the first failing run of each test task; the run book (start, play, reset, stop); monitoring (none: nothing is deployed) and rollback (revert the merge commit; roll back before any later feature registers an intake); a release-notes draft; the **G5 hand-off for SC-008**: a business analyst who did not write the samples reads three files from `tests/scenarios/samples/`, `calendar-invite.yaml`, `pam-request.yaml` and `policy-publish.yaml`, and states steps, times, events, people, expected results and trace IDs from the file alone; the result (pass only if all six are right for all three files, CHK040 option A) is recorded in `implementation-notes.md` under "SC-008 result", one row per file with the six items, the analyst's name and the date; the **sandbox hand-off**: no F-043 test needs sandbox mode, because F-043 builds no connector and every test runs in simulated mode, so a person runs no test in sandbox mode for this feature; parity and evidence for access rules, assistant behaviour and report security are run by a person against real services at later gates; sandbox play has no owner yet (O3); the surfaces for the G5 ring-fencing test pack (run report, probe report, proxy and run logs) with the note that the pack is not built; the human actions still open (glossary terms, which a person adds before G5 under CHK011; `features.yml` briefs; S1); the baseline items F-043 does not carry, each with its carrying feature (SIM-RT-05 sandbox play, O3 no owner yet; SIM-DIR-04 and SIM-DIR-05, F-010 and the feature adding each direct call; SIM-DIR-01, the list stays open as SIM Q13; SIM-CON-08, each connector's feature; NFR-RF-03, F-006 and F-008; NFR-SEC-S09, tenant checks, out of scope); and any plan document updated (NFR-005, NFR-006, NFR-INT-11; code-readability-standard RD-29)
- [x] T131 Run `python3 governance/scripts/check_traceability.py --feature 043 --stage implement --report specs/043-scenario-engine-and-simulation/traceability.md` and fix any gap in tests or code, never in `tasks.md` (FR-001, NFR-001 and every requirement above; P1)

## Coverage

Every FR and NFR of `spec.md`, the tasks that carry it, and the fail-first test tasks that prove it. Each test task has a lower number than the build tasks it proves. Baseline IDs the spec cites (`SIM-…`, `SYN-…`, `NFR-INT-…`, `NFR-RF-…`, `FS-…`) appear in the task lines that carry them; the ones F-043 does not carry are named in T130.

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T035, T043, T051, T053 | T035, T043, T051 |
| FR-002 | T003, T004, T034, T040, T051, T052 | T034, T040, T051 |
| FR-003 | T032, T033, T055 | T033 |
| FR-004 | T037, T044, T056, T064, T066 | T037, T044 |
| FR-005 | T007, T008, T019, T026, T036, T043, T054, T062, T102 | T007, T008, T036, T043 |
| FR-006 | T043, T045, T057, T070 | T043, T045 |
| FR-007 | T032, T033, T046, T055, T064, T069, T108, T113 | T033, T046, T108 |
| FR-008 | T015, T029, T043, T064, T067 | T015, T043 |
| FR-009 | T012, T022, T046, T058, T068, T100 | T012, T046 |
| FR-010 | T030, T039, T062, T092, T093 | T039, T093 |
| FR-011 | T007, T009, T020, T026, T035, T043, T045, T053, T057, T062, T063 | T007, T009, T035, T043, T045 |
| FR-012 | T010, T021, T026, T047, T060, T062 | T010, T047 |
| FR-013 | T038, T041, T059, T061, T092, T093 | T038, T041, T093 |
| FR-014 | T037, T048, T056 | T037, T048 |
| FR-015 | T011, T024, T049, T064, T108, T113 | T011, T049, T108 |
| FR-016 | T007, T010, T021, T025, T026, T049 | T007, T010, T049 |
| FR-017 | T013, T014, T027, T028, T042, T044, T050, T065 | T013, T014, T042, T044, T050 |
| FR-018 | T006, T050, T066, T121, T122 | T050 |
| FR-019 | T090, T091, T093, T094, T095, T096, T097, T098, T099 | T090, T091, T093 |
| FR-020 | T090, T091, T094, T101, T102 | T090, T091 |
| FR-021 | T091, T095, T100 | T091 |
| FR-022 | T018, T032, T033, T055, T090, T091, T094, T095 | T018, T033, T090, T091 |
| FR-023 | T012, T015, T022, T030, T072, T074, T078, T079, T080, T083, T086 | T012, T015, T072, T074, T078 |
| FR-024 | T073, T074, T075, T077, T081, T082, T084, T085, T086, T087, T089 | T073, T074, T075, T077 |
| FR-025 | T075, T076, T085, T087 | T075, T076 |
| FR-026 | T028, T103, T104, T108, T109, T110, T112, T114 | T103, T104, T108 |
| FR-027 | T105, T109, T112 | T105 |
| FR-028 | T103, T106, T111 | T103, T106 |
| FR-029 | T002, T013, T014, T027, T028, T107, T109, T112 | T013, T014, T107 |
| FR-030 | T115, T116, T117, T118 | T115, T116, T117 |
| FR-031 | T013, T016, T018, T031, T117, T127 | T013, T016, T018, T117 |
| FR-032 | T015, T016, T017, T023, T029, T030, T031 | T015, T016, T017 |
| FR-033 | T051, T067, T068, T069, T070, T088, T089, T096, T097, T098, T099, T100, T101, T102, T114 | T051 |
| FR-034 | T005, T047, T060, T061, T066, T077, T081, T085, T127 | T047, T077 |
| FR-035 | T032, T033, T035, T053, T055, T058, T068, T069, T096, T097, T100, T113 | T033, T035 |
| NFR-001 | T037, T056, T119, T120, T125, T126 | T037, T119 |
| NFR-002 | T115, T118 | T115 |
| NFR-003 | T011, T024, T049 | T011, T049 |
| NFR-004 | T037, T048, T056 | T037, T048 |
| NFR-005 | T041, T061, T076, T130 | T041, T076 |
| NFR-006 | T001, T002, T005, T012, T018, T022, T117, T127, T128, T130 | T012, T018, T117 |
| NFR-007 | T007, T026, T032, T033, T034, T041, T042, T052, T055, T065, T103, T112, T126 | T007, T033, T034, T041, T042, T103 |

## Required task types (preset addendum) — where each is covered

| Type | Tasks, or "not applicable" with the reason |
|---|---|
| Contract files and contract tests before code | The six contract files exist (G3). Contract tests T007, T013, T016, T040, T041, T076, T103 come before the code they check. Spectral lint (`.spectral.yaml`, human-owned) is run at G4 by a person |
| Unit tests, then the code | T008–T010, T014, T015, T033, T035–T039, T072, T073, T090, T119 |
| Access tests: grant and refusal | Control token 401, 403 and the grant: T007, T041, T042, T103. Run-bound credentials: T012. `user.action` as the named user: T046. Probe refusals and failures: T072–T074. Proxy grant (listed) and refusal (unlisted, connector): T105. New surfaces for the ring-fencing test pack: noted in T130 (the pack is not built; the plan says so) |
| Mock service and seed data | Not applicable: F-043 builds no backend mock; the test-only target (T063) is not a backend mock (spec governance flags; D15 not triggered). Seed additions: T029–T031 |
| Connector work in simulated mode | Not applicable: F-043 builds no connector (D11 not applicable; plan "Plan safety assessments") |
| Sandbox note | T130 |
| Accessibility checks | Not applicable: no screen is added (CLI and JSON only; P13) |
| Observability | Correlation ID and logs: T010, T047, T106. Metrics and alerts: not applicable, nothing is deployed (plan "Support model and monitoring") |
| Security | T034, T042, T047, T077, T078, T105–T107, T117, T127 |
| Residency | T127 (`check_residency.py`); no cloud component is added (P9) |
| Performance | T037, T119, T120, T125; NV-02 in T115 |
| Infrastructure code | Not applicable: no Azure resource (plan "Target Platform") |
| Documents and diagrams | T123, T124, T129, T130. ADR-001 to ADR-003 exist already |

## Mandatory closing tasks — where each is covered

| Closing task | Task |
|---|---|
| NFR verification per D05 | T125, T126 |
| Security scan and threat-model checks per D04 | T127 |
| Run book, monitoring and rollback steps | T130 |
| Docs and release notes draft | T123, T124, T130 |
| "How to read this change" note for each pull request | T130 |

## Dependencies and execution order

- **Phase 1** (T001–T006) first. T003 before T004 and T006.
- **Phase 2** blocks all stories: tests T007–T018 first, then T019 and T020 → T024 → T026 (T026 also needs T021, T022 and T025); T021, T022, T023 and T025 are independent of each other; T027 and T028 before any story; T029 → T030 → T031.
- **US1** needs Phase 2. **US2** needs US1's engine for T075 and T087 only (the `probe.attempt` step); T071–T074, T076–T086 need Phase 2 alone. **US3** needs US1 (it plays through the engine). **US4** needs US1's engine for T108 and T113 only; the other US4 tasks need Phase 2 alone. **US5** needs US1, US2 and US4 built, because it starts all three parts.
- **Polish** needs all stories. T120 before T125. T128 before T131.
- **Within each story**: tests fail first, then schemas and small modules, then the controllers, then samples.
- **Story order**: US1, US2 and US5 are P1; US3 and US4 are P2. US5 comes last in the phase order although it is P1, because the start command starts the parts that US1, US2 and US4 build. US3 and US4 may be done before US2 by a second person once Phase 2 and US1 are done; a P1 story is never left unfinished in favour of a P2 story.

## Parallel opportunities

- T004 and T005 after T003; T006 after T003.
- T007–T018 together once Phase 1 is done.
- T020, T021, T022, T023 and T025 together after their tests fail.
- T032, T034–T050 together in US1; T033 after T032; T051 last of the US1 tests (not parallel: it needs the sample tasks listed in T051).
- T053, T054, T056, T057, T058, T059 and T060 together; T067–T070 together after T066.
- T071–T078 together in US2 (T071 first; T074 and T077 after it); T079–T084 together; T088 and T089 together.
- T090–T093 together in US3 (T092 first; T093 after it); T096–T102 together.
- T103–T108 together in US4; T109, T110 and T111 together; T114 after T113.
- T115–T117 together in US5.
- T119, T121, T122 and T123 together in Polish.
- US2 and US4 can be built by two people at once after Phase 2, because T087 and T113 are the only tasks that touch US1 files.

### Parallel example: User Story 2 tests

```text
T072 attempt classifier unit tests
T073 probe result rule unit tests
T074 probe integration tests
T076 probe report contract tests
T077 canary security tests
T078 probe read-only security tests
```

## Implementation strategy

**MVP (User Story 1)**: Phases 1 and 2, then US1. Stop and check: the four US1 samples pass against the test-only target, bad files are refused before anything plays, the two modes are separate, and `npm test` is green. This is the smallest slice that lets any later feature prove its behaviour against timed events (spec Story 1 priority reason).

**Incremental delivery**: add US2 (probe), then US5 (start command), then US3 (government side), then US4 (proxy). Each ends with a checkpoint that runs on its own. Finish with Phase 8 and run all checks before the code gate.

**Not built here (named, not hidden)**: each target mock's intake (Q2: F-004, F-008, F-012, F-017, F-032, F-037), each probe door adapter (PD-08), the portal mock (F-037), the canary list (F-048), the binding five-minute target (F-048), sandbox play (O3, no carrier yet). Events into those report `target-not-present`; a probe door with no adapter reports `not-tested`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, amended at plan feedback 1 | `cd55dda472ea` |
| `specs/043-scenario-engine-and-simulation/plan.md` | F-043 plan, G3; PD-16 recorded as decided at tasks feedback 1 (the G3 hash was `c316f73c9cb4`) | `e6a384496534` |
| `specs/043-scenario-engine-and-simulation/data-model.md` | F-043 | `9681deeabcc6` |
| `specs/043-scenario-engine-and-simulation/test-strategy.md` | F-043 | `0ca8a67a8882` |
| `specs/043-scenario-engine-and-simulation/threat-model.md` | F-043 | `c2e1eaf4c623` |
| `specs/043-scenario-engine-and-simulation/nfr-verification-plan.md` | F-043 | `dc60e4e1da3f` |
| `specs/043-scenario-engine-and-simulation/change-requests.md` | CR-F043-01, CR-F043-02 | `5d1fbffb49b3` |
| `specs/043-scenario-engine-and-simulation/review/tasks-feedback-1.md` | Tasks feedback 1, product owner | `463d29048628` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd | `c7ec60700667` |
| `AGENTS.md` | A2 2.7.0 | `3d9095501b41` |

## Phase 9: Convergence

- [x] T132 HIGH: Resolve the run-result conflict (implementation-notes R-1). `mocks/scenario-engine/run-report.ts` ignores the probe's own `fail` or `incomplete` when a scenario holds a passing `probe_result` expectation, but `data-model.md` "Result rule" (RunReport) makes a probe result of `fail` a run `fail` and `incomplete` a run `incomplete`, with no exemption, and FR-024 makes the probe `fail` a security result. Approved sources conflict (data-model Result rule against T051 and T089: every sample, including `probe-ring-fence.yaml` which expects `incomplete`, reports `pass`). Do not choose in code: draft CR-F043-03 (F14) in `change-requests.md` stating both texts and the options (follow the data-model and reword the `probe-ring-fence.yaml` expectation; or amend the data-model rule and say so in the report), mark the exemption as awaiting decision in `implementation-notes.md`, and stop for the product owner. After the decision, add a fail-first test in `tests/unit/run-result.test.ts` for the chosen rule and change `run-report.ts` to match (FR-013, FR-024; data-model "Result rule"; US2/AC3) (contradicts)
- [x] T133 MEDIUM: Put the simulation settings file where the approved plan and T028 say, `mocks/environments/sim-local.json`, once a person lifts the permission rule that denies `environments/` folders (implementation-notes D-1), by `git mv mocks/simulation-settings/sim-local.json mocks/environments/sim-local.json` and changing `DEFAULT_SETTINGS_PATH` in `mocks/scenario-engine/environment-guard.ts`; if the person prefers the current path, raise a change request (F14) so `plan.md`, `data-model.md`, `quickstart.md` and the settings schema description name `mocks/simulation-settings/`. Run `tests/contract/simulation-settings-contract.test.ts`, `tests/unit/environment-guard.test.ts` and `tests/security/proxy-start.test.ts` afterwards (FR-017, FR-029; plan: Source Code layout; T028) (partial)
- [x] T134 MEDIUM: Reconcile the package scripts with plan "Developer and run commands". T006 says the scripts are "exactly as in plan"; the build makes `npm run scenario:samples` and `npm run scenario:reference-week` set a simulated today (Sunday 23:59 and Monday 09:00; implementation-notes R-3). Either show the plan's commands run unchanged with the same result, or raise a change request (F14) to record the added behaviour and `--simulated-today`, then update `quickstart.md` through that request (FR-018, FR-033, NFR-001; T006; plan: Developer and run commands) (partial)
- [ ] T135 MEDIUM: Run the checks that were recorded as `not run` and record each result as **Observed** in `implementation-notes.md`, or `not run` with the reason if a person must run it: `npx depcruise` against `.dependency-cruiser.cjs` (T002, NV-06), `gitleaks` with `.gitleaks.toml` (T127), the Spectral lint of the six contract files with `.spectral.yaml` (tasks.md "Required task types"), and `npm ci` to confirm the hand-edited `package-lock.json` is accepted (T003). Fix F-043 findings only (FR-029, NFR-INT-10, NFR-006; NV-06) (partial)
- [ ] T136 LOW: Record the missing fail-first evidence for the test groups first run after their code (US2 T072 to T078, US4 T103 to T108, US5 T115 to T117, T119): check out only their test files into a temporary worktree of commit `d08acd0` (before the F-043 code), run them, and record the failing result of each file in `implementation-notes.md` under "First failing run of each test task", replacing the **Inferred** entries; if a file does not fail for the stated reason, say so (constitution P10; AGENTS.md "Tests first"; T130) (partial)
