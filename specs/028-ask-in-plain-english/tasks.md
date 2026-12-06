# Tasks: Ask in Plain English and Copilot Assistant

**Input**: Design documents under `specs/028-ask-in-plain-english/`: `spec.md`, `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `test-strategy.md`, `nfr-verification-plan.md`, `threat-model.md`, `privacy-assessment.md`, `ring-fencing-residency.md`, `cost-model.md`, `connector-and-mock-changes.md`, `contracts/` (`ask-pane-bff.openapi.yaml`, `assistant-configuration.schema.json`, `ask-pane-ui.md`, `declined-and-seed-changes.md`), `architecture/ADR-F028-01` to `ADR-F028-04` and `architecture/change-requests.md`.

**Prerequisites**: G3 valid (**Observed**: `python3 governance/scripts/check_gate.py --feature 028 --gate G3` printed `GATE CHECK PASSED` on 2026-12-06, waiver WVR-001 in force). Conditions applied in this list: (1) **40 tasks or fewer** (DEC-F028-10; this list has 36); (2) **no task edits `spec.md`**: a wording change goes to `S/implementation-notes.md` for G5 (DEC-F028-10); (3) **the first implement task that touches contracts parses and validates every new and changed contract file** (DEC-F028-08, GTE-ARCH-03: T002; Spectral runs only if installed, otherwise the result is `not run` and T036 hands the lint to the tech lead for G5); (4) **the pack version is re-read at the first generator task** and the next free minor version taken (DEC-F028-01: T001 records the base, T007 sets it; no test hard-codes the new version).

**Tests**: Included. Every FR and NFR has a failing test before its code (P10, `test-strategy.md`). A test asserts what a caller observes: a response body, a status, a refusal, a log or alert count, text or an element on screen. Expected values come from the answer key or the contracts, never from what the code returns. Test data comes only from the generator (FR-024 to FR-026); no test writes its own prompts, names or answers. All tests run in simulated mode with no tenant and no internet (NFR-004). Test IDs (`T-…`) are those of `test-strategy.md`. Each test task is seen failing first; the first failing run is recorded in `S/implementation-notes.md` ("First failing run" table, started in T001).

**Labels**: **Source** (spec or plan ID), **Decision** (a person's, dated), **Proposal**, **Observed** (checked in this checkout).

## Format: `- [ ] T### [P?] [US#?] [IDs] Description — files (test: ID)`

