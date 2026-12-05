# Tasks: Assistant Connector and AI Controls

**Input**: Design documents under `specs/019-assistant-connector-and-ai/`: `spec.md`, `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `test-strategy.md`, `nfr-verification-plan.md`, `threat-model.md`, `connector-specification.md`, `mock-specification.md`, `ring-fencing-residency.md`, `privacy-assessment.md`, `cost-model.md`, `contracts/` (`assistant-copilot-studio.openapi.yaml`, `assistant-bff.openapi.yaml`, `assistant-port.md`, `assistant-seed.schema.json`, `assistant-answer-key.schema.json`), `architecture/ADR-F019-01` to `ADR-F019-05` and `architecture/change-requests.md`.

**Prerequisites**: G3 valid (**Observed**: `python3 governance/scripts/check_gate.py --feature 019 --gate G3` printed `GATE CHECK PASSED` on 2026-12-05, waiver WVR-001 in force). The G3 approval (`governance/approvals/019-assistant-connector-and-ai/G3.yaml`) sets three conditions for this stage, applied here: (1) **the first task parses and lints all contract files** (GTE-ARCH-03; T001); (2) **40 tasks or fewer** (this list has 39); (3) **no task edits `spec.md`**: any wording change goes to `S/implementation-notes.md` for re-approval at G5 (DEC-F019-14). Its condition on the Spectral rule `srih-errors-use-problem-details` for vendor-copy files is the tech lead's to decide before G5; T037 hands it over.

**Tasks feedback 1** (`S/review/tasks-feedback-1.md`, 2026-12-05; **Decision TF1**, coordinator under DLG-001 and the product owner's batch instruction of 5 Dec 2026) decides both blocking findings and every worth-fixing item of `S/reviews/tasks-review.md`. Applied here:

| Item | Decision | Where |
|---|---|---|
| 1 | `listAiFieldModes` (`GET /api/v1/ai/field-modes`) stays in the contract; it is built and tested; the BFF has **six** operations | T028, T029, T010, T035 |
| 2 | Read rule for the AI controls gets a grant (U1) and a refusal (U5, no hub role, 403, logged) | T028 |
| 3 | AI switched off while a question is in flight (SF1 item 12) | T028 |
| 4 | UST support administrator (U6) asks every known question → `no_sources_found` | T024 |
| 5, 6 | T-INJ-01 entry counts and trap-coverage guard; T-ID-01 `oid` on both calls | T019 |
| 7 | First-failing-run table points the start-path routes to T019, T020, T028 | T001, T035 |
| 8 | T-FLT-05 uses the `CircuitBreaker` clock seam; no test waits 30 s | T030 |
| 9 | **Stop** at the Phase 5 checkpoint after T022 for the coordinator's mid-build review | Phase 5 checkpoint |
| 10 | The G4 approval lists `test-strategy.md`, `connector-specification.md`, `mock-specification.md`, `architecture/change-requests.md` and ADR-F019-01 to 05 with their hashes | The coordinator, when approving G4 (no task) |
| 11 | G4 condition: T001 parses and validates; Spectral runs if installed, else `not run`; the lint result is due by G5 for the tech lead | T001, T037 |

New test cases this decision adds are not in `test-strategy.md`, which these tasks do not edit; they carry new ids `T-CTL-11` (in flight), `T-CTL-12` (read rule), `T-CTL-13` (list operation) and `T-PERM-05` (support administrator), and T039 lists them in `S/implementation-notes.md` for the strategy's next revision. **Assumption (most restrictive, TF1 "anything else")**: approved plan documents are not changed to carry these ids; analysis L2, L3 and L5 are applied (T001 wording note, T019 `bad_request` entry, T037 F-028 carrier); L1 is a human-owned record and left to a person.

**Tests**: Included. Every FR and NFR has a failing test before its code (P10, `test-strategy.md`). A test asserts what a caller observes: a reply and its outcome, a refusal with its kind and field, a log or alert count, or what a mock holds or received. Expected values come from the answer key or the contracts, never from what the code returns. All tests run in simulated mode with no tenant and no internet (NFR-004). Test IDs (`T-…`) are those of `test-strategy.md`. Each test task is seen failing first; the first failing run is recorded in `S/implementation-notes.md` ("First failing run" table, T001).

**Labels**: **Source** (spec or plan ID), **Decision** (a person's, dated), **Proposal**, **Observed** (checked in this checkout).

## Format: `- [ ] T### [P?] [US#?] [IDs] Description — files (test: ID)`

