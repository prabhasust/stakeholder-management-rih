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
- T008 07:05 `npm test -- --maxWorkers=3 tests/integration/reports-seed.test.ts tests/integration/reports-seed-counts.test.ts` seen failing (2 of 2 files), then passing after T010, T011 and T013's generate. The started-mock part of T-SEED-03 waits for T021 (see "Phase 3 and 4: seed and key").
- T009 07:05 `npm test -- --maxWorkers=3 tests/integration/reports-plants.test.ts tests/integration/reports-seed-forms.test.ts tests/integration/reports-seeds-rederived.test.ts` seen failing (3 of 3 files), then passing after T012 and T013's generate.
- T010 07:03 `npm test -- --maxWorkers=3 tests/integration/reports-seed.test.ts tests/contract/local-pack.test.ts tests/unit/mock-seed.test.ts tests/unit/test-plants.test.ts tests/unit/access-plants.test.ts` passed (the F-003 and F-048 schema parts).
- T011 07:05 same as T008: passed.
- T012 07:05 same as T009: passed.
- T014 07:06 `npm test -- --maxWorkers=3 tests/integration/reports-answer-key.test.ts tests/security/reports-answer-key-not-loaded.test.ts` 11 passed. Not seen failing first: the key was written by T015's generator before these tests (see "First failing run").
- T015 07:05 `npm run generate` exit 0 (writes `data/synthetic/answer-key/reports-answer-key.json`); T014 files pass; T-KEY-01 figures are counted by F-006's rule, never from the seed rows.
- T013 07:06 `npm run generate`, `npm run validate`, `npm run reconcile` exit 0 at 2.16.0. **Not ticked**: every test that starts the identity mock fails with "The seed GEN-022 has no review record yet" (a person writes the review records, see "Human-owned files that name 2.15.0 or need a person").
- T016, T017, T018 08:49 `npm test -- --maxWorkers=3 tests/contract/reports-mock-contract.test.ts tests/system/reports-mock tests/system/reports-start.test.ts tests/security/reports-mock-tokens.test.ts tests/unit/reports-mock-description.test.ts` seen failing (10 of 10 files).
- T019 08:51 loopback unit check of RPT-01 to RPT-07 (`tests/contract/reports-mock-contract.test.ts`, mock started alone): 24 passed, 5 failed (the five fault cases, which wait for T020).
- T021 08:54 `npm test -- --maxWorkers=3 tests/system/reports- tests/security/reports-mock-tokens.test.ts tests/integration/local-start-simulation.test.ts`: 34 passed, 4 failed (fault and refresh cases only, which wait for T020).
- T020 08:55 `npm test -- --maxWorkers=3 tests/system/reports- tests/security/reports-mock-tokens.test.ts tests/contract/reports-mock-contract.test.ts tests/unit/reports-mock-description.test.ts`: 73 passed (10 files).
- Deferred parts of T-SEED-03 and T-KEY-02 08:55 `npm test -- --maxWorkers=3 tests/integration/reports-seed.test.ts tests/security/reports-answer-key-not-loaded.test.ts`: 22 passed.
- T022 08:57 `npm test -- --maxWorkers=3 tests/system/reports-viewer-identity.test.ts tests/system/reports-request-id.test.ts tests/unit/reports-connector-spec.test.ts` seen failing (3 of 3 files could not load).
- T023 08:58 the same three files and the five T005 files: 122 passed, 3 failed (two T024 cases, and one case whose stub row used a column the table does not have; the test's data was corrected).
- T024 09:00 `npm test -- --maxWorkers=3 tests/system/reports- tests/security/reports- tests/contract/reports- tests/unit/reports- tests/integration/reports- tests/integration/local-start-simulation.test.ts tests/integration/mock-conformance.test.ts tests/security/mock-boundary.test.ts`: 285 passed (31 files). `npm run type-check` and `npm run lint` clean. Full suite, build, security scan, residency and Graph-scope checks not run in this round.
- T025 to T031 09:14 to 09:20, tests written and seen failing before the code (see "First failing run"). The phase 7 test files, `tests/system/reports-start.test.ts` and `tests/security/reports-no-direct-call.test.ts` at the end of the phase, `npm test -- --maxWorkers=3 <the files>`: 9 slow security and removal files 60 passed, the other 15 files 108 passed.
- T032 passed. `tests/unit/reports-reader.test.ts` (10 passed) was written after the reader, so it was not seen failing first.
- T033 passed (T025, T026, T027).
- T034 passed (T030).
- T035 passed (T028 view parts, T029).
- T036 passed (T031 log part). `ReturnedRows` takes two more additive fields (`moreRows`, `reportDetail`), see "Phase 7".
- T037 passed (three routes, T-START-01 routes part, no-direct-call test).
- T038 `npm run type-check` and `npm run lint` clean; the F-043 and F-006 probe and ring-fencing files pass (`npm test -- --maxWorkers=3 probe boundar ring-fenc ring-fence answer-key synthetic-only`: 433 passed, 62 files). The probe itself was not run for the `reports` door (T071).
- End of phase 7: `tests/security/access tests/unit/access` 743 passed, 2 todo; the other reports files 234 passed; `start`, records and boundary files 152 passed and 2 failed in `tests/integration/local-smoke-start.test.ts` (the T016 defect under "Phase 7"), then 3 of 3 passed after the fix; `npm run type-check`, `npm run lint`, `npm run build` clean. Full suite, security scan, residency and Graph-scope checks not run.
- T039 about 10:23, the four `tests/e2e/dashboards-*.spec.ts` seen failing before the screen (see "First failing run"). Ticked without the export-menu and personal-views keyboard and axe cases: those parts do not exist yet, so the cases are added with them (T047/T051, T053/T057), not written as skipped tests.
- T040 about 10:23, `tests/unit/powerbi-theme.test.ts` seen failing (could not load). `shared/records/personal-views/` does not exist yet, so its half of the token check has nothing to read until T057.
- T041 passed (`npm test -- tests/performance/bundle-size.test.ts`: 2 passed).
- T042 passed (view, filter and accessibility specs; `npm run lint` `token-use: 0 findings`).
- T043 passed (drill spec).
- T044 passed (5 tests).
- End of phase 8, about 11:15: `npm run test:e2e -- dashboards` 52 passed; web, shell and theme unit tests 693 passed (88 files); bundle-size 2 passed; `npm run type-check`, `npm run lint`, `npm run build` clean. The smoke set (`sign-in`, `shell-frame`, `shell-navigation`, `route-guard`, `register-list-and-pages`, `framework-form`, `style-guide-access`) and `design-shell-theme`, run before the last dashboard-only changes: 5 failures outside the dashboard specs, none in files this phase changed (**Inferred**, not re-run on an unchanged base): four in `design-shell-theme.spec.ts` (it expects the product mark and sidebar focus ring in the colours from before the navy sidebar, and a phone bottom bar without "Capture") and `register-list-and-pages.spec.ts` UI-03 (the earlier-name date is one day out between the test and the screen, run before 11:00 Canberra time). Full suite, security scan, residency and Graph-scope checks not run.

- T046, T070 about 11:20, export and board-pack tests seen failing before the code, then passing after T048 to T050 (10 files, `npm test -- --maxWorkers=3 <the files>`: 57 passed; see "Phase 9").
- T047 `tests/integration/reports-nothing-sent.test.ts` passed after T050; its browser part passed with T051.
- T048, T049, T050 about 11:25, same 10 files: 57 passed; `npm run type-check` clean.
- T071 about 11:35, `npm test -- tests/system/access-probe-reports.test.ts tests/system/reports-idempotency.test.ts tests/system/reports-export-log.test.ts`: 22 passed. `npm run probe`: see "Phase 9".
- T051 about 11:50, `npm run test:e2e -- dashboards`: 60 passed; bundle-size 2 passed; `npm run lint` `token-use: 0 findings`.
- T072 about 12:35, `npm test -- tests/security/reports-export-{ring-fence,restricted,hidden-fields,canary-sweep}.test.ts` (run in two pairs): 29 passed. `vi.mock` must load only `tests/helpers/reports-broken-export-content.ts`: a first version loaded a helper that imports the hub and the run waited for itself until it was killed.
- End of phase 9: `tests/{system,contract,unit,integration}/reports-*` 372 passed, 1 failed (`reports-no-copy` read the new `ooxml/` folder as a file; it now reads every `.ts` file of the module, folders too, and passes); the other `tests/security/reports-*` and `ring-fencing-surfaces` 114 passed; `npm run type-check`, `npm run lint` clean. Full suite, build, security scan, residency and Graph-scope checks not run.
- T052 about 12:45, `npm test -- tests/contract/reports-personal-view-schema.test.ts tests/unit/reports-personal-view-access.test.ts` seen failing (11 failed, 4 passed).
- T054, T055 about 12:52, the same two files: 15 passed; `tests/unit/{access,canonical,record-store,capture}`, `tests/contract/{record-store,access,classification,capture}` 1381 passed, 2 version pins moved to 1.5.0; `tests/security/access`, `ring-fencing`, `tests/integration/records` 1148 passed, 2 pins fixed; re-run of the fixed files 39 passed; `npm run generate` changes no data file.
- T056 about 13:00, `npm test -- tests/system/reports-personal-views.test.ts tests/security/reports-personal-view-owner.test.ts tests/system/reports-personal-view-values.test.ts tests/system/reports-start.test.ts`: 22 passed (T-PV-01 to 03), then 5 passed (T-START-01 in full); `npm run type-check` clean.
- T053, T057 about 13:12, `npm test -- tests/unit/reports-chart-counts.test.ts apps/web/src/shared/records/personal-views` seen failing (2 files could not load), then passing (11 passed); `npm test -- apps/web/src …` 423 passed; `npm run test:e2e -- dashboards-personal-views register-list-and-pages design-register-list` 21 passed; `-- framework-list dashboards` 98 passed, 1 skipped; bundle-size 2 passed; type-check and lint clean. The browser spec was written after the screens (see "First failing run").
- T058 about 13:20, `npm test -- --maxWorkers=3 tests/system/reports-fault` seen failing (4 of 13 tests: down, slow, 1 s throttle, reply size), then passing after T060. T-FLT-05 and T-FLT-09 and the 30 s, row-cap and malformed cases passed at once (see "P10 gaps for the code gate").
- T059 about 13:20, `npm test -- tests/unit/reports-retry-breaker.test.ts tests/unit/reports-limiter-breaker.test.ts tests/unit/reports-reply-size.test.ts` seen failing (9 failed, 10 passed), then passing after T060.
- T060 about 13:25, `npm test -- --maxWorkers=3 tests/unit/reports- tests/system/reports-fault tests/system/reports-viewer-identity tests/system/reports-request-id tests/system/reports-mock tests/security/reports-data-class`: 220 passed, one file with a wrong import path then fixed (4 passed); type-check and lint clean.
- T067, T068 about 13:28, `npm test -- tests/unit/f027-carried-requirements.test.ts` seen failing (13 of 13), then passing with `sandbox-handoff.md` (13 passed).
- T061 about 13:38, `npm test -- tests/system/reports-export-too-large.test.ts apps/web/src/features/dashboards/DashboardError.test.tsx` seen failing (5 failed), then passing; `npm test -- --maxWorkers=3 tests/system/reports- apps/web/src tests/unit/access-logged-read.test.ts tests/{security,contract,unit}/reports-`: 972 passed, 1 failed (the new too-large test expected one log row; the access log writes a long entry in parts of 100 ids; the test now checks every part, 1 passed); the "Try again" wait seen failing (1 failed), then `apps/web/src/features/dashboards` 13 passed; type-check and lint clean.
- T062 about 13:40, `npm test -- tests/system/reports-ai-off.test.ts`: 2 passed; against the broken copy 2 failed (see "First failing run").
- T045 about 13:48, `npm run test:e2e:shots-dashboards`: 70 passed; the Views menu check seen failing (right edge 1372 of 1280), then `npm run test:e2e -- dashboards-personal-views register-list-and-pages design-register-list` 22 passed; `npm test -- tests/performance/bundle-size.test.ts` 2 passed.
- T063 about 13:50, `npm run test:perf:dashboards` 3 passed; `npm test -- tests/system/reports-store-calls.test.ts` 3 passed.
- T002, T013, T064 about 15:35, `npm test -- --maxWorkers=3` (once) 10,468 passed, 5 failed; after the fixes `npm test -- tests/system/door-inventory.test.ts tests/contract/served-contracts.test.ts tests/unit/design-screen-list.test.ts tests/contract/record-door-conventions.test.ts` 18 passed (see "Full suite").
- T069 about 20:20, `npm run test:e2e` in batches, `npm run build`, `npm run type-check`, `npm run lint` (see "Full browser run and final checks").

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
- `npm test -- --maxWorkers=3` (the full suite): not completed in the first round, so no count of the base alone exists. It was run once in the last round, with F-027 complete (WVR-E2E-01): see "Full suite (T002, T013, T064)" below.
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
| T008 | `tests/integration/reports-seed.test.ts`, `reports-seed-counts.test.ts` | 2 of 2 files failed (committed `sys-008.json` at 2.15.0, with no report rows) | The generator did not exist yet. **Disclosure:** I drafted `data/synthetic/reports-seed.ts` before the tests' first run, so the first run was against a committed 2.15.0 seed, not against a missing generator. The tests were run and seen failing before `npm run generate` was run. |
| T009 | `tests/integration/reports-plants.test.ts`, `reports-seed-forms.test.ts`, `reports-seeds-rederived.test.ts` | 3 of 3 files failed (same reason) | No plants, no 2.16.0 seeds. |
| T014 | `tests/integration/reports-answer-key.test.ts`, `tests/security/reports-answer-key-not-loaded.test.ts` | Not seen failing first | The key already existed from T015's generator when the tests were written. The key test can fail (its first run found 13 entries for left-out interactions that my first draft of the test had not allowed for). The "not named by any product source" test has a self-check case. A gap for the code gate. |
| T016 | `tests/contract/reports-mock-contract.test.ts`, `tests/system/reports-mock*.test.ts` (not the inventory), `tests/unit/reports-mock-description.test.ts` | Failed (could not load) | `mocks/reports/` did not exist. The case for the description route was added before T020 and seen failing with 404. |
| T017 | `tests/security/reports-mock-tokens.test.ts`, `tests/system/reports-mock-inventory.test.ts` | Tokens file could not load; inventory 1 failed, 5 passed | No mock yet. The five inventory cases that passed state that something is absent (a gap, next section). |
| T018 | `tests/system/reports-start.test.ts` | Failed | No `reports-mock` part. |
| T-SEED-03 (started mock), T-KEY-02 (run time) | `tests/integration/reports-seed.test.ts`, `tests/security/reports-answer-key-not-loaded.test.ts` | Passed on the first run | The mock already existed. With re-basing broken on purpose, the T-SEED-03 case failed (0 rows, 24 expected); the code was then restored. The T-KEY-02 trace has a positive control (it must see `sys-008.json` being read). |
| T022 | `tests/system/reports-viewer-identity.test.ts`, `tests/system/reports-request-id.test.ts`, `tests/unit/reports-connector-spec.test.ts` | 3 of 3 files failed (could not load) | The connector did not exist. The two T024 cases on `SPEC.md` still failed after T023, until T024. |
| T025 to T031 | every new `tests/{security,system,contract,integration}/reports-*` file of phase 7 | Failed | `row-check.ts` did not exist and the dashboard routes answered 404. Passed before the code: four "refuses the figure with 400" cases of `reports-drill` (an unknown address already gave 400) and the two older connector cases of `reports-request-id`. |
| T032 | `tests/unit/reports-reader.test.ts` | Not seen failing first | Written after the reader. Its one first failure was a fault in the test (a defaulted token parameter). A gap for the code gate. |
| T037 | `tests/security/reports-no-direct-call.test.ts` | Passed on the first run | It states that something is absent. A gap for the code gate. |
| T039 | `tests/e2e/dashboards-{views,filters,drill,accessibility}.spec.ts` | Failed (5 failed, the rest not run with `--max-failures=5`) | There was no Dashboards screen. The phone "Filters" sheet case was added later and seen failing before the sheet. Cases added after the screen (every figure by keyboard, drill row by keyboard, no-match axe) passed on their first run: a gap for the code gate. |
| T040 | `tests/unit/powerbi-theme.test.ts` | Failed (could not load) | `packages/design-tokens/powerbi-theme.ts` did not exist. |

| T046, T070 | `tests/system/reports-export*.test.ts`, `reports-board-pack.test.ts`, `tests/security/reports-export-refused.test.ts`, `reports-live-recheck.test.ts` (new case), `tests/unit/reports-ooxml-injection.test.ts` | 7 of 7 files failed (23 failed, 3 passed) | No export routes and no writers. |
| T047, T070 | `tests/integration/reports-nothing-sent.test.ts`, `tests/security/reports-refused-roles-export.test.ts`, `tests/contract/reports-bff-contract-export.test.ts` | 3 of 3 files failed (27 failed) | The routes answered 404. |
| T047 | `tests/e2e/dashboards-board-pack.spec.ts` | 3 failed, 1 passed | No buttons. The passing case says the engager is offered neither, which is true of a page with no buttons. |
| T071 | `tests/system/access-probe-reports.test.ts` | Failed to collect, for a fault in the test (wrong key of the users file), not for the missing `probeReportDoors` | Not a clean first failure. The test now has two controls that show the probe can fail (a phrase every report holds; no view readable). |
| T071 | `tests/system/reports-idempotency.test.ts` | 4 passed, 1 failed (the test counted log parts wrongly) | The behaviour was built in T050, which the task order puts first. |
| T072 | the four `tests/security/reports-export-*` sweeps | Passed over the real content | The files already existed. Each has a case that breaks `export-content.ts` through `vi.mock` and expects the sweep to report what was added. |
| T062 | `tests/system/reports-ai-off.test.ts` | Passed on the first run (2 of 2) | The code never calls AI, so no change was needed: a gap, not a pass. Shown able to fail: with a temporary route that answered 503 when `ai.enabled` is false, both cases failed with 503; the copy was then removed. |

## P10 gaps for the code gate

- T062: `reports-ai-off.test.ts` passed on its first run (above).

- T047: the browser case "an engager without the export right is offered neither" passed before the buttons existed.
- T071: neither test file was seen failing for the missing behaviour (above).
- T053: `dashboards-personal-views.spec.ts` was written after the screens; its unit and component tests were seen failing first.
- T058: T-FLT-05 (duplicate rows) and T-FLT-09 (other screens) passed on their first run: T023 already counted a row once, and no other screen calls the reporting service. The 429, malformed and row-cap cases of T-FLT-03 and T-FLT-04 also passed at once (T023 and T028 behaviour).
- T072: the sweeps are shown able to fail by their broken-content cases, not by a failing run before the product code.
- T051: the export-menu keyboard and failed-export cases in `dashboards-accessibility.spec.ts` were written after the menu.
- T001: the contract-parse test checks files that already exist, so it cannot have failed first. It is a gap, not a pass. The broken-copy case shows the check can fail.
- T014: the answer-key tests were not seen failing first (above).
- T017: five absence cases of the inventory test passed before the mock existed.
- The two deferred cases (T-SEED-03 started mock, T-KEY-02 run time) passed on their first run (above).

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
| `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` | CR-F027-08 A, additive: optional top-level `report` and `rowRules`; `permittedViewers` may be empty only for a `RESTRICTED-ROW` plant; `ruleId` pattern takes `RR-NONE`. The file has no version field. | T010 |
| `specs/048-local-data-pack-at/contracts/plants.schema.json` | CR-F027-08 B and C: `targetConId` takes `CON-10`; the ACCESS plants of CON-10 name seeded users (the same `if` as CON-08 and CON-11) | T010, T013 |
| `specs/006-access-model/contracts/access-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`, `…/directory-change-records.schema.json` | `packVersion` const 2.15.0 → 2.16.0 (DEC-F027-01), as at the 2.15.0 bump | T013 |
| `data/synthetic/config/directory-changes.json` | `reviewRecordId` GEN-009-R11 → GEN-009-R12 (the pin a fresh build uses; not a human-owned file) | T013 |
| `mocks/ring-fence-probe/door-registry.ts` | The four `reports` doors and the request of each (CR-F027-07; code of another feature) | T038 |
| `tests/security/ring-fencing-surfaces.ts` | `REPORT_SURFACES` S1 to S6; `builtBy` takes `F-027` | T038 |
| `services/bff/src/access/access-logging-steps.ts` | F-006 code, additive: `ReturnedRows.moreRows` and `reportDetail`; a mixed list is recorded as `several_tables`; an `alwaysLogged` entry is not held back | T036 |
| `apps/web/src/shared/theme-components/StatusBar.tsx`, `theme-components.css` | Additive: `tone`, `onSelect`, `selectName` (F-050's part) | T042 |
| `apps/web/src/shared/theme-components/FilterSelect.tsx` | Additive: `anyLabel` | T042 |
| `apps/web/src/shared/theme-components/DetailPanel.tsx` | Additive: `backWords` | T042 |
| `apps/web/src/shared/components/Tabs.tsx` | Additive: `selectedId`, `onSelect` | T042 |
| `apps/web/src/shared/records/TrendChart.tsx`, `records.css` | Additive: `onSelect`, `selectName`, point `shortPeriod`; points in equal columns | T042 |
| `tests/unit/shell/navigation-catalogue.test.ts`, `tests/e2e/design-shell-theme.spec.ts` | Dashboards is now built (CR-F027-04), so it leaves the unbuilt list | T041 |
| `mocks/ring-fence-probe/door-registry.ts` | `probeReportDoors` and `classifyReportReply` (code of another feature); `askPaced` takes any reply with a status | T071 |
| `tests/security/ring-fencing-surfaces.ts` | `checkedBy` of the export and board-pack surfaces no longer says "not yet built" | T072 |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` | CR-F027-01: entity set `srih_personalviews`; version 1.4.0 → 1.5.0 | T054 |
| `packages/canonical-model/` (`personal-view.schema.json`, `types.ts`, `table-rules.ts`), `mocks/record-store/` (`capture-owner-rule.ts`, `SPEC.md`) | CR-F027-01, additive: the personal view table, narrowed to its owner | T054 |
| `packages/access-model/`, `mocks/record-store/role-rights-copy.ts` | CR-F027-02, additive: grant condition `personal-view`, which covers that table only (a class-level check ignores it, so no role gains a business-class right) | T055 |
| `specs/013-record-screens-framework/contracts/building-blocks-ui.md` | CR-F027-05, additive: `personalViewsClient` and the `ListFilterBar` prop `personalViews` | T057 |
| `apps/web/src/shared/records/backend-door.ts`, `shared/components/useMenuButton.ts`, `features/dashboards/ExportMenu.tsx` | A 204 reply has no body; the menu's keyboard behaviour moved into a shared hook used by both menus | T057 |

| `services/bff/src/access/access-logging-steps.ts` | F-006 code, additive: `ReturnedRows.outcome: "failed"` (the entry says nothing was given; no event is sent) | T061 |
| `apps/web/src/shared/components/ErrorState.tsx`, `shared/records/records-client.ts` | Additive: `tryAgainDisabled`; `RecordsProblem.typeName` | T061 |

| `docs/architecture/architecture.md` | New §19.8 "As built" (§22.8 after the first base merge, §23.8 after the second): sandbox sign-in not built, personal-view routes, file limit and repeat, `resilience.ts`, link rows | T066 |

Tests changed because the pack changed (not plan documents): `tests/helpers/pack-version.ts` (base 2.15.0), `tests/unit/capture-pack.test.ts` (version; the FILTER-014 marker is F-027's own change to one interaction note), `tests/unit/register-pack-items.test.ts`, `tests/unit/interaction-pack-items.test.ts` (same marker), `tests/unit/test-plants.test.ts` (14 filter plants, FILTER-014 is not one of the SDS's twelve), `tests/unit/access-plants.test.ts` (ACCESS-018 names seeded users), `tests/unit/flows-seed-reconcile.test.ts`, `tests/contract/seed-routing.test.ts` (SYS-008 holds report rows besides the routed plant), `tests/unit/answer-key-isolation.test.ts` (`interactionType` is the report table's own column name in `sys-008.json`), `tests/unit/f009-pack.test.ts` (a `RESTRICTED-ROW` plant has no viewers).

## Human-owned files that name 2.15.0 or need a person

- `governance/approvals/004-sign-in-with-entra/directory-review-GEN-021.yaml` and `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R11.yaml` name pack 2.15.0. They are a person's; they are history and stay.
- **Blocking T013's last check.** Regenerating at 2.16.0 gives `sys-001.json` the id `GEN-022` and `sys-001-changes.json` the id `GEN-009-R12`. The identity mock refuses a seed with no review record. A person must compare each with its predecessor (version-only change, as for 2.15.0) and write `governance/approvals/004-sign-in-with-entra/directory-review-GEN-022.yaml` (seedSha256 `5db2fb1be87e771c77e6c14ca919ee4114ac42d23e3e80812fb48257f96291d5`) and `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R12.yaml` (seedSha256 `32e3e8a19e44ccad597ad08cb994af6ed9ad7df3f614dfb2ba1d8f8ad631df26`). Until then these fail on the missing record, nothing else: `tests/integration/records-seed-version.test.ts` ("starts a run from each seed"), `tests/integration/f009-every-change-kind.test.ts`, `tests/integration/ask-permission-pack.test.ts`, `tests/integration/assistant-permission-pack.test.ts`, `tests/security/assistant-answer-key-isolation.test.ts`, and every started-system test (the `tests/system/` files).

## Phase 5: the reports mock

**Observed**, 2026-12-10. The review records named above are now committed, so the started system runs.

Differences between the mock and what the specifications say:

- Mock specification "Business rules": a viewer's row rules come from "the scopes and clearances on their mock token". F-004's mock tokens carry group ids only, so the mock derives scopes, clearance and business role from the `groups` claim with the records mock's copy of the seeded access settings.
- `mocks/simulation-settings/sim-local.json` is listed by T021 and CR-F027-06 but is **not** changed: its F-043 schema allows only plain-http loopback addresses and no other property. The mock's address comes from `PortPlan` (`REPORTS_MOCK_PORT`, default 3449), as for the other HTTPS mocks. Handing the backend its CON-10 settings is the BFF phase's work.

## Phase 3 and 4: seed and key

- The reports seed is built by script from the records seed, not from routed pack items. The pack's item counts, answer keys and volumes are unchanged; `reconcileSeedWithPack` and `reconcile-seeds.ts` special-case SYS-008.
- T-SEED-03's started-mock part (the reports mock starts from `sys-008.json`) waits for T021 and is not written yet; the same for the run-time half of T-KEY-02 (no read of the key while the mock answers).
- FILTER-014's marker is `OPINION-MARKER-CON10-014`, appended to the hidden `srih_notes` of PACK-INT-002 (a Network Sensitive confirmed interaction): the hub items hold one Network General confirmed interaction only, and it holds FILTER-013.

## New test ids

For the next revision of `S/test-strategy.md` (not edited here):

| Id | What it covers | Why new |
|---|---|---|
| `T-FLT-09` | Every other screen works while the reporting service fails | The strategy uses `T-FLT-07` twice; the limiter and breaker keep `T-FLT-07` |
| `T-PV-05` | A view of a list that was removed says "This list is no longer available" and can be deleted | No test id for it |

## For a person: documents this list leaves behind

- `S/plan.md` still names SCH-01 to SCH-05; SCH-06 exists.
- `S/traceability.md` predates the task list. Both are recorded in `S/review/impact.md`.
- Pack version: found `2.15.0`, set `2.16.0` (DEC-F027-01).

## ASSUMPTIONS and decisions taken by default

- ASSUMPTION (T007): data-model §11 says the workspace, report and dataset ids default to "the seed's ids", but the seed does not exist until T011. `connectors/reports/settings.ts` exports fixed synthetic ids (`SIMULATED_WORKSPACE_ID`, `SIMULATED_REPORT_ID`, `SIMULATED_DATASET_ID`, `0e5a1000-0000-5000-8000-0000000f0271` to `…0273`) as the simulated defaults. T011 writes these into the seed's `report` part. The most restrictive reading is not available (a seed id cannot be read before the seed exists), and the ids are synthetic.
- ASSUMPTION (T007): `port.ts` holds executable parts that the tests of T005 (d) need before the connector class exists in T023: the `REPORTS_OPERATIONS` list, `reportsCapabilities()` and `refusalForCaller()`. T023's connector uses them.
- ASSUMPTION (T011): a commitment is linked (`ArtefactLinks`) to the stakeholders on its source interaction; the records seed holds no direct commitment-to-stakeholder link.
- ASSUMPTION (T011): a risk's `escalatingRole` is `risk-owner` when the escalator is the responsible person, otherwise `se-lead`; `raisedOn` is the item's `dateOffset` in days times 1440 (minutes from T).
- ASSUMPTION (T011): a link row, which has no owner of its own, takes the responsible person of the record it came from.
- ASSUMPTION (T015): a filter case that sets no `owner` takes the view's default (the engager view: `me`); zero-count band, state and month figures are listed in the key; the key's relationship list holds only organisations with at least one counted interaction or commitment.
- ASSUMPTION (T015): the key holds an entry (kind `report-row`, statement `counted-for-no-viewer`) for each draft, archived or removed interaction, though such an interaction has no row in the seed (T-REM-01).
- ASSUMPTION (T012): FILTER-014 is on a Network Sensitive interaction (above); the data class of a row is `sensitive` when its sensitivity is, otherwise `general`.
- ASSUMPTION (T009): `tests/integration/reports-seeds-rederived.test.ts` leaves the identity seed's `generationId` out of the byte comparison. A fresh in-memory build has an empty log and says GEN-001; the file on disk says GEN-022 from the on-disk log.
- ASSUMPTION (T006): `ReturnedRows` gains only `alwaysLogged`, as CR-F027-03 says. It does not carry the nine detail keys; T036 (`report-log.ts`) needs a way to add them to an entry's `detail`. That is T036's to solve; if it needs a second additive field on `ReturnedRows`, record it then.

- ASSUMPTION (T019): "business role" means the viewer's rights allow viewing `srih_interactions`; anyone else gets `RR-NONE`. The token audience is `https://analysis.windows.net/powerbi/api` **[Confirm]**; the mock does not check `scp`, as no RPT rule asks it to.
- ASSUMPTION (T019): T is the run's day at midnight UTC, as the records mock shifts its dates.
- ASSUMPTION (T016): a report reply carries `webUrl` and `embedUrl` (mock specification "Routes"), so the contract check allows these two on `Report` and nothing else.
- ASSUMPTION (T019): `/_srih/status` needs the run credential; `/_srih/health` and `/_srih/description` do not.

- ASSUMPTION (T023): a status the error table does not name is `bad_data` and is not retried (fail closed). A field the data-class filter would drop stops the whole call (`forbidden`), as F-019 does.
- ASSUMPTION (T057): CR-F027-05 sketches the prop as `{ listId; currentFilters; applyFilters; columns; readAllRows }`. As built, those are the argument of one hook (`usePersonalViews`) and `ListFilterBar` takes its result, so the menu and the chart share one chosen view. `RecordList` opts in with `personalViewsClient` (every list already has a `listId`, so a `listId` alone cannot mean "offer views").
- ASSUMPTION (T057): views are offered on the full stakeholder list only; the Organisations list has no filter bar to hold the menu. A view keeps the list's filters, not the search keyword or "Include archived".
- ASSUMPTION (T057): the stakeholder chart columns are Organisation, Status and Primary owner; an empty value counts as "Not set". A name over 80 characters says "Use 80 characters or fewer.".
- ASSUMPTION (T057): no screen today has a removed list page, so "This list is no longer available" is behind `listAvailable: false` and is tested as a component (T-PV-05), not in the browser.
- ASSUMPTION (T023): until T060 there is no retry, breaker, request limit, view budget or reply size limit; `vendor-errors.ts` already says which failures may be retried and gives the Retry-After text.
- ASSUMPTION (T060): "back-off 250 ms doubling" is read as a first wait of 250 ms (±20%), so F-002's helper, which doubles its base for the first wait, is given 125 ms. A 200 reply counts as a success for the breaker even when its body then fails the contract. The behaviour is in a new file, `connectors/reports/resilience.ts`, beside the three the task names.
- ASSUMPTION (T058): the fault tests need a shorter or longer wait and lower limits than the product defaults, so the local system takes a test-only `reportsHarness` (refused outside the test harness, as `assistantHarness` is). It can change `CON10_MAX_ROWS`, `CON10_MAX_REPLY_BYTES` and `CON10_REQUEST_LIMIT` only, never the mode, address or credential.

## Phase 7: views, drill-through and filters

Defects found in earlier work and fixed at their source:

- Answer key (T015): `data/synthetic/reports-answer-key.ts` took the day of a time in UTC; the specification counts the Canberra day, so some month and period counts were one out. The generator was fixed and `npm run generate` run; only `reports-answer-key.json` changed.
- Reports mock (T016): `mocks/reports/queries.ts` read its contract files when imported, so the local smoke start from a folder without them stopped (2 of 3 cases of `local-smoke-start.test.ts` failed). It now reads them on first use.

Differences from the specifications:

- The key states T-RF-01 for the planted row ACCESS-018 only; the per-row verdicts of the sweep are the key's T-SEED-07 entries.
- Filter choices for the owner are `me` and `any` (task T030); data-model §2.4 names `me` only.
- Default page size 25 and default period 12 months were constants; T076 made them settings.
- A backend started with no cursor key answers 503 on the dashboard routes.
- The `reports` probe door is registered as a list with its requests, as the record and capture doors are. F-043's seven-door run tries it with `--reports-door <plan>` (T077).

Assumptions (the more restrictive choice was taken):

- ASSUMPTION (T032): `leftOut` for risks uses `createdOn`, because the store holds no raised date.
- ASSUMPTION (T034): `from` after `to`, or a period over 36 months, names the field `from`.
- ASSUMPTION (T035): the escalated list also drops a risk whose live `escalated` is not true.
- ASSUMPTION (T036): the AM-14 hold on repeated reads does not apply to a report read, so each request has its own entry.

Test set-up: the tests fake the clock to the pack's day T and lift the request limit to 10,000 a minute; the mover and moved-scope cases are made through the records mock (`changeUserAccess`, and the new test hook `changeRow`). The phase 7 security sweeps take about 6 minutes with 3 workers.

## Phase 8: the Dashboards screen

Differences from the specifications and the tasks:

- The four headline totals are a `KpiStrip` in the navy summary card, not `CountTiles` (owner palette). The totals cannot be selected: the contract has no figure id for a total.
- The organisation table and the drill-through table use the shared `list-table` style, and the period is a `FilterSelect`.
- "Simulated data" is the shell's marker; the page adds no second one.
- Drill-through rows link where the hub's reply gives `link`, not by building paths from `register-paths.ts`. The panel lies over the page at every width.
- `bad_data` and `timeout` showed the "unavailable" words in Phase 8 (the shared `ProblemKind` has neither). Fixed in T061: `RecordsProblem` carries the problem's `typeName`, and after `throttled` "Try again" is held back for the stated seconds (`ErrorState` takes `tryAgainDisabled`).
- A file over 20 MB was refused but not logged as failed (data-model section 4.1). Fixed in T061 (`ReturnedRows.outcome`).
- Changing the view tab does not change the address, so focus and filters stay.

Assumptions:

- ASSUMPTION (T039): the browser specs compare the screen with the hub's own reply, because the run is on today's date and the key counts months from the pack's day. The server tests prove the figures against the key.
- ASSUMPTION (T042): "This quarter" is the calendar quarter up to today in Canberra.
- ASSUMPTION (T042): a view the viewer does not open is not asked for; a figure of zero cannot be selected.
- ASSUMPTION (T042): the Overdue bar and the High band use the risk colour, Medium the warning colour, a band added by settings the neutral one.

For the code gate:

- With the synthetic data, engager V1 owns nothing counted in the last 12 months, so their view starts at zero ("Me"); "Everyone" shows figures. A product owner may want the seed to give V1 records.
- The started system logs many `access.mismatch` lines while a dashboard is read (`services/bff/src/reports/report-builder.ts` drops rows the hub's rule refuses). Not looked into in this phase.

## Open points from the screen builder, settled before T046

**(a) `access.mismatch` lines on healthy seed data: expected, not a defect.** **Observed** with temporary logging in
`row-check.ts` (removed afterwards), one view per viewer V1 to V6: every dropped row was in `InteractionLinks` or
`ArtefactLinks`. The link row's own scope and level are open to the viewer (so the row rules give it, mock rule RPT-02),
but it names a stakeholder or an interaction that is not: for example a Sensitive person on a General interaction (V1, V5),
or a Retail-facing person on a hub link (V2). data-model section 4.3 (governing-id table) says to drop such a row; the
mock applies row rules to the row's own values only (section 6). No access check was changed.
For the code gate: because of this, `access.mismatch` fires on ordinary report reads, so an alert on that diagnostic
(F-011) would be noisy for CON-10.

**(b) The five smoke-set failures: none caused by F-027.** **Observed** `npm run test:e2e -- design-shell-theme
register-list-and-pages`: 25 passed, 4 failed (all in `design-shell-theme.spec.ts`: white product mark and focus ring on
the navy sidebar, and "Capture" in the phone bottom bar). **Inferred** from `git diff 5c18d81a46`: the tokens, shell CSS,
product mark, navigation group and bottom bar those cases read are unchanged since that commit (F-027's CSS there adds new
class names only), so the spec is behind F-052 and F-018. `register-list-and-pages` UI-03 passed this time; it fails only
before 11:00 Canberra time (a date worked out in two time zones), in register code F-027 did not change.

## Phase 12: the screen pictures (T045)

**Observed**: 22 states, 70 files, in `S/evidence/screens/` (`npm run test:e2e:shots-dashboards`, 70 passed; a script added
to `package.json`, as the other picture runs have). A normal browser run only checks that none of the 22 is missing.

- Loading, each error, refresh failed, empty, no match, too many rows and unavailable values are made by changing the one
  reply on its way to the screen (`page.route`). The hub's own behaviour for each is proved by the server tests.
- Compared with `design/design-system.md` sections 0, 8 and 10. Fixed: the Views menu ran off the right edge of the screen
  at 1440 (now opens leftwards, tested at four widths), and its items are as wide as the menu, as Export's are.
- Left as they are, for the code gate: on a phone the organisation table scrolls sideways (the shared table's behaviour,
  so "Outstanding commitments" is off screen until scrolled), and long names in the view chart wrap onto several lines.
  The fixed bottom bar crosses the middle of a full-page phone picture; it is at the bottom on a phone.
- First-load size: 174,349 bytes gzip of the 180,000 budget.

## Phase 12: documents against the code and the quickstart (T066)

- `docs/architecture/architecture.md` §19 (§22 after the first base merge, §23 after the second): differences from the code added as §19.8 (now §23.8) (see "Plan documents updated").
- `connectors/reports/SPEC.md` still said the retry, breaker, limit and reply size limit were not built; corrected, and
  `resilience.ts` listed. `mocks/reports/SPEC.md` agrees with its specification.

`S/quickstart.md`, step by step (**Observed**, 2026-12-10). Not every step was done by hand; this says how each was seen.

| Step | How it was observed |
|---|---|
| 1, 2 | `npm run generate` (no file changed), `npm run validate`, `npm run reconcile`: pass |
| 3 | Every browser run starts the same parts; `reports-mock` reports ready |
| 4 to 9 | The browser specs `dashboards-views`, `-filters`, `-drill`, and the server tests against the answer key |
| 10, 11 | `dashboards-board-pack` in the browser; `reports-export*`, `reports-board-pack`, `reports-export-refused` |
| 12 | `dashboards-personal-views` in the browser; `reports-personal-view*` |
| 13, 14 | The `reports-fault-*` and `reports-refresh` tests, which set the mock's fault directly, not through `npm run scenario` |
| 15 | `unit/reports-settings` only: the unattended run may not set a variable in front of a command |
| 16 | The offline run (T064) |
| 17 | **Differs:** `npm run probe` alone reports the reports door `not-tested`; with `--reports-door <plan>` it tests it (`system/access-probe-reports`, T077) |
| 18 | `npm run test:perf:dashboards`: 3 passed. The planted-delay case passes by finding the view late |

## Phase 12: the offline run (T064)

**Observed**: `npm test -- --config vitest.reports-offline.config.ts --maxWorkers=3`, about 17 minutes with every outside
connection blocked: 85 files, 622 tests passed, 1 failed. The failure was `security/reports-live-recheck`'s first case
passing its 120 s limit under load (80 s alone); its limit is now 300 s, no assertion changed, and the file passes alone
in the offline config (3 of 3). A first run was stopped by the 10-minute limit of a background command.

## Phase 12: quick speed checks (T063)

**Observed**, `npm run test:perf:dashboards`, 3 passed: V4 executive 1.3 to 1.8 s, board 1.3 to 1.8 s, V1 engager 0.8 s
(3 loads each, limit 10 s); with the reports mock `slow` the view was not on the screen after 10 s. The records-store
calls are counted in `tests/system/reports-store-calls.test.ts`, not in the browser run, because the records mock's log
does not name the table read: at most `ceil(ids / 100)` calls per kind, no id asked twice (3 passed; shown able to fail
with a temporary copy that read one record at a time, then removed). The planted delay passes if the view is late, so it
shows the measure can fail. These are early checks; the real timing is the end-to-end pass (WVR-PERF-01).

## Security and residency evidence (T065)

Every row of `S/threat-model.md`, with the test that proves it or the person who checks it. Test files are under `tests/`
and start with `reports-`; the prefix is left out here.

| Threat | Proved by |
|---|---|
| S-01 | `system/viewer-identity`, `unit/port-identity` (T-ID-01) |
| S-02 | `system/views`, `system/personal-views`, `security/refused-roles` (401 and refusal cases) |
| S-03 | **A person**: T-OBO-01 (`sandbox-handoff.md`); the sandbox token source is not built |
| S-04 | `security/mock-tokens` (T-MCK-02) |
| T-01, T-02 | `system/fault-bad-data`, `unit/mapping`, `system/fault-duplicate` |
| T-03, I-09, I-10 | `security/personal-view-owner`, `system/personal-view-values` |
| T-04 | `system/personal-views`, `contract/personal-view-schema` |
| T-05 | `integration/seed`, `system/mock-reset` |
| R-01, R-02 | `system/log`, `system/export-log`, `security/refused-roles`, `security/refused-roles-export`, `security/export-refused` |
| I-01 | `security/ring-fence`, `security/governing-ids`, `security/live-recheck`; **a person**: T-SBX-01 |
| I-02, I-12 | `security/restricted`, `security/export-restricted` |
| I-03 | `security/hidden-fields`, `security/export-hidden-fields`, `integration/seed` |
| I-04, I-11 | `security/data-class`, `system/log` |
| I-05 | `security/filter-choices`, `security/canary-sweep`, `security/export-canary-sweep` |
| I-06, I-07 | `system/no-copy`, `system/removed` |
| I-08, X-02, X-03 | `system/export`, `system/export-marking` |
| D-01, D-02 | `system/fault-*`, `unit/retry-breaker`, `unit/limiter-breaker`, `unit/reply-size`, `system/export-too-large` |
| D-03 | `unit/chart-counts`, `e2e/dashboards-personal-views` |
| E-01, E-02, E-03 | `security/refused-roles`, `security/export-refused`, `system/board-pack`, `system/views` |
| E-04 | `unit/settings` (T-MODE-02, T-MODE-03) |
| E-05 | `system/mock-inventory`, `unit/settings` |
| X-01 | `unit/ooxml-injection` |
| X-04 | `integration/nothing-sent` |

**Observed**, 2026-12-10:

- `npm test -- tests/security/foundation-scan.test.ts`: failed first, on made-up token strings in five of this feature's
  test files (`token: "…"` without the `test-only` mark); the strings were renamed and it passes (6 tests).
- `python3 governance/scripts/check_residency.py`: passed, 0 region problems; 12 systems with no recorded processing
  location, SYS-008 among them (OI-02, a person's).
- `python3 governance/scripts/check_graph_scopes.py`: passed, 0 problems.
- `connectors/reports/` imports only itself and `connectors/shared/`. No file of `services`, `apps/web/src`,
  `connectors` or `packages` imports from `mocks/`. No secret, permission name or "Power BI" in `apps/web/src`. The Power
  BI permission names and audience are in `mocks/reports/tokens.ts` only.
- `npm run lint`: `token-use: 0 findings`.
- `gitleaks`: not run (a person's step).

## Phase 9: export and board pack

**ASSUMPTION** (each fails closed; a person may change any of them at the code gate):

- A repeat of a successful export returns 200, the first request id and no file or `Content-Disposition` (the T050 proposal). A repeat is now decided again first, and a refused repeat is refused and logged (T073, replacing the T050 proposal).
- The footer says "SIMULATED DATA" in every connector mode but `live` (T078). No sandbox wiring exists yet.
- A file is marked "Sensitive" when any record it counts is Sensitive now, else "General".
- An escalated risk's level reads "Executive leadership team" or "Board" in a file; the screen's pill says "ELT".
- An area with nothing to count is a heading row and no rows.
- T-RF-02: `leftOut` is a bare number, which cannot be searched for in a file. The sweep shows that no file or header names it and that the logged value is the answer key's.
- T-CAN-01: the pack's canaries sit in interaction text, which no file shows. The positive control writes canaries into two organisation names, which a file reads from the records store as the viewer. An escalated risk's title comes from the reporting service's row, so a rename in the store does not change it until that service refreshes; the row is still dropped at once if the viewer may no longer open the risk.
- T-RF-01 to T-CAN-01: for the key's filter cases other than `FC-00`, one file type per case is asked of the hub (a different one each time) and the other two are written by the hub's own writers from that request's content. `FC-00`, the widest period and every board pack are asked of the hub.

Files beyond the task list: `export-routes.ts`, `ooxml/office-package.ts`, `ooxml/pptx-template.ts`, `useReportDownload.ts`.

**Office validity (Observed and limits):** each xlsx, docx and pptx is opened by the tests' own reader (zip entries with CRC), every XML part parses strictly, and content types, relationships and required parts are checked. Office itself was **not** tried, and neither was any other Office library (the sandbox refused the tools). A table of more than 40 rows now goes on over further slides.

**`npm run probe` (Observed before T077):** `result=incomplete`, `documentDoors=pass`, `outlookDoors=pass`, `reports` door `not-tested` (`door-not-present`). The seven-door run has no adapter for reports; the door is probed by `tests/system/access-probe-reports.test.ts` (every Retail-facing seeded user, all four ways: nothing of Network came back). Early warning against the mock, never evidence.

## Full suite (T002, T013, T064)

**Observed**, 2026-12-10, `npm test -- --maxWorkers=3`, about 70 minutes: 1,134 files, 1,130 passed, 4 failed; 10,468
tests passed, 5 failed, 19 skipped, 4 todo. The five failures:

| File | Failed | Cause | After |
|---|---|---|---|
| `system/reports-idempotency` | 2 | Load: passes run alone | no change |
| `system/record-store-fault-throttled` (F-005's) | 1 | Load: passes run alone | no change |
| `contract/served-contracts` | 1 | F-027's two contract files were in neither list | listed in `scripts/local-system/served-contracts.ts` |
| `unit/design-screen-list` | 1 | `/dashboards` had no row, so no theme check covered the screen | row 27 in `scripts/list-routes.ts`; a `dashboards` entry in `tests/e2e/design-screens.ts` |

Listing the dashboard contract then made `system/door-inventory` fail its last case: the inventory alone now uses most of
the backend's 120 calls a minute, so the next test was answered 429. Each of its three tests now starts its own system;
no assertion changed. The four files (18 tests) pass together after these changes.

ASSUMPTION (T002, T013, T064): "the full suite passes" is met by the one full run plus the failed files passing when run
again (WVR-E2E-01), not by a second full run. The base alone was never counted (T002), so the code gate has no
before-and-after test count.

## Full browser run and final checks (T069)

**Observed**, 2026-12-10, `npm run test:e2e`. One run of the whole suite does not finish: it was stopped at the 2-hour
limit of a background command about half way, and after roughly an hour in one run the mocks refuse the sign-ins, so
every later case fails (the known long-run problem). It was therefore finished in batches, each its own run:

| Files | Result |
|---|---|
| `accessibility` to `dashboards-*` (from the first run, before the sign-in problem) | 1 failure (`capture-accessibility`) |
| `design-accessibility` to `design-people-directory` (from a second long run, before the problem) | focus-ring failures and one capture axe (below); the six `register-organisation-cards` failures passed when run again (10 of 10) |
| `design-theme`, `f009`, `f052`, `families`, `framework-`, `interaction-`, `register-` | 193 passed, 426 skipped, 1 failed |
| `design-polish`, `design-register-*`, `design-motion-density`, `design-people-directory` | 242 passed |
| `design-shell-theme`, `design-theme*`, `design-style-guide-theme`, `risk-`, `route-guard` | 366 passed, 47 skipped, 6 failed |
| `shell-`, `sign-`, `style-guide*`, `theme-v3`, `timeline-` | 266 passed, 610 skipped, 11 failed |

The Dashboards screen passed the accessibility, focus-ring, 320 px, 200% zoom and theme checks in all three colour sets.

One failure was F-027's: `shell-requests` did not expect the stakeholder list's new `GET /api/v1/personal-views`. The
call was added to its list, and it passes (1 of 1).

The failures left are not from this feature (**Inferred**: `git diff 5c18d81a46` shows no change to the sidebar, header,
tokens, list rows or capture screens that they read):

| What fails | Cases |
|---|---|
| Sidebar and focus-ring colours expected from before F-052's navy sidebar | `design-accessibility` focus ring (every screen with the sidebar), `design-shell-theme` 4, `design-theme` 1 |
| The header with F-018's Capture button: text weight, roles, overlap | `theme-v3-text-roles` 9, `shell-responsive` 1 |
| Contrast of a selected row in F-018's capture review list | `capture-accessibility` 1, `design-accessibility` 1, `design-theme-checks` 1 |

Checks run, all **Observed**:

| Check | Result |
|---|---|
| `npm run build`, `npm run type-check`, `npm run lint` (security scan of the lint run: `token-use: 0 findings`) | pass, after the last change |
| `npm test -- --maxWorkers=3` | once; see "Full suite" |
| `check_traceability.py --stage implement` | passed (FS-RPT-02 and FS-RPT-07 added to the headers of the tests that already prove them) |
| `check_residency.py`, `check_graph_scopes.py` | passed |
| Security scan: `tests/security/foundation-scan` (in the full suite) | pass; `gitleaks` **not run** (a person's step) |
| Spectral | **not run** (not installed) |

`.sdd-tmp/` (copies of tracked result files and temporary logs) was committed by a driver snapshot; it is deleted in the
working tree and the deletion goes in the next commit.

## Verification failure, 2026-12-10: load timeouts, no code change

**Observed.** The driver's verification run (`.sdd-verify/verify.log`, started 20:19, 65 minutes, default worker count)
had 49 failed tests in 28 files: 10,426 passed. The failures were time limits exceeded, or child test runs stopped or
timing out, apart from one assertion in `risk-lifecycle`. Only those 28 files were run again, with
`npm test -- --maxWorkers=3 <files>` (DEC-TEST-LOAD-01): 28 files and 186 tests passed.

**Inferred:** the cause was load on the machine, not the code. Nothing was changed. The full suite was not run again.
Verification stopped at the test step; `lint` and `type-check` before it passed.

## STOP NOTE (G01): Needs input, two human-owned seed review records

**Resolved** 2026-12-10 08:42: the product owner wrote both records (commit `8c2b91f90`). Kept as history.

**Needs input.** Stopped after T015. T013 is open.

- **Observed:** at pack 2.16.0 the directory seed is `GEN-022` and the change-records seed is `GEN-009-R12`. The identity mock and the joiners-movers mock refuse a seed with no review record, so `startSystem()` and every test that starts it fail.
- **Why I stop:** both records sit under `governance/approvals/`, which is human-owned. Each states that a named reviewer compared the seed with its predecessor (see `governance/approvals/004-sign-in-with-entra/directory-review-GEN-021.yaml`). An agent writing one would forge that attestation. Every option changes who approved what, so none is a default I may take.
- **A person writes** (compare each seed with its predecessor first; the GEN-021 and R11 records stay as history):
  - `governance/approvals/004-sign-in-with-entra/directory-review-GEN-022.yaml`, `seedSha256: 5db2fb1be87e771c77e6c14ca919ee4114ac42d23e3e80812fb48257f96291d5`
  - `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R12.yaml`, `seedSha256: 32e3e8a19e44ccad597ad08cb994af6ed9ad7df3f614dfb2ba1d8f8ad631df26`
- **Then re-run** `npm test -- --maxWorkers=3 tests/integration/records-seed-version.test.ts tests/integration/f009-every-change-kind.test.ts tests/integration/ask-permission-pack.test.ts tests/integration/assistant-permission-pack.test.ts tests/security/assistant-answer-key-isolation.test.ts`, tick T013, and restart implement at T016 (Phase 5).
- **Also open:** T002's full-suite baseline count (`npm test -- --maxWorkers=3`) is deferred to the G5-pack round (WVR-E2E-01). T002 stays unticked.
- **Not started:** T016 to T021 and everything after. They prove behaviour through `startSystem()`, so they cannot be seen failing or passing until the records exist.

## How to read this change

**What each part holds**

| Folder or file | What is in it |
|---|---|
| `connectors/reports/` | CON-10: the three reads as the viewer, the mode, the limits (`resilience.ts`) |
| `mocks/reports/` | The simulated reporting service (test only) |
| `data/synthetic/reports-seed.ts`, `reports-answer-key.ts` | The mock's rows and the expected figures |
| `services/bff/src/reports/` | The views, drill-through, export, board pack, personal views and the log entry; `ooxml/` writes the files |
| `apps/web/src/features/dashboards/` | The Dashboards screen |
| `apps/web/src/shared/records/personal-views/` | The Views menu and its chart on a list |
| `tests/**/reports-*`, `tests/e2e/dashboards-*` | The tests, named as the parts above |

**Where the access rule lives.** The reporting service applies row rules (as of its last refresh). The hub then checks
every row again, as the viewer, on the record as it is now: `services/bff/src/reports/row-check.ts`. If you change who
sees what, start there and in `packages/access-model/`.

**Order to read the commits.** By task number: the contracts and settings (T001 to T007), the seed and key (T008 to T015,
T013 last), the mock (T016 to T021), the connector (T022 to T024), the views and their access tests (T025 to T038), the
screen (T039 to T044), export and board pack (T046 to T051, T070 to T072), personal views (T052 to T057), faults (T058 to
T061), then the checks and records (T045, T062 to T069).

**Run it.** `S/quickstart.md`; `npm run start:local`, then sign in as one of the seeded viewers of `S/data-model.md` §10.

## Verification fix attempt (10 Dec, 07:13)

**Observed:** `npm test -- tests/system/register-write-faults.test.ts` fails 33 tests, all with "The seed GEN-022 has no review record yet" from `startSystem()`. The other started-system failures in `.sdd-verify/verify.log` have the same cause (`register-offline`, `records-offline`, the full-start tests). **Changed nothing.** The cause is the missing human-owned review records named in the G01 stop note above, which an agent must not write. No test was skipped or weakened. A person writes the two records, then verification is re-run.

## PR feedback 1 (10 Dec): convergence tasks T073 to T079

**One task per commit was not possible:** the commit command was refused in this session. The changes are in the
driver's `wip` snapshot commits and the working tree.

### First failing run

| Task | Test | First run |
|---|---|---|
| T073 | `system/reports-idempotency`, `system/reports-personal-views` (a repeat after the right was removed) | Failed: the repeat was answered from the kept reply. "A repeat of a delete is answered once" states behaviour that already held, so it is not a fail-first test. |
| T074 | `system/reports-figures` (fr_003, fr_004), `reports-filters` (default statement) | 3 failed |
| T075 | `apps/web/src/shared/records/personal-views/RecordListViews.test.tsx` | Failed: no `recordTable` was saved |
| T076 | `system/reports-filters` (settings), `features/dashboards/filter-choice.test.ts` | Failed. "An out-of-range setting keeps the defaults" passed at once (P10 gap). |
| T077 | `system/access-probe-reports` (two seven-door cases) | 2 failed: `error=unknown-option` |
| T078 | `system/reports-export-marking` (three connector modes) | 2 failed (simulated, sandbox); the `live` case passed at once (P10 gap) |
| T079 | `system/reports-export` (headline totals, slide count) | 4 failed |
| Review: long table | `unit/reports-pptx` | 1 failed; the empty-table case passed at once (P10 gap) |

`integration/reports-equal-app-counts` (T-AREA-03) works out the period itself and still had the old rule: 6 cases
failed after T074. Its rule for a request with no `to` date was changed to FR-003 and FR-004 as above.

### For re-approval at the code gate (departures from plan documents, none of them edited)

- `data-model.md` §2.2 and §2.3, and §4.6 (left out): with no `to` date, commitments due at any later date count, and open
  risks and still-flagged escalations count however old. FR-003 and FR-004 as written; the specification outranks the data
  model (feedback decision 1). Interactions keep the 12-month window.
- `data-model.md` §7: an export has a "Headline totals" table first (T079), so a presentation has one slide more than
  "one per area plus a title slide"; a table of more than 40 rows goes on over further slides, titled "(continued)".

### Reviewer notes

- Overdue commitments due before the start of the 12-month period are still not counted by default: the decision widens
  only the end of the period.
- A request with `from` and no `to` also counts open and escalated risks of any age ("with no `to` date", read literally).
- "This quarter" sends `to` = today, so commitments due later in the quarter are not counted (unchanged).
- T076: the two settings are rows of `srih_settings` (`reports.periodMonths`, `reports.drillPageSize`), the mechanism of
  `records.listPageSize`. A value out of range keeps the default.
- T077: the probe can try a hub door only against a started system, so `npm run probe` alone still says `not-tested`;
  `--reports-door <plan>` tests it. The plan is written by `tests/helpers/reports-door-plan.ts`; no npm script writes one.
- **Breaker (review, "worth fixing"): not changed.** One view's nine failed reads can open the breaker for every user for
  30 s. Counting once per view, or leaving the service's per-user 429 out, would change DEC-F027-06,
  `contracts/reports-port.md` ("5 failed calls") and the approved fault tests T-FLT-01 and T-FLT-07. **Proposal** for the
  architect, who still has DEC-F027-06 open: count one failure for each request id, and update those three together.

### Follow-ups for a person

- **Code owners and security lead:** other write routes answer a repeated `Idempotency-Key` from the shared `once()`
  helper (`api/register-write-doors.ts`) before deciding access again: register, interaction, capture, risk and
  risk-settings doors (constitution P7). F-027's export, board pack and personal-view routes now decide first; the helper
  was not changed (feedback decision 2). `saas/send-request-route.ts` keeps replies the same way and was not looked into.
- **Not built:** personal views on the risk register. FR-021 covers only lists on the F-013 framework.
- **Architect:** sandbox sign-in to the reporting service is a planned gap; whoever wires it must set
  `ReportsServices.connectorMode`, which decides the "SIMULATED DATA" footer.

### How to read this change (PR feedback 1)

1. Access before replay: `reports/export-routes.ts` (`serveRepeat`) and `reports/personal-view-routes.ts`
   (`refusalOfChange`, then `once`). Another user's view is still 404, so the view is read before the role check.
2. The open-ended period: `reports/filters.ts` (`noEndDate`, `isInPeriod`), then its two users, `areas.ts` and
   `restricted-left-out.ts`. The answer key repeats the rule in `data/synthetic/reports-answer-key.ts`.
3. Settings: `reports/report-settings.ts`.
4. Files: `export-content.ts` (headline totals, footer) and `ooxml/pptx.ts` (`pagesOf`).
5. The probe: `mocks/ring-fence-probe/reports-door-run.ts`.

## Base merge before the code gate (coordinator, 11 Dec 2026)

- **Merged** `chore/sdd-factory-setup` (F-021, F-025, F-026 and the sdd-cloud code). Both sides kept: doors, served
  contracts, Shell registrations, navigation (Accountability and Dashboards both built), list-routes rows, ring-fencing
  surface lists, the record store entity sets (commitment history and personal views: 30 business tables) and tests.
  F-027 adds no record-store rule of its own (personal views use the existing owner-only RS-21), so no rule id moved.
- **Architecture section renumbered**: F-027 is now section 22 of `docs/architecture/architecture.md` (F-021 is 19,
  F-025 20, F-026 21). The approved `plan.md` (P17 row) and `tasks.md` (T066 and the documents row) still say §19; they
  are hashed in G3 and G4, so they are left for a person.
- **Pack 2.20.0.** On the base F-026 holds 2.18.0, and F-024 merges into the base first and takes 2.19.0, so F-027 takes
  2.20.0 (`BASE_PACK_VERSION` 2.18.0; `PACK_VERSION` skips F-024's version). Every generated file was rebuilt with
  `npm run generate` from the merged code (2,741 items, under the schema's 3,000); a second run changed nothing.
  **Observed**: the generator numbers the review ids from the generation log, which on this branch ends at the base's
  GEN-024 and GEN-009-R14, so the directory seed is `GEN-025` and the F-009 change records `GEN-009-R15` (the config's
  `reviewRecordId` matches, as the F-009 repeatability test needs). F-024 holds the same two ids; they become GEN-026
  and GEN-009-R16 when this branch is regenerated over F-024's log at the second base merge. `sys-001.json` and
  `sys-001-changes.json` are identical to the base apart from the pack version and the generation id. The two review
  records are the product owner's to write; until then every test that starts the system refuses to start for that
  reason only.
- **Pack tests**: `accountability-pack`, `commitment-pack` and `relationship-pack` now drop F-027's FILTER-014 marker
  (DEC-F027-01) before comparing earlier rows with their base commit, as `capture-pack` and `interaction-pack-items`
  already did. `reports-seed.test.ts` reads the version from `tests/helpers/pack-version.ts`.
- **Stale in hashed plan documents (for a person)**: `data-model.md`, `research.md`, `quickstart.md` and `tasks.md`
  name pack 2.16.0; `plan.md` and `tasks.md` name architecture §19.

## Second base merge, after F-024 (coordinator, 11 Dec 2026)

- **Merged** `chore/sdd-factory-setup` again, now holding F-024 (documents and correspondence) and its replanning. Both
  sides kept: the document and dashboard doors of the backend-for-frontend, the API type generation of both contracts,
  list-routes rows (dashboards and documents), the record store entity sets, the ring-fencing builders, the access
  vocabulary and the generator (documents and reports outputs). The table list holds F-024 first, then F-027: 32 tables
  (`canonical-model.test.ts`, `record-store-mapping.test.ts`). F-024 took record store rules RS-25 to RS-27; F-027 adds
  none, so no rule id moved.
- **Architecture section renumbered again**: F-024 is section 22 of `docs/architecture/architecture.md`, so F-027 is now
  section 23 (23.1 to 23.8). The approved `plan.md` (P17 row) and `tasks.md` (T066 and the documents row) still say §19;
  they are hashed in G3 and G4, so they are left for a person.
- **Pack 2.20.0 on base 2.19.0.** F-024 holds 2.19.0 on the base, so `BASE_PACK_VERSION` is 2.19.0 and `PACK_VERSION` is
  one minor above it again (the two-minor step is gone). Every generated file was rebuilt with `npm run generate` from
  the merged code (3,473 items, under the F-048 schema limit of 10,000, CR-F024-07); a second run changed nothing.
  **Observed**: the generation log on the base ends at GEN-025 and GEN-009-R15 (F-024's), so the directory seed is now
  `GEN-026` and the F-009 change records `GEN-009-R16` (the config `reviewRecordId` matches). `sys-001.json` and
  `sys-001-changes.json` are identical to the base apart from the pack version and the generation id. The two review
  records are the product owner's to write; until then every test that starts the system refuses to start for that
  reason only.
- **Fixes after the second merge.** F-024's TS-31 earlier-items digest now leaves out F-027's own two changes
  (PLANT-ACCESS-018 re-pointed, DEC-F027-03; the FILTER-014 marker, DEC-F027-01); the base pack gives the same digest the
  same way. F-025's assessment create check (`mayCreateAssessment`) counted F-027's personal-view create grant as a
  create right on the whole business class, so an approver who owned a stakeholder could create an assessment; it now
  leaves that grant out with `grantCoversTable`, as `areas.ts` and `access-request.ts` already do (T-07 green).
- **Left for a person** (**Observed** failing, not caused by this merge): `families-contracts` (the F-051 answer-key
  schema allows pack versions up to 2.19 only, `^2\.(1[0-9]|[0-9])\.[0-9]+$`, so 2.20.0 fails; the schema is hashed in
  the F-051 G3 and needs a change request, as CR-F024-07 did for the F-048 limit) and `design-words` (expects the Home
  "next meetings" words in `HomeBoard.tsx`; they moved to `HomeRowCards.tsx` on the base, and neither file changed on
  either side of this merge).

### Decision CR-F027-05 (coordinator under DLG-001, 11 Dec 2026): F-051 families answer-key pack version pattern

At pack 2.20.0 the F-051 schema specs/051-design-system-families-for/contracts/families-answer-key.schema.json refused the answer key, because its packVersion pattern only allowed 2.0 to 2.19. The pattern now allows any 2.x.y (^2\.[0-9]+\.[0-9]+$), so later pack raises do not hit the same wall. The pattern only checks the version shape; the families key content is unchanged. A change to an approved F-051 contract, re-approved at the F-027 code gate.
