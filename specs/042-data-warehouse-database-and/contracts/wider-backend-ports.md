# Contract: ports for CON-24, CON-25 and CON-26, and the backend gateways that call them (F-042)

**Version**: 1.0.0 (new public in-process interfaces; CR-F042-02). **Kind**: TypeScript ports (in process), described here before code (P5, IA-02). The data shapes are in `data-model.md`, sections 2 to 7. The names below are the code names, spelled the same in the plan, the data model and the OpenAPI files.

## 1. Common to all three connectors

```ts
// connectors/shared/readiness.ts (new, additive to F-002's shared module)
export const BLOCKED_NO_APPROVED_DATA_CLASS = "blocked: no approved data class (OI-01)";
export const BLOCKED_LOCATION_NOT_RECORDED = "blocked: processing location not recorded in Australia (NFR-ARC-02)";
export interface ConnectorReadiness {
  state: "ready" | "blocked";
  ruleId?: "OI-01" | "NFR-ARC-02";   // present when blocked
  reasonText?: string;               // one of the two constants above
}
export function readinessOf(record: { approvedDataClasses: string[]; processingLocation: string | undefined }): ConnectorReadiness;

// connectors/shared/load-checksum.ts (new): one definition used by CON-24, the gateway and the warehouse mock
export function loadChecksum(rows: ReadonlyArray<{ sourceRecordId: string }>): string; // sha-256 hex (DEC-F042-05)

// Each connector, in its own folder:
interface CallContext {                 // the same shape as F-005's CallContext (connectors/record-store/port.ts)
  identity: { kind: "signed-in"; reference: string };   // "service" is refused: unauthorised, no request sent
  userToken: string;                                    // the signed-in person's identity-mock token
  requestContext: RequestContext;                       // F-002; requestIdentifier sent as x-ms-client-request-id
}
health(context: CallContext): Promise<ConnectorResult<{ status: "ok" | "unavailable" | "blocked"; mode: ConnectorMode }>>;
capabilities(): ConnectorResult<readonly string[]>;   // exactly the operation names below (US7-7)
readiness(): ConnectorReadiness;                       // read by F-047 (DEC-F042-21)
```

**Refusal order, before any request** (the same in every operation):
1. A blocked readiness gives `not_allowed`, with `ruleId` `OI-01` or `NFR-ARC-02`.
2. Identity: a missing token or `kind: "service"` gives `unauthorised`.
3. Input against the contract gives `bad_data`, with `fieldName`.
4. The class filter: drops are logged, and a row-level refusal is named in the result.
5. The per-user limiter: `throttled`, with `retryAfterMilliseconds`.
6. The breaker: `unavailable`.

Every failure is a `ConnectorFailureResult` whose `category` is in `SharedErrorCategory` (**Observed**, `connectors/shared/types.ts`). The spec's words map to these categories:

| Spec says | Category |
|---|---|
| not signed in | `unauthorised` |
| not allowed | `not_allowed` |
| not found | `not_found` |
| conflict | `conflict` |
| throttled | `throttled` |
| unavailable | `unavailable` |
| timed out | `timeout` |
| bad data | `bad_data` |
| duplicate | `duplicate` |

**Dropped-field log** (FR-012, SC-013). For each field not sent, the connector writes a `DroppedFieldLogEntry {fieldName, dataClass, recordId, requestIdentifier}` through its `onDroppedField` callback. A whole restricted record is logged once, with `fieldName: "(record)"` and `dataClass: "restricted"`. The entry never holds a value. The payload-free diagnostic (F-002) carries `omittedFieldNames` only.

## 2. `WarehousePort` (CON-24, `connectors/data-warehouse/port.ts`)

```ts
export const WAREHOUSE_OPERATIONS = ["load", "readLoadStatus", "health", "capabilities"] as const;
load(context: CallContext, request: LoadInput): Promise<ConnectorResult<LoadSent>>;
readLoadStatus(context: CallContext, loadId: string): Promise<ConnectorResult<LoadStatus>>;
```

- `LoadInput = { loadId, loadTime, records: ExportRecord[] }`. `ExportRecord = { table: "interaction" | "commitment" | "risk"; record: StoredRecord }`, which is F-005's canonical record.
- The connector:
  1. maps each record to a `WarehouseRow` (`mapping.ts`);
  2. refuses a row with no scope or no sensitivity (`missing_scope`, `missing_sensitivity`);
  3. refuses a `restricted` record (`restricted_record`, logged);
  4. drops every field whose canonical `x-data-class` is not in the approved list, and always drops `restricted`, `opinion` and `prohibited` fields;
  5. computes `loadChecksum` over the rows it will send;
  6. sends `POST /warehouse/loads` with `Idempotency-Key = loadId`.

  It returns `LoadSent { loadId, sentRowCount, sentChecksum, refusedRows: RefusedRow[] }`.
- It offers **no** read-back operation (FR-004).
- `readLoadStatus` sends `GET /warehouse/loads/{loadId}`. Malformed replies give `bad_data`.

## 3. `ReferenceDatabasePort` (CON-25, `connectors/reference-database/port.ts`)

```ts
export const REFERENCE_DATABASE_OPERATIONS = ["readReferencePage", "runNamedQuery", "health", "capabilities"] as const;
readReferencePage(context: CallContext, request: { table: "projects" | "sites"; after?: string }): Promise<ConnectorResult<ReferencePage>>;
runNamedQuery(context: CallContext, request: NamedQueryRequest): Promise<ConnectorResult<ReferencePage>>;
```

