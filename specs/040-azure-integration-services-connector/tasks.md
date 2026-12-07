# Tasks: Azure Integration Services Connector (F-040)

**Input**: Design documents under `specs/040-azure-integration-services-connector/`: `spec.md`, `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `test-strategy.md`, `nfr-verification-plan.md`, `threat-model.md`, `ring-fencing-residency.md`, `cost-model.md`, `connector-specification.md`, `mock-specification.md`, `contracts/` (`azure-integration-services.openapi.yaml`, `messaging-port.md`, `messaging-seed.schema.json`, `messaging-answer-key.schema.json`), `architecture/ADR-F040-01` to `ADR-F040-04`.

**Prerequisites**: G3 valid (**Observed**: `python3 governance/scripts/check_gate.py --feature 040 --gate G3` printed `GATE CHECK PASSED` on 2026-12-08, waiver WVR-001 in force). The G3 approval notes are applied here: (1) their six corrections are the first tasks, T001 to T006, each updating the document it names; (2) the 5 `srih-errors-use-problem-details` lint errors on the vendor contract stay as recorded exceptions until a person decides a ruleset exception; (3) tests follow **WVR-E2E-01** (below); (4) DEC-F040-05 is approved before any sandbox run, not now; OI-03 stays open, so sandbox and live stay refused.

**Tests**: Included. Every FR and NFR has a failing test before its code (P10). A test asserts what a caller observes: a result, a refusal reason, a status, a count in the mock's request log, or a value in a file the command produced. Expected values come from the answer key, the seed or the contract, never from what the code returns. Test IDs (`T-…`) and their pass and fail criteria are those of `S/test-strategy.md`; read the row before writing the test. Each test is seen failing first and the failing run is recorded in `S/implementation-notes.md` ("First failing run"). A test that cannot fail first, because earlier tasks already built what it checks, is recorded as `regression guard` with the **one mutation** its task names, run once, seen failing, then reverted. All tests run in simulated mode, offline, with synthetic data. Each test file names in its header the requirement and baseline ids it proves. Where one task holds both a test and its code, the test is written and seen failing first.

**Which tests to run (WVR-E2E-01; the waiver file `governance/decisions/WVR-E2E-01-full-test-runs.md` is on the base branch, commit `386e6ff`, and not yet in this checkout)**: build, lint, type check and security scan in full. Every round: `npx vitest run --changed <base branch>`, plus this feature's suites. F-040 adds no browser spec; the smoke set of the waiver still runs. A change to a mock's access rules (T012, T017) also runs that area's tests in full: `tests/security/` and the identity-mock tests. The full `npm test` runs once, in the round that writes the G5 pack (T042), with `--maxWorkers=3`. F-040 does not change the shell, design system, record screens framework or access model, so no full browser run is needed.

**Labels**: **Source** (spec or plan ID), **Decision** (a person's, dated), **Proposal**, **Observed** (checked in this checkout).

## Format: `- [ ] T### [P?] [US#?] [IDs] Description — files (test: ID)`

