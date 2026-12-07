# Test strategy (D07): Data Warehouse, Database and Reporting Tool Connectors (F-042)

**Rules**:
- Every test is written and run to fail before its code exists (P10). The first failing run, with its command and the failure seen, is recorded in `implementation-notes.md`.
- Tests assert what a caller observes: a result, a refusal category, a row set, what the mock received, or a log line. They never only check that something exists.
- Synthetic data only. Expected values come from the answer key (`answer-key.json`, `export-expectations.json`), never from the code under test.
- Every test that needs a mock reaches it through the started system (`startSystem()`, the same parts as `npm run start:local`) at least once per mock (P10 "served when started").
- `CT-…` ids are the connector-test ids the answer key uses (FR-029).

**Suites**: `tests/unit`, `tests/contract`, `tests/integration`, `tests/security`. Run with `npm test`. The whole run is offline (T-OFF-01).

**Requesters** (R-14; seeded `hubUserId` suffixes):
- `exec-S` = `e2c2c2ccf3c3`
- `exec-R` = `1c38d549135e`
- `net-G` = `716cdfc6d2b0`
- `net-G2` = `879eb0247763`
- `retail-G` = `c47f46ebfaf4`

## Tests

### Contract, mapping, operations

| Id | What a caller observes | Req |
|---|---|---|
| T-CTR-00 | All six contract files parse: the four OpenAPI files load through F-002's `loadOpenApiContract`, and the two JSON schemas compile with ajv 2020. **First task** | P5 |
| T-CTR-01 | Each mock's every reply in every test validates against its contract file. The connector and the mock load the same path. An undeclared property in a reply gives `bad_data` | FR-015, FR-023, US7-9 |
| T-MAP-01 | `mapping.ts` sends, for each of `interaction`, `commitment` and `risk`, exactly the data-model §3.2 fields. Each field's class equals the canonical `x-data-class` (read from F-005's schemas, not restated) | FR-016, US7-9 |
| T-OPS-01 | `capabilities()` returns exactly `WAREHOUSE_OPERATIONS`, `REFERENCE_DATABASE_OPERATIONS` and `REPORTING_OPERATIONS`. `health()` reports `ok`, `unavailable` or `blocked` as the mock state changes. Every failure category is in `SharedErrorCategory` | FR-013, US7-7 |

### Identity

| Id | What a caller observes | Req |
|---|---|---|
| T-ID-01 | Each connector given `identity.kind: "service"` or no token returns `unauthorised`, and the mock's request log is empty | FR-015, FR-007b |
| T-ID-02 | Each mock answers 401 to: no token; a token signed by a non-`MOCK-KEY-` key; a token without `simulated: true`; a token for `MOCK-BACKGROUND-SERVICE-PERSONA`; a token for an `oid` not in `seeded-hub-users.json` | US4-3, FR-024 |
| T-ID-03 | A reference read as `retail-G` reaches the database mock carrying `retail-G`'s identity-mock token, shown in the mock's request log by the token's `oid`. The mock returns only `retail-G`'s rows (`export-expectations.json`) | US2-11, FR-007b |

### Fail closed and readiness (catalogue as it stands)

| Id | What a caller observes | Req |
|---|---|---|
| T-BLK-01 | Against the real catalogue, each connector's `readiness()` is `blocked`/`OI-01`. A load, push, page read and named query each return `not_allowed` with `ruleId: "OI-01"`, and each mock's request log has 0 entries. The backend answers `not_available` with text exactly `blocked: no approved data class (OI-01)`. All of this happens through the started system | US1-7, US2-8, US3-6, FR-012, SC-011 |
| T-BLK-02 | With approved `["general"]` but no recorded location, `readiness()` is `blocked`/`NFR-ARC-02` and nothing is sent | US7-3, FR-018 |
| T-BLK-03 | Static check: no file outside `tests/` passes `catalogueRecordForTest`, and the system definition never passes it. Passing it when the profile mode is not `simulated` throws | A-04, FR-012 |

### Warehouse (CON-24)

All T-WH tests use the test-only list `["general"]` and location `Australia`, through the started system.

