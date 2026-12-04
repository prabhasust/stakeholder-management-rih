# Tasks: Joiners, movers and leavers (F-009)

**Input**: `specs/009-joiners-movers-and-leavers/`: `plan.md`, `spec.md`, `data-model.md`, `research.md`,
`quickstart.md`, `test-strategy.md`, `threat-model.md`, `nfr-verification-plan.md`, `ring-fencing-residency.md`,
`connector-specification-con-01-f009.md`, `mock-specification-identity-f009.md`, `contracts/`, `architecture/`
(ADR-001 to ADR-006). G3 approved 2026-12-04 (`governance/approvals/009-joiners-movers-and-leavers/G3.yaml`).

**Status**: Ready for review (G4), revised for tasks feedback 1 (`review/tasks-feedback-1.md`, 2026-12-04; every
point applied, no task added). Statements are labelled **Source** (with ID), **Assumption** or **Proposal**.
The task list itself is a **Proposal** for the G4 approver.

**Task line format**: `- [ ] T### [P?] [US#?] [FR-###, …] Description — path; test T###`.
- A task that starts "Write failing test" writes the test, runs it and sees it fail for the stated reason. The build
  task after it names it ("test T###") and makes it pass. Record each first failing run (the command and the failure
  seen) in `implementation-notes.md` as **Observed** evidence (constitution P10). A case not seen to fail first is
  reported there as a P10 gap.
- Test ids (`TS-F009-…`) are those of `test-strategy.md`. Each test name starts with the test id and the trace id,
  for example `it("TS-F009-CONF-03 FR-002 refuses an old token after removal from every hub group as not_allowed", …)`.
- Each test asserts what a caller observes: a status, a problem `type`, a header, a body, an event at the security
  monitoring mock, a mock's status or log, or a count. "The function exists" is never a test.
- `[P]` means the task touches no file another open task touches and waits on no open task.
- Task lines write the test-strategy ids for the two simulation tests as `TS-F009-SIM/01` and `TS-F009-SIM/02`.
  This is because `check_traceability.py` reads `SIM-` followed by two digits as an Integration Simulation
  Specification ID. In code, the test names use the test-strategy spelling (`TS-F009-SIM-01`, `TS-F009-SIM-02`).
- IDs written "F-004 FR-0nn" or "F-008 FR-0nn" are other features' requirements that this spec cites. The task
  re-uses or keeps them unchanged. They are not F-009 requirements.

**Mode**: simulated only (NFR-003). No connector is set to live. Nothing signs in to a client tenant. Nothing is
deployed. Sandbox runs are for a person (T049).

**Commands** (**Source**: plan "Commands", Observed in `package.json`; none added): install `npm ci`; build
`npm run build`; lint `npm run lint`; type check `npm run type-check`; test `npm test`; security tests
`npm test -- tests/security`; generate `npm run generate`; validate pack `npm run validate`; local landscape
`npm run start:local`; scenario `npm run scenario -- tests/scenarios/f009/every-change-kind.yaml --mode step`; web
end to end `npm run test:e2e`; offline suite `npx vitest run --config vitest.offline.config.ts`; Graph scopes
`python3 governance/scripts/check_graph_scopes.py`; residency `python3 governance/scripts/check_residency.py`;
traceability `python3 governance/scripts/check_traceability.py --feature 009 --stage tasks`; one test file
`npx vitest run tests/unit/confirm-membership.test.ts`.

**Never written by a task** (human-owned, `AGENTS.md`): `AGENTS.md`, `CLAUDE.md`, `.github/**`, `governance/**`,
`prompts/**`, `policy/**`, `.dependency-cruiser.cjs`, `.spectral.yaml`, `.specify/memory/constitution.md`, and the
`environments/` profiles (DEC-F009-07). No task needs a CI workflow, so nothing goes to `pipeline/proposed/`. The
plan documents T002 and T003 change (`data-model.md`, `contracts/directory-access-port.md`,
`contracts/bff-job-control-relay.openapi.yaml`) are documents the approved tasks tell the implementer to update
(G3 carry-ins 1 to 4). They are listed in `implementation-notes.md`, and a person re-approves them at the code gate.

**Stop conditions for the implementer** (**Source**: plan DEC-F009-06 to 08; G3 notes):
- T001 fails (F-006 or F-007 is not merged into `sdd/F-009`) → stop with a G01 stop note. No other task starts.
- DEC-F009-08 (a person confirms the Graph `members` and `users/{id}` `$select=id,accountEnabled` copies) is open →
  carry on in simulated mode. Sandbox (T049) waits for it.
- Any task would edit a human-owned file → stop. Put what is needed in the hand-off list (T060).

**Size**: 60 tasks, within the "about 60" G3 asked for. No story is split into a follow-up feature. If the G4
approver wants fewer, the plan's proposed split is **Story 6, support elevation** (T050 to T055, about 6 tasks). It
is self-contained and fails closed without it: a support administrator with no check gets nothing.

## Coverage

Every requirement ID the spec carries is listed, as `check_traceability.py` reads them. "Test tasks" are the
"Write failing test" tasks. A "—" means a document, a scan or a person's action carries the ID, not a failing test.
**Out of scope or carried, recorded in T004**: FS-DQ-03 (F-031), NFR-SEC-A08 (client process; F-036), FS-R2-18
(IT-60, Release 2), NFR-SEC-A13 (licence flag; no licensed identity feature relied on), FS-ACC-05 (F-006's access
model, consumed unchanged).