- **[P]**: can run in parallel with the other [P] tasks of its group (different files, no unfinished dependency).
- **[US#]**: the user story the task serves (user-story phases only).
- Paths are relative to the repository root; `S/` means `specs/040-azure-integration-services-connector/`.
- One task per commit, message `T### [FR-###] short summary`. `tasks.md` is changed only by ticking boxes; anything else goes in `S/implementation-notes.md`. Every `S/` document a task changes is listed there under "Plan documents updated"; the stale G3 report that follows is expected, and a person re-approves at G5.
- **No task writes a human-owned file**: nothing under `governance/`, `.github/`, `prompts/` or `.specify/memory/`, and not `AGENTS.md`, `CLAUDE.md`, `.dependency-cruiser.cjs` or `.spectral.yaml`. No CI workflow is needed; if one turns out to be, it goes under `pipeline/proposed/` with a hand-off note. **No task edits `S/spec.md`.**
- **No package is added** (ADR-F040-01).

## Story order and why it differs from priority order

Stories 1, 2, 4 and 6 are P1, Story 5 is P2, Story 3 is P3. The phases follow the build dependency: plan corrections (Phase 1); shared changes (Phase 2); the seed and its answer key, which every later test reads (US4 seed and US5, Phases 3 and 4); the mock, which must exist before the connector (CF-17; US4, Phase 5); the connector's refusals, so no send path ever exists without them (US6, Phase 6); publish and receive (US1, Phase 7); failures (US2, Phase 8); workflow (US3, Phase 9); closing work, with the pack version raised last (Phase 10).

## Required task types (preset addendum)

| Type | Where | Note |
|---|---|---|
| Contract files and contract tests before code | T001, T007 | The four contract files exist from the plan; T007 checks them before any code reads them |
| Unit tests, then the code | every phase | Each test task sits before the build tasks it proves |
| Access tests: grant and refusal; new surface in the ring-fencing pack | T010 and T012 (identity), T016 (tokens), T022 (record rule), T032 (ring-fencing pack) | Surface `messaging` joins `tests/security/ring-fencing-surfaces.ts` |
| Mock service and its seed before the connector | T013 to T021 before T022 onward | `mocks/azure-integration/`, separate from `connectors/azure-integration/` |
| Connector in simulated mode: specification, mapping, contract tests, five fault modes, data-class filter | T005, T022 to T031, T039 | D11 is `S/connector-specification.md`, checked against the code in T039 |
| Note of what a person must run in sandbox mode | T040 | `S/sandbox-handoff.md`: T-SBX-00, T-SBX-01 |
| Accessibility checks | Not applicable | No screen (P13); the mock's status view is a test tool |
| Observability: correlation id, logs, metrics, alerts | T024, T025 (request id, payload-free diagnostic) | No metric or alert: nothing is hosted; production monitoring is F-011's |
| Security: threat-model controls and tests; scans | T037 | Every row of `S/threat-model.md` mapped to a passing test or a person's check |
| Residency check for any new component or region | T022 (location rule), T037 | `check_residency.py`, `check_graph_scopes.py` |
| Performance test for each budget the plan names | T016 (5-minute ready, one start, not a timing run), T030 (attempt limit), T008 and T024 (request limit) | NFR-PERF-10 headroom is F-036's (Q7); no load run (WVR-PERF-01) |
| Infrastructure code | Not applicable | No cloud resource in simulated mode; T033 proves the mock is not in the deployment inventory |
| Documents and diagrams | T003, T004, T039 to T041 | Architecture §15, ADRs, connector and mock specifications |

---

## Phase 1: Setup — the six corrections of the G3 approval

**Purpose**: Fix the plan documents before anything is built on them. Do these in order.

- [ ] T001 [FR-014, FR-020, SIM-CON-03, SIM-MCK-01] **G3 correction 1.** First create `S/implementation-notes.md` with the headings "Progress", "First failing run", "Plan documents updated", "Base values" and "Hand-offs". Then write a failing contract test: every one of the 12 operations in `S/contracts/azure-integration-services.openapi.yaml` declares its own `security` list naming `serviceIdentity` (a top-level `security` alone does not satisfy the lint rule `srih-operation-declares-security`). Add `security: [{ serviceIdentity: [] }]` to each operation. Re-run the lint with `spectral lint -r .spectral.yaml` on the file only if Spectral is already installed (do not install it; **Observed** 2026-12-08: not on the path); the target is 0 `srih-operation-declares-security`, with the 5 `srih-errors-use-problem-details` errors recorded as the exceptions the approval names. If not installed, record the lint as `not run` under "Hand-offs" — `S/contracts/azure-integration-services.openapi.yaml`, `tests/contract/con-22-contract.test.ts`, `S/implementation-notes.md` (test: the new operation-security case in `tests/contract/con-22-contract.test.ts`, failing before the edit)
- [ ] T002 [FR-023, FR-024, FR-027] **G3 correction 2.** In `S/plan.md` (Project Structure) and `S/data-model.md` §6.3, list `data/synthetic/reconcile-seeds.ts` and `tests/contract/seed-routing.test.ts` as changed, each with a SYS-020 branch: both compare only the routed `hub-event-message` items (18), not every routed item (24), with the seed's records. State that F-003's `mock-seed.schema.json` is unchanged and refuses the `kind` field, so `seed-routing.test.ts` checks SYS-020 against `S/contracts/messaging-seed.schema.json` instead. The code changes are T013 and T014 — `S/plan.md`, `S/data-model.md` (test: none, document only; proved by T013)
- [ ] T003 [FR-002, FR-005, FR-006] **G3 corrections 3 and 4.** In `docs/architecture/architecture.md` §15.4: in S2 change "token refused or identity mock down: forbidden / unavailable" to `unauthorised` / `unavailable`; in S5 add the failure paths "time-out, 429, 502, 503, 504, 400, 403, breaker and request limit: as in S2, with the same tracking id on every retry; a time-out is `outcome_unknown` and the real trigger may start a second run" — `docs/architecture/architecture.md` (test: none, document only; behaviour proved by T028 and T034)
- [ ] T004 [FR-004, FR-007] **G3 correction 5.** In `S/contracts/messaging-port.md` "Malformed messages" and `S/connector-specification.md` §5 (and §2 or §3 wherever the same words appear), the forward to the held-aside queue happens only when **`general`** is approved, not "a class". With any other class approved and not `general`, nothing is sent and the message is given back — `S/contracts/messaging-port.md`, `S/connector-specification.md` (test: none here; T029 asserts it)
- [ ] T005 [FR-004, FR-013] **G3 correction 6.** In `S/data-model.md` §4.1 and §9, make the maximum delivery counts of the queue, the subscription and the held-aside queue **creation options of the mock** with defaults 10, 10 and 2,000 (FR-004, Q5); update `S/mock-specification.md` "Test controls" to match — `S/data-model.md`, `S/mock-specification.md` (test: none here; T018 asserts it)
- [ ] T006 [NFR-003, FR-024] Record under "Base values" (read them, do not copy the plan): `packVersion` in `data/synthetic/config/pack.json` (**Observed** `2.10.0`); the base branch the feature will merge into and its pack version; the number of files in `data/synthetic/seeds/` (**Observed** 25); the runtime package versions in `package.json`; that `npm run build`, `lint`, `type-check`, `generate`, `validate`, `reconcile` run on the base before any change. Stop with a G01 note if one fails — `S/implementation-notes.md` (test: none, records **Observed** values)

**Checkpoint**: the six corrections are made; the base builds.

---

## Phase 2: Foundational — contracts checked, shared changes

- [ ] T007 [P] [FR-014, FR-007, FR-024, FR-028] T-DCF-01 and the contract parse: the OpenAPI file loads with `loadOpenApiContract`, every `$ref` resolves, every property, parameter and header carries `x-data-class`, and a temporary copy with one tag removed fails the load naming it; both JSON schemas compile with Ajv 2020 (`x-data-class` registered as an annotation keyword). Mutation for this guard: remove one `x-data-class` — `tests/contract/con-22-contract.test.ts` (test: T-DCF-01)
- [ ] T008 [P] [NFR-002, NFR-PERF-10] Write T-LIM-02 (the limiter part) failing, then add `createRequestRateLimiter(rateLimit)` beside `createTargetRateLimiter`: same fixed window, same checks on `requests` and `unit`, **no data classes**. `createTargetRateLimiter` is unchanged and still throws with `approvedDataClasses: []`. No placeholder class is passed anywhere — `connectors/shared/types.ts`, `tests/unit/con-22-limiter.test.ts` (test: T-LIM-02)
- [ ] T009 [P] [FR-002] Change F-004's contract before its code (ADR-F040-04): version 1.0.0 → 1.1.0; the `redeemToken` description names the client `srih-sim-messaging`, its two scopes (`https://servicebus.azure.net/.default`, `https://logic.azure.com/.default`) and the 400 `invalid_scope` refusal. No new path or form field. Note that F-004's G3 will show this file as changed, for a person at F-040's code gate — `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml`, `S/implementation-notes.md` (test: the existing identity-mock contract tests still pass)
- [ ] T010 [FR-002, NFR-SEC-A11, SIM-CON-06] T-ID-02 failing: CON-22's client gets an app token for each of its two audiences with `idtyp: app`, `appid` = `oid` = `sub` = `srih-sim-messaging`, `simulated: true`, and **no** `roles` and no `scp`; another or missing scope → 400 `invalid_scope`; wrong credential or unknown client → 401 `invalid_client`; CON-01's client still gets only its Graph token and cannot get either new audience; the Graph routes answer 403 to CON-22's token; with no `messagingClient` setting the mock behaves as today — `tests/security/con-22-identity.test.ts` (test: T-ID-02)
- [ ] T011 [FR-002] Add the optional `messagingClient { clientId, credentialName, audiences }` to the identity mock's settings — `mocks/identity/identity-settings.ts` (test: the T-ID-02 case that with no `messagingClient` the mock behaves as today, and the existing identity-mock tests; the token cases pass at T012)
- [ ] T012 [FR-002, FR-021, SIM-MCK-04] Issue the token and the refusals of ADR-F040-04 — `mocks/identity/oidc-routes.ts`, `mocks/identity/token-claims.ts` (test: T-ID-02 passes; run `tests/security/` and the identity-mock tests in full, WVR-E2E-01)

**Checkpoint**: contracts checked; the limiter and CON-22's own identity exist; CON-01 unchanged.

---

## Phase 3: User Story 4, part 1 — the messaging seed (Priority: P1)

**Goal**: exactly 18 messages about six hub-wide records plus 2 fixtures, built by script.

**Independent test**: `npm run generate && npm run reconcile`, then count `data/synthetic/seeds/sys-020.json`. The pack stays at the branch's version until T042.

- [ ] T013 [US4] [FR-008, FR-009, FR-023, FR-024, FR-025, FR-026, FR-027, FS-NOT-01, FS-NOT-02, FS-NOT-03, FS-NOT-04, SYN-CHK-16, SYN-CHK-17, SYN-CHK-18, SYN-CHK-19, SYN-EXT-03, SYN-EXT-04, SYN-SAF-09, SYN-SEED-05, SIM-DAT-10] Failing tests. **T-SEED-01** (20 records: 6 `commitment_due_soon`, 6 `commitment_overdue`, 2 `position_submitted_for_approval`, 1 `position_approved`, 1 `position_returned`, 2 `risk_escalated`, one duplicate and one malformed fixture; all hub-wide at General or Sensitive; offsets −1,051,200 to 0; 9 on the queue and 9 on the topic), **T-SEED-02** (access fields equal the source record's; no title, text, name or opinion), **T-SEED-03** (each message is a pack item about an existing record; real-interface and mock-seed forms hold the same content; the file validates against `S/contracts/messaging-seed.schema.json`), **T-SEED-06** (the builder throws naming the item for a ring-fenced or restricted record, a record not in the pack, and a person event kind such as `review_overdue`), **T-SEED-07** (every other seed's records and the SYN §9 volumes equal those before the change; the six records are in no other seed). In `tests/contract/seed-routing.test.ts` add the SYS-020 branch of T002: routed messages only, and `messaging-seed.schema.json` as its contract. Update `syn_seed_01` in `tests/unit/framework-pack-items.test.ts` so it allows the 24 new items after F-028's — `tests/unit/messaging-seed.test.ts`, `tests/contract/seed-routing.test.ts`, `tests/unit/framework-pack-items.test.ts` (test: T-SEED-01, -02, -03, -06, -07)
- [ ] T014 [US4] [FR-008, FR-009, FR-023, FR-025, FR-026, SYN-SEED-01, SYN-EXT-01, SYN-EXT-02] New generator module: the two item kinds and rules MSB-01 to MSB-07 of `S/data-model.md` §6.1 and §6.2, exactly as the record table gives them (`recordId` from `hubRowId(kind, n)` with n from 9001; responsible person from `recordOwnerOfBothScopes`; no `hubRecord`). Add the kinds to the pack types; append the items **last** in `generate-pack.ts`; the writing-run log records them as structured fields with no written text; add routing rule R12 and `CON-22: SYS-020` — `data/synthetic/messaging-events.ts`, `data/synthetic/types.ts`, `data/synthetic/generate-pack.ts`, `data/synthetic/config/seed-routing.json` (test: T013's T-SEED-06 and `syn_seed_01`; T-SEED-07 passes at T015)
- [ ] T015 [US4] [FR-024, FR-027, FR-029, SYN-SEED-02, SIM-PRN-01, NFR-SEC-D07] The SYS-020 derivation of `S/data-model.md` §6.3 and MSB-08, MSB-09: `deriveMessagingSeedRecords(items)` and `createMessagingFaultFixtures(records)` (the duplicate repeats `MSG-0001`; the malformed payload is not valid JSON). `deriveMockSeed`, `reconcileSeedWithPack` and `reconcile-seeds.ts` take a SYS-020 branch that calls them. Then run `npm run generate`, `validate`, `reconcile`; never edit a seed by hand. A test that counts every pack item may need its expected count raised by 24; list each such change in the notes and weaken nothing — `data/synthetic/messaging-seed.ts`, `data/synthetic/derive-seeds.ts`, `data/synthetic/reconcile-seeds.ts`, `data/synthetic/seeds/sys-020.json` and the other re-derived files (test: all of T013 pass; `tests/contract/connector-seed-contract.test.ts` passes)

**Checkpoint**: the seed holds 18 messages and 2 fixtures; `validate` and `reconcile` are clean.

## Phase 4: User Story 5 — the answer key (Priority: P2, built before the tests that read it)

**Goal**: every seed item has its expected results. **Independent test**: look up each seed item's entry.

- [ ] T016 [US5] [FR-028, SYN-KEY-06] T-KEY-01 failing: each of the 20 seed items has an entry that validates against `S/contracts/messaging-answer-key.schema.json`, names `SYS-020`, its entity role and every test with the expected result of `S/data-model.md` §7 (the duplicate: `given_once_second_reported_duplicate`, sandbox `received_once`; the malformed: both the test-only-class and the catalogue-as-it-stands results; `MSG-0003`: also `held_aside_too_many_deliveries`); a `hub-event-record` has no entry; the two fixtures are listed in `faults.json` — `tests/unit/messaging-seed-answer-key.test.ts` (test: T-KEY-01)
- [ ] T017 [US5] [FR-028, SYN-KEY-04] `createSys020AnswerKeyEntries`, added to the generator's `answerKeyEntries` beside F-008's; both new kinds go in `createAnswerKey`'s `keptApart`; fixtures in `faults.json`; run `npm run generate` — `data/synthetic/messaging-answer-key.ts`, `data/synthetic/generate-pack.ts`, `data/synthetic/answer-key/` (generated) (test: T-KEY-01 passes)

**Checkpoint**: expected results exist before any connector test reads them.

---

## Phase 5: User Story 4, part 2 — the messaging mock (Priority: P1)

**Goal**: a loopback mock that copies the 12 vendor operations, with rules MSG-01 to MSG-12 (`S/data-model.md` §9) and the five fault modes (`S/mock-specification.md`).

**Independent test**: start everything with one command and no network; call the mock with CON-22's token; reset and compare with the seed.

- [ ] T018 [US4] [FR-014, FR-018, FR-019, FR-020, FR-021, FR-009, FR-024, FR-012, FR-003, FR-004, SIM-MCK-05, SIM-MCK-06, SIM-MCK-07, SIM-MCK-09, SIM-MCK-10, SIM-MCK-12, SIM-MCK-15, SIM-MCK-16, SIM-M365-02, SIM-M365-04, SIM-PRN-08, SYN-SEED-03, SYN-SEED-04, SYN-TIM-01] Failing tests first. **Module tests** of the rules: MSG-02 duplicate detection, MSG-03 Peek-Lock, MSG-04 dead-letter at the maximum, MSG-05 410, MSG-06 413 and 404, MSG-07 topic to subscription, MSG-10 load refusals (`tests/unit/con-22-mock-rules.test.ts`); MSG-08 workflow replies, each fault mode's reply, MSG-09 request log (request id, caller, field names with classes, no body value or token) and the three test-control functions (`tests/unit/con-22-mock-parts.test.ts`). **Route tests** against the mock's HTTP routes, with a shared harness that validates **every** reply against the contract (T-CTR-01). **T-MCK-02** (no token, real issuer, expired, seeded user, retail-side probe user, CON-01's token, wrong audience each way → 401; the right token accepted), **T-MCK-03** (description lists versions, MSG-01 to MSG-12, per-entity maximum, left-out list), **T-MCK-04** (reset equals the seed, duplicate fixture and detection record included), **T-MCK-05** (status view: ids, kinds, entity, held reasons, `SIMULATED DATA`; no scope, sensitivity or person), **T-MCK-06** (each of the five modes, switched by `PUT /v1/mock-runs/{runId}/fault`, behaves as the mock specification until switched off), **T-MCK-07** (slow mode still stores the send), **T-MCK-08** (refuses another pack version, an item that is not hub-wide General or Sensitive, and a temporary seed holding only the two fixtures), **T-CTR-02** mock half (start fails on a temporary contract copy with `eventKind` renamed), **T-SEED-04** (event times re-based with `rebaseSeedDates`, none after the run's start). Also the mock's creation options: queue and subscription maximum 2 → the message dead-letters after the second delivery (G3 correction 6) — `tests/unit/con-22-mock-rules.test.ts`, `tests/unit/con-22-mock-parts.test.ts`, `tests/helpers/con-22-harness.ts`, `tests/integration/con-22-mock.test.ts`, `tests/security/con-22-mock-tokens.test.ts`, `tests/contract/con-22-contract.test.ts` (test: T-MCK-02 to T-MCK-08, T-CTR-01, T-CTR-02, T-SEED-04)
- [ ] T019 [US4] [FR-018, FR-003, FR-004, FR-009] State and rules: the four entities and three dead-letter sub-queues, message states of §4.1, seed load of §9 (not a send; ids entered in duplicate detection; the duplicate fixture placed last, bypassing detection), MSG-02 to MSG-07 and MSG-10, the maximum delivery counts as creation options (defaults 10, 10, 2,000), lock 60 s, detection window 10 minutes, with an injected clock — `mocks/azure-integration/entities.ts`, `mocks/azure-integration/rules.ts` (test: `con-22-mock-rules.test.ts` of T018 passes)
- [ ] T020 [US4] [FR-012, FR-018, FR-019, SIM-MCK-10, SIM-MCK-12] Workflow trigger (MSG-08, known name `srih-sim-event-relay`), the five fault modes, the mock's own uncapped request log (MSG-09: names and classes, never a body value or token) and the test-only functions `emptyRun`, `forceReply`, `requestLog` (no HTTP route, no setting) — `mocks/azure-integration/workflows.ts`, `mocks/azure-integration/faults.ts`, `mocks/azure-integration/request-log.ts`, `mocks/azure-integration/test-controls.ts` (test: `con-22-mock-parts.test.ts` of T018 passes; T-MCK-06 and T-MCK-07 pass at T021)
- [ ] T021 [US4] [FR-018, FR-020, FR-021, FR-022, SIM-MCK-13, SIM-MCK-17, SIM-M365-01, SIM-M365-05] HTTPS loopback server on `127.0.0.1:3448`, routes taken from the contract at start (the start fails when code and contract differ), MSG-01 with `verifyMockToken` plus client id and audience, MSG-11, MSG-12, `/_srih/health`, `/_srih/description`, F-002 run manager, seed loader and mock-control server (no second framework) — `mocks/azure-integration/server.ts`, `mocks/azure-integration/description.ts`, `mocks/azure-integration/SPEC.md` (test: all of T018 pass)
- [ ] T022 [US4] [FR-022, FR-002, SIM-MCK-14, SIM-PRN-12] T-MCK-01 failing, then the start path: part `messaging-mock` replaces `mock-SYS-020` (`sys-020` joins `SEEDS_WITH_THEIR_OWN_PART`), starts after the identity mock, which is given `messagingClient` and a random `con-22-client-credential` in the local vault stand-in; port setting `MESSAGING_MOCK_PORT`, default 3448. `startSystem()` with no network → ready and seeded within 5 minutes, no `mock-SYS-020` part, the identity mock issues CON-22's token — `tests/integration/con-22-start.test.ts`, `scripts/local-system/system-definition.ts`, `scripts/simulated-messaging-services.ts`, `tests/helpers/started-system.ts` (test: T-MCK-01; run the existing started-system tests)

**Checkpoint**: the mock is served by `npm run start:local`. No connector code exists yet (CF-17).

---

## Phase 6: User Story 6 — send only what the target may receive, never live (Priority: P1)

**Goal**: every refusal exists before any send path does.

**Independent test**: with the catalogue as it stands every publish is refused and the mock log stays empty; live and unrecorded sandbox targets cannot be built.

- [ ] T023 [US6] [FR-001, FR-006, FR-007, FR-008, FR-009, FR-010, FR-011, FR-013, FR-015, FR-017, NFR-001, NFR-004, NFR-002, NFR-INT-05, NFR-INT-08, NFR-INT-13, NFR-ARC-02, NFR-SEC-D01, NFR-RF-01, SIM-MCK-08, SIM-MCK-11, SIM-CON-07, SIM-PRN-04, SIM-PRN-10, FS-NOT-05, FS-NOT-06, FS-NOT-07] Failing unit tests: **T-OPS-01** (`capabilities()` is exactly the eight names; `health()` reports reachable and mode and sends no message), **T-MODE-01**, **T-MODE-02**, **T-MODE-03** (each missing sandbox condition named; non-loopback simulated or token address refused), **T-TLS-01**, **T-OUT-01**, **T-MAP-01**, **T-KIND-01**, **T-SIZE-01**, **T-SCOPE-01** (ring-fenced scope or restricted → `forbidden` `record_scope_not_allowed`, 0 calls, even with the test-only class), **T-DCF-02** (constant equals the catalogue), **T-DCF-03** (catalogue as it stands: both publishes and the workflow call → `forbidden` `no_approved_data_class: SYS-020`, mock log empty; test-only classes refused outside simulated mode and never read from the environment), the factory part of **T-LIM-02**, the connector half of **T-CTR-02**, and: the settings defaults equal the values of `S/connector-specification.md` §6 — `tests/unit/con-22-settings.test.ts`, `tests/unit/con-22-mapping.test.ts`, `tests/security/con-22-refusals.test.ts` (test: those listed)
- [ ] T024 [US6] [FR-001, FR-010, FR-011, FR-015, FR-017, NFR-001, NFR-004, SIM-CON-01, SIM-CON-04, SIM-MCK-03] Port types exactly as `S/contracts/messaging-port.md`; settings of `S/data-model.md` §8 and no others; `createMessagingConnector` (the only place the mode is read; `selectConnectorMode`; loopback, https, TLS, host-suffix, region, permission, limit and `tokenSource` refusals); `capabilities`, `health`; the one mapping with the class map read from the contract's `x-data-class`; the limiter from `createRequestRateLimiter` — `connectors/azure-integration/port.ts`, `settings.ts`, `mapping.ts`, `index.ts`, `SPEC.md` (test: T-OPS-01, T-MODE-01 to -03, T-TLS-01, T-MAP-01, T-LIM-02)
- [ ] T025 [US6] [FR-007, FR-008, FR-009, FR-012] The checks every publish and workflow call passes before any network use, in the order of "Input rules": shape and event kind, size, record rule, `filterDataClasses` with `SYS020_APPROVED_DATA_CLASSES = []` (a dropped field logged by name only; nothing sent partly), plus the payload-free diagnostic of `S/data-model.md` §10 — `connectors/azure-integration/messaging-connector.ts` (test: T-KIND-01, T-SIZE-01, T-SCOPE-01, T-DCF-02, T-DCF-03, T-OUT-01)

**Checkpoint**: the connector fails closed.

---

## Phase 7: User Story 1 — publish and receive exactly once (Priority: P1) 🎯 MVP

**Goal**: publish to the queue and topic, receive, settle; second copies removed and reported.

**Independent test**: with `testOnlyApprovedClasses: ["general"]`, publish seeded messages into an empty run and count deliveries per id.

- [ ] T026 [US1] [FR-002, FR-003, FR-006, FR-007, FR-012, NFR-INT-03] Failing tests, with unit tests of the token and client modules (a token per audience, cached; refused → `unauthorised`; endpoint down → `unavailable`; request id sent; redirect not followed; each status mapped to its category) in `tests/unit/con-22-client.test.ts`: **T-PUB-01**, **T-PUB-02** (empty run; the publish itself stores the copy), **T-REC-01**, **T-REC-02**, **T-REC-03**, **T-DUP-01** to **T-DUP-05**, **T-DCF-04** (planted `restricted`, `opinion`, `prohibited` fields never arrive; names logged, no value; required class missing → `required_field_not_approved`), **T-ID-01**, **T-RID-01**, and a token endpoint that refuses → `unauthorised`, unreachable → `unavailable`, with no messaging call — `tests/integration/con-22-publish-receive.test.ts`, `tests/integration/con-22-duplicates.test.ts`, `tests/unit/con-22-duplicates.test.ts`, `tests/security/con-22-identity.test.ts` (test: those listed)
- [ ] T027 [US1] [FR-002, FR-012] CON-22's token per audience (identity mock, secret read by name, cached; sandbox uses `tokenSource`), the Service Bus calls over `node:https` (TLS minimum, no redirect followed, `x-ms-client-request-id`) and the status-to-category table — `connectors/azure-integration/service-token.ts`, `service-bus-client.ts`, `vendor-errors.ts` (test: `tests/unit/con-22-client.test.ts` of T026 passes; T-ID-01 and T-RID-01 pass at T028)
- [ ] T028 [US1] [FR-001, FR-003, FR-005, FR-006] `publishToQueue`, `publishToTopic`, `receive` (with `alreadyReceived`, `inHand`, redelivery by `SequenceNumber`) and `settle`, one attempt per vendor call; a `timeout` of a publish or settle carries `outcome_unknown`; success only on 201 or 200 — `connectors/azure-integration/messaging-connector.ts` (test: all of T026 pass)

**Checkpoint**: Story 1 works on its own.

---

## Phase 8: User Story 2 — hold a failing message aside and never lose one (Priority: P1)

**Goal**: malformed and over-delivered messages are held aside; every fault ends in an honest result.

**Independent test**: switch each of the five fault modes on in turn and count published, received, held aside and reported.

- [ ] T029 [US2] [FR-004, FR-007, NFR-AVL-11, NFR-INT-03] Failing tests: **T-MAL-01** (test-only class), **T-MAL-02** (catalogue as it stands: nothing sent, given back, listed `too_many_deliveries` after the tenth call), **T-HELD-01**, **T-HELD-02** (three items, twelve listings, lock all then unlock; `unlisted` counts a foreign dead-letter reason), and with a class other than `general` approved nothing is forwarded (G3 correction 5) — `tests/integration/con-22-held-aside.test.ts`, `tests/unit/con-22-malformed.test.ts` (test: T-MAL-01, T-MAL-02, T-HELD-01, T-HELD-02)
- [ ] T030 [US2] [FR-005, FR-016, NFR-002, SIM-CON-05, SIM-CON-08] Failing tests: **T-FLT-01** to **T-FLT-06** (one per fault type; 400 and 403 make one call; waits 400 and 800 ms ±20%; breaker), **T-REC-04** (fault on the second call gives a partial result), **T-RET-01** (410 after a lost reply), **T-LIM-01** (injected `now` and `wait`; no more than 20 grants in a window) — `tests/integration/con-22-faults.test.ts`, `tests/unit/con-22-retry.test.ts`, `tests/unit/con-22-limiter.test.ts` (test: those listed)
- [ ] T031 [US2] [FR-004, FR-007] Malformed handling of `S/contracts/messaging-port.md` (report; forward under `HELD-Q-n` or `HELD-S-n` then delete, only when `general` is approved; otherwise unlock after the loop) and `listHeldAside` (four sources, lock all then unlock, never delete or resend, reasons of `S/data-model.md` §4.1) — `connectors/azure-integration/messaging-connector.ts` (test: T029 passes)
- [ ] T032 [US2] [FR-005, NFR-002] The retry rule (the call given to `retryConnectorCall` throws only time-out, 429, 502, 503, 504), attempt limit and call budget, `Retry-After`, the 410 rule, partial results with `interruptedBy`, the breaker counting rule and the limiter's waiting loop; no state beyond token cache, breaker and window — `connectors/azure-integration/messaging-connector.ts`, `vendor-errors.ts` (test: T030 passes; T026 and T029 still pass)

**Checkpoint**: Stories 1 and 2 hold under all five fault modes.

---

## Phase 9: User Story 3 — call a workflow (Priority: P3)

**Goal**: start a listed workflow and be told plainly whether it was accepted.

**Independent test**: start a known and an unknown name; read the mock log.

- [ ] T033 [US3] [FR-001, FR-005, FR-007, FR-012, FR-017] Failing tests: **T-WFL-01** (accepted with the run reference; unknown listed name → `not_found`; unlisted → `forbidden` `workflow_not_enabled`, 0 calls; repeat → `duplicate: true`, one run; the workflow token's audience; the request id logged; `slow` → `timeout` `outcome_unknown`; `throttled` → `throttled`; `bad_data` reply → `bad_data`) and **T-WFL-02** (every workflow named in a non-simulated profile is a row of `S/architecture/ADR-F040-03-enabled-workflow-list.md`; a planted unlisted name fails; the sandbox default is empty) — `tests/integration/con-22-workflow.test.ts`, `tests/unit/con-22-workflow-list.test.ts` (test: T-WFL-01, T-WFL-02)
- [ ] T034 [US3] [FR-001, FR-005, FR-017] The trigger call (tracking id = `messageId`, same on every retry) and `startWorkflow`, through the checks of T025 and the retry, breaker and limiter of T032; sandbox's enabled list defaults to empty — `connectors/azure-integration/workflow-client.ts`, `messaging-connector.ts`, `settings.ts` (test: T033 passes)

**Checkpoint**: all eight port operations behave as the contract says.

---

## Phase 10: Polish, cross-cutting checks and closing

- [ ] T035 [FR-009, FR-021, NFR-RF-01] Add surface `messaging` to the ring-fencing pack (`builtBy: "F-040"`, `checkedBy: "tests/security/con-22-refusals.test.ts"`, role rule: only CON-22's service identity reaches it; only hub-wide General or Sensitive records may be put on it). First add the id to the expected list and see it fail; add its `MOVER_CHECKS` entry, which returns any old-scope item the mover's own token can get from the mock (expected none: 401) — `tests/security/ring-fencing-surfaces.ts`, `tests/security/access-ring-fencing-pack.test.ts` (test: T-RFP-01 and TS-F009-RFP-01 in that file)
- [ ] T036 [P] [FR-022, FR-028, NFR-003, NFR-INT-09, NFR-INT-10, SIM-CON-10, SIM-MCK-18, SIM-PRN-13, SIM-ENV-05] Regression guards: **T-MCK-09** (separate folders; no product code imports `mocks/`; the mock is not in the deployment inventory; mutation: import the mock from the connector), **T-KEY-02** (neither connector nor mock opens a file under `data/synthetic/answer-key/`; mutation: one read in the mock), **T-OFF-01** (the F-040 suites connect to nothing but loopback; mutation: one request to `https://example.invalid` in the harness) — `tests/security/con-22-boundary.test.ts`, `tests/integration/con-22-offline.test.ts` (test: T-MCK-09, T-KEY-02, T-OFF-01)
- [ ] T037 [FR-002, FR-007, FR-017, NFR-004, SIM-ENV-04, NFR-AI-11, NFR-AI-12] Record that NFR-AI-11 and NFR-AI-12 are not triggered (no AI service). Security closing per D04: map every row of `S/threat-model.md` to a passing test or a person's check in a table in the notes; run `python3 governance/scripts/check_residency.py`, `check_graph_scopes.py` and `gitleaks detect --config .gitleaks.toml` (if not installed, `not run`, handed to a person for G5); confirm no secret, key or trigger signature is held or logged — `S/implementation-notes.md` (test: every threat row names a passing test; the three command results recorded)
- [ ] T038 [NFR-001, NFR-002, NFR-003, NFR-004, SIM-MCK-14] NFR verification per `S/nfr-verification-plan.md` (D05): record for each row the test, the result **Observed** and the evidence class (simulated; by a person; headroom deferred to F-036). No load, soak or capacity run — `S/implementation-notes.md` (test: each row's named tests run and pass)
- [ ] T039 [FR-013, FR-016, FR-020, FR-029, SIM-CON-02, NFR-INT-07, NFR-INT-11] Check the documents against the code and fix any difference: connector specification (every FR-013 item), mock specification and description, architecture §15, the four ADRs, quickstart; add the F-040 line to the two folder READMEs. A missing FR-013 item is a failure — `S/connector-specification.md`, `S/mock-specification.md`, `docs/architecture/architecture.md`, `S/quickstart.md`, `connectors/README.md`, `mocks/README.md` (test: run `S/quickstart.md` steps 1 to 7 and record each outcome)
- [ ] T040 [FR-010, FR-011, FR-016, FR-029, SIM-SBX-01, SIM-SBX-02, SIM-MCK-02, SIM-M365-03, SIM-M365-06, SIM-CON-09, NFR-INT-02, NFR-INT-12, SYN-SEED-06, SYN-EXT-05, SYN-CHK-08] Hand-offs. List in the release notes every id the spec's coverage table marks out of scope or partial, with its reason and carrier (these ids on this line are not built here). Sandbox: T-SBX-00 and T-SBX-01 with every precondition (OI-02, OI-03, OI-06, the catalogue entry for `general`, DEC-F040-09 facts) and the sentence that no simulated run is evidence of the real service. Run book (start, health, status view), monitoring (the payload-free diagnostic; production monitoring is F-011's), rollback (plan "Rollback") and a release-note draft. For a person: the contract lint and its 5 recorded exceptions, OI-F040-07, and re-approval of F-004's contract — `S/sandbox-handoff.md`, `S/runbook.md`, `S/release-notes.md`, `S/implementation-notes.md` (test: none, hand-off documents)
- [ ] T041 [FR-015] Write "How to read this change" in the notes (RD-29): reading order, one line per module, where each rule id (MSG, MSB) lives. Run `npm run build`, `lint`, `type-check` and `npx vitest run --changed <base branch>`, then `python3 governance/scripts/check_traceability.py --feature 040 --stage implement`: every FR and NFR-001 to NFR-004 must have a test; list each other id it reports with why (out of scope, or proved by a review or a person) — `S/implementation-notes.md` (test: the first four commands pass; the traceability output is recorded)
- [ ] T042 [FR-024, SYN-SEED-04, SYN-CHK-15] **Last build task (DEC-F040-01).** Write the T-SEED-05 case (all 25 seed files record the version in `config/pack.json`) and set the expected version in `tests/helpers/pack-version.ts` to the next free minor above the base branch's version at that moment (2.11.0 belongs to F-051; never reuse a taken one); see it fail; set `packVersion`, run `npm run generate`, `validate`, `reconcile`. The directory seed then needs new review records that only a person may write: list each record path and seed hash under "Hand-offs" and write nothing under `governance/`. Record the version-raise commit for the G5 reviewer — `data/synthetic/config/pack.json`, `data/synthetic/seeds/`, `tests/helpers/pack-version.ts`, any other test that holds the old version as a literal (search `tests/` for it), `tests/unit/messaging-seed.test.ts`, `S/implementation-notes.md` (test: T-SEED-05, `tests/unit/all-seeds-pack-version.test.ts`)
- [ ] T043 [NFR-003, FR-024] **After the product owner has written the seed review records** (if they are missing, leave this open, say so, and stop): run `npm run generate` once more, then the full `npm test -- --maxWorkers=3`, the WVR-E2E-01 browser smoke set, build, lint and type check; re-run only failed files on their own; record results and which test sets ran — `S/implementation-notes.md` (test: all pass; every existing mock start-up test passes against its re-derived seed)

---

## Coverage

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T024, T028, T034 | T023, T026, T033 |
| FR-002 | T009, T011, T012, T022, T027 | T010, T022, T026 |
| FR-003 | T019, T028 | T018, T026 |
| FR-004 | T005, T019, T031 | T018, T029 |
| FR-005 | T028, T032, T034 | T030, T033 |
| FR-006 | T027, T028 | T023, T026 |
| FR-007 | T025, T031 | T023, T026, T029 |
| FR-008 | T014, T025 | T013, T023 |
| FR-009 | T014, T019, T025 | T013, T018, T023, T035 |
| FR-010 | T024 | T023 |
| FR-011 | T024 | T023 |
| FR-012 | T020, T027 | T018, T026, T033 |
| FR-013 | T004, T024, T039 | T023 (limits match the code), T039 |
| FR-014 | T001, T021 | T001, T007, T018, T023 |
| FR-015 | T024 | T023 |
| FR-016 | T032 | T030 |
| FR-017 | T024, T034 | T023, T033 |
| FR-018 | T019, T020, T021 | T018 |
| FR-019 | T020 | T018 |
| FR-020 | T001, T021 | T018 |
| FR-021 | T012, T021 | T018, T035 |
| FR-022 | T021, T022 | T022, T036 |
| FR-023 | T014 | T013 |
| FR-024 | T015, T042 | T013, T018, T042, T043 |
| FR-025 | T014 | T013 |
| FR-026 | T014 | T013 |
| FR-027 | T015 | T013 |
| FR-028 | T017 | T016, T036 |
| FR-029 | T015, T039, T040 | T013 |
| NFR-001 | T024 | T023 |
| NFR-002 | T008, T032 | T008, T023, T030 |
| NFR-003 | T043 | T036, T043 |
| NFR-004 | T024 | T023 |

Success criteria map to tests in `S/test-strategy.md` "Success criteria to tests".

## Dependencies & Execution Order

- **Phase 1** (T001 to T006) first, in order. **Phase 2** (T007 to T012) blocks everything after it: T009 → T010 → T011 → T012.
- **Phase 3** (T013 → T014 → T015) → **Phase 4** (T016 → T017) → **Phase 5** (T018 → T019, T020 → T021 → T022).
- **Phase 6** (T023 → T024 → T025) needs Phase 5. **Phase 7** (T026 → T027 → T028) needs Phase 6.
- **Phase 8** (T029, T030 → T031 → T032) needs Phase 7. **Phase 9** (T033 → T034) needs Phase 8's retry, breaker and limiter.
- **Phase 10**: T035 and T036 need Phase 9; T037 to T041 follow; T042 is the last build task; T043 waits for a person.
- Stories are not independent of each other here: one connector file carries Stories 1, 2, 3 and 6, so those tasks are never run in parallel.

## Parallel opportunities

```text
Phase 2:      T007, T008 and T009 together (three different files).
Phase 5:      T019 and T020 together, after T018.
Phase 8:      T029 and T030 together (different test files), then T031, then T032.
Phase 10:     T036 beside T035.
```

User Stories 4 and 5 have no parallel build work: each task reads what the one before wrote. Run one test-heavy step at a time on the shared machine.

## Implementation Strategy

- **MVP**: Phases 1 to 7 (T001 to T028): the seed, the mock, the fail-closed connector, publish and receive. Stop and check Story 1 on its own.
- Then Story 2 (needed before anything relies on the connector), then Story 3, then closing.
- Nothing is deployed, and nothing is sent to a real system, at any point.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `S/spec.md` | re-approved with G3 (notes) | `9975a6e7c998` |
| `S/plan.md` | G3 approved 2026-12-08 | `fb6fbbad3d49` |
| `S/data-model.md` | G3 approved | `7d476d44458b` |
| `S/contracts/messaging-port.md` | G3 approved | `5bfeb41691a9` |
| `S/contracts/azure-integration-services.openapi.yaml` | G3 approved | `b3d28873ea34` |
| `S/contracts/messaging-seed.schema.json` | G3 approved | `b46adc42928a` |
| `governance/approvals/040-azure-integration-services-connector/G3.yaml` | 2026-12-08 | `1e59827e17fb` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd | `c7ec60700667` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
