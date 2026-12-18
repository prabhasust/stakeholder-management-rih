# CON-26 reporting tool connector — what it is and how to read it

The approved specification is `specs/042-data-warehouse-database-and/connector-specifications/CON-26.md` (D11). This file says the same in short and points to where each part lives. Version 1.0.0; target SYS-026, a reporting tool other than Power BI (generic; no product is named, SIM A10).

## Operations

| Operation | What it does |
|---|---|
| `pushRows` | Applies the row rules, maps and filters the records, checks the size (at most 5,000 rows; an empty snapshot is sent and empties the dataset), calls `beforeSend` (the access log), then one `POST /reporting/datasets/{datasetId}/rows`. Each push replaces the dataset |
| `readReportStatus` | `GET /reporting/reports/{reportId}`: status and row count, for reconciliation |
| `health` | No request: `blocked` from readiness, `unavailable` while the breaker is open, otherwise `ok` |
| `capabilities` | Exactly these four names. There is **no** operation that reads rows back |

The connector acts as the signed-in person, with their token for the reporting tool's audience. A service identity is refused (`unauthorised`); the identity for work with no user present is not yet decided (OI-03). The audience rule is **not** here: the report-push gateway applies it first (`services/bff/src/exports/report-push-gateway.ts`).

## Where each part is

| File | What it holds |
|---|---|
| `port.ts` | `ReportingPort`, the push input, the receipt and the status |
| `mapping.ts` | The one mapping: the fields and class of each report table (commitment, risk), the fields never sent, `mapRecord` |
| `reporting-tool-connector.ts` | The refusal order and the two calls |
| `reporting-client.ts` | The two HTTPS requests (TLS 1.2 or higher) |
| `vendor-errors.ts` | What a status means; the reply's text is never read |
| `settings.ts` | The `CON26_*` variables. Simulated; sandbox only while `CON26_SANDBOX_SYSTEM` names a vendor test system and a request limit is set; live is always refused |
| `index.ts` | The factory: the only place the mode and the catalogue are read |
| `../shared/export-row-rules.ts` | The row rules of data-model section 3.3 (shared with CON-24) |
| `../shared/wider-guard.ts` | The per-user limiter, retries and the breaker (DEC-F042-08) |
| `../shared/wider-backend.ts` | Call context, catalogue record, readiness and identity refusals, reply categories |

## Refusal order (before any request)

1. blocked readiness (`not_allowed`, `OI-01` or `NFR-ARC-02`); 2. identity (`unauthorised`); 3. input against the contract (`bad_data` with `fieldName`); 4. row rules and class filter; more than 5,000 rows is `bad_data` / `LOAD-SIZE`; 5. the limiter (`throttled`); 6. the breaker (`unavailable`, `BREAKER-OPEN`).

It keeps no row and no reply. A field of a class the catalogue does not approve is dropped and logged by name and class, never by value. Restricted, opinion and prohibited classes are never sent. `catalogueRecordForTest` is accepted only in simulated mode and only from `tests/` (T-BLK-03).
