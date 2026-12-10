# Tasks: Migration, Import and Knowledge Capture

**Input**: Design documents under `specs/033-migration-import-and-knowledge/`: `spec.md`, `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `test-strategy.md`, `threat-model.md`, `nfr-verification-plan.md`, `privacy-assessment.md`, `ring-fencing-residency.md`, `cost-model.md`, `connector-specifications/CON-06.md` and `CON-07.md`, `mock-specifications/notes-mock.md` and `workbooks-mock.md`, `contracts/` (three OpenAPI files, three JSON schemas, `notes-workbooks-ports.md`, `migration-screens-ui.md`), `architecture/ADR-F033-01` to `ADR-F033-07` and `architecture/change-requests.md` (CR-F033-01 to CR-F033-07).

**Prerequisites**: G3 valid (**Observed** 2026-12-10: `check_gate.py --feature F-033 --gate G3` printed `GATE CHECK PASSED`; waiver WVR-001 in force). The G3 approval (`governance/approvals/033-migration-import-and-knowledge/G3.yaml`) carries items to this stage; they are T001 and T002.

**Tests**: Included. Every FR and NFR gets a failing test before its code (P10, `test-strategy.md`). Each test asserts what a caller observes: a response, a refusal with its status and code, a value, or what a mock holds or received. All tests run in simulated mode, with no tenant and no internet. Test IDs (`TS-nn`) are the ones in `test-strategy.md`; each test file's `describe` title starts with its TS id. **Every test that checks seeded records or migration rows takes its expected results from the answer key, counts the answer-key cases it ran, and fails when that count is 0** (`test-strategy.md` header). Each test task must be seen failing first. The first failing run (command and failure seen) goes in the "First failing run" table of `S/implementation-notes.md`. If a test passes on its first run because an earlier task built the code it checks, the implementer records which task built it, then shows the test failing against a stub or a revert before going on.

**Labels**: **Source** (spec or plan ID), **Decision** (a person's, dated), **Proposal**, **Assumption**, **Observed** (checked in this checkout on 2026-12-10).

## Format: `- [ ] T### [P?] [US#?] [IDs] Description — files (test: ID)`

