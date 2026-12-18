# CON-24 warehouse connector — what it is and how to read it

The approved specification is `specs/042-data-warehouse-database-and/connector-specifications/CON-24.md` (D11). This file says the same in short and points to where each part lives. Version 1.0.0; target SYS-016, the client's data warehouse (generic; no product is named, A7).

## Operations

| Operation | What it does |
|---|---|
| `load` | Applies the row rules, maps and filters the records, checks the size, calls `beforeSend` (the access log), then one `POST /warehouse/loads` with `Idempotency-Key` = `loadId` |
| `readLoadStatus` | `GET /warehouse/loads/{loadId}`: status, row count and checksum, for reconciliation |
| `health` | No request: `blocked` from readiness, otherwise `ok` |
| `capabilities` | Exactly these four names. There is **no** operation that reads rows back (FR-004) |

The connector acts as the signed-in person, with their token for the warehouse's audience. A service identity is refused (`unauthorised`); the identity for work with no user present is not yet decided (OI-03).

## Where each part is

| File | What it holds |
|---|---|
| `port.ts` | `WarehousePort`, `LoadInput`, `LoadSent`, `LoadStatus` |
| `mapping.ts` | The one mapping: the fields and class of each table, the fields never sent, `mapRecord` |
| `data-warehouse-connector.ts` | The refusal order and the two calls |
| `warehouse-client.ts` | The two HTTPS requests (TLS 1.2 or higher) |
| `vendor-errors.ts` | What a status means; the reply's text is never read |
| `settings.ts` | The `CON24_*` variables; live and sandbox are refused |
| `index.ts` | The factory: the only place the mode and the catalogue are read |
| `../shared/export-row-rules.ts` | The row rules of data-model section 3.3 (shared with CON-26) |
| `../shared/wider-backend.ts` | Call context, catalogue record, readiness and identity refusals, reply categories |

## Refusal order (before any request)

1. blocked readiness (`not_allowed`, `OI-01` or `NFR-ARC-02`); 2. identity (`unauthorised`); 3. input against the contract (`bad_data` with `fieldName`); 4. row rules and class filter; more than 5,000 rows is `bad_data` / `LOAD-SIZE`; 5. the limiter and 6. the breaker (T030).

It keeps no row and no reply. A field of a class the catalogue does not approve is dropped and logged by name and class, never by value. Restricted, opinion and prohibited classes are never sent.