| Id | What a caller observes | Req |
|---|---|---|
| T-WH-01 `CT-WH-LOAD-EXEC-SENSITIVE` | A load as `exec-S`: every row the mock received has `scope`, `sensitivity`, `sourceRecordId` and `loadTime`. The received id set, count and checksum equal `export-expectations.json` for this test and `exec-S` | US1-1, FR-001, SC-001 |
| T-WH-02 | A record with no scope, and one with no sensitivity, are not sent and appear in `refusedRows` with their reason. The others load | US1-2, FR-001 |
| T-WH-03 `CT-WH-LOAD-EXEC-RESTRICTED`, `CT-WH-PLANTS-DIRECT` | (a) A load as `exec-R`: restricted records reach the connector, are refused as `restricted_record`, and the mock marks 0 rows `never-receive`. (b) The 4 CON-24 plants' `hubRecord` forms given to `warehouse.load` directly: 0 plants received, and 0 `opinion` or `restricted` fields received. In both, each drop has a `DroppedFieldLogEntry`, and a search of the connector log and diagnostics for every dropped value, including each canary phrase, finds none. A run as `exec-S` is not counted for this test (G2 note item 1) | US1-3, FR-012, SC-003, SC-013 |
| T-WH-04 | After a load, `LoadOutcome.reconciliation.outcome` is `reconciled` and one `warehouse.load.reconciliation` diagnostic exists with counts and hashes only. With the mock in duplicate mode, the outcome is `reconciliation_failed` and one `flow.failed` event (`flowId=warehouse-load;step=reconcile`) is queued | US1-4, FR-002 |
| T-WH-05 `CT-WH-RERUN` | The same `loadId` run twice: the mock holds one row per `sourceRecordId`, and the count and checksum reconcile | US1-5, FR-003, SC-002 |
| T-WH-06 `CT-WH-PARTWAY` | With `failAfterRows: 10`, the first run gets `unavailable`, and the caller is never told the load completed. After recovery the re-run reconciles with 0 duplicates | US1-6, FR-003, SC-002 |
| T-WH-07 | After loads, no hub store, cache or log holds a row: a search of the gateway log, diagnostics, the security outbox and the record store request log for 5 loaded field values finds none | US1-8, FR-004 |
| T-WH-08 | `WarehousePort` has no read-back method (type test plus `capabilities()`) | US1-9, FR-004 |
| T-WH-09 `CT-WH-LOAD-NETWORK-GENERAL` | A load as `net-G`: the mock receives only Network General rows, equal to the answer key for `net-G`. The test fails on any other row | US1-10, SC-014 |
| T-WH-10 | Unit: a visible `hub-wide` or `network-and-retail-facing` record is refused as `missing_scope` | data-model §3.1 |

### Database (CON-25) and the backend reference routes

