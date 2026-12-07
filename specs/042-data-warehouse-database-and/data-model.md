# Data model: Data Warehouse, Database and Reporting Tool Connectors (F-042)

**Labels**: **Source** (with ID), **Observed** (this checkout, 2026-12-08), **Proposal**. Identifiers here are spelled exactly as in `plan.md`, `contracts/*.openapi.yaml` and `contracts/wider-backend-ports.md`. No hub table is added: the hub keeps no row (FR-004, FR-008). Every value below lives in transit, in a mock's per-run memory, or in the generated pack.

## 1. Call context and readiness (all three connectors)

| Name | Fields | Notes |
|---|---|---|
| `CallContext` | `identity {kind: "signed-in", reference}`, `userToken`, `requestContext {requestIdentifier, correlationIdentifier?}` | Same shape as F-005's. `kind: "service"` gives `unauthorised` (FR-015) |
| `ConnectorReadiness` | `state: "ready" \| "blocked"`, `ruleId?: "OI-01" \| "NFR-ARC-02"`, `reasonText?` | From the catalogue record (R-06). Today it is `blocked`, `OI-01` for all three targets (**Observed**: `data_classes: []`) |
| `TargetRecord` | `approvedDataClasses: string[]`, `processingLocation: "Australia" \| undefined` | Read from `integration-catalogue.yaml`. `"<must be Australia>"` reads as `undefined`, which means not recorded (P-01). The test-only override `catalogueRecordForTest` exists only in tests (A-04) |
| `DroppedFieldLogEntry` | `fieldName`, `dataClass`, `recordId`, `requestIdentifier` | Never a value (FR-012, DC-08). For a whole restricted record, `fieldName` is `"(record)"` |
| `RefusedRow` | `sourceRecordId`, `reason: "missing_scope" \| "missing_sensitivity" \| "restricted_record"` | Named in the load or push result (FR-001, US1-2) |

## 2. Hub-side inputs (read from F-005, not stored)

| Name | Fields | Source |
|---|---|---|
| `ExportRecord` | `table: "interaction" \| "commitment" \| "risk"`, `record: StoredRecord` | `RecordStorePort.listChangesSince`, read as the requester (R-01) |
| `ChangePoint` | `{interaction?: string, commitment?: string, risk?: string}`: one change token per table | FR-001 "a point the caller gives". A table with no token is read from the start. The load result returns `nextChangePoint` |

## 3. Warehouse (CON-24, SYS-016)

### 3.1 Values

| Name | Fields |
|---|---|
| `LoadInput` | `loadId` (`^LOAD-[A-Za-z0-9-]{1,60}$`, chosen by the hub), `loadTime` (ISO 8601 with zone), `records: ExportRecord[]` |
| `WarehouseRow` | `sourceRecordId`, `sourceTable`, `scope` (`network` \| `retail-facing`), `sensitivity` (`general` \| `sensitive`), `loadTime`, `fields` (section 3.2) |
| `LoadSent` | `loadId`, `sentRowCount`, `sentChecksum`, `refusedRows: RefusedRow[]` |
| `LoadStatus` | `loadId`, `status: "complete" \| "failed"`, `rowCount`, `checksum` |
| `Reconciliation` | `reportedRowCount`, `reportedChecksum`, `outcome: "reconciled" \| "reconciliation_failed"` |
| `LoadOutcome` | `loadId`, `sentRowCount`, `sentChecksum`, `refusedRows`, `reconciliation`, `nextChangePoint` |

**Rules**:
- A row's `scope` must be `network` or `retail-facing`. A record the requester may see in `hub-wide` or `network-and-retail-facing` is refused with `reason: "missing_scope"`, because the warehouse has no such scope.

  **Proposal** (most restrictive; A-08 keeps those scopes out of the warehouse). **Observed**: no interaction, commitment or risk in pack 2.10.0 has `network-and-retail-facing`, and 2 risks are `hub-wide`. The 2 hub-wide risks are seen only by a user with hub-wide clearance. None of the test requesters holds one (R-14), so no test load meets them. A unit test still proves the refusal.
- `outcome` is `reconciled` only when `reportedRowCount === sentRowCount` and `reportedChecksum === sentChecksum` (DS-14).
- Re-sending the same `loadId` replaces that load's rows (Q5).

### 3.2 Field mapping and classes (one place: `connectors/data-warehouse/mapping.ts`; CF-03)

