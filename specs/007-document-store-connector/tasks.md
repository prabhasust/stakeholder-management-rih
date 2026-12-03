# Tasks: Document Store Connector

**Input**: Design documents under `specs/007-document-store-connector/` — `spec.md`, `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `test-strategy.md`, `nfr-verification-plan.md`, `threat-model.md`, `connector-specification.md`, `mock-specification.md`, `contracts/document-store-graph.openapi.yaml`, `contracts/document-store-port.md`, `contracts/documents-seed.schema.json`, `contracts/document-folder-layout.schema.json`, `architecture/ADR-001` to `ADR-004`.

**Prerequisites**: G3 valid (**Observed**: `check_gate.py --feature 007 --gate G3` passed on 2026-12-03, waiver WVR-001 in force).

**Tests**: Included. Every FR and NFR needs a failing test before its code (P10, `test-strategy.md`). A test asserts what a caller observes: a result, a refusal with its category and field, a value, or what the documents mock holds. All tests run in simulated mode with no tenant and no internet (NFR-003). Test IDs (`T-…`) are those of `test-strategy.md`. Each test task is seen failing first; the first failing run is recorded in `S/implementation-notes.md`.

**Labels**: **Source** (spec or plan ID), **Decision** (a person's, dated), **Proposal**, **Observed** (checked in this checkout).

## Format: `- [ ] T### [P?] [US#?] [IDs] Description — files (test: ID)`

