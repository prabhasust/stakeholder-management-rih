# Implementation notes: F-027 Dashboards and Role-Based Reporting

Labels: **Observed** (run or read in this checkout in this session), **ASSUMPTION**, **Decision** (a person's).
`S/` means `specs/027-dashboards-and-role-based/`.

## Progress

One line per task: the task id, the time, the test command with its result.

- T001 06:33 `npm test -- tests/contract/reports-contracts-parse.test.ts` 6 passed (see "P10 gaps for the code gate").
- T002 (see "Base values and stop conditions") `npm ci`, `npm run build` exit 0; baseline test result below.
- T004 06:39 `npm test -- tests/contract/reports-change-requests.test.ts tests/unit/reports-always-logged.test.ts` seen failing (2 failed), then passing after T006 (5 passed).
- T005 06:38 `npm test -- tests/unit/reports-settings.test.ts tests/unit/reports-mapping.test.ts tests/unit/reports-port-identity.test.ts tests/unit/reports-port-operations.test.ts tests/security/reports-data-class.test.ts` seen failing (5 suites could not load), then passing after T007 (95 passed).
- T006 06:39 same files as T004 plus `tests/contract/access-contract-files.test.ts`, `tests/contract/assistant-change-requests.test.ts`, `tests/unit/access-logged-read.test.ts`, `tests/unit/access-canonical-tables.test.ts`: 71 passed.
- T007 06:38 same files as T005: 95 passed; `npm run type-check` see "Phase 1 and 2 checks".

## Contract parse and lint (T001)

**Observed**, 2026-12-10:

- `reports-bff.openapi.yaml` and `reports-powerbi.openapi.yaml` parse (`yaml`); every `$ref` resolves, in-file and across files.
- `reports-seed.schema.json` and `reports-answer-key.schema.json` compile in Ajv 2020 in **strict mode**, with `x-data-class` registered as an annotation keyword (`allowUnionTypes: true`, because the contracts use `type: [string, "null"]`).
- Every object sets `additionalProperties: false` except the vendor objects `Report`, `RefreshHistory` and its entry (DEC-F027-11).
- Every scalar property carries an `x-data-class` of `general`, `general-personal`, `sensitive` or `restricted`. Properties inside `if`/`then`/`else` are conditions, not definitions, and are not checked.
- All ten operations of `reports-bff.openapi.yaml` list 401, 403, 429 and 503.
- Spectral: not run (not installed: `node_modules/.bin/spectral` does not exist). T068 hands it to the tech lead for G5; P5 is not marked passed.

## Base values and stop conditions (T001, T002)

**Observed**, 2026-12-10:

| Value | Found |
|---|---|
| `packVersion` in `data/synthetic/config/pack.json` | `2.15.0`. The new version is `2.16.0` (base minor + 1, DEC-F027-01). |
| Viewers V1 to V10 in `data/synthetic/generated/seeded-hub-users.json` (pack 2.15.0) | All ten ids exist and equal `S/data-model.md` §10: V1 engager + relationship_owner, Network, general; V2 the same, restricted; V3 engager, Retail-facing, general; V4 executive, both, restricted, no column profile; V5 executive, both, general; V6 se_lead, both, restricted, column profile; V7 no role (board reader group); V8 hub_administrator; V9 compliance_reviewer; V10 support_admin. No replacement needed. |
| Files in `data/synthetic/seeds/` | 25 (listed at run time by the tests that need it; no literal in a test). |
| Ports | 3443 records (`scripts/start-local.ts`), 3444 documents, 3445 Outlook mail, 3446 Outlook calendar, 3447 assistant, 3448 SaaS (each `DEFAULT_*_PORT` in its `mocks/*/server.ts`). 3449 appears in no `.ts` or `.json` file of `scripts`, `mocks`, `connectors`, `services`, `apps`, `packages` or `tests`: free. |
| F-002 exports | `retryConnectorCall`, `parseRetryAfter` (`connectors/shared/retry.ts`), `CircuitBreaker`, `createPerUserRateLimiter`, `filterDataClasses`, `selectConnectorMode`, `loadOpenApiContract`, `MockRunManager`, `verifyMockToken`, `loadMockSeed`, `assertSeedPackVersion`: all present. |
| F-006 exports | `canSee`, `ROLE_RIGHTS`, `listRecords`, `readOne`, `logRefusal`, `logReturnedRows`, `loggedAsOneRead`: all present. |
| F-013 | `RecordList` has the `personalFilters` and `charts` slots (`apps/web/src/shared/records/RecordList.tsx:63`); `ListFilterBar.tsx` exists. |
| F-043 | The door registry is `mocks/ring-fence-probe/door-registry.ts` (`DoorRegistry`, `registerDoorAdapter`). |
| F-050 | `CountTiles`, `TrendChart` (in `shared/records/`), `StatusBar` (`shared/theme-components/StatusBar.tsx`, with `label`, `count`, `total`), `Tabs`, `Card`, `StatusPill`, `EmptyState` (`shared/shell/`), `ErrorState`, `Skeleton`, `SimulatedDataMarker`: all present. |
| `design/design-system.md` §12.6 (OI-F027-07) | **Not present** (no "12.6" in the file). The tasks' decision applies: counts by state with `StatusBar`; drill-through rows of commitments stay a `DataTable`. |

Baseline commands (**Observed**, 2026-12-10):

- `npm ci`: exit 0 (a worktree starts with an empty `node_modules`).
- `npm run build`: exit 0 (`foundation: all placeholders build-accepted`).
- `package.json` gains no dependency in this phase (no new package; `yaml`, `ajv`, `ajv-formats` were already installed).
- `npm test -- --maxWorkers=3` (the full suite, 993 test files in `tests/`): **not completed in this session**. It was started at 06:34 and had finished 46 files after 6 minutes, some of them taking over 130 s each (DEC-TEST-LOAD-01 applies). **T002 is therefore left unticked**: its third check (the full suite exits 0, with the baseline test count) has no result yet. Evidence in place of it: 50 F-006 access test files (804 tests, 2 todo) pass after T006, and the five new T005 files, the T001 file and the two T004 files pass. A person, or the next round, runs the full suite once and records the count here.
- `npm run type-check` and `npm run lint` after Phase 2: see "Phase 1 and 2 checks" below.

## Phase 1 and 2 checks

**Observed**, 2026-12-10, after T007: `npm run type-check` exit 0; `npm run lint` exit 0 (`token-use: 0 findings`). Not run in this phase: `npm test -- tests/performance/bundle-size.test.ts` (no web change), the browser smoke set (no web, shell, theme or access-model package change; the change under `services/bff/src/access/` is additive and its 50 test files were run), residency and graph-scope checks (T065), gitleaks (a person's step).

## First failing run

| Task | Test | First run | Reason |
|---|---|---|---|
| T001 | `tests/contract/reports-contracts-parse.test.ts` | Failed on my first draft of the check (3 of 6, in the check's own rules: conditions, vendor objects, union types), then passed against the unchanged contract files. The contract files already existed and were correct, so the test passes with no product change. | A test of files that already exist: a gap, not a pass (next section). The check can fail: the sixth case removes one `x-data-class` from a copy of the seed schema and the same function reports it. |
| T004 | `tests/contract/reports-change-requests.test.ts` | 1 of 3 failed (nine keys refused by the pattern) | Pattern lacked the nine keys. |
| T004 | `tests/unit/reports-always-logged.test.ts` | 1 of 2 failed (0 entries written for an empty read) | `alwaysLogged` did not exist. |
| T005 | `tests/unit/reports-settings.test.ts`, `reports-mapping.test.ts`, `reports-port-identity.test.ts`, `reports-port-operations.test.ts`, `tests/security/reports-data-class.test.ts` | 5 of 5 suites failed to load | `connectors/reports/` did not exist. |

## P10 gaps for the code gate

- T001: the contract-parse test checks files that already exist, so it cannot have failed first. It is a gap, not a pass. The broken-copy case shows the check can fail.

## Plan documents updated

For re-approval at the code gate.

| File | Change | Task |
|---|---|---|
| `S/contracts/reports-bff.openapi.yaml` | `getDashboardsAccess` lists 503 (done before the tasks gate, tasks feedback 1 item 2) | before G4 |
| `packages/canonical-model/schemas/access-log-entry.schema.json` | `detail` pattern and description take the nine report keys (CR-F027-03). The file has no version field. | T006 |
| `specs/006-access-model/data-model.md` | §8 `detail` row lists the nine keys | T006 |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | pattern takes the nine keys; version 1.1.0 → 1.2.0 | T006 |
| `specs/006-access-model/contracts/record-store-access.openapi.yaml` | version 1.1.0 → 1.2.0 and a note. The file sets no pattern on `srih_detail`, so there is no pattern to copy. | T006 |
| `services/bff/src/access/access-logging-steps.ts` | `ReturnedRows.alwaysLogged?: boolean` (code, not a plan document) | T006 |

## New test ids

(Filled in T069.)

## ASSUMPTIONS and decisions taken by default

- ASSUMPTION (T007): data-model §11 says the workspace, report and dataset ids default to "the seed's ids", but the seed does not exist until T011. `connectors/reports/settings.ts` exports fixed synthetic ids (`SIMULATED_WORKSPACE_ID`, `SIMULATED_REPORT_ID`, `SIMULATED_DATASET_ID`, `0e5a1000-0000-5000-8000-0000000f0271` to `…0273`) as the simulated defaults. T011 writes these into the seed's `report` part. The most restrictive reading is not available (a seed id cannot be read before the seed exists), and the ids are synthetic.
- ASSUMPTION (T007): `port.ts` holds executable parts that the tests of T005 (d) need before the connector class exists in T023: the `REPORTS_OPERATIONS` list, `reportsCapabilities()` and `refusalForCaller()`. T023's connector uses them.
- ASSUMPTION (T006): `ReturnedRows` gains only `alwaysLogged`, as CR-F027-03 says. It does not carry the nine detail keys; T036 (`report-log.ts`) needs a way to add them to an entry's `detail`. That is T036's to solve; if it needs a second additive field on `ReturnedRows`, record it then.

## How to read this change

(Filled in T069.)