Classes are **reused** from F-005's canonical schemas (`x-data-class`; **Observed**), not defined again (P3). With the test-only list `["general"]`, only the **bold** fields are sent.

| Table | general | general-personal | sensitive | opinion |
|---|---|---|---|---|
| interaction | **subject, interactionType, occurredAt, sourceType, status** | responsiblePerson | summary, decisions, outcomes | notes, stakeholderViews, sentiment (never sent, P-06) |
| commitment | **title, madeBy, dueDate, status, sourceInteraction** | responsiblePerson | description, closureNote | none |
| risk | **title, category, likelihood, consequence, rating, status, escalated, escalatedOn** | responsiblePerson, escalatedTo | description, actions | none |

- The envelope (`id` → `sourceRecordId`, `scope`, `sensitivity`, `loadTime`, and the table as `sourceTable`) is `general`.
- `sourceLink` (general) is **not mapped**. It is a link into the hub and has no use in the warehouse (**Proposal**; smallest change).
- `madeBy` is general in F-005's schema (**Observed**), so it is sent under `general`. The spec's "Data and classification" table lists names as `general-personal`. F-005's class wins, because it is the approved artefact higher in the order. This is recorded as open item OI-F042-05 for the compliance owner to confirm.

## 4. Reference database (CON-25, SYS-025)

### 4.1 `ReferenceRow`

`rowId` (`PRJ-nnn` or `SITE-nnn`), `table` (`projects` \| `sites`), `name`, `storyline` (`C` \| `D`), `scope` (`network` \| `retail-facing`), `sensitivity` (`general` \| `sensitive`), `retired` (boolean), `projectId` (sites only), `locality`. Every field is `general` (spec Assumption). `locality` is a suburb or a named facility, never a premises (A-02, REG-009).

### 4.2 `ReferencePage`

`rows: ReferenceRow[]` (at most 50) and `nextCursor: string | null`. A `null` cursor means the last page.

### 4.3 Named queries (`connectors/reference-database/named-queries.ts`, the one list)

| `name` | Parameters (declared kinds) | Result |
|---|---|---|
| `sites-for-project` | `projectId`: string, `^PRJ-[0-9]{3}$` | The sites of that project, retired included and marked |
| `projects-by-storyline` | `storyline`: `C` \| `D`; `includeRetired`: boolean | The projects of that storyline |

Both take an optional `after` cursor. On the mock wire, CON-25 adds `queryName` equal to the path name. Free text, an unknown name or any other property gives `bad_data` at the connector and 400 at the mock (FR-006).

### 4.4 Backend answer (`ReferenceAnswer`; `contracts/reference-data-bff.openapi.yaml`)

| `status` | Carries | When |
|---|---|---|
| `available` | `rows` (filtered by `canSee`), `nextCursor` | Normal read |
| `not_available` | `reason {code, text}` | `blocked_no_approved_data_class`, `blocked_location_not_recorded`, `database_unavailable` (slow past 1,000 ms, down, throttled, breaker open), `database_bad_data` |
| `incomplete` | `reason {code: "cursor_unknown", text}` | The cursor is no longer recognised (A-03) |

`scope` and `sensitivity` are used by the backend to decide, and are not returned.

## 5. Reporting tool (CON-26, SYS-026)

| Name | Fields |
|---|---|
| `ReportAudience` | `scopes: ("network" \| "retail-facing")[]`, `highestSensitivity: "general" \| "sensitive"` |
| `ReportDefinition` (setting `report-audiences.json`) | `reportId` (`RPT-…`), `datasetId` (`DS-…`), `tables: ("commitment" \| "risk")[]`, `audience` |
| `ReportRow` | `rowId` (the source record id), `sourceTable`, `scope`, `sensitivity`, `fields` (mapping as section 3.2 for commitment and risk) |
| `PushSent` | `datasetId`, `pushId` (`^PUSH-…`), `sentRowCount`, `refusedRows` |
| `PushOutcome` | `reportId`, `datasetId`, `pushId`, `sentRowCount`, `refusedRows`, `nextChangePoint` |
| `ReportStatus` | `reportId`, `status: "no_data" \| "ready" \| "refreshing" \| "failed"`, `link` |

