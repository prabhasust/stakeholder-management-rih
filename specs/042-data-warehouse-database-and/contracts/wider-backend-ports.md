# Contract: ports for CON-24, CON-25 and CON-26, and the backend gateways that call them (F-042)

**Version**: 1.0.0 (new public in-process interfaces; CR-F042-02). **Kind**: TypeScript ports (in process), described here before code (P5, IA-02). The data shapes are in `data-model.md`, sections 1 to 9. The names below are the code names, spelled the same in the plan, the data model and the OpenAPI files.

## 1. Common to all three connectors

```ts
// connectors/shared/readiness.ts (new, additive to F-002's shared module)
export const BLOCKED_NO_APPROVED_DATA_CLASS = "blocked: no approved data class (OI-01)";
export const BLOCKED_LOCATION_NOT_RECORDED = "blocked: processing location not recorded in Australia (NFR-ARC-02)";
export const REFUSED_LOAD_TOO_LARGE = "refused: more than 5,000 records in one load (LOAD-SIZE); nothing was sent";
export interface ConnectorReadiness {
  state: "ready" | "blocked";
  ruleId?: "OI-01" | "NFR-ARC-02";   // present when blocked
  reasonText?: string;               // one of the two BLOCKED_ constants
}
export function readinessOf(record: { approvedDataClasses: string[]; processingLocation: string | undefined }): ConnectorReadiness;

// connectors/shared/load-checksum.ts (new): one definition used by CON-24, the gateway and the warehouse mock
export function loadChecksum(rows: ReadonlyArray<{ sourceRecordId: string }>): string; // sha-256 hex (DEC-F042-05)

// Each connector, in its own folder:
interface CallContext {                 // the same shape as F-005's CallContext (connectors/record-store/port.ts)
  identity: { kind: "signed-in"; reference: string };   // "service" is refused: unauthorised, no request sent
  userToken: string;                                    // the person's token for THIS target's audience
  requestContext: RequestContext;                       // F-002; requestIdentifier sent as x-ms-client-request-id
}
interface CallLimits { maxAttempts?: number; timeoutMilliseconds?: number }  // tightens only; aborts at the limit
health(context: CallContext): Promise<ConnectorResult<{ status: "ok" | "unavailable" | "blocked"; mode: ConnectorMode }>>;
capabilities(): ConnectorResult<readonly string[]>;   // exactly the operation names below (US7-7)
readiness(): ConnectorReadiness;                       // read by F-047 (DEC-F042-21)
```

- **`health` makes no request.** The target contracts have no health operation (SIM 5.10 to 5.12). It answers `blocked` from readiness, `unavailable` while the breaker is open, otherwise `ok`. The mocks' `/_srih/` pages are mock control pages, never called by a connector.
- **Breaker**: one failure is counted per operation call, after its retries. The call whose failure opens the breaker carries `ruleId: "BREAKER-OPENED"`; a call refused while it is open is `unavailable` / `BREAKER-OPEN` with no request. A gateway sends `flow.failed` once, when it sees `BREAKER-OPENED`.

**Refusal order, before any request** (the same in every operation):
1. A blocked readiness gives `not_allowed`, with `ruleId` `OI-01` or `NFR-ARC-02`.
2. Identity: a missing token or `kind: "service"` gives `unauthorised`.
3. Input against the contract gives `bad_data`, with `fieldName`.
4. The row rules (`data-model.md` §3.3) and the class filter: drops are logged, and a row left out is named in the result.
5. The per-user limiter: `throttled`, with `retryAfterMilliseconds`.
6. The breaker: `unavailable` / `BREAKER-OPEN`.

Every failure is a `ConnectorFailureResult` whose `category` is in `SharedErrorCategory` (**Observed**, `connectors/shared/types.ts`). The spec's words map to these categories:

| Spec says | Category |
|---|---|
| not signed in | `unauthorised` |
| not allowed | `not_allowed` (the hub's refusal), `forbidden` (the target's 403) |
| not found | `not_found` |
| conflict | `conflict` |
| throttled | `throttled` |
| unavailable | `unavailable` |
| timed out | `timeout` |
| bad data | `bad_data` |
| duplicate | `duplicate` |

**Dropped-field log** (FR-012, SC-013). For each field not sent, the connector writes a `DroppedFieldLogEntry {fieldName, dataClass, recordId, requestIdentifier}` through its `onDroppedField` callback. A record left out whole is logged with `fieldName: "(record)"` (`dataClass` `restricted` for `restricted_record` and `ring_fenced_scope`, `opinion` for `opinion_value` and `opinion_unreadable`); for `opinion_value` there is also one entry per opinion field that holds a value. The entry never holds a value. The payload-free diagnostic (F-002) carries `omittedFieldNames` only.

## 2. `WarehousePort` (CON-24, `connectors/data-warehouse/port.ts`)