| Id | What a caller observes | Req |
|---|---|---|
| T-DB-01 `CT-DB-PAGES-<requester>` | `GET /api/v1/reference-data/{table}` followed to `nextCursor: null` as `net-G` and as `retail-G`: the union of rows equals the answer key for that person and table, each exactly once, with retired rows marked `retired: true` | US2-1, FR-005, SC-004 |
| T-DB-02 `CT-DB-QUERY-<name>` | Each named query with valid parameters returns the answer-key rows | US2-2, FR-006 |
| T-DB-03 | Free text (`sql`), an unknown name and an undeclared parameter are each refused: the backend gives 400 with `field`, CON-25 gives `bad_data`, and the mock request log has 0 entries. The same three sent straight to the mock get 400 | US2-3, FR-006, SC-004 |
| T-DB-04 | Quick check: 20 reference requests with the database mock in slow mode. The 95th-percentile answer is ≤ 1,500 ms, all 20 are `not_available`/`database_unavailable`, and the run takes about 25 s. Load runs belong to the end-to-end pass | US2-4, FR-007, SC-005 |
| T-DB-05 | After reads, there is no row value in any hub log, diagnostic or store, and a second read reaches the mock again (request log +1) | US2-5, FR-008 |
| T-DB-06 | `ReferenceDatabasePort` has no write method, and the connector sends only `GET` and named-query `POST` | US2-6, FR-005 |
| T-DB-07 | No token gives 401 and the mock request log has 0 entries | US2-7, FR-007 |
| T-DB-08 | With the catalogue as it stands: 200 `not_available` with the exact OI-01 text, and 0 mock entries | US2-8 |
| T-DB-09 | `retail-G` gets 0 Network-only rows, and `net-G2` gets them | US2-9, FR-007a, SC-012 |
| T-DB-10 | A Sensitive row is not returned to `retail-G`, who is cleared to General | US2-10, SC-012 |
| T-DB-11 | With `accessFilterOff: true`, so that the mock returns every row, `retail-G` still gets 0 Network-only and 0 Sensitive rows. The test fails if the backend filter is removed (checked by mutating it in the test's own red run) | US2-12, FR-007a, SC-014 |
| T-DB-12 | A cursor sent after a mock reset gives `incomplete`/`cursor_unknown` with no rows | Edge case, A-03 |

### Reporting (CON-26)

| Id | What a caller observes | Req |
|---|---|---|
| T-RP-01 `CT-RP-PUSH-EXEC-SENSITIVE` | A push of `RPT-EXEC-001` as `exec-S`: the mock receives every Network General commitment or risk row in the answer key, and 0 Retail-facing rows or rows above General | US3-1, FR-009, SC-006 |
| T-RP-02 `CT-RP-PLANTS-DIRECT` | The 4 CON-26 plants given to `reporting.pushRows` directly: 0 received, logged as name, class and id only, with no value in the log | US3-2, FR-012, SC-003, SC-013 |
| T-RP-03 | `readReportStatus("RPT-EXEC-001")` gives `ready` and a loopback link after a push | US3-3, FR-010 |
| T-RP-04 | In bad-data mode, both operations return `bad_data`, nothing from the body is returned, one `flow.failed` event is queued, and a reference read in parallel still succeeds | US3-4, FR-011 |
| T-RP-05 | `connectors/reporting-tool/` imports nothing from `packages/access-model` and has no audience parameter, so it holds no access rule (static check). The audience check is T-RP-01 | US3-5, FR-009 |
| T-RP-06 | Catalogue as it stands: `not_allowed`/`OI-01` and 0 mock entries | US3-6 |
| T-RP-07 `CT-RP-PUSH-RETAIL-ONLY` | A push as `retail-G`: the gateway makes no call, the mock request log has 0 entries, and `sentRowCount` is 0 | US3-7, SC-014 |

### Faults (each of the five modes, in each mock, for each connector)

| Id | What a caller observes | Req |
|---|---|---|
| T-FLT-01 throttled | The connector waits at least Retry-After (fake timers). A retry that succeeds does the work once; when retries run out, the caller gets `throttled` and is never told it succeeded | US6-1, FR-014 |
| T-FLT-02 slow | The 8,000 ms attempt gives `timeout`. A repeated load or push leaves no duplicate | US6-2 |
| T-FLT-03 down | 5 failures open the breaker, the next call gets `unavailable` with no request, and one `flow.failed` event is queued | US6-3 |
| T-FLT-04 bad data | `bad_data`, and nothing passed on | US6-4 |
| T-FLT-05 duplicate | A page lists each row once, a load holds one row per source record (the warehouse reconciliation flags the mock's extra row), and a dataset holds one row per report row | US6-5 |

### Framework rules

| Id | What a caller observes | Req |
|---|---|---|
| T-MODE-01 | `CON2x_MODE=live` in the simulation profile is refused at start | US7-1, FR-017, SC-008 |
| T-MODE-02 | `sandbox` is refused for CON-24 and CON-25 every time, and for CON-26 while `CON26_SANDBOX_SYSTEM` is empty. With it set, the address setting alone moves CON-26, with no package change | US7-2, FR-017, SC-008 |
| T-LOC-01 | A location outside Australia, or not recorded, gives `blocked` and the connector cannot be enabled | US7-3, FR-018 |
| T-DCF-01 | One field of each class (`public`, `general`, `general-personal`, `opinion`, `sensitive`, `restricted`, `security`, `prohibited`) with approved `["general"]`, through each connector: only `general` reaches the mock, and 7 log entries are written with no values | US7-4, FR-012 |
| T-RID-01 | One `X-Request-Id` (backend) or `requestIdentifier` (gateway) appears in the gateway log, the diagnostic and the mock request log, for each connector | US7-5, FR-019 |
| T-PAR-01 | Sandbox parity for CON-26: the same contract tests, run by a person when a vendor test system exists. Here it is marked "not run, no sandbox" | US7-6 |
| T-TLS-01 | TLS 1.1 and plain HTTP to each mock are refused | US7-10, FR-020 |
| T-RATE-01 | With a test-only limit of 4 a minute, the connector holds back the third call for a user without sending it (`throttled`, request log unchanged) | US7-11, FR-021 |
| T-DIR-01 | `apps/web` contains no address or port of the three mocks or targets (layering and grep check), and the direct-call proxy refuses them | US7-12, FR-022 |

### Mocks

| Id | What a caller observes | Req |
|---|---|---|
| T-MCK-01 | Each mock offers only its contract's operations (an unknown path gives 404) | US4-2, FR-023 |
| T-MCK-02 | The scenario engine switches each fault mode on in turn, and the mock behaves as F-002 says | US4-4 |
| T-MCK-03 | After a reset the request log is empty and the state equals the seed | US4-5 |
| T-MCK-04 | `/_srih/status` lists what was received, marked "SIMULATED DATA" | US4-6 |
| T-MCK-05 | A received field is recorded with its class, and a class not approved in the run is flagged (the test fails on a flag) | US4-7 |
| T-MCK-06 | `/_srih/description` states the version, A7, the copied interface, the rules (WM-, DB-) and what is left out | US4-8 |
| T-STR-01 | `startSystem()` with no network: the three mocks are ready within 5 minutes, holding their seeds | US4-1, SC-009 |
| T-SEC-01 | No new mock folder, name or port appears in `infra/` or the deployment inventory, and the connector and mock folders are separate (dependency-cruiser) | US4-18, FR-024 |

### Seeds and answer key

| Id | What a caller observes | Req |
|---|---|---|
| T-SEED-01 | Each seed was written by `npm run generate`, a second run is byte-identical, and the seed has the marker, the `packVersion`, and `scope`, `sensitivity`, `responsiblePersonId` and `permittedViewers` on every record | US4-9 |
| T-SEED-02 | Each seed passes F-003's schema and `wider-backend-seeds.schema.json` | US4-9, US4-16 |
| T-SEED-03 | A seed with another `packVersion` is refused at mock start | US4-10 |
| T-SEED-04 | After start and after reset, `dateOffset` is re-based to the run's T | US4-11 |
| T-SEED-05 | Every seed item except the 2 fault fixtures is in the pack (`reconcileSeedWithPack`) | US4-12 |
| T-SEED-06 | The FR-026 counts, computed from the pack by kind × scope × level, equal the seeds. The test fails on a `hub-wide` or `network-and-retail-facing` item in `sys-016` (A-08), and on fewer or more than 300 reference rows. The A-06 minimums hold | US4-13, SC-010 |
| T-SEED-07 | The seed content uses the pack's cast and timeline. Reference rows are storyline C or D (baseline text). No restricted or opinion content appears outside `mustExclude` items, and name screening passes (no customer, premises, metering, life-support or identifier pattern) | US4-14, US4-15 |
| T-SEED-08 | For each item, the realInterfaceForm, the seed form and the row the mock received in T-WH-01 or T-RP-01 have the same content | US4-16 |
| T-SEED-09 | `packVersion` is the base's plus one minor, every seed records it, and every existing mock still starts | US4-17, FR-028 |
| T-KEY-01 | Every item of the three seeds has an answer-key entry with `seededBackends` and an entry per `CT-` test that uses it. Fault fixtures have theirs | US5-1 to US5-5, SC-010 |
| T-KEY-02 | `export-expectations.json` has an entry for each `CT-WH-`, `CT-RP-` and `CT-DB-` test and requester used above | US5-2 to US5-4 |
| T-KEY-03 | No file under `services/`, `connectors/` or `mocks/` reads `data/synthetic/answer-key/` | US5-6 |

### Ring-fencing

| Id | What a caller observes | Req |
|---|---|---|
| T-RFP-01 | `npm run probe` runs the doors `warehouse-load`, `report-push` and `reference-read` for every probe identity. It fails if a row outside the requester's access or the audience, or a canary phrase, reaches a mock, or if a reference row outside the user's scope or above their level is returned | FR-030 |
| T-OFF-01 | The F-042 suites pass with network access other than loopback blocked | SIM-MCK-14 |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-WH-01 |
| SC-002 | T-WH-05, T-WH-06 |
| SC-003 | T-WH-03, T-RP-02, T-DCF-01 |
| SC-004 | T-DB-01, T-DB-03 |
| SC-005 | T-DB-04 |
| SC-006 | T-RP-01 |
| SC-007 | T-FLT-01 to T-FLT-05 |
| SC-008 | T-MODE-01, T-MODE-02 |
| SC-009 | T-STR-01 |
| SC-010 | T-SEED-06, T-KEY-01 |
| SC-011 | T-BLK-01, T-DB-08, T-RP-06 |
| SC-012 | T-DB-09, T-DB-10 |
| SC-013 | T-WH-03, T-RP-02, T-DCF-01 |
| SC-014 | T-WH-09, T-RP-07, T-DB-11 |

## Existing tests this feature changes (not weakened)

- `tests/contract/seed-routing.test.ts`: the restricted-content rule also accepts R11's `mustExclude` items. A restricted item without the tag still fails.
- `tests/integration/mock-seed-loader.test.ts`: the generic part list loses `sys-016`, `sys-025` and `sys-026`. The seed count is unchanged.
- `tests/unit/test-plants.test.ts`: the plants gain `hubRecord` and `mustExclude` in their seed form. Plant counts are unchanged.
- Count tests of other features that count pack items by kind are re-run after the bump. Each changed expectation is written in `implementation-notes.md` with its cause, the new kind `reference-row`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/042-data-warehouse-database-and/spec.md` | changed at plan stage | see the G3 pack |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