| FR / NFR / baseline ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T001, T002, T019, T022, T025, T031, T032, T033, T034 | T019, T025, T032 |
| FR-002 | T002, T003, T025, T031, T032, T034 | T025, T032 |
| FR-003 | T002, T020, T024, T025, T031, T032, T034 | T020, T025, T032 |
| FR-004 | T019, T022, T026, T031, T037, T038 | T019, T026, T037 |
| FR-005 | T001, T027, T031, T032, T039, T040, T041 | T027, T032, T039, T040 |
| FR-006 | T026, T028, T031, T032, T033 | T026, T028, T032 |
| FR-007 | T005, T006, T019, T029, T031, T060 | T005, T019, T029 |
| FR-008 | T030, T035, T036 | T030, T035 |
| FR-009 | T027 | T027 (no build task: F-009 adds no write path; the test proves records are unchanged) |
| FR-010 | T016, T018, T019, T020, T022, T024, T029, T030, T031 | T016, T019, T020, T029, T030 |
| FR-011 | T020, T021, T022, T023, T025, T029, T031, T042, T044 | T020, T021, T025, T029, T042 |
| FR-012 | T017, T018, T024, T030, T056, T058, T060 | T017, T030 |
| FR-013 | T020, T024, T045, T047 | T020, T045 |
| FR-014 | T011, T013 | T011 |
| FR-015 | T011, T013, T015, T016, T018, T056 | T011, T015, T016 |
| FR-016 | T011, T013, T056 | T011 |
| FR-017 | T012, T014, T046, T047, T048 | T012, T046 |
| FR-018 | T046, T049 | T046 |
| FR-019 | T007, T009, T046, T048, T052 | T007, T046, T052 |
| FR-020 | T007, T010 | T007 |
| FR-021 | T007, T008 | T007 |
| FR-022 | T007, T009 | T007 |
| FR-023 | T007, T009, T060 | T007 |
| FR-024 | T007, T009 | T007 |
| FR-025 | T005, T006, T021, T023, T043, T044, T059 | T005, T021, T043 |
| FR-026 | T001, T051, T052, T054, T055 | T051, T052 |
| FR-027 | T005, T006, T017, T050, T053 | T005, T017, T050 |
| FR-028 | T052, T054, T055 | T052 |
| FR-029 | T052, T053, T055 | T052 |
| FR-030 (F-008, removal fails) | T052, T053 | T052 |
| FR-033 (F-004, review record) | T007, T009 | T007 |
| FR-034 (F-004, `no_hub_group`) | T025, T026 | T025, T026 |
| FR-035 (F-004, disabled account) | T007, T025 | T007, T025 |
| FR-036 (F-004, seed history) | T007 | T007 |
| FS-ACC-01, FS-ACC-02, FS-ACC-04 | T028 | T028 |
| FS-ACC-03 | T027 | T027 |
| FS-ACC-05 | T004 | — (F-006, consumed) |
| FS-ACC-07 | T039, T041 | T039 |
| FS-ACC-09 | T025, T031 | T025 |
| FS-ACC-10 | T052 | T052 |
| FS-DM-08 | T027 | T027 |
| FS-DQ-03 | T004 | — (out of scope, F-031) |
| FS-R2-18 | T004 | — (out of scope, Release 2) |
| NFR-001 | T005, T029, T057 | T005, T029 |
| NFR-002 | T035, T057 | T035 |
| NFR-003 | T007, T057 | T007, T057 |
| NFR-ARC-10 | T005, T006 | T005 |
| NFR-AVL-11 | T029, T043, T059 | T029, T043 |
| NFR-DAT-09 | T027 | T027 |
| NFR-INT-03 | T016, T024 | T016 |
| NFR-INT-06 | T017, T058 | T017 |
| NFR-INT-09 | T057 | T057 |
| NFR-INT-10 | T011, T057 | T011 |
| NFR-INT-11 | T049, T057 | — (sandbox by a person) |
| NFR-RF-01 | T027, T040 | T027, T040 |
| NFR-RF-03 | T052 | T052 |
| NFR-SEC-A03 | T026 | T026 |
| NFR-SEC-A04 | T025 | T025 |
| NFR-SEC-A05 | T052 | T052 |
| NFR-SEC-A08 | T004 | — (out of scope) |
| NFR-SEC-A11 | T017, T058 | T017 |
| NFR-SEC-A13 | T004 | — (licence flag) |
| NFR-SEC-D07 | T007, T057 | T007 |
| NFR-SEC-L01 | T021, T025, T029, T031, T042 | T021, T025, T029, T042 |
| NFR-SEC-L02 | T042 | T042 |
| NFR-SEC-L03 | T021, T043 | T021, T043 |
| NFR-UX-01, NFR-UX-09 | T035 | T035 |
| SIM-CON-04 | T016 | T016 |
| SIM-CON-05 | T016, T018 | T016 |
| SIM-CON-08 | T015 | T015 |
| SIM-DAT-01, SIM-DAT-03 | T007 | T007 |
| SIM-DAT-10 | T046, T049 | T046 |
| SIM-M365-01 | T011, T013, T015 | T011, T015 |
| SIM-M365-03 | T013 | — (not triggered: no change notifications) |
| SIM-M365-04, SIM-M365-05 | T011 | T011 |
| SIM-MCK-04, SIM-MCK-07 | T011 | T011 |
| SIM-MCK-05 | T016, T029 | T016, T029 |
| SIM-MCK-06, SIM-MCK-15 | T011, T050 | T011, T050 |
| SIM-RT-01 | T012, T014 | T012 |
| SIM-RT-03, SIM-RT-08 | T045 | T045 |
| SIM-RT-04 | T045, T047 | T045 |
| SIM-RT-06 | T012, T048 | T012 |
| SIM-RT-07 | T046 | T046 |
| SYN-CHK-15, SYN-CHK-16 | T007 | T007 |
| SYN-GEN-06 | T007, T009 | T007 |
| SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 | T007, T008 | T007 |
| SYN-PRN-02 | T028 | T028 |
| SYN-PRN-07 | T007, T009 | T007 |
| SYN-SAF-01, SYN-SAF-09, SYN-SAF-10 | T007 | T007 |
| SYN-SEED-01 | T007, T009 | T007 |
| SYN-SEED-02 to SYN-SEED-05 | T007 | T007 |
| SYN-TIM-01 | T007, T009 | T007 |

## Required task types

| Type | Tasks | Note |
|---|---|---|
| Contract files and contract tests | T003, T015, T030, T032 | Contract files exist since G3. Tests come before code |
| Unit tests, then the code | T019 to T024, T051, T054 | |
| Access tests: the grant and the refusal for each rule; ring-fencing pack | T025 to T029, T032, T039, T040, T052 | T040 adds the mover case to every surface in F-006's pack |
| Mock service and its seed, before the connector | T011 to T014 (identity mock), T053 (PAM mock) | Both mocks exist. F-009 extends them in `mocks/`, never mixed with connector code |
| Connector work in simulated mode: D11, mapping, contract tests, five fault modes, data class filter | T015 to T018, T056 | Five fault modes for both `listGroupMemberAccounts` and `getUserAccount` (T016). Request identifier for both reads (T015). Data class filter: T017 (support group refused, Q7). T056 copies the D11 and D15 delta rows into the F-004 files |
| Note of what a person runs in sandbox | T049 | IT-02, IT-03, IT-04, IT-115; IT-24, IT-36, IT-74 gap |
| Accessibility for each new screen | T035 | No new screen. The changed message is checked with axe |
| Observability: correlation ID, logs, metrics, alerts | T015, T022, T024, T025, T029, T043, T059 | Correlation id unchanged (F-004); T015 proves it reaches CON-01 and the mock as `client-request-id`. Each refusal writes one F-004 FR-011 log entry with its reason (T025, T029). Pick-up log lines hold counts and categories only. Alert = F-008's "Flow failure" rule |
| Security: threat-model controls and their tests; scans | T017, T030, T058 | Every T-xx and P-xx maps to a test, except T-13 (accepted decision) |
| Residency check | T057 | No new component outside the backend; no new region |
| Performance test for each budget the plan names | T043 (TS-F009-PRF-01) | **Not applicable as a gate**: the plan names no budget (P12). Timings are reported as early warning |
| Infrastructure code | — | **Not applicable**: no new resource, region or service (plan "Processing location") |
| Documents and diagrams | T002, T003, T056, T059, T060 | Architecture section and ADRs were written at plan. T056 checks they match the code |

## Phase 1: Setup and preconditions

- [X] T001 [FR-001, FR-005, FR-026] Check the merge precondition (DEC-F009-06): confirm that `services/bff/src/access/access-controlled-records.ts`, `services/bff/src/documents/`, `packages/access-model/` (F-006 and F-007), `services/background/src/adapters/access-decision-source.ts` (needed by T033), F-006's `ring-fencing-surfaces.ts` and `tests/security/access-ring-fencing-pack.test.ts` (needed by T040) exist on `sdd/F-009` (they arrive when the coordinator merges F-006 into this branch before implement), and that `npm run build && npm test` passes before any F-009 change. If not, stop with a G01 stop note in `specs/009-joiners-movers-and-leavers/stop-note.md`. Record the merge commits and F-007's documents seed configuration path in `specs/009-joiners-movers-and-leavers/implementation-notes.md` — test: the command output recorded there
- [X] T002 [FR-001, FR-002, FR-003] Apply G3 carry-ins 1, 3 and 4 to the plan documents. (1) In `data-model.md` §11 and `contracts/directory-access-port.md` §7a: the relay passes the caller's identity in the form F-012 accepts (an on-behalf-of token when hosted, the mock token in simulation), never the backend's bearer unchanged. `JobControlRelayDeps` gains `tokenFor(caller)`. F-012's audience check is not widened. (3) Move `data-model.md` §11 to the end so sections run in order. (4) In `data-model.md` §1: a re-enabled user with no group keeps getting 401 until the next restart (both outcomes refuse), and a run that fails on `getUserAccount` keeps the old record (fail closed), with the late pick-up event covering it. List both files in `implementation-notes.md` — `specs/009-joiners-movers-and-leavers/data-model.md`, `specs/009-joiners-movers-and-leavers/contracts/directory-access-port.md`; test: T032 and T034 use `tokenFor`
- [X] T003 [P] [FR-002] Apply G3 carry-in 2: add a 400 response (F-004 problem body) to `relayGetRun` and `relaySendBackHeldAsideItem`. List the file in `implementation-notes.md` — `specs/009-joiners-movers-and-leavers/contracts/bff-job-control-relay.openapi.yaml`; test: T032 (TS-F009-JOB-04 validates every reply against it)
- [X] T004 [P] [FS-DQ-03, NFR-SEC-A08, FS-R2-18, NFR-SEC-A13, FS-ACC-05] Start `implementation-notes.md` with: a "How to read this change" section (one paragraph per user story, filled as tasks finish); a "Plan documents updated" list; and an "Out of scope or carried" table giving each of these five IDs, its reason and its carrying feature, as the spec's Scope coverage gives them — `specs/009-joiners-movers-and-leavers/implementation-notes.md`; test: none (document)