```ts
export const WAREHOUSE_OPERATIONS = ["load", "readLoadStatus", "health", "capabilities"] as const;
load(context: CallContext, request: LoadInput, limits?: CallLimits): Promise<ConnectorResult<LoadSent>>;
readLoadStatus(context: CallContext, loadId: string, limits?: CallLimits): Promise<ConnectorResult<LoadStatus>>;
```

- `LoadInput = { loadId, loadTime, records: ExportRecord[], rules: ExportRowRules, beforeSend }` (`data-model.md` §3.1).
- The connector:
  1. applies the row rules of §3.3 and names each record left out in `refusedRows`;
  2. maps each remaining record to a `WarehouseRow` (`mapping.ts`);
  3. drops every field whose canonical `x-data-class` is not in the approved list, and always drops `restricted`, `opinion` and `prohibited` fields;
  4. refuses more than 5,000 rows (`bad_data` / `LOAD-SIZE`);
  5. with no row left, returns `sentRowCount: 0` and makes no request;
  6. computes `loadChecksum`, calls `beforeSend` (`false` gives `log_unavailable`, nothing sent);
  7. sends `POST /warehouse/loads` with `Idempotency-Key = loadId`.
- It offers **no** read-back operation (FR-004).
- `readLoadStatus` sends `GET /warehouse/loads/{loadId}`. Malformed replies give `bad_data`.

## 3. `ReferenceDatabasePort` (CON-25, `connectors/reference-database/port.ts`)

```ts
export const REFERENCE_DATABASE_OPERATIONS = ["readReferencePage", "runNamedQuery", "health", "capabilities"] as const;
readReferencePage(context: CallContext, request: { table: "projects" | "sites"; after?: string }, limits?: CallLimits): Promise<ConnectorResult<ReferencePage>>;
runNamedQuery(context: CallContext, request: NamedQueryRequest, limits?: CallLimits): Promise<ConnectorResult<ReferencePage>>;
```

- `NamedQueryRequest` is one of `{ name: "sites-for-project"; parameters: { projectId: string }; after?: string }` or `{ name: "projects-by-storyline"; parameters: { storyline: "C" | "D"; includeRetired: boolean }; after?: string }`. It is checked against `NAMED_QUERIES` in `named-queries.ts`, the connector's one list. An unknown name, an extra property or a wrong kind gives `bad_data` with `fieldName`, and no request is sent (FR-006).
- **No write operation.** The port has no method that sends anything other than a `GET` or a named-query `POST`.
- The backend path passes `{ maxAttempts: 1, timeoutMilliseconds: 1000 }` (P-05).
- A `cursor_unknown` reply gives `bad_data` with `ruleId: "CURSOR-UNKNOWN"`.

## 4. `ReportingPort` (CON-26, `connectors/reporting-tool/port.ts`)

```ts
export const REPORTING_OPERATIONS = ["pushRows", "readReportStatus", "health", "capabilities"] as const;
pushRows(context: CallContext, request: PushInput, limits?: CallLimits): Promise<ConnectorResult<PushSent>>;
readReportStatus(context: CallContext, reportId: string, limits?: CallLimits): Promise<ConnectorResult<ReportStatus>>;
```

- `PushInput = { datasetId, pushId, records: ExportRecord[], rules: ExportRowRules, beforeSend }`. Row rules, mapping and filtering work as for CON-24; a record that is not a commitment or a risk is left out (`unsupported_table`). The connector holds **no** audience or access rule (CF-04, FR-009).
- **A push replaces the dataset with exactly the rows given, including none.** With no row left, the request is still sent (it empties the dataset). More than 5,000 rows is refused.
- It returns `PushSent { datasetId, pushId, sentRowCount, refusedRows }`.
- A malformed reply to either operation gives `bad_data`. Nothing from the reply is returned (FR-011).

## 5. Backend gateways (in process; no HTTP route for loads and pushes)

