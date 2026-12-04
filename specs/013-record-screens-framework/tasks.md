# Tasks: Record Screens Framework (F-013)

**Input**: Approved feature documents under `specs/013-record-screens-framework/` (`spec.md`, `plan.md`, `research.md`,
`data-model.md`, `contracts/`, `architecture/`, `test-strategy.md`, `threat-model.md`, `nfr-verification-plan.md`,
`ring-fencing-residency.md`, `connector-impact.md`, `quickstart.md`)

**Prerequisites**: G3 valid (`check_gate.py --feature 013 --gate G3` passed, Observed). The G3 record
(`governance/approvals/013-record-screens-framework/G3.yaml`) told the tasks stage to apply its decisions 1 to 11 to
the plan documents first. They were applied before this list was written, so G3 will report STALE for `plan.md`,
`data-model.md`, `research.md`, `contracts/record-door-conventions.md`, `contracts/records-bff.openapi.yaml` and
`contracts/framework-answer-key.schema.json`. That is expected; a person re-approves them at G4. Also changed:
`test-strategy.md` (TS-04, TS-09, TS-11, TS-21, TS-22, TS-23; new TS-38, TS-39), `architecture/ADR-F013-01` (Consequences),
new `architecture/CR-F013-02-access-bff-door-kind-and-problem-types.md`, `spec.md` Clarifications (Q2 bullet) with
`checklists/spec-changes.md` SCH-19, and the G3 pack §4 and §5.

Open items that do not block these tasks: DEC-F013-07 (decided at G4; this list keeps every FR-035 component, so a
rejection of the move needs no new task), OI-F013-01 (architect, G5), OI-F013-02 (checked in T008), OI-F013-04
(architect, before the first sandbox run; F-011), GAP-F013-01 (carried to F-014).

Revision 2 applies `review/tasks-feedback-1.md` (product owner, 2026-12-04): split passes in T026, T027, T028, T029
and T031; records mock down and bad-data saves in T030; the T-16 input limits and rate limit in T017; the
`outcome_unknown` type tested first in T001 and the skipped F-006 test updated in T002; "only the fields asked for"
in T016 and T024; and review items W4 to W10. Still 37 tasks. Cross-artifact analysis: `analysis.md`.

**Tests**: Included. Every behaviour has a task that writes a failing test, placed before the task that makes it
pass. Each test task says what a caller observes. Test ids `TS-nn` are from `test-strategy.md`.

**Organization**: By user story, in **dependency order**, not story number: the contract check first; the record
store change (CR-F013-01) and the pack (US8) before anything that reads records; the start path (US1) before every
test that needs the running system; the read doors (US6) before the web blocks; the shared components (US7) before
the list (US2), record page (US3) and form (US4). Story 5 moved to F-016 at G2 and has no tasks here.

## Task line format

`- [ ] T### [P?] [US#?] Description — path(s) — trace IDs — test: TS-nn`

`[P]` means different files and no dependency on an incomplete task. Task numbers in "Dependencies" and "Parallel
examples" below match this list.

## Rules that apply to every task

- One task per commit, message `T### [FR-###] short summary` (AGENTS.md).
- Follow `governance/standards/code-readability-standard.md`: simple code, glossary names, comments that say why.
- A test must be seen to fail before the code that makes it pass is written; record the first failing run in
  `specs/013-record-screens-framework/implementation-notes.md` as Observed.
- Every test that needs the running system uses `startSystem()` from `tests/helpers/started-system.ts` (FR-004).
  Every test that shows records signs in as a seeded user and compares with the framework answer key (FR-042).
- No task writes a human-owned file (nothing under `.github/`, `governance/`, `prompts/`, `policy/`; not `AGENTS.md`,
  `CLAUDE.md`, `.dependency-cruiser.cjs`, `.spectral.yaml`, `.gitleaks.toml`). If a task finds it needs one changed,
  it lists the change in `implementation-notes.md` for a person and goes on. A CI workflow, if one is needed, goes
  under `pipeline/proposed/` with a hand-off note.
- Changes to another feature's files only as a change request allows: CR-F013-01 (F-005) and CR-F013-02 (F-006),
  both accepted at G3. Each keeps that feature's own tests passing unchanged.
- Only existing pinned packages. No new package, service or model (ADR-F013-03).
- Simulated mode only. No tenant, no internet, no deploy, no connector set to `live`. Synthetic data only; test data
  comes from the pack generator, never by hand.
- `tasks.md` is changed only by ticking boxes. Notes go in `implementation-notes.md`.

## Phase 1: Setup (contract check first)

**Purpose**: Contracts are checked before any code is written against them (P5), and F-006's contract gets the two
additive changes the G3 record accepted.

- [X] T001 [P] Write the failing contract tests. `tests/contract/records-bff-contract.test.ts`: parses `specs/013-record-screens-framework/contracts/records-bff.openapi.yaml` with its `$ref`s to F-006 resolved and `contracts/framework-answer-key.schema.json` with `ajv` 2020; asserts F-006's `Problem.type` enum holds `urn:srih:problem:identity_unavailable` and `urn:srih:problem:outcome_unknown` (CR-F013-02 part B). `tests/unit/outcome-unknown-problem.test.ts`: the reply F-006's scope-change door sends for a slow or throttled scope change (the `outcome_unknown` kind written by `sendProblem` in `services/bff/src/api/problem.ts`) has type `urn:srih:problem:outcome_unknown`, status 503, the same title and detail as today, and validates against F-006's `Problem` schema; it fails first because the type sent today is `urn:srih:problem:unavailable` (the end-to-end door case is the skipped test T002 updates, because the door refuses 403 until F-049). `tests/contract/record-door-conventions.test.ts`: reads every contract that `scripts/local-system/served-contracts.ts` lists as served by the backend, and `records-bff.openapi.yaml` always, finds each operation under `/api/v1/records` or carrying `x-srih-door-kind`, and fails naming `METHOD path (operationId)` and the rule for any breach of RDC-01 to RDC-12; F-006's `changeRecordScopeAndSensitivity` is checked against RDC-01, RDC-03 to RDC-10 and RDC-12. Expected first run: fails (no door kind on the scope-change door, two types missing, `outcome_unknown` sent as `unavailable`, no `served-contracts.ts`). Spectral is not installed (F-008 OD-4): record `spectral: not run` with that reason. — `tests/contract/records-bff-contract.test.ts`, `tests/unit/outcome-unknown-problem.test.ts`, `tests/contract/record-door-conventions.test.ts` — FR-030, FR-031, FR-034 — test: TS-22, TS-38 (contract part)
- [X] T002 Apply CR-F013-02 (accepted at G3 by the F-006 owner): add `x-srih-door-kind: write` to `changeRecordScopeAndSensitivity` and add `urn:srih:problem:identity_unavailable` and `urn:srih:problem:outcome_unknown` to `Problem.type` in `specs/006-access-model/contracts/access-bff.openapi.yaml`; in `services/bff/src/api/problem.ts` drop the `type: "unavailable"` override so `outcome_unknown` is sent with its own type (same status, title and detail). In the skipped test `tests/integration/access-scope-change.test.ts:282-292` change only the expected type from `urn:srih:problem:unavailable` to `urn:srih:problem:outcome_unknown` (CR-F013-02 part B allows it); leave its `describe.skip` in place (it predates F-013; the door refuses 403 until F-049) and record that skip and this one-line change in `implementation-notes.md`. Nothing else changes. Run F-006's suites and confirm they pass unchanged; record the run. — `specs/006-access-model/contracts/access-bff.openapi.yaml`, `services/bff/src/api/problem.ts`, `tests/integration/access-scope-change.test.ts` — FR-030, FR-031 — test: T001 (enum, door-kind and problem-type parts), F-006 suites unchanged
- [X] T003 [P] Write the failing guard test: every `*.openapi.yaml` under `specs/` is either listed in `served-contracts.ts` with the part that serves it (`backend` or `background-service`) and its owning feature, or in its exclusion list with a reason; an unlisted file fails, named. — `tests/contract/served-contracts.test.ts` — FR-003 — test: TS-06
- [X] T004 Write `scripts/local-system/served-contracts.ts`: the served contracts of the merged features (F-004, F-006, F-008 elevation, F-010, F-012 job control) and the exclusion list with a reason for each (copied vendor interfaces, mock contracts). `records-bff.openapi.yaml` is added by T019 once its routes are wired. T003 passes; T001 passes once T002 is in. — `scripts/local-system/served-contracts.ts` — FR-003, FR-030 — test: T003, T001