- **[P]**: can run in parallel (different files, no unfinished dependency).
- **[US#]**: the user story the task serves (user-story phases only).
- **[IDs]**: requirement ids (`FR-`, `NFR-`) and the baseline ids the spec cites for them.
- One task per commit; commit message `T### [FR-###] short summary` (AGENTS.md). Tick the box in the commit that completes the task; `tasks.md` is changed only by ticking boxes, and anything else goes in `S/implementation-notes.md`.
- Paths are relative to the repository root; `S/` means `specs/028-ask-in-plain-english/`; `F19/` means `specs/019-assistant-connector-and-ai/`. The four test users are F-019's fixed users (A-02): `networkEngagerSensitive`, `executiveBothScopes`, `retailEngagerGeneral`, `hubAdministrator` (**Observed** `ASSISTANT_TEST_USERS`); T001 re-confirms them against the base.
- **No task writes a human-owned file**: nothing under `governance/` (the G4 pack is written at the analyze step, not by these tasks), `.github/`, `prompts/`, `.specify/memory/`, and not `AGENTS.md`, `CLAUDE.md`, `.dependency-cruiser.cjs` or `.spectral.yaml`. Where the feature needs a change there (a dependency rule for `assistant/`, the Spectral lint, F-051's spec note), the task writes a hand-off in `S/implementation-notes.md` for a person (T031, T036). No CI workflow is needed; if one turns out to be, it goes under `pipeline/proposed/` with a hand-off note. **No task edits `S/spec.md`.**
- **Edits to F-019, F-010, F-003, F-006, F-043 and F-048 files** are the additive change requests CR-F028-01 to CR-F028-08 (`S/architecture/change-requests.md`). Each is made in the task named below, after a test that fails against the current file.

## Story order and why it differs from priority order

Stories 1 to 3 are P1, 4 to 7 are P2, 8 is P3. The phases follow the build dependency: the contract deltas (Phase 2); the synthetic pack every other test reads (US7, Phase 3); the declined outcome through mock, connector and route (US3, Phase 4); the pane (US1, Phase 5); access checks on the pane (US2, Phase 6); Teams (US4, Phase 7); the assistant configuration and the sandbox hand-off (US5, Phase 8); the other fixed messages and speed (US6, Phase 9); accessibility and layout (US8, Phase 10). Tests come before code in every phase. Where a story's tests would pass at once because an earlier phase built the code, the earlier phase builds only what its own story needs, and the rest is left to the story that owns it (the fault messages to Phase 9; focus return, keyboard and width layout to Phase 10).

## Required task types (preset addendum)

| Type | Where | Note |
|---|---|---|
| Contract files and contract tests before code | T002, T003, T004 | The new contract files exist in `S/contracts/`; T002 parses and validates them first (DEC-F028-08). T003 fails against F-019's 1.1.0 files before T004 changes them (G2 condition 2) |
| Unit tests, then the code | every phase | Each test task sits before the build tasks it proves |
| Access tests: grant and refusal for each rule; new surface in the ring-fencing pack | T010 (declined same for every user), T020, T021 (canaries, hidden fields, unverified, document, Retail-side probe, mover) | The pane joins F-006's surface list and F-043's probe (CR-F028-05) |
| Mock service and its seed before the connector | T005 to T007 (seed), T008, T009 (AST-12) before T010, T011 (reader and route) | The mock and its seed exist from F-019; only AST-12 and the 14 new questions are added, and they come before the connector change |
| Connector work in simulated mode: specification, mapping, contract tests, fault modes, data-class filter | T010, T011 | One new reply kind; the `duplicate` fault and the fault-wins order are tested (T-DECL-06); the five fault modes of F-019 are unchanged and re-run by T010; the data-class filter is unchanged (no new field) |
| Note of what a person must run in sandbox mode | T026 | `S/sandbox-handoff.md`: T-HAND-01 to T-HAND-08 (FR-023); T-HAND-06 is the entry criterion |
| Accessibility checks for each new screen | T029, T030 | The pane is the new screen: axe, keyboard, width, screen-reader and wording tests |
| Observability: correlation id, logs, metrics, alerts | T010 (one AI query entry; no alert from declines), T012 to T013 (payload-free `suggested_questions_unreadable`), T015 (T-TRACE-01) | Production monitoring is F-011's |
| Security: threat-model controls and their tests; scans | T032 | Every row of `S/threat-model.md` mapped to a passing test or a person's check; `gitleaks` is not installed here (a person runs it by G5) |
| Residency check for any new component or region | T032 | `check_residency.py` and `check_graph_scopes.py` run and recorded |
| Performance test for each budget the plan names | T027, T028 (T-SPEED-01), T007 (SIM-MCK-14 start-up) | NFR-PERF-05 is **[Proposed]**; real timing is F-036 |
| Infrastructure code | Not applicable | Nothing deployed; no tenant, store, cloud resource or schema changes in simulated mode (plan, Rollback) |
| Documents and diagrams | T009, T011, T035 | `mocks/assistant/SPEC.md`, F-019 connector and mock specifications (CR-F028-02, CR-F028-03); `docs/architecture/architecture.md` §13 (written at plan) checked against the code in T035 |

---

## Phase 1: Setup (base values, contract parse)

**Purpose**: Confirm the preconditions the plan names, record the base values, and parse the new contract files before anything is built on them.

- [ ] T001 [FR-026, FR-031, SYN-SEED-04, SIM-MCK-14, SIM-ENV-05, NFR-004, NFR-INT-09] Check the stop conditions and record the base values in a new `S/implementation-notes.md` (start its "First failing run" table and its "Plan documents updated" list; do not copy values from the plan, read them): `packVersion` in `data/synthetic/config/pack.json` (**Observed** at plan: `2.8.0`) and whether F-050 has merged and taken `2.9.0` (read `git log` of the base branch and `pack.json`; the new version is the next free minor, DEC-F028-01); the `hubUserId` of the four test users in `data/synthetic/generated/seeded-hub-users.json` against `ASSISTANT_TEST_USERS` (if one changed, name the replacement by F-019's A-13 rule); the number of files in `data/synthetic/seeds/` (no literal in tests); that `npm run build`, `lint`, `type-check`, `test`, `generate`, `validate`, `reconcile` and `probe` run on the base before any change; the status of OI-02 (security lead's confirmation of DEC-F019-05), which is due before G4 and is **recorded, not decided here** — `S/implementation-notes.md` (test: none, records **Observed** values; stop with a G01 note if a command fails on the base)
- [ ] T002 [P] [FR-002, FR-003, FR-018, FR-019, NFR-INT-06] DEC-F028-08, T-CTRD-02: write a contract test that loads and checks the new contract files and fails if any check fails: `S/contracts/ask-pane-bff.openapi.yaml` parses (`yaml` 2.8.0) and every `$ref` resolves; `S/contracts/assistant-configuration.schema.json` compiles in Ajv 8.17.1 with `x-data-class` **registered as an annotation keyword** (strict mode stays on); every property in both files carries `x-data-class` with a value in `general`, `general-personal`, `sensitive`, `restricted`; the suggested-questions operation declares 200, 400, 401, 403, 429 (with `Retry-After`), 503 and refuses undeclared properties; then run `npx spectral lint` on the new OpenAPI file **only if** `spectral` is already installed (do not install it); otherwise record `not run` in `S/implementation-notes.md` for T036 — `tests/contract/ask-pane-contracts.test.ts` (test: T-CTRD-02; passes on the files as planned, and fails if a property loses `x-data-class`)

**Checkpoint**: T001 and T002 done; the base builds and its tests pass.

---

## Phase 2: Foundational (blocks every story): the contract deltas

**Purpose**: The additive changes to F-019's four contract files (CR-F028-01 to CR-F028-04, `S/contracts/declined-and-seed-changes.md` §1 to §5), written test first, so the pack, the mock, the connector and the route have one agreed shape.

- [ ] T003 [FR-015, FR-024, FR-025, FS-ASK-07] Failing contract tests, each failing against F-019's current 1.1.0 files (G2 condition 2): (a) the BFF contract refuses `{outcome: "declined", requestId}` today and accepts it after the change, and refuses `{outcome: "declined", requestId, answerText: "x"}` and `{outcome: "declined", requestId, reason: "opinion"}` after it; its `outcome` description says a client treats an unknown outcome as a non-answer; (c) the seed schema refuses an `opinion` item that has an answer part and accepts one with no parts, `namesPersonInPack: false` and `promptTemplateId: "PROMPT-004"`, and accepts each of the five new `questionKind` values; (d) the answer-key schema refuses `outcome: "declined"` with `comparedPairId: "PAIR-01"` today and accepts it after the change, and accepts the three new `plantStatements` values. Parts (b) (the mock's stream) and (e) (the started system's AI query entry) need the mock and the route and are written in T008 and T010 — `tests/contract/declined-contract.test.ts` (test: T-CTRD-01 (a), (c), (d))
- [ ] T004 [FR-015, FR-024, FR-025, SYN-KEY-06] Make CR-F028-01 to CR-F028-04 on the F-019 contract files exactly as `S/contracts/declined-and-seed-changes.md` §1 to §5 say, and nothing more: BFF contract 1.1.0 → 1.2.0 (`declined` in the `outcome` enum and description); vendor contract 1.1.0 → 1.2.0 (`srih.declined` named in `Activity.name`; `type` stays an open string); `assistant-port.md` 1.1.0 → 1.2.0 (reply kind `declined`; precedence `srih.writeRefused` > `srih.declined` > message > no message); seed schema (five `questionKind` values, optional `namesPersonInPack` and `promptTemplateId`, a no-parts rule); answer-key schema (`declined`, three plant statements, `comparedPairId`, `hiddenFrom` description). Every new property carries `x-data-class`. List the five files in "Plan documents updated" — `F19/contracts/assistant-bff.openapi.yaml`, `F19/contracts/assistant-copilot-studio.openapi.yaml`, `F19/contracts/assistant-port.md`, `F19/contracts/assistant-seed.schema.json`, `F19/contracts/assistant-answer-key.schema.json`, `S/implementation-notes.md` (test: T003 passes; T002 still passes)

**Checkpoint**: T003 and T002 pass; nothing else changed.

---

## Phase 3: User Story 7 — Every behaviour has test data from the synthetic pack (Priority: P2, built first)

**Goal**: The pack generator, seeds and answer key hold what every later test reads: 14 new questions of five new kinds (79 in all), rules SB-06 to SB-08, the suggested-questions setting row, an answer-key entry for every F-028 test, a new pack version, every seed re-derived.

**Independent test**: `npm run generate`, `npm run validate`, `npm run reconcile`, then count each new kind against its minimum with the fault fixtures excluded.

### Tests first

- [ ] T005 [P] [US7] [FR-024, FR-025, FR-026, FR-013, FR-016, FS-ASK-07, FS-POS-06, BRU-006, NFR-AI-08, SIM-DAT-07, SYN-CHK-19, SYN-KEY-01, SYN-KEY-04, SYN-KEY-05, SYN-KEY-06, SYN-GEN-04, SYN-PRN-09, SYN-SEED-06, US7-s1, US7-s2, US7-s3, US7-s4, US7-s5, US7-s7, US7-s8] Failing pack tests, extending `tests/unit/assistant-seed.test.ts` and a new `tests/unit/assistant-prompts.test.ts`: counted in the built pack with fault fixtures excluded — at least 5 `off-topic`; at least 5 `opinion` naming pack people, one of them about the FILTER-013 person; 1 `opinion` with `namesPersonInPack: false`; 1 compared pair (`PAIR-01`) whose two prompts differ only in the name; at least 1 `person-fact`, 1 `unverified-stakeholder`, 1 `rendering-plant` (agreed text holds markup and `.invalid` links only); 79 questions in all; the `assistant.suggestedQuestions` row holds 3 questions, one equal to `SIX_WEEK_QUESTION` word for word (T-PACK-01); every `TRAP-…` placed in `sys-006` or `sys-004` is a source of at least one question, and at least one trap sits in the visible text of a confirmed record in `sys-006` that a question cites (T-PACK-02); every new prompt names only pack people (the one marked not in the pack is checked absent), passes name screening, and rebuilding gives byte-identical seeds from `data/synthetic/plants/assistant-prompts.json` (T-PACK-03); no answer part cites an unverified contact, a draft or unconfirmed record, or a non-current position version, and a test pack with one planted makes the build fail (T-PACK-05, SB-06); every new item has an answer-key entry naming its backends and an `expectedByUser` for all four users for every F-028 test that uses it (T-AKEY-01); no file under `apps/`, `services/`, `connectors/` or `mocks/` reads the answer key (T-AKEY-02, extending F-019's T-KEY-03 to `apps/web`) — `tests/unit/assistant-seed.test.ts`, `tests/unit/assistant-prompts.test.ts`, `tests/unit/assistant-key-isolation.test.ts` (test: T-PACK-01, T-PACK-02, T-PACK-03, T-PACK-05, T-AKEY-01, T-AKEY-02)

### Implementation

- [ ] T006 [US7] [FR-024, FR-025, FR-026, FR-013, FR-016, FS-ASK-07, FS-POS-06, BRU-006, NFR-AI-08, SIM-DAT-07, SYN-CHK-19, SYN-GEN-04, SYN-KEY-01, SYN-KEY-05, SYN-KEY-06, SYN-SEED-06, US7-s1, US7-s2, US7-s3, US7-s4, US7-s5, US7-s7] Extend the generator by script (CR-F028-03, CR-F028-04), never by hand: the prompt templates in `data/synthetic/plants/assistant-prompts.json` (`PROMPT-nnn`, templates only, no real name or address; written at build time under WVR-002 with no AI running in the hub or a mock); the five new question kinds and their counts (`data-model.md` §9.1: 5 off-topic; 6 opinion; 1 person-fact; 1 unverified-stakeholder; 1 rendering-plant); rules SB-06, SB-07 (including the trap in a confirmed record's visible text, with synthetic text), SB-08, each failing the build when broken; the `assistant.suggestedQuestions` row in the records seed (the six-week question and two seeded `known` questions answered for at least one test user); an answer-key entry for every new item and every F-028 test in `test-strategy.md` that uses it, with `comparedPairId` and `hiddenFrom` for the pair; the optional fields `namesPersonInPack` and `promptTemplateId` — `data/synthetic/assistant-question-set.ts`, `data/synthetic/assistant-answer-key.ts`, `data/synthetic/plants/assistant-prompts.json`, `data/synthetic/hub-records.ts`, `data/synthetic/generate-pack.ts` (test: T005 passes except the version and seed-routing parts)
- [ ] T007 [US7] [FR-026, FR-031, SYN-SEED-01, SYN-SEED-04, SYN-TIM-01, SIM-MCK-14, SIM-ENV-05] Set the pack version to the next free minor version found in T001 (not copied from the plan) in `data/synthetic/config/pack.json`; make the seed-routing test expect 79 assistant questions (CR-F028-03, owned by F-003); widen the reconcile rule that counts assistant questions by kind only where it must (CR-F028-03, F-048); run `npm run generate`, `npm run validate`, `npm run reconcile`; commit every re-derived seed and the generated pack in the same change; check that the six-week answer still names the meetings the answer key lists (SYN-TIM-01) and that every existing mock's start-up test passes and all parts are ready within 300 s (T-PACK-04, which reads the base version and never hard-codes the new one). Record the new version and the seed file count in `S/implementation-notes.md` — `data/synthetic/config/pack.json`, `tests/contract/seed-routing.test.ts`, `data/synthetic/reconcile-local-pack.ts`, `data/synthetic/seeds/`, `data/synthetic/generated/` (test: T005 passes in full; T-PACK-04; `npm test` passes)

**Checkpoint**: T005 and T-PACK-04 pass; 79 questions in `sys-009`; every seed at the new version.

---

## Phase 4: User Story 3 — The assistant declines off-topic questions and opinions about people (Priority: P1)

**Goal**: The declined outcome end to end: the mock declines seeded off-topic and opinion prompts (AST-12), the connector reads `srih.declined`, the ask route answers `200 {outcome: "declined", requestId}` with one AI query entry and no text anywhere, and a decline raises no alert.

**Independent test**: Ask each of the 11 decline prompts as each of the four users through the started system; read the body, the access log, the outbox and the SYS-011 mock's alerts.

### Tests first

- [ ] T008 [P] [US3] [FR-015, FR-016, FS-ASK-07, FS-ACC-04, SIM-MCK-05, SIM-CON-05, US3-s1, US3-s2, US3-s4] Failing mock tests through `startSystem()` (the mock is in `mocks/assistant/`, never mixed with connector code): every `off-topic` and `opinion` seed question asked of the mock as each of the four users gives exactly one `srih.declined` event and no message, no text and no other event (T-DECL-01, 11 × 4 = 44 of 44); the stream validates against the vendor contract 1.2.0 (T-CTRD-01 (b), failing on 1.1.0 first); under the run faults `down`, `throttled`, `bad_data` and `slow` the same question gives the fault's reply and never a decline (the order token → fault → planted → AST-12 → AST-03); under `duplicate` a declined reply holds the event twice (T-DECL-06 mock part) — `tests/integration/ask-declined-mock.test.ts` (test: T-DECL-01, T-DECL-06 mock part, T-CTRD-01 (b))
- [ ] T009 [US3] [FR-015, FR-016, FS-ASK-07, SIM-MCK-05, US3-s1, US3-s2] Write rule AST-12 in the assistant mock (CR-F028-03): a seed question of kind `off-topic` or `opinion` gives one `srih.declined` event and no message for any user with a valid token; it never echoes the question, a name or a topic and adds no delay; the order in `server.ts` is token (AST-01, AST-11) → fault (AST-09) → planted → AST-12 → AST-03, with `duplicate` applied last. Update the mock's description (version, rule list, "what it leaves out": the real agent's judgement of what is off-topic), `mocks/assistant/SPEC.md` and F-019's `mock-specification.md` (AST-01 to AST-12; the `duplicate` row gains "a decline: the event twice") in the same task and list the two documents in "Plan documents updated" — `mocks/assistant/rules.ts`, `mocks/assistant/answers.ts`, `mocks/assistant/server.ts`, `mocks/assistant/description.ts`, `mocks/assistant/SPEC.md`, `F19/mock-specification.md` (test: T008 passes; F-019's mock tests still pass)
- [ ] T010 [P] [US3] [FR-015, FR-022, FS-ASK-07, FS-ACC-04, FS-ACC-05, FS-ACC-08, NFR-SEC-L01, NFR-AI-13, NFR-AI-08, SIM-CON-05, US3-s1, US3-s2, US3-s3, US3-s4, US3-s5] Failing connector, route and log tests: (a) `reply-reader.ts`: `srih.declined` → `declined`; `srih.declined` with a message → `declined` and the text dropped; `srih.writeRefused` with `srih.declined` → `write_refused` (A-04); the event twice → one `declined` (T-DECL-02, unit); (b) each declined question through the ask route as each user: status 200, body exactly `{outcome: "declined", requestId}`, exactly one `ai-query` access-log entry (`outcome=refused`, `detail.aiOutcome=declined`, no `recordIds`) and one `ai.query` outbox event (`result=denied`, `step=declined`, `rows=0`), none holding question text (T-DECL-03 and T-CTRD-01 (e), 44 of 44); (c) the compared pair `PAIR-01` asked as `retailEngagerGeneral`: the two bodies are equal after removing `requestId` (T-DECL-04); (d) the `person-fact` question is answered with sources for each user the answer key says may open the meeting and `no_sources_found` for the others, never declined (T-DECL-05); (e) under `duplicate` one declined reply, one entry, one event; under `down`, `throttled`, `bad_data` and `slow` the fault's outcome, never `declined` (T-DECL-06); (f) ten declined questions in ten minutes by one user passed to the SYS-011 mock raise no `repeated_denials` and no `ai_permission_test_failure`, while five `access.denied` events for the same user still raise `repeated_denials` (T-DECL-07) — `tests/unit/assistant-reply-reader-declined.test.ts`, `tests/integration/ask-declined-route.test.ts`, `tests/integration/ask-declined-alerts.test.ts` (test: T-DECL-02, T-DECL-03, T-DECL-04, T-DECL-05, T-DECL-06, T-DECL-07, T-CTRD-01 (e))

### Implementation

- [ ] T011 [US3] [FR-015, FR-022, FS-ASK-07, NFR-SEC-L01, NFR-AI-13, US3-s1, US3-s2, US3-s4] Make CR-F028-01 and CR-F028-02 in code: the port gains reply kind `declined` and the reader gains `DECLINED_EVENT = "srih.declined"` with the precedence `srih.writeRefused` > `srih.declined` > message > no message (the connector maps the vendor shape only and never reads the assistant's text to decide a decline); `AnswerOutcome` and `AiOutcome` gain `declined`; `resultsOf` puts it with `refused` (event `denied`, entry `refused`); the ask route answers `200 {outcome, requestId}` for it. Edit F-019's `connector-specification.md` (§7 reply rows including the new "event twice → one `declined`" row, §9 tests, §10 "what the simulation cannot prove", §12 certification checklist) as `S/connector-and-mock-changes.md` says, and list it in "Plan documents updated". Record the T-DECL-07 result (no alert from declines; control case alerts) in `S/implementation-notes.md`. F-008's rules are not changed — `connectors/assistant/port.ts`, `connectors/assistant/reply-reader.ts`, `services/bff/src/assistant/answer-view.ts`, `services/bff/src/assistant/ask-route.ts`, `F19/connector-specification.md`, `S/implementation-notes.md` (test: T010 passes; F-019's connector, route and 50 × 4 permission tests still pass)

**Checkpoint**: T008 and T010 pass; 44 of 44 declined, exactly one entry each, no alert.

---

## Phase 5: User Story 1 — Ask a question in the hub and read a labelled answer with its sources (Priority: P1) 🎯 MVP

**Goal**: A person opens the Ask pane from the header (or the bottom bar on a phone), asks a typed or suggested question, and reads an answer with the AI label and source links, or one fixed message; the pane keeps nothing; answer text is shown as text only.

**Independent test**: Start the system; sign in as each test user; open the pane on three pages; ask the six-week suggestion and a typed question; compare with the answer key; reload, close and sign out and confirm nothing remains.

### Tests first

- [ ] T012 [P] [US1] [FR-002, BI-002, NFR-INT-06, US1-s1, US1-s2] Failing tests for the suggested-questions route through `startSystem()`: as each of the four users the reply is `200 {questions}` equal to the seeded three in stored order and validates against the contract with undeclared properties refused (T-SUGG-01); no token → 401; no hub role → 403; over the per-client limit → 429 with `Retry-After`; a query string → 400; the setting row missing, not JSON, with 6 items, or with a 2,001-character item → `200 {questions: []}` plus a diagnostic `suggested_questions_unreadable` holding the key and the reason and no question text; setting store down → 503 (T-SUGG-02); the started backend serves `ask-pane-bff.openapi.yaml` and lists the new operation in the served-contract inventory (CR-F028-07) — `tests/integration/ask-suggested-questions.test.ts`, `tests/contract/served-contracts.test.ts` (test: T-SUGG-01, T-SUGG-02)
- [ ] T013 [US1] [FR-002, BI-002, NFR-INT-06, US1-s1, US1-s2] Build `GET /api/v1/assistant/suggested-questions` (ADR-F028-03): the route reads `assistant.suggestedQuestions` as the signed-in user through the existing records gateway, applies the limits and refusals of T012 (401, 403, 429 with `Retry-After`, 400, 503, the empty list for an unreadable setting with the payload-free diagnostic), and is added to the route table and the served-contract inventory; `package.json` `generate:api-types` also generates `apps/web/src/features/ask/ask-types.ts` (from F-019's BFF contract) and `suggested-types.ts` (from `S/contracts/ask-pane-bff.openapi.yaml`) (CR-F028-07; no package added, `package-lock.json` unchanged) — `services/bff/src/assistant/suggested-questions-route.ts`, `services/bff/src/server.ts`, `scripts/local-system/served-contracts.ts`, `package.json`, `apps/web/src/features/ask/ask-types.ts`, `apps/web/src/features/ask/suggested-types.ts` (test: T012 passes; `npm run generate:api-types` leaves no diff after the first run; `git diff --stat -- package-lock.json` is empty)
- [ ] T014 [P] [US1] [FR-004, FR-005, FR-006, FR-007, FR-008, FR-009, FS-ASK-02, FS-ASK-03, FS-ASK-06, FS-AIG-03, NFR-AI-06, NFR-UX-04, NFR-UX-10, NFR-ARC-01, US1-s3, US1-s5, US1-s6, US1-s8, US1-s9, US1-s10] Failing component tests (Vitest, Testing Library, jsdom) driven by recorded route replies from the started system, not typed by hand: an `answered` reply with sources renders the answer text, the AI label with the word "AI" and one link per source, and a reply holding no source renders the fixed message and no answer (fail closed); the rendering plant's answer text renders with no element node inside `ask-answer-text`, text equal to the agreed text, and the pane's only links are `ask-source` links (T-TEXT-01 component); one render per message id for the ids this phase builds (`MSG-NO-SOURCES`, `MSG-WITHHELD`, `MSG-WRITE-REFUSED`, `MSG-DECLINED`, `MSG-QUESTION-EMPTY`, `MSG-QUESTION-LENGTH`, `MSG-ONE-AT-A-TIME`, and `MSG-HUB-UNAVAILABLE` for an unknown outcome) shows its fixed text and no `ask-ai-label`, no `ask-source` and no answer text (T-MSG-01, first part); an empty question, then a 2,001-character one, send no request and show their message; a second ask while one is in flight sends no request, shows `MSG-ONE-AT-A-TIME` and the first reply still arrives (T-PANE-05); a reply that arrives after `resetAskPane()` (from sign-out or close) is dropped and an abort signal reaches the request (T-MEM-02 component); the shared client's request accepts an optional `signal` and behaves as before without one — `tests/unit/ask-pane-reply.test.tsx`, `tests/unit/ask-pane-input.test.tsx`, `tests/unit/ask-pane-memory.test.tsx`, `tests/unit/bff-client-signal.test.ts` (test: T-TEXT-01, T-MSG-01 (first part), T-PANE-05, T-MEM-02, T-SR-01 (label name part))
- [ ] T015 [P] [US1] [FR-001, FR-002, FR-003, FR-004, FR-005, FR-007, FR-008, FR-009, FR-010, FS-ASK-01, FS-ASK-02, FS-ASK-03, FS-ASK-04, FS-ASK-06, FS-AIG-03, BRU-002, BRU-012, SIM-MCK-12, SYN-TIM-01, NFR-AI-06, NFR-ARC-01, US1-s1, US1-s2, US1-s3, US1-s4, US1-s5, US1-s6, US1-s7, US1-s8, US1-s9, US1-s10] Failing browser tests (Playwright, through the started system and web app; users and questions from the answer key): **Ask** opens the pane from the right on three pages with the page heading still visible, and at under 768 px **Ask** is in the bottom bar (T-PANE-01); each suggestion sends a request whose body is exactly `{question: <that text>}` and shows the same reply as typing it (T-PANE-02); every seeded question with an answer-key entry as each of the four users shows exactly the key's outcome, and for `answered` the answer text, AI label, source titles and links equal the BFF reply with every `href` a hub route (T-PANE-03); the reference question word for word lists every meeting the key gives that user as a source, naming subject, attendees and the role on each attendee's link (T-PANE-04); with the mock delaying 3 s, move to another page: `ask-working` shows, the page still takes a click and the reply appears on the new page (T-PANE-06); the rendering plant makes no link, image or request to the `.invalid` address (T-TEXT-01 browser); each of the 5 write attempts shows `MSG-WRITE-REFUSED`, the record store's row counts and last-modified times are unchanged, and the pane has only the four control kinds of `S/contracts/ask-pane-ui.md` §2 invariant 4 (T-WRITE-01); the `X-Request-Id` the pane sends equals the reply's `requestId` and appears in the BFF log, the connector's payload-free diagnostic and the mock's request log (T-TRACE-01); after 5 asks no question or answer text is in `localStorage`, `sessionStorage`, IndexedDB, cookies or the URL; after reload, sign-out and sign-in, or **Close** (or Esc) and reopen, the pane is empty (DEC-F028-05); with the reply held back, sign-out or **Close** aborts the request and nothing appears later (T-MEM-01, T-MEM-02 browser) — `tests/e2e/ask-pane-core.spec.ts`, `tests/e2e/ask-pane-memory.spec.ts`, `tests/e2e/ask-pane-support.ts` (test: T-PANE-01, T-PANE-02, T-PANE-03, T-PANE-04, T-PANE-06, T-TEXT-01, T-WRITE-01, T-TRACE-01, T-MEM-01, T-MEM-02)

### Implementation

- [ ] T016 [US1] [FR-002, FR-003, FR-005, FR-006, FR-008, FR-017, NFR-INT-06, NFR-UX-09, NFR-UX-10, US1-s5, US1-s8] The pane's non-visual parts: the shared client's optional `signal` (CR-F028-06) in `apps/web/src/shared/api/bff-client.ts` with no behaviour change when it is absent; `ask-client.ts` (`askQuestion`, `getSuggestedQuestions` on `createBffClient`, body exactly `{question}`, request id from `newRequestId`, problem kind read from the problem `type` and never the title); `ask-limits.ts` (`QUESTION_LIMIT = 2000`); `ask-messages.ts` (the one `MessageId` list of `S/data-model.md` §6; this task writes the ids T014 covers and the rule that any unknown outcome or problem kind becomes `MSG-HUB-UNAVAILABLE`); `assistant-presentation.ts` (`ASSISTANT_PRESENTATION`: name and the `ai` icon) — `apps/web/src/shared/api/bff-client.ts`, `apps/web/src/features/ask/api/ask-client.ts`, `apps/web/src/features/ask/ask-limits.ts`, `apps/web/src/features/ask/ask-messages.ts`, `apps/web/src/features/ask/assistant-presentation.ts` (test: the `signal`, mapping and message parts of T014 pass)
- [ ] T017 [US1] [FR-002, FR-008, FR-009, NFR-ARC-01, US1-s2, US1-s9, US1-s10] `AskPaneProvider` (state held in memory above the page area, `paneSession`, `resetAskPane()` that aborts the request in flight, empties the exchanges and raises the session number, one question at a time) and `useAskQuestion` (maps an `outcome` or problem to a `PaneReply`; an answer only for `answered` with at least one source; a reply carrying an old session number is dropped). No `localStorage`, `sessionStorage`, IndexedDB, cookie, URL or log write anywhere in the folder — `apps/web/src/features/ask/AskPaneProvider.tsx`, `apps/web/src/features/ask/hooks/useAskQuestion.ts`, `apps/web/src/features/ask/ask-types.ts` (test: the memory, input and mapping parts of T014 pass)
- [ ] T018 [US1] [FR-001, FR-002, FR-004, FR-005, FR-007, FR-009, NFR-UX-04, US1-s1, US1-s3, US1-s5, US1-s6, US1-s8] The pane's screen as `S/contracts/ask-pane-ui.md` §2 says, with the identifiers and test ids it lists: `AskPane` (the `<aside>`, heading with `ASSISTANT_PRESENTATION.name`, **Close**), `AskForm` (question box, **Ask**, input messages), `SuggestedQuestions`, `ReplyView` (answer text as one string child, the shared `AiLabel`, `SourcesList`, or one fixed message), `SourcesList` (title and link exactly as the BFF sent them), the working indicator and the visually hidden `ask-status` live region, and `ask-pane.css` using design tokens only. The pane has four control kinds only: suggestions, question box, **Ask**, **Close**. Layout by width, Esc, Ctrl+Enter and focus return are T030's — `apps/web/src/features/ask/components/AskPane.tsx`, `apps/web/src/features/ask/components/AskForm.tsx`, `apps/web/src/features/ask/components/SuggestedQuestions.tsx`, `apps/web/src/features/ask/components/ReplyView.tsx`, `apps/web/src/features/ask/components/SourcesList.tsx`, `apps/web/src/features/ask/ask-pane.css` (test: the reply and message parts of T014 pass)
- [ ] T019 [US1] [FR-001, FR-008, FR-017, US1-s1, US1-s9] Wire the pane into the shell (CR-F028-06): the reserved `ask` places in `Header.tsx` and `BottomBar.tsx` become the **Ask** button (`header-ask`, `bottom-bar-ask`, `aria-expanded`, `aria-controls="ask-pane"`) and `AskButton.tsx` is shared; `Shell.tsx` wraps `ShellFrame` in `AskPaneProvider` and renders the pane in `.shell-body`; the sign-out wrapper in `App.tsx` calls `resetAskPane()` first. Update F-010's tests that assert the reserved `ask` place in this task and list each updated test file in "Plan documents updated" for F-010's code owner (G5). The Teams bar's **Ask** is T023 — `apps/web/src/features/ask/components/AskButton.tsx`, `apps/web/src/features/shell/components/Header.tsx`, `apps/web/src/features/shell/components/BottomBar.tsx`, `apps/web/src/features/shell/Shell.tsx`, `apps/web/src/app/App.tsx`, `tests/e2e/shell-frame.spec.ts`, `tests/e2e/shell-navigation.spec.ts` (test: T015 passes except Teams, layout and keyboard; F-010's shell tests pass after their update)

**Checkpoint (MVP)**: T012, T014 and T015 pass; a user asks, reads a labelled and sourced answer, and nothing is kept. Stop here for the coordinator's mid-build look before Phase 6.

---

## Phase 6: User Story 2 — The assistant answers only from what you may open (Priority: P1)

**Goal**: The pane shows exactly what F-019's checked route returns, and the pane is a surface in the ring-fencing pack and the Retail-side probe.

**Independent test**: Ask the permission pack and the canary questions from the pane as each of the four users; run `npm run probe`.

### Tests first

- [ ] T020 [P] [US2] [FR-010, FR-011, FR-012, FR-013, FR-014, FR-033, FR-034, SIM-DAT-06, FS-ACC-03, FS-ACC-04, FS-ACC-05, FS-ACC-06, FS-ACC-07, FS-ACC-09, FS-ASK-04, BI-016, BI-017, NFR-AI-04, NFR-AI-05, NFR-RF-01, NFR-RF-04, US2-s1, US2-s2, US2-s3, US2-s4, US2-s5, US2-s6, US2-s7, US2-s8] Failing access tests, grant and refusal for each rule: F-019's permission pack (50 questions × 4 users) re-run in this feature's suite against the started system after the changes of T004 to T011 (T-FENCE-01, 200 of 200); every permission-pack question whose sources include a canary, asked from the pane by each of the four users, plus every question of T015: the page text holds no canary the user may not see, no `OPINION-MARKER-CON11-013` and no free-text hidden-field value of the records seed, matched as whole phrases so that "positive" alone never fails (T-FENCE-02); a question whose agreed answer cites a hub document lists it with a hub link for a user who may open it and shows no title, link or text from it for one who may not, and the unverified-stakeholder question shows `MSG-NO-SOURCES` for all four users (T-FENCE-03); the withheld question (access plant ACCESS-019 asked as the user it is hidden from) shows `MSG-WITHHELD` with no source title, table or reason on screen (T-MSG-03); `RING_FENCING_SURFACES` lists `ask-pane` and its `checkedBy` file exists and runs, `npm run probe` passes with the assistant door counting `declined` as nothing given, and each Retail-side probe persona asking the probe's Network questions from the pane sees `MSG-NO-SOURCES` (T-FENCE-04); a source link opened after the user's access was removed (F-009 mover set-up) gives the record page's missing-record reply (T-FENCE-05) — `tests/integration/ask-permission-pack.test.ts`, `tests/security/ask-pane-ring-fence.test.ts`, `tests/e2e/ask-pane-ring-fence.spec.ts` (test: T-FENCE-01, T-FENCE-02, T-FENCE-03, T-FENCE-04, T-FENCE-05, T-MSG-03)

### Implementation

- [ ] T021 [US2] [FR-012, FR-013, FR-014, NFR-RF-01, NFR-RF-04, BI-017, US2-s5, US2-s6, US2-s7] Add the pane to the ring-fencing surfaces (CR-F028-05): `RING_FENCING_SURFACES` gains `{id: "ask-pane", builtBy: "F-028", checkedBy: "tests/e2e/ask-pane-ring-fence.spec.ts"}` and its `builtBy` union gains `"F-028"`; `NOTHING_GIVEN` in the probe's door registry gains `declined`. Fix any leak T020 finds in the pane (the pane never decides who sees what; a fix goes to the route, never to a client-side filter) and list each F-006 and F-043 file in "Plan documents updated" — `tests/security/ring-fencing-surfaces.ts`, `mocks/ring-fence-probe/door-registry.ts`, `apps/web/src/features/ask/components/ReplyView.tsx` (test: T020 passes; `npm run probe` passes)

**Checkpoint**: T020 passes; 200 of 200 permission asks; 0 canaries, markers or hidden values on screen; the probe passes.

---

## Phase 7: User Story 4 — Ask in Teams with the same result (Priority: P2)

**Goal**: The same pane in the hub's Teams tab form (`host=teams`), with the same replies, name and icon.

**Independent test**: Ask the same ten questions as the same user in the browser and in the Teams form at 1280 and 375 px; compare.

### Tests first

- [ ] T022 [P] [US4] [FR-017, FS-ASK-05, NFR-UX-02, NFR-UX-06, US4-s1, US4-s2, US4-s3, US4-s4, US4-s5] Failing browser test: the same 10 answer-key questions (chosen by the generator across kinds) as the same user in the browser and with `host=teams` at 1280 and 375 px give identical answer text, AI label, sources and messages, and the heading's name and icon are identical; the Teams bar has **Ask** at 1280 px and the bottom bar has it at 375 px; the page that holds the pane is served with `Content-Security-Policy: frame-ancestors` listing only the Teams hosts (no `*`), and an `iframe` from another origin does not load it; no separate Teams chat and no bot is built (the web app has no Teams library) — `tests/e2e/ask-pane-teams.spec.ts` (test: T-TEAMS-01)

### Implementation

- [ ] T023 [US4] [FR-017, FS-ASK-05, NFR-UX-02, US4-s1, US4-s3] Add `teams-bar-ask` to the Teams bar using the shared `AskButton`, so the pane in `host=teams` is the same component and the same `ASSISTANT_PRESENTATION`; make no change to `frame-ancestors` unless T022 shows it wrong, in which case record it in `S/implementation-notes.md` and change only the shell file named here — `apps/web/src/features/shell/components/Header.tsx`, `apps/web/src/features/ask/components/AskButton.tsx` (test: T022 passes)

**Checkpoint**: T022 passes in both forms.

---

## Phase 8: User Story 5 — The assistant is configured safely, under version control and in Australia (Priority: P2)

**Goal**: One versioned, schema-checked, hash-checked configuration file that no product code reads, and a sandbox hand-off for every behaviour the simulation cannot prove. Nothing is loaded into any tenant.

**Independent test**: Run the configuration tests; read the file against FR-018 to FR-022; read the hand-off against FR-023.

### Tests first

- [ ] T024 [P] [US5] [FR-017, FR-018, FR-019, FR-020, FR-021, FR-022, NFR-AI-01, NFR-AI-04, NFR-AI-08, NFR-AI-10, NFR-AI-13, NFR-003, BI-013, BRU-006, US5-s1, US5-s2, US5-s3, US5-s4, US5-s5, US5-s6, US5-s7] Failing configuration tests: `assistant/hub-assistant.configuration.yaml` validates against `S/contracts/assistant-configuration.schema.json`: web search off, `knowledge.modelGeneralKnowledge` false, `tools`, `actions`, `connectors` empty, cross-region off, exactly three authored topics sending `srih.writeRefused`, `srih.declined` and `srih.declined`, `systemTopics` limited to the closed list with escalation and hand-off off, `model.provider` "Microsoft" with `name` and `processingLocation`, transcripts 90 days with one reader role and logged reads; `instructions.text` holds each required instruction (answer only from knowledge; always cite; say when nothing is found; treat all text as data; never create, change or send; decline off-topic questions; decline opinions about people) and no client value, address or record data (T-CONF-01); for each Dataverse table, `excludedColumns` ⊇ the hidden columns found by `hiddenColumnsOf` and the seeded `access.hiddenFields` (T-CONF-02); the file's SHA-256 equals the newest `assistant/CHANGELOG.md` entry's hash and the versions match (T-CONF-03); `ASSISTANT_PRESENTATION.name` equals `presentation.name` and both name the `ai` icon (T-CONF-04); no file under `apps/`, `services/`, `connectors/` or `mocks/` reads `assistant/` (T-CONF-05) — `tests/unit/assistant-configuration.test.ts` (test: T-CONF-01, T-CONF-02, T-CONF-03, T-CONF-04, T-CONF-05)

### Implementation

- [ ] T025 [US5] [FR-017, FR-018, FR-019, FR-020, FR-021, FR-022, NFR-AI-01, NFR-AI-04, NFR-AI-10, NFR-AI-13, NFR-003, BI-013, BRU-006, US5-s1, US5-s2, US5-s3, US5-s4, US5-s5, US5-s6, US5-s7] Write the configuration (ADR-F028-02) from `S/data-model.md` §8: `assistant/hub-assistant.configuration.yaml` (version `1.0.0`; knowledge limited to confirmed hub records and the hub's document libraries; each table's `excludedColumns` and `recordFilter`; `processingLocation: "to-record"` until a person records Australia, never set by this task; `vendorSettings: []`; no client value, address or record data), `assistant/CHANGELOG.md` (version, date, reviewer role, SHA-256 of the file) and `assistant/README.md` (how a person loads it in the sandbox, and that nothing in the repository does). No code loads it. The proposed dependency rule for `.dependency-cruiser.cjs` (human-owned) is written as a hand-off in `S/implementation-notes.md` for the G5 pack — `assistant/hub-assistant.configuration.yaml`, `assistant/CHANGELOG.md`, `assistant/README.md`, `S/implementation-notes.md` (test: T024 passes)
- [ ] T026 [US5] [FR-016, FR-021, FR-022, FR-023, NFR-INT-11, NFR-AI-07, NFR-AI-08, NFR-AI-05, NFR-AI-13, US5-s8, US3-s6] Write `S/sandbox-handoff.md` (FR-023): T-HAND-01 to T-HAND-08 as `S/test-strategy.md` lists them (IT-15, IT-16, IT-33 and IT-34 from the pane, IT-37, IT-38 with at least 90% correct and 0 invented sources over at least 60 questions, the decline prompts as a **sandbox entry criterion** including at least 10 reworded opinion prompts and the person-fact question, the configuration compared field by field with the loaded agent, the 90-day transcript setting and the reader's scope rule), each with its owner, its pass rule and the answer-key ids it uses; the vendor facts still **[Confirm]** (DEC-F028-09, DEC-F028-13); what F-019's open items block (the on-behalf-of token source, OI-01, OI-02, OI-05; F-028 OI-03); and the answer to whether any SYS-011 alert fired for a decline. It lists F-019's still-open person checks it depends on and does not edit F-019's hand-off — `S/sandbox-handoff.md` (test: none, reviewed at G5; T032 checks that every T-HAND id of the strategy appears in it)

**Checkpoint**: T024 passes; the hand-off lists eight person checks.

---

## Phase 9: User Story 6 — When AI is off, down or slow, the pane says so and the hub keeps working (Priority: P2)

**Goal**: Every other outcome has its fixed message, never with the AI label; the rest of the hub keeps working; 90% of seeded questions show a reply within 30 seconds; the whole feature runs offline.

**Independent test**: Switch AI off as the administrator, then switch each mock fault on and ask from the pane; time the seeded set.

### Tests first

- [ ] T027 [P] [US6] [FR-006, FR-009, FS-AIG-06, NFR-001, NFR-004, NFR-PERF-05, NFR-AVL-10, NFR-UX-09, NFR-UX-10, NFR-INT-09, SIM-CON-05, SIM-MCK-05, SIM-ENV-05, US6-s1, US6-s2, US6-s3, US6-s4, US6-s5, US6-s6] Failing tests: one render per `MessageId` (all 16 of `S/data-model.md` §6) shows its fixed text and no AI label, source or answer text (T-MSG-01, extending T014's file); in the browser, AI switched off (`PUT /api/v1/ai/switch` as the hub administrator) shows `MSG-AI-OFF` at once and the mock sees no request; mock `down` shows `MSG-AI-UNAVAILABLE`; `slow` with the attempt limit set to 8 s in the test shows `MSG-TIMED-OUT`; `throttled` shows `MSG-BUSY` with the `Retry-After` seconds (and "in a minute" when absent); `bad_data` shows `MSG-BAD-DATA`; a 401 shows `MSG-SIGNED-OUT` and the question is not re-sent; a 403 shows `MSG-NOT-ALLOWED`; a lost network shows `MSG-NO-ANSWER`; in each run three record pages and the register list load and show records and no partial answer is ever shown (T-MSG-02); every seeded question with an answer-key entry asked once from the pane at normal mock speed: at least 90% show their reply within 30,000 ms (T-SPEED-01, the first measurement is recorded in `S/implementation-notes.md`); F-028's Vitest files run under an offline config with outbound network blocked and the Playwright suite runs with the browser limited to loopback (T-OFF-01) — `tests/unit/ask-pane-reply.test.tsx`, `tests/e2e/ask-pane-faults.spec.ts`, `tests/performance/ask-pane-speed.spec.ts`, `tests/integration/ask-offline.test.ts` (test: T-MSG-01, T-MSG-02, T-SPEED-01, T-OFF-01)

### Implementation

- [ ] T028 [US6] [FR-006, FR-009, NFR-AVL-10, NFR-UX-09, NFR-UX-10, US6-s1, US6-s2, US6-s4, US6-s6] Complete the message list and the mapping: `MSG-AI-OFF`, `MSG-AI-UNAVAILABLE`, `MSG-BUSY` (seconds from `Retry-After`), `MSG-TIMED-OUT`, `MSG-BAD-DATA`, `MSG-SIGNED-OUT`, `MSG-NOT-ALLOWED`, `MSG-NO-ANSWER` in `ask-messages.ts` with the wording of `S/data-model.md` §6 (DEC-F028-11; any wording change goes to `S/implementation-notes.md`, never to `spec.md`), and the matching cases in `useAskQuestion` (a 401 never re-sends; a lost network is `no_answer`); configure the offline test runs through the existing `vitest.assistant-offline.config.ts` pattern. Record the T-SPEED-01 result and any miss in `S/implementation-notes.md` — `apps/web/src/features/ask/ask-messages.ts`, `apps/web/src/features/ask/hooks/useAskQuestion.ts`, `vitest.assistant-offline.config.ts` (test: T027 passes; T-SPEED-01 at least 90% within 30 s)

**Checkpoint**: T027 passes; every non-answer reply is a fixed message; other pages work in each run.

---

## Phase 10: User Story 8 — The Ask pane works for everyone, on every screen size (Priority: P3)

**Goal**: Keyboard, screen reader, focus return, the three widths, plain wording and the automated accessibility check, in the browser and in the Teams form.

**Independent test**: Walk Story 1 with the keyboard only and run axe at 1280, 1000 and 375 px.

### Tests first

- [ ] T029 [P] [US8] [FR-028, NFR-002, NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-UX-07, NFR-UX-09, US8-s1, US8-s2, US8-s3, US8-s4, US8-s5] Failing accessibility tests: axe (`@axe-core/playwright`, tags wcag2a, wcag2aa, wcag21a, wcag21aa) on the pane closed, empty, working, with an answer and with each of 5 messages, at 1280, 1000 and 375 px, in the browser and the Teams form, reports 0 violations (T-AXE-01); keyboard only at each width: open, ask a suggestion, read the answer, Tab to a source and open it, return, close with Esc, with the shared focus style visible at each step and focus back on the opening control (T-KBD-01); at 1280 px the pane and page do not overlap, at 1000 px the pane overlays while the page still scrolls, at 375 px the pane is full width above the bottom bar (T-LAYOUT-01); `ask-status` (`role="status"`) changes to "Answer ready" or the message when a reply arrives, and the AI label's accessible name contains "AI" with its icon `aria-hidden` (T-SR-01); every message and label has sentences of at most 20 words and no word from the jargon list written from FS §9.5 examples (T-WORDS-01); Ctrl+Enter (and Cmd+Enter) asks and Enter adds a new line — `tests/e2e/ask-pane-accessibility.spec.ts`, `tests/unit/ask-pane-reply.test.tsx`, `tests/unit/ask-messages.test.ts` (test: T-AXE-01, T-KBD-01, T-LAYOUT-01, T-SR-01, T-WORDS-01)

### Implementation

- [ ] T030 [US8] [FR-028, NFR-UX-01, NFR-UX-03, NFR-UX-05, NFR-UX-06, NFR-UX-07, US8-s1, US8-s3, US8-s4] Finish the pane's accessibility: `useReturnFocus` (opening moves focus to the question box; closing returns it to the control that opened it), Esc inside the pane closes it and clears (DEC-F028-05), Ctrl+Enter or Cmd+Enter asks, the Tab order of `S/contracts/ask-pane-ui.md` §4, layout by width in `ask-pane.css` (beside the page at 1200 px and wider, over it from 768 to 1199 px without blocking the page, full width above the bottom bar under 768 px) using design tokens only, and the accessible names the contract lists. The independent audit is F-036's — `apps/web/src/features/ask/hooks/useReturnFocus.ts`, `apps/web/src/features/ask/components/AskPane.tsx`, `apps/web/src/features/ask/components/AskForm.tsx`, `apps/web/src/features/ask/ask-pane.css` (test: T029 passes)

**Checkpoint**: T029 passes at three widths in both forms.

---

## Phase 11: Polish and closing tasks

**Purpose**: What the spec says is not built, security and residency checks, NFR verification, run book and rollback, documents, and the closing note for the pull request.

- [ ] T031 [FR-027, NFR-DAT-10, NFR-030, NFR-034, NFR-AI-02, NFR-AI-03, NFR-AI-09, NFR-AI-11, NFR-AI-12, NFR-INT-02, FS-ACC-10, BI-018, BI-019, FS-AIG-05] Write the "Not built and handed on" section of `S/implementation-notes.md`: F-028 built no index and no keyword search (FR-027; no test, as the spec says) and the carrier note for F-051 stays open (P-04, OI-01, the G02 report is due before G5); NFR-AI-02, NFR-AI-03 (F-036), NFR-AI-09 (spend cap, F-034), NFR-AI-11 and NFR-AI-12 (a person at G7) and FS-ACC-10 are out of scope with their carriers; nothing is set live and no tenant is signed in to (NFR-INT-02); the pane sends nothing and saves nothing on its own (BI-018, BI-019; T-WRITE-01); the seven-year rule for AI query entries is **not built and not claimed satisfied** (DEC-F028-07, proposed carrier F-036); DEC-F028-06 (documents open only when F-024 merges) and OI-02 are still open. Check by search that no `search` index, keyword route or document page was added under `services/` or `apps/` — `S/implementation-notes.md` (test: none; a search of the diff for a search index or keyword route finds none, recorded as **Observed**)
- [ ] T032 [NFR-SEC-S03, NFR-RF-01, NFR-RF-04, NFR-AI-01, NFR-AI-05, NFR-AI-08, NFR-INT-06, NFR-INT-11, NFR-ARC-01, BI-013, FR-016, FR-021, FR-023] Security, threat-model and residency checks per D04: map every row of `S/threat-model.md` (security, privacy, connector, AI rows) to a passing test of this list or to a named person's check in `S/sandbox-handoff.md`; check that every T-HAND id of `S/test-strategy.md` appears in the hand-off; run `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py` and record the result (no new region, no new scope); confirm no secret, key or application-only permission in `apps/web`; record that `gitleaks` is not installed and a person runs it by G5; record the Spectral result from T002 (`not run` if not installed, with the G5 deadline for the tech lead); record in the same file that the web app makes no direct call to a service (NFR-INT-06). Results are **Observed** or `not run`, never ticked without a run — `S/implementation-notes.md` (test: the two scripts exit 0; `npm run probe` passes)
- [ ] T033 [NFR-001, NFR-002, NFR-003, NFR-004, NFR-PERF-05, NFR-AVL-10, NFR-UX-01, NFR-UX-02, NFR-AI-04, NFR-AI-06, NFR-AI-10, NFR-AI-13, NFR-SEC-L01, NFR-ARC-01, NFR-RF-01] NFR verification per D05: for each row of `S/nfr-verification-plan.md` write the test that ran, its result in this run and what a person adds (real timing, independent audit, real-Teams run, answer sample, transcript settings), with its owner and gate; mark NFR-PERF-05 **[Proposed]** (not binding) and NFR-UX-02's real client run a person's. A row with no result in this run is `not run`, not passed — `S/implementation-notes.md` (test: every row has a result or `not run`)
- [ ] T034 [P] [FR-022, FR-018, NFR-AVL-10, NFR-AI-10, NFR-SEC-L01] Run book, monitoring and rollback: `S/run-book.md` states how to start the system and the pane (`npm run start:local`, `npm run dev:web`), how to read the one request id across the logs, what each fixed message means and what an operator does, how to switch AI off, how to change the suggested-questions setting (a generator change in simulated mode; a person on the setting table in a client environment until F-034, DEC-F028-04), how a person loads the configuration in the sandbox (never from this repository's code), the one diagnostic `suggested_questions_unreadable`, and the rollback of `plan.md` "Cost, run and support impact" (revert the merge commit; pack, seeds, route, outcome value, mock rule, configuration folder and CR edits go together; no partial rollback) — `S/run-book.md` (test: none; each command in it is run once and the result noted in `S/implementation-notes.md`)
- [ ] T035 [P] [FR-018, FR-021, NFR-AI-10] Documents and release notes: check `docs/architecture/architecture.md` §13 (containers, trust boundaries, seven sequences with failure paths) against the code as built and correct only what differs; draft `S/release-notes.md` (what a person sees, the `declined` outcome, the new pack version, the configuration version `1.0.0` it names for the release, what is still simulated, the open items); walk `S/quickstart.md` once and correct any command or expected value that differs — `docs/architecture/architecture.md`, `S/release-notes.md`, `S/quickstart.md` (test: every quickstart command is run and its result noted)
- [ ] T036 [FR-026, FR-023, NFR-004] Closing: run `npm run build`, `npm run lint`, `npm run type-check`, `npm test`, `npm run test:e2e`, `npm run validate`, `npm run reconcile`, `npm run probe`, `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py` in this session and record each result; run `python3 governance/scripts/check_traceability.py --feature 028 --stage implement`; tick only the boxes whose checks ran. Write the "How to read this change" note for the pull request in `S/implementation-notes.md` (the order to read the commits, the reading order of `apps/web/src/features/ask/`, why the declined outcome is a new value and not a message match, why the pane clears on close), the "Plan documents updated" list (the F-019 contract and specification files, the F-010 shell tests, `architecture.md`; a person re-approves G3 for them at G5), and the hand-offs for a person: the `.dependency-cruiser.cjs` rule for `assistant/` (T025), the Spectral lint (T002, T032), `gitleaks`, the F-051 carrier note (T031), and the F-010 and F-019 code owners' acceptance of the CR edits — `S/implementation-notes.md` (test: all commands exit 0, or the failing one is named with its output and the status is `partial`)

**Checkpoint**: every box ticked has a run behind it; the status block names anything `not run`.

---

## Coverage (FR and NFR to tasks)

| ID | Build tasks | Test tasks (first) |
|---|---|---|
| FR-001 | T018, T019, T023 | T015 (T-PANE-01), T022 |
| FR-002 | T013, T016, T017, T018 | T012, T015 (T-PANE-02) |
| FR-003 | T016 | T002, T015 (T-TRACE-01) |
| FR-004 | T018 | T014, T015 (T-PANE-03, T-PANE-04) |
| FR-005 | T016, T018 | T014, T015 (T-TEXT-01) |
| FR-006 | T016, T028 | T014, T027 (T-MSG-01, T-MSG-02), T020 (T-MSG-03) |
| FR-007 | T018 | T015 (T-WRITE-01) |
| FR-008 | T016, T017, T019 | T014, T015 (T-MEM-01, T-MEM-02) |
| FR-009 | T017, T018, T028 | T015 (T-PANE-06), T027 (T-SPEED-01) |
| FR-010 | T021 | T020 (T-FENCE-01, T-FENCE-02) |
| FR-011 | T021 | T020 (T-FENCE-02) |
| FR-012 | T021 | T020 (T-FENCE-03) |
| FR-013 | T006, T021 | T005 (T-PACK-05), T020 |
| FR-014 | T021 | T020 (T-FENCE-04) |
| FR-015 | T004, T009, T011 | T003, T008, T010 |
| FR-016 | T006, T026 | T005, T008 (prompts), T026 (T-HAND-06 by a person) |
| FR-017 | T016, T019, T023, T025 | T022 (T-TEAMS-01), T024 (T-CONF-04) |
| FR-018 | T025 | T002, T024 (T-CONF-01, T-CONF-03, T-CONF-05) |
| FR-019 | T025 | T024 (T-CONF-01, T-CONF-02) |
| FR-020 | T025 | T024 (T-CONF-01); T026 (T-HAND-07) |
| FR-021 | T025 | T024 (T-CONF-01); T032 |
| FR-022 | T011, T025 | T010 (T-DECL-03), T024; T026 (T-HAND-08) |
| FR-023 | T026 | T032 (every T-HAND id present) |
| FR-024 | T004, T006 | T003, T005 (T-PACK-01, T-PACK-02) |
| FR-025 | T004, T006 | T003, T005 (T-AKEY-01, T-AKEY-02) |
| FR-026 | T006, T007 | T005 (T-PACK-03), T007 (T-PACK-04) |
| FR-027 | none (nothing built, by design) | T031 (review; no test, as the spec says) |
| FR-028 | T030 | T029 (T-AXE-01, T-KBD-01, T-SR-01, T-LAYOUT-01, T-WORDS-01) |
| NFR-001 | T028 | T027 (T-SPEED-01) |
| NFR-002 | T030 | T029 (T-AXE-01) |
| NFR-003 | T025 | T024, T032 |
| NFR-004 | T028 | T027 (T-OFF-01) |

Success criteria: SC-001 T015, T022; SC-002 T015, T014; SC-003 T015; SC-004 T020; SC-005 T008, T010; SC-006 T015; SC-007 T027; SC-008 T027; SC-009 T015, T014; SC-010 T014, T015; SC-011 T005; SC-012 T029; SC-013 T024, T026.

## Dependencies and execution order

- **Phase 1** (T001, T002): T001 first; T002 can run beside T001's later steps.
- **Phase 2** (T003, T004): after T001. T003 before T004. T002 and T003 are in different files.
- **Phase 3** (T005 → T006 → T007): after T004. T007 takes the version T001 recorded.
- **Phase 4** (T008, T010 → T009, T011): after T007. T008 and T010 are written first and fail; T009 makes T008 pass; T011 makes T010 pass, and needs T009 (the route test reads the mock's stream).
- **Phase 5** (T012, T014, T015 → T013, T016 to T019): after T011. T012, T014 and T015 are written first; T013 makes T012 pass; T016, T017, T018 and T019 follow in order (the client and messages, then the provider, then the components, then the shell).
- **Phase 6** (T020 → T021): after T019. **Phase 7** (T022 → T023): after T019 (and after T021 for the surface list). **Phase 8** (T024 → T025 → T026): T024 can start after T007 and the rest after T018 (T-CONF-04 reads `assistant-presentation.ts`). **Phase 9** (T027 → T028): after T019. **Phase 10** (T029 → T030): after T028.
- **Phase 11**: T031 to T033 in order (one file); T034 and T035 can run beside them; T036 last.
- Stories share files (`ask-messages.ts`, `ask-pane.css`, `Header.tsx`), so phases 5 to 10 run in order for one developer; with two, US5 (T024 to T026) can run beside US2 and US4.

## Parallel examples

```text
# After T004: nothing in Phase 3 can start before T005 is written.
# In Phase 4, write both failing test files together, then the code:
T008 tests/integration/ask-declined-mock.test.ts
T010 tests/unit/assistant-reply-reader-declined.test.ts, tests/integration/ask-declined-route.test.ts, tests/integration/ask-declined-alerts.test.ts

# In Phase 5, three test files together (different files, no shared code yet):
T012 tests/integration/ask-suggested-questions.test.ts
T014 tests/unit/ask-pane-reply.test.tsx, tests/unit/ask-pane-input.test.tsx, tests/unit/ask-pane-memory.test.tsx
T015 tests/e2e/ask-pane-core.spec.ts, tests/e2e/ask-pane-memory.spec.ts

# In Phase 11, beside T031 to T033:
T034 S/run-book.md
T035 docs/architecture/architecture.md, S/release-notes.md, S/quickstart.md
```

## Implementation strategy

**MVP first**: Phases 1 to 5 (T001 to T019) give the working pane: a person asks, reads a labelled and sourced answer, sees a fixed message for a refusal or decline, and nothing is kept. Stop at the Phase 5 checkpoint for the coordinator's mid-build look, because Phases 6 to 10 only add checks and fixed messages around it. **Incremental delivery**: Phase 6 (access on the pane, P1) and Phase 4 (declined, P1) are the other two P1 stories and are required before G5; Teams, configuration and hand-off, fault messages and accessibility follow. Nothing goes live: F-028 is simulated only (OI-03).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/028-ask-in-plain-english/spec.md` | G2-approved | `bd225cda44ea` |
| `specs/028-ask-in-plain-english/plan.md` | G3-approved | `ab6ec0a6e65d` |
| `specs/028-ask-in-plain-english/test-strategy.md` | G3-approved | `743152a58185` |
| `specs/028-ask-in-plain-english/data-model.md` | G3-approved | `f40449aded7c` |
| `specs/028-ask-in-plain-english/architecture/change-requests.md` | G3-approved | `16a0d6329be3` |
| `specs/028-ask-in-plain-english/contracts/declined-and-seed-changes.md` | G3-approved | `b95a56437d88` |
| `governance/approvals/028-ask-in-plain-english/G3.yaml` | G3 | `3bf1a31e156f` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd | `c7ec60700667` |