## Phase 2: Foundational (blocks every user story)

Pick-up settings, the pack, the identity mock, CON-01, the membership rules, events and health, and the
confirmation seam. Story phases add only what each story needs beyond the seam. The seam's acceptance tests
(T025 to T030) are written **before** the seam (T031), so each fails first.

### A. Settings (environment profile 1.3.0, CR-F009-02)

- [X] T005 [FR-007, FR-025, FR-027, NFR-ARC-10, NFR-001] Write failing test TS-F009-HLT-04: the profile loader refuses `everyMinutes` 31, `membershipMaxAgeMinutes` 61, `alertAfterMinutes` ≥ `membershipMaxAgeMinutes`, a hub group or `hubGroupRoles` group missing from `groupIds`, F-008's `supportGroupId` inside `groupIds`, `retryLimit` 6, a `jobControl.baseUrl` that is a loopback `http` address in a non-simulated profile, and a `jobControl.baseUrl` that does not match the `baseUrl` pattern in `contracts/environment-profile-directory-pickup.schema.json` (`^(http://127\.0\.0\.1:[0-9]{2,5}|https://[A-Za-z0-9.-]{1,200}(:[0-9]{2,5})?)/?$`; for example `http://10.0.0.5:8080` or `ftp://host`). `startBackend` with no `directoryPickup` refuses to start. Each case asserts the loader's error message names the setting — `tests/unit/environment-profile.test.ts`
- [X] T006 [FR-007, FR-025, FR-027, NFR-ARC-10] Add `directoryPickup` and `jobControl` to profile schema 1.3.0, taking `contracts/environment-profile-directory-pickup.schema.json` and data-model §7 defaults (15, 60, 30, 20, 3). Write the loader rules in `pickup-settings.ts`. Add both blocks to every fixture profile under `tests/fixtures/environment-profiles/` (never `environments/`, DEC-F009-07) — `specs/010-web-app-shell/contracts/environment-profile.schema.json`, `services/bff/src/config/environment-profile.ts`, `services/bff/src/directory-access/pickup-settings.ts`, `tests/fixtures/environment-profiles/*.json`; test T005

### B. Synthetic data pack 2.5.0 and answer key (generated, never hand-written)