**Checkpoint**: The contract check runs green (P5 closed); the convention check finds 0 findings on the served contracts.

## Phase 2: Foundational — record store sort and one-table search (CR-F013-01)

**Purpose**: The store sorts and scopes search; the list and search doors depend on it. The mock changes first, then the connector (mock before connector).

- [X] T005 [P] Write the failing tests for CR-F013-01. Mock (`tests/unit/records-mock-orderby-search.test.ts`): a sorted page matches a sort of the seed with id ascending as the tie-breaker; `entities` with one table returns only that table; `selectColumns` returns only those columns, hidden ones `null`; any other `$orderby` form → 400; a sort on a column hidden from the caller → 400. Connector (`tests/contract/record-store-orderby-search.test.ts`): `orderBy` sends `$orderby=<column> <dir>,<idcolumn> asc`; two sorted pages hold no record twice; a sort on a hidden column is refused `bad_data` naming the field; search with `tables` and `fields` returns hits with those fields only. — `tests/unit/records-mock-orderby-search.test.ts`, `tests/contract/record-store-orderby-search.test.ts` — FR-010, FR-012, FR-031 — test: TS-35
- [X] T006 Implement CR-F013-01, mock first: `mocks/record-store/odata-query.ts`, `search.ts`, `lookups.ts`, `description.ts` (exactly the two new forms; RS-10 unchanged), then `connectors/record-store/port.ts` (`ListQuery.orderBy`, `SearchOptions.tables` and `fields`, `SearchHit.fields`) and `record-store-connector.ts`, and the F-005 documents the CR names (`specs/005-record-store-connector-and/contracts/record-store-port.md`, `record-store-webapi.openapi.yaml`). T005 passes; F-005's suites pass unchanged. — paths as listed — FR-010, FR-012, FR-031 — test: T005, F-005 suites unchanged

## Phase 3: User Story 8 — Testers get the expected screens from the pack (Priority: P2, built first because every later test reads it)

**Goal**: The pack holds what FR-041 lists and the framework answer key is made by the generator.

**Independent test**: Run the generator twice with the same configuration and seed; the framework answer key is byte-identical and agrees with the seeds.

- [X] T007 [P] [US8] Write the failing pack tests. `tests/unit/framework-pack-items.test.ts`: the generated pack holds a proving list in which one seeded user sees more than 100 records, seeded users in two scopes and at each clearance and one without the column profile, at least 2 archived records, one record whose text looks like markup, one organisation name of 200 characters, and planned search terms including one that matches only a record some user may not see; new names pass `name-screening.ts`; addresses are simulation-domain only. `tests/unit/framework-answer-key.test.ts`: the answer key validates against `framework-answer-key.schema.json`; names its seeds by path and SHA-256 and its tests; its `visible`, `sortedBy`, `maskedFields`, `searchHits` and `mayNotOpen` agree with the records seed and access settings seed under F-006's rule; two runs with the same configuration and seed are byte-identical. `tests/security/answer-key-not-loaded.test.ts`: no module under `services/`, `apps/`, `mocks/` or `connectors/` imports the answer key, and no answer-key file or value is in any mock's loaded data. — paths as listed — FR-040, FR-041, FR-042, SYN-KEY-04, SYN-KEY-06, SYN-PRN-04, SYN-PRN-07, SYN-SEED-01, SYN-SEED-02, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, NFR-SEC-D07 — test: TS-32, TS-33, TS-34
- [X] T008 [US8] Implement `data/synthetic/framework-items.ts` (the FR-041 additions, from the existing cast, phrase banks and invented-name lists only, screened as manifest decision 5 sets out) and `data/synthetic/framework-answer-key.ts` (writes `data/synthetic/answer-key/framework-answer-key.json`, including `sortedBy` for each sortable column of each proving list, G3 item 9); add the `setting` row `records.listPageSize` = 25 (DEC-F013-08); call both from `data/synthetic/generate-pack.ts`; set pack version 2.5.0 in `data/synthetic/config/pack.json` (DEC-F013-05); run `npm run generate` and `npm run validate` and commit the regenerated pack and seeds. If `sys-001.json` changed (OI-F013-02), record it in `implementation-notes.md` and stop for a person's directory review before T009. T007 passes. — paths as listed — FR-040, FR-041, SYN-SEED-01, SYN-SEED-02, SYN-KEY-04 — test: T007

## Phase 4: User Story 1 — One command starts everything built, and every built door answers (Priority: P1)

**Goal**: `npm run start:local` and `startSystem()` start the same parts from one definition; every served door answers.

**Independent test**: With outbound network blocked, run `npm run start:local`, read its result lines, then run the door inventory and the access probe against it; repeat through the helper.