- `NamedQueryRequest` is one of `{ name: "sites-for-project"; parameters: { projectId: string }; after?: string }` or `{ name: "projects-by-storyline"; parameters: { storyline: "C" | "D"; includeRetired: boolean }; after?: string }`. It is checked against `NAMED_QUERIES` in `named-queries.ts`, the connector's one list. An unknown name, an extra property or a wrong kind gives `bad_data` with `fieldName`, and no request is sent (FR-006).
- **No write operation.** The port has no method that sends anything other than a `GET` or a named-query `POST`.
- A `cursor_unknown` reply from the mock gives `bad_data` with `ruleId: "CURSOR-UNKNOWN"`.

## 4. `ReportingPort` (CON-26, `connectors/reporting-tool/port.ts`)

```ts
export const REPORTING_OPERATIONS = ["pushRows", "readReportStatus", "health", "capabilities"] as const;
pushRows(context: CallContext, request: { datasetId: string; pushId: string; records: ExportRecord[] }): Promise<ConnectorResult<PushSent>>;
readReportStatus(context: CallContext, reportId: string): Promise<ConnectorResult<ReportStatus>>;
```

- `ExportRecord.table` is `"commitment" | "risk"` here. Mapping and filtering work as for CON-24. The connector holds **no** audience or access rule (CF-04, FR-009).
- It returns `PushSent { datasetId, pushId, sentRowCount, refusedRows }`.
- A malformed reply to either operation gives `bad_data`. Nothing from the reply is returned (FR-011).

## 5. Backend gateways (in process; no HTTP route for loads and pushes)

```ts
// services/bff/src/exports/warehouse-load-gateway.ts
createWarehouseLoadGateway(parts: { records: RecordStorePort; warehouse: WarehousePort; settingsRead: SettingsRead;
  sendSecurityEvent: (e: SecurityEventInput) => Promise<void>; log?: GatewayLog; clock?: () => Date })
  .forUser(user: GatewayUser, requestIdentifier: string)
  .runLoad(input: { loadId: string; changePoint?: ChangePoint }): Promise<ConnectorResult<LoadOutcome>>;

// services/bff/src/exports/report-push-gateway.ts
createReportPushGateway(parts: { records: RecordStorePort; reporting: ReportingPort; audiences: ReportAudiences; settingsRead: SettingsRead;
  sendSecurityEvent; log? })
  .forUser(user, requestIdentifier)
  .pushReport(input: { reportId: string; pushId: string; changePoint?: ChangePoint }): Promise<ConnectorResult<PushOutcome>>;
  // also .readReportStatus(reportId)

// services/bff/src/reference-data/reference-data-gateway.ts (called by api/reference-data.ts)
createReferenceDataGateway(parts: { database: ReferenceDatabasePort; settingsRead: SettingsRead; sendSecurityEvent; log? })
  .forUser(user, requestIdentifier)
  .readPage(table, after?): Promise<ReferenceAnswer>;
  .runQuery(request: NamedQueryRequest): Promise<ReferenceAnswer>;
```

- `GatewayUser` is F-007's shape (`services/bff/src/documents/documents-gateway.ts`). `UserAccess` comes from F-006's `accessOf(groups, settingsRead, hubUserId)`.
- **Load** (sequence S1 in `docs/architecture/architecture.md` §15):
  1. Check readiness. If blocked, return `not_allowed` with nothing read.
  2. Read changes with `records.listChangesSince` for `interaction`, `commitment` and `risk`, as the user.
  3. Keep only records where `canSee(userAccess, scope, sensitivity)` is true.
  4. Call `warehouse.load`.
  5. Call `warehouse.readLoadStatus` and reconcile.
  6. Log the reconciliation diagnostic, and send `flow.failed` if the reconciliation failed.

  It returns `LoadOutcome { loadId, sentRowCount, sentChecksum, refusedRows, reconciliation, nextChangePoint }`.
- **Push** (S3):
  1. Check readiness.
  2. Look up the audience (an unknown `reportId` gives `not_found`).
  3. Read changes for the report's tables, as the user.
  4. Keep only records the audience and the requester may both see.
  5. If no record is left, make no call and return `sentRowCount: 0`.
  6. Call `reporting.pushRows`.

  On `bad_data`, send `flow.failed`.
- **Reference read** (S2): readiness; then CON-25 under `withTimeout(…, 1000)` with no retry; then `canSee` for each row. Rows that fail are dropped silently, so the user cannot tell they exist. The answer is `ReferenceAnswer`.
  - A timeout, `unavailable` or `throttled` gives `not_available` with code `database_unavailable`.
  - `bad_data` gives `not_available` with code `database_bad_data`.
  - A `CURSOR-UNKNOWN` reply gives `incomplete`.
  - Blocked gives `not_available` with code `blocked_no_approved_data_class` and the exact text.
- No gateway keeps rows, caches or queues (FR-004, FR-008). Logs carry ids, counts and categories only.

## 6. Versioning

All three ports and both gateways are version 1.0.0. Adding an optional field is not breaking. A change to an operation, or removing a field, needs a new major version and a change request (IA-14, API-10).