**Seeded report**: `RPT-EXEC-001`, dataset `DS-EXEC-001`, tables `commitment` and `risk`, audience `{scopes: ["network"], highestSensitivity: "general"}` (Q2). A row is sent only if `canSee(audienceAccess, scope, sensitivity) && canSee(requesterAccess, scope, sensitivity)` (FR-009, A-07). `audienceAccess` is a `UserAccess` built from the audience: its scopes, `clearance[scope] = highestSensitivity`, no hub-wide clearance, and the role `executive`.

## 6. Settings (one setting per environment; read only by each connector's `index.ts`)

| Setting | Values | Default | Rule |
|---|---|---|---|
| `CON24_MODE`, `CON25_MODE`, `CON26_MODE` | `simulated` \| `sandbox` \| `live` | `simulated` | `live` is refused by `selectConnectorMode` (F-002). `sandbox` is refused for CON-24 and CON-25, and for CON-26 unless `CON26_SANDBOX_SYSTEM` is set (FR-017) |
| `CON24_ADDRESS`, `CON25_ADDRESS`, `CON26_ADDRESS` | https URL | `https://127.0.0.1:3448`, `:3449`, `:3450` | Must be `https`. In simulated mode it must be loopback |
| `CON26_SANDBOX_SYSTEM` | text | empty | Named by a person (OI-02) |
| `CON2x_RATE_LIMIT_PER_MINUTE` | integer ≥ 2 | 10 (test-only, P-03) | F-002 per-user limiter allows 50% |
| Report audiences | `services/bff/src/config/report-audiences.json` (schema `contracts/report-audiences.schema.json` 1.0.0) | one report | A missing or invalid file refuses every push (P7) |
| Limits | `connectors/<name>/settings.ts` constants: `ATTEMPT_TIMEOUT_MS 8000`, `RETRY_LIMIT 2`, `BACK_OFF_MS 500`, `CALL_BUDGET_MS 30000`, `BREAKER_FAILURES 5`, `BREAKER_OPEN_MS 30000`; `services/bff/src/reference-data/limits.ts`: `REFERENCE_CALL_LIMIT_MS 1000` | | DEC-F042-08 |

## 7. Rules each mock applies (its copy; SIM-MCK-16, CF-21: early warning only)

| Rule id | Mock | Rule |
|---|---|---|
| WM-01 | all three | Accept only an identity-mock JWT with `simulated: true` whose `oid` is a seeded hub user. Otherwise answer 401 (no service token; A-05, Q7) |
| WM-02 | all three | Record each received request in the run's request log: request id, field names with their classes, and the row ids received. Do this before validating (SIM-MCK-10) |
| WM-03 | warehouse, reporting | Mark a received row as `never-receive` when its seed item has `mustExclude: true`, or when its sensitivity is `restricted` |
| WM-04 | warehouse, reporting | Mark a received field as `class-not-approved` when its class is not in the run setting `approvedDataClasses` (default `[]`) |
| WM-05 | warehouse | The same `loadId` replaces that load's rows. The `failAfterRows` run setting keeps the first n rows, then answers 503 |
| WM-06 | reporting | A push replaces the dataset's rows. The report status becomes `ready` after a push with at least one row, and `no_data` after an empty one |
| DB-01 | database | Return only rows where `userMaySee(user, scope, sensitivity)` is true for the token's person. The run setting `accessFilterOff: true` turns this off (A-09; test-only) |
| DB-02 | database | Paths and named queries only as in the contract. Free text, unknown names and undeclared parameters give 400 |
| DB-03 | database | Cursors are per run. A cursor from another run, or from before a reset, gives 400 `cursor_unknown` |

Fault modes: F-002's five (`down`, `slow` 10,000 ms, `throttled` 429 with Retry-After 30, `bad_data` malformed body, `duplicate` the same item twice) through `applyMockFaultToResponse`.
- In the warehouse mock, `duplicate` repeats the last row of the batch in what it holds. The status reports the duplicate, and the hub's reconciliation shows a count mismatch.
- In the database mock, `duplicate` repeats a row on the page. CON-25 drops the repeat by `rowId` (US6-5).
- In the reporting mock, `duplicate` holds a row twice. The dataset still replaces by `rowId`, so the dataset holds one.

## 8. Seeds (`data/synthetic/seeds/sys-016.json`, `sys-025.json`, `sys-026.json`; pack 2.11.0 at implement)

