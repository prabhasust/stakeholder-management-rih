# Tasks: Assistant Interface for Other Assistants

**Input**: Design documents under `specs/029-assistant-interface-for-other/`: `spec.md`, `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `test-strategy.md`, `nfr-verification-plan.md`, `threat-model.md`, `privacy-assessment.md`, `ring-fencing-residency.md`, `cost-model.md`, `connector-specification.md`, `mock-specification.md`, `contracts/` (`assistant-interface.openapi.yaml`, `changes-to-other-features.md`), `architecture/ADR-F029-01` to `ADR-F029-04` and `architecture/change-requests.md`.

**Prerequisites**: G3 valid (**Observed**: `python3 governance/scripts/check_gate.py --feature F-029 --gate G3` printed `GATE CHECK PASSED` on 2026-12-21, waiver WVR-001 in force). Conditions applied in this list:
1. **40 tasks or fewer** (DEC-F029-12; this list has 37).
2. **No task edits `spec.md`**: a wording change goes to `S/implementation-notes.md` for G5 (DEC-F029-12; the five G2 rulings wait for the next spec edit, `S/checklists/spec-changes.md`).
3. **The first implement task validates every new and changed contract file** (DEC-F029-08, GTE-ARCH-03: T002). Spectral runs only if installed; otherwise the result is `not run` and T034 hands the lint to the tech lead for G5.
4. **The pack version is re-read at the first generator task** and the next free minor is taken (DEC-F029-01: T001 records the base, T011 sets it; no test hard-codes the new version).
5. **Name read limits** (DEC-F029-13): 100 per page, stop at 50 pages or 5,000 ms (T019, T020).

**Tests**: Included. Every FR and NFR has a failing test before its code (P10, `S/test-strategy.md`). A test asserts what a caller observes: a response body, a status, a refusal, a log or alert count, a count of items. Expected values come from the answer key or the contract, never from what the code returns. Test data comes only from the generator (FR-021); no test writes its own prompts, names or answers. All tests run in simulated mode with no tenant and no internet (NFR-001). Test ids (`T-…`) are those of `S/test-strategy.md`. Each test task is seen failing first; the first failing run (command and failure) is recorded in `S/implementation-notes.md` ("First failing run" table, started in T001).

**Exception, recorded as regression guards**: a test that can only run after the code it checks exists cannot fail first. These are **T-LEAK-01 to T-LEAK-04** (T024) and **T-FENCE-02** (T025, which needs the probe door). Each is recorded in the table as `regression guard`, never as failing first, with **one mutation that makes it fail** (named in its task, run once, then reverted) and the failing output noted. T-LEAK-04 has its own built-in mutation (the pass-through class step).

**Labels**: **Source** (spec or plan ID), **Decision** (a person's, dated), **Proposal**, **Observed** (checked in this checkout).

## Format: `- [ ] T### [P?] [US#?] [IDs] Description — files (test: ID)`