- [X] T009 [P] [US1] Write the failing start-command tests in `tests/system/start-command.test.ts`, running `npm run start:local` as a process with outbound network blocked (`tests/support/block-outbound-network.ts`): one `result=ready` line per part in LS-02 order, then `ready-in-seconds` under 300, and no `MOCK-TOKEN-` or bearer value in the output (TS-01); a seed of another pack version gives one failure line naming the part and the reason in plain words, every started port free afterwards, exit 1, no ready line (TS-02); a profile or connector mode `live` gives exit 1 and "Live mode is not allowed in a simulation environment. Nothing was started." with no part started (TS-03). — `tests/system/start-command.test.ts` — FR-001, FR-002, FR-006, NFR-INT-02, NFR-INT-09, NFR-INT-10, SIM-PRN-12, SIM-MCK-08, SIM-MCK-14, SIM-TEN-08, SIM-ENV-05 — test: TS-01, TS-02, TS-03
- [X] T010 [P] [US1] Write the failing helper tests. `tests/system/started-system-helper.test.ts`: the helper and the command produce the same part list and the same served doors and mocks; two helpers at once both start on free ports, and after `stop()` every port each used is free (Story 1 scenario 4); the helper refuses `live` like the command (TS-04, TS-03); after a test changes records and flows mock state, `resetMocks()` returns each mock to its seed (seed summary and a known record equal the seed) with no restart (TS-08). `tests/e2e/framework-started-system.spec.ts`: sign in as a seeded user on the started web app; the shell shows "SIMULATED DATA"; every page registered in F-010's `routing.ts` opens without the error state (TS-09, G3 item 8). — paths as listed — FR-004, FR-006, FR-007, SIM-MCK-06, SIM-MCK-15, SIM-PRN-06 — test: TS-03, TS-04, TS-08, TS-09
- [X] T011 [US1] Implement the one start path: `scripts/local-system/system-definition.ts` (ordered parts per LS-02, one `MockRunManager`, the flows-mock run credential passed to the background service as its CON-09 key, the web app through Vite's JavaScript API), `scripts/local-system/start-system.ts` (`startLocalSystem`: LS-01 live refusal before any part, LS-03 result lines, LS-04 stop all in reverse order on failure, LS-05 300-second limit), `scripts/start-local.ts` `main()` calling it with settings ports, `tests/helpers/started-system.ts` (`startSystem()` with free ports, `tokenFor`, `resetMocks`, `stop`), and the optional `manager` option in `mocks/scenario-engine/local-environment.ts`. T009 and T010 pass. — paths as listed — FR-001, FR-002, FR-004, FR-006, FR-007, NFR-INT-02, NFR-INT-09, NFR-INT-10, SIM-PRN-06, SIM-PRN-12, SIM-MCK-06, SIM-MCK-08, SIM-MCK-14, SIM-MCK-15, SIM-TEN-08, SIM-ENV-05 — test: T009, T010
- [X] T012 [P] [US1] Write the failing wiring tests. `tests/system/door-inventory.test.ts`: on the started system, every operation of every served contract, called as a seeded user allowed to use it, answers a status its contract declares; 0 unwired (404 on a declared path, 501, or 503 with no fault set), each named `METHOD path (operationId)`; no F-013 operation accepts create, change or archive; no `/api/test/` path answers in the command's system (TS-05). `tests/system/elevation-routes-started.test.ts`: F-008's elevation routes on the started backend: no token → 401, invalid request id → 400, flood → 429, a declared operation answers its contract (TS-37). `tests/security/proving-door-boundary.test.ts`: nothing under `services/`, `apps/` or `scripts/start-local.ts` imports `tests/stand-ins/framework-write-door.ts`; `createBackendServer` with `testRoutes` and no `SRIH_TEST_HARNESS=1`, or in a non-simulated mode, throws at start (TS-30). — paths as listed — FR-003, FR-028, NFR-SEC-D06 — test: TS-05, TS-30, TS-37
- [X] T013 [US1] In `services/bff/src/server.ts`: mount F-008's `createElevationRoutes` at its contract's `/bff/v1/…` behind the same request steps as `/api/*` (DEC-F013-03); add the `testRoutes` option, refused unless the mode is `simulated` and `SRIH_TEST_HARNESS=1`. Add F-008's elevation contract to `served-contracts.ts`. T012 passes (the inventory passes for every contract served so far). — `services/bff/src/server.ts`, `scripts/local-system/served-contracts.ts` — FR-003, FR-028, NFR-SEC-D06 — test: T012
- [X] T014 [P] [US1] Write the failing guard test: no file under `tests/` other than `tests/helpers/started-system.ts` imports `startLocalMockSuite`, `startLocalSuite`, `startLocalSimulation` or `startBackgroundSimulated`; each offender is named (G3 item 2). Expected first run: fails naming the eight files. — `tests/unit/start-helper-guard.test.ts` — FR-004 — test: TS-39
- [X] T015 [US1] Move the eight files onto `startSystem()`, keeping every assertion each made: `tests/security/start-token.test.ts`, `tests/integration/local-start.test.ts`, `local-start-f008.test.ts`, `local-start-simulation.test.ts`, `local-start-simulation-failure.test.ts`, `access-started-backend.test.ts`, `start-background.test.ts` and `tests/e2e/global-setup.ts`. List each file's assertions before and after in `implementation-notes.md`. T014 passes and every moved test passes. — paths as listed — FR-004 — test: T014, TS-04

**Checkpoint**: One start path; the inventory finds 0 unwired doors; every test that needs the system uses the helper.

## Phase 5: User Story 6 — A feature team adds a record door without new plumbing (Priority: P2; the read doors every screen needs)

**Goal**: Three read doors over F-006's read operations, following the conventions, logged, probed and traced.

**Independent test**: Call each read door through the started system in each problem case; compare with the answer key; trace one request id to the mock's log.

- [X] T016 [P] [US6] Write the failing read-door tests in `tests/system/record-doors.test.ts` and `tests/system/record-cursor.test.ts`, through `startSystem()`: for each seeded user and proving list, each page's ids and order equal the answer key at 25 per page; with the `records.listPageSize` setting row set to 10 for one run, a list request without `pageSize` returns 10 records (FR-009 default is a setting); and each sortable column's order equals `sortedBy` (compared, never computed); a record archived, or moved to a scope the user does not hold, after page 1 was read is not on page 2 and no record appears twice (edge case, P7); a hidden-field sort or filter → 400 naming the field; search returns the user's `searchHits` per term, a hidden-only term gives `count` 0 and no `nextCursor`, quotes and wildcards match as text; one record by id returns masked fields `null` and named in `maskedFields`; for each door, the keys of every returned record's `fields` equal exactly the fields the request asked for, no more (FR-032); a search whose matches reach the 10,000th gives no `nextCursor` on the page that holds it (FR-012 cap; `tests/unit/record-cursor.test.ts` against `record-cursor.ts` with a fixed test key, because no seeded table holds 10,000 records); a restricted record read, listed or found writes exactly one access-log entry for the request, and with the log unwritable the same read is 503 `log_unavailable` with no value; a role-step refusal is 403 and logged (TS-15); a decoded cursor holds no keyword or filter value, and a cursor reused with another query or after a restart → 400 `cursor` (TS-36). — `tests/system/record-doors.test.ts`, `tests/system/record-cursor.test.ts`, `tests/unit/record-cursor.test.ts` — FR-009, FR-010, FR-012, FR-013, FR-019, FR-020, FR-032, FS-ACC-01, FS-ACC-03, FS-ACC-04, FS-ACC-05, FS-ACC-08 — test: TS-10 (door part), TS-11 (door part), TS-13 (door part), TS-15, TS-36
- [X] T017 [P] [US6] Write the failing problem, trace and probe tests. `tests/system/record-door-problems.test.ts`: each read door with refusal, missing record, throttled store, slow store (10 s), store down and identity service down gives the declared problem type (`identity_unavailable` 503 valid against the contract), a plain title, `requestId` and no internal detail; a refused record and a missing record give the same body except `requestId` (TS-23, TS-20 door part); `getRecord` and `searchRecords` with the records mock in its bad-data mode give 503 `unavailable` and no record, and in its duplicate mode return each record once (CF-14). `tests/system/record-door-limits.test.ts` (threat-model T-16): one over-limit call per limit each read door takes — `pageSize` 101 (list, search), 31 fields (list, record, search), 6 filters (list), a search body over 4,000 characters (search) — gives 400 `bad_request` whose `field` names the parameter, and the records mock's request log holds no store call for that request id; a cursor past the 10,000th search match gives 400 naming `cursor` (checked in `tests/unit/record-cursor.test.ts` with a fixed test key, as in T016); a flood of each read door past the backend's per-client limit gives 429 `throttled` with `Retry-After` of 1 to 60 seconds and no hub data. `tests/system/request-id-path.test.ts`: one list, one record and one search request carry the same id in the request, the backend log line, the connector diagnostic line and the records mock's request log; no keyword appears in any log line or URL; and, for a user without the column profile reading a record with opinion fields, no masked or opinion value appears in any backend, connector or mock log line (TS-24, P-04, DC-08). `tests/system/access-probe-records.test.ts`: `npm run probe` against the started system reports a result for each of the three read doors and every other registered record door (TS-07). — `tests/system/record-door-problems.test.ts`, `tests/system/record-door-limits.test.ts`, `tests/system/request-id-path.test.ts`, `tests/system/access-probe-records.test.ts` — FR-005, FR-012, FR-020, FR-030, FR-033, FR-034, NFR-RF-01, NFR-RF-04, SIM-MCK-05, SIM-MCK-12 — test: TS-07, TS-20, TS-22 (limits enforced), TS-23, TS-24
- [X] T018 [US6] Implement the door helpers: `services/bff/src/records/record-door-fields.ts` (per table: filterable, sortable and searchable fields, name field, status field; RDC-06), `services/bff/src/api/record-cursor.ts` (opaque cursor bound by HMAC-SHA-256 over the canonical query; per-start key in simulated mode, key from configuration in hosted mode per OI-F013-04, never in browser code) and `services/bff/src/api/record-door-problems.ts` (connector failure → F-006 problem type, R-10). — paths as listed — FR-010, FR-011, FR-012, FR-030, FR-031 — test: T016 (cursor and field parts), T017 (problem part)
- [X] T019 [US6] Implement `services/bff/src/api/record-doors.ts` (`listRecords`, `getRecord`, `searchRecords`: input limits → F-006 `access-reads.ts` reads with their logging and fail-closed path, no second logging path → `RecordView` with only the fields asked for; page size from the request or the `records.listPageSize` setting row, 25 when missing), the three routes in `services/bff/src/server.ts`, the probe registration under `records-interface` in `mocks/ring-fence-probe/door-registry.ts`, `records-bff.openapi.yaml` added to `served-contracts.ts`, and the `generate:api-types` script in `package.json` extended to also write `apps/web/src/shared/records/records-types.ts`. T016, T017, T012 and T001 pass. — `services/bff/src/api/record-doors.ts`, `services/bff/src/server.ts`, `mocks/ring-fence-probe/door-registry.ts`, `scripts/local-system/served-contracts.ts`, `package.json`, `apps/web/src/shared/records/records-types.ts` — FR-005, FR-008, FR-009, FR-012, FR-013, FR-019, FR-020, FR-032, FR-033, FS-ACC-01, FS-ACC-03, FS-ACC-04, FS-ACC-05, FS-ACC-08, NFR-PERF-10, NFR-RF-01, NFR-RF-04 — test: T016, T017, T012, T001

**Checkpoint**: The read doors are served when started, probed, logged and traced. Backend work for the screens is done.

## Phase 6: User Story 7 — Screens share one set of components (Priority: P2)

**Goal**: The FS §9.5 components, used by every block.

**Independent test**: Render each component in each state with the tokens; remove colour; check the meaning stays.

- [X] T020 [P] [US7] Write the failing component tests in `tests/unit/records/components.test.tsx` and `tests/unit/records/date-time.test.ts`: at most one `PrimaryButton` per view (capitals), `SecondaryButton` outlined in sentence case; with colours removed `StatusChip`, `AiLabel` and `SensitivityBadge` keep an icon and a word; `AiLabel` sits beside a value until confirmed; `SourceLink` has an accessible name saying what it opens and, when selected, goes to the source record's address (the backend still decides on open, TS-20); `Tile`, `Card` (title, sentence, metadata, **Open**) and `RoleChip` (several allowed) render as FR-035 says; the pack's markup-looking title shows its characters as text and creates no element; `TruncatedText` gives the full value on focus and to a screen reader; `MaskedValue` shows a lock, "Hidden" and "You don't have access to this field."; `AiUnavailableState` says "AI is not available right now. The rest of this page still works."; `ErrorState` and `LoadingState` render; dates read "27 Nov 2026" and times are Canberra time for a fixed instant on each side of the daylight-saving change. — paths as listed — FR-014, FR-019, FR-035, FR-036, FR-037 — test: TS-27
- [X] T021 [US7] Implement `apps/web/src/shared/components/` (`PrimaryButton`, `SecondaryButton`, `Tile`, `Card`, `StatusChip`, `RoleChip`, `AiLabel`, `SensitivityBadge`, `SourceLink`, `MaskedValue`, `TruncatedText`, `ErrorState`, `LoadingState`, `AiUnavailableState`; F-010's `EmptyState` reused) using only F-010's token variables, React text nodes only (no `dangerouslySetInnerHTML`), and `apps/web/src/shared/format/date-time.ts`. T020 passes. — paths as listed — FR-014, FR-019, FR-035, FR-036, FR-037, NFR-UX-07, NFR-AVL-10, NFR-SEC-D08 — test: T020

## Phase 7: User Story 2 — A user finds a record in a list (Priority: P1) 🎯 MVP

**Goal**: A paged, sortable, filterable, searchable list over the read doors, proved per seeded user against the answer key.

**Independent test**: For each seeded test user, open a proving list; compare each page, the order, the masked fields, the search hits and the page split with the answer key.

- [X] T022 [P] [US2] Write the failing client tests. `tests/unit/records/records-client.test.ts`: every request sends a new `X-Request-Id` and calls only the backend-for-frontend; search is a POST with the keyword in the body; a `400 cursor` reply reloads page 1. `tests/unit/records/problem-messages.test.ts`: each problem type gives the one message per context (read, save) in `record-door-conventions.md`, with no code, status number or identifier; a reply of type `outcome_unknown` gives "The hub could not confirm the change." and "Open the record again to see whether it changed before you try again." also when the test replaces its title text, and never "Saved" (TS-38, G3 item 5). `tests/unit/records/list-view-state.test.ts`: filter, sort, keyword, page, cursor stack, view and archived option are kept in memory for the session, never in the address, `sessionStorage` or `localStorage`, and cleared at sign-out (TS-14 state part). — paths as listed — FR-015, FR-025, FR-033, FR-034, NFR-INT-06, NFR-UX-09, NFR-UX-10 — test: TS-14, TS-23 (web part), TS-38
- [X] T023 [US2] Implement `apps/web/src/shared/records/records-client.ts` (backend-for-frontend only, request id per request, idempotency key per user write action reused by its retries), `problem-messages.ts` (keyed by problem type and context; `outcome_unknown` by type) and `list-view-state.ts` (memory only). T022 passes. — paths as listed — FR-015, FR-024, FR-025, FR-033, FR-034, NFR-INT-06, NFR-UX-09, NFR-UX-10 — test: T022
- [X] T024 [P] [US2] Write the failing list tests in `tests/e2e/framework-list.spec.ts` (global setup through `startSystem()`): per seeded user and proving list, "Showing 1 to 25", **Next** and **Previous** as specified, every page equal to the answer key, a list of exactly 25 has no **Next**, the `fields` of each captured list request equal exactly the columns the list shows (FR-008, NFR-PERF-10), the mock's duplicate fault shows the record once, a bad-data fault shows "Something went wrong getting these records. Try again." and no partial page (TS-10); sort returns page 1 in the `sortedBy` order with `aria-sort` and words (TS-11); two filters combine, "Showing: …" in words, **Clear filters** restores the default, the role filter, personal filter, chart and export places shown only when filled (TS-12); planned terms show exactly the expected hits, a hidden-only term shows the empty state with no count, 0 and 101 characters send no request and show "Enter 1 to 100 characters." (TS-13); archived hidden by default and **Show archived** adds them marked "Archived"; empty state sentence and action, or sentence only; returning from a record opened on page 3 of a filtered search shows the same view with nothing in the address; the table and cards toggle keeps the same records and states the view in words (TS-14); a web build with a sandbox or live profile serves the not-found page at `/framework/records/...` (TS-31). — `tests/e2e/framework-list.spec.ts` — FR-008, FR-009, FR-010, FR-011, FR-012, FR-013, FR-014, FR-015, FR-042, FS-REG-01, BRU-10, NFR-PERF-10 — test: TS-10, TS-11, TS-12, TS-13, TS-14, TS-31
- [X] T025 [P] [US2] Write the failing accessibility suite in `tests/e2e/framework-accessibility.spec.ts`: axe finds 0 WCAG 2.1 A or AA violations on the list, record page and form in each state (loading, empty, error, AI unavailable); a keyboard-only walk pages, sorts, filters, searches, opens a record and saves a form with visible focus; focus moves to the list heading after a page change and "Showing 26 to 50" is announced; each field error is linked to its field; nothing is lost at 200% zoom or 320 CSS pixels; Chrome and Edge. It fails until T027, T029 and T031 are done. — `tests/e2e/framework-accessibility.spec.ts` — FR-038, NFR-UX-01, NFR-UX-02, NFR-UX-04, NFR-UX-05, NFR-UX-06 — test: TS-28
- [X] T026 [P] [US2] Write the failing performance suite: `tests/performance/playwright.framework.config.ts` (global setup through `startSystem()`, Local pack) and `tests/performance/framework-pages.perf.ts` (200 list and record page loads and 200 searches over the planned terms: 95th percentile page load at most 3 s and search at most 5 s; LCP and INP reported against 2.5 s and 200 ms, not binding; request counts per page reported); add the script `test:perf:framework` to `package.json`. Fails first: no proving page exists. The list part passes at T027 and the record-page part at T029. — `tests/performance/playwright.framework.config.ts`, `tests/performance/framework-pages.perf.ts`, `package.json` — FR-039, NFR-PERF-02, NFR-PERF-03, NFR-PERF-10, NFR-PERF-11 — test: TS-29
- [X] T027 [US2] Implement `apps/web/src/shared/records/RecordList.tsx`, `ListFilterBar.tsx`, `ListSearch.tsx`, `ListPager.tsx`, `ViewToggle.tsx` (as `contracts/building-blocks-ui.md` "RecordList": fields asked = columns, cursor stack, de-duplication by id, slots shown only when filled, archived marker, the four states) and the simulated-only proving list page in `apps/web/src/features/framework-proving/` registered in F-010's `routing.ts` only when the web settings' mode is simulated (DEC-F013-02). T024 passes; the list part of T025 and the list part of T026 pass. — paths as listed — FR-008, FR-009, FR-010, FR-011, FR-012, FR-013, FR-014, FR-015, FR-038, FR-039, FS-REG-01, BRU-10, NFR-PERF-10 — test: T024, T025 (list part), T026 (list part)

**Checkpoint (MVP)**: Stories 1, 6, 7 and 2 together give a started system with a working, access-checked list.

## Phase 8: User Story 3 — A user opens a record and sees what they may see (Priority: P1)

**Goal**: The record page block, its registries and the slots later features fill.

**Independent test**: For each seeded user, open by direct address every record in their answer-key entry and one they may not open; compare header, actions, badge and masked fields.

- [X] T028 [P] [US3] Write the failing record-page tests in `tests/e2e/framework-record-page.spec.ts` and `tests/unit/records/record-registries.test.tsx`: header with icon or initials, name, type, status pill with icon and word, at most 4 facts; the pack's 200-character organisation name is shortened in the header with the full name on focus and to a screen reader (edge case); action bar; **Summary** first and the other tabs after it; detail sections collapse and expand by keyboard and pointer; fields in a detail section sit in two columns at the suite's default viewport; status bar at the foot showing the save indicator; under 768 px the columns stack key details, timeline, assistant; an unfilled column is not shown (TS-16); a view-only user sees no Edit or Export, and the same user's direct call to the proving door's edit is refused (TS-17); Sensitive and Ministerial – restricted records show the badge with a lock and the level name, General records show the level as text (TS-18); for a user without the column profile each masked field shows "Hidden", a lock and the sentence, and the value string is absent from every captured network reply (TS-19); a refused record and a random uuid by direct address show the identical "We can't find that record…" message with a link to Home (TS-20); quick create lists only registered and allowed create actions and is hidden with none; the "Why can I see this?" slot shows only when filled, after the record's actions; Ctrl+K adds "Go to record" and only allowed actions, and a palette action and its button send the same request, seen in the request log (TS-21, G3 item 10). — paths as listed — FR-016, FR-017, FR-018, FR-019, FR-020, FR-021, FR-043, FR-044, FS-ACC-02, FS-ACC-04, FS-ACC-05 — test: TS-16, TS-17, TS-18, TS-19, TS-20, TS-21
- [X] T029 [US3] Implement `apps/web/src/shared/records/RecordPage.tsx`, `RecordHeader.tsx`, `ActionBar.tsx` (actions only from `allowedActions`), `DetailSections.tsx`, `StatusBar.tsx`, `NotFoundRecord.tsx`, the registries `quick-create-registry.ts`, `palette-hook.ts` and `record-page-slots.ts`, the additive registration points in F-010's `apps/web/src/features/shell/components/Header.tsx` and `CommandPalette.tsx`, and the proving record page in `apps/web/src/features/framework-proving/`. T028 passes except the TS-17 direct door call, which passes at T031 (the proving write door is built there); the record-page part of T025 and the record-page part of T026 pass. — paths as listed — FR-016, FR-017, FR-018, FR-019, FR-020, FR-021, FR-038, FR-039, FR-043, FR-044, FS-ACC-02, BI-04, BI-17, NFR-PERF-02 — test: T028 (all but the TS-17 door call), T025 (record-page part), T026 (record-page part)

## Phase 9: User Story 4 — A user saves a change and never loses it silently (Priority: P1; proved through a test-only door, GAP-F013-01)

**Goal**: The form block and the save conventions, proved through the started system's records mock with the test-only door (DEC-F013-01, Story 4 scenarios 2 to 11, G3 item 4). F-014's first write door repeats them.

**Independent test**: Through `startSystem({ provingWriteDoor: true })`, put the records mock in each fault mode and the backend down; save in each; check the words, the input and the mock's request log.

- [X] T030 [P] [US4] Write the failing form tests in `tests/system/framework-form.test.ts` and `tests/e2e/framework-form.spec.ts` through `startSystem({ provingWriteDoor: true })`: "Required" marked in words; the hint the proving form sets is shown with its field; under 768 CSS pixels the fields sit in one column; an empty required field makes no call and moves focus to it; a double press disables the control reading "Saving" and the mock log shows 1 change call; a retry after a dropped connection carries the same `Idempotency-Key` and the record changes once; throttled, slow (10 s) and backend down show the Story 4 scenario 4 to 6 words with the input on screen and the record unchanged; with the records mock down and with the records mock in its bad-data mode, each save shows the save-context `unavailable` message of `record-door-conventions.md` ("The hub could not save this change. Nothing was changed. Try again."), keeps the typed input on screen, leaves the record unchanged in the mock (version and values equal the seed) and never shows "Saved" (SC-005, FR-025); a conflict shows "Someone changed this first. Nothing was changed." with **Reload** and offers the typed values; a save after the session timed out shows F-004's sign-in message and "Your change was not saved." with the input kept and never "Saved" (edge case); a field-rule refusal shows beside the field; several calls with some failing show per-call results and **Try again** repeats only the failed; success says "Saved" through a live region; on the proving record page a field's pencil action makes it editable in place with **Save** and **Cancel**, and **Cancel** restores the shown value and makes no call (Story 4 scenario 11) (TS-25); a repeat with the same key after the user lost access is refused and logged, an allowed repeat gets the first reply (TS-26); a timed-out save whose reply is `outcome_unknown` shows the could-not-confirm words (TS-38 end to end). — `tests/system/framework-form.test.ts`, `tests/e2e/framework-form.spec.ts` — FR-022, FR-023, FR-024, FR-025, FR-026, FR-027, FR-028, NFR-INT-03, NFR-AVL-12, SIM-MCK-05, SC-005 — test: TS-25, TS-26, TS-38
- [X] T031 [US4] Implement the test-only proving door `tests/stand-ins/framework-write-door.ts` (F-006 decision for `edit`, `createIdempotentReplies` deciding before replay), the `provingWriteDoor` option of `startSystem()` in `tests/helpers/started-system.ts` (mounts the door through `testRoutes` with `SRIH_TEST_HARNESS=1` in simulated mode only; off by default), `apps/web/src/shared/records/RecordForm.tsx`, `useSave.ts` (one key per user action, in-flight state, required check before any call, conflict and re-apply, typed values kept on every failure, nothing queued) and `MultiCallResults.tsx`, and the proving form in `apps/web/src/features/framework-proving/`. T030 passes; the TS-17 direct door call of T028 now passes; the form part of T025 passes; T012 still passes (no `/api/test/` path in the command's system). — `tests/stand-ins/framework-write-door.ts`, `tests/helpers/started-system.ts`, `apps/web/src/shared/records/RecordForm.tsx`, `useSave.ts`, `MultiCallResults.tsx`, `apps/web/src/features/framework-proving/` — FR-017, FR-022, FR-023, FR-024, FR-025, FR-026, FR-027, FR-028, FR-038, NFR-INT-03, NFR-AVL-12, SC-005 — test: T030, T028 (TS-17 door call), T025 (form part), T012

## Phase 10: Polish and closing tasks

- [X] T032 Update `docs/architecture/architecture.md` §9 for what the tasks stage added: CR-F013-02 on F-006's contract, the eight tests moved onto the helper, the hosted cursor key hand-off to F-011 (OI-F013-04), and the background service as a started part with its flows-mock credential hand-off and job-control token checks; each new or changed flow has a text sequence with its failure path. — `docs/architecture/architecture.md` — FR-001, FR-031, FR-032 — test: none (document; reviewed at G5)
- [X] T033 Run the security and residency checks and record the results as Observed in `implementation-notes.md`: `npm test -- tests/security`; the security scan, which is two commands because `package.json` has no scan script (roadmap item "Security scan, secret scan and contract lint commands"): `npx vitest run tests/security/foundation-scan.test.ts` (F-001's repository scan) and `gitleaks detect --source . --config .gitleaks.toml --no-banner` with its version recorded (if gitleaks is not installed, record `not run` with that reason and hand it to a person, as F-011 did); `python3 governance/scripts/check_residency.py` and `python3 governance/scripts/check_graph_scopes.py` (run, never edited; graph scopes expected unchanged, no Graph scope added); map each threat T-01 to T-17 and P-01 to P-04 in `threat-model.md` to the test that covers it and its result. — `specs/013-record-screens-framework/implementation-notes.md` — FR-006, FR-019, FR-020, FR-032, NFR-SEC-D06, NFR-SEC-D07, NFR-SEC-D08 — test: TS-30, TS-34 and every test named in `threat-model.md`
- [X] T034 NFR verification per D05: run every row of `nfr-verification-plan.md` (including `npm run test:perf:framework` and the start under outbound-network block) and record target, measured value, machine and evidence label in `implementation-notes.md`; add the sandbox note for a person: the read doors in sandbox mode (F-006 T107 hand-off extended with F-013's doors; NFR-INT-11), CR-F013-01 parity against Dataverse and OI-F013-01 (architect, G5). — `specs/013-record-screens-framework/implementation-notes.md` — FR-039, NFR-PERF-02, NFR-PERF-03, NFR-PERF-11, NFR-INT-09, NFR-INT-11 — test: TS-01, TS-29
- [X] T035 Write the run book `docs/runbook-f013.md`: starting everything, reading the result lines, the door inventory, resetting mocks, what to do when a part fails, monitoring by request id in the logs, and rollback (revert the F-013 merge commits with CR-F013-01 and CR-F013-02, then `npm run generate` to rebuild pack 2.4.0 and its seeds; no data migration, cloud resource or tenant change). — `docs/runbook-f013.md` — FR-001, FR-002, FR-003, FR-007, FR-033 — test: none (document; the steps are those TS-01 to TS-08 exercise)
- [X] T036 Write the release notes draft `docs/release-notes/F-013.md`, including the hand-offs this feature does not build: Story 5, FR-029, FS-INT-04 and SYN-TIM-01 to F-016; FS-ROL-01 (role filter slot) to F-015; FS-RPT-06 to F-027; FS-MIG-06 to F-033; NFR-PERF-01 and NFR-PERF-09 to F-036; FS-ACC-10 to F-008; GAP-F013-01 (Story 4 scenarios 2 to 11 through a real write door) to F-014; OI-F013-04 (hosted cursor key) to F-011. — `docs/release-notes/F-013.md` — FR-029, FS-INT-04, SYN-TIM-01, FS-ROL-01, FS-RPT-06, FS-MIG-06, NFR-PERF-01, NFR-PERF-09, FS-ACC-10, FR-028 — test: none (document)
- [X] T037 Close: write the "How to read this change" section of `implementation-notes.md` (one paragraph per pull request: what changed, where to start reading, which test proves it), list every plan document updated at the tasks stage (see Prerequisites) for re-approval at G5, then run `npm run build`, `npm test`, `npm run lint`, `npm run type-check`, the security scan as T033 names it (`npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner`), `npm run test:e2e` and `python3 governance/scripts/check_traceability.py --feature 013 --stage implement`, and record each result as Observed. — `specs/013-record-screens-framework/implementation-notes.md` — FR-001, FR-030, FR-042 — test: every suite above

## Dependencies

- **Setup** T001 → T002; T003 → T004; T001 passes after T002 and T004.
- **Foundational** T005 → T006. **US8** T007 → T008 (needs T006, because the answer key's `sortedBy` uses the store's sort rule).
- **US1** needs T004 and T008: T009, T010 → T011; T012 → T013; T014 → T015 (T015 needs T011).
- **US6** needs T006, T008, T011, T013: T016, T017 → T018 → T019.
- **US7** needs nothing on the backend: T020 → T021 (can run beside US1 and US6).
- **US2** needs T019 and T021: T022 → T023; T024, T025, T026 → T027 (needs T023). At T027 only the list parts of
  T025 and T026 pass.
- **US3** needs T027: T028 → T029. At T029 the record-page parts of T025 and T026 pass, and T028 passes except its
  TS-17 direct door call.
- **US4** needs T029 and T013: T030 → T031. At T031 the form part of T025 and T028's TS-17 door call pass.
- **Polish** T032 to T036 after T031; T037 last.

Story completion order: US8 → US1 → US6 → US7 (in parallel from the start) → US2 → US3 → US4.

## Parallel examples

- Setup: T001 and T003 together; then T002 and T004.
- Foundational and US8: T005 and T007 together (different folders); T020 (US7 tests) can start at the same time.
- US1: T009, T010, T012 and T014 together, all before T011.
- US6: T016 and T017 together.
- US2: T022, T024, T025 and T026 together.
- After T031: T032, T033, T034, T035 and T036 together; T037 last.

## Implementation strategy

1. **MVP**: Setup, Foundational, US8, US1, US6, US7 and US2 (T001 to T027). At that point every merged door is
   served when started, the three read doors are probed and logged, and a list is proved per user against the answer
   key.
2. **Increment 2**: US3 (T028, T029): the record page with masking, badges, not-found, registries and slots.
3. **Increment 3**: US4 (T030, T031): the form and save conventions through the test-only door, reported as
   GAP-F013-01 and never as a real write door.
4. **Close**: T032 to T037.

## Required task types (governed-sdd)

| Type | Where |
|---|---|
| Contract files and contract tests, before any code against the interface | T001 to T004 |
| Unit tests, then the code | T020/T021, T022/T023, and in every pair above |
| Access tests: the grant and the refusal for each rule; new surfaces in the ring-fencing test pack | T016 (grant per answer key; refusal, masking, only the fields asked for, log fail-closed), T017 (probe; no masked or opinion value in logs), T028 (refused = missing, masked), T030 (refused repeat) |
| Mock service and its seed data before the connector | No new mock (P18): the records mock exists. CR-F013-01 changes the mock before the connector (T006); the pack and seeds come first (T008) |
| Connector work in simulated mode: specification, mapping, contract tests, five fault modes, data class filter | CON-08 changed by CR-F013-01 only: contract tests T005; the five fault modes (down, slow, throttled, bad data, duplicate) through the read doors T017 (list duplicate and bad data also T024) and down, slow, throttled and bad data through the form T030; hidden columns `null` (data class filter) T005; F-005's connector specification stands (`connector-impact.md`) |
| Note of what a person must still run in sandbox mode | T034 |
| Accessibility checks for each new screen | T025 (list, record page, form) |
| Observability: correlation id, logs, metrics, alerts | T017 (request id in four logs), T035 (monitoring). Metrics and alerts: not applicable here, no hosted component (F-011) |
| Security: threat-model controls and their tests; scans | T012, T016, T017 (T-16 input limits and rate limit; P-04 logs), T028, T030 for the controls; T033 for scans and the threat map |
| Residency check for any new component or region | T033 (no new region; loopback only) |
| Performance test for each budget the plan names | T026 (NFR-PERF-02, NFR-PERF-03, NFR-PERF-11), T009 (start under 5 minutes) |
| Infrastructure code | Not applicable: nothing is deployed (F-011 hosts) |
| Documents and diagrams | T032 (architecture and sequences), T035 (run book), T036 (release notes); ADRs and CRs written at plan and tasks stages |

Mandatory closing tasks: NFR verification per D05 (T034); security scan and threat-model checks per D04 (T033); run
book, monitoring and rollback (T035); docs and release notes draft (T036); "How to read this change" (T037).

## Coverage

| FR / NFR / SC | Tasks | Test tasks |
|---|---|---|
| FR-001 | T011, T032, T035, T037 | T009 |
| FR-002 | T011, T035 | T009 |
| FR-003 | T004, T013, T035 | T003, T012 |
| FR-004 | T011, T015 | T010, T014 |
| FR-005 | T019 | T017 |
| FR-006 | T011, T033 | T009, T010 |
| FR-007 | T011, T035 | T010 |
| FR-008 | T019, T027 | T016, T024 |
| FR-009 | T019, T027 | T016, T024 |
| FR-010 | T006, T018, T027 | T005, T016, T024 |
| FR-011 | T018, T027 | T024 |
| FR-012 | T006, T018, T019, T027 | T005, T016, T017, T024 |
| FR-013 | T019, T027 | T016, T024 |
| FR-014 | T021, T027 | T020, T024, T025 |
| FR-015 | T023, T027 | T022, T024 |
| FR-016 | T029 | T028 |
| FR-017 | T029, T031 (TS-17 door call) | T028 |
| FR-018 | T029 | T028 |
| FR-019 | T019, T021, T029 | T016, T020, T028 |
| FR-020 | T019, T029 | T016, T017, T028 |
| FR-021 | T029 | T028 |
| FR-022 to FR-027 | T031 (FR-024 and FR-025 also T023) | T030 (FR-025 also T022) |
| FR-028 | T013, T031, T036 | T012, T030 |
| FR-029 | T036 (moved to F-016) | — |
| FR-030 | T002, T004, T018, T037 | T001, T017 |
| FR-031 | T002, T006, T018 | T001, T005 |
| FR-032 | T019, T032 | T016 |
| FR-033 | T019, T023, T035 | T017, T022 |
| FR-034 | T023 | T001, T017, T022 |
| FR-035 to FR-037 | T021 | T020 |
| FR-038 | T027, T029, T031 | T025 |
| FR-039 | T027, T029, T034 | T026 |
| FR-040, FR-041 | T008 | T007 |
| FR-042 | T037 | T007, T024 |
| FR-043, FR-044 | T029 | T028 |
| SC-001 | T011, T013 | T009, T012 |
| SC-002 | T019 | T017 |
| SC-003 | T019, T027 | T016, T024 |
| SC-004 | T019, T029 | T016, T017, T028 |
| SC-005 | T031 | T030 |
| SC-006 | T019, T023 | T017 |
| SC-007 | T027, T029, T031 | T025 |
| SC-008 | T027, T029, T034 | T026 |
| SC-009 | T008 | T007 |
| SC-010 | T002, T004, T019 | T001 |
| SC-011 | T019 | T016 |
| NFR-PERF-02, -03, -10, -11 | T019, T027, T029, T034 | T024 (NFR-PERF-10), T026 |
| NFR-UX-01, -02, -04, -05, -06 | T027, T029, T031 | T025 |
| NFR-UX-07, NFR-AVL-10, NFR-SEC-D08 | T021 | T020 |
| NFR-UX-09, -10, NFR-INT-06 | T023 | T022 |
| NFR-AVL-12, NFR-INT-03 | T031 | T030 |
| NFR-INT-02, -09, -10 | T011 | T009 |
| NFR-INT-11 | T034 (sandbox note for a person) | — |
| NFR-RF-01, -04 | T019 | T017 |
| NFR-SEC-D06 | T013, T033 | T012 |
| NFR-SEC-D07 | T008, T033 | T007 |

Out of scope and handed on (carried by T036 only): FR-029, FS-INT-04 and SYN-TIM-01 (F-016), FS-ROL-01 (F-015),
FS-RPT-06 (F-027), FS-MIG-06 (F-033), NFR-PERF-01 and NFR-PERF-09 (F-036), FS-ACC-10 (F-008).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/013-record-screens-framework/spec.md` | changed at plan stage; Q2 bullet at tasks stage (SCH-19) | `46d06b2158a4` |
| `specs/013-record-screens-framework/plan.md` | G3, decisions table updated at tasks stage; two command rows at revision 2 | `9b1632e95216` |
| `specs/013-record-screens-framework/test-strategy.md` | G3, TS rows updated at tasks stage; TS-17, TS-23 to TS-25 at revision 2 | `d2ac9ac3e1d0` |
| `specs/013-record-screens-framework/review/tasks-feedback-1.md` | tasks feedback 1, 2026-12-04 | `d7250178b210` |
| `specs/013-record-screens-framework/reviews/tasks-review.md` | pass 1 | `c5f6babbcf87` |
| `specs/013-record-screens-framework/data-model.md` | G3, §3, §4, §9 updated at tasks stage | `faf05b27d1ea` |
| `specs/013-record-screens-framework/research.md` | G3, R-09 and R-10 updated at tasks stage | `9ca0a591b2c1` |
| `specs/013-record-screens-framework/contracts/record-door-conventions.md` | G3, updated at tasks stage | `40440ee1ef3a` |
| `specs/013-record-screens-framework/contracts/records-bff.openapi.yaml` | G3, `Unavailable` updated at tasks stage | `22f5bc113ee5` |
| `specs/013-record-screens-framework/contracts/framework-answer-key.schema.json` | G3, `sortedBy` added at tasks stage | `0fd46b74fa65` |
| `specs/013-record-screens-framework/architecture/CR-F013-02-access-bff-door-kind-and-problem-types.md` | new at tasks stage | `88a784a5268c` |
| `specs/013-record-screens-framework/threat-model.md` | G3 | `222cb78afba8` |
| `specs/013-record-screens-framework/nfr-verification-plan.md` | G3 | `495c6e9ac97b` |
| `governance/approvals/013-record-screens-framework/G3.yaml` | 2026-12-04 | `5d9deef15a2c` |
| `.specify/templates/tasks-template.md` | core template | `fc29a233f6f5` |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd 2.7.0 | `c7ec60700667` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |

## Phase 11: Convergence

- [x] T038 CRITICAL: record PROPOSAL CR-F013-04 (the `retryAfter > remaining` → `>=` change in F-002's `connectors/shared/retry.ts`, made at T031) as a change request in `specs/013-record-screens-framework/change-requests.md`: owning feature F-002, before and after, the users of the option (CON-08 and the document-store connector), the evidence (`tests/unit/retry-budget-boundary.test.ts`; F-002, F-005 and F-007 suites unchanged), and the rollback with what then fails; leave its decision to the F-002 owner and record it as open in `implementation-notes.md` — `specs/013-record-screens-framework/change-requests.md`, `specs/013-record-screens-framework/implementation-notes.md` — per Constitution P3 (contradicts)
- [x] T039 [US3] Write a failing test, then make the list building block register palette entries while a list page is shown: "Go to record" for the records on the shown page, each running the same code as the row's open link (`recordPath`), so Ctrl+K on a list page lists "Go to record" as on a record page; record the reading of "Go to record" on a list as ASSUMPTION in `implementation-notes.md` — `apps/web/src/shared/records/RecordList.tsx`, `tests/unit/records/record-registries.test.tsx`, `tests/e2e/framework-list.spec.ts` — per FR-044, US3/AC10 (partial) — test: TS-21
- [x] T040 List in `specs/013-record-screens-framework/change-requests.md`, for each owning feature's decision, the edits to other features' files that CR-F013-01 to CR-F013-03 and the task paths do not name: `tests/unit/shell/use-shell-session.test.tsx` (F-010; `waitFor` timeout widened in the fix-failures run), `apps/web/src/app/App.tsx` (F-004/F-010; records session and `clearListViewStates`), `apps/web/src/features/shell/components/Shell.tsx` (F-010; proving route and registrations), `mocks/ring-fence-probe/probe.ts` (record-door probe run), `scripts/start-background-simulated.ts`, `scripts/simulated-access-services.ts`, `services/bff/src/start-backend.ts` and `tests/e2e/playwright.config.ts` (`webServer` removed); for each, what changed, why, and the owner's own tests that pass unchanged — paths as listed — per tasks.md "Rules that apply to every task" (changes to another feature's files only as a CR allows), Constitution P3 (unrequested)
