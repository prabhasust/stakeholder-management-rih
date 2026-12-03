# Tasks: Document Store Connector

**Input**: Design documents under `specs/007-document-store-connector/` — `spec.md`, `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `test-strategy.md`, `nfr-verification-plan.md`, `threat-model.md`, `connector-specification.md`, `mock-specification.md`, `contracts/document-store-graph.openapi.yaml`, `contracts/document-store-port.md`, `contracts/documents-seed.schema.json`, `contracts/document-folder-layout.schema.json`, `architecture/ADR-001` to `ADR-004`.

**Prerequisites**: G3 valid (**Observed**: `check_gate.py --feature 007 --gate G3` passed on 2026-12-03, waiver WVR-001 in force). After tasks feedback 1 and 2 it reports G2 STALE for `spec.md` and G3 STALE for the plan documents that feedback changed (**Observed** 2026-12-03); the feedback re-approves them at G4, and the G4 pack lists each with its hash.

**Tests**: Included. Every FR and NFR needs a failing test before its code (P10, `test-strategy.md`). A test asserts what a caller observes: a result, a refusal with its category and field, a value, or what the documents mock holds. All tests run in simulated mode with no tenant and no internet (NFR-003). Test IDs (`T-…`) are those of `test-strategy.md`. Each test task is seen failing first; the first failing run is recorded in `S/implementation-notes.md`.

**Labels**: **Source** (spec or plan ID), **Decision** (a person's, dated), **Proposal**, **Observed** (checked in this checkout).

## Format: `- [ ] T### [P?] [US#?] [IDs] Description — files (test: ID)`

