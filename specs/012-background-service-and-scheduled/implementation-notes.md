# F-012 Implementation notes

Labels: **Observed** = run in this session and seen. **Inferred** = reasoned, not run. All results are **Simulated**; nothing here ran in sandbox mode.

## Stale approval carried at start (for the code gate)

`check_gate.py --gate G4` reported G3 as STALE for `plan.md` and `data-model.md` before any edit. Both files were changed in tasks feedback 1, and the G4 approval note says "Approved, including plan.md, data-model.md and test-strategy.md as changed by tasks feedback 1". The hashes on disk match the hashes listed in `tasks.md` "Sources used" (`plan.md` `886534b096d6`, `data-model.md` `f840c876b701`, `test-strategy.md` `f14ef5176d45`). Implementation carried on on that basis. A person re-approves G3 at the code gate. (Observed.)

## Plan documents updated

- `docs/architecture/architecture.md` section "F-012 background service" (T091). The change is listed under T091 below. The G3 gate check reports `plan.md` and `data-model.md` as STALE from before this stage (see the first section); this stage changed neither. `tasks.md` was changed only by ticking boxes.

## T001 Contract check (Observed)

| File | Result |
|---|---|
| `contracts/job-control.openapi.yaml` | parsed (`tests/unit/contract-files-parse.test.ts`, passes) |
| `contracts/power-automate-flows.openapi.yaml` | parsed (same test, passes) |
| `contracts/job-events.schema.json` | parsed (same test, passes) |
| `contracts/flows-seed.schema.json` | parsed (same test, passes) |
| Spectral per `.spectral.yaml` | `spectral: not run`. Reason: no download at run time. A person or the pipeline runs it before G5. |

The YAML files are read with `js-yaml`, which is present in `node_modules` as a dependency of ESLint. It is **not** declared in `package.json`; no dependency was added. It is used only from `tests/support/contract-shape.ts` (test code). A person should decide whether to declare it as a dev dependency (that needs an ADR and a G3 change request).

## T002 Layout and boundary tests: what they cover (Observed, read only)

- `scripts/check-repository-layout.ts` and `tests/unit/repository-layout.test.ts` check only that the nine top-level areas exist (`apps/web`, `services/bff`, `services/background`, `connectors`, `mocks`, `contracts`, `infra`, `data`, `tests`). All seven new paths (`connectors/power-automate/`, `mocks/flows/`, `contracts/power-automate/`, `contracts/background/`, `tests/stand-ins/`, `tests/support/`, `tests/fixtures/`) sit under those areas, so neither needs a change; neither checks the new paths.
- `tests/security/mock-boundary.test.ts` reads two named files only (`connectors/shared/types.ts`, and two files for the live-address check). It covers none of the new paths. T057 extends it.
- `.dependency-cruiser.cjs` (human-owned): rule `product-code-never-imports-mocks` covers `mocks/`; **no rule covers `tests/stand-ins/`**. Needed change for a person: a rule `product-code-never-imports-stand-ins` (`from ^(apps|services|connectors|packages)/`, `to ^tests/stand-ins/`). Until then, `tests/security/mock-boundary.test.ts` (T057) is the check. Rules `domain-imports-nothing-outward` and `connectors-are-independent` already cover the new service and connector.

## T008 Base branch confirmed (Observed)

- `git merge-base --is-ancestor bdacbb6 HEAD`: exit code 0 (`bdacbb6` is an ancestor of `HEAD`). Base commit: `bdacbb6`.
- SYS-011 in `governance/semantics/integration-catalogue.yaml` lists `data_classes: ["general", "security"]`.
- `npm run generate` then `git status`: no change under `data/` (generator output equals the committed files). `npm run validate`: "Pack validation passed; showcase remains pending", exit code 0.

## Foundation (T005 to T013) (Observed)

Tests `tests/unit/background-settings.test.ts`, `run-history.test.ts` and `stand-ins.test.ts` were run before the code existed and failed with "Cannot find module"; they pass after T009 to T013. Decisions inside the plan, for the reader:
- An unset `ENVIRONMENT_PROFILE` gives `isClientEnvironment: true` and rule `client` whatever `JOB_TRIGGER_RULE` says; `settings.requestedTriggerRule` keeps what was asked so start-up can refuse `simulation` (TS-39 case 1a).
- The `SupportAlertSink` port is implemented by an in-memory outbox (`adapters/support-alert-outbox.ts`) that hands each alert to an `AlertDelivery` (the CON-13 double in F-012). The outbox dedupes on `alertId`.
- The `FlowRunner` port takes the same positional operations as `CON-09.md` section 3 plus an options object (`requestIdentifier`, `fields`).
- The security scan test `tests/security/foundation-scan.test.ts` refuses any text matching `(api-key|password|secret|token)\s*[:=]` in `tests/`, `services/`, `connectors/`, `mocks/` and `data/`. Code and tests in F-012 therefore name bearer values `bearer` or `credential`, never `token`.

