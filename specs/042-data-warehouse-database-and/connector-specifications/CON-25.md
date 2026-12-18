# Connector specification (D11): CON-25 reference database connector

Copied to `connectors/reference-database/SPEC.md` at implement. **Status**: Proposal for G3.

## 1. Identity

| Field | Value |
|---|---|
| Connector name | Reference database connector (`connectors/reference-database/`) |
| Connector ID | `CON-25` |
| Target system | `SYS-025` Database, read-only (a generic stand-in; SIM A7) |
| Wave | 3 |
| Mock service | `mocks/reference-database/` (`mock-specifications/database-mock.md`) |
| Acts as | **The signed-in user whose page asks for the data** (FR-007b, Q7; SIM-CON-06, NFR-SEC-A11). No service identity is added. The identity for work with no user present is **not yet decided: OI-03**. SIM §3.2 lists CON-25 as "The service", which conflicts with SIM-CON-06 while a user is present |
| Owner | Tech lead (build); architect (catalogue entry) |
| Requirement IDs served | FR-005 to FR-008, FR-007a, FR-007b, FR-012 to FR-022 |
| Live in release | none |
| Approvals for the target | None. Live is out of scope |

## 2. Pattern and port

- **Pattern**: BFF + connector (catalogue `pattern: "bff + connector"`). IA-01 rows: "warehouse, database or reporting tool" and "hub access rules applied". There is no direct call (FR-022).
- **Port**: `ReferenceDatabasePort` (`contracts/wider-backend-ports.md` §3).
- **Called by**: `services/bff/src/reference-data/reference-data-gateway.ts`, behind the routes in `contracts/reference-data-bff.openapi.yaml`.

## 3. Operations

| Operation | Direction | Target endpoint | Sync or async | Idempotent? |
|---|---|---|---|---|
| `readReferencePage` | read | `GET /db/reference/{table}?after=` | sync (a user is waiting; IA-07) | Yes |
| `runNamedQuery` | read | `POST /db/queries/{name}` (parameters only) | sync | Yes (read only) |
| `health`, `capabilities` | n/a | **No request**: from readiness and the breaker | sync | Yes |

There is no write operation (FR-005).

## 4. Authentication and permissions

| Identity used | Type | Permission or scope | Register entry |
|---|---|---|---|
| Signed-in user | Delegated (simulated: identity-mock JWT with audience `urn:srih:mock:database`, from the started system's `databaseTokenFor`; the hub sign-in token is refused; no on-behalf-of exchange yet, R-05) | Read on the reference tables, named when a product is named | Not applicable |

## 5. Data

| Canonical field | Data class | Read? | Reason |
|---|---|---|---|
| All `ReferenceRow` fields | general (spec Assumption) | Only if `general` is approved | IA-16 |

- **Catalogue classes**: none, so the connector is `blocked`/`OI-01`. The backend answers `not_available` with the OI-01 text. Tests use `["general"]` (A-04).
- **Processing location**: not recorded (P-01).

## 6. Limits and behaviour

| Item | Value | Source |
|---|---|---|
| Rate limit | Simulated: 1,000 a second (500 a user). T-RATE-01 uses 4 a minute. Outside simulated mode a limit must be given | P-03 |
| Time-out | **Backend path**: `CallLimits {maxAttempts: 1, timeoutMilliseconds: 1000}`, aborted at the limit (P-05; FR-007). Other callers: 8,000 ms an attempt and 30,000 ms a call (FR-014) | DEC-F042-08 |
| Retries and back-off | None on the backend path. Otherwise 2, 500 ms doubling, Retry-After honoured | IA-09 |
| Circuit breaker | 5 failures, open 30,000 ms | IA-10 |
| Page size | 50 (set by the mock) | DEC-F042-11 |
| Freshness | Every read goes to the database. No cache (FR-008, IA-12) | SIM 5.11 |

## 7. Errors

| Vendor response | Taxonomy | What the hub does |
|---|---|---|
| 400 `cursor_unknown` | `bad_data` (`ruleId: CURSOR-UNKNOWN`) | Backend answers `incomplete` |
| 400 other | `bad_data` | Backend answers `not_available` (`database_bad_data`); the connector refuses bad input before the call |
| 401 | `unauthorised` | `not_available` |
| 403 | `forbidden` | `not_available` |
| 429 | `throttled` | Backend: `not_available`. Others: wait and retry |
| 503 | `unavailable` | `not_available`; breaker |
| No reply in the limit | `timeout` | `not_available` (`database_unavailable`) |
| Malformed or undeclared properties | `bad_data` | Nothing passed on |
| Duplicate row on a page | (none) | The repeat is dropped by `rowId` |

## 8. Modes

| Mode | Address | Data | Available? |
|---|---|---|---|
| simulated | `CON25_ADDRESS` = `https://127.0.0.1:3449` | synthetic | Yes (blocked by OI-01 except in tests) |
| sandbox | — | — | No sandbox exists; refused |
| live | `CON25_ADDRESS` | real | Refused |

## 9. Tests

| Test | Simulated | Sandbox |
|---|---|---|
| Contract (parity) | T-CTR-01 | None exists |
| Fault: down / slow / throttled / bad data / duplicate | T-FLT-01 to 05, T-DB-04 | — |
| Classification filter | T-DCF-01 | — |
| No item lost on failure | T-DB-12 (no partial list shown as complete) | — |
| One request identifier reaches the target's log | T-RID-01 | — |

## 10. What the simulation cannot prove

A real database's query interface, paging and cursor lifetime, and its real latency are not proven. Nor is whether it applies the user's own permissions (the mock's DB-01 is a copy, CF-21), its processing location, or its throttling. The backend's own filter (FR-007a) is what this feature proves. Real-service evidence comes when a product is named (NFR-INT-11).

## 11. Operations

- **Down or slow**: pages show reference data as "not available" and the rest of the page loads.
- **Breaker open**: `flow.failed` (`flowId=reference-read`).
- **Replay**: there is nothing to replay, because reads are not kept.

## 12. Certification checklist

As CON-24 §12. In addition: the named queries are reviewed against the real schema, and parameters are bound, never concatenated (DS-07).

Certified by: ____  Date: ____