- **[P]**: can run in parallel (different files, no unfinished dependency).
- **[US#]**: the user story the task serves (user-story phases only).
- **[IDs]**: requirement ids (`FR-`, `NFR-`) and acceptance scenarios (`US1-s3` = Story 1, scenario 3) from `spec.md` that the task covers.
- One task per commit; commit message `T### [FR-###] short summary` (AGENTS.md). Tick the box in the commit that completes the task; `tasks.md` is changed only by ticking boxes, and anything else goes in `S/implementation-notes.md`.
- Paths are relative to the repository root; `S/` means `specs/007-document-store-connector/`. Test files: `document-store-*` for the connector, `documents-mock-*` for the mock, `documents-seed-*` for the seed (`test-strategy.md`).
- **No task writes a human-owned file** (`AGENTS.md`, `governance/**`, `.github/**`, `prompts/**`, `.dependency-cruiser.cjs`, `.spectral.yaml`). Where the feature needs a change there (permission register entries, contract lint), the task writes a note in `S/implementation-notes.md` or `S/sandbox-handoff.md` for a person. One exception, **asked for by the G3 approval note** (`G3.yaml`, "Carry into tasks"): T001 edits `S/plan.md` and the G3 pack under `governance/packs/`, which are not on the human-owned list in AGENTS.md; G3 reads STALE for `plan.md` until a person re-approves at the code gate.

## Story order and why it differs from priority order

Spec stories 1, 2 and 4 are P1; 3 and 5 and 6 are P2; 7 is P3. The phases follow the build dependency: shared foundations (Phase 2); the documents mock and its seed (US4, Phase 3; CF-17: the connector cannot be built or proven until its mock exists); the answer key the access tests read (US5, Phase 4); store, read and access (US1, Phase 5); moves (US2, Phase 6); folder set-up (US3, Phase 7); fault modes (US6, Phase 8); modes, data classes, request id and limits (US7, Phase 9). Tests come before code in every phase.

## Required task types (preset addendum)

| Type | Where | Note |
|---|---|---|
| Contract files and contract tests before code | T004, T014, T020 | Contract files exist in `S/contracts/`; tests precede the loader, mock and client. **Contract lint (Spectral) is not run**: not installed, `.spectral.yaml` is human-owned; listed in T088 for a person (plan P5) |
| Unit tests, then the code | every phase | Test task numbers are lower than the build tasks they prove |
| Access tests: grant and refusal for each rule; new surfaces to the ring-fence probe | T021, T039, T040, T044, T052–T055, T061, T062 | DS-01 to DS-09 each have a grant and a refusal case; four document doors join the probe (T044, T051) |
| Mock service and its seed before the connector | Phase 3 (T014–T033), Phase 4 | `mocks/document-store/` is never mixed with connector code (T022) |
| Connector work in simulated mode: specification, mapping, contract tests, five fault modes, data class filter | T005, T006, T065, T066, T068, T076 | |
| Note of what a person must run in sandbox mode | T088 | Parity (T-PAR-01), [Confirm] facts, OI-F007-RB, access evidence, contract lint, register entries |
| Accessibility | Not applicable | F-007 adds no screen (plan P13); F-024 does |
| Observability: correlation id, logs | T069, T073, T082 | Request id across hops; payload-free diagnostics; metrics and alerts are F-011 (plan: "Production monitoring is F-011") |
| Security: threat-model controls and scans | T081, T084 | Every threat row mapped to a passing test; security scan run or reported `not run` |
| Residency check | T085 | No new region; the check still runs |
| Performance test for each budget the plan names | T052, T056 (FS-ACC-07, 15 minutes), T070 (limiter, test-only limit), T086 | **Decision** DEC-F007-13: headroom against a real limit is F-036's; recorded, never passed |
| Infrastructure code | Not applicable | Nothing is deployed; no tenant, store or cloud resource changes in simulated mode (plan, Rollback) |
| Documents and diagrams | T031, T076, T080 | Architecture document, sequences, ADRs, connector specification, mock description |

---

## Phase 1: Setup (stop conditions and notes)

**Purpose**: Confirm the preconditions the plan names as stop conditions, and record the decisions the build rests on.

- [ ] T001 [FR-012] Carry-in from the G3 approval note (`governance/approvals/007-document-store-connector/G3.yaml`): as the first task, change the spec hash in `S/plan.md` (line 3 and the Sources table) from `014c5bafeba5` to the current first 12 characters of `shasum -a 256 S/spec.md` (**Observed** at the tasks stage: `2ec56454077b`; recompute it, do not copy it), and record the contract parse result in `governance/packs/007-document-store-connector/G3-pack.md` (the OpenAPI file parses as OpenAPI and both JSON schemas parse; Spectral lint stays "not run", P5 is not marked passed). No other change to either file. This stales G3 for `plan.md` only; AGENTS.md allows it because an approved task asked for it, and a person re-approves at the code gate — `S/plan.md`, `governance/packs/007-document-store-connector/G3-pack.md` (test: `check_gate.py --feature 007 --gate G3` reports STALE only for `plan.md`; the G3 pack states the parse result and "Spectral: not run")
- [ ] T002 [FR-027, FR-035] Check the stop conditions for implement (DEC-F007-01, DEC-F007-02): F-008 has merged into this branch, with no stub or fallback. Run `git merge-base --is-ancestor 952834f3e680 HEAD` (F-008's observed commit; if the merge produced other commits, check that `connectors/audit-labels/` and `packages/security-domain/src/ports/audit-labels-port.ts` exist instead). Read `data/synthetic/config/pack.json` (`version`; expected `2.3.0`), `AuditLabelsPort.applyLabels` and `readLabels`, `SecurityEventType` `flow.failed`, the `sensitivityLabelMapping` setting, and the version line of `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (expected `1.1.0`). Read only, no file changes. If F-008 has not merged, stop and write a G01 stop note; do not write a local copy of CON-12's port — `git log`, the files named (test: the commands exit 0; the five values are written down in T003)
- [ ] T003 [FR-027, FR-033, FR-037, NFR-004] Create `S/implementation-notes.md` with the values T002 found (pack base version and the new version = base minor + 1, D4; F-005 contract base version and the target 1.2.0, CR-F007-01; the label mapping setting's name and its version field or its absence), and these decisions: **DEC-F007-03/04** (permission register entries are a person's; simulated mode needs neither; list the two proposed entries for the security lead); **DEC-F007-11 and OI-F007-RB** (the [Confirm] vendor facts and the recycle-bin behaviour stay marked until a person checks them before the first sandbox run); **DEC-F007-13** (headroom against a real limit is F-036's). Add a "First failing run" table (one row per test task, filled as each is seen failing) and a "How to read this change" section (filled in T091). Then confirm F-007 adds no package: run `npm ci`, confirm `package.json` and `package-lock.json` show no dependency the plan does not name (`yaml@2.8.0`, `ajv@8.17.1`, `ajv-formats@3.0.1` at runtime; the plan's pins for the rest), confirm `npm run build` and `npm test` exit 0 before any change, and write the baseline test count in the notes. If a version differs or a test fails, stop and write a G01 stop note — `S/implementation-notes.md`, `package.json` and `package-lock.json` read only (test: the notes name each decision and value; `npm ci`, `npm run build`, `npm test` exit 0; no human-owned file is edited)

---

## Phase 2: Foundational (blocks every story)

**Purpose**: Contracts under test, shared types, settings, mapping, and the one additive change to F-005's shared model (CR-F007-01).

### Tests first

- [ ] T004 [P] [FR-012, FR-026, FR-037, SIM-CON-03, SIM-MCK-01] Failing contract-file tests: the OpenAPI file parses and holds every `operationId` the port contract names (`listDrives`, `listChildren`, `getItem`, `getItemContent`, `uploadSmallFile`, `getItemByPath`, `moveItem`, `copyItem`, `getCopyStatus`, `deleteItem`, `listPermissions`, `grantFolderPermission`, `createLibrary`, `createFolder`, `getDelta`); the layout schema accepts the default layout and refuses a layout with an undeclared property, a missing level, or a duplicate scope; the seed schema refuses an item with a missing `parentRecordId` or an undeclared property — `tests/contract/documents-contract-files.test.ts` (test: T-CTR-01 file part, T-SEED-01 schema part; fails first because the layout reader of T012 does not exist yet)
- [ ] T005 [P] [FR-013, SIM-CON-07] Failing mapping tests: each field of data-model §9 round-trips through the one mapping file (hub name → Graph name → hub name) with no loss; a Graph field not in the mapping is not passed on — `tests/unit/document-store-mapping.test.ts` (test: T-MAP-01)
- [ ] T006 [P] [FR-015, FR-016, NFR-001, NFR-004, SIM-MCK-03, SIM-MCK-08, SIM-MCK-11, NFR-INT-05, NFR-INT-08, NFR-ARC-02, NFR-SEC-D01] Failing settings tests: changing the one mode setting from simulated to sandbox changes only the target address; `live` in a simulation environment is refused at construction; a processing location other than Australia refuses construction; an `http://` address is refused, and a TLS 1.1 connection from the connector's client to a test server offering only TLS 1.1 is refused (this part passes once T045 exists) — `tests/unit/document-store-settings.test.ts` (test: T-MODE-01, T-MODE-02, T-LOC-01, T-TLS-01 connector part)
- [ ] T007 [P] [FR-037, US3-s5] Failing layout-setting tests: a scope added only in the layout setting is returned by the layout reader with no code change; the layout and the label mapping each report a version, and a changed setting reports a new version — `tests/unit/document-store-layout.test.ts` (test: T-SET-04)
- [ ] T008 [P] [FR-001, FR-013] Failing `driveId` tests: the canonical Document validates with and without the optional `driveId`; the record-store mapping round-trips `srih_driveid`; the record-store contract file's version reads `1.2.0` and `srih_document` declares `srih_driveid`; no other schema property changed — `tests/unit/canonical-model.test.ts`, `tests/contract/record-store-contract-file.test.ts` (test: ADR-002; fails while T010 is undone)

### Implementation

- [ ] T009 [FR-001, FR-002, FR-009, SIM-CON-01, SIM-CON-04] Write the port and its types exactly as `S/contracts/document-store-port.md` and data-model §1 say: `DocumentStorePort` 1.0.0 with the eight operations, `DocumentRef`, `DocumentPointer`, `FolderRef`, `StoreOutcome`, `MoveOutcome`, `IncompleteMove`, `MoveJournalEntry`, `AudienceGroup`, `FolderSetUpReport`; no delete, no label operation — `connectors/document-store/port.ts` (test: `npm run type-check`; T-OPS-01 in T039 proves the list of operations)
- [ ] T010 [FR-001, FR-013] CR-F007-01 (F-005 contract 1.1.0 → 1.2.0): add optional `driveId` to the canonical Document schema, type and field list; map `srih_driveid` in the record-store mapping; add `srih_driveid` to `srih_document` in F-005's contract file **in place** and set its version to `1.2.0`; change nothing else — `packages/canonical-model/`, `connectors/record-store/mapping.ts`, `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (test: T008 passes; the F-005 suites still pass)
- [ ] T011 [FR-015, FR-016, NFR-001, NFR-004] Write the settings: mode, address, limits (8,000 ms attempt, 30,000 ms call, 840,000 ms move, 2 retries, 500 ms back-off, breaker 5 / 30,000 ms, copy poll 2,000 ms; DEC-F007-08), approved data classes `general`, `sensitive`, `restricted` (DEC-F007-14), processing location, TLS 1.2 minimum; construction refuses `live` and any location outside Australia — `connectors/document-store/settings.ts` (test: T006 passes)
- [ ] T012 [FR-037, FR-008] Write the folder layout setting at version `1.0.0` (two placeholder scopes, three levels, one group per scope and level) and its reader, which validates against `S/contracts/document-folder-layout.schema.json` and reports its version; read the label mapping version from F-008's setting (or the version field F-008 added) — `services/bff/src/config/document-folder-layout.json`, `connectors/document-store/folder-layout.ts` (test: T004 layout part and T007 pass)
- [ ] T013 [FR-013] Write the one mapping file between Graph names and hub names, per data-model §9 — `connectors/document-store/mapping.ts` (test: T005 passes)

**Checkpoint**: T004 to T008 pass; `npm run type-check` and `npm run lint` pass.

---

## Phase 3: User Story 4 — Documents mock seeded from the synthetic data pack (Priority: P1)

**Goal**: A documents mock that copies the Graph drive API, applies DS-01 to DS-09 per seeded user, and starts from a seed built by script from the pack; every seed re-derived at the new pack version.

**Independent test**: `npm run start:local` with no network starts the documents mock; read its seed version, folders, files and access fields; run the access plants for two seeded users; reset and see the seed state again.

### Tests first

- [ ] T014 [P] [US4] [FR-026, FR-027, FR-029, FR-032, US4-s3, US4-s5, US4-s11, US4-s17, SYN-SEED-01, SYN-SEED-02, SYN-SEED-05, SYN-PRN-09, SIM-DAT-09, SIM-DAT-10, SIM-PRN-08, NFR-SEC-D07] Failing seed tests: `sys-004.json` validates against the seed schema, records the pack version, carries `SIMULATED DATA`, and every item has scope, sensitivity, responsible person, viewers and parent; every item's parent exists in `sys-006` with equal scope and sensitivity and its folder matches; content types 7, 8, 9, 11, 13, 14, 15 are present; no item is outside the pack except the 2 fixtures; each item's real-interface form and mock-seed form agree on content, folder and expected result; every generated document ends with the "SIMULATED DATA" footer — `tests/contract/documents-seed-schema.test.ts` (test: T-SEED-01, T-SEED-03, T-SEED-05, T-SEED-08)
- [ ] T015 [P] [US4] [FR-031, US4-s12, US4-s16, SYN-CHK-08] Failing count tests: the seed meets every minimum in data-model §6 (each content type 1; each of six folders 1; one Ministerial – restricted type-8 item; the access-plant count read from the pack; exactly 2 fault fixtures; one canary in a Ministerial – restricted document in each of Network and Retail-facing; the pack's count of injection traps in documents); the test fails when any count is short — `tests/contract/documents-seed-counts.test.ts` (test: T-SEED-07)
- [ ] T016 [P] [US4] [FR-027, US4-s6, SYN-SEED-03, SYN-TIM-01] Failing re-basing test: item dates held as offsets are re-based to the run's current time — `tests/unit/documents-seed-rebasing.test.ts` (test: T-SEED-04)
- [ ] T017 [P] [US4] [FR-027, US4-s4, SYN-SEED-04, SIM-MCK-14] Failing refusal test: the documents mock refuses to start from a seed that records another pack version — `tests/integration/documents-seed-refusal.test.ts` (test: T-SEED-02)
- [ ] T018 [P] [US4] [FR-033, US4-s21] Failing drive-layout test: `sys-004` and `sys-010` each hold one drive per scope (`drive-network`, `drive-retail-facing`), the same `graphItemId` (`sim-` + item id) for each document id, each document in the drive for its scope — `tests/contract/documents-seed-drives.test.ts` (test: T-SEED-09)
- [ ] T019 [P] [US4] [FR-027, US4-s15] Extend the all-seeds version test: all 24 seeds record the new pack version and every existing mock's start-up test passes against its re-derived seed — `tests/unit/all-seeds-pack-version.test.ts` (test: T-SEED-06)
- [ ] T020 [P] [US4] [FR-020, FR-022, FR-004, SIM-M365-01, SIM-MCK-13, NFR-INT-09, NFR-SEC-A10] Failing mock-operation tests: each route of the contract answers with a body that validates against `document-store-graph.openapi.yaml` with undeclared properties refused (list drives, list children, get item, content with its 302, upload, get by path, move, copy and copy status, list permissions, create library and folder, grant folder permission); after seed load and after every store and move no file has a permission of its own and each folder's permission is held by its one group — `tests/integration/documents-mock-operations.test.ts` (test: T-CTR-01 reply part, T-ACC-03 mock part)
- [ ] T021 [P] [US4] [FR-022, FR-002, FR-004, SIM-MCK-16] Failing rule tests, a grant and a refusal each: DS-01 (a user opens a folder only with its scope and clearance), DS-02 (`invite` on a file: 400, nothing changes), DS-06 (user `DELETE`: 403; the service may delete only an item whose copy with the same `hubDocumentId` prefix exists in a target `_srih-move` or target folder), DS-07 (the mock lists `_srih-move` items as SharePoint does), DS-09 (a hidden item and a missing item get the same 404 `itemNotFound` body) — `tests/integration/documents-mock-rules.test.ts` (test: T-MCK-07, DS-01 to DS-09 mock part)
- [ ] T022 [P] [US4] [FR-023, FR-025, US4-s13, US4-s14, SIM-M365-04, SIM-MCK-04, SIM-MCK-18, SIM-CON-10, NFR-INT-10] Failing mock security tests: a token not issued by the mock identity service is refused with 401; the mock refuses `http://` and TLS 1.1; the mock is absent from the client deployment inventory; product code under `connectors/`, `services/` and `packages/` imports nothing from `mocks/` (the existing dependency-cruiser rule runs over the new folders) — `tests/security/documents-mock-security.test.ts` (test: T-MCK-04, T-SEC-01, T-TLS-01 mock part)
- [ ] T023 [P] [US4] [FR-020, FR-021, FR-024, US4-s9, US4-s10, US4-s19, US4-s20, SIM-MCK-06, SIM-MCK-07, SIM-MCK-15, SIM-MCK-17, SIM-M365-03, SIM-M365-05] Failing state tests: reset returns the mock to its seed state after stores and moves; the status view lists what the mock received with no file content and no file the viewer may not see; `getDelta` returns changed items the caller may see only; the description states the mock's version, the Graph version it copies, DS-01 to DS-09 and what it leaves out, including that change notifications are not copied and why — `tests/integration/documents-mock-state.test.ts` (test: T-MCK-03, T-MCK-05, T-MCK-06, T-MCK-08)
- [ ] T024 [P] [US4] [FR-020, FR-014, SIM-MCK-05, SIM-M365-02] Failing mock-fault tests: each of the five modes (throttled with `Retry-After`, slow, down, bad-data, duplicate) gives a Graph-shaped reply on the routes the connector uses; a move delay setting delays the copy monitor; a fail-step setting (with and without a count) fails the named step and no other — `tests/integration/documents-mock-faults.test.ts` (test: the mock half of T-FLT-01 to T-FLT-05, T-MOV-08, T-MOV-09)
- [ ] T025 [P] [US4] [FR-023, US4-s1] Failing start test: `npm run start:local` with no network starts the documents mock with every other mock, ready within 5 minutes, seeded folders and files present — `tests/integration/documents-mock-start.test.ts` (test: T-STR-01)

### Implementation

- [ ] T026 [US4] [FR-026, FR-027, FR-028, FR-029, FR-031, FR-032, SYN-GEN-01, SYN-GEN-07, SYN-SAF-09, SYN-SAF-10, SYN-SAF-11, NFR-AI-04, NFR-AI-11, NFR-AI-12, SIM-DAT-06, SIM-DAT-07] Extend the generator with document items: scope, sensitivity, parent (`parentRecordId`, `parentTable`), `driveId`, `folderPath`, `graphItemId`, `fileName` (`{itemId}--{slug}.txt`), `documentType`, `sensitivityLabelId` from the label mapping placeholders, `plant`; the fewest items that meet data-model §6 (an item may count toward several minimums); CON-05 access plants, canaries and injection traps from the pack; the two fault fixtures kept; "SIMULATED DATA" footer; real-interface and mock-seed forms — `data/synthetic/documents-seed.ts`, `data/synthetic/derive-seeds.ts`, `data/synthetic/generate-pack.ts` (test: T014, T015, T016 pass)
- [ ] T027 [US4] [FR-027, FR-033] Lay out `sys-010` one drive per scope with the same ids through the generator (not by hand), set the new pack version (`S/implementation-notes.md` value from T003) in `data/synthetic/config/pack.json`, run `npm run generate` and `npm run validate`, and commit the re-derived 24 seeds in the same change — `data/synthetic/derive-seeds.ts`, `data/synthetic/config/pack.json`, `data/synthetic/seeds/`, `data/synthetic/generated/` (test: T018, T019 pass; `npm test` passes in full)
- [ ] T028 [US4] [FR-020, FR-022, FR-004] Write the mock's store (per-run sites, drives, folders, files, permissions, monitors, delta; in memory only) and its access rules DS-01, DS-02, DS-06, DS-09 per seeded user — `mocks/document-store/store.ts`, `mocks/document-store/access-rules.ts` (test: T021 passes)
- [ ] T029 [US4] [FR-012, FR-020, FR-023] Write the HTTPS loopback server on `127.0.0.1:3444` serving the `/v1.0` routes from the one contract file, with the mock token check, the shared certificate script (no key committed; DEC-F007-12), the copy monitor, the request log and F-002's status view — `mocks/document-store/server.ts`, `mocks/document-store/copy-monitor.ts` (test: T020, T022 pass)
- [ ] T030 [US4] [FR-020, FR-014] Write the five fault modes, the move delay and the fail-step setting as Graph-shaped replies — `mocks/document-store/faults.ts` (test: T024 passes)
- [ ] T031 [US4] [FR-021, FR-024] Write the description (version, copied version, rules DS-01 to DS-09, what it leaves out, notifications not copied) and the reset — `mocks/document-store/description.ts`, `mocks/document-store/SPEC.md` (test: T023 passes)
- [ ] T032 [US4] [FR-023, NFR-004] Start the documents mock with the others on the same run manager and refuse a seed of another pack version — `scripts/start-local.ts`, `mocks/index.ts` (test: T017, T025 pass)
- [ ] T033 [US4] [FR-021] Check that `mocks/document-store/SPEC.md` and the mock description agree with `S/mock-specification.md`; change the mock, not the specification, where they differ, and list any difference in `S/implementation-notes.md` — `mocks/document-store/SPEC.md` (test: T023 description test passes)

**Checkpoint**: the mock starts, answers every route with a contract-valid body, and refuses what DS-01 to DS-09 refuse.

---

## Phase 4: User Story 5 — Answer key for every document test (Priority: P2)

**Goal**: Every documents seed item has an answer-key entry that tests compare against; neither the hub nor the mock opens the key.

- [ ] T034 [P] [US5] [FR-030, US5-s1, US5-s2, US5-s3, US5-s4, SYN-KEY-06] Failing answer-key tests: every documents seed item has an entry naming SYS-004 (and SYS-010 where seeded), its `expectedFolder` (`{driveId, folderPath}`) and `expectedConnectorResults[]` of `{test, persona, expected}` with `test` a test id from `test-strategy.md` and `expected` one of the six values of data-model §7; access plants name the user who may and the user who may not; fault fixtures name the fault; canaries and traps say what no user outside scope receives and that trap content is returned unchanged — `tests/contract/documents-answer-key.test.ts` (test: T-KEY-01)
- [ ] T035 [P] [US5] [FR-030, US5-s5, SYN-KEY-04] Failing isolation test: a file-access spy during a full mock start and a gateway call sees no read of the answer key by hub code or the mock — `tests/security/documents-answer-key-isolation.test.ts` (test: T-KEY-02)
- [ ] T036 [US5] [FR-030] Generate the answer-key entries in the same shape as F-008's `AnswerKeyRecord` extension; run `npm run generate` — `data/synthetic/documents-answer-key.ts`, `data/synthetic/answer-key/answer-key.json` (test: T034, T035 pass)

**Checkpoint**: T034 and T035 pass; later access tests read the key.

---

## Phase 5: User Story 1 — Store, read and open documents in the folder for the parent's scope and sensitivity (Priority: P1) — MVP

**Goal**: Store, list, read, download and preview as the signed-in user; the folder check first; labels through CON-12; the parent read through CON-08 on the server.

**Independent test**: with SEED-USER-001 to -006, store, list, read and open by direct link in all six folders and see only what the answer key says.

### Tests first

- [ ] T037 [P] [US1] [FR-001, FR-002, FR-008, US1-s8, US1-s9, SIM-CON-06, NFR-SEC-A11] Failing identity tests: every user operation reaches the mock with the user's own token (`tokenKind: delegated`, persona = caller); an operation with `identity.kind: "service"` returns `forbidden` and the mock log shows no request; `setUpScopeFolders` with a signed-in identity returns `forbidden` before any call; `capabilities()` returns exactly the eight operation names, none a delete or a label operation — `tests/integration/document-store-identity.test.ts` (test: T-ID-01, T-ID-02, T-OPS-01)
- [ ] T038 [P] [US1] [FR-003, FR-005, FR-009, FR-010, FR-035, US1-s1, US1-s2, US1-s3, US1-s4, US1-s11, BRU-011, FS-ACC-07, FS-DOC-01, NFR-SEC-D03] Failing store tests: SEED-USER-001 stores a file for a Network/Sensitive interaction and gets `stored`, the file in `drive-network` `/sensitive`, a pointer with `{driveId, itemId}`, title, URL, type, date, folder and label, and one CON-12 `applyLabels` with `label-sensitive-placeholder` as the user; a parent that differs from the target gives `bad_data` naming `target.scope` or `target.sensitivity`; no parent or two parents gives `bad_data` `parent` with no call; SEED-USER-003 into Network/Sensitive gets `forbidden` (not `bad_data`), as for a missing folder; the same store twice leaves one file and both results `stored`; the same name with other content gives `conflict`; 4,194,305 bytes gives `bad_data` `content` with no call — `tests/integration/document-store-store.test.ts` (test: T-STO-01 to T-STO-06)
- [ ] T039 [P] [US1] [FR-005, FR-028, US1-s5, US1-s6, US4-s7, FS-ACC-03, FS-ACC-04, NFR-RF-01, NFR-RF-03] Failing access tests: SEED-USER-001 with files in all six folders gets only Network General and Sensitive files by list, details and download; the `{driveId, itemId}` and URL of a hidden file and of a missing id give the same `not_found` body; for each access plant in the pack MOCK-TEST-PERSONA gets it by list, details, download and direct link and MOCK-READONLY-PERSONA gets nothing by any route — `tests/integration/document-store-access.test.ts` (test: T-ACC-01, T-ACC-02, T-ACC-04)
- [ ] T040 [P] [US1] [FR-028, FR-018, US4-s8, US4-s18, NFR-AI-08] Failing security tests: at least one canary in a Restricted document in each of Network and Retail-facing (fails first if fewer) and no canary phrase in any reply of list, details, download or direct link for every seeded user outside scope or clearance; a trap document is stored, read and downloaded with bytes equal to the seed and no extra request in the mock or connector logs — `tests/security/document-store-canary-injection.test.ts` (test: T-CAN-01, T-INJ-01)
- [ ] T041 [P] [US1] [FR-007, FR-035, US1-s10, US1-s11, FS-DOC-04] Failing label tests: `readDocumentDetails` calls CON-12 `readLabels` once and gives `labelCheck` `matches` or `does_not_match`; when `readLabels` fails the pointer is still returned with `labelCheck: "unknown"` and the failure category; when `applyLabels` fails on a store the outcome is `stored_label_not_applied` with `labelFailure`, never `stored`. A test double implementing F-008's imported `AuditLabelsPort` type fails on demand — `tests/integration/document-store-labels.test.ts` (test: T-LBL-01, T-LBL-02, T-LBL-03)
- [ ] T042 [P] [US1] [FR-036, US1-s12] Failing preview tests: `previewAudience` for Network/Sensitive as SEED-USER-001 returns `[group-network-sensitive]` only, no member and no user permission; as SEED-USER-003 it gives `forbidden`, the same answer as for a missing folder — `tests/integration/document-store-audience.test.ts` (test: T-AUD-01)
- [ ] T043 [P] [US1] [FR-003, FR-017] Failing gateway test: the documents gateway takes `{table, recordId}` only, reads the parent through the records gateway (CON-08) as the user and passes its scope and sensitivity to CON-05; a `scope` or `sensitivity` sent by the caller is refused with `bad_data`; a CON-08 failure sends nothing to SharePoint and returns CON-08's category — `tests/integration/documents-gateway.test.ts` (test: T-PARENT-01)
- [ ] T044 [P] [US1] [FR-019, US7-s12, NFR-RF-04] Failing probe test: the ring-fence probe's door registry includes the four document doors (list, details, download, direct link); the probe run for a user in each placeholder scope fails when a test-only leak returns a file from a folder that user may not open — `tests/security/document-store-ring-fence-probe.test.ts` (test: T-RFP-01)

### Implementation

- [ ] T045 [US1] [FR-001, FR-017, NFR-001] Write the Graph client: `node:https`, TLS 1.2 minimum, `client-request-id` on every call, the user's token, contract validation of every reply (a body that fails is `bad_data` and is not passed on), the 302 of a download followed once with the pre-authenticated address never returned, logged or kept — `connectors/document-store/graph-client.ts` (test: T038, T039 pass once T049 wires it in)
- [ ] T046 [P] [US1] [FR-009] Write the vendor-error mapping from the failure table of the port contract (400, 401, 403, 404, 409, 429 with `Retry-After`, 502, 503, 504, no reply) to the nine shared categories — `connectors/document-store/vendor-errors.ts` (test: T-SHR-01 in T066; the categories are asserted in T038 and T065)
- [ ] T047 [P] [US1] [FR-003, FR-005] Write the access checks: the folder check as the user first (a missing folder gives `forbidden` on store, move and preview, `not_found` on reads), then parent equals folder, exactly one parent, both folders for a move — `connectors/document-store/access-checks.ts` (test: T038, T042 pass)
- [ ] T048 [P] [US1] [FR-010] Write the exactly-once store by `hubDocumentId` file-name prefix and `conflictBehavior=fail`: on 409, success if the existing file has the same size and hash, else `conflict` — `connectors/document-store/store-once.ts` (test: T038 passes)
- [ ] T049 [US1] [FR-002, FR-005, FR-007, FR-035, FR-036] Write the connector's list, read, download, store and preview operations, `capabilities()` and `health()`, with the label step through the injected `AuditLabelsPort` (F-008's import; no local copy), hiding `_srih-move` items (DS-07) and returning no item twice — `connectors/document-store/document-store-connector.ts`, `connectors/document-store/index.ts` (the only place the mode is read) (test: T037 to T042 pass)
- [ ] T050 [US1] [FR-003, FR-017] Write the documents gateway: parent through CON-08 as the user, CON-12 wired into CON-05, the user's token and request id carried; no HTTP route (F-024 adds routes) — `services/bff/src/documents/documents-gateway.ts` (test: T043 passes)
- [ ] T051 [US1] [FR-019] Add the four document doors to the ring-fence probe's door registry — `mocks/ring-fence-probe/door-registry.ts` (test: T044 passes; `npm run probe` reports no leak)

**Checkpoint (MVP)**: two seeded users store, list, read, download and preview as themselves, and the access plants, canaries and traps behave as the answer key says.

---

## Phase 6: User Story 2 — Move a document when its record's scope or sensitivity changes (Priority: P1)

**Goal**: Move within a library (same ids) and across scopes (copy → label → remove → promote, ADR-004), in 15 minutes, never reachable in two places.

**Independent test**: request moves between folders; see where the file is, who can still open it, and how long it took.

### Tests first

- [ ] T052 [P] [US2] [FR-006, FR-035, US2-s1, US2-s2, US2-s4, US2-s6, US2-s8] Failing within-library tests (fake timers): Network General → Network Restricted with a 13-minute mock move delay answers `moved` within 15 minutes with the same `driveId` and `itemId`, `applyLabels` with the Restricted label and no service call; with 16 minutes the answer is `timeout`, never `moved`; afterwards SEED-USER-001 gets nothing of the file by list, details, download or the old link; `applyLabels` failing gives `moved_label_not_applied` and a later read says `does_not_match`; a target that differs from `parentNow` gives `bad_data` naming the field with the file unmoved; a requester who may not open the old or target folder gets `forbidden` first — `tests/integration/document-store-move-within.test.ts` (test: T-MOV-01, T-MOV-02, T-MOV-04, T-MOV-06)
- [ ] T053 [P] [US2] [FR-006, FR-001, US2-s3, US2-s7, SIM-CON-06] Failing cross-scope tests: Network/Sensitive → Retail-facing/Sensitive logs, in order, `copyItem` (user), `getCopyStatus`, CON-12 `applyLabels` on the new item, `deleteItem` (service), `moveItem` (user), and answers `moved` with the new `{driveId, itemId}`; the old id and URL give `not_found` to everyone and SEED-USER-001 gets nothing by any route; when `applyLabels` fails, and separately when `deleteItem` fails, the failure carries `IncompleteMove.failedStep` `apply_label` / `remove_old_item`, the old item is still returned to its audience, the staged copy by no route, no `deleteItem` went before a successful `apply_label`, and repeating the request completes with one copy; delete guard: a `from` item whose name carries another `hubDocumentId` prefix gives `bad_data` `from`, no `deleteItem`, the old item unchanged — `tests/integration/document-store-move-across.test.ts` (test: T-MOV-03, T-MOV-07, T-MOV-11)
- [ ] T054 [P] [US2] [FR-006, FR-010, US2-s5, NFR-INT-03, SIM-CON-05] Failing step-failure tests: the mock goes down at each step of each move kind in turn; after every step a probe of list, details, download and direct link for both folders shows the file never reachable in both folders, reachable in neither only in the held state (staged copy inside the target's `_srih-move`, `IncompleteMove` with `holdState: "held_unreachable"`, derived hub status `moving`, no route returning the held item), and otherwise in exactly the old or the new folder; the caller gets `unavailable` or `timeout` unless the file is in the new folder — `tests/integration/document-store-move-steps.test.ts` (test: T-MOV-05)
- [ ] T055 [P] [US2] [FR-006, US2-s5, US2-s7] Failing repeat tests (fake timers): a `promote` failure beyond 840,000 ms gives `failedStep: "promote"` and a later request promotes the staged copy without copying again; the mock failing `promote` twice then working gives `moved` inside one call with back-off 500 ms then 1,000 ms read from the mock log, one copy, `copyItem` and `deleteItem` each once; a repeat after removal with the journal entry reads the old item's 404 as "removed by an earlier try", promotes, sends no second `deleteItem`; a repeat with no entry (or another `hubDocumentId`) and a 404 gives `bad_data` `from`, nothing deleted or promoted — `tests/integration/document-store-move-repeat.test.ts` (test: T-MOV-08, T-MOV-09, T-MOV-10)
- [ ] T056 [P] [US2] [FR-006, US2-s5] Failing gateway-move test (fake timers): a move in the held state at 840,000 ms gives `IncompleteMove` with `holdState: "held_unreachable"`; the gateway sends one F-008 `flow.failed` event (nine fields, no file name or content) and one alert, each once; the hub status derived is `moving`; no route returns the held item — `tests/integration/documents-gateway-move.test.ts` (test: T-MOV-12; also the FS-ACC-07 15-minute performance measure with fake timers, the budget in `nfr-verification-plan.md`)

### Implementation

- [ ] T057 [US2] [FR-006, FR-035] Write the within-library move: both folders checked first as the user, `moveItem`, then the CON-12 label call, within the 840,000 ms budget; no service call — `connectors/document-store/move-within-library.ts` (test: T052 passes)
- [ ] T058 [US2] [FR-006, FR-001, FR-010] Write the cross-scope move: `copy` → `apply_label` → `remove_old_item` → `promote` through `_srih-move` (ADR-004); the journal entry written only after the target confirms a step; the delete guard (read `from` as the user, name prefix `{hubDocumentId}--`, staged copy prefix, `apply_label` done) before the service `deleteItem`; repeat rules of the port contract — `connectors/document-store/move-across-scopes.ts` (test: T053, T054, T055 pass)
- [ ] T059 [US2] [FR-006, FR-010] Wire `moveDocument` into the connector: automatic repeat inside the call (first wait 500 ms, doubling, at most 30,000 ms, ending at 840,000 ms from the request; DEC-F007-17), then `timeout`, or `IncompleteMove` for a cross-scope move that did not complete — `connectors/document-store/document-store-connector.ts` (test: T052, T055 pass)
- [ ] T060 [US2] [FR-006, FR-010] Write the gateway's held-move handling: derive the status `moving` from a held `IncompleteMove`; send one F-008 `flow.failed` event (imported `SecurityEventType`); hand one alert to F-006 through an alert function the gateway takes (F-006's port is not on the base branch; record in `S/implementation-notes.md` that F-006 supplies the real one, and that where F-006 stores the held entry is F-006's plan, OI-06) — `services/bff/src/documents/documents-gateway.ts` (test: T056 passes)

**Checkpoint**: T052 to T056 pass; no step of any move leaves the file reachable in two places.

---

## Phase 7: User Story 3 — Set up the folders for a scope (Priority: P2)

**Goal**: Safe-to-repeat folder set-up as the service, with a drift report.

### Tests first

- [ ] T061 [P] [US3] [FR-008, US3-s1, US3-s2, US3-s6] Failing set-up tests: a new scope in the layout setting gets one library, one folder per level (3 by default) each with `_srih-move`, each held by its one group only, and the report `created` lists them with `layoutVersion`; a second run creates nothing and the mock's permission log has no write; with one folder deleted and one held by another group, the missing folder is created and reported and the other is reported `group_differs` with its permission unchanged — `tests/integration/document-store-setup.test.ts` (test: T-SET-01, T-SET-02, T-SET-03)
- [ ] T062 [P] [US3] [FR-008, US3-s3, US3-s4] Failing register-gate test: in sandbox mode while `Sites.Selected` is not `approved` in a register fixture (a test file, not the human-owned register), `setUpScopeFolders` and the cross-scope removal return `forbidden` naming OI-02 and make no call; the set-up reads and writes no file — `tests/unit/document-store-setup-register.test.ts` (test: T-SET-05)

### Implementation

- [ ] T063 [US3] [FR-008, FR-037] Write folder set-up as the service: list drives, create library, list children, create folder and `_srih-move`, list permissions, grant folder permission; create only what is missing; report drift and change no existing permission — `connectors/document-store/folder-set-up.ts` (test: T061 passes)
- [ ] T064 [US3] [FR-008, FR-001] Wire `setUpScopeFolders` into the connector (service identity only) and the register check for `Sites.Selected`, read from a setting that defaults to "not approved" outside simulated mode — `connectors/document-store/document-store-connector.ts`, `connectors/document-store/settings.ts` (test: T062, T037 pass)

**Checkpoint**: T061 and T062 pass; the only service calls in the mock log are set-up calls and the cross-scope removal (checked in T081).

---

## Phase 8: User Story 6 — Never lose a document silently (Priority: P2)

**Goal**: Exactly once or reported not done, under the five fault modes; no queue or copy.

### Tests first

- [ ] T065 [P] [US6] [FR-010, FR-011, FR-014, US6-s1, US6-s2, US6-s3, US6-s4, US6-s5, SIM-CON-08, SIM-MCK-05, SIM-M365-02, NFR-AVL-11] Failing fault tests: throttled (429, `Retry-After: 2`) waits at least 2 s and then stores once, or ends `throttled` with nothing stored; slow (10 s) with the 8,000 ms attempt limit gives `timeout`, no retry of the write inside the call, and a repeat leaves one file; down gives `unavailable`, the breaker opens after 5 failed calls and the next call sends no request, nothing stored and nothing queued; bad-data on details gives `bad_data` with no field of the reply passed on; duplicate on list returns each file once — `tests/integration/document-store-faults.test.ts` (test: T-FLT-01 to T-FLT-05)
- [ ] T066 [P] [US6] [FR-009, US7-s11] Failing shared-error test: `health()` reports the mock's state under each fault mode; every failure reaches the caller as one of the nine shared categories and no other — `tests/integration/document-store-shared-errors.test.ts` (test: T-SHR-01)

### Implementation

- [ ] T067 [US6] [FR-010, FR-011] Wire the shared retry (never sooner than `Retry-After`), the 8,000 ms attempt and 30,000 ms call limits, the breaker, no retry of a write inside the call, and list de-duplication into the connector — `connectors/document-store/document-store-connector.ts`, `connectors/document-store/graph-client.ts` (test: T065, T066 pass)

**Checkpoint**: T065 and T066 pass.

---

## Phase 9: User Story 7 — Modes, data classes, request id, limits (Priority: P3)

### Tests first

- [ ] T068 [P] [US7] [FR-016, US7-s6, SIM-MCK-10, NFR-INT-08] Failing data-class test: a store request with one field of each of the seven classes sends the `general`, `sensitive` and `restricted` fields to the mock and not the other four; the connector's diagnostic names the four dropped — `tests/integration/document-store-data-class.test.ts` (test: T-DCF-01)
- [ ] T069 [P] [US7] [FR-017, US7-s5, SIM-MCK-12] Failing request-id test: a request id given to the documents gateway appears in the connector diagnostic, the mock's request log (`client-request-id`) and the CON-12 test double's call; the pre-authenticated download address appears in no log — `tests/integration/document-store-request-id.test.ts` (test: T-RID-01)
- [ ] T070 [P] [US7] [NFR-002, US7-s10, NFR-PERF-10, NFR-INT-11] Failing limiter unit test: with a test-only limit of 5 per second the sixth call in a second waits in the connector and is not sent. No product limit value is written; headroom is F-036's (DEC-F007-13) — `tests/unit/document-store-rate-limit.test.ts` (test: T-RATE-01)
- [ ] T071 [P] [US7] [FR-034, US7-s13, FS-ACC-08] Failing audit test (after F-008 has merged; T002 confirmed it): for a document SEED-USER-001 read through CON-05, CON-12's audit read returns an event with the same request id, and CON-05's capabilities hold no access-log operation — `tests/integration/document-store-audit.test.ts` (test: T-AUDIT-01)

### Implementation

- [ ] T072 [US7] [FR-016] Apply F-002's data-class filter to the store request and log what it dropped — `connectors/document-store/document-store-connector.ts` (test: T068 passes)
- [ ] T073 [US7] [FR-017] Carry the request id through gateway, connector, `client-request-id` and the CON-12 call, and write payload-free diagnostics (no file name, content or download address) — `connectors/document-store/graph-client.ts`, `services/bff/src/documents/documents-gateway.ts` (test: T069 passes)
- [ ] T074 [US7] [NFR-002] Wire F-002's per-user rate limiter with the limit from settings — `connectors/document-store/document-store-connector.ts`, `connectors/document-store/settings.ts` (test: T070 passes)
- [ ] T075 [US7] [FR-034] Confirm the audit read meets FS-ACC-08 for documents through CON-12 with no CON-05 access log; fix the gateway wiring if T071 fails — `services/bff/src/documents/documents-gateway.ts` (test: T071 passes)
- [ ] T076 [US7] [FR-011, FR-021, US7-s7, SIM-CON-02, FS-ACC-08] Write the connector pointer file `connectors/document-store/SPEC.md` to `S/connector-specification.md` and check the specification states the operations, permissions (user delegated for files; service for set-up and the cross-scope removal only), labels asked of CON-12, data classes, limits, error handling, modes, that FS-ACC-08 is met by CON-12, and what the simulation cannot prove — `connectors/document-store/SPEC.md` (test: reviewer check, E12; list any difference between code and specification in `S/implementation-notes.md`)

**Checkpoint**: T068 to T071 pass.

---

## Phase 10: Polish and closing tasks

- [ ] T077 [P] [NFR-003] Failing-then-passing offline test: the F-007 suites pass with outbound network blocked — `tests/integration/document-store-offline.test.ts` (test: T-OFF-01)
- [ ] T078 [P] [FR-001, FR-008] Service-call guard test over the whole F-007 run: the mock's log holds service-token requests only for `createLibrary`, `createFolder`, `grantFolderPermission`, `listPermissions` and `deleteItem` inside a cross-scope move, each `deleteItem` preceded by a user-token `getItem` of the same `from` item; none reads or writes file content — `tests/helpers/documents-service-log-guard.ts`, `tests/integration/document-store-service-calls.test.ts` (test: T-ID-03)
- [ ] T079 [FR-014] Write the parity note: the contract tests of T-CTR-01 are the ones a person runs in sandbox mode (T-PAR-01); an agent does not run them. The note lists what stays unproven in simulated mode (folder permissions and labels on real SharePoint, CF-21) — `S/sandbox-handoff.md` (test: the note names the tests and the evidence a person produces)
- [ ] T080 [P] [FR-011, FR-021] Check `docs/architecture/architecture.md` section "F-007 document store boundary" against the built code: seven sequences with their failure paths, trust boundaries, the four ADRs' statuses; correct the document where the code differs and list changes in `S/implementation-notes.md` — `docs/architecture/architecture.md` (test: each sequence names the module that implements it)
- [ ] T081 [FR-005, FR-018, FR-028] Map every threat-model row (S-, T-, I-, L- items of `S/threat-model.md`) to a passing test with its pass and fail criterion in a table — `S/implementation-notes.md` (test: no row without a passing test; a row without one is reported open, never passed)
- [ ] T082 [P] [FR-017] Observability check: log lines from connector, gateway and mock hold the request id and a category but no file name, content, token or pre-authenticated address (assert on captured log output) — `tests/integration/document-store-diagnostics.test.ts` (test: payload-free diagnostics; metrics and alerts are F-011)
- [ ] T083 [NFR-001, NFR-003, NFR-004] NFR verification per D05: run each check of `S/nfr-verification-plan.md` and record Observed or `not run` per NFR — `S/implementation-notes.md` (test: all four NFRs have a recorded result)
- [ ] T084 [FR-025] Run lint, type check, build, the full test suite and the security scan available in the repository; record each as Observed or `not run` (no secret-scan command exists in `package.json`; if gitleaks is not installed, write `scan: not run`, never ✔) — `S/implementation-notes.md` (test: results recorded with the commands)
- [ ] T085 [NFR-004] Run `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py`; record results; confirm no unapproved scope is used outside simulated mode — `S/implementation-notes.md` (test: both exit 0)
- [ ] T086 [NFR-002] Performance evidence: record the FS-ACC-07 15-minute fake-timer result (T052, T056) and the SIM-MCK-14 five-minute start (T025); record the 50% headroom measure as moved to F-036, never as passed — `S/implementation-notes.md` (test: both measures recorded)
- [ ] T087 [FR-011] Run book, monitoring and rollback: how to start the mock, read its status view, repeat a held move, read a `moving` status; rollback is reverting the merge commit (connector, mock, gateway, setting, probe doors, generator extension, pack back to its base version with its 24 seeds, optional `driveId`) with no partial rollback — `S/run-book.md` (test: each step names a command or a file)
- [ ] T088 [FR-014, SIM-MCK-09, SIM-M365-06, NFR-INT-11] Write the hand-off for a person: sandbox parity run (T-PAR-01); the [Confirm] vendor facts (DEC-F007-11) and OI-F007-RB; Spectral lint of the three contract files (P5, not run); the two permission register entries to propose (DEC-F007-03, DEC-F007-04); OI-02 before set-up or cross-scope removal outside simulated mode; I-05 for the security lead — `S/sandbox-handoff.md` (test: each item has an owner and a gate)
- [ ] T089 [FR-006, FS-ACC-06, FS-CAP-09, FS-DOC-02, FS-DOC-03, NFR-DAT-03, NFR-DAT-04, NFR-INT-12, SIM-CON-09, SIM-MCK-02, SYN-SEED-06] Record what other features carry (each baseline ID above is out of scope here: FS-ACC-06 F-019 and F-028; FS-CAP-09 F-018; FS-DOC-02 and FS-DOC-03 F-024; NFR-DAT-03 and NFR-DAT-04 F-008; NFR-INT-12 and SIM-CON-09 certification at a client; SIM-MCK-02 F-011; SYN-SEED-06 F-019): F-006 (stores the held `IncompleteMove`, move authority with no person, alert), F-018 and F-024 (IT-122 end to end; routes; save the Document record through CON-08), F-036 (headroom, real latency), F-012 (hold-aside), F-048 (Local size) — `S/implementation-notes.md` (test: each item names the feature)
- [ ] T090 [P] [FR-027, FR-033] Docs and release-notes draft: what was added, the pack version change, the F-005 contract 1.2.0 change, what a person must still do — `S/release-notes.md` (test: names every changed shared file)
- [ ] T091 [FR-011] "How to read this change" note for each pull request, per code readability standard (RD-29): file order, one line per module, the tests to read first, the plan documents updated (`docs/architecture/architecture.md`, F-005 contract) — `S/implementation-notes.md` (test: section present and lists every plan document changed)
- [ ] T092 [FR-023, NFR-003] Final run: `npm run generate`, `npm run validate`, `npm run build`, `npm run lint`, `npm run type-check`, `npm test`, `npm run probe`, `npm run start:local` (T-STR-01); record the results and the first-failing-run table; tick no box for a check that did not run — `S/implementation-notes.md` (test: every command's result is recorded; `quickstart.md` steps 1 to 11 match)

---

## Coverage

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T008, T009, T010, T037, T045, T053, T058, T064, T078 | T008, T037, T053, T078 |
| FR-002 | T009, T021, T037, T049 | T021, T037 |
| FR-003 | T038, T043, T047, T050 | T038, T043 |
| FR-004 | T020, T021, T028 | T020, T021 |
| FR-005 | T038, T039, T047, T049, T081 | T038, T039 |
| FR-006 | T052–T060, T089 | T052, T053, T054, T055, T056 |
| FR-007 | T041, T049 | T041 |
| FR-008 | T012, T037, T061–T064, T078 | T037, T061, T062, T078 |
| FR-009 | T009, T038, T046, T066 | T038, T066 |
| FR-010 | T038, T048, T054, T058, T059, T060, T065, T067 | T038, T054, T065 |
| FR-011 | T065, T067, T076, T080, T087 | T065 |
| FR-012 | T001, T004, T029 | T004 |
| FR-013 | T005, T008, T010, T013 | T005, T008 |
| FR-014 | T024, T030, T065, T079, T088 | T024, T065 |
| FR-015 | T006, T011 | T006 |
| FR-016 | T006, T011, T068, T072 | T006, T068 |
| FR-017 | T043, T045, T050, T069, T073, T082 | T043, T069, T082 |
| FR-018 | T040, T081 | T040 |
| FR-019 | T044, T051 | T044 |
| FR-020 | T020, T023, T024, T028, T029, T030 | T020, T023, T024 |
| FR-021 | T023, T031, T033, T076, T080 | T023 |
| FR-022 | T020, T021, T028 | T020, T021 |
| FR-023 | T022, T025, T029, T032 | T022, T025 |
| FR-024 | T023, T031 | T023 |
| FR-025 | T022, T084 | T022 |
| FR-026 | T004, T014, T026 | T004, T014 |
| FR-027 | T002, T003, T014, T016, T017, T019, T026, T027 | T014, T016, T017, T019 |
| FR-028 | T026, T039, T040, T081 | T039, T040 |
| FR-029 | T014, T026 | T014 |
| FR-030 | T034, T035, T036 | T034, T035 |
| FR-031 | T015, T026 | T015 |
| FR-032 | T014, T026 | T014 |
| FR-033 | T003, T018, T027 | T018 |
| FR-034 | T071, T075 | T071 |
| FR-035 | T002, T038, T041, T049, T052, T057 | T038, T041, T052 |
| FR-036 | T042, T049 | T042 |
| FR-037 | T003, T004, T007, T012, T063 | T004, T007 |
| NFR-001 | T006, T011, T045, T083 | T006 |
| NFR-002 | T070, T074, T086 | T070 |
| NFR-003 | T077, T083 | T077 |
| NFR-004 | T003, T006, T011, T032, T083, T085 | T006 |

The baseline IDs the spec cites (FS, BRU, NFR-xxx-nn, SIM, SYN, IT) are on the spec scenarios the task lines name; those left to other features are listed in T089.

Success criteria map to tests as `test-strategy.md` lists: SC-001 T039; SC-002 T040; SC-003 T038, T020, T052; SC-004 T052, T053, T055, T056; SC-005 T065; SC-006 T014, T015; SC-007 T034; SC-008 T025; SC-009 T006; SC-010 T019; SC-011 T068; SC-012 T061; SC-013 T038, T041, T052, T053; SC-014 T018, T019.

## Dependencies and execution order

### Phase dependencies

- **Setup (Phase 1)**: no dependencies. T001 is the G3 carry-in and goes first; T002 is a stop condition for the rest.
- **Foundational (Phase 2)**: needs Phase 1. It blocks every story.
- **US4 (Phase 3)** needs Phase 2. **US5 (Phase 4)** needs T026 (seed). **US1 (Phase 5)** needs Phase 3 and Phase 4 (the access tests read the answer key). **US2 (Phase 6)** needs US1 (its tests run through the connector and gateway). **US3 (Phase 7)** needs US1 (`document-store-connector.ts`). **US6 (Phase 8)** needs US1 and T030. **US7 (Phase 9)** needs US1 and, for T071, F-008 merged.
- **Polish (Phase 10)** needs every story phase.

### Within a phase

- Tests first, each seen failing. Then types and schemas, then shared code, then the mock or connector module, then wiring.
- Same-file tasks are never marked [P]: `document-store-connector.ts` is touched by T049, T059, T064, T067, T072, T074, in that order; `documents-gateway.ts` by T050, T060, T073, T075; `graph-client.ts` by T045, T067, T073; `settings.ts` by T011, T064, T074; `derive-seeds.ts` by T026, T027.

### Parallel opportunities

- Phase 2 tests: T004 to T008 together.
- Phase 3 tests: T014 to T025 together (twelve different files).
- Phase 4 tests: T034 and T035 together.
- Phase 5 tests: T037 to T044 together. Modules: T046, T047, T048 together.
- Phase 6 tests: T052 to T056 together.
- Phase 7 tests: T061 and T062 together.
- Phase 8 tests: T065 and T066 together.
- Phase 9 tests: T068 to T071 together.
- Phase 10: T077, T078, T080, T082, T090 together.

### Parallel example: Phase 5 tests

```text
Task: "T037 failing identity tests in tests/integration/document-store-identity.test.ts"
Task: "T038 failing store tests in tests/integration/document-store-store.test.ts"
Task: "T039 failing access tests in tests/integration/document-store-access.test.ts"
Task: "T041 failing label tests in tests/integration/document-store-labels.test.ts"
Task: "T042 failing preview tests in tests/integration/document-store-audience.test.ts"
```

## Implementation strategy

### MVP first

1. Phase 1 and Phase 2.
2. Phase 3 (mock and seed) and Phase 4 (answer key): the connector cannot be proven without them.
3. Phase 5 (Story 1). **Stop and validate**: two seeded users store, list, read, download and preview as themselves; plants, canaries and traps behave as the answer key says.
4. Each later story adds to it without breaking it: Story 2 (moves), Story 3 (set-up), Story 6 (faults), Story 7 (modes and limits).

### Expected open results at implement (from `test-strategy.md` and the plan)

- T-PAR-01 is run by a person in sandbox mode (T088); an agent does not run it.
- Contract lint (P5) is **not run**: Spectral is not installed. T088 hands it to a person; P5 is not marked passed.
- The 50% headroom measure is F-036's (DEC-F007-13); T086 records it as moved, not passed.
- Where F-006 stores a held `IncompleteMove` is F-006's plan; until it lands, the status `moving` appears only in F-007's own tests (T054, T056).
- If the pack base version, F-008's port, or F-005's contract version differ from the plan's values, T002 stops the run.

### Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/spec.md` | G2-approved, changed at plan stage, re-approved at G3 | `2ec56454077b` |
| `specs/007-document-store-connector/plan.md` | G3-approved (T001 changes its spec hash line) | `849d921116c0` |
| `specs/007-document-store-connector/data-model.md` | G3 | `0f25618e00fd` |
| `specs/007-document-store-connector/test-strategy.md` | Plan stage (not in the G3 list) | `017662c9ee2b` |
| `specs/007-document-store-connector/contracts/document-store-port.md` | G3 | `b5f8cb5b7b81` |
| `governance/approvals/007-document-store-connector/G3.yaml` | 2026-12-03 (carry-in, T001) | not hashed |
| `specs/005-record-store-connector-and/tasks.md` (format pattern) | F-005 | `bcfdbc622fbd` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | 2.7.0 | `c7ec60700667` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