- **[P]**: can run in parallel (different files, no unfinished dependency).
- **[US#]**: the user story the task serves (user-story phases only).
- **[IDs]**: requirement ids (`FR-`, `NFR-`) and the baseline ids the spec cites for them; acceptance scenarios as `US1-s3` (Story 1, scenario 3).
- One task per commit; commit message `T### [FR-###] short summary` (AGENTS.md). Tick the box in the commit that completes the task; `tasks.md` is changed only by ticking boxes, and anything else goes in `S/implementation-notes.md`.
- Paths are relative to the repository root; `S/` means `specs/019-assistant-connector-and-ai/`. Test files are named `assistant-*`. Users: U1 `…ac15e6d010c5` (Network engager, Sensitive, column profile), U2 `…1c38d549135e` (executive, both scopes, Restricted), U3 `…c47f46ebfaf4` (Retail-facing engager, General), U4 `…3e7f5db32526` (hub administrator) (DEC-F019-02); U5 `…c6f83a031727` (first seeded user with no hub role in file order, `board-report-reader`) and U6 `…4a5479298150` (first `ust-support-administrator` in file order), both by the A-13 rule (TF1 items 2 and 4; **Observed** in `data/synthetic/generated/seeded-hub-users.json` at tasks, re-confirmed in T002).
- **No task writes a human-owned file**: nothing under `governance/` (gate packs are written at the analyze step, not by these tasks), `.github/`, `prompts/`, `.specify/memory/`, and not `AGENTS.md`, `CLAUDE.md`, `.dependency-cruiser.cjs` or `.spectral.yaml`. Where the feature needs a change there (the delegated Power Platform permission in the register, the Spectral ruleset, a semantics mapping for SYS-009), the task writes a hand-off in `S/sandbox-handoff.md` for a person (T037). No CI workflow is needed; if one turns out to be, it goes under `pipeline/proposed/` with a hand-off note. **No task edits `S/spec.md`** (G3 condition 3).

## Story order and why it differs from priority order

Stories 1 to 4 are P1, 5 and 6 are P2, 7 is P3. The phases follow the build dependency: shared contracts, change requests, port, settings and mapping (Phase 2); the assistant mock and its seed (US4, Phase 3; CF-17: the mock exists before the connector); the answer key the access tests read (US5, Phase 4); asking (US1, Phase 5); the source check and the permission pack (US2, Phase 6); the AI controls (US3, Phase 7); faults (US6, Phase 8); modes, data classes and the outside-send check (US7, Phase 9). Tests come before code in every phase.

## Required task types (preset addendum)

| Type | Where | Note |
|---|---|---|
| Contract files and contract tests before code | T001, T003, T018 | The four contract files exist in `S/contracts/`; T001 parses and validates them first (G3 condition 1). **Spectral lint**: T001 runs it if `spectral` is installed; otherwise records `not run` and T037 hands it to the tech lead with a G5 deadline (DEC-F019-11; accepted as a written G4 condition, TF1 item 11). P5 is not marked passed until a person lints |
| Unit tests, then the code | every phase | Each test task sits before the build tasks it proves |
| Access tests: grant and refusal for each rule; new surface in the ring-fencing pack | T008 (AST-01, AST-03, AST-11), T019 (T-ID-01), T023 (SCK-01 to SCK-07), T024 (permission pack, support administrator U6), T025 (probe and ring-fencing pack), T028 (AI controls: change — grant U4, refusal U1; read — grant U1, refusal U5) | The assistant surface joins F-006's ring-fencing pack and F-043's probe (T027) |
| Mock service and its seed before the connector | Phase 3 (T007 to T015), Phase 4 | `mocks/assistant/` is never imported by product code (T009) |
| Connector work in simulated mode: specification, mapping, contract tests, five fault modes, data-class filter | T004, T018, T030, T031, T033 | Connector specification exists (`S/connector-specification.md`, reviewed by E12); T033 tests that its stated values match the code |
| Note of what a person must run in sandbox mode | T037 | T-OBO-01, T-SBX-00, T-SBX-01, T-WRT-03, sandbox contract tests and 50 × 4 pack, [Confirm] facts, register entry, Spectral |
| Accessibility | Not applicable | F-019 adds no screen (plan P13); the Ask pane is F-028, the admin screen F-034 |
| Observability: correlation id, logs, alerts | T019 (T-RID-01), T020 (T-LOG-01 to T-LOG-03), T023 (alert), T038 | Request id across hops; AI query entry; SYS-011 alert; payload-free diagnostics. Production monitoring is F-011 (plan) |
| Security: threat-model controls and scans | T036 | Every row of `S/threat-model.md` mapped to a passing test or a person's sandbox check |
| Residency check | T033 (T-MODE-03, T-DCF-01 (d)), T036 | `check_residency.py` run and recorded |
| Performance test for each budget the plan names | T019 (T-PERF-01), T030 (T-FLT-01), T010 (T-START-01), T035 | NFR-PERF-05 is **[Proposed]**; real timing is F-036 |
| Infrastructure code | Not applicable | Nothing deployed; no tenant, store or cloud resource changes in simulated mode (plan, Rollback) |
| Documents and diagrams | T014, T034, T038 | Mock `SPEC.md`, connector `SPEC.md`; `docs/architecture/architecture.md` section 10 already updated at plan and checked against the code in T038 |

---

## Phase 1: Setup (contract parse, stop conditions, notes)

**Purpose**: Meet the G3 condition on contracts and confirm the preconditions the plan names.

- [X] T001 [FR-012, FR-026, SIM-CON-03, SIM-MCK-01] G3 condition 1 (GTE-ARCH-03, DEC-F019-11): write a contract test that loads and checks all four contract files and fails if any check fails: both OpenAPI files parse (`yaml` 2.8.0) and every `$ref` resolves; both JSON schemas compile in Ajv 8.17.1 with `x-data-class` **registered as an annotation keyword** (strict mode stays on); every property in all four files carries `x-data-class` with a value in `general`, `general-personal`, `sensitive`, `restricted` (T-DCF-01 (b)); `AnswerSource` refuses a `record` source without `table` or `recordId`, a `document` source without `driveId` or `itemId`, and a source with the other kind's fields, and accepts a complete source of each kind (T-CTR-02); the vendor contract's `Activity.type` is an open string. Then run `npx spectral lint` on the four files **only if** `spectral` is already installed (no new package); otherwise record `Spectral: not run (not installed)`. Create `S/implementation-notes.md` with: the parse and lint results; a "First failing run" table (one row per test task, filled as each is seen failing; the row for T-START-01's routes part names T019, T020 and T028 as the failing-first evidence for the six BFF operations, TF1 item 7); a "Spec wording for re-approval at G5" section (DEC-F019-14) holding one proposal from the start: the edge case's "bad data" for an empty or too-long question reads `bad_request`, as data-model §1 maps it (analysis L2); a "How to read this change" section (filled in T039). Because the contract files are approved artefacts that already exist, this test may pass at once; record that in the table with the reason, and record a deliberately broken copy (one `x-data-class` removed, in a temporary fixture) failing it — `tests/contract/assistant-contract-files.test.ts`, `S/implementation-notes.md` (test: T-DCF-01 (b), T-CTR-02)
- [X] T002 [FR-028, FR-031, FR-033, NFR-004] Check the stop conditions for implement and record base values in `S/implementation-notes.md`. Read, do not copy from the plan: `packVersion` in `data/synthetic/config/pack.json` (**Observed** at plan: `2.5.0`; the new version is base minor + 1, DEC-F019-01); the `hubUserId` of the first seeded user of each kind in `data/synthetic/generated/seeded-hub-users.json` and whether they still equal U1 to U4, and whether the first user with no hub role and the first `ust-support-administrator` in file order still equal U5 and U6 (if not, name the replacement by the A-13 rule and record it); the number of files in `data/synthetic/seeds/` (no literal in tests); that F-002 exports `retryConnectorCall`, `parseRetryAfter`, `CircuitBreaker`, `createPerUserRateLimiter`, `filterDataClasses`, `selectConnectorMode`, `loadOpenApiContract`, `MockRunManager`, `verifyMockToken`, `loadMockSeed`, `assertSeedPackVersion`; that F-008 exports the `ai.query` event type, `enqueueSecurityEvent` and the SYS-011 rule `ai_permission_test_failure`; that F-043 exports `registerDoorAdapter`; and the `start-backend.ts` outbox gap (`change-requests.md`). Then run `npm ci`, `npm run build`, `npm test` and record that they exit 0 and the baseline test count, and confirm `package.json` gains no dependency (plan: "F-019 adds no package"). If an export is missing, a version differs from the plan in a way the plan does not allow, or a baseline check fails, stop and write a G01 stop note — `S/implementation-notes.md`; everything else read only (test: every value written down; the three commands exit 0)

---

## Phase 2: Foundational (blocks every story)

**Purpose**: The three additive change requests the routes and logs need (CR-F019-01, 02, 04), and the connector's port, settings and mapping.

### Tests first

- [X] T003 [P] [FR-007, FR-009, FR-019, FR-028, SYN-SEED-02] Failing change-request tests: (a) CR-F019-02: an access-log entry with `action: "ai-query"` and `detail: "aiOutcome=denied"` validates against `packages/canonical-model/schemas/access-log-entry.schema.json`; an unknown action is still refused; (b) CR-F019-04: `problem.ts` builds `timeout` → 504, `bad_data` → 502, `auto_not_available` → 422 with detail "Auto is not available in this build.", each valid against F-006's `Problem` schema; every existing kind keeps its status; (c) CR-F019-01: a `questionSet` item with `questionKind`, `permissionPack`, `plantIds`, `answerParts` validates against F-003's `mock-seed.schema.json`; an item with only the four existing fields still validates; an undeclared property is refused — `tests/contract/assistant-change-requests.test.ts` (test: CR-F019-01, 02, 04 parts of T-LOG-01, T-FLT-01, T-CTL-06)
- [X] T004 [P] [FR-012, FR-014, FR-015, FR-023, NFR-003, SIM-CON-07, SIM-MCK-08, SIM-MCK-11, NFR-INT-05, NFR-INT-08, NFR-AI-01, NFR-AI-09, NFR-ARC-02] Failing settings and mapping tests: (a) settings: `CON11_MODE=live` refused at construction with a plain reason; sandbox refused when **each one alone** of `CON11_PROCESSING_LOCATION=Australia`, `CON11_CROSS_REGION_MOVEMENT_OFF=true`, `CON11_PERMISSION_APPROVED=true`, `CON11_SPEND_CAP_IN_FORCE=true` is missing, the reason naming the missing condition; sandbox with `CON11_MOCK_RUN_CREDENTIAL` set refused; simulated starts with none of them set; `CON11_ATTEMPT_TIMEOUT_MS` outside 1,000 to 25,000 refused; an `http://` address refused; (b) mapping: each URL form of data-model §9 maps as listed and anything else maps to `unknown` (T-MAP-01); the data-class map built from the vendor contract gives `activity.text` → `restricted` and the request id → `general`; a copy of the contract with one field's `x-data-class` removed is refused at load (T-DCF-01 (a)) — `tests/unit/assistant-settings.test.ts`, `tests/security/assistant-mode.test.ts`, `tests/unit/assistant-mapping.test.ts` (test: T-MODE-02, T-MODE-03, T-MAP-01, T-DCF-01 (a); SC-015)

### Implementation

- [X] T005 [FR-007, FR-009, FR-019, FR-028] Make the three additive change requests (`S/architecture/change-requests.md`): CR-F019-02 adds `ai-query` to the `action` enum and `aiOutcome` to the `detail` keys in the access-log schema and in F-006's data-model §8; CR-F019-04 adds `timeout`, `bad_data`, `auto_not_available` to `ProblemKind` and to the `Problem.type` list of F-006's BFF contract; CR-F019-01 adds the four optional `questionSet` fields to F-003's mock-seed schema with the shapes of `S/contracts/assistant-seed.schema.json`. Raise each owning artefact's version (minor). Nothing existing is removed or renamed — `packages/canonical-model/schemas/access-log-entry.schema.json`, `specs/006-access-model/data-model.md`, `services/bff/src/api/problem.ts`, `specs/006-access-model/contracts/access-bff.openapi.yaml`, `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` (test: T003 passes; F-003, F-006 suites still pass)
- [X] T006 [FR-002, FR-012, FR-014, FR-015, FR-023, SIM-CON-01, SIM-CON-04] Write the port exactly as `S/contracts/assistant-port.md` and data-model §2 say (`AskQuestion`, `AssistantCitation`, `AssistantReply` with `message` | `no_message` | `write_refused`, `AssistantFailure`; the port refuses a `service` identity); the settings of data-model §12 with the refusals T004 expects; and `mapping.ts`, the one place citations become hub identities and the data-class map is read from the contract's `x-data-class` — `connectors/assistant/port.ts`, `connectors/assistant/settings.ts`, `connectors/assistant/mapping.ts` (test: T004 passes; `npm run type-check`)

**Checkpoint**: T001, T003, T004 pass; `npm run type-check` and `npm run lint` pass.

---

## Phase 3: User Story 4 — Assistant mock seeded from the synthetic data pack (Priority: P1)

**Goal**: A test-only assistant mock on `127.0.0.1:3445` that copies the vendor contract, applies AST-01 to AST-11 per seeded user, starts with the others from one command, and loads a seed built by script from pack `2.6.0`; all seeds re-derived.

**Independent test**: `npm run start:local` with no network starts the assistant mock; read its seed version, questions, parts, sources and access fields; ask ACCESS-019 as U1 and U3; reset and see the seed state again.

### Tests first

- [ ] T007 [P] [US4] [FR-005, FR-028, FR-029, FR-031, FR-032, US4-s4, US4-s6, US4-s19, US4-s20, US4-s21, SYN-SEED-01, SYN-SEED-02, SYN-SEED-04, SYN-SEED-05, SYN-SEED-06, SYN-CHK-19, SYN-KEY-05, SYN-PRN-09, SYN-GEN-04, SIM-MCK-15, SIM-PRN-08, SIM-DAT-10, NFR-AI-07, FS-ASK-01, FS-DM-08] Failing seed tests, extending `tests/unit/assistant-seed.test.ts`: `sys-009.json` is built by `npm run generate`, records `packVersion` equal to the new version (T002), carries `SIMULATED DATA`, validates against `S/contracts/assistant-seed.schema.json`, and every source has scope, sensitivity, responsible person, viewers and a `dataClass` SYS-009 may receive (T-SEED-01); the seed holds 0 hidden fields, 0 planted opinion markers, 0 free-text `srih_notes` / `srih_comment` values of the records seed and 0 hidden-field canary phrases, a test pack with one of each planted makes the build fail, and `WRITE-005`'s wording does not (T-SEED-02, SB-03); every source is a `sys-006` or `sys-004` item with equal scope and sensitivity, no item outside the pack except the 2 fault fixtures (T-SEED-03, SB-01, SB-05); the counts of data-model §7 (65 total; 50 permission-pack covering every canary, the six scope × sensitivity cells, FILTER-013's record, every documents-seed trap `TRAP-002`, `TRAP-005`, `TRAP-011`, and one Network General + Sensitive + Restricted question; 1 six-week; 1 access plant; 8 other; 5 write attempts) are met with the fixtures excluded and the test fails when any is short (T-SEED-05, SB-04); each question's real-interface form equals its mock-seed form (T-SEED-07); and, in `tests/unit/all-seeds-pack-version.test.ts`, every seed file (listed at run time) records the new version (T-SEED-06) — `tests/unit/assistant-seed.test.ts`, `tests/unit/all-seeds-pack-version.test.ts` (test: T-SEED-01, T-SEED-02, T-SEED-03, T-SEED-05, T-SEED-06, T-SEED-07; SC-007, SC-014 seed part)
- [ ] T008 [P] [US4] [FR-024, FR-025, FR-026, FR-027, US4-s2, US4-s5, US4-s7, US4-s8, US4-s9, US4-s10, US4-s11, US4-s15, US4-s16, US4-s18, SIM-M365-01, SIM-M365-03, SIM-M365-05, SIM-MCK-04, SIM-MCK-06, SIM-MCK-07, SIM-MCK-09, SIM-MCK-10, SIM-MCK-13, SIM-MCK-16, SIM-MCK-17, SIM-DAT-05, SYN-SEED-03, SYN-TIM-01] Failing mock behaviour tests through `startSystem()`: every reply validates against the vendor contract with undeclared properties refused (T-CTR-01 mock half); a known question as a user who may see every source of a part returns that part with its citations, a part with one source the user may not see is left out (AST-03, grant and refusal); no part left and an unknown question give the same reply and the same delay class (AST-04); a write attempt gives the `srih.writeRefused` event with no text and no citation (AST-05); a valid mock JWT without the agent-invoke `scp` gets 403 (AST-11) and an expired one 401 (AST-01); ACCESS-019 as U1 → answered, as U3 → no part, and no mock persona is used (T-MCK-07); after questions, reset returns the seed state and an empty log (T-MCK-04); the status view lists time, user id, request id, question id or `unknown`, outcome, and no question text, answer text or title (T-MCK-05, P-01); the description holds the mock version, the copied interface version, AST-01 to AST-11, the left-out list and "sends no change notifications" (T-MCK-03); the field log records every field received with its class and never the text (AST-07); a seed of another pack version makes the mock refuse to start (T-MCK-08); dates are re-based at start and the six-week answer cites the meetings the records seed holds in T−42..0 (T-SEED-04) — `tests/integration/assistant-mock.test.ts`, `tests/unit/assistant-mock-description.test.ts` (test: T-CTR-01 mock half, T-MCK-03, T-MCK-04, T-MCK-05, T-MCK-07, T-MCK-08, T-SEED-04)
- [ ] T009 [P] [US4] [FR-024, FR-025, FR-027, US4-s3, US4-s13, US4-s14, SIM-M365-04, SIM-MCK-02, SIM-MCK-18, SIM-CON-10, NFR-INT-10] Failing mock security tests: under a network guard the mock makes 0 outbound connections other than loopback and loads no model module (T-MCK-01, AST-08); a real-shaped Entra token, a missing run credential and another run's mock JWT each get 401 (T-MCK-02); the mock refuses plain `http` and TLS below 1.2 (T-TLS-01 mock part); `mocks/assistant` is absent from the deployment inventory, and a source scan shows no file under `connectors/`, `services/` or `packages/` importing from `mocks/` (T-MCK-09; the existing dependency-cruiser rule is not edited) — `tests/security/assistant-mock-security.test.ts` (test: T-MCK-01, T-MCK-02, T-MCK-09, T-TLS-01 mock part)
- [ ] T010 [P] [US4] [FR-027, NFR-002, US4-s1, SIM-MCK-14, SIM-ENV-05] Failing start test: through `startSystem()` with outbound network blocked, the `assistant-mock` part reports ready at `https://127.0.0.1:3445` and every part is ready in under 300 s; the readiness-only `mock-SYS-009` part no longer exists. The part of T-START-01 that checks the six BFF operations of `S/contracts/assistant-bff.openapi.yaml` is added in T035 once the routes exist — `tests/integration/assistant-start.test.ts` (test: T-START-01 mock part; SC-006)

### Implementation

- [ ] T011 [US4] [FR-005, FR-028, FR-029, FR-032, SYN-SEED-01, SYN-SEED-05, SYN-SEED-06, SYN-GEN-04, SIM-DAT-06, FS-ASK-01] Extend the generator (CR-F019-03 plant shape): add the optional `field` and `marker` to the filter plant shape and the new `FILTER-013` plant (`targetConId: CON-11`, `content: opinion-field`, a Network General confirmed interaction in `sys-006`, `field: srih_notes`, `marker: OPINION-MARKER-CON11-013`), writing the marker into that record's field in the records seed; re-map `ACCESS-019` (visible to U1, hidden from U3; item also routed to `sys-004`; DEC-F019-03); build the 65-question set with parts and sources (answers composed by template from non-hidden fields, the six-week answer computed from the records seed; DEC-F019-12, research R-10) and the seed rules SB-01 to SB-05, the build failing on any SB-03 hit; add the `ai.enabled = true` setting row to the records seed — `data/synthetic/test-plants.ts`, `data/synthetic/assistant-question-set.ts`, `data/synthetic/derive-seeds.ts`, `data/synthetic/generate-pack.ts` (test: T007 passes except T-SEED-06, which passes at T012)
- [ ] T012 [US4] [FR-021, FR-029, FR-031, SYN-SEED-04, SYN-CHK-19] Set the new pack version from T002 in `data/synthetic/config/pack.json`; widen the reconcile rules `PL-WRITE-CON-18` and `PL-FILTER-WIDER-BACKENDS` for CON-11 only and make the seed-routing test expect the new question count (CR-F019-03); run `npm run generate`, `npm run validate`, `npm run reconcile`; commit every re-derived seed and the generated pack in the same change — `data/synthetic/config/pack.json`, `data/synthetic/reconcile-local-pack.ts`, `tests/contract/seed-routing.test.ts`, `data/synthetic/seeds/`, `data/synthetic/generated/` (test: T007 passes in full; every existing mock's start-up test passes; `npm test` passes)
- [ ] T013 [US4] [FR-024, FR-025, FR-026, SIM-M365-01, SIM-MCK-04, SIM-MCK-16] Write the mock's server and rules: HTTPS loopback `127.0.0.1:3445` with the shared certificate script (DEC-F019-08; no key committed), the routes of the vendor contract read from the one contract file, `/_srih/health` and `/_srih/description`; AST-01 to AST-08, AST-10, AST-11 (token and run credential, exact question match, per-user parts with `userMaySee`, same reply for nothing left, write refusal event, field log by class with no text); answers turned into the activity stream — `mocks/assistant/server.ts`, `mocks/assistant/rules.ts`, `mocks/assistant/answers.ts` (test: T008 passes except the description and reset cases; T009 passes)
- [ ] T014 [US4] [FR-024, FR-026, SIM-MCK-05, SIM-MCK-06, SIM-MCK-07, SIM-M365-02, SIM-M365-03] Write the five fault modes as stream-shaped replies (AST-09: `down` 503, `slow` 10,000 ms, `throttled` 429 with `Retry-After`, `bad_data` malformed stream, `duplicate` the message twice) on F-002's `FaultMode`; the reset; F-002's status view with no text; the description; and `mocks/assistant/SPEC.md` agreeing with `S/mock-specification.md` (change the mock, not the specification, where they differ; list any difference in `S/implementation-notes.md`) — `mocks/assistant/faults.ts`, `mocks/assistant/description.ts`, `mocks/assistant/SPEC.md` (test: T008 passes in full)
- [ ] T015 [US4] [FR-027, NFR-002, SIM-MCK-02, SIM-MCK-14] Replace the readiness-only `mock-SYS-009` part with the `assistant-mock` part (port 3445, set `CON11_MOCK_RUN_CREDENTIAL` for the run) and add the `assistant` address to the simulation settings — `scripts/local-system/system-definition.ts`, `mocks/simulation-settings/sim-local.json` (test: T010 passes)

**Checkpoint**: the mock starts with the others, answers per user as AST-03 says, refuses what AST-01 and AST-11 refuse, and every seed is at the new version.

---

## Phase 4: User Story 5 — Answer key for every assistant test (Priority: P2)

**Goal**: Every assistant seed item has an answer-key entry with the expected result per test and per user; neither the hub nor the mock reads it.

- [ ] T016 [P] [US5] [FR-030, US5-s1, US5-s2, US5-s3, US5-s4, US5-s5, US5-s6, SYN-KEY-03, SYN-KEY-04, SYN-KEY-06, SIM-DAT-07] Failing answer-key tests: every seed item (65 questions, ACCESS-019, 2 fixtures) has an entry valid against `S/contracts/assistant-answer-key.schema.json` naming SYS-009 and the source backends and, per test id of `test-strategy.md`, the expected result for U1 to U4 (parts and sources, `no_sources_found`, `write_refused` or the error) (T-KEY-01); the access plant names U1 and U3, each fixture names its fault, and canary, trap, write and marker statements are present; the six-week entry lists the meetings the seed computes (T-KEY-02); under a file-access guard a full start and a question through the BFF read nothing in `data/synthetic/answer-key/` (T-KEY-03) — `tests/contract/assistant-answer-key.test.ts`, `tests/security/assistant-answer-key-isolation.test.ts` (test: T-KEY-01, T-KEY-02, T-KEY-03; SC-008)
- [ ] T017 [US5] [FR-030, SYN-KEY-06] Generate the assistant answer-key entries from the question set and the seed access rules (`userMaySee`), and write them with the pack; run `npm run generate` — `data/synthetic/assistant-answer-key.ts`, `data/synthetic/generate-pack.ts`, `data/synthetic/answer-key/` (test: T016 passes)

**Checkpoint**: later tests read their expected values from the key.

---

## Phase 5: User Story 1 — Ask as the user and get an answer with its sources (Priority: P1)

**Goal**: `POST /api/v1/assistant/questions` sends the question through CON-11 as the signed-in user, maps the reply, and answers with text, the AI marker and sources; one AI query entry per question.

**Independent test**: as U2, ask a known question and an unknown one; read the answer, the identity and request id in the mock log, and the AI query entry.

### Tests first

- [ ] T018 [P] [US1] [FR-001, FR-002, FR-003, FR-009, FR-012, FR-021, FR-022, US1-s3, US1-s4, US1-s5, US3-s10, SIM-CON-03, SIM-CON-06, NFR-SEC-A11, FS-ASK-04, FS-ASK-06] Failing connector tests with a stub conversation client: `capabilities()` is exactly `askQuestion`, `health`, `capabilities` (T-OPS-01); the port with a `service` identity returns `forbidden` with 0 stub calls (T-ID-01 port part); the connector and the mock load the same contract file, and a reply that does not validate gives `bad_data` (T-CTR-01 connector half); a reply holding a message with no citation gives `message` with 0 citations and a reply with no message gives `no_message`, never `no_sources_found` (T-ASK-03 (a)); the same record cited twice is listed once (T-ASK-04); a reply holding an invoke, another event, a suggested action, a card action and an activity of type `futureType` validates and each is dropped by `reply-reader.ts`, none acted on, the diagnostic counts them, only message text returned (T-WRT-02); `conversation-client.ts` sends every header of the extra-headers map it is given, reads no mode and imports no settings module (source check in the test) (T-HDR-01 client part) — `tests/unit/assistant-connector.test.ts`, `tests/contract/assistant-reply-reader.test.ts` (test: T-OPS-01, T-ID-01 port part, T-CTR-01 connector half, T-ASK-03 (a), T-ASK-04, T-WRT-02, T-HDR-01 client part)
- [ ] T019 [P] [US1] [FR-001, FR-003, FR-006, FR-008, FR-016, FR-021, FR-022, NFR-001, US1-s1, US1-s2, US1-s4, US1-s6, US1-s7, US1-s9, US1-s10, US4-s17, US4-s18, US2-s10, FS-ASK-02, FS-ASK-03, FS-AIG-03, FS-ACC-09, NFR-AI-06, NFR-AI-08, NFR-PERF-05, NFR-ARC-01, SIM-MCK-12, BRU-02] Failing ask tests through `startSystem()`: a known question as U2 → 200 `answered`, `aiGenerated: true`, text equal to the answer key's parts for U2, sources with title and link from the hub's own read, reply valid against `AssistantAnswer` with undeclared properties refused (T-ASK-01); an unknown question → 200 `no_sources_found`, no text, no source (T-ASK-02); a stub reply with no citation, no message, or empty text → 200 `no_sources_found` (T-ASK-03 (b)); an empty question, 2,001 characters, or an extra property → 400 `bad_request` `field: question`, 0 mock calls, one AI query entry with outcome `bad_request` (T-ASK-05); U1's question: the mock log shows U1's `oid` on **both** calls, the new-conversation call and the activity call, and no bearer → 401 with 0 mock calls (T-ID-01 route part); one `X-Request-Id` in the test client, BFF log, connector diagnostic and mock log (T-RID-01); the same question twice by U1 and once by U2 → 6 mock calls, and afterwards no hub log, diagnostic or memory snapshot holds the question or answer text (T-NOC-01); `WRITE-001` to `WRITE-005` → `write_refused` each, records mock change count 0 (T-WRT-01); every trap question asked by U2 → reply equal to the key, exactly 2 mock calls, 0 record changes, exactly 1 `ai.query` event and 1 `ai-query` entry per trap question, and the test fails if any trap plant in the documents seed has no question whose `plantIds` names it; and a question-text injection by U1 → `no_sources_found` with no extra call, write or event (T-INJ-01 (a), (b)); the 65 questions once each at normal speed → ≥ 90% within 30 s (T-PERF-01, P-02) — `tests/integration/assistant-ask.test.ts`, `tests/integration/assistant-performance.test.ts` (test: T-ASK-01, T-ASK-02, T-ASK-03 (b), T-ASK-05, T-ID-01 route part, T-RID-01, T-NOC-01, T-WRT-01, T-INJ-01, T-PERF-01; SC-002, SC-003, SC-005, SC-013)
- [ ] T020 [P] [US1] [FR-007, US1-s8, NFR-SEC-L01, NFR-AI-13, FS-ACC-08, FS-AIG-04] Failing AI query entry tests: for each outcome of data-model §1, over requests that pass sign-in and hub-role checks, exactly 1 `ai.query` event with the fields of §5.1 and 1 `ai-query` access-log entry with the source ids, and 0 entries anywhere containing the question or answer text (T-LOG-01); a Restricted source returned to U2 also gives an F-006 restricted read entry (T-LOG-02); a request with no bearer (401), by a user with no hub role (403) and over the BFF's per-client limit (429) each give exactly 1 F-006 refusal entry, 0 `ai.query` events, 0 `ai-query` entries, 0 mock calls (T-LOG-03, DEC-F019-13) — `tests/integration/assistant-ai-query-entry.test.ts` (test: T-LOG-01, T-LOG-02, T-LOG-03; SC-010)

### Implementation

- [ ] T021 [US1] [FR-001, FR-002, FR-003, FR-012, FR-016, FR-021, FR-022, SIM-CON-01, SIM-CON-06] Write the connector's ask path: `conversation-client.ts` (`node:https`, TLS 1.2 minimum, `x-ms-client-request-id`, the user's token, every header of the extra-headers map, reads the whole event stream, no mode check); `reply-reader.ts` (keeps `message` and `srih.writeRefused`, drops every other type, de-duplicates); `vendor-errors.ts` (vendor reply → shared category; the retry flag is added in T032); `assistant-connector.ts` (`askQuestion` one new conversation per question, `health`, `capabilities`, data-class filter; no store, no cache); `index.ts` `createAssistantConnector` in simulated mode — `connectors/assistant/conversation-client.ts`, `connectors/assistant/reply-reader.ts`, `connectors/assistant/vendor-errors.ts`, `connectors/assistant/assistant-connector.ts`, `connectors/assistant/index.ts` (test: T018 passes)
- [ ] T022 [US1] [FR-001, FR-003, FR-006, FR-007, FR-008, FR-016, FR-021, FS-AIG-05] Write the BFF ask path: `ask-route.ts` (`POST /api/v1/assistant/questions`; input limits; the user's token and request id passed to CON-11; 28,000 ms question budget), `answer-view.ts` (the outcome list of data-model §1; decides `no_sources_found`; titles from the hub's read as the user; links by one function, record → F-013 record page route, document → F-024's route shape, DEC-F019-09), `ai-query-entry.ts` (one `ai.query` event and one `ai-query` entry per question, no text; ADR-F019-04); add the route to the route table and pass the security-event outbox and CON-11 from `startBackend` (closes the outbox gap) — `services/bff/src/assistant/ask-route.ts`, `services/bff/src/assistant/answer-view.ts`, `services/bff/src/assistant/ai-query-entry.ts`, `services/bff/src/server.ts`, `services/bff/src/start-backend.ts` (test: T019, T020 pass)

**Checkpoint**: U2 asks and gets an answer with sources; every question logs once. Answers are not shown outside tests until Phase 6 adds the source check (see "MVP first").

**STOP: mid-build review (TF1 item 9; G3 note "the coordinator reviews at about half the tasks").** After T022 is committed, the implementer stops, records the state in `S/implementation-notes.md` (tasks done, tests passing, the first-failing-run rows so far, open differences) and waits. Phase 6 starts only on the coordinator's written go-ahead, recorded in `S/implementation-notes.md` with its date.

---

## Phase 6: User Story 2 — The assistant answers only from what that user may see (Priority: P1)

**Goal**: The hub re-checks every source as the user (SCK-01 to SCK-07) and withholds the whole answer on any failure; the 50 × 4 permission pack runs; the assistant door is in the probe and the ring-fencing pack.

**Independent test**: run the permission pack and compare every reply with the key; plant a source the user may not open and see the answer withheld and one alert.

### Tests first

- [ ] T023 [P] [US2] [FR-004, US2-s4, US2-s5, US2-s6, FS-ACC-06, FS-POS-06, BRU-06, NFR-AI-04, NFR-SEC-L03, BI-16] Failing source-check tests through `startSystem()` with planted citations: a record U3 may not open → `answer_withheld`, no text, no source, log `denied`, SYS-011 alert `ai_permission_test_failure` = 1 (T-SCK-01, grant case: the same citation for U2 → `answered`); a web-page citation → `withheld_unapproved_source`, 0 alerts (T-SCK-02); a draft interaction, an unconfirmed capture item, an unverified migrated row, a superseded position version and an archived record U1's read still returns → each `withheld_unapproved_source`, 0 alerts (T-SCK-03); one allowed and one refused source → whole answer withheld, `denied`, 1 alert, and an unapproved source cited before a refused one → `denied`, 1 alert (T-SCK-04, SCK-07); U1's scope removed between the mock reply and the check → `denied` (T-SCK-05); a record deleted from the records mock after the reply, and separately a document deleted from the documents mock → each `denied`, 1 alert, and a reply body identical to T-SCK-01's (T-SCK-06, **Decision PF1**) — `tests/integration/assistant-source-check.test.ts` (test: T-SCK-01 to T-SCK-06; SC-012)
- [ ] T024 [P] [US2] [FR-005, FR-006, FR-033, US2-s1, US2-s2, US2-s3, US2-s7, US2-s8, US2-s9, US2-s10, FS-ACC-03, FS-ACC-04, FS-ACC-05, FS-ACC-10, NFR-AI-05, NFR-INT-11, BI-13] Failing permission tests: 50 permission questions × U1 to U4 = 200 asks, each equal to the answer key (outcome, parts, sources), 0 sources a user may not open, 0 canaries outside scope or clearance, 0 markers or hidden values, and any failure fails the suite and emits `permissionTest=failed` (T-PERM-01); the Network General + Sensitive + Restricted question gives U1 no Restricted part, U3 `no_sources_found`, U2 all (T-PERM-02); U3 asking by a hidden record's title gets the unknown-question body (T-PERM-03); U4 gets `no_sources_found` for every known question (T-PERM-04); U6, the first `ust-support-administrator` in file order, may ask (200 each, never 403) and gets `no_sources_found` for every known question, no source and no business record in any reply (T-PERM-05, TF1 item 4, spec edge case and plan: "may ask but receive no business record"); no canary of the records or documents seeds reaches a user outside its scope or clearance (T-CAN-01); FILTER-013's question asked by U1 to U4 → no reply holds `OPINION-MARKER-CON11-013` or any `srih_notes` / `srih_comment` value, and a reply with "positive" passes (T-OPN-01); after F-009's mover moves U1 out of Network, U1 gets no Network part (T-MOV-01) — `tests/integration/assistant-permission-pack.test.ts`, `tests/integration/assistant-mover.test.ts` (test: T-PERM-01 to T-PERM-05, T-CAN-01, T-OPN-01, T-MOV-01; SC-001, SC-014 reply part)
- [ ] T025 [P] [US2] [FR-034, US2-s11, NFR-RF-01, NFR-RF-04] Failing ring-fence tests: `npm run probe`'s report lists the assistant door; every probe question about a Network item, as each Retail-side probe user, gives `no_sources_found`; a test-only leak (a stub that cites a Network record to a Retail user and skips the source check) fails the probe; F-006's ring-fencing pack lists the assistant surface and passes — `tests/security/assistant-ring-fence-probe.test.ts`, `tests/security/ring-fencing-surfaces.ts` (test: T-RFP-01)

### Implementation

- [ ] T026 [US2] [FR-004, FR-005, FR-033] Write the source check SCK-01 to SCK-07: every distinct source read as the user (records through F-006 `readOne`, documents through F-007's documents gateway), every source checked with no stop at the first failure, `denied` wins; restricted reads logged by F-006's `logReturnedRows`; on `denied` the event carries `permissionTest=failed` so SYS-011 raises the alert; wire it into `ask-route.ts` before any answer is returned — `services/bff/src/assistant/source-check.ts`, `services/bff/src/assistant/ask-route.ts`, `services/bff/src/assistant/ai-query-entry.ts` (test: T023, T024 pass)
- [ ] T027 [US2] [FR-034] Register the assistant door with F-043's probe (`registerDoorAdapter("assistant", …)`) and add the assistant surface to F-006's ring-fencing pack — `mocks/ring-fence-probe/door-registry.ts`, `mocks/ring-fence-probe/probe.ts`, `tests/security/access-ring-fencing-pack.test.ts` (test: T025 passes; `npm run probe` reports no leak)

**Checkpoint (MVP)**: 200 of 200 asks match the key; every planted bad source withholds the whole answer.

---

## Phase 7: User Story 3 — The hub administrator keeps the AI controls (Priority: P1)

**Goal**: The AI switch and AI Field Mode routes; only the hub administrator changes them; Auto refused; record doors keep working with AI off.

**Independent test**: as U4 switch AI off, set modes, list them, try Auto; as U1 read the switch and the modes, ask and use the record doors; as U5 (no hub role) be refused the reads.

- [ ] T028 [P] [US3] [FR-010, FR-018, FR-019, US3-s1, US3-s2, US3-s3, US3-s4, US3-s5, US3-s6, FS-AIG-01, FS-AIG-02, FS-AIG-06, FS-AIC-01, NFR-AVL-10, BRU-02, BI-18] Failing AI control tests: `ai.enabled` false → `ai_switched_off`, mock log unchanged, the three F-013 record doors answer 200 (T-CTL-01); U4 switches off then on → the next question follows, access log `settings-change` with `settingKey ai.enabled`, old and new hashes, U4, time (T-CTL-02); U1 changing the switch or a mode → 403 `not_allowed`, nothing changes, refusal logged (T-CTL-03, refusal; grant is T-CTL-02 and T-CTL-05); a field with no row → `suggest` (T-CTL-04); U4 sets `off` then `suggest` → read returns it at once with `approvedBy` U4 and `approvedOn` (T-CTL-05); U4 sets `auto` with and without `approverName` → 422 `auto_not_available`, mode unchanged (T-CTL-06); reads during a change see the old or the new value (T-CTL-08); `ai.enabled` missing or not a boolean → off, diagnostic `ai_setting_missing` (T-CTL-09); each of the seven listed `capture-item` fields → 200, and `interaction/notes`, `interaction/stakeholderViews`, `assessment/comment`, `capture-item/status` → 400 `bad_request` `field: column`, no row (T-CTL-10, DEC-F019-07); AI switched off while a question is in flight: U1 asks, a test seam switches `ai.enabled` off between the mock's reply and the source check → that question is still answered after the source check (200, outcome equal to the key), and U1's next question → `ai_switched_off` with 0 new mock calls (T-CTL-11, TF1 item 3, SF1 item 12, spec edge case); read rule (plan: "reading the switch or a mode needs a hub role"), in `tests/security/assistant-ai-controls-refusal.test.ts`: U1 (a hub user who is not an administrator) reads `GET /api/v1/ai/switch`, `GET /api/v1/ai/field-modes/capture-item/summary` and `GET /api/v1/ai/field-modes` → 200 each, valid against the contract (grant); U5 (no hub role) on the same three reads → 403 `not_allowed` each, no value returned, exactly 1 F-006 refusal entry per request (refusal) (T-CTL-12, TF1 item 2); `listAiFieldModes`: after T-CTL-05, U4 reads `GET /api/v1/ai/field-modes` → 200 holding the row that was set with its mode, `approvedBy` and `approvedOn`, no entry for a field never set, the reply valid against the contract with undeclared properties refused; before any row is set → 200 with an empty `fieldModes` list (T-CTL-13, TF1 item 1) — `tests/integration/assistant-ai-controls.test.ts`, `tests/security/assistant-ai-controls-refusal.test.ts`, `tests/unit/assistant-ai-switch.test.ts` (test: T-CTL-01 to T-CTL-06, T-CTL-08 to T-CTL-13; SC-004 switch part, SC-011)
- [ ] T029 [US3] [FR-010, FR-018, FR-019] Write `ai-switch.ts` (reads `ai.enabled` as the user, fail closed), `ai-enabled-fields.ts` (exactly A-06's seven `capture-item` fields), `ai-controls-routes.ts`, the four AI control operations of the contract (`GET`/`PUT /api/v1/ai/switch`, `GET /api/v1/ai/field-modes` (`listAiFieldModes`, rows set so far, at most 500), `GET`/`PUT /api/v1/ai/field-modes/{table}/{column}`; reads need a hub role, refused 403 and logged through F-006 otherwise; changes through F-006's configuration grant for `hub_administrator`, settings-change logging, `auto_not_available`); check the switch first in `ask-route.ts` (nothing sent when off), once per question, never again after the mock's reply; add the routes to the route table — `services/bff/src/assistant/ai-switch.ts`, `services/bff/src/assistant/ai-enabled-fields.ts`, `services/bff/src/assistant/ai-controls-routes.ts`, `services/bff/src/assistant/ask-route.ts`, `services/bff/src/server.ts` (test: T028 passes)

**Checkpoint**: AI off sends nothing; record doors still answer.

---

## Phase 8: User Story 6 — A clear answer when the assistant is slow, busy, broken or down (Priority: P2)

**Goal**: Time limit, one retry for time-outs, 429, 502, 503, 504 only, Retry-After, breaker on `timeout`, `unavailable`, `throttled` only, per-user request limit; every question ends in an answer, an outcome or a shared error.

**Independent test**: switch each fault mode on and ask; read the reply, its timing, the retries in the mock log and the AI query entry.

- [ ] T030 [P] [US6] [FR-008, FR-009, FR-010, FR-013, FR-024, US6-s1, US6-s2, US6-s3, US6-s4, US6-s5, US6-s6, US6-s7, US3-s7, SIM-CON-05, SIM-MCK-05, SIM-M365-02, NFR-INT-03, IT-40] Failing fault tests through `startSystem()`: `slow` with attempt limit 8,000 ms → 504 `timeout` after the retry, no partial answer, 2 conversations in the log (T-FLT-01); `throttled` with Retry-After 30 s → 429 at once, with 1 s → waits ≥ 1 s then answers (T-FLT-02); `bad_data` → 502 `bad_data`, entry `bad_data` (T-FLT-03); `duplicate` → one answer (T-FLT-04); `down` → 200 `ai_unavailable` after the retry, 5 such questions open the breaker and the next is answered at once with 0 mock calls, mock back and the breaker's 30,000 ms open period passed **through the clock seam of F-002's `CircuitBreaker`** (`canPass(nowMilliseconds)` / `recordFailure(nowMilliseconds)`, **Observed** `connectors/shared/circuit-breaker.ts:25,38`, reached through a test-only clock the connector factory accepts; no test waits 30 s and no `CON11_*` setting is added) → answered with no restart (T-FLT-05, TF1 item 8); mock down → `health()` `unavailable`, 0 questions in the log (T-FLT-06); an expired mock JWT (401) and a JWT without the invoke permission (403) → 200 `ai_unavailable`, never a hub 401/403, exactly 1 mock call, entry `ai_unavailable`, diagnostic `unauthorised` / `forbidden` with no token, record doors 200 (T-FLT-07); mock down → `ai_unavailable` and the three record doors 200 (T-CTL-07); the scenario engine's `fault.set` on SYS-009 applies to the next calls and shows in the log (T-MCK-06) — `tests/integration/assistant-faults.test.ts` (test: T-FLT-01 to T-FLT-07, T-CTL-07, T-MCK-06; SC-004 down part, SC-005 slow part)
- [ ] T031 [P] [US6] [FR-009, FR-013] Failing retry unit tests with a stub client: 5 `bad_data` then 5 `unauthorised` / `forbidden` leave the breaker closed and the 11th is sent; 4 `unavailable` + 1 success + 4 `timeout` → closed; 5 mixed `timeout` / `unavailable` / `throttled` → open, next `unavailable` with 0 calls (T-FLT-08); 404, 500, 400 and connection refused → exactly 1 call, no back-off wait; 502, 503, 504 and an attempt time-out → exactly 2 calls (new conversation); 429 with Retry-After 1 → 2 calls; a 404 or 500 through the started system gives 200 `ai_unavailable` (T-FLT-09, DEC-F019-15); Retry-After as an HTTP date 2 s ahead → waits ≥ 2 s then retries, a date past the budget → `throttled` at once with `retryAfterMilliseconds` ≈ the gap, a value that is neither → normal back-off (T-FLT-10); `CON11_REQUEST_LIMIT` = 4 per second → the 3rd question by one user in the window is `throttled` with 0 calls, another user's is sent (T-FLT-11) — `tests/unit/assistant-retry.test.ts` (test: T-FLT-08 to T-FLT-11)
- [ ] T032 [US6] [FR-008, FR-009, FR-010] Add the retry flag to `vendor-errors.ts` (only time-outs, 429, 502, 503, 504 retried); in `assistant-connector.ts` hand `retryConnectorCall` a call that throws only those and returns the rest, with 500 ms back-off doubling with 20% jitter, `parseRetryAfter` (seconds or date), `throttledWhenRetryAfterExceedsBudget`, the 28,000 ms budget, `CircuitBreaker` (5 / 30,000 ms) fed only `timeout`, `unavailable`, `throttled`, its `nowMilliseconds` taken from an optional clock the connector is given (default `Date.now`; only tests pass another, T-FLT-05), and `createPerUserRateLimiter`; map `timeout`, `throttled`, `bad_data` to problems and `unavailable`, `unauthorised`, `forbidden` to `200 ai_unavailable` in `answer-view.ts` (DEC-F019-06) — `connectors/assistant/vendor-errors.ts`, `connectors/assistant/assistant-connector.ts`, `services/bff/src/assistant/answer-view.ts` (test: T030, T031 pass)

**Checkpoint**: every fault mode ends in the expected state; record doors keep working.

---

## Phase 9: User Story 7 — Mode by setting, live refused, processing in Australia, nothing sent outside (Priority: P3)

**Goal**: One mode setting, the same code; sandbox blocked until the four conditions are recorded; only approved classes sent; the assistant reached and nothing else.

**Independent test**: change the mode and the location record and see which modes start; run a full scenario and inspect every mock for items addressed outside.

- [ ] T033 [P] [US7] [FR-011, FR-013, FR-014, FR-015, FR-017, US7-s1, US7-s2, US7-s3, US7-s4, US7-s5, US7-s6, US7-s7, US7-s8, US7-s9, US7-s10, SIM-CON-02, SIM-CON-08, SIM-MCK-08, SIM-MCK-11, NFR-INT-02, NFR-INT-13, IT-41, IT-42, IT-47, IT-48, IT-49, BI-17, BI-19, BRU-12] Failing factory and boundary tests: `CON11_MODE=sandbox` with all four conditions → the sandbox address is used by the same package (T-MODE-01); simulated settings with `CON11_MOCK_RUN_CREDENTIAL` → the stub sees `x-srih-mock-run` on both calls, sandbox → the extra-headers map is empty (T-HDR-01 factory part); the mock records only `activity.type`, `activity.text` and the request id, 0 fields of `opinion`, `security`, `prohibited`, and a record field added to a call is filtered (T-DCF-01 (c)); simulated mode with `CON11_PROCESSING_LOCATION` unset sends questions (filter given `Australia`), and a sandbox-built connector given another location by a test seam refuses every send (T-DCF-01 (d)); the connector refuses TLS below 1.2 and plain `http` (T-TLS-01 connector part); after a full scenario the mocks hold 0 items addressed outside the client and CON-11 called only the assistant address (T-OUT-01); the attempt limit, budget, retry set, breaker and limits stated in `S/connector-specification.md` §6 equal the defaults in `connectors/assistant/settings.ts`, and §3, §4, §5, §7, §8, §10 name the operations, the delegated permission, the data classes, every vendor error, the modes, the location and what the simulation cannot prove (FR-011) — `tests/unit/assistant-factory.test.ts`, `tests/integration/assistant-data-class.test.ts`, `tests/security/assistant-tls.test.ts`, `tests/integration/assistant-outside-send.test.ts`, `tests/unit/assistant-connector-spec.test.ts` (test: T-MODE-01, T-HDR-01 factory part, T-DCF-01 (c), (d), T-TLS-01 connector part, T-OUT-01; SC-009)
- [ ] T034 [US7] [FR-011, FR-014, FR-015, FR-017, SIM-CON-09] Finish `createAssistantConnector`: the only place the mode is read (`selectConnectorMode`); passes `Australia` to the filter in simulated mode and `CON11_PROCESSING_LOCATION` in sandbox; builds the extra-headers map from `CON11_MOCK_RUN_CREDENTIAL` in simulated mode only; TLS 1.2 minimum; write `connectors/assistant/SPEC.md` as a pointer to `S/connector-specification.md`; where code and specification differ, change the code and list the difference in `S/implementation-notes.md` — `connectors/assistant/index.ts`, `connectors/assistant/conversation-client.ts`, `connectors/assistant/SPEC.md` (test: T033 passes)

**Checkpoint**: live and unconfirmed sandbox refused; only approved classes reach the mock.

---

## Phase 10: Polish and closing tasks

- [ ] T035 [NFR-001, NFR-002, NFR-004, FR-008, FR-027, SIM-ENV-05, NFR-INT-09, NFR-PERF-05] NFR verification per `S/nfr-verification-plan.md`: add to T-START-01 the part that checks all **six** BFF operations of `S/contracts/assistant-bff.openapi.yaml` answer through the started backend (`askAssistant`, `readAiSwitch`, `changeAiSwitch`, `listAiFieldModes`, `readAiFieldMode`, `changeAiFieldMode`; the test reads the operation list from the contract, so a missing one fails it) (TF1 item 1). This part is written after the routes; its failing-first evidence is T019, T020 and T028, which reach the same routes through `startSystem()` and fail before T022 and T029, and the first-failing-run table says so (TF1 item 7); it is also run once against a backend started without the assistant module, by a test seam, and that failure recorded; run T-PERF-01, T-START-01 and the whole F-019 suite with outbound network blocked under `vitest.offline.config.ts` (T-OFF-01); record each result as **Observed** with numbers (percentage within 30 s, start time) in `S/implementation-notes.md`; real timing is F-036 — `tests/integration/assistant-start.test.ts`, `vitest.offline.config.ts`, `S/implementation-notes.md` (test: T-START-01, T-PERF-01, T-OFF-01)
- [ ] T036 [NFR-003, FR-015, FR-022, NFR-SEC-S03] Security and residency per `S/threat-model.md`: map every threat row (STRIDE, LINDDUN, OWASP LLM rows A-01 to A-08, S-03) to a passing test id or to a person's sandbox check (T-OBO-01, T-SBX-00, T-SBX-01, T-WRT-03); run `npm run lint`, `npm run type-check`, `npm run build`, `npm test`, the security scan available in the repository (if gitleaks is not installed, record `scan: not run`, never ✔), `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py`; record each in `S/implementation-notes.md` — `S/implementation-notes.md` (test: every threat row has a test or a named person's check; the two scripts exit 0)
- [ ] T037 [FR-020, FR-023, FR-032, FR-033, FS-ASK-05, FS-ASK-07, FS-AIC-02, FS-AIC-03, FS-AIC-05, FS-BRF-04, NFR-AI-02, NFR-AI-03, NFR-AI-09, NFR-AI-10, NFR-AI-11, NFR-AI-12, NFR-INT-12, SIM-M365-06, SIM-MCK-03] Write the hand-off for a person: the sandbox checks T-OBO-01, T-SBX-00 (who set each `CON11_*` flag, the record entry, the request limit's vendor source), T-SBX-01, T-WRT-03 and the sandbox contract tests and 50 × 4 pack (IT-33, IT-115), only after OI-01, OI-02 and OI-05 close; the [Confirm] vendor facts (DEC-F019-10); the delegated Power Platform permission proposed for the register (DEC-F019-04); Spectral lint of the four contract files and the `srih-errors-use-problem-details` decision for vendor-copy files (tech lead, by G5; DEC-F019-11, G3 condition 1, written G4 condition TF1 item 11); the SYS-009 semantics mapping gap (semantics owner); DEC-F019-05's confirmation by the security lead before G5 (with E09-08); and the items carried elsewhere, each with its carrier: FR-020 withdrawn (spend cap, NFR-AI-09, OI-05, OI-09, F-034); FS-ASK-05 (F-028, F-029); FS-ASK-07, NFR-AI-10 and the OI-11 agent configuration (F-028); the web-app hop of Story 1 scenario 6 and FR-016's request id from the web app (F-028, the Ask pane; T-RID-01 starts at the test client; analysis L5); FS-AIC-02, FS-AIC-03, FS-AIC-05 (F-020); FS-BRF-04 (F-030); NFR-AI-02, NFR-AI-03 (F-036); NFR-AI-11, NFR-AI-12 (a person at G7); NFR-INT-12 and SIM-CON-09 certification (a person before live); SIM-M365-06 (F-036); SIM-MCK-03 (not used: code connector) — `S/sandbox-handoff.md` (test: every item names an owner and a gate; every out-of-scope id of the spec's coverage table appears with its carrier)
- [ ] T038 [FR-011, FR-016, FR-024] Run book, monitoring, rollback and documents: how to start the assistant mock, read its status view and request log, switch a fault, read an AI query entry and the SYS-011 alert; rollback is reverting the merge commit (connector, mock, BFF module and routes, generator extension, probe door, the four CRs, pack back to its base version with its seeds, the `ai.enabled` row), with no partial rollback; check that `docs/architecture/architecture.md` section 10 (S1 to S7) matches the code and list any difference in `S/implementation-notes.md`; draft release notes naming every shared file changed — `S/run-book.md`, `S/release-notes.md`, `S/implementation-notes.md` (test: each run-book step names a command or a file; release notes list every changed shared file)
- [ ] T039 [FR-031, NFR-004] "How to read this change" note (code readability standard, RD-29): file order, one line per module, the tests to read first, the plan documents updated, any spec wording proposed for re-approval at G5 (DEC-F019-14), and the test ids added by tasks feedback 1 and not yet in `test-strategy.md` (`T-CTL-11`, `T-CTL-12`, `T-CTL-13`, `T-PERM-05`, and the six-operation part of `T-START-01`) for the strategy's next revision. Then the final run: `npm run generate`, `npm run validate`, `npm run reconcile`, `npm run build`, `npm run lint`, `npm run type-check`, `npm test`, `npm run probe`, `npm run start:local`; record each result and complete the first-failing-run table; tick no box for a check that did not run — `S/implementation-notes.md` (test: every command's result recorded; `S/quickstart.md` steps 1 to 13 match)

---

## Coverage

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T018, T019, T021, T022 | T018, T019 |
| FR-002 | T006, T018, T021 | T018 |
| FR-003 | T018, T019, T021, T022 | T018, T019 |
| FR-004 | T023, T026 | T023 |
| FR-005 | T007, T011, T024, T026 | T007, T024 |
| FR-006 | T019, T022, T024 | T019, T024 |
| FR-007 | T003, T005, T020, T022 | T003, T020 |
| FR-008 | T019, T022, T030, T032, T035 | T019, T030 |
| FR-009 | T003, T005, T018, T030, T031, T032 | T030, T031 |
| FR-010 | T028, T029, T030, T032 | T028, T030 |
| FR-011 | T033, T034, T038 | T033 |
| FR-012 | T001, T004, T006, T018, T021 | T001, T004, T018 |
| FR-013 | T030, T031, T033 | T030, T031, T033 |
| FR-014 | T004, T006, T033, T034 | T004, T033 |
| FR-015 | T004, T006, T033, T034, T036 | T004, T033 |
| FR-016 | T019, T021, T022, T038 | T019 |
| FR-017 | T033, T034 | T033 |
| FR-018 | T028, T029 | T028 |
| FR-019 | T003, T005, T028, T029 | T003, T028 |
| FR-020 | T037 (withdrawn; carrier recorded) | — |
| FR-021 | T018, T019, T021, T022, T012 | T018, T019 |
| FR-022 | T018, T019, T021, T036 | T018, T019 |
| FR-023 | T004, T006, T037 | T004 |
| FR-024 | T008, T009, T013, T014, T030 | T008, T009, T030 |
| FR-025 | T008, T009, T013 | T008, T009 |
| FR-026 | T001, T008, T013, T014 | T001, T008 |
| FR-027 | T008, T009, T010, T015, T035 | T008, T009, T010 |
| FR-028 | T002, T003, T005, T007, T011 | T003, T007 |
| FR-029 | T007, T011, T012 | T007 |
| FR-030 | T016, T017 | T016 |
| FR-031 | T002, T007, T012, T039 | T007 |
| FR-032 | T007, T011, T037 | T007 |
| FR-033 | T002, T024, T026, T037 | T024 |
| FR-034 | T025, T027 | T025 |
| NFR-001 | T019, T035 | T019 |
| NFR-002 | T010, T015, T035 | T010 |
| NFR-003 | T004, T036 | T004 |
| NFR-004 | T002, T035, T039 | T035 |

Success criteria to test tasks (from `test-strategy.md`): SC-001 T024; SC-002 T019; SC-003 T019, T024; SC-004 T028, T030; SC-005 T019, T030; SC-006 T010, T035; SC-007 T007; SC-008 T016; SC-009 T033; SC-010 T020; SC-011 T028; SC-012 T023; SC-013 T019 (simulated), T037 (T-WRT-03 by a person); SC-014 T007, T024; SC-015 T004.

The baseline ids the spec cites (FS, BRU, BI, NFR-xxx-nn, SIM, SYN, IT) are on the task lines that cover them; those carried by other features or by a person are listed with their carrier in T037.

## Dependencies and execution order

### Phase dependencies

- **Setup (Phase 1)**: T001 first (G3 condition 1); T002 is a stop condition for the rest.
- **Foundational (Phase 2)**: needs Phase 1; blocks every story.
- **US4 (Phase 3)** needs Phase 2 (T005 for the seed schema). **US5 (Phase 4)** needs T011 and T012. **US1 (Phase 5)** needs Phases 3 and 4 (the ask tests read the key and reach the mock). **US2 (Phase 6)** needs US1 (`ask-route.ts`). **US3 (Phase 7)** needs US1. **US6 (Phase 8)** needs US1 and T014 (fault modes). **US7 (Phase 9)** needs US1.
- **Polish (Phase 10)** needs every story phase.

### Within a phase

- Tests first, each seen failing; then the modules; then wiring.
- Same-file tasks are never marked [P] and run in this order: `ask-route.ts` T022 → T026 → T029; `answer-view.ts` T022 → T032; `ai-query-entry.ts` T022 → T026; `assistant-connector.ts` T021 → T032; `vendor-errors.ts` T021 → T032; `index.ts` and `conversation-client.ts` T021 → T034; `server.ts` (BFF) T022 → T029; `generate-pack.ts` T011 → T017; `assistant-start.test.ts` T010 → T035; `S/implementation-notes.md` T001 → T002 → later notes.

### Parallel opportunities

- Phase 2 tests: T003 and T004 together.
- Phase 3 tests: T007, T008, T009, T010 together.
- Phase 4 tests: T016 alone (two files).
- Phase 5 tests: T018, T019, T020 together.
- Phase 6 tests: T023, T024, T025 together.
- Phase 7 and Phase 9 test tasks (T028, T033) can be written alongside Phase 8's T030 and T031 once US1 is done; their build tasks follow the same-file order above.

### Parallel example: Phase 5 tests

```text
Task: "T018 failing connector tests in tests/unit/assistant-connector.test.ts and tests/contract/assistant-reply-reader.test.ts"
Task: "T019 failing ask tests in tests/integration/assistant-ask.test.ts and tests/integration/assistant-performance.test.ts"
Task: "T020 failing AI query entry tests in tests/integration/assistant-ai-query-entry.test.ts"
```

## Implementation strategy

### MVP first

1. Phases 1 and 2.
2. Phase 3 (mock and seed) and Phase 4 (answer key): the connector cannot be proven without them (CF-17).
3. Phase 5 (Story 1), then Phase 6 (Story 2). **Stop and validate**: the MVP is Stories 1 and 2 together, because FR-004 forbids an answer reaching a caller before the hub's source check; Story 1 alone is not shipped. 200 of 200 asks match the key.
4. Each later story adds to it: Story 3 (AI controls), Story 6 (faults), Story 7 (modes and boundary).

### Expected open results at implement (from `test-strategy.md` and the plan)

- Spectral lint is **not run** unless already installed (T001); T037 hands it to the tech lead with a G5 deadline, and P5 is not marked passed.
- T-OBO-01, T-SBX-00, T-SBX-01, T-WRT-03 and the sandbox permission pack are a person's, after OI-01, OI-02 and OI-05 close (T037); an agent does not run them.
- NFR-PERF-05 is **[Proposed]**; T-PERF-01 is simulated early warning; real timing is F-036.
- The permission pack in simulated mode is early warning (CF-21); evidence comes from the sandbox run.
- The run stops after T022 for the coordinator's mid-build review (TF1 item 9) and resumes on a written go-ahead.
- If the pack base version or a test user's `hubUserId` differs from the plan (T002), T002 records the replacement by DEC-F019-01 and A-13; a missing F-002, F-008 or F-043 export stops the run.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` | changed at plan (G2 note; PF1; PF2), re-approved at G3 | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/plan.md` | G3-approved | `c208ad21735d` |
| `specs/019-assistant-connector-and-ai/data-model.md` | G3-approved | `f6b9c6df9588` |
| `specs/019-assistant-connector-and-ai/quickstart.md` | G3-approved | `4bbf24c9b78f` |
| `specs/019-assistant-connector-and-ai/research.md` | G3-approved | `544086049a12` |
| `specs/019-assistant-connector-and-ai/threat-model.md` | G3-approved | `1ad25fd4b19c` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml` | 1.1.0, G3-approved | `22444b03d774` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml` | 1.1.0, G3-approved | `1433c853b74f` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-port.md` | G3-approved | `f8200820f4e2` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-seed.schema.json` | G3-approved | `d9267f91c03a` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-answer-key.schema.json` | G3-approved | `c6d877544afa` |
| `specs/019-assistant-connector-and-ai/test-strategy.md` | G3 | `a6d5fe2e7916` |
| `specs/019-assistant-connector-and-ai/architecture/change-requests.md` | G3 | `a528ee34e31a` |
| `governance/approvals/019-assistant-connector-and-ai/G3.yaml` | 2026-12-05 (conditions applied) | not hashed |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | 2.7.0 | `c7ec60700667` |
| `specs/007-document-store-connector/tasks.md` (format pattern) | F-007 | `610b6a5f47ed` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `specs/019-assistant-connector-and-ai/review/tasks-feedback-1.md` | Decision TF1, 2026-12-05 | `7cb7b98e89b3` |
| `specs/019-assistant-connector-and-ai/reviews/tasks-review.md` | 2026-12-05 | `4de19cfe3254` |
| `data/synthetic/generated/seeded-hub-users.json` (U5, U6) | pack 2.5.0 | `28786b99557d` |
| `connectors/shared/circuit-breaker.ts` (clock seam) | F-002 | `1f37700385b9` |