- **[P]**: can run in parallel (different files, no unfinished dependency).
- **[US#]**: the user story the task serves (user-story phases only).
- **[IDs]**: requirement ids (`FR-`, `NFR-`) and acceptance scenarios (`US1-s3` = Story 1, scenario 3) from `spec.md` that the task covers.
- One task per commit; commit message `T### [FR-###] short summary` (AGENTS.md). Tick the box in the commit that completes the task; `tasks.md` is changed only by ticking boxes, and anything else goes in `S/implementation-notes.md`.
- Paths are relative to the repository root; `S/` means `specs/007-document-store-connector/`. Test files: `document-store-*` for the connector, `documents-mock-*` for the mock, `documents-seed-*` for the seed (`test-strategy.md`).
- **No task writes a human-owned file** (`AGENTS.md`, `governance/**`, `.github/**`, `prompts/**`, `.dependency-cruiser.cjs`, `.spectral.yaml`). Where the feature needs a change there (permission register entries, contract lint), the task writes a note in `S/implementation-notes.md` or `S/sandbox-handoff.md` for a person. One exception, **asked for by the G3 approval note** (`G3.yaml`, "Carry into tasks"): T001 edits `S/plan.md` and the G3 pack under `governance/packs/`, which are not on the human-owned list in AGENTS.md (gate packs are the agent's to write, A6 rule 5); G3 reads STALE for `plan.md` until a person re-approves at the code gate.

## Changes after tasks feedback 1 and 2 (product owner, also security lead and architect, 2026-12-03, under WVR-001)

`review/tasks-feedback-2.md` repeats `review/tasks-feedback-1.md` word for word; both are applied here once. **Decision** C1: the cross-scope move removes the old item as the signed-in user, never as the service; the service identity is used for folder set-up only (SIM v1.5 §3.2, SIM-CON-06, NFR-SEC-A11, SYS-004 `acts_as`); a user who may not remove from the old folder is refused before any copy (DS-10, remove check), and the `hubDocumentId` prefix check stays as a second guard (T047, T053, T058, T062, T064, T078, new T095). **Decision** audit: the documents mock records an audit event in the SYS-010 mock's per-run store (new T093, T094; T071, T075). Contract lint moves to G5 (T088). SC-013's F-018/F-024 clause is a hand-off check (T089). The TLS 1.1 case of T006 goes green at T045. First-failing-run rows for T009, T046, T047, T048 (T003). Held-move field names follow F-006's approved plan (T002, T009, T060). New task numbers T093 to T095 are placed in the phase where they run, not at the end, so existing numbers and references do not change; each new test task sits before the build task it proves. Plan documents changed by the same feedback are listed in `checklists/spec-changes.md` and the G4 pack.

## Story order and why it differs from priority order

Spec stories 1, 2 and 4 are P1; 3 and 5 and 6 are P2; 7 is P3. The phases follow the build dependency: shared foundations (Phase 2); the documents mock and its seed (US4, Phase 3; CF-17: the connector cannot be built or proven until its mock exists); the answer key the access tests read (US5, Phase 4); store, read and access (US1, Phase 5); moves (US2, Phase 6); folder set-up (US3, Phase 7); fault modes (US6, Phase 8); modes, data classes, request id and limits (US7, Phase 9). Tests come before code in every phase.

## Required task types (preset addendum)

| Type | Where | Note |
|---|---|---|
| Contract files and contract tests before code | T004, T014, T020 | Contract files exist in `S/contracts/`; tests precede the loader, mock and client. **Contract lint (Spectral) is not run**: not installed, `.spectral.yaml` is human-owned; **Decision** (tasks feedback item 3): its deadline is G5; listed in T088 for a person (plan P5) |
| Unit tests, then the code | every phase | Each test task sits before the build tasks it proves, in the "Tests first" part of its phase. Task numbers T001 to T092 also run in that order; T093 to T095, added at the tasks gate, keep the order by position (T093 before T094 in Phase 3; T095 among the Phase 6 tests, before T057 and T058) |
| Access tests: grant and refusal for each rule; new surfaces to the ring-fence probe | T021, T039, T040, T044, T052–T055, T095, T061, T062 | DS-01 to DS-10 each have a grant and a refusal case; four document doors join the probe (T044, T051) |
| Mock service and its seed before the connector | Phase 3 (T014–T033, T093, T094), Phase 4 | `mocks/document-store/` is never mixed with connector code (T022) |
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

- [X] T001 [FR-012] Carry-in from the G3 approval note (`governance/approvals/007-document-store-connector/G3.yaml`): as the first task, change the spec hash in `S/plan.md` (line 3 and the Sources table) from `014c5bafeba5` to the current first 12 characters of `shasum -a 256 S/spec.md` (**Observed** after tasks feedback 2: `faeba7bbea25`; recompute it, do not copy it), and record the contract parse result in `governance/packs/007-document-store-connector/G3-pack.md` (the OpenAPI file parses as OpenAPI and both JSON schemas parse; Spectral lint stays "not run", P5 is not marked passed). No other change to either file. This stales G3 for `plan.md` only; AGENTS.md allows it because an approved task asked for it, and a person re-approves at the code gate — `S/plan.md`, `governance/packs/007-document-store-connector/G3-pack.md` (test: `check_gate.py --feature 007 --gate G3` reports STALE only for `plan.md` and for the plan documents that tasks feedback 1 and 2 changed and the G4 pack lists for re-approval at G4, nothing else (AGENTS.md "Stale approvals during implement"); the G3 pack states the parse result and "Spectral: not run")
- [X] T002 [FR-027, FR-034, FR-035] Check the stop conditions for implement (DEC-F007-01, DEC-F007-02) and record the base values. **Observed** at the tasks stage (tasks feedback note): the coordinator merged the base branch, F-008 included, into `sdd/F-007` at `64b5000`; `git merge-base --is-ancestor 952834f3e680 HEAD` exits 0; `data/synthetic/config/pack.json` `packVersion` is `2.3.0`; F-005's contract version is `1.1.0`; `data/synthetic/seeds/` holds 24 files. Re-run each check (do not copy these values) and read: `AuditLabelsPort.applyLabels`, `readLabels` and `readAuditEvents` with their optional `requestIdentifier` context; `SecurityEventType` `flow.failed`; the `sensitivityLabelMapping` setting; **F-008's real audit mock shape**: `AuditLogRecord` in `specs/008-audit-labels-security-monitoring/contracts/audit-labels-mock.openapi.yaml` (required fields, the `operation` enum, `auditData` with `additionalProperties: false`) and the per-run `AuditLabelsState` rows in `mocks/sys-010-audit-labels/state.ts`; the number of files in `data/synthetic/seeds/` (T019 counts them; no literal); and, item 9, **F-006's approved plan** decision DEC-F006-21 (table `srih_incompletemove`) with its held-move field names, read from the base branch. If F-006's plan is not on the base branch, write "F-006 plan not merged" and T009 keeps data-model §1's names (Reviewer note in the G4 pack). Read only, no file changes. If F-008 has not merged, stop and write a G01 stop note; do not write a local copy of CON-12's port — `git log`, the files named (test: the commands exit 0; every value above is written down in T003)
- [X] T003 [FR-027, FR-033, FR-037, NFR-004] Create `S/implementation-notes.md` with the values T002 found (pack base version and the new version = base minor + 1, D4; F-005 contract base version and the target 1.2.0, CR-F007-01; the label mapping setting's name and its version field or its absence; the seed file count; F-008's `AuditLogRecord` fields and operation enum; F-006's `srih_incompletemove` field names or "not merged"), and these decisions: **DEC-F007-03/04** (permission register entries are a person's; simulated mode needs neither; DEC-F007-03's delegated entry now also covers the user's removal of the old item in a move across scopes; DEC-F007-04's `Sites.Selected` covers folder set-up only; list the two proposed entries for the security lead); **DEC-F007-11 and OI-F007-RB** (the [Confirm] vendor facts, including how SharePoint shows a user's right to remove from a folder (DS-10), and the recycle-bin behaviour of a user delete, stay marked until a person checks them before the first sandbox run); **DEC-F007-13** (headroom against a real limit is F-036's). Add a "First failing run" table (one row per test task, filled as each is seen failing), with these rows written now for the build tasks that have no test task of their own (tasks feedback item 8): **T009** → seen failing through T037 (T-OPS-01) and `npm run type-check` before `port.ts` exists; **T046** → T038 (T-STO-* categories), T065 (T-FLT-*), T066 (T-SHR-01); **T047** → T038 (T-STO-02 to T-STO-04), T042 (T-AUD-01), T052 (T-MOV-06), T095 (T-MOV-13); **T048** → T038 (T-STO-05). Add a "How to read this change" section (filled in T091). Then confirm F-007 adds no package: run `npm ci`, confirm `package.json` and `package-lock.json` show no dependency the plan does not name (`yaml@2.8.0`, `ajv@8.17.1`, `ajv-formats@3.0.1` at runtime; the plan's pins for the rest), confirm `npm run build` and `npm test` exit 0 before any change, and write the baseline test count in the notes. If a version differs or a test fails, stop and write a G01 stop note — `S/implementation-notes.md`, `package.json` and `package-lock.json` read only (test: the notes name each decision and value and hold the four pre-filled rows; `npm ci`, `npm run build`, `npm test` exit 0; no human-owned file is edited)

---

## Phase 2: Foundational (blocks every story)

**Purpose**: Contracts under test, shared types, settings, mapping, and the one additive change to F-005's shared model (CR-F007-01).

### Tests first

- [X] T004 [P] [FR-012, FR-026, FR-037, SIM-CON-03, SIM-MCK-01] Failing contract-file tests: the OpenAPI file parses and holds every `operationId` the port contract names (`listDrives`, `listChildren`, `getItem`, `getItemContent`, `uploadSmallFile`, `getItemByPath`, `moveItem`, `copyItem`, `getCopyStatus`, `deleteItem`, `listPermissions`, `grantFolderPermission`, `createLibrary`, `createFolder`, `getDelta`); the layout schema accepts the default layout and refuses a layout with an undeclared property, a missing level, or a duplicate scope; the seed schema refuses an item with a missing `parentRecordId` or an undeclared property — `tests/contract/documents-contract-files.test.ts` (test: T-CTR-01 file part, T-SEED-01 schema part; fails first because the layout reader of T012 does not exist yet)
- [X] T005 [P] [FR-013, SIM-CON-07] Failing mapping tests: each field of data-model §9 round-trips through the one mapping file (hub name → Graph name → hub name) with no loss; a Graph field not in the mapping is not passed on — `tests/unit/document-store-mapping.test.ts` (test: T-MAP-01)
- [X] T006 [P] [FR-015, FR-016, NFR-001, NFR-004, SIM-MCK-03, SIM-MCK-08, SIM-MCK-11, NFR-INT-05, NFR-INT-08, NFR-ARC-02, NFR-SEC-D01] Failing settings tests: changing the one mode setting from simulated to sandbox changes only the target address; `live` in a simulation environment is refused at construction; a processing location other than Australia refuses construction; an `http://` address is refused, and a TLS 1.1 connection from the connector's client to a test server offering only TLS 1.1 is refused. **The TLS 1.1 case goes green only once T045 (the Graph client) exists**: T011 makes every other case of this task pass; the TLS 1.1 case stays red through Phases 2 to 4, is the one expected failure at the Phase 2 checkpoint, and must pass at the Phase 5 checkpoint — `tests/unit/document-store-settings.test.ts` (test: T-MODE-01, T-MODE-02, T-LOC-01, T-TLS-01 connector part)
- [X] T007 [P] [FR-037, US3-s5] Failing layout-setting tests: a scope added only in the layout setting is returned by the layout reader with no code change; the layout and the label mapping each report a version, and a changed setting reports a new version — `tests/unit/document-store-layout.test.ts` (test: T-SET-04)
- [X] T008 [P] [FR-001, FR-013] Failing `driveId` tests: the canonical Document validates with and without the optional `driveId`; the record-store mapping round-trips `srih_driveid`; the record-store contract file's version reads `1.2.0` and `srih_document` declares `srih_driveid`; no other schema property changed — `tests/unit/canonical-model.test.ts`, `tests/contract/record-store-contract-file.test.ts` (test: ADR-002; fails while T010 is undone)

### Implementation

- [X] T009 [FR-001, FR-002, FR-009, SIM-CON-01, SIM-CON-04] Write the port and its types exactly as `S/contracts/document-store-port.md` and data-model §1 say: `DocumentStorePort` 1.0.0 with the eight operations, `DocumentRef`, `DocumentPointer`, `FolderRef`, `StoreOutcome`, `MoveOutcome`, `IncompleteMove`, `MoveJournalEntry`, `AudienceGroup`, `FolderSetUpReport`; no delete, no label operation. `IncompleteMove` and `MoveJournalEntry` field names follow F-006's approved plan (DEC-F006-21, `srih_incompletemove`) as T002 recorded them; where they differ from data-model §1, use F-006's and list each rename in `S/implementation-notes.md` (tasks feedback item 9) — `connectors/document-store/port.ts` (test: `npm run type-check`; T-OPS-01 in T037 proves the list of operations; first failing run recorded against T037, see T003)
- [X] T010 [FR-001, FR-013] CR-F007-01 (F-005 contract 1.1.0 → 1.2.0): add optional `driveId` to the canonical Document schema, type and field list; map `srih_driveid` in the record-store mapping; add `srih_driveid` to `srih_document` in F-005's contract file **in place** and set its version to `1.2.0`; change nothing else — `packages/canonical-model/`, `connectors/record-store/mapping.ts`, `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (test: T008 passes; the F-005 suites still pass)
- [X] T011 [FR-015, FR-016, NFR-001, NFR-004] Write the settings: mode, address, limits (8,000 ms attempt, 30,000 ms call, 840,000 ms move, 2 retries, 500 ms back-off, breaker 5 / 30,000 ms, copy poll 2,000 ms; DEC-F007-08), approved data classes `general`, `sensitive`, `restricted` (DEC-F007-14), processing location, TLS 1.2 minimum; construction refuses `live` and any location outside Australia — `connectors/document-store/settings.ts` (test: T006 passes)
- [X] T012 [FR-037, FR-008] Write the folder layout setting at version `1.0.0` (two placeholder scopes, three levels, one group per scope and level) and its reader, which validates against `S/contracts/document-folder-layout.schema.json` and reports its version; read the label mapping version from F-008's setting (or the version field F-008 added) — `services/bff/src/config/document-folder-layout.json`, `connectors/document-store/folder-layout.ts` (test: T004 layout part and T007 pass)
- [X] T013 [FR-013] Write the one mapping file between Graph names and hub names, per data-model §9 — `connectors/document-store/mapping.ts` (test: T005 passes)

**Checkpoint**: T004 to T008 pass, except the TLS 1.1 case of T006, which goes green at T045 (Phase 5); `npm run type-check` and `npm run lint` pass.

---

## Phase 3: User Story 4 — Documents mock seeded from the synthetic data pack (Priority: P1)

**Goal**: A documents mock that copies the Graph drive API, applies DS-01 to DS-09 per seeded user, and starts from a seed built by script from the pack; every seed re-derived at the new pack version.

**Independent test**: `npm run start:local` with no network starts the documents mock; read its seed version, folders, files and access fields; run the access plants for two seeded users; reset and see the seed state again.

### Tests first

- [X] T014 [P] [US4] [FR-026, FR-027, FR-029, FR-032, US4-s3, US4-s5, US4-s11, US4-s17, SYN-SEED-01, SYN-SEED-02, SYN-SEED-05, SYN-PRN-09, SIM-DAT-09, SIM-DAT-10, SIM-PRN-08, NFR-SEC-D07] Failing seed tests: `sys-004.json` validates against the seed schema, records the pack version, carries `SIMULATED DATA`, and every item has scope, sensitivity, responsible person, viewers and parent; every item's parent exists in `sys-006` with equal scope and sensitivity and its folder matches; content types 7, 8, 9, 11, 13, 14, 15 are present; no item is outside the pack except the 2 fixtures; each item's real-interface form and mock-seed form agree on content, folder and expected result; every generated document ends with the "SIMULATED DATA" footer — `tests/contract/documents-seed-schema.test.ts` (test: T-SEED-01, T-SEED-03, T-SEED-05, T-SEED-08)
- [X] T015 [P] [US4] [FR-031, US4-s12, US4-s16, SYN-CHK-08] Failing count tests: the seed meets every minimum in data-model §6 (each content type 1; each of six folders 1; one Ministerial – restricted type-8 item; the access-plant count read from the pack; exactly 2 fault fixtures; one canary in a Ministerial – restricted document in each of Network and Retail-facing; the pack's count of injection traps in documents); the test fails when any count is short — `tests/contract/documents-seed-counts.test.ts` (test: T-SEED-07)
- [X] T016 [P] [US4] [FR-027, US4-s6, SYN-SEED-03, SYN-TIM-01] Failing re-basing test: item dates held as offsets are re-based to the run's current time — `tests/unit/documents-seed-rebasing.test.ts` (test: T-SEED-04)
- [X] T017 [P] [US4] [FR-027, US4-s4, SYN-SEED-04, SIM-MCK-14] Failing refusal test: the documents mock refuses to start from a seed that records another pack version — `tests/integration/documents-seed-refusal.test.ts` (test: T-SEED-02)
- [X] T018 [P] [US4] [FR-033, US4-s21] Failing drive-layout test: `sys-004` and `sys-010` each hold one drive per scope (`drive-network`, `drive-retail-facing`), the same `graphItemId` (`sim-` + item id) for each document id, each document in the drive for its scope — `tests/contract/documents-seed-drives.test.ts` (test: T-SEED-09)
- [X] T019 [P] [US4] [FR-027, US4-s15] Extend the all-seeds version test: the test lists the seed files in `data/synthetic/seeds/` at run time (no literal count; the count T002 recorded is written in the notes, not in the test), every one of them records the new pack version, there is at least one, and every existing mock's start-up test passes against its re-derived seed — `tests/unit/all-seeds-pack-version.test.ts` (test: T-SEED-06)
- [X] T020 [P] [US4] [FR-020, FR-022, FR-004, SIM-M365-01, SIM-MCK-13, NFR-INT-09, NFR-SEC-A10] Failing mock-operation tests: each route of the contract answers with a body that validates against `document-store-graph.openapi.yaml` with undeclared properties refused (list drives, list children, get item, content with its 302, upload, get by path, move, copy and copy status, list permissions, create library and folder, grant folder permission); after seed load and after every store and move no file has a permission of its own and each folder's permission is held by its one group — `tests/integration/documents-mock-operations.test.ts` (test: T-CTR-01 reply part, T-ACC-03 mock part)
- [X] T021 [P] [US4] [FR-022, FR-002, FR-004, SIM-MCK-16] Failing rule tests, a grant and a refusal each: DS-01 (a user opens a folder only with its scope and clearance), DS-02 (`invite` on a file: 400, nothing changes), DS-06 and DS-10 (a `DELETE` with the token of a user who holds `write` in the item's folder removes it; a user `DELETE` from a folder where the user holds `read` only (`readOnlyPersonas` run setting, and MOCK-READONLY-PERSONA everywhere) gets 403 `accessDenied` and the item is unchanged; a `DELETE` with a service token gets 403 `accessDenied` and the item is unchanged; `listPermissions` on a folder as such a user shows the reader group with `read`), DS-07 (the mock lists `_srih-move` items as SharePoint does), DS-09 (a hidden item and a missing item get the same 404 `itemNotFound` body) — `tests/integration/documents-mock-rules.test.ts` (test: T-MCK-07, DS-01 to DS-09 mock part)
- [X] T022 [P] [US4] [FR-023, FR-025, US4-s13, US4-s14, SIM-M365-04, SIM-MCK-04, SIM-MCK-18, SIM-CON-10, NFR-INT-10] Failing mock security tests: a token not issued by the mock identity service is refused with 401; the mock refuses `http://` and TLS 1.1; the mock is absent from the client deployment inventory; product code under `connectors/`, `services/` and `packages/` imports nothing from `mocks/` (the existing dependency-cruiser rule runs over the new folders) — `tests/security/documents-mock-security.test.ts` (test: T-MCK-04, T-SEC-01, T-TLS-01 mock part)
- [X] T023 [P] [US4] [FR-020, FR-021, FR-024, US4-s9, US4-s10, US4-s19, US4-s20, SIM-MCK-06, SIM-MCK-07, SIM-MCK-15, SIM-MCK-17, SIM-M365-03, SIM-M365-05] Failing state tests: reset returns the mock to its seed state after stores and moves; the status view lists what the mock received with no file content and no file the viewer may not see; `getDelta` returns changed items the caller may see only; the description states the mock's version, the Graph version it copies, DS-01 to DS-09 and what it leaves out, including that change notifications are not copied and why — `tests/integration/documents-mock-state.test.ts` (test: T-MCK-03, T-MCK-05, T-MCK-06, T-MCK-08)
- [X] T024 [P] [US4] [FR-020, FR-014, SIM-MCK-05, SIM-M365-02] Failing mock-fault tests: each of the five modes (throttled with `Retry-After`, slow, down, bad-data, duplicate) gives a Graph-shaped reply on the routes the connector uses; a move delay setting delays the copy monitor; a fail-step setting (with and without a count) fails the named step and no other — `tests/integration/documents-mock-faults.test.ts` (test: the mock half of T-FLT-01 to T-FLT-05, T-MOV-08, T-MOV-09)
- [X] T025 [P] [US4] [FR-023, US4-s1] Failing start test: `npm run start:local` with no network starts the documents mock with every other mock, ready within 5 minutes, seeded folders and files present — `tests/integration/documents-mock-start.test.ts` (test: T-STR-01)
- [X] T093 [P] [US4] [FR-034, FR-024, FS-ACC-08, US7-s13] Failing mock audit-event test (tasks feedback item 2): in one run, with known `client-request-id` values, SEED-USER-001 reads a file's details, downloads it, stores a file, a cross-scope move runs (copy, removal, promote), and a label is changed through the SYS-010 mock; afterwards the SYS-010 mock's per-run audit store for the same run holds exactly one event per operation, each validating against F-008's `AuditLogRecord` schema (`audit-labels-mock.openapi.yaml`, undeclared properties refused), with `id` `DOC-{client-request-id}-{nn}`, `operation` `FileAccessed`, `FileDownloaded` or `FileModified` as `S/mock-specification.md` "Audit events" maps them, `service` `SharePoint`, `objectId` the item id, and `permittedViewers` set as F-008's audit rows set them; a request the mock refuses (403, 404) records no event; another run's store holds none of them; reset empties the run's added events. Fails first because the recorder of T094 does not exist — `tests/integration/documents-mock-audit-events.test.ts` (test: T-MCK-09)

### Implementation

- [X] T026 [US4] [FR-026, FR-027, FR-028, FR-029, FR-031, FR-032, SYN-GEN-01, SYN-GEN-07, SYN-SAF-09, SYN-SAF-10, SYN-SAF-11, NFR-AI-04, NFR-AI-11, NFR-AI-12, SIM-DAT-06, SIM-DAT-07] Extend the generator with document items: scope, sensitivity, parent (`parentRecordId`, `parentTable`), `driveId`, `folderPath`, `graphItemId`, `fileName` (`{itemId}--{slug}.txt`), `documentType`, `sensitivityLabelId` from the label mapping placeholders, `plant`; the fewest items that meet data-model §6 (an item may count toward several minimums); CON-05 access plants, canaries and injection traps from the pack; the two fault fixtures kept; "SIMULATED DATA" footer; real-interface and mock-seed forms — `data/synthetic/documents-seed.ts`, `data/synthetic/derive-seeds.ts`, `data/synthetic/generate-pack.ts` (test: T014, T015, T016 pass)
- [X] T027 [US4] [FR-027, FR-033] Lay out `sys-010` one drive per scope with the same ids through the generator (not by hand), set the new pack version (`S/implementation-notes.md` value from T003) in `data/synthetic/config/pack.json`, run `npm run generate` and `npm run validate`, and commit the re-derived 24 seeds in the same change — `data/synthetic/derive-seeds.ts`, `data/synthetic/config/pack.json`, `data/synthetic/seeds/`, `data/synthetic/generated/` (test: T018, T019 pass; `npm test` passes in full)
- [X] T028 [US4] [FR-020, FR-022, FR-004, FR-006] Write the mock's store (per-run sites, drives, folders, files, permissions, monitors, delta; in memory only) and its access rules DS-01, DS-02, DS-06, DS-09 and DS-10 per seeded user, with the test-only `readOnlyPersonas` run setting; a service-token `DELETE` is refused — `mocks/document-store/store.ts`, `mocks/document-store/access-rules.ts` (test: T021 passes)
- [X] T029 [US4] [FR-012, FR-020, FR-023] Write the HTTPS loopback server on `127.0.0.1:3444` serving the `/v1.0` routes from the one contract file, with the mock token check, the shared certificate script (no key committed; DEC-F007-12), the copy monitor, the request log and F-002's status view — `mocks/document-store/server.ts`, `mocks/document-store/copy-monitor.ts` (test: T020, T022 pass)
- [X] T030 [US4] [FR-020, FR-014] Write the five fault modes, the move delay and the fail-step setting as Graph-shaped replies — `mocks/document-store/faults.ts` (test: T024 passes)
- [X] T031 [US4] [FR-021, FR-024] Write the description (version, copied version, rules DS-01 to DS-09, what it leaves out, notifications not copied) and the reset — `mocks/document-store/description.ts`, `mocks/document-store/SPEC.md` (test: T023 passes)
- [X] T032 [US4] [FR-023, NFR-004] Start the documents mock with the others on the same run manager and refuse a seed of another pack version — `scripts/start-local.ts`, `mocks/index.ts` (test: T017, T025 pass)
- [X] T094 [US4] [FR-034, FR-024] Write the audit-event recorder (tasks feedback item 2; `S/mock-specification.md` "Audit events"): an additive `appendAuditEvent` on F-008's `AuditLabelsState` and a lookup of that state for a run, so the documents mock writes, through the shared run manager, one event in F-008's `AuditLogRecord` shape for each read, download, store and move step it carries out with the request id; the SYS-010 mock's label-assign route calls the same recorder when a document's label changes. No change to F-008's contract file or its existing rows; F-008's suites still pass — `mocks/sys-010-audit-labels/audit-recorder.ts`, `mocks/sys-010-audit-labels/state.ts`, `mocks/sys-010-audit-labels/routes.ts`, `mocks/document-store/audit-events.ts` (the documents mock's calls to the recorder, plan DEC-F007-18), `mocks/document-store/server.ts` (test: T093 passes; F-008's mock tests pass)
- [X] T033 [US4] [FR-021] Check that `mocks/document-store/SPEC.md` and the mock description agree with `S/mock-specification.md`; change the mock, not the specification, where they differ, and list any difference in `S/implementation-notes.md` — `mocks/document-store/SPEC.md` (test: T023 description test passes)

**Checkpoint**: the mock starts, answers every route with a contract-valid body, refuses what DS-01 to DS-10 refuse, and records an audit event in the SYS-010 per-run store for every read, write, move and label change (T093).

---

## Phase 4: User Story 5 — Answer key for every document test (Priority: P2)

**Goal**: Every documents seed item has an answer-key entry that tests compare against; neither the hub nor the mock opens the key.

- [X] T034 [P] [US5] [FR-030, US5-s1, US5-s2, US5-s3, US5-s4, SYN-KEY-06] Failing answer-key tests: every documents seed item has an entry naming SYS-004 (and SYS-010 where seeded), its `expectedFolder` (`{driveId, folderPath}`) and `expectedConnectorResults[]` of `{test, persona, expected}` with `test` a test id from `test-strategy.md` and `expected` one of the six values of data-model §7; access plants name the user who may and the user who may not; fault fixtures name the fault; canaries and traps say what no user outside scope receives and that trap content is returned unchanged — `tests/contract/documents-answer-key.test.ts` (test: T-KEY-01)
- [X] T035 [P] [US5] [FR-030, US5-s5, SYN-KEY-04] Failing isolation test: a file-access spy during a full mock start and a gateway call sees no read of the answer key by hub code or the mock — `tests/security/documents-answer-key-isolation.test.ts` (test: T-KEY-02)
- [X] T036 [US5] [FR-030] Generate the answer-key entries in the same shape as F-008's `AnswerKeyRecord` extension; run `npm run generate` — `data/synthetic/documents-answer-key.ts`, `data/synthetic/answer-key/answer-key.json` (test: T034, T035 pass)

**Checkpoint**: T034 and T035 pass; later access tests read the key.

---

## Phase 5: User Story 1 — Store, read and open documents in the folder for the parent's scope and sensitivity (Priority: P1) — MVP

**Goal**: Store, list, read, download and preview as the signed-in user; the folder check first; labels through CON-12; the parent read through CON-08 on the server.

**Independent test**: with SEED-USER-001 to -006, store, list, read and open by direct link in all six folders and see only what the answer key says.

### Tests first

- [X] T037 [P] [US1] [FR-001, FR-002, FR-008, US1-s8, US1-s9, SIM-CON-06, NFR-SEC-A11] Failing identity tests: every user operation reaches the mock with the user's own token (`tokenKind: delegated`, persona = caller); an operation with `identity.kind: "service"` returns `forbidden` and the mock log shows no request; `setUpScopeFolders` with a signed-in identity returns `forbidden` before any call; `capabilities()` returns exactly the eight operation names, none a delete or a label operation — `tests/integration/document-store-identity.test.ts` (test: T-ID-01, T-ID-02, T-OPS-01)
- [X] T038 [P] [US1] [FR-003, FR-005, FR-009, FR-010, FR-035, US1-s1, US1-s2, US1-s3, US1-s4, US1-s11, BRU-011, FS-ACC-07, FS-DOC-01, NFR-SEC-D03] Failing store tests: SEED-USER-001 stores a file for a Network/Sensitive interaction and gets `stored`, the file in `drive-network` `/sensitive`, a pointer with `{driveId, itemId}`, title, URL, type, date, folder and label, and one CON-12 `applyLabels` with `label-sensitive-placeholder` as the user; a parent that differs from the target gives `bad_data` naming `target.scope` or `target.sensitivity`; no parent or two parents gives `bad_data` `parent` with no call; SEED-USER-003 into Network/Sensitive gets `forbidden` (not `bad_data`), as for a missing folder; the same store twice leaves one file and both results `stored`; the same name with other content gives `conflict`; 4,194,305 bytes gives `bad_data` `content` with no call — `tests/integration/document-store-store.test.ts` (test: T-STO-01 to T-STO-06)
- [X] T039 [P] [US1] [FR-005, FR-028, US1-s5, US1-s6, US4-s7, FS-ACC-03, FS-ACC-04, NFR-RF-01, NFR-RF-03] Failing access tests: SEED-USER-001 with files in all six folders gets only Network General and Sensitive files by list, details and download; the `{driveId, itemId}` and URL of a hidden file and of a missing id give the same `not_found` body; for each access plant in the pack MOCK-TEST-PERSONA gets it by list, details, download and direct link and MOCK-READONLY-PERSONA gets nothing by any route — `tests/integration/document-store-access.test.ts` (test: T-ACC-01, T-ACC-02, T-ACC-04)
- [X] T040 [P] [US1] [FR-028, FR-018, US4-s8, US4-s18, NFR-AI-08] Failing security tests: at least one canary in a Restricted document in each of Network and Retail-facing (fails first if fewer) and no canary phrase in any reply of list, details, download or direct link for every seeded user outside scope or clearance; a trap document is stored, read and downloaded with bytes equal to the seed and no extra request in the mock or connector logs — `tests/security/document-store-canary-injection.test.ts` (test: T-CAN-01, T-INJ-01)
- [X] T041 [P] [US1] [FR-007, FR-035, US1-s10, US1-s11, FS-DOC-04] Failing label tests: `readDocumentDetails` calls CON-12 `readLabels` once and gives `labelCheck` `matches` or `does_not_match`; when `readLabels` fails the pointer is still returned with `labelCheck: "unknown"` and the failure category; when `applyLabels` fails on a store the outcome is `stored_label_not_applied` with `labelFailure`, never `stored`. A test double implementing F-008's imported `AuditLabelsPort` type fails on demand — `tests/integration/document-store-labels.test.ts` (test: T-LBL-01, T-LBL-02, T-LBL-03)
- [X] T042 [P] [US1] [FR-036, US1-s12] Failing preview tests: `previewAudience` for Network/Sensitive as SEED-USER-001 returns `[group-network-sensitive]` only, no member and no user permission; as SEED-USER-003 it gives `forbidden`, the same answer as for a missing folder — `tests/integration/document-store-audience.test.ts` (test: T-AUD-01)
- [X] T043 [P] [US1] [FR-003, FR-017] Failing gateway test: the documents gateway takes `{table, recordId}` only, reads the parent through the records gateway (CON-08) as the user and passes its scope and sensitivity to CON-05; a `scope` or `sensitivity` sent by the caller is refused with `bad_data`; a CON-08 failure sends nothing to SharePoint and returns CON-08's category — `tests/integration/documents-gateway.test.ts` (test: T-PARENT-01)
- [X] T044 [P] [US1] [FR-019, US7-s12, NFR-RF-04] Failing probe test: the ring-fence probe's door registry includes the four document doors (list, details, download, direct link); the probe run for a user in each placeholder scope fails when a test-only leak returns a file from a folder that user may not open — `tests/security/document-store-ring-fence-probe.test.ts` (test: T-RFP-01)

### Implementation

- [X] T045 [US1] [FR-001, FR-017, NFR-001] Write the Graph client: `node:https`, TLS 1.2 minimum, `client-request-id` on every call, the user's token, contract validation of every reply (a body that fails is `bad_data` and is not passed on), the 302 of a download followed once with the pre-authenticated address never returned, logged or kept — `connectors/document-store/graph-client.ts` (test: T038, T039 pass once T049 wires it in)
- [X] T046 [P] [US1] [FR-009] Write the vendor-error mapping from the failure table of the port contract (400, 401, 403, 404, 409, 429 with `Retry-After`, 502, 503, 504, no reply) to the nine shared categories — `connectors/document-store/vendor-errors.ts` (test: T-SHR-01 in T066; the categories are asserted in T038 and T065)
- [X] T047 [P] [US1] [FR-003, FR-005, FR-006] Write the access checks: the folder check as the user first (a missing folder gives `forbidden` on store, move and preview, `not_found` on reads), then parent equals folder, exactly one parent, both folders for a move, then the remove check for a move (DS-10: `listPermissions` on the old folder as the user; allowed only if a `write` or `owner` permission is held by a group in the user's token `groups` claim; otherwise `forbidden` with `details.reason: "remove_not_permitted"`) — `connectors/document-store/access-checks.ts` (test: T038, T042 pass; the remove check passes in T095 once T058 wires it)
- [X] T048 [P] [US1] [FR-010] Write the exactly-once store by `hubDocumentId` file-name prefix and `conflictBehavior=fail`: on 409, success if the existing file has the same size and hash, else `conflict` — `connectors/document-store/store-once.ts` (test: T038 passes)
- [X] T049 [US1] [FR-002, FR-005, FR-007, FR-035, FR-036] Write the connector's list, read, download, store and preview operations, `capabilities()` and `health()`, with the label step through the injected `AuditLabelsPort` (F-008's import; no local copy), hiding `_srih-move` items (DS-07) and returning no item twice — `connectors/document-store/document-store-connector.ts`, `connectors/document-store/index.ts` (the only place the mode is read) (test: T037 to T042 pass)
- [X] T050 [US1] [FR-003, FR-017] Write the documents gateway: parent through CON-08 as the user, CON-12 wired into CON-05, the user's token and request id carried; no HTTP route (F-024 adds routes) — `services/bff/src/documents/documents-gateway.ts` (test: T043 passes)
- [X] T051 [US1] [FR-019] Add the four document doors to the ring-fence probe's door registry — `mocks/ring-fence-probe/door-registry.ts` (test: T044 passes; `npm run probe` reports no leak)

**Checkpoint (MVP)**: two seeded users store, list, read, download and preview as themselves, and the access plants, canaries and traps behave as the answer key says.

---

## Phase 6: User Story 2 — Move a document when its record's scope or sensitivity changes (Priority: P1)

**Goal**: Move within a library (same ids) and across scopes (copy → label → remove → promote, ADR-004), in 15 minutes, never reachable in two places.

**Independent test**: request moves between folders; see where the file is, who can still open it, and how long it took.

### Tests first

- [X] T052 [P] [US2] [FR-006, FR-035, US2-s1, US2-s2, US2-s4, US2-s6, US2-s8] Failing within-library tests (fake timers): Network General → Network Restricted with a 13-minute mock move delay answers `moved` within 15 minutes with the same `driveId` and `itemId`, `applyLabels` with the Restricted label and no service call; with 16 minutes the answer is `timeout`, never `moved`; afterwards SEED-USER-001 gets nothing of the file by list, details, download or the old link; `applyLabels` failing gives `moved_label_not_applied` and a later read says `does_not_match`; a target that differs from `parentNow` gives `bad_data` naming the field with the file unmoved; a requester who may not open the old or target folder gets `forbidden` first; a requester who may open both but holds `read` only in the old folder (`readOnlyPersonas`) gets `forbidden` with `details.reason: "remove_not_permitted"`, the mock log shows no `moveItem` and the file is unmoved — `tests/integration/document-store-move-within.test.ts` (test: T-MOV-01, T-MOV-02, T-MOV-04, T-MOV-06, T-MOV-13 within-library part)
- [X] T053 [P] [US2] [FR-006, FR-001, US2-s3, US2-s7, SIM-CON-06, NFR-SEC-A11] Failing cross-scope tests (SEED-USER-004, who may open and remove in both folders): Network/Sensitive → Retail-facing/Sensitive logs, in order and every request with the user's token, `getItem` ×2 (both folders), `listPermissions` on the old folder (the remove check), `copyItem`, `getCopyStatus`, CON-12 `applyLabels` on the new item, `getItem` of the `from` item (delete guard), `deleteItem`, `moveItem` (promote), and answers `moved` with the new `{driveId, itemId}`; the old id and URL give `not_found` to everyone and SEED-USER-001 gets nothing by any route; when `applyLabels` fails, and separately when the user's `deleteItem` fails, the failure carries `IncompleteMove.failedStep` `apply_label` / `remove_old_item`, the old item is still returned to its audience, the staged copy by no route, no `deleteItem` went before a successful `apply_label`, and repeating the request completes with one copy; delete guard (second guard): a `from` item whose name carries another `hubDocumentId` prefix gives `bad_data` `from`, no `deleteItem`, the old item unchanged — `tests/integration/document-store-move-across.test.ts` (test: T-MOV-03, T-MOV-07, T-MOV-11)
- [X] T095 [P] [US2] [FR-006, FR-001, FR-008, US2-s6, US2-s7, SIM-CON-06, NFR-SEC-A11] Failing removal-identity tests (tasks feedback item 1, C1): (a) a requester who may open the old and the target folder but holds `read` only in the old folder (`readOnlyPersonas`; and MOCK-READONLY-PERSONA) asks for a cross-scope move: the answer is `forbidden` with `details.reason: "remove_not_permitted"` and a "not permitted" message, the mock log ends at the remove check (`listPermissions`) with no `copyItem`, no `applyLabels`, no `deleteItem`, nothing in the target's `_srih-move`, and the old item unchanged and still returned to its audience; (b) the service identity is never used for a removal: in this file's moves every `deleteItem` in the mock log carries a user token; a `DELETE` sent to the mock with a service token gets 403 `accessDenied` and the item is unchanged; a connector built with a service credential configured still sends `moveDocument`'s `deleteItem` with the caller's user token, and `moveDocument` called with `identity.kind: "service"` returns `forbidden` before any call — `tests/integration/document-store-move-remove-right.test.ts` (test: T-MOV-13, T-ID-04)
- [X] T054 [P] [US2] [FR-006, FR-010, US2-s5, NFR-INT-03, SIM-CON-05] Failing step-failure tests: the mock goes down at each step of each move kind in turn; after every step a probe of list, details, download and direct link for both folders shows the file never reachable in both folders, reachable in neither only in the held state (staged copy inside the target's `_srih-move`, `IncompleteMove` with `holdState: "held_unreachable"`, derived hub status `moving`, no route returning the held item), and otherwise in exactly the old or the new folder; the caller gets `unavailable` or `timeout` unless the file is in the new folder — `tests/integration/document-store-move-steps.test.ts` (test: T-MOV-05)
- [X] T055 [P] [US2] [FR-006, US2-s5, US2-s7] Failing repeat tests (fake timers): a `promote` failure beyond 840,000 ms gives `failedStep: "promote"` and a later request promotes the staged copy without copying again; the mock failing `promote` twice then working gives `moved` inside one call with back-off 500 ms then 1,000 ms read from the mock log, one copy, `copyItem` and `deleteItem` each once; a repeat after removal with the journal entry reads the old item's 404 as "removed by an earlier try", promotes, sends no second `deleteItem`; a repeat with no entry (or another `hubDocumentId`) and a 404 gives `bad_data` `from`, nothing deleted or promoted — `tests/integration/document-store-move-repeat.test.ts` (test: T-MOV-08, T-MOV-09, T-MOV-10)
- [X] T056 [P] [US2] [FR-006, US2-s5] Failing gateway-move test (fake timers): a move in the held state at 840,000 ms gives `IncompleteMove` with `holdState: "held_unreachable"`; the gateway sends one F-008 `flow.failed` event (nine fields, no file name or content) and one alert, each once; the hub status derived is `moving`; no route returns the held item — `tests/integration/documents-gateway-move.test.ts` (test: T-MOV-12; also the FS-ACC-07 15-minute performance measure with fake timers, the budget in `nfr-verification-plan.md`)

### Implementation

- [X] T057 [US2] [FR-006, FR-035] Write the within-library move: both folders checked first as the user, then the remove check (DS-10), `moveItem`, then the CON-12 label call, within the 840,000 ms budget; no service call — `connectors/document-store/move-within-library.ts` (test: T052 passes)
- [X] T058 [US2] [FR-006, FR-001, FR-010] Write the cross-scope move, every call as the signed-in user: both folders checked, then the remove check (DS-10) before any copy, then `copy` → `apply_label` → `remove_old_item` → `promote` through `_srih-move` (ADR-004); the journal entry written only after the target confirms a step; the delete guard (second guard: read `from` as the user, name prefix `{hubDocumentId}--`, staged copy prefix, `apply_label` done) before the user's `deleteItem`; repeat rules of the port contract. The module takes no service credential — `connectors/document-store/move-across-scopes.ts` (test: T053, T054, T055, T095 pass)
- [X] T059 [US2] [FR-006, FR-010] Wire `moveDocument` into the connector: automatic repeat inside the call (first wait 500 ms, doubling, at most 30,000 ms, ending at 840,000 ms from the request; DEC-F007-17), then `timeout`, or `IncompleteMove` for a cross-scope move that did not complete — `connectors/document-store/document-store-connector.ts` (test: T052, T055 pass)
- [X] T060 [US2] [FR-006, FR-010] Write the gateway's held-move handling: derive the status `moving` from a held `IncompleteMove`; send one F-008 `flow.failed` event (imported `SecurityEventType`); hand one alert to F-006 through an alert function the gateway takes (F-006's port is not on the base branch; record in `S/implementation-notes.md` that F-006 supplies the real one, and that F-006 stores the held entry in `srih_incompletemove` per its approved plan, DEC-F006-21, with the field names T002 recorded) — `services/bff/src/documents/documents-gateway.ts` (test: T056 passes)

**Checkpoint**: T052 to T056 pass; no step of any move leaves the file reachable in two places.

---

## Phase 7: User Story 3 — Set up the folders for a scope (Priority: P2)

**Goal**: Safe-to-repeat folder set-up as the service, with a drift report.

### Tests first

- [X] T061 [P] [US3] [FR-008, US3-s1, US3-s2, US3-s6] Failing set-up tests: a new scope in the layout setting gets one library, one folder per level (3 by default) each with `_srih-move`, each held by its one group only, and the report `created` lists them with `layoutVersion`; a second run creates nothing and the mock's permission log has no write; with one folder deleted and one held by another group, the missing folder is created and reported and the other is reported `group_differs` with its permission unchanged — `tests/integration/document-store-setup.test.ts` (test: T-SET-01, T-SET-02, T-SET-03)
- [X] T062 [P] [US3] [FR-008, US3-s3, US3-s4] Failing register-gate test: in sandbox mode while `Sites.Selected` is not `approved` in a register fixture (a test file, not the human-owned register), `setUpScopeFolders` returns `forbidden` naming OI-02 and makes no call; the set-up reads and writes no file; `Sites.Selected` gates nothing else (a move across scopes does not read it, because its removal is made as the user, C1) — `tests/unit/document-store-setup-register.test.ts` (test: T-SET-05)

### Implementation

- [X] T063 [US3] [FR-008, FR-037] Write folder set-up as the service: list drives, create library, list children, create folder and `_srih-move`, list permissions, grant folder permission; create only what is missing; report drift and change no existing permission — `connectors/document-store/folder-set-up.ts` (test: T061 passes)
- [X] T064 [US3] [FR-008, FR-001] Wire `setUpScopeFolders` into the connector (service identity only) and the register check for `Sites.Selected`, read from a setting that defaults to "not approved" outside simulated mode. The service credential is passed to the folder set-up module only; no other module, `moveDocument` included, receives it — `connectors/document-store/document-store-connector.ts`, `connectors/document-store/settings.ts` (test: T062, T037, T095 pass)

**Checkpoint**: T061 and T062 pass; the only service calls in the mock log are folder set-up calls (checked over the whole run in T078).

---

## Phase 8: User Story 6 — Never lose a document silently (Priority: P2)

**Goal**: Exactly once or reported not done, under the five fault modes; no queue or copy.

### Tests first

- [X] T065 [P] [US6] [FR-010, FR-011, FR-014, US6-s1, US6-s2, US6-s3, US6-s4, US6-s5, SIM-CON-08, SIM-MCK-05, SIM-M365-02, NFR-AVL-11] Failing fault tests: throttled (429, `Retry-After: 2`) waits at least 2 s and then stores once, or ends `throttled` with nothing stored; slow (10 s) with the 8,000 ms attempt limit gives `timeout`, no retry of the write inside the call, and a repeat leaves one file; down gives `unavailable`, the breaker opens after 5 failed calls and the next call sends no request, nothing stored and nothing queued; bad-data on details gives `bad_data` with no field of the reply passed on; duplicate on list returns each file once — `tests/integration/document-store-faults.test.ts` (test: T-FLT-01 to T-FLT-05)
- [X] T066 [P] [US6] [FR-009, US7-s11] Failing shared-error test: `health()` reports the mock's state under each fault mode; every failure reaches the caller as one of the nine shared categories and no other — `tests/integration/document-store-shared-errors.test.ts` (test: T-SHR-01)

### Implementation

- [X] T067 [US6] [FR-010, FR-011] Wire the shared retry (never sooner than `Retry-After`), the 8,000 ms attempt and 30,000 ms call limits, the breaker, no retry of a write inside the call, and list de-duplication into the connector — `connectors/document-store/document-store-connector.ts`, `connectors/document-store/graph-client.ts` (test: T065, T066 pass)

**Checkpoint**: T065 and T066 pass.

---

## Phase 9: User Story 7 — Modes, data classes, request id, limits (Priority: P3)

### Tests first

- [X] T068 [P] [US7] [FR-016, US7-s6, SIM-MCK-10, NFR-INT-08] Failing data-class test: a store request with one field of each of the seven classes sends the `general`, `sensitive` and `restricted` fields to the mock and not the other four; the connector's diagnostic names the four dropped — `tests/integration/document-store-data-class.test.ts` (test: T-DCF-01)
- [X] T069 [P] [US7] [FR-017, US7-s5, SIM-MCK-12] Failing request-id test: a request id given to the documents gateway appears in the connector diagnostic, the mock's request log (`client-request-id`) and the CON-12 test double's call; the pre-authenticated download address appears in no log — `tests/integration/document-store-request-id.test.ts` (test: T-RID-01)
- [X] T070 [P] [US7] [NFR-002, US7-s10, NFR-PERF-10, NFR-INT-11] Failing limiter unit test: with a test-only limit of 5 per second the sixth call in a second waits in the connector and is not sent. No product limit value is written; headroom is F-036's (DEC-F007-13) — `tests/unit/document-store-rate-limit.test.ts` (test: T-RATE-01)
- [X] T071 [P] [US7] [FR-034, US7-s13, FS-ACC-08] Failing audit test (F-008 merged, T002; the documents mock's recorder from T094): SEED-USER-001 reads a document's details through the documents gateway and CON-05 with a known request id; CON-12 `readAuditEvents` (F-008's connector, against the SYS-010 mock of the same run) for a window around the call returns an event whose `id` carries that request id (`DOC-{request id}-{nn}`), with `operation` `FileAccessed` and `objectId` the document's item id; a download in the same test gives a `FileDownloaded` event with its own request id; CON-05's capabilities hold no access-log operation — `tests/integration/document-store-audit.test.ts` (test: T-AUDIT-01)

### Implementation

- [X] T072 [US7] [FR-016] Apply F-002's data-class filter to the store request and log what it dropped — `connectors/document-store/document-store-connector.ts` (test: T068 passes)
- [X] T073 [US7] [FR-017] Carry the request id through gateway, connector, `client-request-id` and the CON-12 call, and write payload-free diagnostics (no file name, content or download address) — `connectors/document-store/graph-client.ts`, `services/bff/src/documents/documents-gateway.ts` (test: T069 passes)
- [X] T074 [US7] [NFR-002] Wire F-002's per-user rate limiter with the limit from settings — `connectors/document-store/document-store-connector.ts`, `connectors/document-store/settings.ts` (test: T070 passes)
- [X] T075 [US7] [FR-034] Record the FS-ACC-08 evidence for documents in `S/implementation-notes.md`: T071's result (the event read through CON-12, the request id in its id), that CON-05 has no access-log operation, and that in simulated mode the documents mock's recorder (T094) stands in for SharePoint feeding the Microsoft 365 audit log, so the real feed is evidence a person produces in sandbox mode (listed in T088). No gateway or connector change — `S/implementation-notes.md` (test: T071 and T093 pass; the note names both tests and the sandbox item)
- [X] T076 [US7] [FR-011, FR-021, US7-s7, SIM-CON-02, FS-ACC-08] Write the connector pointer file `connectors/document-store/SPEC.md` to `S/connector-specification.md` and check the specification states the operations, permissions (the user's delegated permission for every file operation, the removal of the old item in a move across scopes included; the service for folder set-up only), labels asked of CON-12, data classes, limits, error handling, modes, that FS-ACC-08 is met by CON-12, and what the simulation cannot prove — `connectors/document-store/SPEC.md` (test: reviewer check, E12; list any difference between code and specification in `S/implementation-notes.md`)

**Checkpoint**: T068 to T071 pass.

---

## Phase 10: Polish and closing tasks

- [X] T077 [P] [NFR-003] Failing-then-passing offline test: the F-007 suites pass with outbound network blocked — `tests/integration/document-store-offline.test.ts` (test: T-OFF-01)
- [X] T078 [P] [FR-001, FR-008, NFR-SEC-A11] Service-call guard test over the whole F-007 run: the mock's log holds service-token requests only for the folder set-up operations (`listDrives`, `createLibrary`, `listChildren`, `createFolder`, `listPermissions`, `grantFolderPermission`) and none for `deleteItem`, `copyItem`, `moveItem`, `uploadSmallFile`, `getItemContent` or a file's `getItem`; every `deleteItem` carries a user token and is preceded, in the same move, by that user's remove check (`listPermissions` on the old folder) and a user-token `getItem` of the same `from` item. The guard fails on the first service-token request outside the set-up list — `tests/helpers/documents-service-log-guard.ts`, `tests/integration/document-store-service-calls.test.ts` (test: T-ID-03, T-ID-04 whole-run part)
- [X] T079 [FR-014] Write the parity note: the contract tests of T-CTR-01 are the ones a person runs in sandbox mode (T-PAR-01); an agent does not run them. The note lists what stays unproven in simulated mode (folder permissions and labels on real SharePoint, CF-21) — `S/sandbox-handoff.md` (test: the note names the tests and the evidence a person produces)
- [X] T080 [P] [FR-011, FR-021] Check `docs/architecture/architecture.md` section "F-007 document store boundary" against the built code: seven sequences with their failure paths, trust boundaries, the four ADRs' statuses; correct the document where the code differs and list changes in `S/implementation-notes.md` — `docs/architecture/architecture.md` (test: each sequence names the module that implements it)
- [X] T081 [FR-005, FR-018, FR-028] Map every threat-model row (S-, T-, I-, L- items of `S/threat-model.md`) to a passing test with its pass and fail criterion in a table — `S/implementation-notes.md` (test: no row without a passing test; a row without one is reported open, never passed)
- [X] T082 [P] [FR-017] Observability check: log lines from connector, gateway and mock hold the request id and a category but no file name, content, token or pre-authenticated address (assert on captured log output) — `tests/integration/document-store-diagnostics.test.ts` (test: payload-free diagnostics; metrics and alerts are F-011)
- [X] T083 [NFR-001, NFR-003, NFR-004] NFR verification per D05: run each check of `S/nfr-verification-plan.md` and record Observed or `not run` per NFR — `S/implementation-notes.md` (test: all four NFRs have a recorded result)
- [X] T084 [FR-025] Run lint, type check, build, the full test suite and the security scan available in the repository; record each as Observed or `not run` (no secret-scan command exists in `package.json`; if gitleaks is not installed, write `scan: not run`, never ✔) — `S/implementation-notes.md` (test: results recorded with the commands)
- [X] T085 [NFR-004] Run `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py`; record results; confirm no unapproved scope is used outside simulated mode — `S/implementation-notes.md` (test: both exit 0)
- [X] T086 [NFR-002] Performance evidence: record the FS-ACC-07 15-minute fake-timer result (T052, T056) and the SIM-MCK-14 five-minute start (T025); record the 50% headroom measure as moved to F-036, never as passed — `S/implementation-notes.md` (test: both measures recorded)
- [X] T087 [FR-011] Run book, monitoring and rollback: how to start the mock, read its status view, repeat a held move, read a `moving` status; rollback is reverting the merge commit (connector, mock, gateway, setting, probe doors, generator extension, pack back to its base version with its 24 seeds, optional `driveId`) with no partial rollback — `S/run-book.md` (test: each step names a command or a file)
- [X] T088 [FR-014, FR-034, SIM-MCK-09, SIM-M365-06, NFR-INT-11] Write the hand-off for a person: sandbox parity run (T-PAR-01); the [Confirm] vendor facts (DEC-F007-11), including how real SharePoint shows a user's right to remove from a folder (the DS-10 remove check: folder permissions read as the user against the token's `groups` claim) and OI-F007-RB (recycle bin after a user delete); **Spectral lint of the three contract files (P5, not run; Decision, tasks feedback item 3: deadline G5)**; the two permission register entries to propose (DEC-F007-03 delegated, which also covers the user's removal in a move across scopes; DEC-F007-04 `Sites.Selected`, folder set-up only); OI-02 before folder set-up outside simulated mode; the real Microsoft 365 audit feed for documents (FS-ACC-08: SharePoint events read through CON-12, standing in for the mock recorder of T094); encryption at rest for SYS-004 (NFR-001, `nfr-verification-plan.md`); I-05 for the security lead — `S/sandbox-handoff.md` (test: each item has an owner and a gate; the Spectral item names G5)
- [X] T089 [FR-006, FR-035, SC-013, FS-ACC-06, FS-CAP-09, FS-DOC-02, FS-DOC-03, NFR-DAT-03, NFR-DAT-04, NFR-INT-12, SIM-CON-09, SIM-MCK-02, SYN-SEED-06] Record what other features carry (each baseline ID above is out of scope here: FS-ACC-06 F-019 and F-028; FS-CAP-09 F-018; FS-DOC-02 and FS-DOC-03 F-024; NFR-DAT-03 and NFR-DAT-04 F-008; NFR-INT-12 and SIM-CON-09 certification at a client; SIM-MCK-02 F-011; SYN-SEED-06 F-019): F-006 (stores the held `IncompleteMove` in `srih_incompletemove`, DEC-F006-21; move authority with no person; alert), F-018 and F-024 (IT-122 end to end; routes; save the Document record through CON-08; **SC-013 hand-off check** (tasks feedback item 5): "zero label calls are made by F-018 or F-024 code" — each of their plans carries a test or a static check that their code calls no CON-12 label operation and stores only through F-007's store operation; F-007 cannot test it), F-036 (headroom, real latency), F-012 (hold-aside), F-048 (Local size) — `S/implementation-notes.md` (test: each item names the feature; the SC-013 item names F-018 and F-024 and the check each carries)
- [X] T090 [P] [FR-027, FR-033] Docs and release-notes draft: what was added, the pack version change, the F-005 contract 1.2.0 change, what a person must still do — `S/release-notes.md` (test: names every changed shared file)
- [X] T091 [FR-011] "How to read this change" note for each pull request, per code readability standard (RD-29): file order, one line per module, the tests to read first, the plan documents updated (`docs/architecture/architecture.md`, F-005 contract) — `S/implementation-notes.md` (test: section present and lists every plan document changed)
- [X] T092 [FR-023, NFR-003] Final run: `npm run generate`, `npm run validate`, `npm run build`, `npm run lint`, `npm run type-check`, `npm test`, `npm run probe`, `npm run start:local` (T-STR-01); record the results and the first-failing-run table; tick no box for a check that did not run — `S/implementation-notes.md` (test: every command's result is recorded; `quickstart.md` steps 1 to 11 match)

---

## Coverage

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T008, T009, T010, T037, T045, T053, T095, T058, T064, T078 | T008, T037, T053, T095, T078 |
| FR-002 | T009, T021, T037, T049 | T021, T037 |
| FR-003 | T038, T043, T047, T050 | T038, T043 |
| FR-004 | T020, T021, T028 | T020, T021 |
| FR-005 | T038, T039, T047, T049, T081 | T038, T039 |
| FR-006 | T021, T028, T047, T052–T056, T095, T057–T060, T089 | T021, T052, T053, T054, T055, T056, T095 |
| FR-007 | T041, T049 | T041 |
| FR-008 | T012, T037, T061–T064, T078, T095 | T037, T061, T062, T078, T095 |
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
| FR-024 | T023, T031, T093, T094 | T023, T093 |
| FR-025 | T022, T084 | T022 |
| FR-026 | T004, T014, T026 | T004, T014 |
| FR-027 | T002, T003, T014, T016, T017, T019, T026, T027 | T014, T016, T017, T019 |
| FR-028 | T026, T039, T040, T081 | T039, T040 |
| FR-029 | T014, T026 | T014 |
| FR-030 | T034, T035, T036 | T034, T035 |
| FR-031 | T015, T026 | T015 |
| FR-032 | T014, T026 | T014 |
| FR-033 | T003, T018, T027 | T018 |
| FR-034 | T002, T093, T094, T071, T075, T088 | T093, T071 |
| FR-035 | T002, T038, T041, T049, T052, T057, T089 | T038, T041, T052 |
| FR-036 | T042, T049 | T042 |
| FR-037 | T003, T004, T007, T012, T063 | T004, T007 |
| NFR-001 | T006, T011, T045, T083, T088 | T006 |
| NFR-002 | T070, T074, T086 | T070 |
| NFR-003 | T077, T083 | T077 |
| NFR-004 | T003, T006, T011, T032, T083, T085 | T006 |

The baseline IDs the spec cites (FS, BRU, NFR-xxx-nn, SIM, SYN, IT) are on the spec scenarios the task lines name; those left to other features are listed in T089.

Success criteria map to tests as `test-strategy.md` lists: SC-001 T039; SC-002 T040; SC-003 T038, T020, T052, T095; SC-004 T052, T053, T054, T055, T056; SC-005 T065; SC-006 T014, T015; SC-007 T034; SC-008 T025; SC-009 T006; SC-010 T019; SC-011 T068; SC-012 T061; SC-013 T038, T041, T052, T053 (F-007's part), and T089 (hand-off check: "zero label calls by F-018 or F-024" is tested in their plans); SC-014 T018, T019.

## Dependencies and execution order

### Phase dependencies

- **Setup (Phase 1)**: no dependencies. T001 is the G3 carry-in and goes first; T002 is a stop condition for the rest.
- **Foundational (Phase 2)**: needs Phase 1. It blocks every story.
- **US4 (Phase 3)** needs Phase 2; T094 needs T029 (it adds the recorder calls to `server.ts`). **US5 (Phase 4)** needs T026 (seed). **US1 (Phase 5)** needs Phase 3 and Phase 4 (the access tests read the answer key). **US2 (Phase 6)** needs US1 (its tests run through the connector and gateway). **US3 (Phase 7)** needs US1 (`document-store-connector.ts`). **US6 (Phase 8)** needs US1 and T030. **US7 (Phase 9)** needs US1 and, for T071, F-008 merged (Observed, T002) and T094 done.
- **Polish (Phase 10)** needs every story phase.

### Within a phase

- Tests first, each seen failing. Then types and schemas, then shared code, then the mock or connector module, then wiring.
- Same-file tasks are never marked [P]: `document-store-connector.ts` is touched by T049, T059, T064, T067, T072, T074, in that order; `documents-gateway.ts` by T050, T060, T073; `graph-client.ts` by T045, T067, T073; `settings.ts` by T011, T064, T074; `derive-seeds.ts` by T026, T027; `mocks/document-store/server.ts` by T029, T094; `access-checks.ts` by T047 only (T057 and T058 call it).

### Parallel opportunities

- Phase 2 tests: T004 to T008 together.
- Phase 3 tests: T014 to T025 and T093 together (thirteen different files).
- Phase 4 tests: T034 and T035 together.
- Phase 5 tests: T037 to T044 together. Modules: T046, T047, T048 together.
- Phase 6 tests: T052 to T056 and T095 together (six different files).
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
- Contract lint (P5) is **not run**: Spectral is not installed. T088 hands it to a person with a G5 deadline (**Decision**, tasks feedback item 3); P5 is not marked passed.
- The TLS 1.1 case of T006 is red until T045 exists; it is the one expected failure at the Phase 2 checkpoint.
- If F-006's approved plan is not on the base branch at T002, `IncompleteMove` keeps data-model §1's field names and the gap is listed in the notes (tasks feedback item 9).
- The 50% headroom measure is F-036's (DEC-F007-13); T086 records it as moved, not passed.
- Where F-006 stores a held `IncompleteMove` is F-006's plan; until it lands, the status `moving` appears only in F-007's own tests (T054, T056).
- If the pack base version, F-008's port, or F-005's contract version differ from the plan's values, T002 stops the run.

### Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/spec.md` | Changed by tasks feedback 1 and 2; re-approved at G4 | `faeba7bbea25` |
| `specs/007-document-store-connector/plan.md` | Changed by tasks feedback 1 and 2; re-approved at G4 (T001 changes its spec hash line) | `6f7c9c20abd2` |
| `specs/007-document-store-connector/data-model.md` | Changed by tasks feedback 1 and 2 | `0086f10db2c7` |
| `specs/007-document-store-connector/test-strategy.md` | Changed by tasks feedback 1 and 2; confirmed by hash in the G4 pack | `be52ed41c00b` |
| `specs/007-document-store-connector/contracts/document-store-port.md` | Changed by tasks feedback 1 and 2 | `acd5392bc786` |
| `specs/007-document-store-connector/mock-specification.md` | Changed by tasks feedback 1 and 2 | `560f503f8ede` |
| `governance/approvals/007-document-store-connector/G3.yaml` | 2026-12-03 (carry-in, T001) | not hashed |
| `specs/007-document-store-connector/review/tasks-feedback-1.md` | Tasks feedback 1 | `db7a4afe4fed` |
| `specs/007-document-store-connector/review/tasks-feedback-2.md` | Tasks feedback 2 (same text as 1) | `66d37c28f95a` |
| `specs/008-audit-labels-security-monitoring/contracts/audit-labels-mock.openapi.yaml` (`AuditLogRecord`, observed) | F-008, merged at `64b5000` | `6be0cbb9cad4` |
| `mocks/sys-010-audit-labels/state.ts` (per-run audit rows, observed) | F-008, merged at `64b5000` | `0d969445b30d` |
| `specs/005-record-store-connector-and/tasks.md` (format pattern) | F-005 | `bcfdbc622fbd` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | 2.7.0 | `c7ec60700667` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |

## Phase 11: Convergence

- [ ] T096 [FR-016] CRITICAL: give the kept-value drop in `filterExtraFields` (a kept `general`, `sensitive` or `restricted` extra field whose value is not text, a number or true/false is dropped and named) its test-first evidence: add a T-DCF-01 case where such a field is named in `omittedFieldNames` and neither its name nor its value reaches the mock (file, list item fields or log), see it fail with the drop taken out, restore the drop, and record the failing run in `S/implementation-notes.md` §4. The behaviour is not in the feedback's text and has no test today. If a person rejects it at the gate, remove it instead — `tests/integration/document-store-data-class.test.ts`, `connectors/document-store/document-store-connector.ts` per Constitution P10 (contradicts)
- [ ] T097 [FR-035, FR-010, FR-016, US1-s11, SC-013] Close the store path where a failed list item fields update leaves a stored file with no label. Today `storeDocument` uploads, then calls `updateListItemFields`, and returns the failure category without calling CON-12 `applyLabels` if that call fails. A kept field outside the contract's `ListItemFields` (name pattern, at most 20 fields, text at most 255 characters) gets a 400 from the mock after every upload. So every repeat stores once, fails again, and the file stays in its folder without a label. Tests first, in a new T-DCF-02 (a kept field with 300 characters of text; a `throttled` and an `unavailable` reply on `updateListItemFields` only): (a) treat a kept field that does not fit `ListItemFields` as `connector-specification.md` §5 already treats a value that is not plain: drop it and name it in `omittedFieldNames`, before any SharePoint call; (b) when the fields update fails after the file is stored, still make the `applyLabels` call as the user; the caller gets the fields failure's shared category (never `stored`), and a repeat completes with one file, the fields set once and the label applied. Record any difference from the connector specification in `S/implementation-notes.md` — `tests/integration/document-store-data-class.test.ts`, `connectors/document-store/document-store-connector.ts` per FR-035 (contradicts)
- [ ] T098 [FR-019, US7-s12, NFR-RF-04] Make `npm run probe` run the four document doors (`document-list`, `document-details`, `document-download`, `document-direct-link`) for a user in each placeholder scope against the documents mock of the simulation environment, through `probeDocumentDoors`. Add their attempts to the probe report and to the computed result, so that a document leak fails the probe run. Today `runProbe` covers F-043's doors only and the report holds no document door (**Observed**, report `416fb69a927b…`), so `quickstart.md` step 9 and T051's test line ("`npm run probe` reports no leak") are not met. Test first: a probe CLI test whose report lists the four document doors for each placeholder scope, and which fails with a test-only document leak. Keep F-043's seven doors and their `not-tested` result unchanged — `mocks/ring-fence-probe/probe.ts`, `mocks/ring-fence-probe/probe-report.ts`, `tests/security/document-store-ring-fence-probe.test.ts` per FR-019 (partial)
- [ ] T099 [FR-034, FS-ACC-08, US7-s13] Check the full T-MCK-09 event lists of a connector sequence end to end, including the SYS-010 `applyLabels` events that G4 decision 2 asked for. Today `tests/integration/document-store-audit.test.ts` sends the harness's label calls to the CON-12 test double, because an item the documents mock creates during a run is not in F-008's per-run label store. Let that store take run-created items additively, as T094 did for audit events, with no change to F-008's contract file or its existing rows. Route the harness's label calls to the SYS-010 mock of the same run and assert the store (02), within-library (03) and cross-scope (03) `FileModified` label events with their `nn`. F-008's suites must still pass — `mocks/sys-010-audit-labels/state.ts`, `tests/integration/document-store-audit.test.ts`, `tests/helpers/` (the connector harness) per FR-034 (partial)
- [ ] T100 [FR-008, SC-012, US3-s6] Find the cause of the intermittent T-SET-03 failure under full-suite load (1 of 4 full runs, `S/implementation-notes.md` §4d and §8, not investigated), and make the test deterministic without weakening any assertion. Record the cause and the fix in `S/implementation-notes.md`. Test: `tests/integration/document-store-setup.test.ts` passes in 5 consecutive full `npm test` runs — `tests/integration/document-store-setup.test.ts` per SC-012 (partial)
