# Tasks: Background Service and Scheduled Work (F-012)

**Input**: Approved feature documents under `specs/012-background-service-and-scheduled/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`, `test-strategy.md`, `threat-model.md`, `nfr-verification-plan.md`, `quickstart.md`)

**Prerequisites**: G3 valid (checked). Open items that do not block these tasks: DEC-F012-02 (durable adapters, F-011 G3), plan OI-02 (confirm the copied interface, F-036; not the spec's OI-02, which is the `features.yml` note). OI-01 is closed: a person merged the base branch into this feature branch before G4, so SYS-011 lists `general` here, and T008 only confirms that.

**Tests**: Test tasks are included. Every behaviour has a task that writes a failing test, placed before the task that implements it. Each test task says what a caller observes. Test ids `TS-nn` are from `test-strategy.md`.

**Organization**: Grouped by user story. All five stories are P1, so the phases follow **dependency order**, not story number: the seed (US5) comes before the mock and connector (US4), which come before the jobs that call them (US1, US2, US3).

## Task line format

`- [ ] T### [P?] [US#?] Description — path(s) — trace IDs — test: TS-nn`

`[P]` means different files and no dependency on an incomplete task. Task numbers in the "Dependencies" and "Parallel" sections below match this list.

## Rules that apply to every task

- One task per commit, message `T### [FR-###] short summary` (AGENTS.md).
- Follow `governance/standards/code-readability-standard.md`: simple code, glossary names, comments that say why.
- A test must be seen to fail before the code that makes it pass is written.
- No task writes a human-owned file (nothing under `.github/`, `governance/`, `prompts/`, no `AGENTS.md`, `CLAUDE.md`, `.dependency-cruiser.cjs`, `.spectral.yaml`). Where a task needs one changed, it is listed in `implementation-notes.md` for a person (see T094).
- Only existing pinned tools. No new package, service or model (plan "Technical Context").
- Simulated mode only. No tenant, no internet, no deploy, no connector set to `live`. Synthetic data only.
- `tasks.md` is changed only by ticking boxes. Notes go in `specs/012-background-service-and-scheduled/implementation-notes.md`.

## Phase 1: Setup

**Purpose**: Run the contract check first, then check what the existing layout and tooling need.

- [X] T001 Run the contract check on the four contract files: Spectral per `.spectral.yaml` on `specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml` and `power-automate-flows.openapi.yaml` in its default, offline form: parse both YAML files and both JSON Schema files `job-events.schema.json` and `flows-seed.schema.json` with the repository's existing tooling, and record `spectral: not run` with the reason "no download at run time". Nothing is downloaded and no dependency is added. A person or the pipeline runs the full contract check (Spectral per `.spectral.yaml`) before G5. Record every parse result in `specs/012-background-service-and-scheduled/implementation-notes.md`. If a file does not parse, stop and write a G01 stop note; do not edit the contract. — P5, GTE-ARCH-03, FR-011, FR-015 — test: each of the four files parses (exit code recorded); `spectral: not run` recorded
- [X] T002 [P] Read `scripts/check-repository-layout.ts`, `tests/unit/repository-layout.test.ts` and `tests/security/mock-boundary.test.ts`; list in `implementation-notes.md` which new paths they cover (`connectors/power-automate/`, `mocks/flows/`, `contracts/power-automate/`, `contracts/background/`, `tests/stand-ins/`, `tests/support/`, `tests/fixtures/`) and which of them need a change to a human-owned file (for example `.dependency-cruiser.cjs`). Change nothing in a human-owned file. — FR-016, D-Q7, T-13 — test: none (read and record)
- [X] T003 [P] Add the failing test for the contract-shape validator: a reply with an undeclared property is refused, a conforming reply is accepted, and a missing required field is refused, in `tests/unit/contract-shape.test.ts`. — FR-004, FR-015, TS testing approach — test: `tests/unit/contract-shape.test.ts` (fails first)
- [X] T004 Implement the contract-shape validator (undeclared properties refused, following F-002 `validateMockControlResponse`) in `tests/support/contract-shape.ts` so T003 passes. — FR-004, FR-015 — test: T003

**Checkpoint**: Contract check recorded; validator ready for every later contract test.

## Phase 2: Foundational (blocks all user stories)

**Purpose**: Settings, ports, in-memory adapters, the Job interface, the stand-ins and the flows-mock persona that every story uses.

**CRITICAL**: No user-story work starts until this phase passes.

### Tests first

- [X] T005 [P] Add failing settings tests in `tests/unit/background-settings.test.ts`: with no `ENVIRONMENT_PROFILE`, `JOB_TRIGGER_RULE` reads `client`; a profile of `simulation` or the UST pilot with rule `simulation` reads `simulation`; a schedule with `everyMinutes` outside 1 to 10080 is rejected with an explicit error. — FR-002, D-Q2, D-A09, T-01 — test: `tests/unit/background-settings.test.ts`
- [X] T006 [P] Add failing run-history tests in `tests/unit/run-history.test.ts`: an entry built with a `userId`, a token, a contact detail, a hub-user list entry or a refused recipient value is refused; an entry validates against the `RunHistoryEntry` schema of `contracts/job-control.openapi.yaml` with undeclared properties refused; `latestScheduled(jobId)` returns the `startTime` of the newest `startedBy: schedule` entry and nothing when there is none. — FR-004, D-B1, D-B2, T-05, TM P-02 (threat-model privacy threat) — test: `tests/unit/run-history.test.ts`
- [X] T007 [P] Add failing stand-in tests in `tests/unit/stand-ins.test.ts`: the mock-token caller verifier returns a caller kind only for a `MOCK-TOKEN-` token bound to a persona, refuses any other bearer, and reports `kind: mock-token`; the test role check, test elevation, test hub-user list and CON-13 / audit-log double return the values the tests set and record every call. — FR-002, FR-005, FR-007, D-Q7, T-02, T-13 — test: `tests/unit/stand-ins.test.ts`

### Confirm the base branch (OI-01)

- [X] T008 Confirm that a person has already merged the base branch `chore/sdd-factory-setup` into this feature branch: `bdacbb6` is an ancestor of `HEAD` and SYS-011 in `governance/semantics/integration-catalogue.yaml` lists `general`. This task does not rebase and does not edit the catalogue. Then run `npm run generate` and `npm run validate`, and record the result and the base commit in `implementation-notes.md`. If `bdacbb6` is not an ancestor, SYS-011 does not list `general`, or the generator output differs from the committed files in a way tasks T018 to T022 do not expect, stop and write a G01 stop note. — FR-005, FR-017, OI-01, DEC-F012-04, D-Q6 — test: `git merge-base --is-ancestor bdacbb6 HEAD` exit code and `npm run validate` exit code recorded

### Build

- [X] T009 Add the domain types and the `Job` interface with `WorkItem` in `services/background/src/domain/job.ts` and the ten ports in `services/background/src/domain/ports/` (`RunHistoryStore`, `WorkItemStore`, `AuditLog`, `SupportAlertSink`, `HubUserDirectory`, `NotificationSink`, `FlowRunner`, `CallerVerifier`, `ElevationCheck`, `Clock`), one file per port, spelled as in `data-model.md`. `CallerVerifier` identifies itself by a `kind` field (`mock-token` or `real`, `data-model.md` "Caller verifier port"). No HTTP, connector or vendor import in `domain/`. — FR-001, FR-002, D-Q2, D-Q7, BE-03, T-21 — test: T007 (the stand-in verifier reports `kind: mock-token`), T006, T055
- [X] T010 Implement the settings module in `services/background/src/settings.ts` (`ENVIRONMENT_PROFILE`, `JOB_TRIGGER_RULE` defaulting to `client` when no profile is set, `JOB_CONTROL_PORT`, schedules, connector modes) so T005 passes. — FR-002, D-Q2, D-A09, DEC-F012-06 — test: T005
- [X] T011 Implement `services/background/src/domain/run-history.ts` (builds entries, refuses person fields) and the in-memory adapters in `services/background/src/adapters/` (`RunHistoryStore` with `latestScheduled`, `WorkItemStore`, `SupportAlertSink` outbox that dedupes on `alertId`, system `Clock`), so T006 passes. — FR-004, FR-005, FR-006, ADR-003 — test: T006
- [X] T012 [P] Implement the stand-ins in `tests/stand-ins/` (`mock-token-caller-verifier.ts`, `test-role-check.ts`, `test-elevation.ts`, `test-hub-user-list.ts`, `con-13-and-audit-log-double.ts`) and the test-only target limits in `tests/fixtures/con-09-test-limits.json` (time limit below the mock's 10-second slow delay), with synthetic values only, so T007 passes. Nothing under `services/` may import them. — FR-002, FR-007, FR-012, D-Q7, DEC-F012-01, DEC-F012-06, T-13, T-21 — test: T007
- [X] T013 [P] Add the fixture catalogues `tests/fixtures/sys-011-catalogue-with-general.json` and `tests/fixtures/sys-011-catalogue-without-general.json`, differing only in whether SYS-011 lists `general`, for TS-09. — FR-005, FR-008, D-Q6, OI-01 — test: used by T066

**Checkpoint**: Ports, settings, run history and stand-ins pass their unit tests.

## Phase 3: User Story 5 — The flows mock starts from a seed built from the pack (P1)

**Goal**: Content type 26 flow runs in the pack, `sys-007.json` rebuilt by script with access metadata, two fault fixtures, an access plant and answer-key entries.

**Independent test**: `npm run generate` twice gives identical files; `npm run validate` passes; the seed holds six `flow-run` records and two fault fixtures; the answer key names SYS-007 for each flows item.

### Tests first

- [X] T014 [P] [US5] Add failing seed-build tests in `tests/unit/flows-seed-build.test.ts`: `npm run generate` writes `data/synthetic/seeds/sys-007.json` carrying the pack version; a hand-edited seed has a different hash from a rebuild; a seed whose `packVersion` differs from the pack is refused. — FR-017, SYN-SEED-01, SYN-SEED-04, T-16 — test: TS-34
- [X] T015 [P] [US5] Add failing seed-content tests in `tests/unit/flows-seed-content.test.ts`: six `flow-run` records (four `Succeeded`, one `Succeeded` with `attemptCount: 2`, one `Failed`); exactly two fault fixtures (one duplicate, one malformed), both in `data/synthetic/faults.yaml` and neither in `records`; every record has scope, sensitivity, responsible person and permitted viewers; exactly one record has `accessPlant: true`; every record has `dataClass: general` and `simulatedMarking: true`; the seed validates against `contracts/flows-seed.schema.json`. — FR-017, SYN-SEED-02, SYN-CHK-19, spec P-02 (approved proposal for `simulatedMarking`; SYN-SAF-10 does not require it), SC-007 — test: TS-35
- [X] T016 [P] [US5] Add failing reconcile tests in `tests/unit/flows-seed-reconcile.test.ts`: `reconcileSeedWithPack` passes for every seed using `itemsForTarget`; `realInterfaceForm` equals `mockSeedForm` for each flows item; building twice gives byte-identical files; every other seed's `records` are unchanged from before F-012; every existing seed carries pack version `1.1.0`. — FR-018, SYN-CHK-15, SYN-CHK-16, SYN-PRN-07, SYN-PRN-09, SIM-DAT-04, DEC-F012-04 — test: TS-37
- [X] T017 [P] [US5] Add failing answer-key tests in `tests/unit/answer-key-flows.test.ts`: each of the six flows items has an entry with `seededBackends: ["SYS-007"]` and an expected result for IT-110 and the five fault tests; the answer key is not read by any file under `services/` or `connectors/` (extends `tests/unit/answer-key-isolation.test.ts`). — FR-019, SYN-KEY-04, SYN-KEY-06 — test: TS-38

### Build

- [X] T018 [US5] Extend the generator for content type 26 (`flow-run` kind, six items, structured fields only, offsets from T) in `data/synthetic/generate-pack.ts`, `data/synthetic/types.ts` and `data/synthetic/derive-seeds.ts`, adding the `accessPlant` marker and `MockSeedItem` fields of `data-model.md` "Flows seed item". Additive: other seeds' records unchanged. — FR-017, SYN-SEED-01, SYN-SEED-03, SIM-MCK-15 — test: T014, T015
- [X] T019 [US5] Add `data/synthetic/faults.yaml` with the two fault fixtures (duplicate, malformed), written by the generator, and exclude them from volume counts in `data/synthetic/derive-seeds.ts`. — FR-017, SYN-CHK-19 — test: T015
- [X] T020 [US5] Extend `reconcileSeedWithPack` with `itemsForTarget` in `data/synthetic/reconcile-seeds.ts`, and carry pack version `1.1.0` into every existing seed in the same change. — FR-018, SYN-SEED-05, DEC-F012-04 — test: T016
- [X] T021 [US5] Add the six SYN-KEY-06 answer-key entries (`seededBackends`, `expectedConnectorResults`) in `data/synthetic/answer-key/` through the generator. — FR-019, SYN-KEY-06 — test: T017
- [X] T022 [US5] Run `npm run generate` and `npm run validate`; confirm `data/synthetic/seeds/sys-007.json` is rebuilt by script (never edited by hand), that running `npm run generate` twice gives identical files, and that every mock still starts from its re-derived seed (extend `tests/integration/mock-seed-loader.test.ts`). Record counts in `implementation-notes.md`. — FR-017, FR-018, SC-007 — test: TS-37 plus the extended loader test

**Checkpoint**: US5 passes independently: seed, fault fixtures, access plant and answer key are built by script and reconciled with the pack.

## Phase 4: User Story 4 — Start and check a flow through the flow connector (P1)

**Goal**: The flows mock and CON-09 in simulated mode, with the five fault modes, headroom, data-class filter and live refusal.

**Independent test**: With all mocks started by `npm run start:local`, start a seeded flow by name, read its status, send a tick, and repeat with each fault mode on.

### Tests first (contract and mock)

- [X] T023 [P] [US4] Add failing contract tests in `tests/contract/flows-contract-shared.test.ts`: the flows mock and CON-09 load the same file `contracts/power-automate/flows.openapi.yaml`; every mock reply validates against it with undeclared properties refused; the file is identical to `specs/012-background-service-and-scheduled/contracts/power-automate-flows.openapi.yaml`. — FR-011, FR-015, SIM-MCK-01 — test: TS-29
- [X] T024 [P] [US4] Add failing mock request-log tests in `tests/contract/flows-mock-request-log.test.ts`: every field name received (declared headers and body fields) is in the request log and no value is; the caller's `x-ms-client-request-id` is recorded unchanged. — FR-014, SIM-MCK-10, SIM-MCK-12 — test: TS-30
- [X] T025 [P] [US4] Add failing mock reset tests in `tests/integration/flows-mock-reset.test.ts`: after starts and a fault, reset returns `listFlowRuns` to the seed state and the fault to `none`. — FR-014, SIM-MCK-06 — test: TS-31
- [X] T026 [P] [US4] Add failing mock access tests in `tests/integration/flows-mock-access.test.ts`: the access plant is returned to `MOCK-BACKGROUND-SERVICE-PERSONA` and not to `MOCK-READONLY-PERSONA`; returned start and end times equal the mock start time plus the seed offsets; a seed with a different `packVersion` is refused. — FR-014, FR-017, SYN-SEED-03, SIM-MCK-16 — test: TS-36
- [X] T027 [P] [US4] Add failing security tests in `tests/security/con-09-live-and-tokens.test.ts`: `CON09_MODE=live` in simulation is refused with an explicit error; a bearer without the `MOCK-TOKEN-` prefix gets 401 from the flows mock; the `MOCK-READONLY-PERSONA` token on runs returns no flow-run items. — FR-013, FR-015, NFR-INT-10, SIM-MCK-08, SIM-M365-04, T-09, T-10 — test: TS-25

### Build (mock, before the connector)

- [X] T028 [US4] Add `MOCK-BACKGROUND-SERVICE-PERSONA` (scope `["flows:run", "flows:read"]`) to `mocks/shared/persona.ts` as an additive change, naming it in a comment so later features find it. — FR-014, FR-017 — test: T026
- [X] T029 [US4] Copy the approved contract to `contracts/power-automate/flows.openapi.yaml` (identical bytes) and the job-control contract to `contracts/background/job-control.openapi.yaml`. — FR-011, API-01 — test: T023
- [X] T030 [US4] Implement the seed access check in `mocks/flows/seed-access-check.ts` (permitted viewers) and the date re-basing in `mocks/flows/rebase.ts`. — FR-014, FR-017, SIM-MCK-16, SYN-SEED-03 — test: T026
- [X] T031 [US4] Implement flow run state in `mocks/flows/flow-state.ts` and the copied operations `runFlowTrigger`, `listFlowRuns`, `getFlowRun` in `mocks/flows/server.ts` on the F-002 `MockRunManager`: mock-token bearer only, request log with the caller's request identifier, reset, status page, copied error format with a retry time on 429, the five fault modes (down, slow 10 s, throttled 429 retry 30 s, bad data, duplicate), packVersion check. — FR-014, FR-015, SIM-MCK-04 to SIM-MCK-07, SIM-MCK-17, SIM-MCK-18, SIM-M365-01 to SIM-M365-04 (SIM-M365-03 applies where a copied operation has change notifications; the contract has none, see `mocks/flows/LIMITS.md`) — test: T023 to T027
- [X] T032 [P] [US4] Write `mocks/flows/LIMITS.md` listing what the mock leaves out (no change notifications, no real access rules, no real platform limits), copied from `specs/012-background-service-and-scheduled/mock-specifications/flows-mock.md`. — FR-015, SIM-M365-05 — test: TS-28 review item (reviewer reads it)

### Tests first (connector)

- [X] T033 [P] [US4] Add failing mapping test in `tests/unit/con-09-mapping.test.ts`: a copied `FlowRun` reply maps to the canonical flow run with the same `flowName`, `status` and times. — FR-010, SIM-CON-07, CF-03 — test: TS-27
- [X] T034 [P] [US4] Add failing circuit test in `tests/unit/con-09-circuit.test.ts`: after repeated `unavailable`, no call is made during the open period. — FR-010, CF-10 — test: TS-23
- [X] T035 [P] [US4] Add failing headroom test in `tests/unit/con-09-headroom.test.ts`: with the test limit N per period and 2N requests, at most `floor(N/2)` leave in a period and all 2N complete. — FR-012, NFR-003, SC-005 — test: TS-24
- [X] T036 [P] [US4] Add failing residency test in `tests/unit/con-09-residency.test.ts`: target limits with a processing location other than `Australia` make the factory refuse to build the connector. — FR-008, NFR-INT-08, SIM-MCK-11, IT-49 — test: TS-19
- [X] T037 [P] [US4] Add failing data-class test in `tests/contract/con-09-data-class.test.ts`: a call carrying a field classed `sensitive` reaches the mock without it, and the mock's request log field names omit it. — FR-008, FR-013, IT-48 — test: TS-18
- [X] T038 [P] [US4] Add failing start and status test in `tests/contract/con-09-start-status.test.ts`: `startFlow("synthetic-reminder-flow")` gives one new run in the mock state and `getFlowRun` returns its status. — FR-009, IT-110, SC-004 — test: TS-20
- [X] T039 [P] [US4] Add failing tick test in `tests/contract/con-09-tick.test.ts`: `sendTick` on a scheduled flow gives a new run with the recurrence trigger name in `listFlowRuns`. — FR-009, SIM-RT-04 — test: TS-21
- [X] T040 [P] [US4] Add failing fault tests in `tests/contract/con-09-faults.test.ts`: unknown flow gives `not_found`; `down` gives `unavailable`; `slow` gives `timeout` before 10 s; `bad_data` gives `bad_data` with no item lost; `duplicate` gives one run; a page whose `nextLink` points at a second local listener gives `bad_data` and that listener's request log stays empty. — FR-010, FR-013, SIM-CON-04, SIM-CON-05, SIM-CON-08, T-08, T-20 — test: TS-22
- [X] T041 [P] [US4] Add failing throttle test in `tests/integration/con-09-throttled.test.ts`: with the mock `throttled` (429, Retry-After 30) the next call is made at least 30 s later by the fake clock. — US4 s4, SIM-MCK-05, SIM-M365-02 — test: TS-10
- [X] T042 [P] [US4] Add failing mode test in `tests/integration/con-09-mode-setting.test.ts`: with the same built files, `CON09_MODE=simulated` reaches the flows mock and `CON09_MODE=sandbox` builds the sandbox client for `CON09_BASE_URL` with no code change; with limits missing the sandbox factory refuses with an explicit error; no source file outside the factory branches on mode (grep check). — FR-001, FR-013, NFR-INT-05, SIM-PRN-04, SIM-PRN-10, SIM-MCK-09, IT-41 — test: TS-04

### Build (connector)

- [X] T043 [US4] Implement `connectors/power-automate/mapping.ts` (field mapping in one place) and `limits.ts` (target limits and residency refusal through `validateTargetLimits`) so T033 and T036 pass. — FR-008, FR-010 — test: T033, T036
- [X] T044 [US4] Implement `connectors/power-automate/client.ts` (`startFlow`, `getFlowRun`, `sendTick`; time limit, retry with growing waits, Retry-After honoured, shared circuit breaker, same-origin `nextLink` rule, data-class filter before send, UUID request identifier) and `credential.ts` (mock key from the local secret store standing in for the key vault; no secret in code) so T034, T037 to T041 pass. — FR-009, FR-010, FR-013, NFR-INT-07, SIM-CON-01, SIM-CON-05, SIM-MCK-03, CF-09, CF-10, T-07, T-20 — test: T034, T037 to T041
- [X] T045 [US4] Implement `connectors/power-automate/headroom.ts` (at most `floor(limit × 0.5)` calls per period, excess waits) so T035 passes, and `connectors/power-automate/index.ts` (factory by mode; live refused in simulation; sandbox needs limits) so T027 and T042 pass. — FR-001, FR-012, FR-013, NFR-INT-02, NFR-INT-05, SIM-MCK-08 — test: T027, T035, T042
- [X] T046 [US4] Copy `specs/012-background-service-and-scheduled/connector-specifications/CON-09.md` to `connectors/power-automate/SPEC.md` (identical text). — FR-011, SIM-CON-02, SIM-CON-03 — test: TS-28 (reviewer)

### Start command

- [X] T047 [US4] Add a failing test that `npm run start:local` with the network blocked reports the flows mock ready within 300 s, in `tests/integration/local-start.test.ts` (extended). Run it and record the failing run in `implementation-notes.md` before any other change; only then extend `scripts/start-local.ts` to start the flows mock with the other mocks. This is the one place the 300 s start time is timed (T086 cites it). — FR-016, SIM-MCK-13, SIM-MCK-14, SIM-CON-10, SC-006 — test: TS-32

**Checkpoint**: US4 passes independently: a seeded flow is started, read and ticked through CON-09 in simulated mode, with every fault, headroom, data-class and live-refusal test passing.

## Phase 5: User Story 1 — Work runs on time with no one waiting (P1)

**Goal**: The service, scheduler, job runner, trigger policy, API and the synthetic test job. Scheduled and manual runs give the same result and are recorded.

**Independent test**: Register the synthetic test job, let its schedule fire, then use its manual trigger; compare the two runs in the run history and in the flows mock request log.

### Tests first

- [X] T048 [P] [US1] Add failing schedule test in `tests/integration/background-schedule.test.ts`: advancing the fake clock past the anchor runs the synthetic test job once; `GET /v1/jobs/{jobId}/runs` shows one entry `startedBy: schedule` with start and end time, `outcome: succeeded` and `itemsHandled` equal to the items given. — FR-001, FR-002, FR-004, SC-001 — test: TS-01
- [X] T049 [P] [US1] Add failing manual-trigger test in `tests/integration/background-manual-trigger.test.ts`: `POST /v1/jobs/{jobId}/runs` gives 202; the entry has `startedBy: manual` and the same item results as the scheduled run of T048; every job listed by `GET /v1/jobs` accepts a manual trigger. — FR-002, SC-001 — test: TS-02
- [X] T050 [P] [US1] Add failing trigger-rule test in `tests/integration/background-trigger-rule.test.ts` (tag `stand-in:F-006,F-008`): under rule `simulation`, scenario-engine and test-runner tokens give 202; under rule `client`, scenario-engine, test-runner and hub-user tokens give 403 with no run (reason by caller kind, `data-model.md` "Caller verifier port": scenario-engine and test-runner get `caller-kind-not-allowed`; hub-user gets `not-hub-administrator`; the test asserts the exact reason for each kind, never either-or), one `refused` entry holding `auditRecordRef` and one audit record `job.manual-trigger.refused`; no token gives 401 with an audit record of `callerKind: unauthenticated` and no `userId`; a hub-administrator gives 202, an audit record `job.manual-trigger.used` with `userId`, and a run history entry with `auditRecordRef` and no person field; `listJobs`, `listRuns` and `getRun` refuse a `hub-user` caller with 403; the held-aside list refuses `hub-user`, `scenario-engine` and `test-runner`; a 429 with Retry-After once a caller exceeds the setting `JOB_CONTROL_RATE_LIMIT_PER_MINUTE` (the test sets it low, for example 3); an audit log that is down gives 503 and no run. — FR-002, FR-004, D-Q2, D-B2, D-A09, SC-008, T-01, T-04, T-17 — test: TS-03
- [X] T051 [P] [US1] Add failing identifier test in `tests/integration/request-identifier.test.ts`: one job run leaves the same UUID in the run history `requestIdentifier`, the CON-09 diagnostic and the flows mock request log. — FR-004, IT-47, SIM-MCK-12 — test: TS-05
- [X] T052 [P] [US1] Add failing identity test in `tests/unit/job-identity.test.ts`: a job listing CON-09 (`acts_as: service`) starts with the service identity; a job listing CON-03 (signed-in user only) is refused at start-up and the refusal appears in the run history with `failureCategory: forbidden`. — FR-003, NFR-SEC-A11, SIM-CON-06 — test: TS-06
- [X] T053 [P] [US1] Add failing event-time test in `tests/integration/background-event-time.test.ts`: a manual trigger with `triggeringEventTime` gives an entry holding it and a `resultReadyTime` not earlier than it; the same field supplied for another job gives 400. — FR-004, NFR-PERF-07, NFR-PERF-08 — test: TS-07
- [X] T054 [P] [US1] Add failing missed-times test in `tests/unit/scheduler-missed-times.test.ts` and an integration case: with the service stopped across 3 scheduled times, start-up gives one run with `startedBy: schedule`, `late: true`, `firstMissedTime` equal to the first missed time and `missedCount: 3`. — FR-002, D-Q4 — test: TS-15
- [X] T055 [P] [US1] Add failing start-up profile test in `tests/security/background-start-up-profile.test.ts`: (1) no profile reads rule `client`; (1a) `main.ts` with no profile set and the mock-token verifier fails to start with an explicit error and nothing listens, and the same with no profile and rule `simulation` (an unset profile is a client environment); (2) `main.ts` with a client profile and the mock-token verifier fails to start with an explicit error and nothing listens; (3) a client profile with rule `simulation` is refused the same way; (3a) the refusal follows the verifier's `kind` field: a verifier reporting `kind: mock-token` is refused and one reporting `kind: real` (a test double built in the test) starts under a client profile with rule `client`; (4) the simulation profile and the UST pilot profile with the verifier from `tests/stand-ins/` and rule `simulation` start; (5) `main.ts` called without a verifier fails type check and refuses at run time; (6) a source search finds no mock-token verifier under `services/` and no product import of it. — FR-002, D-Q2, D-A09, SC-008, T-21 — test: TS-39
- [X] T056 [P] [US1] Add failing health test in `tests/contract/job-control-health.test.ts`: `GET /health/live` and `/health/ready` without a token give 200 or 503 with a body that validates against `Health` (states only, undeclared properties refused). — FR-004, BE-15, T-19 — test: TS-40
- [X] T057 [P] [US1] Add failing dependency-boundary test, extending `tests/security/mock-boundary.test.ts`: no file under `apps/`, `services/`, `connectors/` or `packages/` imports `mocks/` or `tests/stand-ins/`, dependency-cruiser reports zero violations with a non-zero module count. If it needs a rule change in `.dependency-cruiser.cjs`, list it in `implementation-notes.md` for a person. — FR-016, D-Q7, T-13 — test: TS-33

### Build

- [X] T058 [US1] Implement `services/background/src/domain/scheduler.ts` (due times from the anchor and `everyMinutes`, last scheduled time from `RunHistoryStore.latestScheduled`, missed times run once with `late`, `firstMissedTime`, `missedCount`, one run per job) so T054 passes. — FR-002, D-Q4, ADR-004 — test: T054
- [X] T059 [US1] Implement `services/background/src/domain/trigger-policy.ts` (caller rule by `triggerRule`, `callerKind` from the verified token only, an audit record for every use and refusal, fail closed with 503 when the audit log is down) so T050 passes. — FR-002, D-Q2, D-B2, BE-09, BE-21 — test: T050
- [X] T060 [US1] Implement `services/background/src/domain/job-runner.ts` for the success path (claim items, call the `FlowRunner` port, write the run history entry with `requestIdentifier`, `itemsHandled`, `outcome`) and the identity check of `Job.identityByConnector` at start-up, so T048, T049, T051, T052, T053 pass. — FR-001, FR-003, FR-004 — test: T048, T049, T051 to T053
- [X] T061 [US1] Implement the job-control API in `services/background/src/api/` (`server.ts` on `node:http`, `routes.ts` with one handler per operation of `contracts/background/job-control.openapi.yaml`: `listJobs`, `startJobNow`, `listRuns`, `getRun`, `liveness`, `readiness`; `validate.ts` refuses unknown fields; `problem.ts` RFC 9457; `Idempotency-Key`; a per-caller rate limit read from the setting `JOB_CONTROL_RATE_LIMIT_PER_MINUTE`, not hard-coded, added to `settings.ts`) so T049, T050, T056 pass. The held-aside operations are added by T077. — FR-002, FR-004, BE-03, BE-13, BE-15 — test: T049, T050, T056
- [X] T062 [US1] Implement `services/background/src/jobs/synthetic-test-job.ts` (the only job, D-Q3: starts `synthetic-reminder-flow` through CON-09 per item, builds a notification intent, accepts `triggeringEventTime`) and the connector-to-port adapter wiring in `services/background/src/main.ts` (takes the `CallerVerifier` as a required argument with no default; reads the verifier's `kind` field and refuses to start, with an explicit error and nothing listening, when the profile is a client profile or is unset and the verifier's `kind` is `mock-token` or the rule is `simulation`) so T048 and T055 pass. — FR-001, FR-002, D-Q3, DEC-F012-06 — test: T048, T055
- [X] T063 [US1] Add the `start:background` script to `package.json` (`tsx scripts/start-background-simulated.ts`) and write `scripts/start-background-simulated.ts`, which sets the simulation profile and passes the mock-token verifier from `tests/stand-ins/` to `main.ts`; first write the test in `tests/integration/start-background.test.ts` that the script starts the service on `JOB_CONTROL_PORT` and `GET /health/live` answers 200, run it and record the failing run in `implementation-notes.md`, and only then add the script and the `package.json` entry. — FR-002, quickstart, SIM-RT-04 — test: `tests/integration/start-background.test.ts`
- [X] T064 [US1] Run the dependency-boundary test T057 and fix the imports it finds; confirm the existing `tests/unit/repository-layout.test.ts` passes. — FR-016, D-Q7 — test: T057

**Checkpoint**: US1 passes independently: a scheduled run and a manual run of the synthetic test job give the same result and are recorded.

## Phase 6: User Story 2 — Failures are retried, nothing is lost, support is told (P1)

**Goal**: Retry, hold aside, one alert, duplicates, malformed items, restart recovery, held-aside actions.

**Independent test**: Run the synthetic test job while each fault mode is on, and once with a failure part-way; count items in, done, held aside and alerts raised.

### Tests first

- [X] T065 [P] [US2] Add failing partial-failure test in `tests/integration/background-partial-failure.test.ts`: the flows mock set `down` after item 2 of 5 then cleared gives a `partial` run with `itemsWaiting: 3`; the recovery run finishes them; total done is 5, none lost, `retries` greater than 0. — FR-005, FR-006, IT-77, SC-002 — test: TS-08
- [X] T066 [P] [US2] Add failing held-aside test in `tests/integration/background-held-aside.test.ts` (tag `stand-in:F-008`): an item still failing after the retry limit is listed by `GET /v1/held-aside-items` with scope and sensitivity; exactly one alert reaches the CON-13 double holding only `alertId, jobId, runId, occurredAt, failureCategory`; a resend after a refusal leaves one alert; under `tests/fixtures/sys-011-catalogue-without-general.json` the alert is refused and stays in the outbox, under the fixture with `general` it is sent once. — FR-005, NFR-002, D-Q1, D-Q6, SC-002, T-06 — test: TS-09
- [X] T067 [P] [US2] Add failing duplicate test in `tests/integration/background-duplicate.test.ts`: mock `duplicate`, a retried start, and a manual start during a scheduled run give one flow run per `itemRef`; the overlapping manual start gets 409 `run-active` with `activeRunRef` and a `skipped-overlap` entry. — FR-006, IA-08, T-04 — test: TS-11
- [X] T068 [P] [US2] Add failing malformed-item test in `tests/integration/background-malformed.test.ts`: the malformed fault fixture is held aside with `failureCategory: bad_data` and counted in `itemsRejected`; the other items finish. — FR-006, NFR-INT-03 — test: TS-12
- [X] T069 [P] [US2] Add failing restart test in `tests/integration/background-restart.test.ts`: the service object stopped mid-run and a new one started on the same stores gives an `interrupted` old run, a `recovery` run that finishes the unfinished items, and unchanged item content (hash compare). Label the evidence Inferred; durable restart is DEC-F012-02. — FR-006, NFR-AVL-12, SC-002 — test: TS-13
- [X] T070 [P] [US2] Add failing held-aside actions test in `tests/integration/held-aside-actions.test.ts` (tag `stand-in:F-006,F-008`): administrator send-back gives 202, the item is processed by a `send-back` run, the audit record `held-aside.send-back` holds `userId`, the run history action holds `auditRecordRef` only; discard without a reason category gives 400 `reason-required` and changes nothing; discard with a category and free text gives 200, an audit record with the category, the free text and `userId`, while run history JSON, replies and captured logs hold none of the free text; a non-administrator gets 403 and an audit record `held-aside.action-refused`; content read without elevation by an administrator and by UST support gives 403 `elevation-required` and an audit record, with the test elevation gives 200; with the clock moved far ahead an untouched item is still listed; a down audit log gives 503 and no change. — FR-005, D-Q5, D-B2, DEC-F012-05, SC-008, FS-ACC-10, NFR-SEC-A03, NFR-SEC-A05, T-03, T-12, T-17, TM P-05 (threat-model privacy threat) — test: TS-14

- [X] T071 [P] [US2] Add failing fault-count test in `tests/integration/background-fault-modes.test.ts`: for each of the five flows mock fault modes and for a failure part-way, the counts show 0 items lost, 0 results duplicated, and exactly one alert for each item that exhausts its retries. — FR-005, FR-006, NFR-002, SC-002 The test asserts the three counts in its own code (items lost equals 0, results duplicated equals 0, alerts equal the number of exhausted items), computed from the stores after each run; it does not rely on TS-08 to TS-13 passing. — test: TS-08 to TS-13 taken as one count, asserted in `tests/integration/background-fault-modes.test.ts`

### Build

- [X] T072 [US2] Extend `services/background/src/domain/job-runner.ts` with retry accounting, the `pending` wait behind an open circuit (`itemsWaiting`), per-`itemRef` idempotency (a second delivery returns the recorded `result`), rejection of malformed items, and the `partial` / `failed` outcomes of `data-model.md`, so T065, T067, T068 pass. — FR-005, FR-006, ADR-003 — test: T065, T067, T068
- [X] T073 [US2] Implement one-active-run-per-job with 409 `run-active`, `activeRunRef` and a `skipped-overlap` entry in `services/background/src/domain/job-runner.ts` and `services/background/src/api/routes.ts`. — FR-006, IA-08 — test: T067
- [X] T074 [US2] Implement hold-aside and the single support alert in `services/background/src/domain/held-aside.ts` and the `SupportAlertSink` outbox use in `job-runner.ts` (alert built from ids and category only; re-sent under the same `alertId`) so T066 passes. — FR-005, NFR-002, FS-ACC-03, BE-20, T-06 — test: T066
- [X] T075 [US2] Implement startup recovery in `services/background/src/domain/scheduler.ts` and `job-runner.ts` (`interrupted` runs, `in-progress` items back to `pending`, one `recovery` run) so T069 passes. — FR-006, NFR-AVL-12 — test: T069
- [X] T076 [US2] Implement send-back, discard and the elevated content read in `services/background/src/domain/held-aside.ts` (administrator role check through `trigger-policy.ts`, reason category required, free text to the audit record only, audit record before the change, 503 when the audit log is down) so T070 passes. — FR-005, D-Q5, D-B2, FS-ACC-10, NFR-SEC-A05, BE-21 — test: T070
- [X] T077 [US2] Add the held-aside operations `listHeldAsideItems`, `sendBackHeldAsideItem`, `discardHeldAsideItem`, `readHeldAsideContent` to `services/background/src/api/routes.ts` and `validate.ts` as in the contract (`HeldAsideItemSummary` without content; `X-Elevation-Ref` for content), so T066 and T070 pass at the interface. — FR-005, D-Q5, BE-09 — test: T066, T070
**Checkpoint**: US2 passes independently: retry, hold aside, one alert, duplicates, malformed items, restart and the held-aside actions all pass.

## Phase 7: User Story 3 — Nothing leaves the business on its own (P1)

**Goal**: Hub-user-only recipients, no outside-send port, data-class filter and residency on every connector call.

**Independent test**: Run the synthetic test job in simulated mode including a run that tries to address an outside person, then inspect the flows mock request log, the run history and the refusal records.

### Tests first

- [X] T078 [P] [US3] Add failing recipient-guard test in `tests/integration/recipient-guard.test.ts` (tag `stand-in:F-004`): recipients of two on the test hub-user list and one not give two received, `refusedRecipientCount: 1` and `recipientRefusalReason: not-a-hub-user`; a search of run history JSON, the flows mock request log and captured log output for the refused value and for every list entry finds none; with the hub-user list unavailable all recipients are refused. — FR-007, D-B1, NFR-INT-13, FS-AIG-05, BRU-12, T-05, TM P-01 (threat-model privacy threat) — test: TS-16
- [X] T079 [P] [US3] Add failing nothing-leaves test in `tests/integration/nothing-leaves.test.ts`: a full simulated run including attempts to address an outside party leaves the flows mock request log with no item addressed outside and no undeclared call, every attempt appears as a refusal count, and a source search under `services/` and `connectors/` finds no port or adapter that sends outside the client. — FR-007, NFR-001, SC-003, IT-127, T-11 — test: TS-17
- [X] T080 [P] [US3] Add failing job data-class test in `tests/integration/background-data-class.test.ts`: a job passing a field of a class the target is not approved for omits it, and the run history `omittedFieldNames` names the field and holds no value; a job using a connector target recorded outside Australia cannot be enabled. — FR-008, NFR-INT-08, IT-48, IT-49 — test: TS-18, TS-19 (job level)

### Build

- [X] T081 [US3] Implement `services/background/src/domain/recipient-guard.ts` (hub users only through `HubUserDirectory`; refused counts and reason category only; fails closed) and use it in `synthetic-test-job.ts` for its notification intent through the `NotificationSink` port, with no outside-send port anywhere, so T078 and T079 pass. — FR-007, NFR-001, D20, FS-AIG-05, BRU-12 — test: T078, T079
- [X] T082 [US3] Record omitted field names (names only) in the run history from the connector's data-class filter result in `services/background/src/domain/job-runner.ts`, and refuse to enable a connector whose target is not in Australia at start-up, so T080 passes. — FR-008 — test: T080
- [X] T083 [US3] Add a log-capture helper accepting ids and categories only in `services/background/src/domain/` (used by every domain log call) and a test in `tests/unit/log-helper.test.ts` that a call with a free-text value, a token or a recipient is refused. Write the test first, run it and record the failing run in `implementation-notes.md`, then write the helper. — FR-004, FR-007, BE-20, T-05 — test: `tests/unit/log-helper.test.ts`

**Checkpoint**: US3 passes independently: nothing is addressed outside the client and every attempt is a refusal count.

## Phase 8: Cross-cutting required task types

**Purpose**: The preset's required task types not carried by a story phase.

- [X] T084 [P] Access tests: add the F-012 surfaces (run history, alerts, held-aside list and content, flows mock runs) to the ring-fencing test pack: one grant case and one refusal case per surface, in `tests/integration/seed-ring-fencing.test.ts` (extended). — GTE-RF-01, FS-ACC-03, FS-ACC-04, FR-005, FR-014, NFR-INT-11 — test: grant and refusal per surface
- [X] T085 [P] Observability: add a test in `tests/integration/background-observability.test.ts` that the run history `requestIdentifier`, the connector diagnostic and the mock request log share one UUID for a scheduled run, that readiness shows `circuit-open` for CON-13 when it is down, and that no log line holds a payload. Run it first and record the failing run in `implementation-notes.md`. The expected gaps, and the only code this task may add in `services/background/src/api/routes.ts` and `services/background/src/domain/`: (a) the readiness state `circuit-open` for CON-13, (b) payload-free log lines through the T083 helper. The shared request identifier is built by T051, so this task only asserts it. A gap outside (a) and (b) is written to `implementation-notes.md` for a person, not built here. Metrics beyond the run history are not applicable in F-012 (no hosting; F-011). — FR-004, BE-19, CF-11 — test: `tests/integration/background-observability.test.ts`
- [X] T086 [P] Performance: add `tests/integration/con-09-performance.test.ts` for the headroom budget at the test limit only; the mock start within 300 s is timed once, by T047, and is cited here, not repeated; record that NFR-PERF-07 and NFR-PERF-08 are evidence fields only, measured at F-018 and F-032. — NFR-PERF-10, NFR-PERF-07, NFR-PERF-08 (SIM-MCK-14 is carried by T047) — test: `tests/integration/con-09-performance.test.ts`
- [X] T087 [P] Residency: run `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py` and record the results in `implementation-notes.md`; confirm no new region, service or Graph scope was added. — FR-008, NFR-INT-08, GTE-RES-01 — test: both script exit codes recorded
- [X] T088 [P] Accessibility: not applicable, F-012 adds no screen (P13). Record this in `implementation-notes.md`. — FR-001 (a service with no screen), GTE-A11Y-01, P13 — test: none
- [X] T089 [P] Infrastructure code: not applicable, F-012 deploys nothing (plan "Cost, run and support impact"; hosting is F-011). Record this in `implementation-notes.md`. — NFR-INT-09 (kept so the requirement has a task; the build is simulated only), plan "Cost, run and support impact", FR-016 — test: none
- [X] T090 [P] Sandbox note: write in `implementation-notes.md` the list of what a person must still run in sandbox mode, from `test-strategy.md` "Not provable in simulation": CON-09 contract tests with `CON09_MODE=sandbox` against Evo-Sim (TS-26, IT-40, IT-115), SC-005 and the request usage report (NFR-PERF-10), the real request limit and time limit (DEC-F012-01), the IT-77 sandbox leg, confirming the copied interface (plan OI-02), and durable restart (DEC-F012-02). Label simulated results as early warning (NFR-INT-11). — FR-013, NFR-INT-11, SIM-M365-06, SIM-MCK-09, SC-005 — test: none
- [X] T091 [P] Documents and diagrams: check `docs/architecture/architecture.md` §F-012 against what was built (components, trust boundaries, sequences S1 to S6 with failure paths) and update it where the build differs; list the change in `implementation-notes.md`. ADRs 001 to 004 stay as proposed for a person to accept. Confirm `connectors/power-automate/SPEC.md` and `mocks/flows/LIMITS.md` match their sources. — FR-011, P17, TS-28 — test: reviewer read (TS-28)

## Phase 9: Mandatory closing tasks

- [X] T092 NFR verification per D05: run `npm test` and fill the "Evidence" and "Status" columns of `specs/012-background-service-and-scheduled/nfr-verification-plan.md` through `implementation-notes.md` (the plan file stays as approved), labelling each result Observed or Inferred and each as Simulated, never Sandbox. — NFR-001 to NFR-004, SC-001 to SC-008 — test: `npm test`
- [X] T093 Security scan and threat-model checks per D04: run `npm test -- tests/security` and the repository's security scan command as F-001 set it; map T-01 to T-21 and the threat-model privacy threats TM P-01 to TM P-05 (not the spec's proposals P-01, P-02) to the tests that passed in `implementation-notes.md`. — NFR-SEC-S03, NFR-001, NFR-004, T-01 to T-21, TM P-01 to TM P-05, GTE-SEC-03 — test: `npm test -- tests/security`
- [X] T094 Run book, monitoring and rollback steps: confirm `connectors/power-automate/SPEC.md` §11 holds the run book; record in `implementation-notes.md` the rollback (revert the F-012 merge commit, then `npm run generate`), the monitoring (run history and support alerts), and every change needed in a human-owned file (for example `.dependency-cruiser.cjs`, the SYS-011 catalogue row) for a person. — NFR-OPS-05, NFR-AVL-11 — test: none
- [X] T095 Docs and release notes draft: write the F-012 release notes in `specs/012-background-service-and-scheduled/implementation-notes.md` (what is delivered, what is stand-in, what is open: DEC-F012-02, plan OI-02, T-19). State in the notes that **no business job may use hold-aside until DEC-F012-02 closes at F-011 G3**: a held-aside item keeps its content with no time limit (D-Q5), so using it for business records would copy them and leave constitution P20 open. In F-012 the only items come from the synthetic test job and stay in memory. The same condition is stated for the G4 approval. — FR-001, P20, D-Q5, DEC-F012-02 — test: none
- [X] T096 "How to read this change" note: write the section in `implementation-notes.md` for each pull request (code readability standard, RD-29), listing the plan documents updated. — FR-001, NFR-002, P2, RD-29 — test: none
- [X] T097 Record in `implementation-notes.md` the baseline IDs this feature does not carry, each with its reason and carrying feature as in `spec.md` "Scope coverage": NFR-INT-12 and SIM-CON-09 (certification before live; nothing goes live here), SIM-RT-08 (F-043), SIM-TEN-05 (a person, sandbox tenant), SIM-PRN-08 (F-010), SIM-MCK-02 (F-011), SYN-SEED-06 (F-019), NFR-AVL-04 (F-011). No code is written for them. — NFR-AVL-04, NFR-INT-12, SIM-CON-09, SIM-MCK-02, SIM-PRN-08, SIM-RT-08, SIM-TEN-05, SYN-SEED-06 — test: none
- [X] T098 Run all five checks in this session and record the results: `npm run build`, `npm test`, `npm run lint`, `npm run type-check`, and the security scan; also `npm run generate` then `npm run validate`. Report `not run` for any that did not run. — FR-001 to FR-019, NFR-001 to NFR-004, SC-001 to SC-008 — test: the five commands

## Dependencies and execution order

### Phase dependencies

- Phase 1 (T001 to T004): T001 first. T002 to T004 follow.
- Phase 2 (T005 to T013): depends on Phase 1. T008 (confirm the base branch) comes before the build tasks T009 to T013. T009 before T010, T011.
- Phase 3, US5 (T014 to T022): depends on Phase 2. T028 (persona, Phase 4) is needed by T026 only, not by US5.
- Phase 4, US4 (T023 to T047): depends on Phase 2 and Phase 3 (the flows mock reads `sys-007.json`). Mock build T028 to T032 before connector build T043 to T046.
- Phase 5, US1 (T048 to T064): depends on Phase 4 (the job calls CON-09 against the mock).
- Phase 6, US2 (T065 to T077): depends on Phase 5 (extends `job-runner.ts` and `routes.ts`).
- Phase 7, US3 (T078 to T083): depends on Phase 5. Independent of Phase 6 except that both edit `job-runner.ts`, so do not run them at the same time.
- Phase 8 (T084 to T091) and Phase 9 (T092 to T098): after all story phases.

### Story dependencies

- US5 depends on Phase 2 only.
- US4 depends on US5 (seed).
- US1 depends on US4 (the synthetic test job starts a flow through CON-09). **Honest note:** US1 cannot be shown alone without US4 and US5.
- US2 and US3 depend on US1.

### Within each story

Tests first and seen to fail, then ports and types, then domain code, then API, then integration.

## Parallel opportunities

- Phase 1: T002, T003 together.
- Phase 2 tests: T005, T006, T007 together. Build: T012, T013 together after T009.
- Phase 3 tests: T014 to T017 together.
- Phase 4 mock tests: T023 to T027 together. Connector tests: T033 to T042 together (different files). T032 with T031.
- Phase 5 tests: T048 to T057 together.
- Phase 6 tests: T065 to T071 together.
- Phase 7 tests: T078 to T080 together.
- Phase 8: T084 to T091 together.

### Parallel example: User Story 4 connector tests

```text
Task: "T033 Add failing mapping test in tests/unit/con-09-mapping.test.ts"
Task: "T035 Add failing headroom test in tests/unit/con-09-headroom.test.ts"
Task: "T038 Add failing start and status test in tests/contract/con-09-start-status.test.ts"
Task: "T040 Add failing fault tests in tests/contract/con-09-faults.test.ts"
```

## Implementation strategy

### MVP first

The smallest slice that proves a scheduled job end to end is Phases 1 to 5 (US5, US4, then US1): the seed, the mock, CON-09, and the synthetic test job running on schedule and by manual trigger. Stop and validate there with the US1 independent test before US2 and US3.

### Incremental delivery

1. Setup and Foundational: contract check, base-branch confirmation, ports, stand-ins.
2. US5: seed and answer key, validated by `npm run validate`.
3. US4: mock then connector, validated by the contract tests and `npm run start:local`.
4. US1: service, scheduler, API, synthetic test job.
5. US2: failure handling and held-aside actions.
6. US3: recipient guard and boundary tests.
7. Cross-cutting and closing tasks, then the five checks.

## Baseline IDs with no task (out of scope, from the spec's scope coverage table)

No task carries these. The reason and carrying feature are in `spec.md` "Scope coverage": NFR-INT-12 and SIM-CON-09 (certification before live at a client; no connector goes live in this build), SIM-RT-08 (scenario engine time control, F-043), SIM-TEN-05 (sandbox tenant set-up by a person), SIM-PRN-08 (screens, exports and documents; F-010), SIM-MCK-02 (shared Australian mock host, F-011), SYN-SEED-06 (assistant mock only, F-019), NFR-AVL-04 (recovery time and region, F-011).

## Coverage

| FR / NFR / SC | Tasks | Test tasks |
|---|---|---|
| FR-001 | T009, T042, T045, T060, T062 | T042, T048 |
| FR-002 | T009, T010, T058, T059, T061, T062, T063 | T005, T007, T048, T049, T050, T054, T055 |
| FR-003 | T060 | T052 |
| FR-004 | T011, T060, T061, T083, T085 | T003, T006, T048, T051, T053, T056, T085 |
| FR-005 | T011, T074, T076, T077 | T066, T070, T071 |
| FR-006 | T072, T073, T075 | T065, T067, T068, T069, T071 |
| FR-007 | T081, T083 | T078, T079 |
| FR-008 | T043, T044, T082 | T036, T037, T080 |
| FR-009 | T044 | T038, T039 |
| FR-010 | T043, T044 | T033, T034, T040 |
| FR-011 | T029, T046, T091 | T023 |
| FR-012 | T045 | T035 |
| FR-013 | T044, T045 | T027, T037, T040, T042 |
| FR-014 | T028, T030, T031 | T024, T025, T026 |
| FR-015 | T031, T032 | T023, T027 |
| FR-016 | T047, T064 | T047, T057 |
| FR-017 | T018, T019, T022 | T014, T015, T026 |
| FR-018 | T020, T022 | T016 |
| FR-019 | T021 | T017 |
| NFR-001 | T081 | T079 |
| NFR-002 | T074 | T066, T071 |
| NFR-003 | T045 | T035 |
| NFR-004 | T018, T090 | T015 |
| SC-001 | T060, T061 | T048, T049 |
| SC-002 | T072, T074, T075 | T065, T066, T069, T071 |
| SC-003 | T081 | T079 |
| SC-004 | T044 | T038, T040 |
| SC-005 | T045, T090 | T035 |
| SC-006 | T047 | T047 |
| SC-007 | T018, T019, T021 | T015, T017 |
| SC-008 | T059, T076 | T050, T055, T070 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/spec.md` | G2-approved | `c5c7fc6d6cfa` |
| `specs/012-background-service-and-scheduled/plan.md` | G3, OI-01 line updated (tasks feedback 1) | `886534b096d6` |
| `specs/012-background-service-and-scheduled/test-strategy.md` | G3, TS-03 and TS-39 updated (tasks feedback 1) | `f14ef5176d45` |
| `specs/012-background-service-and-scheduled/data-model.md` | G3, `CallerVerifier` `kind` added (tasks feedback 1) | `f840c876b701` |
| `specs/012-background-service-and-scheduled/threat-model.md` | G3 | `3bf7e65960e9` |
| `governance/approvals/012-background-service-and-scheduled/G3.yaml` | 2026-12-01 | `d8c7a6198c5a` |
| `speckit-governed-sdd-library/C-speckit-preset-governed-sdd/templates/tasks-template-governance.md` | preset | `c7ec60700667` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
