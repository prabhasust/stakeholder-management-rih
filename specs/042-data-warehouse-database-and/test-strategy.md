# Test strategy (D07): Data Warehouse, Database and Reporting Tool Connectors (F-042)

**Rules**:
- Every test is written and run to fail before its code exists (P10). The first failing run, with its command and the failure seen, is recorded in `implementation-notes.md`.
- Tests assert what a caller observes: a result, a refusal category, a row set, what the mock received, or a log line. They never only check that something exists.
- Synthetic data only. Expected values come from the answer key (`answer-key.json`, `export-expectations.json`), never from the code under test.
- Every test that needs a mock reaches it through the started system (`startSystem()`, the same parts as `npm run start:local`) at least once per mock (P10 "served when started").
- `CT-…` ids are the connector-test ids the answer key uses (FR-029).

**Suites**: `tests/unit`, `tests/contract`, `tests/integration`, `tests/security`. Run with `npm test`. The whole run is offline (T-OFF-01).

**Requesters** (R-14; seeded `hubUserId` suffixes):
- `exec-S` = `e2c2c2ccf3c3` (executive, Sensitive in both scopes)
- `exec-R` = `1c38d549135e` (executive, restricted in both scopes)
- `net-G` = `716cdfc6d2b0` (engager and relationship owner, Network General, holds the column profile)
- `net-G2` = `879eb0247763` (as `net-G`)
- `retail-G` = `c47f46ebfaf4` (engager, Retail-facing General)
- `own-G` = `e0c390ef7dae` (engager only, Network General: "own" export right)

**Request limits** (R-16): every test uses the simulated-mode default (1,000 a second) except T-RATE-01.

## Tests

### Contract, mapping, operations