```ts
// services/bff/src/access/access-exports.ts (new; F-006's access path, CR-F042-03)
readChangesForExport(request: AccessRequest, table: TableName, changeToken?: string): Promise<ConnectorResult<ExportRead>>;
readSnapshotForExport(request: AccessRequest, table: TableName, audience: ReportAudience): Promise<ConnectorResult<ExportRead>>;
  // audience only fills notExportableInAudienceCount (PF3, N2); it removes no record itself
logExport(request: AccessRequest, table: TableName, rows: StoredRecord[], totalRows: number,
  refusedRest?: Receipt): Promise<boolean>;   // false: the log could not be written (never held; data-model §2)

// services/bff/src/exports/warehouse-load-gateway.ts
createWarehouseLoadGateway(parts: { access: AccessControlledRecordsDependencies; warehouse: WarehousePort;
  sendSecurityEvent: (e: SecurityEventInput) => Promise<void>; log?: GatewayLog; clock?: () => Date })
  .forUser(user: GatewayUser, requestIdentifier: string)
  .runLoad(input: { loadId: string; changePoint?: ChangePoint }): Promise<ConnectorResult<LoadOutcome>>;

// services/bff/src/exports/report-push-gateway.ts
createReportPushGateway(parts: { access: AccessControlledRecordsDependencies; reporting: ReportingPort;
  audiences: ReportAudiences; sendSecurityEvent; log? })
  .forUser(user, requestIdentifier)
  .pushReport(input: { reportId: string; pushId: string }): Promise<ConnectorResult<PushOutcome>>;
  // also .readReportStatus(reportId)

// services/bff/src/reference-data/reference-data-gateway.ts (called by api/reference-data.ts)
createReferenceDataGateway(parts: { database: ReferenceDatabasePort; settingsRead: SettingsRead;
  accessLog: AccessLog; sendSecurityEvent; log? })
  .forUser(user, requestIdentifier)
  .readPage(table, after?): Promise<ReferenceAnswer>;
  .runQuery(request: NamedQueryRequest): Promise<ReferenceAnswer>;
```

- `GatewayUser` is F-007's shape (`services/bff/src/documents/documents-gateway.ts`): `token` is the person's token for the target, `recordsToken` the record store token, `confirmedGroups` the groups the access decision uses. A missing `recordsToken` gives `unauthorised`; the target token is never used for the record store.
- **Where the started system gets the tokens** (`scripts/simulated-wider-backend-services.ts`, simulated mode only): `recordsToken` from F-006's `access.storeTokenFor(claims)`; the target token from `warehouseTokenFor`, `databaseTokenFor` or `reportingTokenFor(claims)`, a JWT signed with the identity mock's run keys for that target's audience (`mocks/shared/person-token.ts`, new). The hub sign-in token is never passed to a target. Any other mode gives no services, so the route answers `not_available` and the gateways cannot be built (fail closed). Sandbox needs F-004's on-behalf-of exchange (not built; not needed here).
- **Load** (sequence S1 in `docs/architecture/architecture.md` §32):
  1. Check readiness. If blocked, return `not_allowed`, nothing read.
  2. Role step for `export` (F-006). A refusal is logged and returned.
  3. For `interaction`, `commitment` and `risk`: `readChangesForExport` (`data-model.md` §2). A read failure ends the load; nothing is sent. If no table gives an exportable record and at least one was refused by the export right, return the refusal.
  4. Call `warehouse.load` with `rules` from the settings and the requester's hidden fields, and with `beforeSend` calling `logExport` per table with the load's total row count. A log that cannot be written stops the load before any request.
  5. If rows were sent, call `warehouse.readLoadStatus` and reconcile. A failed status read fails the load (never reported as done) and sends `flow.failed` (`step=reconcile`).
  6. Write the `warehouse.load.reconciliation` log line; send `flow.failed` on `reconciliation_failed` or `BREAKER-OPENED`.

  It returns `LoadOutcome`.
- **Push** (S3):
  1. Check readiness; look up the report (unknown `reportId` gives `not_found`).
  2. May the requester see the whole audience, with a role that grants `export`? If not: log the refusal, return `not_allowed` / `AUDIENCE-ACCESS`, no call (US3-7).
  3. `readSnapshotForExport` for the report's tables. A failed page ends the push; nothing is sent.
  4. Keep the records in the audience. Add `notExportableInAudienceCount` over the report's tables. **If it is above 0** (the export right removes any record inside the audience, whether it leaves some or none), log one refusal, return `not_allowed` / `EXPORT-PARTIAL`, and make **no call**: the report keeps its last full load (PF3, N2). A narrower export right never replaces the report.
  5. Call `reporting.pushRows` with the snapshot, **even when it is empty**, with `beforeSend` calling `logExport` (an empty push writes an entry with count 0).

  On `bad_data` or `BREAKER-OPENED`, send `flow.failed`.
- **Reference read** (S2): readiness; a caller with no hub role is refused 403; CON-25 with `{ maxAttempts: 1, timeoutMilliseconds: 1000 }`; then `canSee` for each row (rows that fail are dropped silently); then, if rows in a ring-fenced scope remain, one access log entry before the reply (`data-model.md` §9.1).
  - A timeout, `unavailable`, `throttled`, `unauthorised` or `forbidden` gives `not_available` / `database_unavailable`.
  - `bad_data` gives `not_available` / `database_bad_data`.
  - `CURSOR-UNKNOWN` gives `incomplete`, with no rows.
  - Blocked gives `not_available` / `blocked_no_approved_data_class` (or `blocked_location_not_recorded`) with the exact text.
- No gateway keeps rows, caches or queues (FR-004, FR-008). Logs carry ids, counts and categories only.

## 6. Versioning

All three ports and the gateways are version 1.0.0. Adding an optional field is not breaking. A change to an operation, or removing a field, needs a new major version and a change request (IA-14, API-10).