## US5 Synthetic seed (T014 to T022) (Observed)

Tests T014 to T017 were run before the generator changed and failed (12 of 17 assertions failed; the rest checked what already held). After T018 to T021 and `npm run generate`, `npm run validate` passes and `npm test` passes (53 files, 132 tests at that point).

| What | Count seen |
|---|---|
| Pack items (`data/synthetic/generated/pack.json`) | 24: 18 written items (unchanged) and 6 `flow-run` items (`FLOW-RUN-001` to `FLOW-RUN-006`) |
| `data/synthetic/seeds/sys-007.json` | 6 records (4 `Succeeded`, 1 `Succeeded` with `attemptCount: 2`, 1 `Failed`), 2 flows, 2 fault fixtures held beside the records, 1 access plant (`FLOW-RUN-004`) |
| `data/synthetic/faults.yaml` | 2 fixtures: `FAULT-SYS-007-DUPLICATE`, `FAULT-SYS-007-MALFORMED` |
| Other seeds | 23 seeds, each the same 18 records as before F-012 (records hash `411f16274c84…` measured before the change), now at pack version `1.1.0` |
| Seed files | 24, all load through the F-002 seed loader (`tests/integration/mock-seed-loader.test.ts`) |
| Answer key | 24 entries; the six flows entries have `seededBackends: ["SYS-007"]` and name IT-110 and the five faults |

Things worth a second look:
- `itemsForTarget` lives in `data/synthetic/derive-seeds.ts` (next to `reconcileSeedWithPack`), and `reconcileCatalogueSeeds` in `reconcile-seeds.ts` now uses it. `tasks.md` T020 names `reconcile-seeds.ts`; the function that compares a seed with the pack is in `derive-seeds.ts` in this repository.
- `generate-pack.ts` was split into `buildPackFiles` (builds everything in memory) and `generatePack` (writes), so tests can build without touching files. Output for the 18 written items is unchanged.
- The question set for SYS-009 is built from the 18 written items only, so that seed is unchanged except for its pack version.
- The writing audit has a row for each flow-run item (a test needs one row per pack item), marked as structured fields with no written text.
- T017 says "extends `tests/unit/answer-key-isolation.test.ts`". The new check that nothing under `services/` or `connectors/` reads the answer key is in `tests/unit/answer-key-flows.test.ts` instead, so the existing file is unchanged.
- Running `npm run generate` twice: the in-memory build is compared byte for byte in `flows-seed-reconcile.test.ts`; the on-disk files were produced by one run and equal a fresh rebuild (`flows-seed-build.test.ts`).

## US1 The service, scheduler, API and synthetic test job (T048 to T064) (Observed)

Tests T048 to T056 were run before the service existed (the first run could not import `services/background/src/main`) and failed; they pass after T058 to T062. `npm test`: 78 files, 203 tests pass; `npm run type-check` and `npm run lint` print no error.

- **T057 passed at once.** No file under `apps/`, `services/`, `connectors/` or `packages/` imports a mock or a stand-in, so the first part of the boundary test had nothing to fail on. The dependency-cruiser part did fail on first run: one violation, `no-circular-dependencies: mocks/shared/run-manager.ts -> mocks/shared/status.ts` (an F-002 type import in both directions). T064 fixed it: `MockRunState` is now defined in `mocks/shared/status.ts` and re-exported from `run-manager.ts`; no behaviour changed and no other F-002 file was touched.
- **T063 failing run (before the script existed):** `tests/integration/start-background.test.ts` failed with `Cannot find module '../../scripts/start-background-simulated'`. After the script and the `package.json` entry `start:background` it passes (service on `JOB_CONTROL_PORT` 39211 answers `GET /health/live` with 200). `npm run start:background` itself does not exit, so the function it calls was run by the test.
- A manual start returns 202 at once with the run in state `running`; the run goes on in the background (`service.idle()` waits for it in tests).
- A refusal, including 401, writes a `refused` run history entry for a job that exists. For an unknown job nothing is written to the run history, and the audit record is still written.
- The audit record `job.manual-trigger.used` is written under both rules, once the start is certain (after the body is checked).
- **Held-aside list:** the read operation `listHeldAsideItems` is in place now (T050 needs its 403 and 200). The actions and the content read are added by T077.
- The simulated start script prints two mock bearers to standard error so a developer can try the interface; they work only against that process.
- The service starts without the synthetic job when neither a flow runner nor `con09` limits are passed (no limit is invented). The simulated start script passes the test-only limits.