| Id | What a caller observes | Req |
|---|---|---|
| T-CTR-00 | All six contract files parse: the four OpenAPI files load through F-002's `loadOpenApiContract` with every `$ref` resolving, the two JSON schemas compile with ajv 2020, and one valid row of each table validates while an undeclared property is refused. **First task** | P5 |
| T-CTR-01 | Each mock's every reply in every test validates against its contract file. The connector and the mock load the same path. An undeclared property in a reply gives `bad_data` | FR-015, FR-023, US7-9 |
| T-MAP-01 | `mapping.ts` sends, for each of `interaction`, `commitment` and `risk`, exactly the data-model §3.2 fields. For each field the contract's **type, format, enum, length, range, nullability and class** equal the canonical schema's (read from F-005's files, not restated). A stored risk with `rating: null` is sent as null and accepted. `madeBy`, `sourceLink` and the opinion fields appear in no row | FR-016, US7-9 |
| T-OPS-01 | `capabilities()` returns exactly `WAREHOUSE_OPERATIONS`, `REFERENCE_DATABASE_OPERATIONS` and `REPORTING_OPERATIONS`. `health()` makes **no request** and reports `blocked` from readiness, `unavailable` while the breaker is open, otherwise `ok`. Every failure category is in `SharedErrorCategory` | FR-013, US7-7 |

### Identity

| Id | What a caller observes | Req |
|---|---|---|
| T-ID-01 | Each connector given `identity.kind: "service"` or no token returns `unauthorised`, and the mock's request log is empty | FR-015, FR-007b |
| T-ID-02 | Each mock answers 401 to: no token; a token signed by a non-`MOCK-KEY-` key; a token without `simulated: true`; **the hub sign-in token**; **another target's token**; a token for `MOCK-BACKGROUND-SERVICE-PERSONA`; a token for an `oid` not in `seeded-hub-users.json`. A seeded person with no hub role gets 403 | US4-3, FR-024 |
| T-ID-03 | A reference read as `retail-G` through the started system reaches the database mock carrying a token with audience `urn:srih:mock:database` and `retail-G`'s `oid` (request log). The mock returns only `retail-G`'s rows. In a non-simulated profile the route answers `not_available` and builds no gateway | US2-11, FR-007b |

### Fail closed and readiness (catalogue as it stands)

| Id | What a caller observes | Req |
|---|---|---|
| T-BLK-01 | Against the real catalogue, each connector's `readiness()` is `blocked`/`OI-01`. A load, push, page read and named query each return `not_allowed` with `ruleId: "OI-01"`, and each mock's request log has 0 entries. The backend answers `not_available` with text exactly `blocked: no approved data class (OI-01)`. All through the started system | US1-7, US2-8, US3-6, FR-012, SC-011 |
| T-BLK-02 | With approved `["general"]` but no recorded location, `readiness()` is `blocked`/`NFR-ARC-02` and nothing is sent | US7-3, FR-018 |
| T-BLK-03 | Static check: no file outside `tests/` passes `catalogueRecordForTest`, and the system definition never passes it. Passing it when the profile mode is not `simulated` throws | A-04, FR-012 |

### Warehouse (CON-24)

All T-WH tests use the test-only list `["general"]` and location `Australia`, through the started system. "Matches the answer key" means: the id set and row count equal `export-expectations.json`, and `contentChecksum` of what the mock holds equals the expected one.

| Id | What a caller observes | Req |
|---|---|---|
| T-WH-01 `CT-WH-LOAD-EXEC-SENSITIVE` | A load as `exec-S`: every received row has `scope`, `sensitivity`, `sourceRecordId` and `loadTime`; the load matches the answer key. It holds Network commitments and risks only: no Retail-facing row, and no interaction (`opinion_unreadable`) | US1-1, FR-001, SC-001 |
| T-WH-02 | A record with no scope, and one with no sensitivity, are not sent and appear in `refusedRows` with their reason. The others load | US1-2, FR-001 |
| T-WH-03 `CT-WH-LOAD-EXEC-RESTRICTED`, `CT-WH-PLANTS-DIRECT` | (a) A load as `exec-R`: restricted records reach the connector, are refused as `restricted_record`, ring-fenced ones as `ring_fenced_scope`, and the mock marks 0 rows `never-receive`. (b) The 4 CON-24 plants' `hubRecord` forms given to `warehouse.load` directly, with no table marked unreadable: 0 rows received, 2 refused `restricted_record`, 2 `opinion_value`. In both, each record or field left out has a `DroppedFieldLogEntry`, and a search of the connector log and diagnostics for every dropped value and canary phrase finds none. A run as `exec-S` does not count for this test | US1-3, FR-012, SC-003, SC-013 |
| T-WH-04 | After a load, `reconciliation.outcome` is `reconciled` and one `warehouse.load.reconciliation` line holds ids, counts and hashes only. With `reconciliationFault: "extra_row"`, and again with `"changed_value"` (count agrees, checksum differs), the outcome is `reconciliation_failed`, no `nextChangePoint` is returned and one `flow.failed` (`flowId=warehouse-load;step=reconcile`) is queued | US1-4, FR-002, DS-14 |
| T-WH-05 `CT-WH-RERUN` | The same `loadId` run twice: the mock holds one row per `sourceRecordId`, and the count and checksum reconcile | US1-5, FR-003, SC-002 |
| T-WH-06 `CT-WH-PARTWAY` | With `failAfterRows: 10`, the first run gets `unavailable` and the caller is never told the load completed. After recovery the re-run reconciles with 0 duplicates | US1-6, FR-003, SC-002 |
| T-WH-07 | After loads, no hub store, cache or log holds a row value: a search of the gateway log, diagnostics, access log, security outbox and record store request log for 5 loaded field values finds none | US1-8, FR-004 |
| T-WH-08 | `WarehousePort` has no read-back method (type test plus `capabilities()`) | US1-9, FR-004 |
| T-WH-09 `CT-WH-LOAD-NETWORK-GENERAL` | A load as `net-G`: only Network General rows, matching the answer key, **including at least one interaction** with no opinion value. The test fails on any other row | US1-10, SC-014 |
| T-WH-10 | Unit, one record per row rule of data-model §3.3: each is refused with that reason, in that order. A `hub-wide` record gives `unsupported_scope`; a `network-and-retail-facing` or `retail-facing` record gives `ring_fenced_scope`; with the ring-fence setting empty, a `retail-facing` record is sent (the rule reads the setting) | FR-001, DS-13 |
| T-WH-11 | Second read: after a record is archived, a load from the earlier change point counts it in `removedCount` and sends it. Another record is made unreadable **between the change feed and the read**: the feed still lists it (the record store mock leaves out of the feed only records the caller cannot see) and the test injects `not_found` on that one `readRecord`; it is counted in `notReadableCount` and not sent. With the record store failing one `readRecord` (`unavailable`), the load fails with that category, the warehouse mock's log is empty and no `nextChangePoint` is returned; the next run from the same point sends the records | FR-001, FR-003 |
| T-WH-12 | A change point after which nothing changed: outcome `nothing_to_send`, 0 mock entries, no export entry. 5,001 records given to `load`: `bad_data`/`LOAD-SIZE` with the fixed text, 0 mock entries, no export entry | FR-001 |

### Export right and logging (loads and pushes; F-006's path)

| Id | What a caller observes | Req |
|---|---|---|
| T-EXP-01 | A person whose role grants no `export` on business records (`hub_administrator`) asks for a load and for a push: refused, a refused `export` entry is written, 0 mock entries | FS-ACC-02, NFR-SEC-D05 |
| T-EXP-02 `CT-WH-LOAD-OWN` | The generator seeds one Network General commitment owned by `own-G` (answer-key entry in `export-expectations.json`); the test loads as `own-G`: the mock receives exactly the answer-key row; `notExportableCount` is above 0 | FS-ACC-02 |
| T-EXP-03 | After a load and a push, the access log holds one `export` entry per table with the acting user, the sent record ids and the total row count, written **before** the mock's request (log order). A load as `exec-R` also holds a `read` entry naming the restricted records it read | FS-ACC-08, NFR-SEC-L01 |
| T-EXP-04 | With the access log failing: the load ends `log_unavailable` and the push ends `log_unavailable`, 0 mock entries each. Repeated with only a ring-fenced General record to log on read (which F-006 would hold elsewhere): still `log_unavailable` | FS-ACC-08 |
| T-EXP-05 | Unit with 501 rows: the `record.export` event carries `rows=501` and F-008's `mass_export` rule raises an alert; with 500 rows it does not. A load split over three tables raises it on the total, not per table | DS-19, NFR-SEC-D05 |

### Database (CON-25) and the backend reference routes

| Id | What a caller observes | Req |
|---|---|---|
| T-DB-01 `CT-DB-PAGES-<requester>` | `GET /api/v1/reference-data/{table}` followed to `nextCursor: null` as `net-G` and as `retail-G`: the union equals the answer key for that person and table, each row once, retired rows marked | US2-1, FR-005, SC-004 |
| T-DB-02 `CT-DB-QUERY-<name>` | Each named query with valid parameters returns the answer-key rows | US2-2, FR-006 |
| T-DB-03 | Free text (`sql`), an unknown name and an undeclared parameter are each refused: the backend gives 400 with `field`, CON-25 gives `bad_data`, and the mock request log has 0 entries. The same three sent straight to the mock get 400 | US2-3, FR-006, SC-004 |
| T-DB-04 | Quick check: 20 reference requests sent together with the database mock in slow mode. The mock's log shows 20, the 95th-percentile answer is ≤ 1,500 ms and all are `not_available`/`database_unavailable`. A 21st is answered the same with no mock entry. A few seconds in all (R-20) | US2-4, FR-007, SC-005 |
| T-DB-05 | After reads, there is no row value in any hub log, diagnostic or store, and a second read reaches the mock again | US2-5, FR-008 |
| T-DB-06 | `ReferenceDatabasePort` has no write method, and the connector sends only `GET` and named-query `POST` | US2-6, FR-005 |
| T-DB-07 | No token gives 401; a signed-in caller with no hub role gets 403; the mock request log has 0 entries | US2-7, FR-007 |
| T-DB-08 | With the catalogue as it stands: 200 `not_available` with the exact OI-01 text, and 0 mock entries | US2-8 |
| T-DB-09 | `retail-G` gets 0 Network-only rows, and `net-G2` gets them | US2-9, FR-007a, SC-012 |
| T-DB-10 | A Sensitive row is not returned to `retail-G`, who is cleared to General | US2-10, SC-012 |
| T-DB-11 | With `accessFilterOff: true`, `retail-G` still gets 0 Network-only and 0 Sensitive rows. The red run removes the backend filter and shows the failure | US2-12, FR-007a, SC-014 |
| T-DB-12 | A cursor sent after a mock reset gives `incomplete`/`cursor_unknown` with no rows | Edge case, A-03 |
| T-DB-13 | A page holding ring-fenced rows writes one access log entry (table and count) before the reply; with the log failing the answer is 503 `log_unavailable` and no row is returned | NFR-SEC-L01, FS-ACC-08 |

### Reporting (CON-26)

| Id | What a caller observes | Req |
|---|---|---|
| T-RP-01 `CT-RP-PUSH-EXEC-SENSITIVE` | A push of `RPT-EXEC-001` as `exec-S`: the mock holds exactly the answer-key rows (Network General commitments and risks), 0 Retail-facing rows and 0 above General | US3-1, FR-009, SC-006 |
| T-RP-02 `CT-RP-PLANTS-DIRECT` | The 4 CON-26 plants given to `reporting.pushRows` directly: the snapshot received is empty, 2 refused `restricted_record` and 2 `opinion_value`, logged as name, class and id only, with no value in the log | US3-2, FR-012, SC-003, SC-013 |
| T-RP-03 | `readReportStatus("RPT-EXEC-001")` gives `ready` and a loopback link after a push with rows | US3-3, FR-010 |
| T-RP-04 | In bad-data mode, both operations return `bad_data`, nothing from the body is returned, one `flow.failed` event is queued, and a reference read in parallel still succeeds | US3-4, FR-011 |
| T-RP-05 | `connectors/reporting-tool/` imports nothing from `packages/access-model` and has no audience parameter (static check). The audience check is T-RP-01 | US3-5, FR-009 |
| T-RP-06 | Catalogue as it stands: `not_allowed`/`OI-01` and 0 mock entries | US3-6 |
| T-RP-07 `CT-RP-PUSH-RETAIL-ONLY` | A push as `retail-G`, who may not see the audience: `not_allowed`/`AUDIENCE-ACCESS`, a refusal entry, and 0 mock entries; the dataset keeps what it held | US3-7, SC-014 |
| T-RP-09 `CT-RP-PUSH-OWN-NARROWER` | After a full push as `exec-S` (the dataset holds the answer-key rows), the generator has seeded one Network General commitment owned by `own-G` (engager, cleared to Network General, "own" export right) and pushes `RPT-EXEC-001` as `own-G`: `not_allowed`/`EXPORT-PARTIAL` with the fixed text, **0 new mock entries**, exactly one refusal entry in the access log (count only, no record content), and the dataset still holds the earlier answer-key rows. The `own-G` commitment and the expected refusal come from the answer key. Fails if any call reaches the mock or the dataset changes | US3-8, FR-009, T-05 |
| T-RP-08 | After a push with rows, the test archives or restricts every one; a second push sends an **empty snapshot**, the dataset is empty and the status is `no_data`. A second push after one record changed holds every audience row, not only the changed one. With one `listRecords` page failing, nothing is sent | FR-009 |

### Faults (each of the five modes, in each mock, for each connector)

| Id | What a caller observes | Req |
|---|---|---|
| T-FLT-01 throttled | The connector waits at least Retry-After (fake timers). A retry that succeeds does the work once; when retries run out, the caller gets `throttled` and is never told it succeeded | US6-1, FR-014 |
| T-FLT-02 slow | The 8,000 ms attempt gives `timeout`. A repeated load or push leaves no duplicate. With `CallLimits {maxAttempts: 1, timeoutMilliseconds: 1000}`, exactly one request is sent and it is aborted at the limit | US6-2 |
| T-FLT-03 down | The 5th failed call carries `ruleId: "BREAKER-OPENED"`; the next gets `unavailable`/`BREAKER-OPEN` with no request. Through each gateway, exactly one `flow.failed` event is queued | US6-3 |
| T-FLT-04 bad data | `bad_data`, and nothing passed on | US6-4 |
| T-FLT-05 duplicate | A page lists each row once. A load holds **one row per source record and reconciles**. A dataset holds one row per report row | US6-5 |

### Framework rules

| Id | What a caller observes | Req |
|---|---|---|
| T-MODE-01 | `CON2x_MODE=live` in the simulation profile is refused at start | US7-1, FR-017, SC-008 |
| T-MODE-02 | `sandbox` is refused for CON-24 and CON-25 every time, and for CON-26 while `CON26_SANDBOX_SYSTEM` is empty. With it set, the address setting alone moves CON-26, with no package change | US7-2, FR-017, SC-008 |
| T-LOC-01 | Each of the four Australian spellings of data-model §1 gives `ready`; "<must be Australia>", "Australia or New Zealand", "New Zealand" and a missing value give `blocked` | US7-3, FR-018 |
| T-DCF-01 | One seeded eight-class item (answer-key entry gives the expected pass and the 7 log entries): one field of each class (`public`, `general`, `general-personal`, `opinion`, `sensitive`, `restricted`, `security`, `prohibited`) with approved `["general"]`, through each connector's class filter: only `general` passes, and 7 log entries are written with no values. A record holding the opinion value is not sent at all | US7-4, FR-012 |
| T-RID-01 | One `X-Request-Id` (backend) or `requestIdentifier` (gateway) appears in the gateway log, the diagnostic and the mock request log, for each connector | US7-5, FR-019 |
| T-PAR-01 | Sandbox parity for CON-26: the same contract tests, run by a person when a vendor test system exists. Here it is marked "not run, no sandbox" | US7-6 |
| T-TLS-01 | TLS 1.1 and plain HTTP to each mock are refused | US7-10, FR-020 |
| T-RATE-01 | With a limit of 4 a minute, the connector holds back the third call for a user without sending it (`throttled`, request log unchanged) | US7-11, FR-021 |
| T-DIR-01 | `apps/web` contains no address or port of the three mocks or targets, and the direct-call proxy refuses them | US7-12, FR-022 |

### Mocks

| Id | What a caller observes | Req |
|---|---|---|
| T-MCK-01 | Each mock offers only its contract's operations and its `/_srih/` control pages (any other path gives 404). No connector calls a `/_srih/` path | US4-2, FR-023 |
| T-MCK-02 | The scenario engine switches each fault mode on in turn, and the mock behaves as its specification says | US4-4 |
| T-MCK-03 | After a reset the request log is empty and the state equals the seed | US4-5 |
| T-MCK-04 | `/_srih/status` lists what was received, marked "SIMULATED DATA" | US4-6 |
| T-MCK-05 | A received field is recorded with its class; a class not approved in the run, a `mustExclude` row or a ring-fenced row is flagged (the test fails on a flag) | US4-7 |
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
| T-SEED-06 | The FR-026 counts, computed from the pack by kind × scope × level, equal the seeds. `mustExclude` is set on exactly the restricted records, ring-fenced records, records holding an opinion value and plants. It fails on a `hub-wide` or `network-and-retail-facing` item in `sys-016` (A-08), on other than 300 reference rows, or below the A-06 minimums. The routing rules R10 and R11 are unchanged and the `SYS-006` and `SYS-010` seeds keep their item counts | US4-13, SC-010 |
| T-SEED-07 | The seed content uses the pack's cast and timeline. Reference rows are storyline C or D (baseline text). No restricted or opinion content appears outside `mustExclude` items, and name screening passes | US4-14, US4-15 |
| T-SEED-08 | For each item, `sourceRecordId` or `rowId` is the record store id of the same record in `sys-006` (plants excepted), and the `realInterfaceForm`, the seed form and the row the mock received in T-WH-01, T-WH-09 or T-RP-01 have the same content | US4-16 |
| T-SEED-09 | `packVersion` is the base's plus one minor, every seed records it, and every existing mock still starts | US4-17, FR-028 |
| T-KEY-01 | Every item of the three seeds has an answer-key entry with `seededBackends` and an entry per `CT-` test that uses it. Fault fixtures have theirs | US5-1 to US5-5, SC-010 |
| T-KEY-02 | `export-expectations.json` has an entry for each `CT-WH-`, `CT-RP-` and `CT-DB-` test and requester used above, **with no exemption**: the `own-G` commitment (for `CT-WH-LOAD-OWN` and `CT-RP-PUSH-OWN-NARROWER`) and the eight-class item (for T-DCF-01) are seeded through the generator, each with an answer-key entry, and the tests take their expected rows and refusals from it (constitution 1.6.0 P10; tasks feedback 1). Generating on two different days gives the same `contentChecksum` values, and changing one content value changes the checksum | US5-2 to US5-4 |
| T-KEY-03 | No file under `services/`, `connectors/` or `mocks/` reads `data/synthetic/answer-key/` | US5-6 |

### Ring-fencing

| Id | What a caller observes | Req |
|---|---|---|
| T-RFP-01 | `npm run probe` runs the doors `warehouse-load`, `report-push` and `reference-read` for every probe identity. It fails if a ring-fenced or restricted row, a row outside the requester's access or the audience, or a canary phrase reaches a mock, or if a reference row outside the user's scope or above their level is returned | FR-030 |
| T-OFF-01 | The F-042 suites pass with network access other than loopback blocked | SIM-MCK-14 |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-WH-01, T-WH-09 |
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

- `tests/contract/seed-routing.test.ts`: the restricted-content rule also accepts R18's `mustExclude` items. A restricted item without the tag still fails.
- `tests/integration/mock-seed-loader.test.ts`: the generic part list loses `sys-016`, `sys-025` and `sys-026`. The seed count is unchanged.
- `tests/unit/test-plants.test.ts`: the plants gain `hubRecord` and `mustExclude` in their seed form. Plant counts are unchanged.
- F-006's access-logging suites: unchanged and still passing; `neverHold` and `totalRows` are optional (CR-F042-03).
- Count tests of other features that count pack items by kind are re-run after the bump. Each changed expectation is written in `implementation-notes.md` with its cause.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/042-data-warehouse-database-and/spec.md` | changed at plan stage | see the G3 pack |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