Each seed is built by script (`deriveMockSeed`). It passes F-003's `mock-seed.schema.json` and this feature's profile `contracts/wider-backend-seeds.schema.json`. It carries the `SIMULATED DATA` marker and the `packVersion`. Every record carries `scope`, `sensitivity`, `responsiblePersonId`, `permittedViewers` (`computePermittedViewers`) and `dateOffset` (minutes from T, `rebasing-t`).

| Seed | Holds (FR-026) | At 2.10.0 (illustration; the count test computes the real numbers) |
|---|---|---|
| `sys-016` | Every pack `interaction`, `commitment` and `risk` in `network` or `retail-facing`: General and Sensitive as ordinary rows; `restricted` with `mustExclude: true`; the 4 CON-24 filter plants (`mustExclude: true`, each with its `hubRecord` form); 2 fault fixtures. Nothing in `hub-wide` or `network-and-retail-facing` (A-08) | 178 + 8 + 4 + 2 = 192 |
| `sys-025` | 300 `reference-row` items (60 projects, 240 sites). At least 15 Retail-facing only, at least 15 Sensitive, at least 10 retired, and at least one of each in each table where possible (A-06); 2 fault fixtures | 302 |
| `sys-026` | Every pack `commitment` and `risk` in `network` or `retail-facing` at General or Sensitive, as rows of `RPT-EXEC-001`; the 4 CON-26 filter plants (`mustExclude: true`); 2 fault fixtures | 20 + 14 + 4 + 2 = 40 |

**Routing** (`data/synthetic/config/seed-routing.json`; CR-F042-01):
- R7 keeps `SYS-017` only.
- New rule R10 sends `reference-row` to `SYS-025`.
- New rule R11 sends `interaction`, `commitment` and `risk` in `network`/`retail-facing` at any level to `SYS-016`.
- New rule R12 sends `commitment` and `risk` in `network`/`retail-facing` at `general`/`sensitive` to `SYS-026`.
- `connectorSystems` gains `"CON-25": "SYS-025"`.

The items in `sys-016` and `sys-026` are also in `sys-006`, under their existing routing, so `seededBackends` lists both.

## 9. Answer key (`data/synthetic/answer-key/`; FR-029)

**Per item** (`answer-key.json`, an `AnswerKeyRecord` for every item in the three seeds):
- `seededBackends`: every SYS the item is in.
- `expectedConnectorResults`: entries of the form `{test, requester?, expected}`, where:
  - `test` is an id from `test-strategy.md` (for example `CT-WH-LOAD-EXEC-SENSITIVE`);
  - `requester` is a seeded `hubUserId` (R-14);
  - `expected` is one of `loaded`, `not-loaded`, `never-received`, `sent`, `not-sent`, `audience-may-see`, `audience-may-not-see`, `page:<n>`, `query:<name>:<params>`, `retired`, `counted once`, or `bad_data; nothing passed on`.

**Per test** (`export-expectations.json`, new): `{test, requester, sourceRecordIds[], rowCount, checksum}` for each load and push test, and `{test, requester, rowIds[]}` for each reference read test. It is computed by the generator over `sys-006` and `sys-025` with `userMaySee`, under the test-only approved list `["general"]`. It includes the hub-only records a requester may see (R-01).

**Never loaded**: the answer key is not read by `services/`, `connectors/` or `mocks/` (SYN-KEY-04).

## 10. Glossary terms proposed (owner: product owner; the agent does not edit the glossary)

Warehouse load, warehouse row, reference row, named query, report audience, report, report row, mock seed, answer-key entry (spec "Key Entities"). Code names used here: `WarehouseRow`, `ReferenceRow`, `NamedQueryRequest`, `ReportAudience`, `ReportDefinition`, `ReportRow`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/042-data-warehouse-database-and/spec.md` | changed at plan stage | see the G3 pack |
| `packages/canonical-model/schemas/interaction.schema.json` | F-005 | `206c43ccd212` |
| `packages/canonical-model/schemas/commitment.schema.json` | F-005 | `3c0f2c9ad26b` |
| `packages/canonical-model/schemas/risk.schema.json` | F-005 | `3369156efc30` |
| `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` | F-003 (+ F-019, F-028 additive) | `ff7394d06516` |
| `data/synthetic/config/seed-routing.json` | pack 2.10.0 | `d9c1570eebd7` |
| `connectors/record-store/port.ts` | F-005 | `4b6aa100b2dc` |
| `packages/access-model/visibility.ts` | F-006 | `14fa8ac074c7` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