- [X] T007 [P] [FR-019, FR-020, FR-021, FR-022, FR-023, FR-024, NFR-003, NFR-SEC-D07, SYN-SEED-01, SYN-SEED-02, SYN-SEED-03, SYN-SEED-04, SYN-SEED-05, SYN-CHK-15, SYN-CHK-16, SYN-SAF-01, SYN-SAF-09, SYN-SAF-10, SIM-DAT-01, SIM-DAT-03, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06, SYN-TIM-01, SYN-PRN-07, SYN-GEN-06, F-004 FR-033, FR-035, FR-036] Write failing tests TS-F009-GEN-01 to GEN-06. GEN-01: at least one record of each of the 12 `changeKind`s (14 records); every person in the cast; simulation domains only; `simulated: true`; no identifier patterns; history records at T−45 (`history_leave`) and T−30 (`history_join`) match the F-004 seed. GEN-02: two builds byte-identical. GEN-03: at least 18 answer-key entries, one per change and elevation scenario, written before generation; every change entry's `seededBackends` holds `SYS-001` and every elevation entry's holds `SYS-012` (FR-021); no product module imports the answer key. GEN-04: FR-020 minimum counts, and every seed item carries scope, sensitivity, responsible person, who may see it and pack version 2.5.0. GEN-05: generation logged; seeds refused without review record `GEN-009`. GEN-06: F-004 account-kind counts (43, 25, 1, 1) and directory checks unchanged — `tests/unit/f009-pack.test.ts`
- [X] T008 [FR-021, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06] Write the generator configuration (seeded user picks by persona and account kind, no names) and the answer-key writer. The writer writes each entry (user, change, `expectedBefore`, `expectedAfterHour` or `expectedDuring` and `expectedFromApprovedEnd`, `seededBackends`, `tests`) **before** the change records are generated, valid against `contracts/access-change-answer-key.schema.json` — `data/synthetic/config/directory-changes.json`, `data/synthetic/directory/access-change-answer-key.ts`, `data/synthetic/answer-key/access-change-answer-key.json`; test T007 (GEN-03)
- [X] T009 [FR-019, FR-022, FR-023, FR-024, SYN-TIM-01, SYN-PRN-07, SYN-GEN-06, SYN-SEED-01, F-004 FR-033] Write the change-record generator: 14 records valid against `contracts/directory-change-records.schema.json`, `changeId` stable, dates as offsets from T, run-time records starting from a seeded account state. Call it from `generate-pack.ts`. Set pack version 2.5.0. Append to the generation log. Refuse to load seeds without review record `GEN-009` (the record itself is a person's, listed in T060). Run `npm run generate` and `npm run validate` — `data/synthetic/directory/generate-directory-changes.ts`, `data/synthetic/generate-pack.ts`, `data/synthetic/config/pack.json`, `data/synthetic/directory/generation-log.json`, `data/synthetic/seeds/sys-001-changes.json`; test T007 (GEN-01, 02, 05, 06)
- [X] T010 [FR-020] Extend the existing generator configuration for data-model §9: records whose responsible person is a `leaver_removed`, `leaver_disabled` or `mover` user; at least one document of a record in each of Network and Retail-facing; one Ministerial – restricted record in a scope an elevation opens and one in a scope it does not. Answer-key `seededBackends` gain SYS-004 and SYS-006 where used. Regenerate — `data/synthetic/hub-records.ts`, F-007's documents seed configuration (path recorded in T001), `data/synthetic/config/directory-changes.json`; test T007 (GEN-04)

### C. Identity mock 1.1.0 (mock before connector; ADR-005)

- [X] T011 [P] [FR-014, FR-015, FR-016, SIM-MCK-04, SIM-MCK-06, SIM-MCK-07, SIM-MCK-15, SIM-M365-01, SIM-M365-04, SIM-M365-05, NFR-INT-10] Write failing tests. Graph copy: `GET /groups/{id}/members?$select=id,accountEnabled` returns pages joined by `@odata.nextLink` with only `id` and `accountEnabled`; `GET /users/{id}?$select=id,accountEnabled` returns the account; an unknown id gets 404 in the Graph error format. TS-F009-MCK-01: each of `enable_account`, `disable_account`, `add_membership`, `remove_membership` is applied (next token or members read shows it), appears in the request log and is undone on reset; a repeated change replies `applied: false`. TS-F009-MCK-02: no bearer, a real-format JWT and a Graph application token each get 401 on the change route; a mock token against a sandbox-profile backend gets 401 `mock_token_refused`. TS-F009-MCK-03: the status reply has no joiner/mover/leaver row in `leftOut` and both `cannotProve` lines — `tests/integration/identity-mock-changes.test.ts`
- [X] T012 [P] [FR-017, SIM-RT-01, SIM-RT-06] Write failing test TS-F009-MCK-04: engine `identity.change` steps `joiner`, `mover` and `leaver` for planned change records are applied by the identity mock and reported with expected and actual results; a step with no planned change record gets 422, shown in the run report, and changes nothing (threat T-17) — `tests/integration/identity-engine-intake.test.ts`
- [X] T013 [FR-014, FR-015, FR-016, SIM-M365-01, SIM-M365-03] Build the change operation and reads to `contracts/identity-mock-directory-changes.openapi.yaml`: `applyDirectoryChange` in run state; the control route (mock-token only, per run); `GET /groups/{id}/members?$select=id,accountEnabled` with Graph paging and error format; `GET /users/{id}?$select=id,accountEnabled`; status lists. No change notifications are added (SIM-M365-03 is not triggered: the pick-up reads on a schedule) — `mocks/identity/identity-run-state.ts`, `mocks/identity/directory-change-route.ts`, `mocks/identity/graph-routes.ts`, `mocks/identity/status-route.ts`, `mocks/identity/identity-mock-server.ts`; test T011
- [X] T014 [FR-017, SIM-RT-01] Build the SYS-001 engine intake for `identity.change`. It applies only a planned change record from `sys-001-changes.json` and registers as F-043 expects targets to — `mocks/identity/identity-engine-intake.ts`, `mocks/scenario-engine/target-map.ts`; test T012

### D. CON-01 additions (D11 delta; contract and five fault modes)

- [X] T015 [P] [FR-015, SIM-M365-01, SIM-CON-08] Write failing test TS-F009-CON-01: `listGroupMemberAccounts` and `getUserAccount` requests and replies match the contract; paging across 3 pages returns every member once; a next link to another origin is refused and not followed (threat T-08); replies carry `objectId` and `accountEnabled` only. Request identifier (E05 check 5): for each of `listGroupMemberAccounts` and `getUserAccount`, the request identifier passed in reaches the CON-01 diagnostics and appears in the identity mock log as `client-request-id` on every request of the call, retries and pages included — `tests/contract/con-01-member-accounts.test.ts`, `tests/integration/con-01-request-id.test.ts`
- [X] T016 [P] [FR-010, FR-015, SIM-MCK-05, SIM-CON-04, SIM-CON-05, NFR-INT-03] Write failing test TS-F009-CON-02: the five SIM-MCK-05 fault modes for **both** new reads (FR-015, SC-012, CON-01 delta §7), counted in the identity mock log. For `listGroupMemberAccounts` and for `getUserAccount` each: `down` → `unavailable` after 1 + 3 requests; `slow` (10 s) → succeeds within the 20 s limit; `throttled` within `retryLimit` (429 with `Retry-After` 30 s on the first request only) → waits at least 30 s, then succeeds; `throttled` beyond `retryLimit` (429 on every request) → `throttled` after 1 + 3 requests, each retry at least `Retry-After` after the last; `bad_data` → `bad_data` after exactly 1 request (not retried). `duplicate` → each member counted once (`listGroupMemberAccounts`), exactly one account returned (`getUserAccount`). `getUserAccount` on an unknown id → 404 → `not_found` after exactly 1 request (not retried) — `tests/integration/con-01-member-accounts-faults.test.ts`
- [X] T017 [P] [FR-012, FR-027, NFR-SEC-A11, NFR-INT-06] Write failing security tests. TS-F009-CON-03 (direct case): `listGroupMemberAccounts(supportGroupId)` → `forbidden` and 0 requests in the mock log. TS-F009-CON-04: CON-01 exposes no write operation and the identity mock log shows only GET. TS-F009-CON-05: the built web bundle holds no Graph host and no `/groups/` call. T-20: the mock boundary test also fails if `mocks/identity` change-route code is reachable from product code — `tests/security/f009-support-group-not-read.test.ts`, `tests/security/f009-directory-permissions.test.ts`, `tests/security/web-no-directory-call.test.ts`, `tests/security/mock-boundary.test.ts`
- [X] T018 [FR-012, FR-015, FR-010, SIM-CON-05] Add `listGroupMemberAccounts`, `getUserAccount` and `refusedGroupIds` to CON-01 (port §1). All pages or nothing. Retry only `timeout`, `unavailable` and `throttled` through F-002's `retryConnectorCall`, honouring `Retry-After`, capped by `retryLimit`. `bad_data` and `not_found` are reported, not retried. Both reads send the caller's request identifier as `client-request-id` and record it in diagnostics, as F-004's `listGroups` does. No write operation — `connectors/entra-directory/directory-connector.ts`, `connectors/entra-directory/graph-mapping.ts`, `connectors/entra-directory/index.ts`; tests T015, T016, T017

### E. Membership rules, events and health (pure functions first; port §2 to §5)

- [X] T019 [P] [FR-001, FR-004, FR-007, FR-010] Write failing unit tests for `confirmMembership`, data-model §3 rules 1 to 5 in order. TS-F009-CONF-08 (unit): `readAt` undefined → `identity_unavailable`; `now − readAt` = 59:59 → confirmed; = 60:00 → refused. Rule 2: disabled entry → `not_signed_in` / `account_disabled`. TS-F009-CONF-07: a token group not in `groupIds` is not confirmed. TS-F009-CONF-04 (unit): a gain with `groupSeenAt` after `iat` → `token_predates_change`. TS-F009-CONF-05: `iat` after `groupSeenAt` → no refresh refusal. TS-F009-CONF-06: no `iat` → gains not granted, losses still narrowed — `tests/unit/confirm-membership.test.ts`
- [X] T020 [P] [FR-003, FR-010, FR-011, FR-013] Write failing unit tests. Pick-up on demand: `runNow` runs one read, and a second call while a run is in progress returns that run, not a new one. TS-F009-EVT-02: remove and add back between reads → 0 changes; first read → 0 changes. Diff yields one `group_added` or `group_removed` per group and `account_enabled` / `account_disabled`. Directory pick-up: `readAt` equals the clock reading taken before the first group request, not the finish (CONF-08). A failed group keeps the previous record (T-05, all or nothing). TS-F009-CONF-09 (unit): a user disabled and removed from every group gets one `getUserAccount` call and is kept as `{accountEnabled: false, groups: ∅}`; removed but enabled → dropped; 404 → dropped; `getUserAccount` failing after retries → run failed, record unchanged; no `getUserAccount` for users still in a group. P-03: no field beyond those in data-model §1 — `tests/unit/diff-memberships.test.ts`, `tests/unit/directory-pickup.test.ts`
- [X] T021 [P] [FR-011, FR-025, NFR-SEC-L01, NFR-SEC-L03] Write failing unit tests. TS-F009-EVT-03: two pick-ups sharing one outbox. Same slot → exactly 1 outbox entry per change. Different slots → 1 or 2 entries in total, at most 1 per replica, with the same `user`, the same `group_added:<groupId>` or `group_removed:<groupId>` action. TS-F009-HLT-06: two health trackers with a last success in the same slot → 1 `flow.failed` (`eventKey` `flow.failed:directory-pickup:<slot>`); different slots → at most 1 per replica. Health `check`: no event before `alertAfterMinutes`; `refusal` = last failure category, or `stopped` when no run failed — `tests/unit/access-change-events.test.ts`, `tests/unit/pickup-health.test.ts`
- [X] T022 [FR-001, FR-004, FR-010, FR-011] Build the membership record, the diff and the confirmation rule as pure functions, with glossary names and one rule per file — `services/bff/src/directory-access/membership-record.ts`, `services/bff/src/directory-access/diff-memberships.ts`, `services/bff/src/directory-access/confirm-membership.ts`; tests T019, T020 (diff cases)
- [X] T023 [FR-011, FR-025] Build `AccessChangeEvents` (one `permission.change` per change through F-008's `enqueueSecurityEvent`, PI-01 values and `eventKey` per data-model §5; one `flow.failed` per last-success slot, PI-02 values per §6), `PickupHealth`, and `PickupHealthTimer` (its own one-minute timer on the hub clock, independent of the pick-up) — `services/bff/src/directory-access/access-change-events.ts`, `services/bff/src/directory-access/pickup-health.ts`, `services/bff/src/directory-access/pickup-health-timer.ts`; test T021
- [X] T024 [FR-003, FR-010, FR-012, FR-013, NFR-INT-03] Build `createDirectoryPickup`: `startedAt` taken before the first request; every pick-up group read through `listGroupMemberAccounts`, plus `getUserAccount` for users who left every group; all or nothing; on success replace the record (`readAt = startedAt`), diff it except at the baseline, record changes and tell health; on failure keep the record and tell health; one run at a time; `runNow`, `start`, `stop`. Log lines hold counts and categories only — `services/bff/src/directory-access/directory-pickup.ts`; test T020 (pick-up cases)

### F. Acceptance tests for the confirmation seam (written first; they fail until T031)

- [X] T025 [P] [FR-001, FR-002, FR-003, FR-011, FS-ACC-09, NFR-SEC-A04, NFR-SEC-L01, F-004 FR-034, FR-035] Write failing integration tests in simulated time, using pack users from the answer key. TS-F009-CONF-03 (`leaver_removed`): old unexpired token after the next read → 403 `not_allowed`, 0 records on list, search and direct link. TS-F009-CONF-02 (`leaver_disabled`): old token → 401 `not_signed_in`; new sign-in → identity mock `invalid_grant` 50057, no token. TS-F009-CONF-09 (integration): disabled and removed from every group → 401, not 403. TS-F009-LVR-01: access ends with 0 calls by an administrator to any backend route (route spy). Refusal log (FR-011 sentence 4, NFR-SEC-L01): each refused request in CONF-02 and CONF-09 (`account_disabled`), and an old token of the pack's `joiner` answer-key user sent after the next read (`token_predates_change`), writes exactly one F-004 FR-011 log entry carrying the data-model §3 reason and the request's identifier, and the entry holds no display name, email address or token (no `@`, no `eyJ`, no seeded display name) — `tests/integration/f009-leaver.test.ts`
- [X] T026 [P] [FR-004, FR-006, NFR-SEC-A03, F-004 FR-034] Write failing integration tests. TS-F009-JNR-01 (`joiner`, from `no_hub_group`): before → 403; after the next read, a token issued before it → 401 with `error_description="token_predates_change"`; a new token → 200 with exactly the answer-key roles, scopes and clearance (CONF-04). TS-F009-JNR-03: added to a non-hub group → still 403. TS-F009-JNR-02 (`leaver_disabled`, then `joiner_reenabled`, played through the engine intake): sign-in refused between, allowed with the answer-key access after — `tests/integration/f009-joiner.test.ts`
- [X] T027 [P] [FR-005, FR-009, FS-ACC-03, FS-DM-08, NFR-DAT-09, NFR-RF-01] Write failing integration tests (records cases). TS-F009-MOV-01: both movers (Network → Retail-facing and back) get 0 old-scope records in list, search and direct link after the next read; new-scope records match the answer key. TS-F009-MOV-03 (`scope_removal`): both scopes before, only the remaining one after. TS-F009-MOV-04: records of leavers and movers keep the same content hash, links, history and responsible person, and other users' results are unchanged — `tests/integration/f009-mover.test.ts`
- [X] T028 [P] [FR-006, FS-ACC-01, FS-ACC-02, FS-ACC-04, SYN-PRN-02] Write failing integration tests. TS-F009-ROLE-01: the pack has no lasting role-group change kind (data-model §2), so ROLE-01 uses the user of the `acting_role_start` / `acting_role_end` change records and their two answer-key entries (`change: acting_role_start`, `change: acting_role_end`): role group added → the action of the role in `expectedAfterHour.roles` allowed after the next read and a new token; removed → 403. TS-F009-ROLE-02 (acting role): approve refused before, allowed after the start is read, refused after the end is read. TS-F009-ROLE-03 (`clearance_loss`): 0 records of that level by any route, direct link included; `clearance_gain` → returned after refresh — `tests/integration/f009-roles.test.ts`
- [X] T029 [P] [FR-007, FR-010, FR-011, NFR-001, NFR-AVL-11, NFR-SEC-L01, SIM-MCK-05] Write failing integration tests. TS-F009-CONF-01: for each of `down`, `throttled` beyond the retry limit, `bad_data` and pick-up stopped, from 60 simulated minutes after the last successful run's start every `/api/me` and record request → 503 `identity_unavailable` with title "We can't confirm your access right now." and detail "Try again in a few minutes.", 0 records. TS-F009-CONF-08: a throttled run that starts at S and succeeds at about S+10, with a user removed just after their group was read: 200 on the old membership at S+59:59; 503 and 0 records at S+60:00 exactly. Refusal log (FR-011 sentence 4, NFR-SEC-L01): each 503 in CONF-01 and CONF-08 writes exactly one F-004 FR-011 log entry with reason `membership_unconfirmed` and the request's identifier, and no display name, email address or token. The 503 outcome is new code beyond F-004's `AuthOutcome` (`status: 401 | 403`), so it is also tested directly: `decideAuthOutcome` with a membership record older than `membershipMaxAgeMinutes` (and with none) returns `{kind: "refused", reason: "membership_unconfirmed", status: 503}`, and the server turns it into exactly one log entry and the 503 `identity_unavailable` reply — `tests/integration/f009-fail-closed.test.ts`, `tests/unit/auth-decision-membership.test.ts`
- [X] T030 [P] [FR-008, FR-010, FR-012] Write failing tests. Every backend refusal reply (401 `token_predates_change` with its `WWW-Authenticate` header, 401 `not_signed_in`, 403 `not_allowed`, 503 `identity_unavailable`) validates against `contracts/bff-access-change.openapi.yaml` and the F-004 and F-010 contracts, with undeclared properties refused (threat T-18). P-01: no route returns membership-record contents, and pick-up log lines hold no directory object id — `tests/contract/f009-bff-access-change.test.ts`, `tests/security/f009-record-not-exposed.test.ts`
- [X] T031 [FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, FR-007, FR-010, FR-011, FS-ACC-09, NFR-SEC-L01] Build the one seam (port §3 wiring). `jose-token-verifier.ts` returns `iat`. `decideAuthOutcome` gains `membership` and `clock` and calls `confirmMembership` after verification. `AuthOutcome` gains `status: 503`, and every refusal from `confirmMembership` is written as one F-004 FR-011 log entry with its data-model §3 reason and the request identifier, nothing else. The confirmed groups replace token groups for `checkHubGroups`, `rolesHeldBy`, F-006's `accessOf` and the records path. `problem.ts` gets the `identity_unavailable` title and detail (CR-F009-01). `startBackend` takes `clock`, refuses to start without `directoryPickup`, starts the pick-up and returns `directoryPickup` — `services/bff/src/auth/jose-token-verifier.ts`, `services/bff/src/auth/auth-decision.ts`, `services/bff/src/api/problem.ts`, `services/bff/src/start-backend.ts`; tests T025 to T030

**Checkpoint**: the seam is in place. Leaver, joiner, mover (records), role, clearance and fail-closed behaviour pass
at the API. Story phases may start in parallel.

## Phase 3: User Story 1 — A leaver loses hub access within one hour (Priority: P1) 🎯 MVP

**Goal**: no route serves a leaver after the hour, job control included, and the leaver sees a plain-English
message. **Independent test**: T025 (seam) plus T032 and T035. Play a leaver change, move simulated time on one
hour, and send every route the old token: 401 or 403, 0 records, 0 requests forwarded to the background service.

- [X] T032 [P] [US1] [FR-001, FR-002, FR-003, FR-005, FR-006] Write failing tests. TS-F009-JOB-01: a hub administrator who is `leaver_removed`, after the next read, with the old token: each of `POST …/jobs/{jobId}/runs`, `…/send-back` and `…/discard` → 403 `not_allowed`, 0 requests in the background service's log, no `job.manual-trigger.used`, no item changed; with the pick-up down past the hour → 503. TS-F009-JOB-02 (`leaver_disabled`): each action → 401, 0 forwarded. TS-F009-JOB-03: a mover who loses the administrator role group → actions and reads 403, 0 forwarded; a confirmed administrator → each operation reaches the background service once with the same `Idempotency-Key` and the identity from `tokenFor`, and F-012's status, body and `Retry-After` come back unchanged; a profile without `jobControl` → 404 on every relay route. P-06: relay log lines hold no body text, `oid` or token. TS-F009-JOB-04: every relay reply validates against `bff-job-control-relay.openapi.yaml`, undeclared properties refused — `tests/integration/f009-job-control-relay.test.ts`, `tests/contract/bff-job-control-relay.test.ts`
- [X] T033 [US1] [FR-001, FR-006] Move the constant `JOB_ACTION_TARGET` from F-006's background adapter into `packages/access-model` and import it from both places, unchanged in value (F-006 extended, not forked) — `packages/access-model/src/job-action-target.ts`, `services/background/src/adapters/access-decision-source.ts`; test: F-006's existing background-door tests still pass, and T032
- [X] T034 [US1] [FR-001, FR-002, FR-003] Build the job-control relay (data-model §11, port §7a as updated by T002, ADR-006). It runs the F-006 job-action decision for the three actions, or the `hub_administrator` / `support_admin` role check for reads, on the confirmed groups. A refusal sends nothing. Otherwise it forwards to `jobControl.baseUrl` with the identity from `tokenFor`, `Idempotency-Key` and `X-Elevation-Ref`, building the path only from validated route parameters. Register the routes only when `jobControl.baseUrl` is set — `services/bff/src/job-control/relay.ts`, `services/bff/src/server.ts`; test T032
- [X] T035 [P] [US1] [FR-008, NFR-002, NFR-UX-01, NFR-UX-09] Write failing tests TS-F009-MSG-01. The web app shows the existing plain-English messages for 401 and 403. For a backend 503 `identity_unavailable` it shows "We can't confirm your access right now. Try again in a few minutes." and no hub content. axe reports 0 violations on each refusal state — `apps/web/src/features/sign-in/access-refused.test.tsx`, `tests/e2e/f009-messages.spec.ts`
- [X] T036 [US1] [FR-008] Change the 503 `identity_unavailable` message text in the sign-in messages and the shell's refused message (one string each, glossary wording) — `apps/web/src/features/sign-in/sign-in-messages.ts`, `apps/web/src/shared/shell/refused-message.ts`; test T035

**Checkpoint**: Story 1 is complete and demonstrable on its own (MVP).

## Phase 4: User Story 2 — A joiner can open the hub within one hour (Priority: P1)

**Goal**: a joiner who still holds an older token gets in without signing out. **Independent test**: T026 (seam)
plus T037: play a joiner change, then make a request from the web app with the old token. The app asks for a new
token once and the request succeeds.

- [X] T037 [P] [US2] [FR-004] Write failing test TS-F009-MSG-02. On a 401 with `error_description="token_predates_change"`, the backend client calls `acquireTokenSilent({forceRefresh: true})` exactly once and retries the request once. On any other 401 it does not retry. A second `token_predates_change` is not retried again (T-06). No navigation target is taken from the reply (T-19) — `apps/web/src/shared/api/bff-client.test.ts`
- [X] T038 [US2] [FR-004] Add the one retry on `token_predates_change` to the backend client — `apps/web/src/shared/api/bff-client.ts`; test T037

## Phase 5: User Story 3 — A mover sees only their new scope, and their records stay (Priority: P1)

**Goal**: documents follow the new scope as records do, on every surface in the ring-fencing pack. **Independent
test**: T027 (seam) plus T039 and T040. After a mover change and the next read, the old scope's records and
documents give 0 results and 404 by direct link.

- [X] T039 [P] [US3] [FR-005, FS-ACC-07] Write failing tests TS-F009-MOV-02 (documents cases). For both movers after the next read: 0 old-scope documents through the documents gateway in a list, and 404 (the same as missing) by direct link. New-scope documents are returned as the answer key says — `tests/integration/f009-mover-documents.test.ts`
- [X] T040 [P] [US3] [FR-005, NFR-RF-01] Write failing test TS-F009-RFP-01. Add a mover case for every surface in F-006's `ring-fencing-surfaces.ts`. It fails on any surface that returns an old-scope item after the next read — `tests/security/access-ring-fencing-pack.test.ts`
- [X] T041 [US3] [FR-005, FS-ACC-07] Make the documents gateway check confirmed access (`canSee` on the confirmed groups) before any CON-05 call (research R-10) — `services/bff/src/documents/` (F-007's gateway file, named in `implementation-notes.md`); tests T039, T040

## Phase 6: User Story 4 — Role, acting role and clearance changes follow the directory (Priority: P2)

**Goal**: changes are logged, and operations are warned before users are refused. Role and clearance access is
proved by T028 (seam). **Independent test**: T042 and T043. Play changes and read the SIEM mock; then set the
identity mock `down` or stop the pick-up and move time 30 and 60 minutes.

- [X] T042 [P] [US4] [FR-011, NFR-SEC-L01, NFR-SEC-L02] Write failing test TS-F009-EVT-01. Every change in the pack, when observed, produces exactly one `permission.change` at the SIEM mock. Its detail keys are only `flowId` and `action`. 0 events contain `@`, `eyJ` or any seeded display name — `tests/integration/f009-events.test.ts`
- [X] T043 [P] [US4] [FR-025, NFR-SEC-L03, NFR-AVL-11] Write failing tests. TS-F009-HLT-01, from a last success at simulated S, for three cases: (a) identity mock `down`, (b) `stop()` on the pick-up, (c) a directory stub whose promise never settles. Each gives exactly 1 `flow.failed` and 1 "Flow failure" alert at the SIEM mock at S+30, both before the first 503 at S+60; `refusal` is `unavailable` in (a) and `stopped` in (b) and (c). TS-F009-HLT-02: more failed runs → 0 more events; success then a new 30-minute outage → exactly 1 more. TS-F009-HLT-05 (part): with the read timer stopped, the health timer still checks once per simulated minute. TS-F009-HLT-03: 0 F-012 support alerts. TS-F009-PRF-01: report read duration and per-request confirmation time (informational, no budget) — `tests/integration/f009-pickup-health.test.ts`
- [X] T044 [US4] [FR-011, FR-025] Wire events and health into the backend. `startBackend` takes F-008's shared outbox, builds `AccessChangeEvents` on it, starts the health timer separately from the pick-up (`stop()` on the pick-up leaves it running), and returns `pickupHealth` — `services/bff/src/start-backend.ts`; tests T042, T043

## Phase 7: User Story 5 — Changes can be played and checked in simulation (Priority: P1)

**Goal**: one scenario plays every change kind in the local landscape, and the run report matches. **Independent
test**: T046. `npm run start:local`, then the scenario in step mode; 100% actual = expected, in under 60 s of
real time.

- [X] T045 [P] [US5] [FR-013, SIM-RT-03, SIM-RT-04, SIM-RT-08] Write failing tests. TS-F009-SIM/01: `tick {job: directory-pickup}` runs exactly one read, and a step-mode scenario proves the hour in under 60 s of real time. TS-F009-HLT-05 (trigger): the engine job trigger `directory-pickup-health` is registered and `tick {job: directory-pickup-health}` runs one check — `tests/integration/f009-on-demand.test.ts`
- [X] T046 [P] [US5] [FR-017, FR-018, FR-019, SIM-RT-07, SIM-DAT-10] Write failing test TS-F009-SIM/02. Run `tests/scenarios/f009/every-change-kind.yaml` (FR-019 items 1 to 9) **and** every elevation scenario file `tests/scenarios/f009/elevation-*.yaml` (item 10: approved, overlap, removal fails, never approved) through the engine against the local landscape. Each run report shows 100% actual = expected, and together the runs cover every change kind of FR-019 (SC-009); the test fails if an elevation file is missing or its run report has any mismatch. The same files run unchanged against a sandbox profile, checked by a dry-run parse — `tests/integration/f009-every-change-kind.test.ts`
- [X] T047 [US5] [FR-013, FR-017, SIM-RT-04] Wire the local landscape: the hub clock; the job triggers `directory-pickup`, `directory-pickup-health`, `elevation-reconcile` and `security-event-dispatch`; one shared outbox and elevation store; `jobControl.baseUrl` to the background service — `scripts/start-local.ts`; tests T045, T046
- [X] T048 [US5] [FR-019, FR-017, SIM-RT-06] Make the change-record generator also write the engine scenario files: `every-change-kind.yaml` (FR-019 items 1 to 9, `identity.change` steps and ticks) and one file per elevation scenario (item 10, `pam.request` steps), named `elevation-approved.yaml`, `elevation-overlap.yaml`, `elevation-removal-fails.yaml` and `elevation-never-approved.yaml` (one per `elevationKind`), each carrying its answer-key `itemId`. Generated, never hand-written. Regenerate — `data/synthetic/directory/generate-directory-changes.ts`, `tests/scenarios/f009/*.yaml`; tests T046 (with T053 for the `pam.request` intake), T007 (GEN-02 covers the scenario files)
- [X] T049 [US5] [FR-018, NFR-INT-11, SIM-DAT-10] Write the sandbox hand-off for a person (TS-F009-SBX-01). It covers IT-02, IT-03, IT-04 and the CON-01 contract tests (IT-115) with the sandbox profile and Evo-Sim: steps, expected results from the answer key, and the time from change to first reflecting response (≤ 1 hour). Record that IT-24, IT-36 and IT-74 have no sandbox result in this build (SYS-012 `sandbox: none`; owner the product owner, F-036). Note that DEC-F009-08 is closed first — `specs/009-joiners-movers-and-leavers/handoff.md`; test: none (a person's run)

## Phase 8: User Story 6 — A UST support administrator's access follows the elevation, not the hour (Priority: P1)

**Goal**: business records and documents reach a support administrator only from F-008's check, and stop at the
approved end. **Independent test**: T052. Play `pam.request` (request, approve), then read before, during and at
the approved end; repeat with `removal_fails`.

- [X] T050 [P] [US6] [FR-027, SIM-MCK-06, SIM-MCK-15] Write failing tests. TS-F009-MCK-05: a PAM-mock approval → the identity mock shows the administrator in the support group; finish → not a member; `removal_fails` → still a member; reset → seed; each change is in the identity mock's request log. TS-F009-CON-03 (approval case): after the approval, the pick-up output holds no support-group membership and the identity mock log has 0 member reads of that group — `tests/integration/pam-identity-bridge.test.ts`, `tests/security/f009-support-group-not-read.test.ts`
- [X] T051 [P] [US6] [FR-026] Write failing unit tests for `supportAccessFor`. Roles without `support_admin` → `not_support_admin`. Check answers active → `elevated` with exactly its scopes and levels. Not active → `refused` / `elevation_not_active`. TS-F009-ELV-07: check throws → `refused` / `elevation_check_failed`. The check is asked once per call with the given time — `tests/unit/support-access.test.ts`
- [X] T052 [US6] [FR-019, FR-026, FR-028, FR-029, FS-ACC-10, NFR-SEC-A05, NFR-RF-03, F-008 FR-030] Write failing integration tests on the pack's elevation scenarios (not `[P]`: it uses T048's elevation scenario files). TS-F009-ELV-01: source is the never-approved scenario (`tests/scenarios/f009/elevation-never-approved.yaml`, answer-key `change: elevation_never_approved`, FR-019 item 10): the request is made and never approved, then the support administrator gets 403 on a general and a restricted record and on a document of each, with 0 records returned, 0 CON-05 calls and 0 `record.read`. TS-F009-ELV-02: approved → records and documents in the check's scopes and levels returned at the approval time; others 403/404; overlap → union. TS-F009-ELV-03: at the approved end and at an early end → refused at once; the SIEM mock holds start and end `privilege.elevated` events. TS-F009-ELV-04 (`removal_fails`): identity mock still shows membership; hub refuses from the approved end. TS-F009-ELV-05: restricted read under elevation → `record.read` with `adminRole=support_admin` and exactly 1 "Administrator reading a restricted record" alert. TS-F009-ELV-06: support-group member with no elevation → 403. TS-F009-ELV-08: a leaver during an elevation loses access at whichever end comes first — `tests/integration/f009-elevation.test.ts`
- [X] T053 [US6] [FR-027, FR-029, F-008 FR-030] Add `onSupportGroupChange` to the PAM mock (called after approval and after finish, not when removal fails) and a `pam.request` engine intake. Bridge it to the identity mock's `applyDirectoryChange` in the local landscape. Mock to mock only (Q7) — `mocks/sys-012-privileged-access/state.ts`, `mocks/sys-012-privileged-access/index.ts`, `mocks/sys-012-privileged-access/pam-engine-intake.ts`, `scripts/start-local.ts`; tests T050, T046 (elevation run reports)
- [X] T054 [US6] [FR-026, FR-028] Build `supportAccessFor` (port §6) — `services/bff/src/directory-access/support-access.ts`; test T051
- [X] T055 [US6] [FR-026, FR-028, FR-029] Call `supportAccessFor` in the records path (after `accessOf`, before the store call) and in the documents gateway (after the confirmed-access check, before CON-05). `elevated` replaces scopes and clearance with the check's answer. `refused` → 403 `not_allowed`, no `record.read`. `startBackend` takes `elevationCheck`, defaulting to F-008's `hasActiveElevation` on the hub clock. `adminRole=support_admin` comes from F-006's `adminRoleOf` (PI-03) — `services/bff/src/access/access-controlled-records.ts`, `services/bff/src/documents/` (gateway file as in T041), `services/bff/src/start-backend.ts`; test T052

## Phase 9: Polish and mandatory closing tasks

- [X] T056 [FR-012, FR-015, FR-016] Documents and diagrams: check that `docs/architecture/architecture.md` section "F-009 joiners, movers and leavers" (six sequences with failure paths) matches the built code, and correct it where the code differs (a plan document; list it in `implementation-notes.md`). Update the CON-01 README for the two reads and `refusedGroupIds`. Copy the delta rows into the F-004 files, as the deltas say: each row of `connector-specification-con-01-f009.md` into the matching section of `specs/004-sign-in-with-entra/connector-specification-con-01.md`, and each row of `mock-specification-identity-f009.md` into `specs/004-sign-in-with-entra/mock-specification-identity.md`, each marked "Added by F-009" with the delta file as source; list both files in `implementation-notes.md` — `docs/architecture/architecture.md`, `connectors/entra-directory/README.md`, `specs/004-sign-in-with-entra/connector-specification-con-01.md`, `specs/004-sign-in-with-entra/mock-specification-identity.md`; test: T015, T016 and T011 prove what the documents describe
- [X] T057 [NFR-001, NFR-002, NFR-003, NFR-INT-09, NFR-INT-10, NFR-INT-11, NFR-SEC-D07] NFR verification per D05 (`nfr-verification-plan.md`). Add the F-009 suites to the offline config and run TS-F009-OFF-01 (all F-009 suites pass with no network beyond loopback). Run `npm run build`, `npm run lint`, `npm run type-check`, `npm test`, `npm run validate` and `python3 governance/scripts/check_residency.py`. Record each NFR row's result as **Observed** in `implementation-notes.md` — `vitest.offline.config.ts`, `specs/009-joiners-movers-and-leavers/implementation-notes.md`; test: TS-F009-OFF-01
- [X] T058 [FR-012, NFR-SEC-A11, NFR-INT-06] Security scan and threat-model checks per D04: run `npm test -- tests/security`, `python3 governance/scripts/check_graph_scopes.py` (no new scope) and the secret scan F-001 set in the pipeline. Tick each threat T-01 to T-23 and P-01 to P-06 against its passing test in `implementation-notes.md`, with T-13 marked "accepted decision, DEC-F009-03" — `specs/009-joiners-movers-and-leavers/implementation-notes.md`; test: the security suite
- [X] T059 [FR-025, NFR-AVL-11] Run book, monitoring and rollback: what the "Flow failure" alert with `flowId=directory-pickup` means (`refusal=stopped` or a category); checks (directory, CON-01 credentials, the backend's pick-up); that users are refused 30 minutes after the alert; that two replicas may each send one; and the rollback steps (revert F-009 commits, regenerate at pack 2.4.0, a person removes `directoryPickup` and `jobControl` from `environments/`) — `docs/runbook-f009.md`; test: none (document)
- [X] T060 [FR-007, FR-012, FR-023] Release notes draft, the "How to read this change" note for the pull request, and the hand-off list for people: the `GEN-009` review record (FR-023); the Graph register update P-04; `directoryPickup` and `jobControl` in `environments/` profiles (DEC-F009-07, before G5); the Graph `$select` confirmation (DEC-F009-08); the glossary terms (joiner, mover, leaver, acting role, access change, change record, outage); and the hosted private-network check for the relay (T-21) — `docs/release-notes/f-009.md`, `specs/009-joiners-movers-and-leavers/implementation-notes.md`, `specs/009-joiners-movers-and-leavers/handoff.md`; test: none (document)

## Dependencies and execution order

- **Phase 1** first. T001 gates everything (DEC-F009-06). T002 and T003 must finish before T032 and T034.
- **Phase 2** blocks every story. Inside it: A (T005, T006) → B (T007 to T010) → C (T011 to T014; the intake needs
  the change records) → D (T015 to T018; the connector needs the mock reads) → E (T019 to T024) → F (T025 to T030,
  all written before the seam) → T031.
- **Story phases** start after T031 and are independent of each other, except for these shared files and inputs:
  - T041 (US3) and T055 (US6) both edit the documents gateway, so T055 runs after T041.
  - T044 (US4), T055 (US6) and T031 all edit `start-backend.ts`; they run one at a time.
  - T047 (US5) and T053 (US6) both edit `scripts/start-local.ts`; T053 runs after T047.
  - T048 (US5) extends the generator from T009 and regenerates; T052 (US6) uses its elevation scenario files, so
    T052 is not `[P]` and starts after T048.
  - T046 (US5) runs the elevation files through the engine, so it passes only after T048 and T053 (US6).
- **Phase 9** after every story it reports on. T057 and T058 run last but one; T060 last.

Story completion order (recommended): US1 (MVP) → US2 → US3 → US4 → US5 → US6.

## Parallel examples

```text
# Phase 2, after T006: pack test and the mock tests together
T007  tests/unit/f009-pack.test.ts
T011  tests/integration/identity-mock-changes.test.ts
T012  tests/integration/identity-engine-intake.test.ts

# Phase 2, CON-01 tests together
T015  tests/contract/con-01-member-accounts.test.ts
T016  tests/integration/con-01-member-accounts-faults.test.ts
T017  tests/security/f009-*.test.ts, web-no-directory-call.test.ts, mock-boundary.test.ts

# Phase 2, unit tests together
T019  tests/unit/confirm-membership.test.ts
T020  tests/unit/diff-memberships.test.ts, tests/unit/directory-pickup.test.ts
T021  tests/unit/access-change-events.test.ts, tests/unit/pickup-health.test.ts

# Phase 2, the seam's acceptance tests together (all before T031)
T025 T026 T027 T028 T029 T030

# After T031, one story each
US1: T032 and T035 together, then T033 → T034, T036
US2: T037 → T038
US3: T039 and T040 together, then T041
US4: T042 and T043 together, then T044
US6: T050 and T051 together; T052 after T048; then T053, T054 → T055
```

## Implementation strategy

1. **MVP**: Phases 1 and 2, then Story 1 (T001 to T036). Stop and check: a leaver is refused on every route after
   the hour, job control included, and the hub fails closed when the directory cannot be read.
2. Add Story 2 (web retry) and Story 3 (documents and the ring-fencing pack). Each is testable on its own.
3. Add Story 4 (events and the late pick-up event), then Story 5 (local landscape and the every-change-kind
   scenario).
4. Add Story 6 (support elevation). If the G4 approver splits it out, T050 to T055 and the item 10 part of T048 move
   to a follow-up feature. Without them a support administrator gets no business record (fail closed).
5. Phase 9 closing tasks. One task per commit, message `T### [FR-###] short summary`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |
| `specs/009-joiners-movers-and-leavers/plan.md` | G3 approved | `46a531946b71` |
| `specs/009-joiners-movers-and-leavers/data-model.md` | G3 approved | `f2210ab560e6` |
| `specs/009-joiners-movers-and-leavers/test-strategy.md` | G3 | `3922bd57392d` |
| `specs/009-joiners-movers-and-leavers/threat-model.md` | G3 approved | `e2fec1435fae` |
| `specs/009-joiners-movers-and-leavers/nfr-verification-plan.md` | G3 | `1ae743cc9e0c` |
| `specs/009-joiners-movers-and-leavers/quickstart.md` | G3 approved | `e3d597861779` |
| `specs/009-joiners-movers-and-leavers/contracts/directory-access-port.md` | G3 approved | `629fd6136bd9` |
| `governance/approvals/009-joiners-movers-and-leavers/G3.yaml` | 2026-12-04 | `73c6ee832a63` |
| `specs/009-joiners-movers-and-leavers/review/tasks-feedback-1.md` | Tasks feedback 1 | `a33de75376df` |
| `specs/009-joiners-movers-and-leavers/contracts/environment-profile-directory-pickup.schema.json` | G3 approved | `db30e245b274` |
| `.specify/memory/constitution.md` | 1.2.0 | `37cd950b5362` |
| `.specify/templates/tasks-template.md` | Core template | `fc29a233f6f5` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd v2.7.0 | `c7ec60700667` |
| `prompts/author-self-check.md` | Tasks list | `1bc0523273b1` |

## Phase 10: Convergence

- [ ] T061 [FR-002] Close the job-control relay contract gap per plan: `contracts/bff-job-control-relay.openapi.yaml` and TS-F009-JOB-04 (contradicts). The backend answers its own 400 (backend problem body) on `relayListJobs`, `relayStartJobNow`, `relayListRuns`, `relayListHeldAsideItems`, `relayDiscardHeldAsideItem` and `relayReadHeldAsideContent`. The contract does not declare it there, and `tests/contract/bff-job-control-relay.test.ts` excuses those six through `BACKEND_400_NOT_DECLARED`. TS-F009-JOB-04 says every relay reply validates against the contract. A person first accepts a change request (F14) for the contract (the PROPOSAL in `implementation-notes.md`: add `"400": {$ref: "#/components/responses/BadRequest"}` to the six operations). Then make the change, remove `BACKEND_400_NOT_DECLARED` so every backend 400 is checked as declared, and list the contract in `implementation-notes.md` "Plan documents updated" — `specs/009-joiners-movers-and-leavers/contracts/bff-job-control-relay.openapi.yaml`, `tests/contract/bff-job-control-relay.test.ts`; test: TS-F009-JOB-04