- **[P]**: can run in parallel (different files, no unfinished dependency).
- **[US#]**: the user story the task serves (user-story phases only).
- **[IDs]**: requirement ids from `spec.md` (`FR-`, `NFR-`, `SC-`), acceptance scenarios (`US1-s4` = Story 1 scenario 4) and the change request the task carries.
- One task per commit, message `T### [FR-###] short summary` (AGENTS.md). Tick the box in the commit that completes the task. `tasks.md` is changed only by ticking boxes; anything else goes in `S/implementation-notes.md`.
- Paths are relative to the repository root; `S/` means `specs/033-migration-import-and-knowledge/`. Test files start with the area name (`migration-`, `onenote-`, `workbooks-`, `notes-workbooks-`, `export-`, `knowledge-`).
- **One change request per task** (`S/architecture/change-requests.md`): no task carries more than one of CR-F033-01 to CR-F033-07. Each task that carries one names it. The coordinator G3 approval under DLG-001 is the decision to build CR-F033-01, 03, 04, 06 and 07, CR-F033-02 parts A to D, and CR-F033-05 as a per-route limit following CR-F016-05. CR-F033-02 part E narrows a security control, which is not delegated: it is built as written because it is the most restrictive interim, and the security lead confirms it at the code gate. CR-F033-05 is also listed for the security lead at the code gate. The CR and ADR files keep their Proposed status until a person records them; no task edits them.
- **No task writes a human-owned file**: nothing under `governance/`, `.github/`, `prompts/`, `policy/`, `.claude/`, and not `AGENTS.md`, `CLAUDE.md`, `.dependency-cruiser.cjs`, `.spectral.yaml`, `.gitleaks.toml` or `.specify/memory/constitution.md`. Where the feature needs a change there (the permission register entries of OI-01, contract lint, a dependency-cruiser rule), T104 writes a note in `S/sandbox-handoff.md` for a person. F-033 needs no CI workflow; if one turns out to be needed it is written under `pipeline/proposed/` and listed in the hand-off.
- **Stale approvals** (AGENTS.md "Stale approvals during implement and converge"): no task changes `S/spec.md`, so G2 never goes STALE. T002 changes the G3 plan documents `S/research.md`, `S/data-model.md`, `S/threat-model.md`, `S/plan.md` and `S/contracts/notes-workbooks-ports.md`, because the G3 approval carries items for them; the gate check will then report G3 STALE for those documents only, and a person re-approves them at G5. Any other STALE result is a stop.
- **Approved contracts**: a task may fix only a syntax or schema error that stops a contract file parsing. Any change to an operation, field or response of an approved contract is a stop: record it in `S/implementation-notes.md`, write a G01 stop note and stop that task.
- **Scope strings**: no task writes a Graph scope string in code while the permission register has no entry (OI-01; `check_graph_scopes.py`). Connector code reads the scope name from a setting that is empty in the repository.
- **Never**: no connector set to `live`, no sign-in to a client tenant, no deploy, no real data (AGENTS.md).

## Choices this task list takes (most restrictive option)

- **Assumption A-T1** (pattern of F-017 A-T3): the first build task for each connector (T038, T061) adds a `health()` stub that always returns `unavailable`, so the port type-checks. The retry, time limit, breaker, limiter, data class filter, modes and diagnostics are added by T092 and T093, whose tests (T088 to T090) fail first against the stub.
- **Assumption A-T2** (pattern of F-017 A-T4): T038 also stubs `writeListTable` of `WorkbooksPort`, refusing `unavailable` with no request sent, so Phase 5 type-checks. A stub never reports success, so it can never hide a missing build. T072 replaces it.
- **Assumption A-T3**: the BFF skeleton (T015) registers the 24 operations with the handler `not_implemented` (HTTP 501) behind the four enable switches. A door that answers 501 is never counted as built; T095 fails while any door still answers 501.
- **Decision (G3 approval, Q5)**: option A for Q5 was given by the product owner to the coordinator on 10 Dec 2026; the owner records it at the code gate. It is not yet a recorded final decision. The export carries only `general` and `general-personal` columns and rows. Tasks build and test option A. Where `spec.md` still says "interim", the answer key and the tests follow option A (plan-review pass 2, Worth fixing 4); T002 records this.
- **Held parts (DEC-F033-01, DEC-F033-02)**: F-020 (AI capture) and F-022 (issues) are not merged. FR-022, FR-023, the AI part of FR-025, FR-055, SC-013 and TS-40 are **held**. **Decision at G4**: the build starts now with the AI part held (DEC-F033-01), as the plan allows; F-033 merges only after F-020 has merged; the held AI part is wired in the round after F-020 lands. Tasks that wait for F-020: T082 (its skipped TS-40 suite is run) and the binding of the `ProposalSource` seam built by T085; the AI wording of T066 and T083 stays `ai_unavailable` until then. Every other task is built now. T082 writes TS-40 as a skipped test with its reason; T085 builds the `ProposalSource` seam, which answers `ai_unavailable` until F-020's path is bound. No task marks a held requirement done, and no task builds an AI service, model or agent. Issue and state-of-play proposals answer 409 `not_available_yet` (TS-18).
- **Task count against the cost model**: `S/cost-model.md` estimates "≤ 40 tasks" for the build (F-017 precedent). This list has 107 tasks because the feature adds 24 BFF operations, two connectors, two mocks, ten screens and seven change requests. This is a cost question for the cost owner, which DLG-001 does not delegate. It is an **open item for the product owner** (listed in the pack); no task is cut. T106 records the real count. No task edits `S/cost-model.md`.
- **Workbook staging size** (G3 approval, carried): the 2,000-row workbook stage is sized in T041 and stated in `S/research.md` R-13 by T002 as about 34 change sets in one request, written in parts of at most 17 change sets; T035 case (c) proves the 2,000-row case against the 3-second page budget.

## Story order and why it differs from priority order

Stories 1, 2 and 6 are P1; Stories 3, 4, 5 and 7 are P2; Story 8 is P3. The phases follow the build dependency, as in F-017:

1. Setup and foundations (Phases 1 and 2): contract parse, change requests to F-005 and F-006, body limits, the BFF skeleton with its switches.
2. Pack, answer key, seeds (US7 and US6 data, Phase 3). The answer key is written before the items it describes.
3. Both mocks (US6, Phase 4). CF-17: a connector cannot be built or proven until its mock exists.
4. Migration stage and check (US1, Phase 5, the MVP) with the CON-07 read path.
5. Review, load, reconcile, sign-off (US2, Phase 6).
6. OneNote import (US3, Phase 7) with the CON-06 read path.
7. Excel export and refresh (US4, Phase 8) with the CON-07 write path.
8. Knowledge sessions (US5, Phase 9), AI part held.
9. Connector framework rules and fault modes (US8, Phase 10).
10. Cross-cutting proofs and closing tasks (Phase 11).

Tests come before code in every phase. **Coordinator review point**: after T032 (Phase 4 checkpoint): pack, answer key, seeds and both mocks are done and no connector or migration code exists yet.

## Required task types (preset addendum)

| Type | Where | Note |
|---|---|---|
| Contract files and contract tests before code | T001, T034, T056, T067, T088 | T001 parses all contract files first (TS-01; plan P5 is Open until it passes). **Contract lint (Spectral) is not run**: `.spectral.yaml` is human-owned; T104 lists it for a person |
| Unit tests, then the code | every phase | Each test task sits before the build tasks it proves, under "Tests first" in its phase |
| Access tests: grant and refusal for each rule; new surfaces in the ring-fence probe | T004, T006, T037, T059, T068, T078, T079, T096 | Steward-only doors, session participant, export rights, owner-only notebooks, canary sweep over every F-033 read door and every exported workbook |
| Mock service and its seed before the connector | Phases 3 and 4 (T016 to T032), then Phases 5 and 7 | `mocks/onenote-notes/` and `mocks/excel-workbooks/` are never mixed with connector code (T028) |
| Connector work in simulated mode: specification, mapping, contract tests, five fault modes, data-class filter | T034, T056, T067, T088, T089, T092, T093, T103 | |
| Note of what a person must run in sandbox mode | T091, T104 | Parity (SIM-MCK-09, IT-115), the [Confirm] facts of research R-12, OI-01, OI-03, OI-F017-03, OI-F033-03, OI-F033-05, contract lint |
| Accessibility | T047, T060, T071, T083, T097 | WCAG 2.1 AA on UI-01 to UI-10 in each state (TS-37) |
| Observability: request id, logs, audit | T046, T052, T090, T094 | One request id from web app to mock log; payload-free diagnostics; access and change log entries. Metrics and alerts are F-011's and F-036's |
| Security: threat-model controls and scans | T028, T059, T081, T101, T102 | Every threat row of `S/threat-model.md` mapped to a passing test in T101; secret scan run or reported `not run` |
| Residency check | T089, T102 | `*_PROCESSING_LOCATION` must be `Australia` (TS-35); `check_residency.py` runs; SYS-005 and SYS-022 locations are placeholders (OI-03) |
| Performance test for each budget the plan names | T029 (5-minute start), T035 (2,000-row stage), T100 (`test:perf:migration`) | Headroom against a real request limit is F-036's (CF-07 row); recorded, never marked passed |
| Infrastructure code | Not applicable | No new Azure resource and no `infra/` change (plan P4); nothing is deployed |
| Documents and diagrams | T002, T103, T105, T106 | Plan carry-ins, architecture §21 check, connector `SPEC.md`, quickstart run, implementation notes |

---

## Phase 1: Setup (G3 carry-ins and baseline)

**Purpose**: Parse the contracts, apply the items the G3 approval carries, and record the base values the build rests on.

- [X] T001 [FR-043, FR-034, US8-s11, SIM-CON-01, SIM-CON-02, SIM-CON-03, SIM-CON-08, SIM-MCK-01] **Contract parse first** (TS-01; plan P5 is Open). Write `tests/contract/migration-contract-files.test.ts`, which:
  - loads `S/contracts/migration-bff.openapi.yaml`, `S/contracts/onenote-graph.openapi.yaml` and `S/contracts/excel-graph.openapi.yaml` through F-002's `loadOpenApiContract`;
  - resolves every cross-file `$ref` into F-006, F-013 and F-014 contracts, and reports F-013's convention test with 0 findings;
  - asserts the BFF file holds exactly the 24 operation ids `listMappingTemplates`, `listMigrationBatches`, `startMigrationBatch`, `getMigrationBatch`, `listMigrationRows`, `checkMigrationBatch`, `actOnMigrationRow`, `loadMigrationBatch`, `getConflictReport`, `getReconciliationReport`, `signOffMigrationBatch`, `listOwnNotebooks`, `importOneNotePages`, `listKnowledgeSessions`, `createKnowledgeSession`, `getKnowledgeSession`, `changeSessionStep`, `attachSessionDocument`, `listSessionProposals`, `requestSessionProposals`, `decideSessionProposal`, `listExportableLists`, `exportListToExcel`, `refreshListWorkbook`;
  - asserts every object schema in the BFF file sets `additionalProperties: false`;
  - compiles `S/contracts/notes-seed.schema.json`, `S/contracts/workbooks-seed.schema.json` and `S/contracts/migration-answer-key.schema.json` with Ajv 2020 (`ajv` 8.17.1);
  - asserts `S/contracts/notes-workbooks-ports.md` and `S/contracts/migration-screens-ui.md` name only operations the three OpenAPI files hold.

  Fix only a syntax or schema error that stops a contract file parsing, and list each fix in the notes. Any change to an operation, field or response of an approved contract is a stop (see Format). Create `S/implementation-notes.md` with a "Contract parse" section holding the result and the line "Spectral lint: not run (G5)". Do no other work until this test passes. Files: `tests/contract/migration-contract-files.test.ts`, `S/contracts/*` (parse fixes only), `S/implementation-notes.md` (test: TS-01; zero errors; 24 operation ids match; 0 open objects).
- [X] T002 [FR-003, FR-013, FR-030, FR-034, SC-007] **G3 approval carried items**, with no change to `S/spec.md` and no change to any contract file. Read `S/reviews/plan-review.md` and `S/review/plan-feedback-1.md`, then:
  - `S/research.md` R-13: state that the 2,000-row workbook stage is about 34 change sets in one request if sized as the 1,000-row CSV (≤ 17), and that T041 writes it in parts of at most 17 change sets; state the expected result of TS-06's 2,000-row case (accepted within the plan's 3-second page budget).
  - `S/contracts/notes-workbooks-ports.md` `readTable` rule: add the sentence "the BFF maps `bad_data` `too_large` from this door to HTTP 400, so TS-06 has one expected status". This is a ports document, not an approved OpenAPI operation; if it conflicts with the BFF contract, record it in the notes and stop.
  - `S/threat-model.md` T-05: write "1,000 rows (CSV)" and add "2,000 rows (workbook)".
  - `S/data-model.md` §1.2: list the exact `MatchResult.reason` values and the `notImported` reasons in §2.2 so the contract, data model and tests spell them the same way (plan-review Worth fixing 1: `same-organisation-name`, `no-text-found`, extra fields). Where a contract file differs, list the difference under "Pending contract changes (re-approve at G5)" in the notes; do not edit the contract.
  - `S/plan.md` and `S/data-model.md`: add the F-014 note (F-014 already holds `source` and `verified`, so FR-013 needs no F-014 change; plan-review Worth fixing 3) and the SC-007 key rule (Q5 option A is final; the answer key's `exports[]` follows option A; Worth fixing 4).
  - `S/implementation-notes.md`: add "Pending contract changes (re-approve at G5)" with the missing 403 and 400 responses (Worth fixing 7), if any operation lacks them.

  Change nothing else. Files: `S/research.md`, `S/contracts/notes-workbooks-ports.md`, `S/threat-model.md`, `S/data-model.md`, `S/plan.md`, `S/implementation-notes.md` (test: `shasum -a 256 S/spec.md` still starts `92cc668ae574`; the check `check_gate.py --feature F-033 --gate G3` reports STALE only for the plan documents this task changes and G2 passes; `check_traceability.py --feature F-033 --stage tasks` still passes).
- [ ] T003 [FR-053, FR-047, NFR-004] **Base values and baseline.** Re-read, without copying values from the plan:
  - `packVersion` in `data/synthetic/config/pack.json` on the base branch (**Observed** 2.17.0 today, giving 2.18.0 as the next minor). If another feature has merged a higher version first, take the next minor and record it. Run this read again immediately before T025 and use that value.
  - the number of files in `data/synthetic/seeds/`, and the contents of `data/synthetic/seeds/sys-005.json` and `sys-022.json` (the access plants and fault fixtures; **Observed** one access plant each naming `MOCK-TEST-PERSONA`, and the workbook plant classed `sensitive`).
  - the number of seeded hub users in `data/synthetic/generated/seeded-hub-users.json`, and which hold `data_steward`, `se_lead`, `engager`.
  - the current numbers of the next free records-mock rules (`RS-xx`) and of the next free `mocks/` ports (3449 and 3450 are proposed).

  Add these values to `S/implementation-notes.md`, together with: the decisions the build uses (DEC-F033-01 to DEC-F033-17, Q5 option A final), Assumptions A-T1 to A-T3, a "First failing run" table with one row per test task, and an empty "How to read this change" section (T106 fills it). Then run `npm ci`, `npm run build` and `npm test` before any code change and write down the baseline test count. Confirm that `package.json` adds no dependency (ADR-F033-04). If a command fails, stop and write a G01 stop note. Files: `S/implementation-notes.md` (test: the notes hold each value; `npm ci`, `npm run build` and `npm test` exit 0).

---

## Phase 2: Foundational (blocks every story)

**Purpose**: Change requests to F-005 and F-006, body limits, settings, and the BFF skeleton with its four switches, under test.

### Tests first

- [X] T004 [P] [FR-010, FR-029, FR-031, FS-ACC-01, FS-ACC-02, US1-s13] Write the failing access-rule tests (TS-24), over every role of FS 2.2: condition `migration` allows `create`, `edit`, `approve` on batches and rows for `data_steward` only; session create is allowed for `data_steward` and `se_lead`; spot-check for `data_steward` only; a proposal `edit` is allowed only when the record fact `participant` equals the user; an engager's export is refused without an own saved view; hub administrator and support admin export is refused; owner, S&E lead, approver, steward, executive and compliance reviewer export is allowed. Files: `tests/unit/migration-access-rules.test.ts` (test: TS-24; fails because the conditions do not exist).
- [X] T005 [P] [FR-003, FR-024, FR-027, US2-s2] Write the failing record-table tests (TS-31): CON-08 create, read, update and list of the extended migration batch, migration row and knowledge session tables and the new session proposal table in simulated mode, each with the five fault modes (down, slow, throttled, bad data, duplicate); the records mock refuses a proposal decision write from a user who is not the session's participant; a batch or row written in one scope is not readable from another. Files: `tests/contract/migration-record-tables.test.ts` (test: TS-31; fails because the schemas and rules do not exist).
- [X] T006 [P] [FR-001, FR-030, FR-033, FR-005] Write the failing setting and surface tests: `migration.mappingTemplates` accepts at most 10 templates with at most 60 columns each and refuses a template that maps a prohibited column; `exports.workbookFolder` accepts 1 to 100 characters and refuses `/`, `\` and `..`; both are changeable by hub administrator only; every surface F-033 adds (Migration review, rows, conflict report, reconciliation, sessions, proposals, export, refresh, OneNote import) is in the ring-fencing surface list with `builtBy: "F-033"` and has a probe door id. Files: `tests/unit/migration-settings.test.ts`, `tests/security/migration-surfaces.test.ts` (test: TS-03 surface part; fails until T012 and T013).
- [X] T007 [P] [FR-003, US1-s1] Write the failing body-limit tests (CR-F033-05): the route table gives `startMigrationBatch` 2,100,000 characters and `attachSessionDocument` 210,000; 2,100,001 and 210,001 characters answer 413 `payload_too_large` and the handler is never called; every other route keeps its earlier limit. Files: `tests/unit/migration-body-limits.test.ts` (test: TS-05 and TS-17 413 parts; fails because the entries do not exist).
- [X] T008 [P] [FR-010, NFR-001] Write the failing switch tests (TS-02 switch part): with each of `MIGRATION_ENABLED`, `ONENOTE_IMPORT_ENABLED`, `KNOWLEDGE_SESSIONS_ENABLED` and `EXPORTS_ENABLED` set to `false`, every door of that area answers 403 `NotAllowed` and writes an access-log entry, while the other three areas' doors do not answer 403 for that reason; with all four `true` (local and test) no door answers 403 for that reason. Files: `tests/system/migration-switches.test.ts` (test: TS-02 switch part; fails because the switches do not exist).

### Build

- [X] T009 [FR-003, FR-024, FR-027, CR-F033-01] **CR-F033-01 parts A to D**: extend `packages/canonical-model/schemas/migration-batch.schema.json`, `migration-row.schema.json` and `knowledge-session.schema.json` with the fields of data-model §1.1, §1.2 and §3.1 (enums for `source`, `status`, `outcome`, `reason`; limits as stated); add `packages/canonical-model/schemas/session-proposal.schema.json` (`srih_sessionproposal`, `proposedValues` marked `x-secured` opinion); update `types.ts` and the CON-08 table map; raise the canonical-model minor version. Additive only. Files: `packages/canonical-model/schemas/*`, `packages/canonical-model/types.ts`, the CON-08 table map module (test: TS-31 schema parts pass).
- [X] T010 [FR-010, FR-029, CR-F033-01] **CR-F033-01 part E**: records-mock rules (next free `RS-xx` from T003) so a batch or row is readable and writable only in the caller's scope and a proposal `decide` write is allowed only for the session's participant; update the mock's `SPEC.md`. Files: `mocks/record-store/record-rules.ts`, `mocks/record-store/SPEC.md` (test: TS-31 passes).
- [X] T011 [FR-010, FR-029, FR-031, CR-F033-02] **CR-F033-02 parts A, B, C and E**: grant conditions `migration`, `knowledge-session` (create; `spot-check` as `approve`) and `session-participant`; the engager `export` condition narrows from "own records" to "own saved view" (no saved view exists until F-027, so every engager export is refused and logged). Files: `packages/access-model/role-rights.ts`, `packages/access-model/vocabulary.ts`, `packages/access-model/decide-action.ts` (test: TS-24 passes; the earlier access-model suites still pass).
- [X] T012 [P] [FR-001, FR-033, CR-F033-02] **CR-F033-02 part D**: setting validators `migration.mappingTemplates` and `exports.workbookFolder` (default `SRIH exports`), hub administrator only; ship the four default templates of data-model §1.3 as the setting's default value. Files: the settings validator module, following the pattern of `services/bff/src/relationships/relationship-settings.ts` and `services/bff/src/access/access-settings-reader.ts` (test: `migration-settings.test.ts` passes).
- [X] T013 [P] [FR-005, FR-030, CR-F033-02] **CR-F033-02 part F**: add the table names to the vocabulary; register the ring-fencing surfaces with `builtBy: "F-033"`; add the probe door ids for the read doors (batches, rows, conflicts, reconciliation, sessions, proposals, notebooks). Files: `tests/security/ring-fencing-surfaces.ts`, `mocks/ring-fence-probe/door-registry.ts` (test: `migration-surfaces.test.ts` passes).
- [X] T014 [FR-003, CR-F033-05] **CR-F033-05**: add the two per-route body limits (2,100,000 and 210,000 characters) to `BODY_ROUTES`; over the limit answers 413 `payload_too_large` and nothing is read. Files: `services/bff/src/server.ts` (test: `migration-body-limits.test.ts` passes).
- [X] T015 [FR-010, NFR-001] **BFF skeleton and switches** (A-T3): create `services/bff/src/migration/routes.ts`, `onenote/routes.ts`, `knowledge/routes.ts` and `exports/routes.ts` registering the 24 operations of `S/contracts/migration-bff.openapi.yaml`; read the four enable switches at start (default `true` in local and test; P16); an area with its switch `false` refuses every door 403 `NotAllowed` and logs it; every handler answers 501 `not_implemented`. Add the four settings to the environment settings files. Run `npm run generate:api-types` after adding the contract to the script (`package.json` is not human-owned) so `apps/web/src/features/migration/migration-types.ts` exists. Files: `services/bff/src/{migration,onenote,knowledge,exports}/routes.ts`, `services/bff/src/server.ts`, `package.json`, `apps/web/src/features/migration/migration-types.ts` (test: `migration-switches.test.ts` passes).

**Checkpoint**: access rules, tables, limits and switches are in place; no door does real work yet.

---

## Phase 3: User Story 7 and Story 6 data — pack, answer key and seeds (Priority: P2 and P1)

**Goal**: The pack gains content types 14 (spreadsheets), 17 to 20, the migration answer key and both seeds, at pack 2.18.0, with every seed re-derived.

**Independent Test**: For each seeded item and migration row, look up its answer-key entry; run the seed, safety, count and version tests; start the existing mocks against the re-derived seeds.

### Tests first

- [X] T016 [P] [US7] [FR-054, FR-055, SYN-KEY-02, SYN-KEY-03, SYN-KEY-04, SYN-KEY-06, SYN-SEED-06, US7-s1, US7-s2, US7-s3, US7-s4, US7-s5, US7-s6, SC-012] Write the failing answer-key tests (TS-28 coverage part): every seeded notes and workbooks item has an entry naming its backend (SYS-005 or SYS-022), its notebook or workbook, its owner and the expected result of every connector test that uses it; every migration row has `outcome`, `reason`, `mergeTarget`, `expectUnverified` and `conflictLines`; every batch has expected `ReconciliationReport` counts; every page and the transcript has `extractions[]`; every plant, fault fixture and injection trap has its entry; the key validates against `S/contracts/migration-answer-key.schema.json`; coverage is 100% against the test list; the key is imported by no hub or mock module (an import-graph check) except the assistant-mock seed build; the case count is greater than 0. Files: `tests/unit/migration-answer-key.test.ts` (test: TS-28 coverage; fails because the key does not exist).
- [X] T017 [P] [US6] [FR-047, FR-048, FR-049, FR-050, SYN-SEED-01, SYN-SEED-02, SYN-SEED-03, SYN-SEED-04, SYN-SEED-05, SYN-TIM-01, SYN-CHK-19, NFR-INT-08, SIM-MCK-10, US6-s4, US6-s5, US6-s6, US6-s7, US6-s9, SC-011] Write the failing seed tests (TS-28 seed part): both seeds are built by script and record `packVersion` 2.18.0 and `marker`; every item has scope, sensitivity, responsible person, permitted viewers and location; every class is within SYS-005 (`general`, `sensitive`, `opinion`) and SYS-022 (`general`, `general-personal`), checking every item and failing on any exception; only pack items plus 2 fault fixtures per mock; dates are offsets from T; a seed of another version makes the mock refuse to start; content types 17, 18, 19 and 20 are present; the access plants name seeded hub users and no `MOCK-` persona; the old `sensitive` workbook plant is gone. Files: `tests/unit/notes-workbooks-seeds.test.ts` (test: TS-28 seed part; fails because the seeds are at 2.17.0 and hold the old plants).
- [X] T018 [P] [US6] [FR-051, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09, SYN-CHK-16, NFR-SEC-D07, US6-s19, SIM-DAT-01, SIM-DAT-02, SIM-DAT-03, SIM-DAT-09, SIM-DAT-10] Write the failing pack-safety tests (TS-29): every page, row, workbook and transcript exists in both its real-interface form and its seed form with the same content and expected result; the real-interface forms validate against `onenote-graph.openapi.yaml` and `excel-graph.openapi.yaml`; every email uses one of the two simulation domains; no government, financial or health identifier is found; every item carries the `SIMULATED DATA` marker; every person named is in the pack's cast; screening is recorded as "test list only". Files: `tests/unit/migration-pack-safety.test.ts` (test: TS-29; fails because the items do not exist).
- [X] T019 [P] [US6] [FR-052, SYN-CHK-08, SIM-DAT-07, SIM-DAT-08, NFR-DAT-07, US2-s10, US6-s15, US6-s16, US6-s20, SC-011] Write the failing required-count tests (TS-30): produced counts are at least the Local required counts (each SYN 9.5 kind at least 1; each of content types 17 to 20 at least 1; at least 1 unverified migrated record at T; two notebooks over 18 months before T with all three note-quality levels; at least 1 injection-trap page; at least 1 transcript trap; the spreadsheet side of every "ARIA and spreadsheet disagree" plant; at least 1 type-14 spreadsheet; at least 1 earlier export workbook); the pilot counts 40, 55, 30, 20 and 14 are recorded in the required-counts table; the ARIA files and the S&E master spreadsheet are absent from the hub records seed; the transcript is in no mock seed. Files: `tests/unit/migration-pack-counts.test.ts` (test: TS-30; fails because the counts and table do not exist).
- [X] T020 [P] [US6] [FR-053, SYN-VER-01, SYN-CHK-15, SIM-MCK-14, US6-s17, SC-010] Write the failing version tests (TS-33): every seed in `data/synthetic/seeds/` records the new pack version (the value T003 recorded: the next minor of the base version) and was re-derived by script; every existing mock's start-up test and every earlier feature suite passes against the re-derived seeds. Files: `tests/system/pack-version-migration.test.ts` (test: TS-33; fails because every seed records 2.17.0).

### Build

- [X] T021 [US7] [FR-054, US7-s1, US7-s2, US7-s3, US7-s4, US7-s5, US7-s6] **Answer key first** (written before the items it describes; `S/data-model.md` §7): write `data/synthetic/migration-answer-key.ts` and generate `data/synthetic/answer-key/migration-answer-key.json` from the definitions of expected results for the notes and workbooks seed items, ARIA and spreadsheet rows, batches, extractions, plants and exports (the `exports[]` entries follow Q5 option A: only `general` and `general-personal` columns and rows). The key is read by tests, reviewers and the assistant-mock seed build only. Files: `data/synthetic/migration-answer-key.ts`, `data/synthetic/answer-key/migration-answer-key.json` (test: T016 passes once T022 and T023 add the items).
- [X] T022 [US6] [FR-047, FR-048, FR-049, FR-050, FR-051, CR-F033-06] **CR-F033-06 part A**: `PackItem.kind` gains `notes-page`, `workbook`, `aria-row` and `session-transcript`; write `data/synthetic/notes-items.ts` (content type 17: two engagers' notebooks over 18 months, uneven, three quality levels, at least one injection trap, access plants) and `data/synthetic/workbook-items.ts` (content type 18 S&E master spreadsheet with comments and colour coding holding the spreadsheet side of every disagree plant; content type 14 spreadsheets; one earlier export workbook; access plants). Every item carries scope, sensitivity, responsible person, permitted viewers and the `SIMULATED DATA` marker, in both forms. Files: `data/synthetic/types.ts`, `data/synthetic/notes-items.ts`, `data/synthetic/workbook-items.ts`, `data/synthetic/generate-pack.ts` (test: T017 and T018 notes and workbook parts pass).
- [X] T023 [US6] [FR-050, FR-051, FR-052, CR-F033-06] **CR-F033-06 part D**: write `data/synthetic/migration-items.ts`: ARIA extract CSV files (organisations, people, history; content type 19: old, incomplete, duplicated, with the SYN 9.5 defects: duplicate people, leavers, disagreements, missing or misspelt organisations, and unmapped and prohibited-looking columns) and the scripted session transcript (content type 20, with one injection trap). Written under `data/synthetic/generated/migration/`; never into the records seed and never into a mock seed. Files: `data/synthetic/migration-items.ts`, `data/synthetic/generate-pack.ts` (test: T016, T018, T019 file parts pass).
- [X] T024 [US6] [FR-047, FR-048, FR-049, CR-F033-06] **CR-F033-06 parts B and C**: add the `seed-routing.json` rules for CON-06 and CON-07; add the `derive-seeds.ts` branches for SYS-005 and SYS-022 (Graph real-interface forms, dates as offsets, pack version, marker); replace the access plants in `test-plants.ts` so they name seeded hub users (one who may see, one who may not), and replace the `sensitive` workbook plant with a `general-personal` one; add the 2 fault fixtures per mock. Files: `data/synthetic/config/seed-routing.json`, `data/synthetic/derive-seeds.ts`, `data/synthetic/test-plants.ts`, `data/synthetic/fault-fixtures.ts`, `data/synthetic/config/local-generation-plan.json` (test: T017 passes).
- [ ] T025 [US6] [FR-052, FR-053, FR-054, FR-055, CR-F033-06] **CR-F033-06 parts E, F and G**: add at least one migrated person and organisation with `verified: false` and `source: "aria-extract"` to the records seed at T; write the Local and Pilot required counts into `data/synthetic/reconciliation/local-required-values.json`; re-read the base `packVersion` (T003) and raise `pack.json` to the next minor (2.18.0 from 2.17.0); run `npm run generate`, `npm run validate`, `npm run reconcile` so every seed in `data/synthetic/seeds/` is re-derived; run every existing mock's start-up test. FR-055 (the assistant-mock seed rebuilt from the key) is **held** with F-020 (DEC-F033-01); the key already holds the `extractions[]` it will need. Files: `data/synthetic/config/pack.json`, `data/synthetic/hub-records.ts`, `data/synthetic/reconciliation/local-required-values.json`, `data/synthetic/seeds/*.json` (test: T016 to T020 pass; `npm test` passes on the new version).

**Checkpoint**: the pack, answer key and seeds are complete at the new version; every earlier suite still passes.

---

## Phase 4: User Story 6 — notes and workbooks mocks (Priority: P1)

**Goal**: Two mocks that behave like OneNote and Excel for the operations used, seeded from the pack, with access rules, fault modes, request log, reset and a description.

**Independent Test**: Start all mocks with one command and no network; run the access plants as their seeded users; switch on each fault mode; reset.

### Tests first

- [x] T026 [P] [US6] [FR-044, FR-045, SIM-MCK-04, SIM-MCK-05, SIM-MCK-16, SIM-M365-01, SIM-M365-02, SIM-M365-04, US6-s2, US6-s3, US6-s8, US6-s12, SC-006] Write the failing notes-mock tests (rules ON-01 to ON-06): the mock answers `listNotebooks`, `listSections`, `listPages`, `getPage`, `getPageContent` at the Graph addresses, with the contract's field names, paging (`@odata.nextLink`) and error body; a call without the mock key or with a real-identity-shaped token answers 401; the owner gets a page and a non-owner gets 404 with the same body as a missing id; the access-plant user gets the plant and the other seeded user gets nothing by every route; each of the five fault modes (down, slow with a 10-second delay under fake timers, throttled HTTP 429 with `Retry-After`, bad data, duplicate) behaves as stated. Files: `tests/integration/notes-mock.test.ts` (test: TS-34 routes and rules, TS-15 access part; fails because the mock does not exist).
- [x] T027 [P] [US6] [FR-044, FR-045, SIM-MCK-04, SIM-MCK-05, SIM-MCK-16, SIM-M365-01, SIM-M365-02, SIM-M365-04, US6-s2, US6-s3, US6-s8, US6-s12, SC-006] Write the failing workbooks-mock tests (rules XW-01 to XW-07): the mock answers `getItemByPath`, `createWorkbookFile`, `createSession`, `closeSession`, `listTableColumns`, `listTableRows`, `clearRange`, `writeRange`, `addTable`, `renameTable` as the contract says; a user reaches only their own drive; another user's path answers 404 as a missing path does; a written table reads back with the same rows and values; the five fault modes behave as in T026; the status page shows no cell value. Files: `tests/integration/workbooks-mock.test.ts` (test: TS-34 routes and rules, TS-23 own-drive part; fails because the mock does not exist).
- [x] T028 [P] [US6] [FR-045, FR-046, FR-048, SIM-MCK-06, SIM-MCK-07, SIM-MCK-13, SIM-MCK-15, SIM-MCK-17, SIM-MCK-18, SIM-M365-03, SIM-M365-05, SIM-CON-10, NFR-INT-09, NFR-INT-10, US6-s5, US6-s7, US6-s10, US6-s11, US6-s13, US6-s14] Write the failing mock-state and security tests: reset returns each mock to its seed state and the request log is readable; the status page shows what was received without page title, text, name or cell value; seed dates re-base to the simulation's current day at start; a seed of another pack version makes the mock refuse to start; `description()` states the mock version, the interface version, the rules ON- and XW-, and what is left out including change notifications; neither mock appears in `infra/` or the deployment inventory; no product module imports either mock; mock code and connector code sit in separate folders. Files: `tests/integration/notes-workbooks-mock-state.test.ts`, `tests/security/notes-workbooks-mock-boundary.test.ts` (test: TS-34 state parts, TS-35 boundary part; fails because the mocks do not exist).
- [ ] T029 [P] [US6] [FR-046, NFR-004, SIM-MCK-14, US6-s1, SC-010] Write the failing started-system tests: with no network (the `vitest.offline` config) all mocks are ready within five minutes; the started system lists parts `onenote-notes` and `excel-workbooks` and no generic `mock-SYS-005` or `mock-SYS-022` part; both seeds are loaded at the new pack version. Files: `tests/system/notes-workbooks-started.test.ts` (test: TS-34 start part, TS-02 parts part; fails because the parts do not exist).

### Build

- [x] T030 [P] [US6] [FR-044, FR-045, FR-046, FR-048, ADR-F033-07] Build the notes mock: `mocks/onenote-notes/server.ts`, `notebook-store.ts`, `access-rules.ts` (ON-01 to ON-06, copied from the seed's owner and permitted viewers), `faults.ts`, `self-throttle.ts`, `description.ts`, `SPEC.md`; read the contract file `S/contracts/onenote-graph.openapi.yaml`; keep state during a run; require the mock key; accept only mock identity tokens; refuse a seed of another version. Files: `mocks/onenote-notes/*` (test: T026, T028 notes parts pass).
- [x] T031 [P] [US6] [FR-044, FR-045, FR-046, FR-048, ADR-F033-07] Build the workbooks mock: `mocks/excel-workbooks/server.ts`, `drive-store.ts`, `access-rules.ts` (XW-01 to XW-07), `faults.ts`, `self-throttle.ts`, `description.ts`, `SPEC.md`; read `S/contracts/excel-graph.openapi.yaml`; one drive per seeded user; same key, token and version rules as T030. Files: `mocks/excel-workbooks/*` (test: T027, T028 workbooks parts pass).
- [ ] T032 [US6] [FR-044, FR-046, NFR-004, SIM-MCK-02, CR-F033-07] **CR-F033-07**: add the parts `onenoteNotes` (port 3449) and `excelWorkbooks` (port 3450) after `outlookCalendar` in the started system; add their seeds to `SEEDS_WITH_THEIR_OWN_PART` (removing the generic parts for `sys-005` and `sys-022`); wire the gateways in `scripts/simulated-access-services.ts` once they exist (left as a typed placeholder that fails closed until T039 and T062); add `migration-bff.openapi.yaml` to `SERVED_CONTRACTS` and the two Graph files to `EXCLUDED_CONTRACTS`. Files: `tests/helpers/started-system.ts`, `scripts/simulated-access-services.ts`, `scripts/start-local.ts` (test: T029 passes).

**Checkpoint (coordinator review point)**: pack, answer key, seeds and both mocks done; no connector or migration code beyond the skeleton exists. Earlier suites still pass.

---

## Phase 5: User Story 1 — Import people, organisations and history, with checks (Priority: P1) 🎯 MVP

**Goal**: A data steward stages the ARIA extract and the S&E master spreadsheet and runs the checks; every row ends as Loaded, Merged or Rejected with a reason, and the conflict report lists every difference.

**Independent Test**: In simulated mode as a seeded data steward, stage the pack's ARIA files and read the S&E master spreadsheet from the workbooks mock; run the checks; compare every row's outcome, every conflict line and every count with the answer key.

### Tests first

- [x] T033 [P] [US1] [FR-001, FR-003, FS-DM-07, NFR-PRV-02, US1-s1, US1-s10] Write the failing CSV and template unit tests (TS-05 unit part): `csv-reader` handles quotes, doubled quotes, commas and newlines inside fields, CRLF, empty fields, and keeps `=SUM(…)` as text; a CSV of 1,001 rows is refused; the four default templates stage only mapped columns and name every other column in `discardedColumns` by name, never value; a template mapping a prohibited column is refused. Files: `tests/unit/migration-csv-reader.test.ts`, `tests/unit/migration-templates.test.ts` (test: TS-05 unit; fails because the modules do not exist).
- [x] T034 [P] [US1] [FR-002, FR-034, FR-035, FR-038, SIM-CON-06, NFR-SEC-A07, NFR-INT-08, US1-s2, US8-s12] Write the failing CON-07 read contract tests: `capabilities()` returns exactly `readTable`, `writeListTable`, `health`, `capabilities`; each mapped Graph field maps to its hub field through the one mapping file and an unmapped Graph field is dropped; only hub types are returned; `readTable` of the seeded S&E master spreadsheet returns the table's rows; a column not in `allowedColumns` or of a class SYS-022 does not carry is not read (its values never leave the connector); a missing file or table answers `not_found`; more than 2,000 rows or 60 columns answers `bad_data` `too_large`; a call with no token answers `unauthorised` and the mock log is unchanged; simulated calls carry `x-mock-token-kind: delegated`. Files: `tests/contract/workbooks-connector-read.test.ts` (test: TS-27 read part, TS-06 connector part; fails because the connector does not exist).
- [ ] T035 [P] [US1] [FR-001, FR-002, FR-003, FR-008, FS-MIG-01, FS-DM-07, NFR-DAT-06, NFR-PRV-02, NFR-SEC-D03, US1-s1, US1-s2, US1-s10, SC-001] Write the failing stage tests (TS-05, TS-06): each ARIA file of the pack staged by a seeded steward gives one batch with `rowCount` equal to the key, rows holding only mapped fields (a raw store scan finds no unmapped column name or value and no prohibited column) and `discardedColumns` equal to the key's names; an empty file answers 400 naming `file` and creates no batch; a file missing a required column answers 400 naming `file` with the expected columns and creates no batch; 2,100,001 characters answers 413; (CSV edge) 1,000 rows accepted with `rowNumber` 1,000 stored and 1,001 rows answers 400 and no batch; (workbook edge) a table of 2,000 rows is accepted with `rowCount` 2,000 and `rowNumber` 2,000 stored and 2,001 rows answers 400 and no batch; case (c) the 2,000-row workbook stage answers within the 3-second page budget (T002's R-13 statement); `Comments` and `Status colour` values appear in no row, response or log; the workbooks mock log shows reads under the steward's own drive only, and another steward naming the same path gets 404. Files: `tests/system/migration-stage.test.ts` (test: TS-05, TS-06; fails because the doors answer 501).
- [ ] T036 [P] [US1] [FR-004, FR-005, FR-006, FR-007, FR-008, FS-MIG-02, FS-MIG-04, FS-ACC-03, FS-ACC-04, FS-ACC-05, NFR-PRV-04, US1-s3, US1-s4, US1-s5, US1-s6, US1-s7, US1-s8, US1-s9, US1-s11, SC-001, SC-002] Write the failing check, match and conflict tests (TS-07, TS-08, TS-09), with expected results from the answer key and a case count above 0: after the check steps every row's `checkResult`, `exceptionReason`, `outcome` and `reason` equal the key (leavers `person-has-left`, rows in a scope the steward does not hold `outside-your-scope`, empty required fields `required-field-missing`, misspelt organisations `organisation-not-matched`); each duplicate plant is `matches-record` with the key's target and reason, an ambiguous one is `duplicate-ambiguous`, and a duplicate whose only match is a record the steward may not open is `new` with no id, name or count of it anywhere in the rows, conflicts or batch replies (raw scan); both duplicate kinds are tested: a duplicate of a hub record (`matches-record` or `duplicate-ambiguous`) and a duplicate inside one batch, where the two rows end as one Loaded and one Merged as the key says; the conflict report lines equal the key for every disagree plant (field, values, `kept`); an ARIA value that fills an empty spreadsheet field is loaded and not listed; no held value of a hub record changes (store reread before and after); an opinion value is `null` with `masked: true` for a user without the column profile. Files: `tests/system/migration-check.test.ts`, `tests/security/migration-match-secrecy.test.ts` (test: TS-07, TS-08, TS-09; fails because the doors answer 501).
- [ ] T037 [P] [US1] [FR-008, FR-010, FR-016, FS-ACC-01, FS-ACC-02, FS-ACC-03, FS-ACC-04, US1-s13] Write the failing refusal tests (TS-04): for each seeded user without `data_steward`, every migration door (start, check, act, load, sign-off, templates) answers 403, writes an access-log entry and leaves the store unchanged on reread; a steward naming a batch of a scope they do not hold gets 404 with the same body as a missing id; a repeat with the same `Idempotency-Key` by another user is refused and logged and no kept reply is returned. Files: `tests/system/migration-access.test.ts` (test: TS-04; fails because the doors answer 501).

### Build

- [x] T038 [US1] [FR-034, FR-035, FR-036, FR-038, FR-042, SIM-CON-04, SIM-CON-07] Build the CON-07 read path: `connectors/excel-workbooks/port.ts` (`WORKBOOKS_PORT_CAPABILITIES` of four names, `CallContext` re-declared as in F-017), `mapping.ts` (the one place for Graph-to-hub field mapping), `connector.ts` (`readTable` over `getItemByPath`, `listTableColumns`, `listTableRows`, 500 rows per page, at most 2,000 rows), the `health()` stub (A-T1) and the `writeListTable` stub (A-T2), `SPEC.md` pointing to `S/connector-specifications/CON-07.md`; the connector holds no copy between calls and writes no content to any log. Files: `connectors/excel-workbooks/{port,mapping,connector}.ts`, `connectors/excel-workbooks/SPEC.md` (test: T034 passes).
- [X] T039 [US1] [FR-002, FR-035, FR-041] Build the workbooks gateway: `services/bff/src/exports/workbooks-gateway.ts` as F-017's `createMailGateway`: `forUser(user, requestId)` builds the call context with the user's own token and an unknown user gets an empty token and fails closed `unauthorised`; no route lives in a gateway; wire it into `scripts/simulated-access-services.ts`. Files: `services/bff/src/exports/workbooks-gateway.ts`, `scripts/simulated-access-services.ts` (test: T034 and T035 read parts pass).
- [x] T040 [P] [US1] [FR-001, FR-003, FR-008] Build the CSV reader and templates: `services/bff/src/migration/csv-reader.ts` (no CSV package; ADR-F033-04) and `templates.ts` (reads `migration.mappingTemplates`; stages only mapped columns; returns `discardedColumns` by name). Files: `services/bff/src/migration/csv-reader.ts`, `services/bff/src/migration/templates.ts` (test: T033 passes).
- [ ] T041 [US1] [FR-001, FR-002, FR-003, FR-008, FR-010, FR-016] Build the stage step and its doors: `listMappingTemplates`, `listMigrationBatches`, `startMigrationBatch` (CSV text or workbook path and table; writes the batch and rows through CON-08 as the steward; 400 naming `file` for a wrong shape; at most 17 change sets per request, so a 2,000-row workbook is staged in parts), `getMigrationBatch`, `listMigrationRows`; condition `migration` on every door; scope-checked reads (404 outside scope). Files: `services/bff/src/migration/stage.ts`, `services/bff/src/migration/routes.ts` (test: T035 and T037 pass).
- [ ] T042 [US1] [FR-004, FR-005, FR-006, FR-007, FR-008] Build the check step and conflict report: `services/bff/src/migration/matching.ts` (FS-REG-02 rule over records the steward may open, reusing F-014 `likelyDuplicates`; a record the steward may not open is never a target and never named), the check step (data-model §1.5: left, scope, required, organisation, duplicate, ambiguous, incomplete history), spreadsheet-first precedence and gap-fill (ADR-F033-02), the `checkMigrationBatch` and `getConflictReport` doors; steps run on the steward's click in bounded sizes (ADR-F033-01). Files: `services/bff/src/migration/matching.ts`, `services/bff/src/migration/check.ts`, `services/bff/src/migration/routes.ts` (test: T036 passes).

**Checkpoint**: User Story 1 works on its own: stage, check, conflicts. T033 to T037 pass; earlier phases still pass.

---

## Phase 6: User Story 2 — Review exceptions, load, flag unverified, reconcile, sign off (Priority: P1)

**Goal**: Exceptions are acted on, the batch loads spreadsheet-first with Unverified flags, reconciles to the key and is signed off; Migration review shows it.

**Independent Test**: As a seeded steward, open Migration review for a checked batch, act on each exception as the answer key says, load, and compare the reconciliation, every outcome and every Unverified flag with the key.

### Tests first

- [ ] T043 [P] [US2] [FR-009, FR-012, FR-013, FS-MIG-03, FS-REG-10, NFR-INT-03, BRU-006, US1-s12, US2-s3, US2-s4, US2-s5, US2-s6, SC-003] Write the failing load tests (TS-10, TS-11): load is refused 409 `exceptions_open` while an exception has no action, and 409 `spreadsheet_first` for ARIA people before the contacts batch of the scope is loaded; after loading in the key's `loadOrder` Rejected rows are not loaded, every record the key expects Unverified has `verified: false` and `source` equal to the batch source, accepted rows have `verified: true`, a merge leaves the target's flag unchanged and its filled fields appear in its change history (read through CON-08 `readChangeHistory`); with the records mock set to down part way, the next load call finishes with no duplicate; the same files imported again after loading create 0 new people, organisations, interactions or links and every row is `merged` with no field changed. Files: `tests/system/migration-load.test.ts` (test: TS-10, TS-11; fails because the doors answer 501).
- [ ] T044 [P] [US2] [FR-014, FR-015, FS-MIG-07, NFR-SEC-D06, US2-s7, US2-s8] Write the failing reconciliation and sign-off tests (TS-12): each batch's reconciliation equals the key per table (`contact`, `account`, `srih_interaction`, `srih_link`) with `balanced: true`; a rehearsal where every row is rejected still reconciles and signs off with zero loaded; sign-off records who and when; afterwards every act, check, load and sign-off answers 409 `batch_closed` and the store is unchanged; an unbalanced report refuses sign-off `not_balanced`. Files: `tests/system/migration-reconcile.test.ts` (test: TS-12; fails because the doors answer 501).
- [ ] T045 [P] [US2] [NFR-002, BI-001, US2-s9, SC-001, SC-002, SC-003] Write the failing rehearsal test (TS-13, IT-21): a full simulated rehearsal of the pack's files (start, check, act as the key says, load, reconcile, sign off) on a reset system, run twice in a row; both runs give 0 difference from the key in outcomes, flags, conflict lines and counts. Files: `tests/system/migration-rehearsal.test.ts` (test: TS-13; fails because the doors answer 501).
- [ ] T046 [P] [US2] [FR-016, NFR-001, NFR-DAT-01, FS-ACC-08] Write the failing audit tests (TS-14): every import start, check outcome, steward action, load, merge, sign-off and refusal has an access-log or change-log entry with user, time and record; `record.change` security events exist for loads; entries are kept at least seven years (the retention setting of F-008 is read, not assumed). Files: `tests/system/migration-audit.test.ts` (test: TS-14; fails because the doors answer 501).
- [ ] T047 [P] [US2] [FR-011, NFR-005, NFR-UX-01, US2-s1, US2-s2, US2-s11] Write the failing Migration review screen tests (UI-01 to UI-04): the batch list shows source, file, status, counts by outcome, who started and when, and only the batches the backend returned; buttons appear only from the backend's `actions`; the Exceptions tab shows the row data, the failed check in words, the proposed match (a name and link only when the backend returned one), and Accept, Merge, Reject with a note; the steward's note and action are sent; messages use the words of data-model §8 and the word "scope" appears nowhere; an opinion column shows "Hidden"; states loading, empty ("No imports yet."), error and refused (`spreadsheet_first`, `exceptions_open`, `batch_closed`) each render. Files: `tests/unit/migration-review-screens.test.tsx`, `tests/unit/migration-nav.test.ts` (test: NFR-005 component part, TS-37 prerequisites; fails because the screens do not exist).

### Build

- [ ] T048 [US2] [FR-011, FR-016, US2-s2] Build the act step: `actOnMigrationRow` (accept with `chosenOrganisation`, merge with `mergeTarget`, reject; allowed in `checked` only; records the action, who, when and the note; the organisation and merge-target pickers resolve only records the steward may open). Files: `services/bff/src/migration/act.ts`, `services/bff/src/migration/routes.ts` (test: T043 act parts pass).
- [ ] T049 [US2] [FR-009, FR-012, FR-013, US2-s3, US2-s4, US2-s5, US2-s6] Build the load step: `loadMigrationBatch` in bounded steps resumable per row; refuses `exceptions_open` and `spreadsheet_first`; loads only rows that passed or that the steward accepted or merged; sets `source` from the batch and `verified: false` for unchecked rows (F-014 already holds both fields; no F-014 change); a merge neither sets nor clears the target's flag and records filled fields in its history; a repeat load or re-import creates nothing (a row with the same `sourceKey` and source whose record is still held ends `merged` with no change); at most 4 store calls per row plus 2 (TS-41). Files: `services/bff/src/migration/load.ts`, `services/bff/src/migration/routes.ts` (test: T043 passes).
- [ ] T050 [US2] [FR-014, US2-s7] Build the reconciliation report: `getReconciliationReport` computing per-table `{ table, sourceRows, loaded, merged, rejected, recordsCreated }` and `balanced`. Files: `services/bff/src/migration/reconcile.ts`, `services/bff/src/migration/routes.ts` (test: T044 reconciliation parts pass).
- [ ] T051 [US2] [FR-015, US2-s8] Build sign-off: `signOffMigrationBatch` (requires `loaded` and a balanced report; records who and when; writes the snapshot to `reconciliation`; after it every change answers 409 `batch_closed`). Files: `services/bff/src/migration/sign-off.ts`, `services/bff/src/migration/routes.ts` (test: T044 passes; T045 passes).
- [ ] T052 [US2] [FR-016, NFR-001, US2-s2] Build the audit entries across the migration doors: access-log entries for start, check, act, load, sign-off and every refusal; change-log entries and `record.change` events for loads and merges, through the existing create-only writer (no new service identity use). Files: `services/bff/src/migration/audit.ts`, `services/bff/src/migration/routes.ts` (test: T046 passes).
- [ ] T053 [P] [US2] [FR-011, CR-F033-04] **CR-F033-04 part A**: add the navigation items `migration` (data steward) and `knowledge-sessions` (stewards and S&E leads; participants reach their session by a link). Files: `packages/navigation-catalogue/navigation-catalogue.ts` (test: `migration-nav.test.ts` passes).
- [ ] T054 [US2] [FR-011, NFR-005, US2-s1, US2-s2] Build UI-01 and UI-02: the batch list (`RecordList`, `ListPager`, "Start an import") and the Start dialog (template, scope, sensitivity, CSV file chooser or workbook path and table; shows discarded column names after staging; the browser reads the CSV as text and sends it in one request and never parses it for display). Files: `apps/web/src/features/migration/BatchListPage.tsx`, `StartImportDialog.tsx` (test: T047 UI-01 and UI-02 parts pass).
- [ ] T055 [US2] [FR-011, NFR-005, US2-s2, US2-s7, US2-s8, US2-s11] Build UI-03 and UI-04: the batch page (summary, step progress in words held in memory only, tabs Exceptions, All rows, Conflict report, Reconciliation; Check, Load, Sign off as `actions` allow) and the exception row actions with the pickers using F-014's `searchStakeholders`; no notebook id, workbook path or batch file kept in browser storage. Files: `apps/web/src/features/migration/BatchPage.tsx`, `ExceptionActions.tsx`, `apps/web/src/app/App.tsx` routes (test: T047 passes).

**Checkpoint**: User Stories 1 and 2 work together: a full migration rehearsal reconciles to the key twice. T043 to T047 pass; earlier phases still pass.

---

## Phase 7: User Story 3 — Import OneNote pages as capture items (Priority: P2)

**Goal**: A user imports their own notebooks' pages once; each page becomes a capture item by reference; content is stored as a document only when the item is confirmed.

**Independent Test**: As each of the pack's two notebook owners, run the OneNote import against the notes mock; count capture items against pages; run again; try another user's notebook; compare with the key.

### Tests first

- [ ] T056 [P] [US3] [FR-017, FR-020, FR-035, FR-036, FR-038, SIM-CON-06, NFR-SEC-A07, US3-s3, US3-s4, US3-s10, US3-s11] Write the failing CON-06 contract tests: `capabilities()` returns exactly `listOwnNotebooks`, `listSections`, `listPages`, `readPage`, `health`, `capabilities` and nothing creates, changes, moves or deletes; `listOwnNotebooks` keeps only notebooks the user owns (`userRole == "Owner"`); `listSections` of a notebook not owned answers `not_found`; a `listPages` listing holding a page of a not-owned notebook answers `not_found` for the whole call; `readPage` of a not-owned page answers `not_found` with no content request in the mock log; content above `CON06_PAGE_CEILING_BYTES` answers `bad_data` with `ruleId: "too_large"`; HTML that does not parse answers `bad_data`; text is extracted (tags dropped, entities decoded, whitespace folded, at most 100,000 characters) and `hasImagesOrAttachments` is set from `img` and `object` tags; the same page twice in one listing is returned once; a call with no token answers `unauthorised` and the mock log is unchanged; every mapped field maps once through `mapping.ts`. Files: `tests/contract/onenote-connector.test.ts` (test: TS-27 read part, TS-15 connector part; fails because the connector does not exist).
- [ ] T057 [P] [US3] [FR-017, FR-018, FR-020, FR-021, FS-MIG-05, NFR-AVL-11, NFR-INT-03, US3-s1, US3-s2, US3-s4, US3-s11, SC-004] Write the failing import tests (TS-15), expected results from the key: for each notebook owner, capture items created equal their pages, each `onenote-page` with the reference, title and changed time; a second run by the owner or by any other user creates 0 and lists every page `already-imported`; a shared viewer is not offered the notebook and gets 404 for its section or page id, with the same body as a missing id; the bad-data page is `notImported` with `bad_data` and the step continues without an empty item; a page with only an image gets an item with "no text found"; a page changed after import is not imported again; no capture item holds page text (a raw store scan). Files: `tests/system/onenote-import.test.ts` (test: TS-15; fails because the doors answer 501).
- [ ] T058 [P] [US3] [FR-019, FS-CAP-04, FS-CAP-06, FS-ACC-07, US3-s5, US3-s6, SC-005] Write the failing capture confirm and dismiss tests (TS-16): confirming a OneNote item creates one Confirmed interaction and exactly one document in the folder for its scope and sensitivity (documents mock), also when the confirm is repeated; dismissing keeps only status, source type, reference, user, time, scope and sensitivity (`sourceTitle` and `sourceChangedAt` emptied) and creates no document, interaction, link or person; opening an item reads the page through the notes gateway and stores nothing on the item. Files: `tests/system/onenote-capture-confirm.test.ts` (test: TS-16; fails because capture does not know the type).
- [ ] T059 [P] [US3] [FR-025, FR-042, NFR-AI-08, SIM-DAT-07, US3-s8, US3-s9, SC-006] Write the failing page-security tests (TS-26 non-AI part, TS-15 access part): the injection-trap page comes back from CON-06 unchanged; opening, importing and confirming act on nothing in it and no other record appears in any reply; the connector's heap holds no page after a read and no log line holds page content; the canary sweep over the OneNote doors finds 0 canaries. Files: `tests/security/onenote-injection-and-access.test.ts` (test: TS-26 page part; fails because the doors answer 501).
- [ ] T060 [P] [US3] [FR-017, NFR-005, NFR-UX-01, US3-s1, US3-s7, US2-s11] Write the failing OneNote screen tests (UI-05, UI-06): the dialog lists only the notebooks and sections the backend returned as a checklist, shows progress, and ends with created, skipped (already imported) and not imported with reasons; the empty state reads "You have no notebooks."; the capture item shows source "OneNote page", the title and changed time, and when proposals are unavailable shows the `ai_unavailable` words of data-model §8; Confirm and Dismiss are F-018's. Files: `tests/unit/onenote-screens.test.tsx` (test: NFR-005 component part; fails because the screens do not exist).

### Build

- [ ] T061 [US3] [FR-017, FR-020, FR-035, FR-036, FR-038, FR-042] Build the CON-06 read path: `connectors/onenote-notes/port.ts` (`NOTES_PORT_CAPABILITIES`), `mapping.ts`, `connector.ts` (the owned-only rules and the page text extraction of `S/contracts/notes-workbooks-ports.md`), the `health()` stub (A-T1) and `SPEC.md` pointing to `S/connector-specifications/CON-06.md`; read-only; the connector holds no copy and logs no content. Files: `connectors/onenote-notes/{port,mapping,connector}.ts`, `connectors/onenote-notes/SPEC.md` (test: T056 passes).
- [ ] T062 [US3] [FR-017, FR-035, FR-041] Build the notes gateway: `services/bff/src/onenote/notes-gateway.ts` with `forUser(user, requestId)` as in T039, failing closed `unauthorised` for an unknown user; wire it into `scripts/simulated-access-services.ts`. Files: `services/bff/src/onenote/notes-gateway.ts`, `scripts/simulated-access-services.ts` (test: T056 and T057 pass).
- [ ] T063 [US3] [FR-018, FR-019, CR-F033-03] **CR-F033-03 parts A and D**: `CaptureSourceType` gains `onenote-page`; the capture item gains optional `sourceTitle` (at most 200, `sensitive`) and `sourceChangedAt`; update the capture BFF contract enum in `specs/018-capture/contracts/capture-bff.openapi.yaml`, `capture-item.schema.json` and `types.ts`; `dismissCaptureItem` empties `sourceTitle` and `sourceChangedAt` and otherwise keeps F-018's minimum. Files: `packages/canonical-model/schemas/capture-item.schema.json`, `specs/018-capture/contracts/capture-bff.openapi.yaml`, `packages/canonical-model/types.ts`, `services/bff/src/capture/dismiss-capture.ts` (test: T058 dismiss parts pass; F-018's suites still pass).
- [ ] T064 [US3] [FR-017, FR-018, FR-021, US3-s1, US3-s2, US3-s11] Build the import step and doors: `services/bff/src/onenote/import-step.ts` (reads pages through the notes gateway as the user; one capture item per page by stable page reference; skips a page already imported by anyone; reports `notImported` with the reasons of data-model §2.2; continues after an unreadable page; resumable by cursor) and the `listOwnNotebooks` and `importOneNotePages` doors. Files: `services/bff/src/onenote/import-step.ts`, `services/bff/src/onenote/routes.ts` (test: T057 and T059 pass).
- [ ] T065 [US3] [FR-017, FR-019, FR-042, CR-F033-03] **CR-F033-03 parts B and C**: `openCaptureItem` and `getCaptureItemSource` for `onenote-page` read the page through the notes gateway as the owner and store nothing on the item; `confirmCaptureItem` for `onenote-page` re-reads the page and stores it once as a document (CON-05, parent the new interaction, `hubDocumentId` derived from the capture item id) after the change set. Files: `services/bff/src/capture/item-review.ts`, `services/bff/src/capture/item-source.ts`, `services/bff/src/capture/confirm-capture.ts` (test: T058 passes).
- [ ] T066 [US3] [FR-017, NFR-005, US3-s1, US3-s7, US2-s11] Build UI-05 and UI-06: the Import from OneNote dialog launched from the capture inbox and the OneNote variant of the capture review (source "OneNote page", title, changed time, page text read on open, `ai_unavailable` words until F-020 is bound). Files: `apps/web/src/features/migration/ImportOneNoteDialog.tsx`, `apps/web/src/features/capture/OneNoteCaptureReview.tsx` (test: T060 passes).

**Checkpoint**: User Story 3 works on its own. T056 to T060 pass; earlier phases still pass.

---

## Phase 8: User Story 4 — Export any list to Excel and refresh it (Priority: P2)

**Goal**: A user with export rights exports the list they see to a workbook in their own drive, with the same access rules, logged, alerted above 500 rows, and refreshes it on their own action.

**Independent Test**: As seeded users in each role and scope, export the same list and compare each workbook with what that user sees and with the key; check the log and the alert.

### Tests first

- [ ] T067 [P] [US4] [FR-034, FR-038, FR-040, NFR-INT-08, US4-s9, US4-s10, SC-008] Write the failing CON-07 write tests (TS-25, TS-27 write part): a table written by `writeListTable` and read by `readTable` differs in 0 rows and 0 values (strings, numbers, booleans, nulls; 1, 500 and 10,000 rows); a string value starting with `=`, `+`, `-` or `@` is written with a leading `'` and read back without it; `replaceExisting: false` with the file present answers `conflict` with nothing written; a failure part way answers `outcome_unknown`; a planted `sensitive` column is dropped and named (`omittedFieldNames`) and its header is absent from the workbooks mock log; more than 10,000 rows is refused; the operation list has no delete and no path outside the user's own drive. Files: `tests/contract/workbooks-connector-write.test.ts` (test: TS-25, TS-27 write part; fails because `writeListTable` is the stub of A-T2).
- [ ] T068 [P] [US4] [FR-031, FS-MIG-06, FS-ACC-02, US4-s1, SC-007] Write the failing export-rights tests (TS-20): `listExportableLists` per role equals the key (engager, hub administrator and support admin get an empty list); a direct export by those roles answers 403 and writes an access-log entry; other roles are allowed on the lists they may read; the Export button shows only for the listed lists. Files: `tests/system/export-rights.test.ts` (test: TS-20; fails because the doors answer 501).
- [ ] T069 [P] [US4] [FR-030, FR-032, NFR-003, FS-MIG-06, FS-ACC-02, FS-ACC-03, FS-ACC-04, FS-ACC-05, FS-ACC-08, NFR-SEC-D05, NFR-SEC-L01, NFR-SEC-L03, BI-002, BI-019, US4-s2, US4-s3, US4-s4, US4-s5, US4-s11, SC-007] Write the failing export-content and log tests (TS-21, TS-22), for every `exports[]` entry of the key (every role, both scopes): the `SRIHList` table in the workbooks mock holds exactly the expected row keys in the list's order and with its filter, only `general` and `general-personal` columns, no `sensitive` or `restricted` row and no ring-fenced row; `SRIHAbout` names the left-out columns and count as the key says and carries the simulated-data note; no masked value is in any cell (raw scan); each export and refresh writes one access-log entry with user, time, list and record ids and one `record.export` event with `rows`; 501 rows raises the mass-export alert in the security-monitoring mock, 500 rows raises none; 10,001 rows answers 409 `too_many_rows` and writes nothing; an engager cannot export before F-027. Files: `tests/system/export-lists.test.ts`, `tests/system/export-log-alert.test.ts` (test: TS-21, TS-22; fails because the doors answer 501).
- [ ] T070 [P] [US4] [FR-033, FS-ACC-09, NFR-INT-13, US4-s6, US4-s7, US4-s8] Write the failing refresh tests (TS-23): after the user loses a scope, a refresh removes those rows; `confirmReplace: false` answers 409 `refresh_overwrites` and writes nothing; a workbook deleted from the mock answers 404; user B's refresh touches only B's drive (mock log) and answers 404 when B has no workbook; a tampered `SRIHAbout` filter answers 400 and writes nothing; a refresh is logged as an export; the background-job inventory holds no job, schedule or stored token for exports. Files: `tests/system/export-refresh.test.ts` (test: TS-23; fails because the doors answer 501).
- [ ] T071 [P] [US4] [FR-030, FR-031, NFR-005, NFR-UX-01, US4-s1, US4-s5, US2-s11] Write the failing export screen tests (UI-09, UI-10): the Export button shows only for lists `listExportableLists` returned; a confirmation dialog shows the `refresh_overwrites` words when a workbook for the list exists; the result shows the workbook name, an "Open in Excel" link only when the backend returned an `https://` URL, the rows written and the left-out note (`export_left_out`); `too_many_rows` words show on refusal; Refresh shows the P-07 warning before it runs. Files: `tests/unit/export-screens.test.tsx` (test: NFR-005 component part; fails because the block does not exist).

### Build

- [ ] T072 [US4] [FR-034, FR-038, FR-040, FR-042, A-T2] Build the CON-07 write path, replacing the stub: `writeListTable` (`getItemByPath`; `createWorkbookFile` with conflict fail when absent; `createSession`; per sheet `clearRange`, `writeRange`, and `addTable` with `renameTable` when new; `closeSession`; leading-`'` rule; class filter against `general` and `general-personal`; one persisted session; at most 10,000 rows; `outcome_unknown` on a part failure). Files: `connectors/excel-workbooks/connector.ts`, `connectors/excel-workbooks/mapping.ts` (test: T067 passes).
- [ ] T073 [P] [US4] [FR-030, FR-033] Build the export registry and blank workbook: `services/bff/src/exports/export-lists.ts` (`ExportList` of data-model §4.1 with `columns[].dataClass` read from the canonical schemas' `x-data-class`) and `blank-workbook.ts` (the empty `.xlsx` bytes built with `node:zlib`; no xlsx package; ADR-F033-04). Files: `services/bff/src/exports/export-lists.ts`, `services/bff/src/exports/blank-workbook.ts` (test: T069 registry parts pass).
- [ ] T074 [US4] [FR-030, FR-031, FR-032, FR-033, NFR-003, US4-s2, US4-s3, US4-s4, US4-s5, US4-s6, US4-s7, US4-s8, US4-s11] Build the export doors: `listExportableLists`, `exportListToExcel`, `refreshListWorkbook`: export rights by the Export column of FS 2.2; the list is read as the user (so scope, level and column masking apply and a masked value never reaches the workbook); rows or columns above `general-personal` and ring-fenced rows are left out and counted; the `SRIHAbout` table carries list, filters, sort, `exportedAt`, left-out names and count, and the simulated-data note while `CON07_MODE` is `simulated`; write through CON-07 as the user into their own drive only; refresh only by the owner of the workbook and only on the user's request; one access-log entry and one `record.export` event with `rows`; the alert above 500 rows is F-008's existing path; no job, schedule or stored token. Files: `services/bff/src/exports/export-step.ts`, `services/bff/src/exports/routes.ts` (test: T068, T069, T070 pass).
- [ ] T075 [P] [US4] [FR-030, CR-F033-04] **CR-F033-04 part C**: each list feature exports its query function and registers it in `export-lists.ts` with its columns and classes: `stakeholders`, `organisation-people`, `risks`, `escalated-risks`, `commitments`, `capture-inbox`, `removed-interactions`, `relationship-priority`, `migration-batches`; no change of behaviour. Files: each feature's list module under `services/bff/src/` (register, interactions, risks, commitments, capture, relationships), `services/bff/src/exports/export-lists.ts` (test: T069 passes for every registered list; the earlier features' suites still pass).
- [ ] T076 [US4] [FR-030, FR-031, NFR-005, US4-s1] Build UI-09 and UI-10: the shared `ExportToExcel` and `RefreshWorkbook` block with the confirmation and result states. Files: `apps/web/src/shared/export/ExportToExcel.tsx`, `apps/web/src/shared/export/RefreshWorkbook.tsx`, `apps/web/src/shared/export/index.ts` (test: T071 passes).
- [ ] T077 [US4] [FR-030, CR-F033-04] **CR-F033-04 part B**: place `ExportToExcel` in the action bar or the `RecordList` `slots.export` of `StakeholderListPage`, `OrganisationPeople`, `RiskRegisterPage`, `EscalatedRisks`, `CommitmentsPage`, the capture inbox, removed interactions, the relationship priority list and `ProvingListPage`, passing `listId` and the current query. Files: those pages under `apps/web/src/features/`, `apps/web/src/shared/records/RecordList.tsx` (test: T071 and the earlier features' page tests pass; TS-20 button part).

**Checkpoint**: User Story 4 works on its own. T067 to T071 pass; earlier phases still pass.

---

## Phase 9: User Story 5 — Knowledge capture sessions (Priority: P2)

**Goal**: A facilitator plans and holds a session, attaches its transcript, and the participant decides each proposal; a steward spot-checks and the session closes. The AI part is held until F-020 merges.

**Independent Test**: As a seeded facilitator, create a session for a seeded participant, attach the pack's transcript, (with a test-only proposal source) confirm and reject proposals as the participant, spot-check as a steward and close; compare every record created with the key.

### Tests first

- [ ] T078 [P] [US5] [FR-027, FR-028, FR-029, FS-KCS-01, FS-ACC-07, NFR-INT-13, US5-s1, US5-s2, US5-s8, SC-005] Write the failing session tests (TS-17): only a steward and an S&E lead create a session (others 403, logged); no request reaches the calendar or mail mocks (their request logs are unchanged); the document is stored with the session as parent in the folder for the session's scope and sensitivity; `held`, spot-check and `close` follow data-model §3.1 (`proposals_open`, `spot_check_missing`, `wrong_status`); 210,001 characters answers 413; the session records how many were proposed and confirmed. Files: `tests/system/knowledge-session.test.ts` (test: TS-17; fails because the doors answer 501).
- [ ] T079 [P] [US5] [FR-024, FR-029, FS-KCS-02, FS-ACC-05, NFR-PRV-04, BI-018, US5-s4, US5-s5, US5-s6, US5-s7, SC-005] Write the failing proposal-decision tests (TS-18), using proposals written by a test-only `ProposalSource` that returns the key's extraction for the transcript: a non-participant's decision answers 403 and is logged; accept and edit each create exactly one record (a person through F-014, an interaction through F-016) and reject creates none; each outcome is logged; a proposed person found by FS-REG-02 over the participant's records is offered as `linkTo`; an opinion value lands only in a column-secured field and is masked for a user without the profile; issue and state-of-play accept answers 409 `not_available_yet`; the last decision moves the session to `confirmed`. Files: `tests/system/knowledge-proposals.test.ts`, `tests/unit/migration-proposal-source.test.ts` (test: TS-18; fails because the doors answer 501).
- [ ] T080 [P] [US5] [FR-026, NFR-AVL-10, NFR-AI-09, US5-s10] Write the failing AI-unavailable tests (TS-19): `requestSessionProposals` with the seam unbound, the AI unavailable or the cap reached answers 503 `ai_unavailable`, the session is unchanged with its document, records can be added by hand through the F-014 and F-016 doors, and a steward can spot-check and close from `held` when no proposal exists. Files: `tests/system/knowledge-ai-unavailable.test.ts` (test: TS-19; fails because the doors answer 501).
- [ ] T081 [P] [US5] [FR-025, NFR-AI-08, SIM-DAT-07, US5-s9, SC-006] Write the failing transcript-security tests (TS-26 transcript part, non-AI): the injection-trap transcript comes back from the document store unchanged; attaching, opening and deciding act on nothing in it and no record the participant may not open appears in any reply; the canary sweep over the session and proposal doors finds 0 canaries. Files: `tests/security/knowledge-injection.test.ts` (test: TS-26 transcript part; fails because the doors answer 501).
- [ ] T082 [P] [US5] [FR-022, FR-023, FR-025, FR-055, SC-013, FS-AIC-01, FS-AIC-02, FS-AIC-03, FS-AIC-05, FS-AIG-03, NFR-AI-06, BI-018, SYN-SEED-06, US3-s7, US5-s3, US5-s9, US6-s18] **HELD (DEC-F033-01; not run).** Write the proposal tests for the AI part as a skipped suite with its reason on the line: through F-020's operation and the rebuilt assistant-mock seed, proposals per page and transcript equal the key's extractions, each marked "AI suggested" with its source passage; injection traps change nothing and reveal no record. The suite is `describe.skip`, named `TS-40 HELD until F-020 merges (DEC-F033-01)`; it is **not** run, **not** counted as passing and **not** marked done. Record in the notes that FR-022, FR-023, the AI part of FR-025, FR-055 and SC-013 are held. Files: `tests/system/knowledge-ai-proposals.held.test.ts` (test: TS-40 held; the suite is reported as skipped, never as passed).
- [ ] T083 [P] [US5] [FR-028, FR-029, NFR-005, NFR-UX-01, US5-s1, US5-s4, US5-s8, US5-s10, US2-s11] Write the failing session screen tests (UI-07, UI-08): the list shows title, participant, facilitator, date and status and "Plan a session" only for a steward or S&E lead; the page shows the steps Planned, Held, Proposed, Confirmed, Closed, the attach action for a text file, "Ask for suggestions", proposals grouped by kind each marked "AI suggested" with the source passage and Accept, Edit and Reject shown to the participant only, the spot-check and close actions; an opinion value shows "Hidden" for a non-participant; with `ai_unavailable` the page shows the words of data-model §8 and "Add records yourself". Files: `tests/unit/knowledge-screens.test.tsx` (test: NFR-005 component part; fails because the screens do not exist).

### Build

- [ ] T084 [US5] [FR-027, FR-028, FR-029, US5-s1, US5-s2, US5-s8] Build sessions and their doors: `services/bff/src/knowledge/sessions.ts` and `routes.ts` for `listKnowledgeSessions`, `createKnowledgeSession` (scope and sensitivity set by the facilitator within their own; planned date only; no invitation, no calendar or mail call), `getKnowledgeSession`, `changeSessionStep` (held, spot-check, close), `attachSessionDocument` (stored through `storeDocument` with the session as parent). Files: `services/bff/src/knowledge/sessions.ts`, `services/bff/src/knowledge/routes.ts` (test: T078 passes).
- [ ] T085 [US5] [FR-024, FR-026, US5-s3, US5-s10, DEC-F033-01, ADR-F033-06] Build the proposal seam: `services/bff/src/knowledge/proposal-source.ts` (`ProposalSource` interface; unbound by default and answering `ai_unavailable`; **no AI service, model or agent is built here**) and `proposals.ts` with `listSessionProposals` and `requestSessionProposals` (503 `ai_unavailable` when the seam is unbound, the AI is down or the cap is reached; the session is unchanged). The seam is bound to F-020's path by a later feature. Files: `services/bff/src/knowledge/proposal-source.ts`, `services/bff/src/knowledge/proposals.ts`, `services/bff/src/knowledge/routes.ts` (test: T080 passes).
- [ ] T086 [US5] [FR-024, FR-029, US5-s4, US5-s5, US5-s6, US5-s7] Build the proposal decision: `decideSessionProposal` (participant only; accept and edit create exactly one record through F-014 or F-016 doors; reject creates none; `linkTo` from FS-REG-02 over the participant's records; opinion values only into column-secured fields; issue and state-of-play answer 409 `not_available_yet` until F-022; each outcome logged; the session moves to `confirmed` on the last decision). Files: `services/bff/src/knowledge/decide.ts`, `services/bff/src/knowledge/routes.ts` (test: T079 and T081 pass).
- [ ] T087 [US5] [FR-028, FR-029, NFR-005, US5-s1, US5-s8, US5-s10] Build UI-07 and UI-08. Files: `apps/web/src/features/knowledge/SessionListPage.tsx`, `SessionPage.tsx`, `ProposalList.tsx`, `apps/web/src/app/App.tsx` routes (test: T083 passes).

**Checkpoint**: User Story 5 works on its own with the test-only proposal source; the AI part is held and reported as skipped. T078 to T083 pass; earlier phases still pass.

---

## Phase 10: User Story 8 — Connector framework rules and fault modes (Priority: P3)

**Goal**: Both connectors lose and double nothing when OneNote or Excel struggles; they switch mode by setting, refuse live, carry one request id, and carry only approved classes.

**Independent Test**: Run each connector's contract tests and five fault tests against its mock; change the mode; set live in a simulation environment; send a field of an unapproved class; follow one request id through the logs.

### Tests first

- [ ] T088 [P] [US8] [FR-036, FR-037, FR-045, SIM-CON-05, NFR-INT-03, NFR-AVL-11, NFR-PERF-10, US8-s1, US8-s2, US8-s3, US8-s4, US8-s5, US8-s6, US8-s14] Write the failing fault-mode tests (TS-32), per connector and fault mode: throttled waits the `Retry-After` time, retries with growing waits and returns the item once; down beyond the limit opens the breaker, returns `unavailable`, and nothing is lost (the import and load steps resume); slow returns `timeout` and a retry creates no second item; duplicate gives one capture item or one migration row; bad data returns `bad_data` for that item and the step continues; a test-only request limit makes the limiter refuse before any request; every failure uses only the nine shared error categories. Files: `tests/contract/notes-workbooks-faults.test.ts` (test: TS-32; fails against the stubs of A-T1).
- [ ] T089 [P] [US8] [FR-039, FR-040, NFR-INT-05, NFR-INT-08, NFR-ARC-02, SIM-MCK-08, SIM-MCK-10, SIM-MCK-11, US8-s7, US8-s8, US8-s9, US8-s13] Write the failing mode, filter and location tests (TS-35): one mode setting per connector; simulated to sandbox by the setting alone; `live` is refused in a simulation environment; a `*_PROCESSING_LOCATION` other than `Australia` makes the connector impossible to build; a planted column of a class the target does not carry is dropped and named in the diagnostic and never reaches the mock; simulated mode uses the local vault stand-in and needs no tenant credential; no Graph scope string appears in code (`check_graph_scopes.py` reports none). Files: `tests/contract/notes-workbooks-modes.test.ts` (test: TS-35; fails against the stubs).
- [ ] T090 [P] [US8] [FR-041, FR-042, SIM-MCK-12, US8-s10, US8-s12] Write the failing request-id and no-copy tests (TS-36, TS-27 parts): one request id from the web app's call appears in the backend log, the connector diagnostic and the mock request log for an import step, an export and a page read; after a read or write the connector holds no page, row or cell (heap check) and no log line holds content (log scan). Files: `tests/system/notes-workbooks-request-id.test.ts`, `tests/contract/notes-workbooks-no-copy.test.ts` (test: TS-36, TS-27; fails because the id is not carried).
- [ ] T091 [P] [US8] [FR-043, SIM-M365-06, US8-s11, SIM-MCK-09, IT-40, IT-115] Write the parity suite: the contract tests of T034, T056 and T067 are exported as one suite that runs in simulated mode and, when `CON06_MODE` or `CON07_MODE` is `sandbox`, runs unchanged against the sandbox. In this build only simulated mode is run; the sandbox run is a person's (MODE: sandbox) and is listed in T104. The suite is never marked passed for sandbox. Files: `tests/contract/notes-workbooks-parity.test.ts` (test: simulated run passes; sandbox `not run`).

### Build

- [ ] T092 [US8] [FR-036, FR-037, FR-039, FR-040, FR-042, FR-043, CF-07, CF-10] Add the framework rules to CON-06: `selectConnectorMode` (live refused), processing-location refusal, `retryConnectorCall` (attempt 8,000 ms, budget 30,000 ms, 2 retries, jitter, never sooner than `Retry-After`), breaker, per-user limiter at half the configured limit (test-only setting), `filterDataClassFields`, payload-free diagnostics, the real `health()` (TLS connect only); update `SPEC.md`. Files: `connectors/onenote-notes/connector.ts`, `connectors/onenote-notes/SPEC.md` (test: T088, T089 notes parts pass).
- [ ] T093 [US8] [FR-036, FR-037, FR-039, FR-040, FR-042, FR-043, CF-07, CF-10] Add the same framework rules to CON-07, including the class filter on write and the real `health()`; update `SPEC.md`. Files: `connectors/excel-workbooks/connector.ts`, `connectors/excel-workbooks/SPEC.md` (test: T088, T089 workbooks parts pass).
- [ ] T094 [US8] [FR-041, US8-s10] Carry one request id from the web app through the BFF, both gateways and the connectors to the mock request log, and into the connector diagnostic. Files: `services/bff/src/onenote/notes-gateway.ts`, `services/bff/src/exports/workbooks-gateway.ts`, `connectors/onenote-notes/connector.ts`, `connectors/excel-workbooks/connector.ts`, `mocks/onenote-notes/server.ts`, `mocks/excel-workbooks/server.ts` (test: T090 passes).

**Checkpoint**: both connectors pass their fault, mode, filter and request-id tests. Earlier phases still pass.

---

## Phase 11: Polish and cross-cutting proofs

**Purpose**: Whole-system proofs, the closing documents, and the five checks.

- [ ] T095 [P] [FR-044, FR-046, NFR-001, SC-009, SC-010] Write the door inventory and started-system test (TS-02 inventory part): each of the 24 operations answers through `startSystem()` (not 501, not route-missing 404); the door inventory lists them and no other F-033 route; parts `onenote-notes` and `excel-workbooks` are ready and no generic `mock-SYS-005` or `mock-SYS-022` part is present; the four switches still refuse as T008 states. Files: `tests/system/migration-doors.test.ts` (test: TS-02 inventory; passes only when every earlier phase is done; if a door still answers 501 it fails and names it).
- [ ] T096 [P] [FR-005, FR-030, SC-006] Run and extend the ring-fence probe (TS-03): `npm run probe` runs every F-033 read door (batches, rows, conflicts, reconciliation, sessions, proposals, notebooks) for each seeded user with 0 rows outside scope or level; the canary sweep over the same doors and over every exported workbook's cells in the workbooks mock finds 0 canaries. Files: `tests/security/migration-probe.test.ts`, `mocks/ring-fence-probe/probe.ts` (test: TS-03; 0 rows outside scope, 0 canaries).
- [ ] T097 [P] [NFR-005, NFR-UX-01, US2-s11] Write the accessibility specs (TS-37): axe reports 0 serious or critical issues on UI-01 to UI-10 in each state of `S/contracts/migration-screens-ui.md`; the keyboard reaches every action; focus is visible and dialogs return it; no signal is colour-only; the reading level of the data-model §8 words is listed for reviewer check RC-F033-RL at G5. Files: `tests/e2e/migration-accessibility.spec.ts` (test: TS-37; written against the built screens, so it may pass on its first run: record which tasks built them and show it failing against a revert of one screen's label, as the Tests paragraph says).
- [ ] T098 [P] [NFR-005, US2-s11] Take the pictures (TS-38): each screen and state of `S/contracts/migration-screens-ui.md` at 1440 and 390 CSS pixels in the light, dark and high-contrast themes from the system started by `npm run start:local` in simulated mode, each compared with `design/design-system.md`; every difference fixed or recorded with its reason. Files: `tests/e2e/migration-pictures.spec.ts`, `S/evidence/pictures/` (test: TS-38; a missing picture or an unrecorded difference fails).
- [ ] T099 [P] [FR-001, FR-017, FR-027, FR-030, SC-001, SC-004, SC-007] Write the journey specs (TS-39): as a seeded steward, stage, check, act, load, reconcile and sign off the pack's files; as an engager, import their notebook and confirm one page; as a facilitator and participant, plan, hold, attach, (AI unavailable) add by hand, spot-check and close; as an exporter, export and refresh a list. Files: `tests/e2e/migration-journeys.spec.ts` (test: TS-39; the journey fails if any step fails).
- [ ] T100 [P] [NFR-004, NFR-PERF-10, FR-037, FR-014, FR-049] Write the performance test and script (TS-41): add `npm run test:perf:migration` to `package.json` with its Playwright config; Migration review pages and session pages load in 3 seconds for 95% of runs (the plan's page budget); store calls are at most 3 per row plus 3 per check step and at most 4 per row plus 2 per load step; CON-06 and CON-07 calls per page or export are as `S/connector-specifications/CON-06.md` §3 and `CON-07.md` §3. Headroom against a real request limit is F-036's and is recorded, never marked passed. Files: `tests/performance/migration.perf.ts`, `tests/performance/playwright.migration.config.ts`, `package.json` (test: TS-41).
- [ ] T101 [FR-016, FR-040, FR-042, SC-013] Map every threat row of `S/threat-model.md` (28 STRIDE threats over 11 elements and 8 LINDDUN threats over 8 flows) to a named passing test with its pass and fail criterion in `S/implementation-notes.md`; run `tests/security` as a whole; threats that depend on the held AI part are listed as held with the decision. Files: `S/implementation-notes.md` (test: every row names a passing test or is listed as held; `npm test` security suite passes).
- [ ] T102 [FR-039, FR-040, FR-046] Run the closing scans and record each result as **Observed** or `not run`: `gitleaks detect --no-banner --config .gitleaks.toml`, `python3 governance/scripts/check_residency.py`, `python3 governance/scripts/check_graph_scopes.py` (must show no scope string in code), and the mock-boundary and infra tests (neither mock in `infra/` or imported by product code). A tool the permission settings refuse is reported `not run`, never ✔. Files: `S/implementation-notes.md` (test: results recorded).
- [ ] T103 [FR-043, FR-044, FR-038] Update documents to what was built: `docs/architecture/architecture.md` §21 (context and container deltas, trust boundaries, text sequences S1 to S11 each with its failure path, processing locations, rollback) so it matches the code; connector `SPEC.md` files point to `S/connector-specifications/CON-06.md` and `CON-07.md` and state what simulation cannot prove; regenerate the API types with `npm run generate:api-types`. ADR files in `S/architecture/` stay Proposed (a person decides). Files: `docs/architecture/architecture.md`, `connectors/onenote-notes/SPEC.md`, `connectors/excel-workbooks/SPEC.md`, `apps/web/src/features/migration/migration-types.ts` (test: the sequence ids in the document equal those the code and tests use; generated types are unchanged after a second run).
- [ ] T104 [OI-01, OI-03, OI-F033-03, OI-F033-05, NFR-INT-11, NFR-INT-12, SIM-CON-09, NFR-AI-11, NFR-AI-12] Write `S/sandbox-handoff.md`: what a person must run or decide in sandbox mode and cannot be proved by agent evidence: the proposed permission register entries `Notes.Read` and `Files.ReadWrite` (delegated) for the security lead (OI-01, DEC-F033-03, DEC-F033-04), residency of SYS-005 and SYS-022 (OI-03), on-behalf-of exchange (OI-F017-03), retrieval of the sandbox credentials through a managed identity, the [Confirm] facts of research R-12 and OI-F033-03 (blank workbook opens in Excel for the web; `clearRange` removes a table before `addTable`), the Dataverse columns of CR-F033-01 (OI-F033-05), the CON-06 and CON-07 contract suites in sandbox (T091), contract lint (Spectral), and any dependency-cruiser rule. Writes no human-owned file. Files: `S/sandbox-handoff.md` (test: each item names an owner and the gate by which it is decided).
- [ ] T105 [FR-001, FR-017, FR-030] Run every step of `S/quickstart.md` in simulated mode and record the result as **Observed** in `S/implementation-notes.md`; a step that fails is fixed in code, not in the quickstart. Files: `S/implementation-notes.md` (test: every quickstart step passes or is listed as failing with its reason).
- [ ] T106 [NFR-001, NFR-INT-01, FS-R2-08, FS-R2-18, FS-RPT-06, SIM-DAT-06] Finish `S/implementation-notes.md`: the "How to read this change" section (one paragraph per area, files to read first, the order of the commits); the "First failing run" table complete; the list of plan documents T002 changed (so a person re-approves them at G5); the held list (FR-022, FR-023, AI part of FR-025, FR-055, SC-013, TS-40, issues and state of play) with DEC-F033-01 and DEC-F033-02; the baseline ids this feature does not build, each with its reason and carrier: FS-R2-08 and FS-R2-18 (Release 2: Teams transcript, handover brief), FS-RPT-06 (F-027 saved views; the engager sees no export until then), NFR-INT-01 (live use is a client decision; no connector is set to live), SIM-DAT-06 (canaries cannot be placed in SYS-005 and SYS-022 seeds, OI-04); the pending contract and spec changes; the real task count (107) against `S/cost-model.md`'s "≤ 40 tasks" estimate, for the cost owner. No other file changes. Files: `S/implementation-notes.md` (test: the sections exist and every task id in the First failing run table is a test task of this list).
- [ ] T107 [NFR-001] **Closing task: the five checks.** Run, in this session, `npm run build`, `npm test`, `npm run lint`, `npm run type-check` and `gitleaks detect --no-banner --config .gitleaks.toml`, with `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py`; run `python3 governance/scripts/check_traceability.py --feature F-033 --stage implement` (it lists requirements without tests; any listed is reported); record each result in the status block as ✔, ✘ or `not run`, with TS-40 reported as skipped. Never write "done" unless every check ran and passed in this session. Files: `S/implementation-notes.md` (test: all five commands exit 0).

---

## Traceability: requirement → test task → build task

| ID | Test task | Build task | Other |
|---|---|---|---|
| FR-001 | T033, T035 | T040, T041 | T105 |
| FR-002 | T034, T035 | T038, T039, T041 | — |
| FR-003 | T005, T007, T033, T035 | T009, T014, T040, T041 | — |
| FR-004 | T036 | T042 | — |
| FR-005 | T006, T036 | T013, T042 | T096 |
| FR-006 | T036 | T042 | — |
| FR-007 | T036 | T042 | — |
| FR-008 | T035, T036, T037 | T041, T042 | — |
| FR-009 | T043 | T049 | — |
| FR-010 | T004, T008, T037 | T011, T015, T041 | — |
| FR-011 | T047 | T053, T054, T055 | — |
| FR-012 | T043 | T049 | — |
| FR-013 | T043 | T049 | T002 (F-014 note) |
| FR-014 | T044 | T050 | T100 |
| FR-015 | T044 | T051 | — |
| FR-016 | T037, T046 | T052 | T101 |
| FR-017 | T056, T057 | T061, T062, T064, T065 | — |
| FR-018 | T057 | T063, T064 | — |
| FR-019 | T058 | T063, T065 | — |
| FR-020 | T056, T057 | T061 | — |
| FR-021 | T057 | T064 | — |
| FR-022 | T082 (**held**) | — (held, DEC-F033-01) | T106 |
| FR-023 | T082 (**held**) | — (held, DEC-F033-01) | T106 |
| FR-024 | T079 | T085, T086 | — |
| FR-025 | T059, T081 (non-AI); T082 (**held**, AI part) | T064, T086 | T106 |
| FR-026 | T080 | T085 | — |
| FR-027 | T005, T078 | T009, T084 | — |
| FR-028 | T078, T083 | T084, T087 | — |
| FR-029 | T004, T078, T079 | T011, T084, T086 | — |
| FR-030 | T006, T069 | T073, T074, T075, T077 | T096 |
| FR-031 | T004, T068 | T011, T074 | — |
| FR-032 | T069 | T074 | — |
| FR-033 | T006, T070 | T012, T074 | — |
| FR-034 | T034, T067 | T038, T072 | — |
| FR-035 | T034, T056 | T038, T039, T061, T062 | — |
| FR-036 | T088 | T092, T093 | — |
| FR-037 | T088 | T092, T093 | T100 |
| FR-038 | T034, T056 | T038, T061 | — |
| FR-039 | T089 | T092, T093 | T102 |
| FR-040 | T089 | T092, T093 | T102 |
| FR-041 | T090 | T094 | — |
| FR-042 | T059, T090 | T092, T093 | — |
| FR-043 | T001, T088, T089, T090, T091 | T092, T093 | T103 |
| FR-044 | T026, T027, T029 | T030, T031, T032 | T095 |
| FR-045 | T026, T027, T028 | T030, T031 | — |
| FR-046 | T028, T029 | T030, T031, T032 | T095, T102 |
| FR-047 | T017 | T022, T024 | — |
| FR-048 | T017, T028 | T022, T024, T030, T031 | — |
| FR-049 | T017 | T022, T024 | — |
| FR-050 | T017 | T022, T023 | — |
| FR-051 | T018 | T022, T023 | — |
| FR-052 | T019 | T023, T025 | — |
| FR-053 | T020 | T025 | T003 |
| FR-054 | T016 | T021 | — |
| FR-055 | T082 (**held**) | — (held with F-020; the key's `extractions[]` is built by T021) | T106 |
| NFR-001 | T008, T046 | T015, T052 | T101, T107 |
| NFR-002 | T045 | T049, T050, T051 | — |
| NFR-003 | T069 | T074 | — |
| NFR-004 | T029 | T032 | T100 |
| NFR-005 | T047, T060, T071, T083, T097 | T054, T055, T066, T076, T087 | T098 |
| SC-001 | T036, T045 | T042, T049, T051 | T099 |
| SC-002 | T036, T045 | T042 | — |
| SC-003 | T043, T045 | T049 | — |
| SC-004 | T057 | T064 | T099 |
| SC-005 | T058, T078, T079 | T065, T084, T086 | — |
| SC-006 | T026, T027, T059, T081 | T030, T031, T064, T086 | T096 |
| SC-007 | T068, T069 | T074 | T002, T099 |
| SC-008 | T067 | T072 | — |
| SC-009 | T088, T089, T090 | T092, T093, T094 | T095 |
| SC-010 | T029, T020 | T025, T032 | T095 |
| SC-011 | T017, T019 | T022, T024, T025 | — |
| SC-012 | T016 | T021 | — |
| SC-013 | T082 (**held**) | — (held, DEC-F033-01) | T101, T106 |

Story coverage: Story 1 (T033 to T042), Story 2 (T043 to T055), Story 3 (T056 to T066), Story 4 (T067 to T077), Story 5 (T078 to T087), Story 6 (T017 to T020, T022 to T025, T026 to T032), Story 7 (T016, T021), Story 8 (T088 to T094).

Change-request coverage (one per task): CR-F033-01 T009, T010; CR-F033-02 T011, T012, T013; CR-F033-03 T063, T065; CR-F033-04 T053, T075, T077; CR-F033-05 T014; CR-F033-06 T022 to T025; CR-F033-07 T032.

---

## Dependencies and execution order

### Phase dependencies

- **Phase 1** (T001 to T003): T001 first, before anything else. T002 and T003 follow in either order after T001.
- **Phase 2** (T004 to T015): after Phase 1. It blocks every story. Tests T004 to T008 together; then T009 → T010; T011, T012, T013, T014 after their tests; T015 after T009, T011 and T014.
- **Phase 3** (T016 to T025): after Phase 2. Tests T016 to T020 together; T021 first of the build tasks (the key is written before the items); T022 and T023 after T021; T024 after T022; T025 after T022, T023, T024.
- **Phase 4** (T026 to T032): after Phase 3. Tests T026 to T029 together; T030 and T031 together; T032 after T030 and T031. T032, T039 and T062 each edit `scripts/simulated-access-services.ts`, so they run one after another (T032, then T039, then T062), never together.
- **Phase 5, US1** (T033 to T042): after Phase 4. T038 and T040 together; T039 after T038; T041 after T039 and T040; T042 after T041.
- **Phase 6, US2** (T043 to T055): after Phase 5. T048 → T049 → T050 → T051 → T052; T053 can run beside T048; T054 and T055 after T053 and T051.
- **Phase 7, US3** (T056 to T066): after Phase 4 (needs the notes mock); does not depend on Phases 5 or 6. T061 → T062; T063 before T064 and T065; T066 after T064 and T065.
- **Phase 8, US4** (T067 to T077): after Phase 5 (T038 built the CON-07 read path and T039 the gateway). T072 replaces the stub of T038; T073 beside T072; T074 after T072, T073 and T011; T075 after T073; T076 beside T074; T077 after T075 and T076.
- **Phase 9, US5** (T078 to T087): needs Phase 2 (T009, T010, T011, T014) and Phase 4 for the documents mock; it does not depend on Phases 5 to 8. T084 → T085 → T086; T087 after T086.
- **Phase 10, US8** (T088 to T094): after T038, T061 and T072. T092 and T093 together; T094 after both.
- **Phase 11** (T095 to T107): after every story phase. T095 to T100 can run together; T101 and T102 after them; T103 to T106 after T102; T107 last.

### Within each story

Test tasks first, seen failing; then the build tasks in the order listed; then the checkpoint.

### Parallel opportunities

- Phase 2 tests: T004, T005, T006, T007, T008 together. Build: T012 and T013 together after T011.
- Phase 3 tests: T016, T017, T018, T019, T020 together.
- Phase 4 tests: T026, T027, T028, T029 together; builds T030 and T031 together.
- Phase 5 tests: T033, T034, T035, T036, T037 together; builds T038 and T040 together.
- Phase 6 tests: T043, T044, T045, T046, T047 together.
- Phase 7 tests: T056, T057, T058, T059, T060 together. Phase 7 can run beside Phase 5 and Phase 6 (different folders).
- Phase 8 tests: T067, T068, T069, T070, T071 together; T073 beside T072.
- Phase 9 tests: T078, T079, T080, T081, T082, T083 together.
- Phase 10 tests: T088, T089, T090, T091 together; builds T092 and T093 together.
- Phase 11: T095, T096, T097, T098, T099, T100 together.

## Parallel example: Phase 5 (User Story 1)

```bash
# Tests first, together:
Task: "T033 Failing CSV and template unit tests in tests/unit/migration-csv-reader.test.ts and migration-templates.test.ts"
Task: "T034 Failing CON-07 read contract tests in tests/contract/workbooks-connector-read.test.ts"
Task: "T035 Failing stage tests in tests/system/migration-stage.test.ts"
Task: "T036 Failing check, match and conflict tests in tests/system/migration-check.test.ts and tests/security/migration-match-secrecy.test.ts"
Task: "T037 Failing refusal tests in tests/system/migration-access.test.ts"

# Then, together:
Task: "T038 CON-07 read path in connectors/excel-workbooks/"
Task: "T040 CSV reader and templates in services/bff/src/migration/"
```

## Parallel example: Phase 4 (mocks)

```bash
# Tests first, together:
Task: "T026 Failing notes-mock tests in tests/integration/notes-mock.test.ts"
Task: "T027 Failing workbooks-mock tests in tests/integration/workbooks-mock.test.ts"
Task: "T028 Failing mock state and boundary tests in tests/integration/notes-workbooks-mock-state.test.ts and tests/security/notes-workbooks-mock-boundary.test.ts"
Task: "T029 Failing started-system tests in tests/system/notes-workbooks-started.test.ts"

# Then, the two mocks together:
Task: "T030 Notes mock in mocks/onenote-notes/"
Task: "T031 Workbooks mock in mocks/excel-workbooks/"
```

## Implementation strategy

### MVP first (User Story 1)

1. Phase 1 (contract parse, carried items, baseline) and Phase 2 (access rules, tables, limits, skeleton).
2. Phase 3 (pack, answer key, seeds) and Phase 4 (mocks). This is the **coordinator review point**.
3. Phase 5 (US1). **Stop and check**: a seeded steward stages the pack's ARIA files and the S&E spreadsheet; every row's outcome, reason and conflict line equals the key; a user who is not a steward is refused.

### Incremental delivery

4. US2 (review, load, reconcile, sign-off): a full rehearsal reconciles to the key twice.
5. US3 (OneNote), US4 (export and refresh), US5 (sessions, AI part held), in any order after their prerequisites.
6. US8 (framework rules), then Phase 11 closing tasks, then the G5 pack (a later stage, not part of this list).

Each phase ends at a checkpoint where its tests pass and the earlier phases' tests still pass.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/033-migration-import-and-knowledge/spec.md` | G2-approved (no task changes it) | `92cc668ae574` |
| `specs/033-migration-import-and-knowledge/plan.md` | G3-approved | `03a5fb34c638` |
| `specs/033-migration-import-and-knowledge/data-model.md` | G3-approved | `cf073fa3f123` |
| `specs/033-migration-import-and-knowledge/test-strategy.md` | G3 | `5f8e5640db99` |
| `specs/033-migration-import-and-knowledge/research.md` | G3-approved | `3b7a1714d3de` |
| `specs/033-migration-import-and-knowledge/threat-model.md` | G3-approved | `347d95bc6202` |
| `specs/033-migration-import-and-knowledge/quickstart.md` | G3-approved | `1530a1ad6041` |
| `specs/033-migration-import-and-knowledge/nfr-verification-plan.md` | G3 | `c8470c372f19` |
| `specs/033-migration-import-and-knowledge/contracts/notes-workbooks-ports.md` | G3-approved (1.0.0) | `927e56389552` |
| `specs/033-migration-import-and-knowledge/contracts/migration-screens-ui.md` | G3-approved | `483290dc2c9c` |
| `specs/033-migration-import-and-knowledge/architecture/change-requests.md` | G3 | `63b5b1f79d11` |
| `governance/approvals/033-migration-import-and-knowledge/G3.yaml` | 2026-12-10 | `afb600087655` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd preset | `c7ec60700667` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
