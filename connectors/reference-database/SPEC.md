# CON-25 reference database connector — what it is and how to read it

The approved specification is `specs/042-data-warehouse-database-and/connector-specifications/CON-25.md` (D11). This file says the same in short and points to where each part lives. Version 1.0.0; target SYS-025, the client's reference database (generic; no product is named, A7).

## Operations

| Operation | What it does |
|---|---|
| `readReferencePage` | `GET /db/reference/{table}?after=`: one page (at most 50 rows) of `projects` or `sites` |
| `runNamedQuery` | `POST /db/queries/{name}`: one of the queries in `named-queries.ts`, with its declared parameters only |
| `health` | No request: `blocked` from readiness, otherwise `ok` |
| `capabilities` | Exactly these four names. There is **no** write operation (FR-005) |

The connector acts as the signed-in person, with their token for the database's audience. A service identity is refused (`unauthorised`). It holds no access rule: the backend decides which rows a person may see (FR-007).

## Where each part is

| File | What it holds |
|---|---|
| `port.ts` | `ReferenceDatabasePort`, `ReferenceRow`, `ReferencePage` |
| `named-queries.ts` | `NAMED_QUERIES`, the one list; `problemWithQuery`; the wire body |
| `reference-database-connector.ts` | The refusal order and the two calls |
| `database-client.ts` | The two HTTPS requests (TLS 1.2 or higher); only `GET` and the query `POST` |
| `vendor-errors.ts` | What a status means; only the Problem type of a 400 is read, to find `CURSOR-UNKNOWN` |
| `settings.ts` | The `CON25_*` variables; live and sandbox are refused |
| `index.ts` | The factory: the only place the mode and the catalogue are read |
| `../shared/wider-backend.ts` | Call context, catalogue record, readiness and identity refusals, reply categories |

## Refusal order (before any request)

1. blocked readiness (`not_allowed`, `OI-01` or `NFR-ARC-02`); 2. identity (`unauthorised`); 3. input against the contract and the query list (`bad_data` with `fieldName`; free text, an unknown name or an undeclared parameter never reaches the target); 4. no row rules apply (every reference field is general); 5. the limiter and 6. the breaker (T030).

A reply is checked against the contract's `ReferencePage`; one that does not fit is `bad_data` and none of it is returned. A row repeated on a page is dropped by `rowId`. A 400 whose Problem type is `cursor_unknown` is `bad_data` with rule `CURSOR-UNKNOWN`. It keeps no row and no reply.