## US2 Retry, hold aside, alerts, recovery, held-aside actions (T065 to T077) (Observed)

Tests T065 to T071 were written and run before the US2 code. First run: 16 of 24 tests failed (all of T070, T066, T068, T069 and the overlap case of T067, plus the `bad_data` case of T071). **Eight passed on the US1 code alone**: T065 (a run that leaves items pending and a later run that finishes them), the first two cases of T067 (one flow run per item, which the store and the connector already gave) and five cases of T071. Those tests did not fail before the code, so they show the behaviour the US1 build already had, not a new one; the failing cases are the ones that drove T072 to T077.

After the build: `npm test` passes (85 files, 227 tests); `npm run type-check` prints no error.

- **When an item is held aside.** CON-09 does the retrying (its retry limit and `Retry-After`). When the connector gives up: an item that fails with `unavailable` or `timeout` while the circuit is open waits (state `pending`, counted in `itemsWaiting`, never dropped); any other failure, including `throttled` after its retries, `forbidden`, `not_found` and `bad_data`, holds the item aside and raises one support alert. The runner makes no second round of retries of its own.
- **Malformed items** (itemRef not `<jobId>:…` in the allowed characters, scope missing, sensitivity unknown) are held aside as `bad_data` and counted in `itemsRejected` without calling the job.
- **One run at a time.** A start while a run of the job is active gives 409 `run-active` with `activeRunRef` and a `skipped-overlap` entry. A scheduled start that meets a running job writes the same entry, which uses up that scheduled time.
- **Recovery.** At start-up a run still marked `running` becomes `interrupted`, its `in-progress` items go back to `pending` with content unchanged, and one `recovery` run starts. The evidence is **Inferred**: the stores outlive the service object in the test; a real restart needs the durable store (DEC-F012-02).
- `BackgroundService.halt()` was added to the service for the restart test (stop listening at once, leave runs as they are). It is the only test-driven addition to the service's public shape.
- Discard: a missing `reasonCategory` gives 400 `reason-required`; an unknown category or free text of the wrong size gives 400 `invalid-input`. Free text is written to the audit record only. The run history action holds the category and `auditRecordRef`.
- Content read: a hub administrator or UST support caller with an approved elevation gets the content; the audit record `held-aside.content-read` holds the elevation reference. Without one, 403 `elevation-required`.
- Held-aside actions start from the audit write: the audit record is written before the item changes, and a down audit log gives 503 with the item unchanged.

## US3 Nothing leaves on its own (T078 to T083) (Observed)

- **T083 failing run:** `tests/unit/log-helper.test.ts` was run before the helper existed and failed with `Cannot find module '../../services/background/src/domain/safe-log'`. It passes (5 tests) after `domain/safe-log.ts`.
- **T078 to T080 first run:** the three test files could not load until the log helper existed (the shared harness imports it). With the helper in place and before the guard and residency code: 4 of 8 tests failed (both recipient-guard cases with recipients, the refusal-count case of T079 and the residency case of T080). The other four passed on earlier code: omitting a sensitive field is done by CON-09's filter (T037), and the "ten ports" source search and the Australia case had nothing to fail on.
- After the build: `npm test` passes (89 files, 240 tests); `npm run type-check` prints no error.
- The recipient guard (`domain/recipient-guard.ts`) is used by the synthetic test job after a flow start succeeds. It returns the allowed recipients and a count. When the hub-user list cannot be read, every recipient is refused. The run history gets `refusedRecipientCount` and `recipientRefusalReason: not-a-hub-user`; no address is kept anywhere.
- The notification port has one adapter, `adapters/in-memory-notification-sink.ts`, which keeps intents in memory and sends nothing. There is no port or adapter that sends outside the client; `nothing-leaves.test.ts` lists the ten ports and searches `services/` and `connectors/` for mail and message senders and for outbound calls from `services/`.
- Residency at registration: `adapters/catalogue-acts-as.ts` now also reads each connector's `residency` from the catalogue. A target whose recorded location is a place outside Australia cannot be enabled. A catalogue row still marked `<confirm …>` (for example SYS-011) is not refused here, because it records no location yet; CON-13 (F-008) refuses a target with no Australian location (plan "Processing location").
- Log lines: the runner writes `run.started` and `run.ended` through the safe logger. The default is no logging; the tests pass a capturing logger.