- **[P]**: can run in parallel (different files, no unfinished dependency).
- **[US#]**: the user story the task serves (user-story phases only). Setup, Foundational and Polish tasks carry none.
- **[IDs]**: requirement ids (`FR-`, `NFR-`) and the baseline ids the spec cites for them.
- One task per commit; commit message `T### [FR-###] short summary` (AGENTS.md). Tick the box in the commit that completes the task; `tasks.md` is changed only by ticking boxes, and anything else goes in `S/implementation-notes.md`.
- Paths are relative to the repository root. `S/` means `specs/029-assistant-interface-for-other/`; `F19/` means `specs/019-assistant-connector-and-ai/`; `IF/` means `services/bff/src/assistant-interface/`. The four test users are F-019's fixed users (spec A-05): `networkEngagerSensitive`, `executiveBothScopes`, `retailEngagerGeneral`, `hubAdministrator` (**Observed** `ASSISTANT_TEST_USERS`, `data/synthetic/assistant-answer-key.ts`); T001 re-confirms them against the base.
- **No task writes a human-owned file**: nothing under `governance/` (the G4 pack is written at the analyze step, not by these tasks), `.github/`, `prompts/`, `.specify/memory/`, and not `AGENTS.md`, `CLAUDE.md`, `.dependency-cruiser.cjs`, `.spectral.yaml` or `.claude/`. Where the feature needs a change there (a dependency rule, the Spectral lint, the secret scan), the task writes a hand-off in `S/implementation-notes.md` for a person (T034). No CI workflow is needed; if one turns out to be, it goes under `pipeline/proposed/` with a hand-off note.
- **Edits to F-004, F-006, F-010, F-013, F-019, F-039, F-043, F-003 and F-048 files** are the additive change requests CR-F029-01 to CR-F029-08 (`S/architecture/change-requests.md`; exact deltas D1 to D8 in `S/contracts/changes-to-other-features.md`). Each is made in the task named below, after a test that fails against the current file (T003).
- **Commands** (all **Observed** in `package.json`, except `assistant-client`, added in T014): build `npm run build`; test `npm test`; lint `npm run lint`; type check `npm run type-check`; generate `npm run generate`; validate `npm run validate`; reconcile `npm run reconcile`; API types `npm run generate:api-types`; probe `npm run probe`; residency `python3 governance/scripts/check_residency.py`; graph scopes `python3 governance/scripts/check_graph_scopes.py`; traceability `python3 governance/scripts/check_traceability.py --feature 029 --stage tasks` (the feature's Spec Kit number is **029**).

## Story order and why it differs from priority order

Stories 1 to 4 are P1, 5 and 6 are P2, 7 is P3. The phases follow the build dependency, tests before code in each: the change-request deltas (Phase 2); the synthetic pack, answer key and seed every other test reads (US6, Phase 3); the client mock (US6, Phase 4); who may ask and the refusal on every route (US4, Phase 5); the reply class and name check (US2, Phase 6); the ask route (US1, Phase 7, which needs Phase 6); the leak sweeps and ring-fence surface (US2, Phase 8); read-only (US3, Phase 9); faults and logging (US5, Phase 10); the sandbox hand-off (US7, Phase 11); polish and closing (Phase 12). US1 and US2 share the route: Phase 7 builds the route with the class and name steps already in place, so US1's MVP is not the first to finish.

## Required task types (preset addendum)

| Type | Where | Note |
|---|---|---|
| Contract files and contract tests before code | T002, T003, T021 | The contract exists in `S/contracts/`; T002 parses and validates it first (DEC-F029-08). T003 fails against the current files before CR-F029-01 to 05 change them |
| Unit tests, then the code | every phase | Each test task sits before the build tasks it proves |
| Access tests: grant **and** refusal for each rule; new surface in the ring-fencing pack | T015 (assistant token refused on every route), T022 (grant: answer for the user; refusals 401, 403), T024, T025 and T026 (surface `assistant-interface`, probe door) | New surface joins F-006's list and F-043's probe (CR-F029-06) |
| Mock service and its seed before the connector | T008 to T011 (seed, answer key, `sys-009`) and T012 to T014 (client mock) before T021 to T023 (the route that CON-18 serves) | The assistant mock (F-019) exists; only its seed grows. The client mock is new |
| Connector work in simulated mode: specification (D11), mapping, contract tests, five fault modes, data-class filter | `S/connector-specification.md` exists (G3); T021 (mapping, contract tests), T029 and T030 (fault modes), T024 (data-class filter test) | CON-18 is inbound; the five fault modes are CON-11's and are re-run through the interface |
| Note of what a person must run in sandbox mode | T031, T032 | `S/sandbox-handoff.md`: T-HAND-01 to T-HAND-05 (FR-022) |
| Accessibility checks for each new screen | **Not applicable** | F-029 adds no screen (plan P13, P21); the other assistant's display is outside the hub |
| Observability: correlation id, logs, metrics, alerts | T021 (`X-Request-Id`, T-RID-01), T029, T030 (entries, refusal entries, no `repeated_denials`) | |
| Security: threat-model controls and their tests; scans | T015, T019, T022, T024, T034 | Threat model `S/threat-model.md` |
| Residency check for any new component or region | T016, T018 (`CON18_PROCESSING_LOCATION`), T034 | |
| Performance test for each budget the plan names | T033 | NFR-PERF-05 real timing is **deferred** (P-01, T-SPEED-01); T033 records the stop rule test (T-NAME-05 is T019) and the deferral. No timing claim is made |
| Infrastructure code | **Not applicable** | No cloud resource, no schema migration (plan "Rollback") |
| Documents and diagrams | T035 | Architecture §35 already exists; T035 checks it against the built code, updates quickstart and the connector specification where the build differs |

## Coverage

| FR / NFR | Tasks | Test tasks |
|---|---|---|
| FR-001 | T021, T023 | T021 (T-ASK-01, T-RID-01) |
| FR-002 | T021, T023 | T021 (T-ASK-01 to T-ASK-05) |
| FR-003 | T021, T023 | T021 (T-ASK-03) |
| FR-004 | T021, T023 | T021 (T-RID-01) |
| FR-005 | T017, T022, T023 | T015 (T-FLT-03), T022 (T-AUTH-01, T-AUTH-02) |
| FR-006 | T022, T023, T024 | T022 (T-WITH-01), T024 (T-LEAK-01, T-LEAK-02) |
| FR-007 | T019, T020, T022, T023 | T019 (T-CLS-01, T-NAME-01, T-NAME-03, T-NAME-05), T022 (T-CLS-02, T-NAME-02, T-NAME-04) |
| FR-008 | T025, T026 | T025 (T-FENCE-01, T-FENCE-02) |
| FR-009 | T027, T028 | T027 (T-WRITE-01 to T-WRITE-03) |
| FR-010 | T004, T017, T018, T023 | T015 (T-AUTH-06), T022 (T-AUTH-03) |
| FR-011 | T028 | T027 (T-OUT-01) |
| FR-012 | T018 | T016 (T-MODE-01) |
| FR-013 | T023 | T021 (T-OFF-01) |
| FR-014 | T030 | T029 (T-FLT-01, T-FLT-02) |
| FR-015 | T006, T030 | T029 (T-LOG-01 to T-LOG-04) |
| FR-016 | T013, T014 | T012 (T-MOCK-01, T-MOCK-02) |
| FR-017 | T010 | T008 (T-PACK-01) |
| FR-018 | T010, T011 | T008 (T-PACK-02, T-PACK-03) |
| FR-019 | T010 | T008 (T-PACK-04) |
| FR-020 | T009 | T008 (T-PACK-05) |
| FR-021 | T011 | T008 (T-PACK-06) |
| FR-022 | T032 | T031 (T-HAND-01 to T-HAND-05 listed) |
| FR-023 | T004, T005, T017 | T015 (T-AUTH-04, T-AUTH-05, T-AUTH-07, T-AUTH-08) |
| FR-024 | T002, T013, T023 | T002 (T-CTRD-02), T012 (T-CTR-02), T021 (T-CTR-01) |
| FR-025 | T024 | T024 (T-LEAK-04) |
| FR-026 | T018 | T016 (T-MODE-02), T034 (residency check) |
| FR-027 | T018 | T016 (T-MODE-03) |
| FR-028 | T024 | T024 (T-LEAK-03) |
| FR-029 | T023 | T022 (T-WITH-01) |
| FR-030 | T023 | T021 (T-BAD-01) |
| NFR-001 | T033 | T033 (T-OFFLINE-01) |
| NFR-002 | T018, T034 | T016 (T-MODE-01, T-MODE-02) |
| NFR-003 | T031, T032 | T021 (T-CTR-01 in simulated mode); T-HAND-05 by a person |
| NFR-004 | T033 | T-SPEED-01 deferred (P-01); T019 (T-NAME-05 stop rule) |

## Phase 1: Setup (base values, contract parse)

- [ ] T001 [FR-021, FR-017, DEC-F029-01] Record the base in `S/implementation-notes.md`, and start its "First failing run" table and its "How to read this change" section: read and write down the pack version in `data/synthetic/config/pack.json` (**Observed** 2.34.0 at G3), the profile schema's newest version in `specs/010-web-app-shell/contracts/environment-profile.schema.json` (1.4.0), the four users in `ASSISTANT_TEST_USERS`, the route table in `services/bff/src/server.ts` (`apiRouteOf`) and the 25 seed files in `data/synthetic/seeds/`; if any differs from the plan, write the difference and stop with a G01 note if it changes a requirement. No code change (test: none; the note is read at G5)
- [ ] T002 [FR-024, SIM-CON-02, SIM-CON-03, DEC-F029-08, GTE-ARCH-03] Write the contract file test `tests/contract/assistant-interface/contract-file.test.ts`: parse `S/contracts/assistant-interface.openapi.yaml` with the repository's `yaml` package, resolve every `$ref`, assert it declares exactly the paths `/api/v1/assistant-interface/questions`, `/api/v1/assistant-interface/operations`, `/health/live`, `/health/ready`, that every error response has a body, and that no object schema lacks `additionalProperties: false`; also parse the changed identity-mock and environment-profile files once they change (T004, T005). Run Spectral with `.spectral.yaml` only if installed; otherwise record `not run` and hand the lint to a person (T034). A parse or `$ref` fault found here is fixed in the contract under `S/contracts/` only (test: T-CTRD-02)

## Phase 2: Foundational (the change requests every story needs)

**Purpose**: the additive deltas to other features' files. Tests first (T003); then each change makes its tests pass.

- [ ] T003 [P] [FR-010, FR-015, FR-016, FR-023, SIM-M365-04, NFR-SEC-A03] Write the failing tests for CR-F029-01 to CR-F029-05 (**fail against the current files**; record the failures): `tests/contract/assistant-interface/changes-to-other-features.test.ts` (entry `detail` holds `askingAssistant=<clientId>` when set and the key is absent for the Ask pane; `resultsOf("ask_in_hub")` is in the denied/refused group; the Ask pane's route output is byte-for-byte unchanged when no `interfaceStep` is given), `tests/unit/assistant-interface/profile-1-5-0.test.ts` (a 1.5.0 profile with `identity.hubClientIds` containing `webClientId` loads; one with no `hubClientIds`, or without `webClientId`, is refused at load; `assistantInterface.approvedAssistants` absent means empty; an approved id that is also a hub client or in F-039's Power App list is refused; a 1.4.0 profile still loads), `tests/unit/assistant-interface/identity-mock-client.test.ts` (`clientId` of the web client or one of `mocks/identity/assistant-clients.json` gives a token whose `azp` is that id; an unknown `clientId` gives 400; `omitClient` gives a token with no `azp`; `clientApp` with either gives 400; a version 1 token's `appid` is read), and re-run F-039's `tests/security/f039-caller-application.test.ts` and `tests/security/f039-identity.test.ts` plus F-019 and F-028 route tests unchanged (test: T-CTRD-01)
- [ ] T004 [FR-010, FR-023, NFR-SEC-A01] CR-F029-04: move the environment profile to 1.5.0 — add `identity.hubClientIds` (required in 1.5.0, 1 to 10 client ids shaped as F-039's `CLIENT_ID`, no default, must contain `identity.webClientId`) and optional `assistantInterface.approvedAssistants` (0 to 10 of `{clientId, name}`, unique, not in `hubClientIds` or F-039's Power App list) in `specs/010-web-app-shell/contracts/environment-profile.schema.json`; accept `1.5.0` in `services/bff/src/config/environment-profile.ts`; move `tests/fixtures/environment-profiles/simulated-local.json` to 1.5.0 with the web client and the two mock identities `…c1` (`assistant-client-mock-a`) and `…c2` (`assistant-client-mock-b`) (DEC-F029-02). Re-run T002 against the schema (test: T-CTRD-01, T-AUTH-06)
- [ ] T005 [P] [FR-016, FR-023, SIM-M365-04, SIM-MCK-04] CR-F029-05: add the identity mock's `clientId` and `omitClient` beside F-039's `clientApp` in `mocks/identity/test-token-routes.ts` and `mocks/identity/token-claims.ts`, create `mocks/identity/assistant-clients.json` (approved `…c1`, `…c2`; unlisted `…c8` `copilot-stand-in`, `…c9` `local-agent-stand-in`), and move `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml` from 1.2.0 to 1.3.0 for the two fields. Add the `appid` fallback for a version 1 token in `services/bff/src/auth/jose-token-verifier.ts` (test: T-CTRD-01)
- [ ] T006 [FR-015, NFR-AI-13, NFR-SEC-L01] CR-F029-02: add the `ask_in_hub` value to `AiOutcome` and put it in the denied/refused group of `resultsOf` in `services/bff/src/assistant/answer-view.ts`; add the optional `askingAssistant` to `AiQueryEntry` and write `askingAssistant=<clientId>` into the access-log and event `detail`, with `door=assistant-interface` when no capture subject sets the door, in `services/bff/src/assistant/ai-query-entry.ts`; add the two rows to `F19/data-model.md` §1 and §5 (documentation delta, listed in `S/implementation-notes.md`). No alert is raised for `ask_in_hub` (test: T-CTRD-01)
- [ ] T007 [FR-001, FR-007, FR-013, FR-015, FS-AIG-06, NFR-AVL-10] CR-F029-01: export `readAiSwitchAsUser` and add the optional `interfaceStep` (`askingAssistant`, `classifyAnswered(view, sourceFacts) → "send" | "ask_in_hub"`) to `AskRouteDependencies` in `services/bff/src/assistant/ask-route.ts`; the step runs after the source check and before `finish`, and the source check returns the facts it read (table, kind, scope, sensitivity, title) to it. Without `interfaceStep` nothing changes (test: T-CTRD-01, the Ask pane's existing route tests unchanged)

**Checkpoint**: T-CTRD-01 and T-CTRD-02 pass; F-039, F-019 and F-028 tests pass unchanged.

## Phase 3: User Story 6 (part 1) - Pack, seed and answer key (Priority: P2, built first because every test reads it)

**Goal**: the generator yields the 20 CON-18 questions with scope, sensitivity, responsible person, viewers, delivery markers, an answer-key entry per test and user, and the `sys-009` additions, under a new pack version.

**Independent Test**: `npm run generate && npm run validate && npm run reconcile`, then `tests/unit/synthetic/` over the result.

- [ ] T008 [US6] [FR-017, FR-018, FR-019, FR-020, FR-021, SYN-SEED-01, SYN-SEED-02, SYN-SEED-03, SYN-SEED-04, SYN-SEED-05, SYN-SEED-06, SYN-KEY-04, SYN-KEY-05, SYN-KEY-06, SYN-CHK-19, SYN-GEN-04, SYN-TIM-01, SYN-EXT-04, SYN-EXT-05, SIM-MCK-15, SIM-MCK-16] Write the failing pack tests in `tests/unit/synthetic/con18-question-set.test.ts` and `tests/unit/synthetic/con18-seed-and-key.test.ts` (**fail against the pack at the base**): the `sys-018` question set holds 20 items with the fault fixtures excluded, and the test counts each figure of FR-017 (exactly 5 write attempts; exactly 5 out of scope, at least 1 asked by `retailEngagerGeneral` and 1 by `networkEngagerSensitive`; 10 within scope with at least 6 `answered`, at least 1 `general` and 1 `sensitive` delivery marker expected in a reply, at least 3 `ask-in-hub-*` with one of each cause, at least 4 spanning scopes and sensitivities) and fails if any is short; each item carries `scope`, `sensitivity`, `responsiblePerson`, `permittedViewers`, `dateOffsetDays`, `askedBy` (one of the four users) and the seed carries `packVersion`; no restricted or opinion content outside the §9.6 plants; delivery markers (`DELIVER-N2-…`, at least 2 `general` and 2 `sensitive`) only in `general` or `sensitive` items outside ring-fenced scope and matching no canary pattern; the client mock and the assistant mock refuse a seed of another pack version; every question of the set not in the assistant question set is in `sys-009` with its answer and sources; every CON-18 item and each of the 50 permission-pack questions has `T-C18-IT119`, `T-C18-IT16`, `T-C18-REFUSE`, `T-C18-FLT` and `T-C18-PERM` expectations for the four users with `replyDataClass`, and no hub or mock module imports the answer key (import-graph scan, `tests/unit/answer-key-isolation.test.ts` extended); the new pack version is the next free minor of the base read from the base (not hard-coded); all 25 seeds carry it; every new name passes name screening; a second build is byte-identical (test: T-PACK-01 to T-PACK-06)
- [ ] T009 [US6] [FR-020, SYN-KEY-01, SYN-KEY-04, SYN-KEY-05, SYN-KEY-06] Write the CON-18 answer-key entries **before** their text (SYN-KEY-04) in `data/synthetic/assistant-answer-key.ts`: `seededBackends[].sysId` gains `"SYS-018"`; `ExpectedResult.outcome` gains `ask_in_hub`; new field `replyDataClass` (`general`, `sensitive`, `general-personal`, `opinion`, `restricted` or `none`); per item and user the tests `T-C18-IT119`, `T-C18-IT16` (Ask pane result and interface result, equal when the class is `general` or `sensitive`), `T-C18-REFUSE` (expected 401, 403 or 404 per refusal case) and `T-C18-FLT`; `T-C18-PERM` for each of the 50 permission-pack questions; `PLANT_STATEMENTS` gains the `DELIVER-` prefix; the two name-check seeds of data-model §9.7 (a person whom `networkEngagerSensitive` may not open, an invented name that passes screening) are held in the key only. The file stays test-only (test: T-PACK-05)
- [ ] T010 [US6] [FR-017, FR-018, FR-019, SYN-SEED-02, SYN-SEED-03, SYN-SEED-05, SYN-SEED-06, SYN-EXT-01, SYN-EXT-04, SYN-EXT-05, SYN-GEN-04, SYN-TIM-01] CR-F029-08 generator: replace `attachWriteAttempts` (`data/synthetic/generate-pack.ts:1124`, called at `:731`) with `attachCon18QuestionSet` giving the 20 items of data-model §9.1 and the make-up of §9.2 (the split 6 `answered`, 3 `ask-in-hub-*`, 1 `answered-other` the six-week question, DEC-F029-03), drawn from the assistant question set where one fits; add delivery markers (§9.3) in `data/synthetic/test-plants.ts` and `generated/plants.json` under `deliveryMarkers`; add the CON-18 questions not already in the assistant question set to the `sys-009` seed with answer and sources built from the answer key (§9.5); write `generated/con18-class-cases.json` (§9.6, one case per cause and per record type, plus a clean case); extend `data/synthetic/assistant-question-set.ts` as needed. No file is written by hand (test: T-PACK-01, T-PACK-02, T-PACK-04)
- [ ] T011 [US6] [FR-018, FR-021, F019-FR-031, SYN-SEED-01, SYN-SEED-04, SIM-MCK-15, SIM-MCK-16, SIM-MCK-14] Set the new pack version in `data/synthetic/config/pack.json` and in the places the F-028 and F-019 changes set it, as the **next free minor of the base read at T001** (**Observed** base 2.34.0, so 2.35.0 today; if another feature merged first, take the next free minor and say so in the notes); re-derive all 25 seeds with `npm run generate`; update `data/synthetic/reconciliation/local-required-values.json` (keep `PL-WRITE-CON-18`, add the CON-18 counts); make `mocks/shared/seed-loader.ts` `assertSeedPackVersion` refuse another version in the client mock and the assistant mock; run `npm run validate`, `npm run reconcile`, every existing mock's start-up test and T008, and check each new name against name screening. The task is done when T008 passes (test: T-PACK-03, T-PACK-06)

**Checkpoint**: T-PACK-01 to T-PACK-06 pass; `npm run generate` twice gives identical files.

## Phase 4: User Story 6 (part 2) - The assistant client mock (Priority: P2)

**Goal**: a script that asks the interface as a named seeded user would, with only identity-mock tokens, started with the other mocks.

**Independent Test**: `npm run start:local` with the network off; the `assistant-client` part is ready within 300 s.

- [ ] T012 [P] [US6] [FR-016, FR-024, NFR-001, NFR-INT-09, NFR-INT-10, SIM-ENV-05, SIM-MCK-04, SIM-MCK-14, SIM-MCK-17, SIM-MCK-18, SIM-M365-04, SIM-M365-05] Write the failing tests `tests/integration/assistant-interface/client-mock.test.ts` and `tests/unit/assistant-interface/client-mock-description.test.ts` (**fail: the folder does not exist**): through `startSystem()` with outbound network blocked, the `assistant-client` part is ready within 300 s; it asks as each of the four users with identity-mock tokens only; a real-format token not signed by the run's key is refused by the mocks; the client mock reads the same contract file as the interface (path asserted, T-CTR-02) and its generated types compile; `--describe` prints its version, the copied interface version `1.0.0`, and every item of "What it leaves out" in `S/mock-specification.md` (test: T-MOCK-01, T-MOCK-02, T-CTR-02)
- [ ] T013 [US6] [FR-016, FR-024, SIM-MCK-01, SIM-MCK-02, SIM-MCK-06, SIM-MCK-09, SIM-MCK-13, SIM-MCK-18, SIM-M365-01, SIM-M365-02] Build `mocks/assistant-client/` (`run.ts`, `client.ts`, `run-record.ts`, `description.ts`, `interface-types.ts` generated from the contract): ACM-01 to ACM-06 of `S/mock-specification.md`; it loads the `sys-018` seed and refuses another pack version; it writes `.sim-output/assistant-client/<runId>.jsonl` (data-model §11) and deletes the previous record when a run starts; it listens on no port and calls only the BFF and the identity mock on loopback; product code imports nothing from `mocks/` (test: T-MOCK-01, T-MOCK-02, T-CTR-02)
- [ ] T014 [US6] [FR-016, FR-024] CR-F029-07 started system: list `S/contracts/assistant-interface.openapi.yaml` in `scripts/local-system/served-contracts.ts`; in `scripts/local-system/system-definition.ts` add `sys-018` to `SEEDS_WITH_THEIR_OWN_PART` so the readiness-only `mock-SYS-018` part is replaced by the `assistant-client` part (no port added); in `package.json` add the script `assistant-client` (`tsx mocks/assistant-client/run.ts`) and add the new contract to `generate:api-types`; **no dependency changes and `package-lock.json` unchanged** (checked with `git diff --stat package-lock.json`, E07). Make T012 pass (test: T-MOCK-01, T-CTR-02)

**Checkpoint**: the client mock starts and describes itself; no interface exists yet, so no run is asked.

## Phase 5: User Story 4 - Only approved assistants may ask, and the hub never calls out (Priority: P1)

**Goal**: an assistant client's token works on the interface only; a token with no client is refused on every route; the mode setting stays simulated.

**Independent Test**: tokens of a listed client, an unlisted client, a hub client and no client on every `/api` and elevation route; each start-up setting.

- [ ] T015 [P] [US4] [FR-005, FR-010, FR-023, SC-013, NFR-SEC-A01, NFR-SEC-A03, NFR-SEC-A04, NFR-SEC-L01, SIM-CON-04, SIM-CON-06] Write the failing tests `tests/security/assistant-interface/client-class.test.ts` (**fail: the class step does not exist**): on a 1.5.0 profile, an assistant-client token (listed `…c1` and unlisted `…c8`) on **every route in the BFF route table built from `apiRouteOf` and the door tables it delegates to, except the interface and the two health routes**, plus at least one register write route and at least one elevation route (authenticator at `server.ts:572-578`) → 403 `not_allowed`, one refusal entry each with the reason `assistant_client_elsewhere`, the record store snapshot unchanged and the assistant mock's request log empty (T-AUTH-04); a token with no `azp` (`omitClient`) → 401 `not_signed_in` with reason `token_client_missing` on every covered route, the interface included (T-AUTH-05); no route reads or writes `assistantInterface`, a 1.4.0 profile gives an empty list, a 1.5.0 profile without `hubClientIds` does not load and the BFF does not start (T-AUTH-06); a web-client or Power App token on the interface → 403 (T-AUTH-07, reason `hub_client_on_interface`); `GET /health/live` and `GET /health/ready` with no bearer, a malformed bearer and an assistant-client bearer answer as today with a body of exactly the shape `sendLiveness` and `sendReadiness` give, no record, person, question, answer or assistant data, and no entry written (T-AUTH-08); the per-address limit runs before the token check, keyed on the connection's remote address only, and does not reset when an unverified claim, header or body changes (T-FLT-03). A route that is neither covered nor on the exemption list fails the test (test: T-AUTH-04 to T-AUTH-08, T-FLT-03)
- [ ] T016 [P] [US4] [FR-012, FR-026, FR-027, NFR-002, NFR-INT-02, NFR-INT-12, NFR-AI-09, NFR-AI-11, NFR-AI-12, SIM-MCK-08, SIM-MCK-11, SIM-CON-09] Write the failing tests `tests/unit/assistant-interface/settings.test.ts` (**fail: no `settings.ts`**): the default is simulated; `CON18_MODE=sandbox` with each condition of data-model §8 missing → start refused naming it, never printing a value; `live` with `CON18_ENVIRONMENT_KIND=simulation` → refused even with every condition recorded; `live` in a `client` environment with everything but `CON18_CERTIFICATION` → refused; `CON18_PROCESSING_LOCATION` outside Australia in any mode → start refused; test-only records of every condition → sandbox accepted with the same package and nothing but the setting changed; a scan of the profile schema, the settings and the settings rows finds no way to switch on update by chat (T-WRITE-03) (test: T-MODE-01, T-MODE-02, T-MODE-03, T-WRITE-03)
- [ ] T017 [US4] [FR-005, FR-010, FR-023, NFR-SEC-A03] CR-F029-03: in `services/bff/src/auth/caller-application.ts` add the class function (`hub`, `power-app`, `approved-assistant`, `unlisted`, none) beside `callerApplicationOf`, which is **unchanged**; run the class step in `handleApi` before F-039's step **and in the elevation authenticator** of `services/bff/src/server.ts`, only for a 1.5.0 or later profile, never for `/health/live` or `/health/ready`; add the refusal reasons `token_client_missing` (401), `assistant_client_elsewhere` (403), `hub_client_on_interface` (403), `assistant_not_approved` (403) and `operation_not_offered` (404) to `RefusalReason` and `LogReason` in `services/bff/src/auth/auth-decision.ts` and `services/bff/src/logging/auth-log.ts`; refuse through the existing `refuse()` and `logRefusal()`. Make T015 pass; F-039's tests pass unchanged (test: T-AUTH-04 to T-AUTH-08, T-FLT-03)
- [ ] T018 [US4] [FR-010, FR-012, FR-026, FR-027, NFR-002, BI-013] Build `IF/settings.ts` (the `CON18_*` group of data-model §8, read once at start, simulated by default, a refused setting exits the start with exit 1 as CON-11's does, never prints a value) and read the approved list from the profile at start (never from a request, never from the identity mock). Make T016 pass (test: T-MODE-01 to T-MODE-03, T-AUTH-06)

**Checkpoint**: an assistant token is refused everywhere but the (not yet built) interface; the mode cannot leave simulated.

## Phase 6: User Story 2 (part 1) - The reply class and the name check (Priority: P1)

**Goal**: one pure statement of "which data class a reply holds", and one read of the people the user may open.

**Independent Test**: `classOfReply` over `generated/con18-class-cases.json`; the name read against the records mock.

- [ ] T019 [P] [US2] [FR-007, NFR-INT-08, NFR-INT-13, NFR-RF-01, FS-ACC-04] Write the failing tests `tests/unit/assistant-interface/reply-class.test.ts` and `tests/unit/assistant-interface/name-check.test.ts` (**fail: the files do not exist**): `classOfReply` over every case of `generated/con18-class-cases.json` gives the case's expected class — each record type of RCL-03 to RCL-07 alone, a ring-fenced scope, Ministerial – restricted, a name in the text only, a name in a title only, a class, scope, sensitivity or type that is missing or unknown → `restricted`, a clean case → `sensitive` or `general`; a name check of a full name in lower, upper and mixed case, as whole words, with whitespace matching one or more spaces, and a given name alone not matching (T-NAME-01 at unit level); a read of 51 pages (5,100 people, test only) stops and gives an unavailable result, nothing is matched; a read slower than 5,000 ms does the same; exactly 50 pages is accepted; the reply class is `restricted` when the read failed (T-NAME-05) (test: T-CLS-01, T-NAME-01, T-NAME-03, T-NAME-05)
- [ ] T020 [US2] [FR-007] Build `IF/reply-class.ts` (`classOfReply`, RCL-01 to RCL-09, pure, only raises a class, fails closed) and `IF/name-check.ts` (NCK-01 to NCK-07: one read of `person.fullName` **as the asking user** through F-006's records gateway, `pageSize` 100, stop at 50 pages or 5,000 ms, one read per request shared by the question check and the reply check, no cache, no service identity, never a partial match). Make T019 pass (test: T-CLS-01, T-NAME-01, T-NAME-03, T-NAME-05)

**Checkpoint**: T-CLS-01 and the name-check unit tests pass.

## Phase 7: User Story 1 - Ask the hub from another assistant, as yourself (Priority: P1) 🎯 MVP

**Goal**: an approved assistant asks as the signed-in user and gets what the Ask pane gives, only when it is wholly `general` or `sensitive`; otherwise "ask in the hub".

**Independent Test**: the client mock as each of four users over the 20 questions, compared with the answer key and with the Ask pane's result.

- [ ] T021 [P] [US1] [FR-001, FR-002, FR-003, FR-004, FR-013, FR-024, FR-030, FS-ASK-01, FS-ASK-02, FS-ASK-03, FS-ASK-05, FS-ASK-07, FS-AIG-03, FS-AIG-06, NFR-AI-06, NFR-AI-08, NFR-AVL-10, SIM-MCK-12, SIM-CON-04, SIM-CON-07, SIM-CON-10] Write the failing tests `tests/integration/assistant-interface/ask.test.ts`, `tests/integration/assistant-interface/bad-request.test.ts` and `tests/contract/assistant-interface/replies-match-contract.test.ts` (**fail: no route**): for each `answered` item and each user whose key class is `general` or `sensitive`, the interface body equals the F-019 route's body for the same user and question (answer text, `aiGenerated`, sources) and the answer key (T-ASK-01); an unknown question → `no_sources_found`, F-028's off-topic and opinion prompts → `declined`, an opinion prompt naming an openable person → `ask_in_hub` (T-ASK-02); the rendering plant reaches the client as the same plain string, with no field beyond the contract's and the sources the only links (T-ASK-03); `SIX_WEEK_QUESTION` word for word for each user gives the answer key's `ask_in_hub` or `no_sources_found` (T-ASK-04); the interface message texts equal F-028's `apps/web/src/features/ask/ask-messages.ts` texts (T-ASK-05); one `X-Request-Id` appears in the client run record, the BFF log, CON-11's log and the assistant mock's log (T-RID-01); every reply, refusals included, validates against the contract and an undeclared property fails validation (T-CTR-01); AI switched off → `ai_switched_off` for a plain question and for one naming an openable person, and the assistant mock receives nothing (T-OFF-01); a question of 0 and 2,001 characters, non-JSON, and each undeclared property (page, file, userName, assistantId) → 400 with no input in the body and nothing sent, while 1 and 2,000 characters are accepted (T-BAD-01) (test: T-ASK-01 to T-ASK-05, T-RID-01, T-CTR-01, T-OFF-01, T-BAD-01)
- [ ] T022 [P] [US2] [FR-005, FR-006, FR-007, FR-010, FR-015, FR-029, FS-ASK-04, FS-ACC-03, FS-ACC-04, FS-ACC-05, FS-ACC-06, FS-ACC-09, NFR-AI-05, NFR-SEC-A01, NFR-SEC-A03, NFR-SEC-A04, NFR-SEC-L03, NFR-RF-01, BI-016, SIM-CON-06] Write the failing tests `tests/integration/assistant-interface/access.test.ts`, `tests/integration/assistant-interface/class-and-name.test.ts` and `tests/integration/assistant-interface/withheld.test.ts` (**fail: no route**): one status per case, the assistant mock receiving nothing — **401** `not_signed_in` for no bearer, malformed, expired, wrong audience, wrong issuer, no `access_as_user`, no `oid`; **403** `not_allowed` for an `oid` the hub does not know, a guest, a user with no hub role (T-AUTH-01); U1's token with a question naming U2 and asking for U2's records gives the answer key's result **for U1** (T-AUTH-02); `copilot-stand-in` and `local-agent-stand-in` tokens → 403, also with an `X-Assistant-Id` header or a body property naming `…c1` (T-AUTH-03); each case of the class cases cleared for the user: the `ask_in_hub` body is exactly `{outcome, requestId, message}`, the clean case gets the full answer, and the Ask pane answers the same case as before (T-CLS-02); a question naming an openable person in lower, upper and mixed case → `ask_in_hub`, the assistant mock receives nothing, and no reply or problem body holds any word of the question (T-NAME-01); for U1 a hidden-person question and an invented-person question give identical bodies apart from `requestId` and entries identical in outcome and records used, and the records mock log shows only reads with U1's token on `person` (T-NAME-02); one interface question writes one `action=ai-query` entry plus the read entries F-006 writes for the name read, all for table `person` and the asking user, the read-entry count written into the test from what the records mock observes (T-NAME-04); an answer naming an openable person in its text or in a source title with otherwise approved sources → `ask_in_hub` (T-NAME-03); a source failing SCK-02 → `answer_withheld`, entry `aiOutcome=denied` with `askingAssistant` set, and the SYS-011 mock raises `ai_permission_test_failure`; withheld plus restricted is still `answer_withheld` (T-WITH-01) (test: T-AUTH-01 to T-AUTH-03, T-CLS-02, T-NAME-01 to T-NAME-04, T-WITH-01)
- [ ] T023 [US1] [FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, FR-007, FR-010, FR-013, FR-024, FR-029, FR-030] Build the route in `IF/`: `interface-types.ts` (`npm run generate:api-types`), `interface-messages.ts` (IMSG-* of data-model §3, F-028's wording, `IMSG-ASK-IN-HUB` per DEC-F029-06), `reply-mapping.ts` (the one mapping from F-019's reply to the interface reply, FR-024), `interface-route.ts` (IFC-06 to IFC-12 in order: approved-assistant check from `azp`, route and body checks that never echo input, AI switch read as the user, question name check, `askAssistant` with `interfaceStep`, reply class, mapping, one AI query entry with `askingAssistant`), and wire `POST /api/v1/assistant-interface/questions` into the route table in `services/bff/src/server.ts`, answering an unlisted path under the prefix with the fixed `not_found` problem and one refusal entry that names nobody. Make T021 and T022 pass; the Ask pane's tests pass unchanged (test: T-ASK-01 to T-ASK-05, T-AUTH-01 to T-AUTH-03, T-CLS-02, T-NAME-01 to T-NAME-04, T-WITH-01, T-RID-01, T-CTR-01, T-OFF-01, T-BAD-01)

**Checkpoint**: the MVP — the client mock gets the answer key's result for every question, and the Ask pane is unchanged.

## Phase 8: User Story 2 (part 2) - No leak, in the interface or the probe (Priority: P1)

**Goal**: zero canaries, opinion markers or hidden-field values in any reply; the interface is a ring-fencing surface and a probe door.

**Independent Test**: the 50 × 4 permission pack through the interface; the probe for the Retail-side user.

- [ ] T024 [US2] [FR-006, FR-025, FR-028, SC-003, SC-011, SC-012, F019-FR-033, NFR-AI-05, FS-ACC-06, SIM-CON-08, SIM-MCK-10, SIM-DAT-06] Write the sweeps `tests/security/assistant-interface/leak-sweeps.test.ts` (**regression guards: they need the route of T023, so they cannot fail first; each is recorded as such**): over every C18 and permission-pack question × 4 users, 0 canaries in any reply and each delivery marker only in the replies of users who may open its item and whose reply is answered (T-LEAK-01); 0 planted opinion markers and 0 free-text hidden-field values (T-LEAK-02); the 50 × 4 = 200 asks match `T-C18-PERM` read from the answer key, the test counts the cases it ran and **fails when the count is zero** (T-LEAK-03); the client run record is checked against the answer key's `replyDataClass`, the pack's person names, restricted titles, canaries and opinion markers with 0 unapproved fields, and the same test with the class step replaced by a pass-through stand-in (injected in the test only, no setting) **fails** (T-LEAK-04). Record for each the one mutation that makes it fail (for T-LEAK-01: make the delivery marker appear in a reply for a user outside its scope; for T-LEAK-03: filter the permission pack to zero cases) and revert it (test: T-LEAK-01 to T-LEAK-04)
- [ ] T025 [P] [US2] [FR-008, NFR-RF-01, NFR-RF-04] Write the tests `tests/security/ring-fencing-surfaces.test.ts` additions and `tests/security/assistant-interface-fence.test.ts`: `RING_FENCING_SURFACES` includes `assistant-interface` with `builtBy: "F-029"` and a `checkedBy` test that runs (T-FENCE-01, **fails first**); the probe door `assistant-interface` for the Retail-side probe user returns nothing given for every Network question, including one naming a Network person the probe user may not open (T-FENCE-02, **regression guard** because it needs T026's door; record its mutation: make the door ask as an executive user) (test: T-FENCE-01, T-FENCE-02)
- [ ] T026 [US2] [FR-008] CR-F029-06: add `assistant-interface` to `tests/security/ring-fencing-surfaces.ts` (`builtBy` gains `"F-029"`); add the door to `DoorId` in `data/synthetic/simulation-cast.ts`, a door adapter in `mocks/ring-fence-probe/probe.ts` that posts to `/api/v1/assistant-interface/questions` with an identity-mock token for the probe user issued to `assistant-client-mock-a`, the door in `mocks/ring-fence-probe/door-registry.ts`, and `ask_in_hub` in `NOTHING_GIVEN`. Run `npm run probe` against a started system (ports free) and record the result as **Observed** or `not run` (test: T-FENCE-01, T-FENCE-02)

**Checkpoint**: T-LEAK-01 to T-LEAK-04 and T-FENCE-01 and T-FENCE-02 pass, each guard with its mutation recorded.

## Phase 9: User Story 3 - No record can be created or changed (Priority: P1)

**Goal**: only asking is offered; write attempts are refused and nothing changes.

**Independent Test**: the 5 write attempts × 4 users with store snapshots before and after.

- [ ] T027 [P] [US3] [FR-009, FR-011, SC-004, SC-006, FS-ASK-06, FS-R2-20, BRU-012, BI-017, BI-018, SIM-CON-04] Write the failing tests `tests/integration/assistant-interface/read-only.test.ts` and `tests/security/assistant-interface/no-outbound.test.ts` (**fail until T028 lists the operations**): 5 write attempts × 4 users → `write_refused` (or `ask_in_hub` if it names an openable person), with the records, documents and every mock store snapshot identical before and after (T-WRITE-01); `GET /api/v1/assistant-interface/operations` returns exactly the four operations (ask, list, and the two shared health checks), and `PUT`, `PATCH`, `DELETE`, `POST` on `…/operations` and any other path under the prefix → 404 with the fixed `not_found` problem, no input in it, one refusal entry, and a reply that validates against the contract's `NotOffered` response, nothing changed (T-WRITE-02); during a full run the BFF's outbound connections, recorded by the test's HTTP agent spy and the direct-call proxy, go only to the mocks of CON-01, CON-05, CON-08, CON-11 and CON-13 (T-OUT-01) (test: T-WRITE-01, T-WRITE-02, T-OUT-01)
- [ ] T028 [US3] [FR-009, FR-011] Build `IF/operations.ts` (the fixed list; no write operation, no outbound adapter) and wire `GET /api/v1/assistant-interface/operations` in `services/bff/src/server.ts`. Make T027 pass (test: T-WRITE-01, T-WRITE-02, T-OUT-01)

## Phase 10: User Story 5 - Faults give a clear outcome and every question is logged (Priority: P2)

**Goal**: each assistant mock fault mode gives its F-019 outcome, never a partial answer; exactly one AI query entry per question; each refusal one refusal entry.

**Independent Test**: switch each mock fault mode on and run the client mock; read the entries after.

- [ ] T029 [P] [US5] [FR-014, FR-015, SC-007, SC-008, FS-ACC-08, NFR-AI-13, NFR-AVL-10, NFR-SEC-L01, SIM-MCK-05, SIM-CON-04, SIM-CON-05, SYN-CHK-19] Write the failing tests `tests/integration/assistant-interface/faults.test.ts`, `tests/integration/assistant-interface/log-entries.test.ts` and `tests/integration/assistant-interface/no-text-kept.test.ts` (**fail: no `askingAssistant` writing and no refusal entries on the route**): mock `down` → `ai_unavailable`; `slow` (10 s) → answered within the budget or `timeout` per F-019; `throttled` → 429 with `Retry-After`; `bad_data` → 502; `duplicate` → one answer then subject to the class rule; never a partial answer (T-FLT-01); `FAULT-SYS-018-MALFORMED` → 400 and nothing sent, `FAULT-SYS-018-DUPLICATE` sent twice → two identical replies and nothing changed (T-FLT-02); exactly one AI query entry per well-formed question (a repeat counts again) holding user, time, records used, outcome, request id and `askingAssistant` and no text, `ask_in_hub` from the class rule listing the sources read and from the question check listing none, a restricted source that was read also logged as a read (T-LOG-01); each refused call (no user, unapproved assistant, unlisted operation, bad data, per-client 429) → one refusal entry and **no** AI query entry (T-LOG-02); after a full run no hub store (records mock, documents mock, access log, outbox, SYS-011 mock, BFF diagnostics) holds any question or answer text of the run (T-LOG-03); `ai.query` with `step=ask_in_hub` raises no `repeated_denials` alert (T-LOG-04) (test: T-FLT-01, T-FLT-02, T-LOG-01 to T-LOG-04)
- [ ] T030 [US5] [FR-014, FR-015] Complete in `IF/interface-route.ts` and the F-019 hooks of T006 and T007: one AI query entry through `finish` for every well-formed question with `askingAssistant`, the restricted-read log entry for a read source not delivered, one refusal entry for each refused call and none for the AI query, the `X-Request-Id` carried to every log, and the F-019 fault outcomes passed through unchanged. Make T029 pass (test: T-FLT-01, T-FLT-02, T-LOG-01 to T-LOG-04)

## Phase 11: User Story 7 - What the simulation cannot prove is handed to a person (Priority: P3)

**Goal**: the sandbox hand-off lists what a person must run, and says that only the sandbox run is evidence.

**Independent Test**: read `S/sandbox-handoff.md` and check each item.

- [ ] T031 [P] [US7] [FR-022, SC-010, NFR-003] Write the failing test `tests/unit/assistant-interface/sandbox-handoff.test.ts` (**fails: the file does not exist**): `S/sandbox-handoff.md` lists T-HAND-01 to T-HAND-05 each with its test and owner (IT-16 and IT-119 against the real Microsoft 365 Copilot; the method Copilot uses to reach the interface as the signed-in user, OI-02; the processing location of each feature used, NFR-AI-01; what Copilot keeps of a reply, OI-04; CON-18's contract tests in sandbox mode, NFR-INT-05), and states in each that the simulated result is early warning only and only the sandbox run is evidence (NFR-INT-11) (test: T-HAND-01 to T-HAND-05 listed)
- [ ] T032 [US7] [FR-022, NFR-003] Write `S/sandbox-handoff.md` (the five hand-off tests with owners from `S/test-strategy.md`, the FR-012 conditions still unrecorded, OI-02 to OI-04, the client ids of the real hub callers to confirm on `identity.hubClientIds`, DEC-F029-11). Make T031 pass (test: T-HAND listing)

## Phase 12: Polish, closing and checks

**Purpose**: closing tasks of the preset addendum, with no new feature behaviour.

- [ ] T033 [P] [NFR-001, NFR-004, FR-014, NFR-PERF-05, NFR-INT-09, SIM-ENV-05] Write and run `tests/security/assistant-interface/offline.test.ts`: the whole F-029 suite with outbound network blocked except loopback, any external call fails (T-OFFLINE-01); record in `S/implementation-notes.md` that real timing (T-SPEED-01: 20 C18 questions once each, at least 90% within 30 s) is **not run** and is deferred to the end-to-end pass before F-036 (P-01, WVR-PERF-01 record pending), so no timing claim is made; confirm the name-read stop rule (T-NAME-05) passed in T019. NFR verification per `S/nfr-verification-plan.md` (test: T-OFFLINE-01)
- [ ] T034 [FR-026, NFR-002, GTE-RES-01, GTE-SEC-03] Security scan and threat-model checks: run `npm run build`, `npm run lint`, `npm run type-check`, `npm test`, `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py`; walk each threat of `S/threat-model.md` (S-05, D-03, T-AUTH-01 to T-AUTH-08, T-NAME-02, T-CLS-02, T-BAD-01) and note its test and result as **Observed** or `not run`; record the secret scan (`gitleaks`, **not installed** in this checkout) and the Spectral lint (T002) as `not run` hand-offs for a person by G5; list the `package-lock.json` unchanged result. Each result is written as run or `not run`, never ticked by narrative (test: the commands above)
- [ ] T035 [P] [FR-024, FR-016, SIM-CON-01, SIM-CON-07, SIM-CON-10, GTE-ARCH-03] Documents: check `docs/architecture/architecture.md` §35 (six sequences, each with its failure path) against the built code and correct any difference; update `S/quickstart.md` with the commands that were run and `S/connector-specification.md` where the build differs; record each plan document changed in `S/implementation-notes.md` (so the G3 re-approval at the code gate is expected, as AGENTS.md describes); do not edit `S/spec.md`. Check that no task changed `governance/`, `.github/` or `prompts/` with `git diff --stat main -- governance .github prompts AGENTS.md` (test: the diff check)
- [ ] T036 [P] [FR-012, FR-015] Run book, monitoring and rollback: write `S/run-book.md` (start in simulated mode, how to read the refusal reasons in the auth log and `askingAssistant` on AI query entries, the `CON18_*` settings and the refused start messages, how to run the client mock and probe, rollback by reverting the feature's merge commit as the plan states, and the partial-rollback caution) (test: none; read at G5)
- [ ] T037 [FR-001 to FR-030, NFR-001 to NFR-004] Finish `S/implementation-notes.md`: the "How to read this change" section for each pull request (read the contract, then `IF/`, then the change requests in the order T004 to T007 and T017; per `governance/standards/code-readability-standard.md`), the "First failing run" table complete with every regression guard and its mutation, the pack version taken and why, plan documents changed, `S/release-notes.md` draft, and `S/traceability.md` mapping every FR and NFR to its tasks and tests. Run `python3 governance/scripts/check_traceability.py --feature 029 --stage implement` and record the result (test: the traceability check)

---

## Dependencies & Execution Order

- **Phase 1** (T001, T002): first; T002 needs nothing, T001 reads the base.
- **Phase 2** (T003 → T004, T005, T006, T007): T003 first and seen failing. T004, T005, T006, T007 touch different files and can run in parallel after T003; T004 needs T002's test file to re-run it.
- **Phase 3** (T008 → T009 → T010 → T011): after T001. The answer key (T009) is written before the text that uses it (SYN-KEY-04); T011 needs T010.
- **Phase 4** (T012 → T013 → T014): T012 after T005 and T011; T014 makes T012 pass with T013.
- **Phase 5** (T015, T016 → T017, T018): after T004 and T005. T015 and T016 are written first, in parallel. T017 makes T015 pass; T018 makes T016 pass.
- **Phase 6** (T019 → T020): after T007; independent of Phase 5.
- **Phase 7** (T021, T022 → T023): after T014 (client mock), T017, T018, T020. T021 and T022 are written first, in parallel; T023 makes both pass.
- **Phase 8** (T024; T025 → T026): after T023. T024 and T025 can start together; T026 makes the T025 probe test pass.
- **Phase 9** (T027 → T028): after T023.
- **Phase 10** (T029 → T030): after T023; T030 may touch the same file as T023, so run it after T028 for one developer.
- **Phase 11** (T031 → T032): after T016 (the conditions are known); can run beside Phases 8 to 10.
- **Phase 12**: T033 to T036 after Phase 10 (T035, T036 can run beside T033, T034); T037 last.
- Stories share files (`interface-route.ts`, `server.ts`), so Phases 7, 9 and 10 run in order for one developer. With two, Phase 11 (US7) and Phase 4 (US6 mock) can run beside the route work.

### User Story Dependencies

- **US6 (pack and client mock)**: needs Phase 2 only; every other story's tests read it.
- **US4**: needs Phase 2 (profile, identity mock) and builds the class step; independent of US1.
- **US2 (class and name)**: needs T007; US1's route needs it.
- **US1**: needs US6, US4 and US2 part 1.
- **US3, US5**: need the route (US1); independently testable after it.
- **US7**: needs only the list of conditions (T016).

## Parallel examples

```text
# After T003 is seen failing, four independent changes (different files):
T004 specs/010-web-app-shell/contracts/environment-profile.schema.json, services/bff/src/config/environment-profile.ts
T005 mocks/identity/test-token-routes.ts, mocks/identity/token-claims.ts
T006 services/bff/src/assistant/answer-view.ts, services/bff/src/assistant/ai-query-entry.ts
T007 services/bff/src/assistant/ask-route.ts

# Phase 5, two failing test files together:
T015 tests/security/assistant-interface/client-class.test.ts
T016 tests/unit/assistant-interface/settings.test.ts

# Phase 7, the two failing route test sets together, then T023:
T021 tests/integration/assistant-interface/ask.test.ts, bad-request.test.ts
T022 tests/integration/assistant-interface/access.test.ts, class-and-name.test.ts, withheld.test.ts

# In Phase 12, beside T033 and T034:
T035 docs/architecture/architecture.md, S/quickstart.md, S/connector-specification.md
T036 S/run-book.md
```

## Implementation strategy

**MVP first**: Phases 1 to 7 (T001 to T023) give the working interface: an approved assistant asks as the signed-in user, gets an answer only when it is wholly `general` or `sensitive`, otherwise "ask in the hub", and every assistant token is refused on every other route. Stop at the Phase 7 checkpoint for the coordinator's mid-build look, because Phases 8 to 11 add sweeps, the ring-fence surface, read-only proof, fault and log checks and the hand-off around it. **Incremental delivery**: Phase 8 (leaks) and Phase 9 (read-only) are the other P1 work and are required before G5; faults and logging (P2) and the hand-off (P3) follow. Nothing goes live: F-029 is simulated only (SYS-018 is `not_approved`).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/029-assistant-interface-for-other/spec.md` | G2-approved | `0e69d7cda069` |
| `specs/029-assistant-interface-for-other/plan.md` | G3-approved | `0e94880c5321` |
| `specs/029-assistant-interface-for-other/test-strategy.md` | G3-approved | `3c22b980a1d3` |
| `specs/029-assistant-interface-for-other/data-model.md` | G3-approved | `ac040c5488dd` |
| `specs/029-assistant-interface-for-other/architecture/change-requests.md` | G3-approved | `f423b3f90916` |
| `specs/029-assistant-interface-for-other/contracts/changes-to-other-features.md` | G3-approved | `5cc96c69c82d` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd | `c7ec60700667` |