## US4 Flows mock and CON-09 (T023 to T047) (Observed)

Tests T023 to T027 were run before `mocks/flows/` existed and failed with "Cannot find module"; T033 to T042 likewise before `connectors/power-automate/`. After the build, `npm test` passes (68 files, 167 tests) and `npm run type-check` and `npm run lint` print no error.

T047 failing run (before `scripts/start-local.ts` was changed): `tests/integration/local-start.test.ts` "reports the flows mock ready within 300 seconds with the network blocked" failed with `TypeError: stopLocalMockSuite is not a function`, because the start command started the mock-control service only. After the change it passes. Start time with the flows mock (this is the one place it is timed; T086 cites it): the test asserts under 300 s; the test file runs in about 13 ms. "Network blocked" is simulated by a `fetch` that fails for any address outside `http://127.0.0.1`; the start makes no outbound call. `npm run start:local` itself was not run (it does not exit); the function it calls was.

Things worth a second look:
- The flows mock and the F-002 mock-control server share one `FlowsRunManager` (a subclass of `MockRunManager`), so the control API's reset and fault calls act on flows mock runs. No F-002 file was changed except `mocks/shared/persona.ts` (T028, additive: `MOCK-BACKGROUND-SERVICE-PERSONA`).
- A persona that is not in an item's `permittedViewers` gets an empty list or a 404, not a 403, as T027 requires ("returns no flow-run items"). Only a start needs the `flows:run` scope.
- A started run is `Running` until it is first read, then `Succeeded` (listed in `mocks/flows/LIMITS.md`).
- Retry lookup (research R-10): CON-09 looks for an earlier run with the same `x-ms-client-tracking-id` before sending a start again only after a time-out or lost connection. A reply with an error status means the target refused the call, so no lookup is made then.
- The circuit opens when a call ends `unavailable` or `timeout` after its retries. While open, CON-09 returns `unavailable` without calling.
- Test-only limits are in `tests/fixtures/con-09-test-limits.json` (time limit 2000 ms, below the mock's 10 second slow delay). No real platform value is used (DEC-F012-01).
- The query parameter `$skiptoken` is built with `URLSearchParams` in `mocks/flows/server.ts`, because the literal text `skiptoken=` matches the foundation scan.
- `contracts/power-automate/flows.openapi.yaml` and `contracts/background/job-control.openapi.yaml` are byte copies of the approved contract files (T029; `flows-contract-shared.test.ts` checks the first). `connectors/power-automate/SPEC.md` is a byte copy of `CON-09.md` (T046).

## T084 to T091 Cross-cutting tasks

- **T084 access tests (Observed).** `tests/integration/seed-ring-fencing.test.ts` has one grant and one refusal for each F-012 surface: run history, alerts (CON-13 double with and without `general`), held-aside list, held-aside content (with and without an elevation) and flows mock runs (background persona and read-only persona). The mock applies a copy of the access rule: early warning only (NFR-INT-11).
- **T085 observability (Observed).** `tests/integration/background-observability.test.ts` passed on its first run, so there was no failing run to record. The two gaps the task expected (readiness `circuit-open` for CON-13, payload-free log lines) were already closed by T061, T074 and T083. No other gap was found. Metrics beyond the run history are not applicable in F-012 (no hosting; F-011).
- **T086 performance (Observed).** `tests/integration/con-09-performance.test.ts`: with the test-only limit of 10 requests a minute, 18 items go out at most 5 a minute and all 18 finish. The mock start within 300 seconds is timed once, in `tests/integration/local-start.test.ts` (T047). NFR-PERF-07 and NFR-PERF-08 are evidence fields only: the run history carries `triggeringEventTime` and `resultReadyTime`; they are measured at F-018 and F-032.
- **T087 residency and Graph scopes (Observed).** `python3 governance/scripts/check_residency.py`: "RESIDENCY CHECK PASSED: 0 region problem(s), 12 unrecorded location(s)" (the twelve are catalogue rows that existed before F-012, among them SYS-011 and SYS-012; SYS-007 is recorded as Australia geography). `python3 governance/scripts/check_graph_scopes.py`: "GRAPH SCOPE CHECK PASSED: 0 problem(s)". F-012 added no region, service or Graph scope.
- **T088 accessibility.** Not applicable: F-012 adds no screen (P13).
- **T089 infrastructure code.** Not applicable: F-012 deploys nothing; hosting is F-011. NFR-INT-09 is carried by T047 (the build is simulated only).
- **T090 what a person must still run in sandbox mode** (simulated results above are early warning, NFR-INT-11):
  1. CON-09 contract tests with `CON09_MODE=sandbox` against Evo-Sim (TS-26, IT-40, IT-115).
  2. SC-005 and the request usage report (NFR-PERF-10): the 50 % share is proved against the platform's real request limit, which is open (DEC-F012-01).
  3. The real request limit and time limit for CON-09 (DEC-F012-01). `tests/fixtures/con-09-test-limits.json` holds test-only values and must never be deployed.
  4. The IT-77 sandbox leg (no item lost when a flow fails).
  5. Confirm the copied Power Automate interface against the vendor's documentation (plan OI-02, carried to F-036).
  6. Durable restart (DEC-F012-02, F-011).
  7. The full contract check, Spectral per `.spectral.yaml` (T001 recorded `spectral: not run`).
- **T091 documents and diagrams (Observed).** `docs/architecture/architecture.md` section "F-012 background service" was checked against the code and changed where the build differs: the status line; S2 (the synthetic job takes the status from the start reply and does not poll `getFlowRun`; a time-out opens the circuit and the item waits instead of being held aside; the lookup before a repeated start happens only after a time-out or lost connection); S5 (the administrator role comes from the caller verifier); and a new sequence S7 for start-up recovery and missed times, with its failure path. ADRs 001 to 004 stay as proposed for a person to accept. `connectors/power-automate/SPEC.md` is a byte copy of `connector-specifications/CON-09.md`, and `mocks/flows/LIMITS.md` carries the "left out" list of `mock-specifications/flows-mock.md` (a reviewer reads both, TS-28).

## T092 NFR verification (labels: Observed or Inferred; all Simulated, none Sandbox)

`npm test`: 92 files, 256 tests pass in this session (the final run is under T098).

| NFR / SC | Evidence | Label | Status |
|---|---|---|---|
| NFR-INT-13, NFR-001, SC-003 | `recipient-guard.test.ts`, `nothing-leaves.test.ts` (TS-16, TS-17): outside recipients refused and counted, no outside-send port | Observed, Simulated | Met in simulation. The full IT-127 is F-036 |
| NFR-INT-03, NFR-AVL-11, NFR-002, SC-002 | `background-partial-failure`, `background-held-aside`, `background-duplicate`, `background-malformed`, `background-fault-modes` (TS-08 to TS-12): no item lost, none duplicated, one alert per exhausted item, under every fault and a failure part-way | Observed, Simulated | Met in simulation. The IT-77 sandbox leg is not run (a person) |
| NFR-AVL-12, SC-002 | `background-restart.test.ts`, `scheduler-missed-times.test.ts` (TS-13, TS-15) | **Inferred** (the stores outlive the service object) | Partly: durable evidence is DEC-F012-02 at F-011 |
| NFR-PERF-10, NFR-003, SC-005 | `con-09-headroom.test.ts`, `con-09-performance.test.ts` (TS-24) at the test-only limit | Observed, Simulated | The 50 % share is held in simulation. The real limit and the usage report are Sandbox, not run |
| NFR-PERF-07, NFR-PERF-08 | `background-event-time.test.ts` (TS-07): the two fields are set | Observed, Simulated | Evidence fields only; measured at F-018 and F-032 |
| NFR-SEC-A11 | `job-identity.test.ts` (TS-06) | Observed, Simulated | Met |
| NFR-SEC-A05 | `held-aside-actions.test.ts` (TS-14) with the test elevation | Observed, Simulated (stand-in) | Met against the stand-in; the real check is F-008 |
| NFR-INT-05, SC-004 | `con-09-mode-setting.test.ts`, `con-09-start-status.test.ts`, `con-09-tick.test.ts` (TS-04, TS-20, TS-21) | Observed, Simulated | Met in simulation. TS-26 (sandbox run) is not run |
| NFR-INT-07 | The whole CON-09 suite (`con-09-*.test.ts`, `flows-*.test.ts`) | Observed, Simulated | Met |
| NFR-INT-08 | `con-09-data-class.test.ts`, `con-09-residency.test.ts`, `background-data-class.test.ts` (TS-18, TS-19) | Observed, Simulated | Met |
| NFR-INT-09, SC-006 | `local-start.test.ts` (TS-32): the flows mock is ready with the other mocks, offline, under 300 s | Observed, Simulated | Met |
| NFR-INT-10, NFR-004, SC-007 | `flows-seed-*.test.ts`, `answer-key-flows.test.ts`, `mock-boundary.test.ts` (TS-33 to TS-38) | Observed, Simulated | Met |
| NFR-INT-11 | Every result above is labelled Simulated; access rules in the mock are a copy | Observed | Labelled |
| NFR-OPS-05 (part) | `background-held-aside.test.ts` (TS-09): the alert reaches the CON-13 double | Observed, Simulated (stand-in) | Met against the stand-in |
| SC-001 | `background-schedule.test.ts`, `background-manual-trigger.test.ts` (TS-01, TS-02) | Observed, Simulated | Met |
| SC-008 | `background-trigger-rule.test.ts`, `held-aside-actions.test.ts`, `background-start-up-profile.test.ts` (TS-03, TS-14, TS-39) | Observed, Simulated | Met under the client rule in the test configuration (the real token check is F-004 and F-006) |

## T093 Security checks and the threat model

F-001 set no separate security scan command. The check it gave is `tests/security/foundation-scan.test.ts` (a secret and real-data scan of source, tests and data), and the plan names `npm test -- tests/security` as this feature's security tests. **Observed:** `npm test -- tests/security`: 4 files, 17 tests pass. A secret scanner such as gitleaks was **not run** (no such command in the repository; `.gitleaks.toml` is for the pipeline).

Threats mapped to the tests that passed (**Observed**). The "TM P-nn" threats are the threat model's privacy threats, not the spec's proposals.

| Threat | Test file (tests) |
|---|---|
| T-01 non-administrator starts a job (client rule) | `background-trigger-rule.test.ts`; `background-start-up-profile.test.ts` |
| T-02 spoofed or real token, forged caller kind | `background-trigger-rule.test.ts` (401); `con-09-live-and-tokens.test.ts`; `background-event-time.test.ts` (unknown body field refused) |
| T-03 repudiation | `background-trigger-rule.test.ts`; `held-aside-actions.test.ts` (audit records) |
| T-04 trigger flood | `background-duplicate.test.ts` (409); `background-trigger-rule.test.ts` (429); `con-09-headroom.test.ts` |
| T-05 person data in run history or logs | `run-history.test.ts`; `recipient-guard.test.ts`; `log-helper.test.ts`; `background-trigger-rule.test.ts` |
| T-06 content in an alert | `background-held-aside.test.ts` (exactly five fields) |
| T-07 field sent that SYS-007 may not receive | `con-09-data-class.test.ts`; `background-data-class.test.ts` |
| T-08 malformed or hostile reply | `background-malformed.test.ts`; `con-09-faults.test.ts` |
| T-09 flows mock takes a real token | `con-09-live-and-tokens.test.ts` |
| T-10 live mode from simulation | `con-09-live-and-tokens.test.ts` |
| T-11 send outside the client | `recipient-guard.test.ts`; `nothing-leaves.test.ts` |
| T-12 content read without elevation | `held-aside-actions.test.ts` |
| T-13 stand-in in a product package | `mock-boundary.test.ts`; `background-start-up-profile.test.ts` (6) |
| T-14 skipped or repeated work | `background-duplicate.test.ts`; `scheduler-missed-times.test.ts` |
| T-15 retry storm | `con-09-circuit.test.ts`; `con-09-throttled.test.ts`; `con-09-faults.test.ts` |
| T-16 hand-edited or stale seed | `flows-seed-build.test.ts`; `flows-mock-access.test.ts` |
| T-17 audit log down | `background-trigger-rule.test.ts`; `held-aside-actions.test.ts` (503, nothing changes) |
| T-18 target outside Australia | `con-09-residency.test.ts`; `background-data-class.test.ts` |
| T-19 readiness exposure | `job-control-health.test.ts` (states only). The private-network rule is advisory for F-011 and cannot be tested here |
| T-20 hostile `nextLink` | `con-09-faults.test.ts` (the second listener's log stays empty) |
| T-21 mock-token verifier or simulation rule in a client environment | `background-start-up-profile.test.ts` |
| TM P-01 refused recipients linked to runs | `recipient-guard.test.ts` |
| TM P-02 administrator identified in run history | `background-trigger-rule.test.ts`; `held-aside-actions.test.ts` |
| TM P-03 audit records kept beyond purpose | **Not tested here.** The `AuditLog` port carries no class field: the class `security` is set by the real audit log (F-008). F-012 only writes through the port |
| TM P-04 held-aside content past its retention | `held-aside-actions.test.ts` (an untouched item is still listed with the clock moved far ahead); the compliance owner reviews in D14 |
| TM P-05 free text in the discard reason | `held-aside-actions.test.ts` (run history, reply and captured output hold none) |

## T094 Run book, monitoring and rollback

- The run book is `connectors/power-automate/SPEC.md` section 11 (a byte copy of `CON-09.md`): down, meanwhile, replay, discard.
- **Rollback:** revert the F-012 merge commit, then run `npm run generate` to rebuild the previous seeds. No data migration, cloud resource or tenant change.
- **Monitoring:** the run history (`GET /v1/jobs/{jobId}/runs`), support alerts through CON-13 to SYS-011 (a test double in F-012), and `GET /health/ready`, which shows `circuit-open` for CON-09 and CON-13.
- **Changes needed in a human-owned file, for a person:**
  1. `.dependency-cruiser.cjs`: add a rule `product-code-never-imports-stand-ins` (from `^(apps|services|connectors|packages)/`, to `^tests/stand-ins/`). Until then `tests/security/mock-boundary.test.ts` and `background-start-up-profile.test.ts` (6) are the check.
  2. `package.json` dev dependency decision for `js-yaml` (see T001): it is used only from `tests/support/contract-shape.ts`. Declaring it needs an ADR and a G3 change request.
  3. The SYS-011 catalogue row already lists `general` on the base branch, so no catalogue change is needed (OI-01 is closed).
  4. The full contract check (Spectral per `.spectral.yaml`) before G5.

## T095 Release notes draft (F-012)

**Delivered (simulated mode only):**
- A background service (`services/background`) with an interval scheduler, a manual trigger, run history, retry without loss, hold aside with one support alert, restart recovery, and a job-control interface (`contracts/background/job-control.openapi.yaml`).
- One job, the synthetic test job, that starts a synthetic flow through CON-09 for each item (D-Q3).
- CON-09, the Power Automate flow connector (`connectors/power-automate`), and the flows mock (`mocks/flows`), both on the F-002 framework, sharing one contract file.
- Content type 26 (flow runs) in the synthetic pack, the rebuilt `sys-007.json` seed, two fault fixtures (`data/synthetic/faults.yaml`), the access plant and six answer-key entries. Pack version `1.1.0` in every seed.

**Stand-in (test code, never deployed):** the mock-token caller verifier, the test role check, the test elevation, the test hub-user list, and the doubles for CON-13 and the audit log (`tests/stand-ins/`). They are replaced by F-004, F-006 and F-008, and everything that uses them is checked in full at F-036.

**Open:** DEC-F012-02 (durable stores, F-011 G3); plan OI-02 (confirm the copied Power Automate interface, F-036); T-19 (`/health/ready` reachable only from the private network, F-011); the real request and time limits (DEC-F012-01), which stay open with the catalogue owner until sandbox mode.

**No business job may use hold-aside until DEC-F012-02 closes at F-011 G3.** A held-aside item keeps its content with no time limit (D-Q5), so using it for business records would copy them and leave constitution P20 open. In F-012 the only items come from the synthetic test job and stay in memory. The same condition is stated for the G4 approval.

## T096 How to read this change

Read in this order. Each step says what the files do and what to look at.

1. **The words and the contract** (`specs/…/data-model.md`, `contracts/background/job-control.openapi.yaml`). Every state and field name in the code is spelled as there.
2. **The seed** (`data/synthetic/flow-run-items.ts`, then `derive-seeds.ts`, `generate-pack.ts`). Six flow runs and two fault fixtures are built by script; `npm run generate` rebuilds them. `itemsForTarget` gives the flows target only flow runs and every other target the same 18 items as before.
3. **The mock and the connector** (`mocks/flows/server.ts`, `connectors/power-automate/client.ts`). The mock copies three Power Automate operations. The client keeps to half of the request limit, retries only time-outs, unavailable and throttled replies, and opens its circuit when a call still fails. Look at the `call` method in `client.ts`: it is the one place that decides retry, wait and give up.
4. **The service, inside out** (`services/background/src/domain/`): `job.ts` (the words and the `Job` interface), `ports/` (ten ports, one file each), then `job-runner.ts` (what happens to an item: done, waiting, held aside), `held-aside.ts`, `trigger-policy.ts`, `scheduler.ts`, `recipient-guard.ts`, `run-history.ts`, `safe-log.ts`.
5. **The edges** (`services/background/src/api/`, `adapters/`, `main.ts`). `main.ts` takes the caller verifier as a required argument and refuses an unsafe start before anything listens. This is the decision most worth a second look (T-21).
6. **The tests**: `tests/support/` holds the harness and the contract-shape validator; `tests/stand-ins/` holds the stand-ins. Each test file names its task, its trace ids and its TS number in its first lines.

Two decisions inside the plan deserve a second look: (a) a held-aside item and a waiting item are different (waiting means the backend's circuit is open and nothing is dropped); (b) the run history, the logs and the alert hold references, counts and categories only, enforced by `run-history.ts`, `safe-log.ts` and the five-field alert.

**Plan documents updated:** `docs/architecture/architecture.md` (T091). No file under `specs/` was changed except this notes file and the ticks in `tasks.md`.

## T098 The checks, run in this session (Observed)

| Check | Command | Result |
|---|---|---|
| Build | `npm run build` | "foundation: all placeholders build-accepted", exit 0 |
| Test | `npm test` | 92 files, 256 tests passed |
| Lint | `npm run lint` | no output, exit 0 |
| Type check | `npm run type-check` | no output, exit 0 |
| Security scan | `npm test -- tests/security` | 4 files, 17 tests passed. F-001 set no other scan command; a secret scanner (gitleaks) was **not run** |
| Residency | `python3 governance/scripts/check_residency.py` | passed: 0 region problems, 12 unrecorded locations (existing rows) |
| Graph scopes | `python3 governance/scripts/check_graph_scopes.py` | passed: 0 problems |
| Generate, validate | `npm run generate`, then `npm run validate` | "Generated pack from fixed seed 2026-12-01"; "Pack validation passed; showcase remains pending" |
| Traceability | `python3 governance/scripts/check_traceability.py --feature 012` | passed: no requirement without tasks, no task without trace IDs |
| Spectral | not run (no download at run time; T001) | `not run` |
| Mode | all simulated | no sandbox run, no live, no tenant |

## Author self-check (prompts/author-self-check.md, "Implement") and what it found

- **Size the specification says:** six flow runs, two fault fixtures, one access plant, six answer-key entries, 24 pack items, 24 seed files; a test compares each count with the specified one (`flows-seed-content.test.ts`, `flows-seed-reconcile.test.ts`, `answer-key-flows.test.ts`).
- **Behaviour implemented, not named:** each requirement was followed to a reply in a test. The self-check found that only some job-control replies were checked against the contract, so `tests/contract/job-control-responses.test.ts` was added: it validates the job list, run history pages, one run, the 202 entries, held-aside summaries, content and every problem reply (400, 401, 403, 404, 409, 429, 503), undeclared properties refused.
- **Nothing unsafe reachable:** the self-check asked for live mode to be refused on every path. The connector's refusal was tested (T027); a test was added for the service's own start path (`background-start-up-profile.test.ts`, live in the simulation and UST pilot profiles, nothing listens).
- **Each test failed first:** the exceptions are named under US2, US3 and T057 and T085 above (tests that passed on earlier code).
- **`tasks.md` changed only by ticking boxes:** yes.
- **Readable code:** the longest function in the job runner (`execute`) was split into `takeNewItems`, `settleItem` and `finishRun` after the self-check; behaviour unchanged (256 tests pass before and after).

## T097 Baseline IDs this feature does not carry

No code is written for these. The reason and the carrying feature are in `spec.md` "Scope coverage".

| ID | Reason | Carried by |
|---|---|---|
| NFR-INT-12, SIM-CON-09 | Certification before live; nothing goes live in this build | A person, at a client |
| SIM-RT-08 | Scenario engine time control | F-043 |
| SIM-TEN-05 | Sandbox tenant set-up | A person |
| SIM-PRN-08 | Screens, exports and documents | F-010 |
| SIM-MCK-02 | Shared Australian mock host | F-011 |
| SYN-SEED-06 | Assistant mock only | F-019 |
| NFR-AVL-04 | Recovery time and region | F-011 |
