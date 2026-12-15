# Port contract — CON-06 `NotesPort` 1.0.0 and CON-07 `WorkbooksPort` 1.0.0

**Ready for review.** The hub-side interface of each connector (CF-01, CF-02, CF-03). Only hub types leave a port;
Graph names stay inside `connectors/onenote-notes/` and `connectors/excel-workbooks/` (`mapping.ts`). Each connector
re-declares `CallContext {identity: {kind: "signed-in", reference}, userToken, requestContext}` (rule
`connectors-are-independent`, as F-017). Every method returns F-002's `ConnectorResult`; failures use only
`SHARED_ERROR_CATEGORIES` (FR-036): `unauthorised`, `forbidden`, `not_found`, `conflict`, `throttled`,
`unavailable`, `timeout`, `bad_data`, `duplicate`. The connector holds no copy of a page, row or workbook between
calls and writes no content to any log (FR-042); one payload-free diagnostic per call.

## Common refusals, before any request (both ports)

1. Mode (`selectConnectorMode`; `live` refused everywhere) and processing location (`*_PROCESSING_LOCATION` must be
   `Australia`, else the connector cannot be built; FR-040).
2. Identity: `identity.kind` must be `signed-in` and `userToken` non-empty and ≤ 8,192 characters, else
   `unauthorised` ("not signed in"; FR-035). There is no service identity path.
3. Input limits (below), else `bad_data` with `fieldName`.
4. Per-user limiter (half the configured limit), else `throttled` with the wait; nothing sent (FR-037).
5. Breaker open → `unavailable`.

Then `retryConnectorCall` (attempt 8,000 ms, budget 30,000 ms, 2 retries, jitter, never sooner than `Retry-After`;
retries only on `timeout`, 429, 502, 503, 504; IA-09), reply validated against the contract file, mapping.

## `NotesPort` (CON-06, `connectors/onenote-notes/port.ts`)

`NOTES_PORT_CAPABILITIES = ["listOwnNotebooks", "listSections", "listPages", "readPage", "health", "capabilities"]`
(FR-020). No create, change, move or delete exists (MS-33).

| Method | Input | Output | Graph (contract `onenote-graph.openapi.yaml`) | Rule |
|---|---|---|---|---|
| `listOwnNotebooks(ctx)` | — | `Notebook[]` | `listNotebooks` (follows `@odata.nextLink`, ≤ 10 pages) | keeps `userRole == "Owner"` only (A-04) |
| `listSections(ctx, notebookRef)` | ref 1 to 512 | `Section[]` | `listNotebooks` (owned check), `listSections` | a notebook not owned → `not_found` (same as missing) |
| `listPages(ctx, sectionRef, cursor?)` | ref 1 to 512; cursor ≤ 512 | `{ pages: PageSummary[], nextCursor? }` | `listPages` with `$expand=parentNotebook` | any page whose `parentNotebook.userRole` is not `Owner` → the whole call `not_found` |
| `readPage(ctx, pageRef)` | ref 1 to 512 | `PageContent` | `getPage` (owned check), then `getPageContent` | not owned → `not_found` with **no content request**; content above `CON06_PAGE_CEILING_BYTES` (4,194,304) → `bad_data` `ruleId: "too_large"`; HTML that does not parse → `bad_data`; text extracted by `mapping.ts` (tags dropped, entities decoded, whitespace folded, ≤ 100,000 characters); `hasImagesOrAttachments` from `img`/`object` tags. Content is returned unchanged in meaning and never acted on (FR-025) |
| `health()` | — | `{ status, mode }` | TLS connect only | |
| `capabilities()` | — | the list above | none | |

Duplicate mode: the same page twice in one listing has the same `pageRef`; the port returns it once (FR-045 sc. 4).

## `WorkbooksPort` (CON-07, `connectors/excel-workbooks/port.ts`)

`WORKBOOKS_PORT_CAPABILITIES = ["readTable", "writeListTable", "health", "capabilities"]` (FR-034, P-05). No
delete of a file, no other user's or drive's path.

| Method | Input | Output | Graph (contract `excel-graph.openapi.yaml`) | Rule |
|---|---|---|---|---|
| `readTable(ctx, path, table, allowedColumns)` | path as the contract `Path`; table name; the columns the caller may read with their classes | `WorkbookTable` | `getItemByPath`, `listTableColumns`, `listTableRows` (500 per page, ≤ 2,000 rows) | a column not in `allowedColumns`, or whose class SYS-022 does not carry, is **not read** (its values never leave the connector; named in the diagnostic, FR-034, FR-040); missing file or table → `not_found`; > 2,000 rows or > 60 columns → `bad_data` `too_large` |
| `writeListTable(ctx, request)` | `{ path, list: { columns: {header, dataClass}[], rows }, about: [item, value][] , replaceExisting }` | `WrittenWorkbook` | `getItemByPath`; if 404, `createWorkbookFile` (conflict fail); `createSession`; per sheet `clearRange`, `writeRange`, `addTable` + `renameTable` when the table is new; `closeSession` | every column's class checked by `filterDataClassFields` against `general`, `general-personal`: any other column is dropped and named (`omittedFieldNames`), never sent (FR-040); every string value starting with `=`, `+`, `-` or `@` is written with a leading `'` so Excel keeps it as text (threat T-04; the round trip of TS-25 removes it again); `replaceExisting: false` and the file exists → `conflict` with nothing written; ≤ 10,000 rows; one session, persisted; a failure part way → the caller is told `outcome_unknown` (the workbook may be part-written; the next refresh rewrites it) |
| `health()` | — | `{ status, mode }` | TLS connect only | |
| `capabilities()` | — | the list above | none | |

`readTable` limit rule: more than 2,000 rows is `bad_data` `too_large` at this port; the BFF maps `bad_data`
`too_large` from this door to HTTP 400, so TS-06 has one expected status (a 2,001-row table answers 400 and creates no
batch).

Duplicate mode: a row index returned twice is passed on once (one migration row results).

Round trip (IT-108, SC-008): `readTable` of a table written by `writeListTable` returns the same rows and values
(strings, numbers, booleans; `null` for empty).

## Settings (per environment, P16)

| Connector | Settings |
|---|---|
| CON-06 | `CON06_MODE`, `CON06_SIMULATED_URL` (`https://127.0.0.1:3449/v1.0`), `CON06_SANDBOX_URL`, `CON06_PROCESSING_LOCATION`, `CON06_REQUEST_LIMIT_PER_SECOND` (test-only), `CON06_SIMULATED_CA_PATH`, `CON06_PAGE_CEILING_BYTES` (may be lowered, never raised) |
| CON-07 | `CON07_MODE`, `CON07_SIMULATED_URL` (`https://127.0.0.1:3450/v1.0`), `CON07_SANDBOX_URL`, `CON07_PROCESSING_LOCATION`, `CON07_REQUEST_LIMIT_PER_SECOND` (test-only), `CON07_SIMULATED_CA_PATH` |

## Gateways (backend)

`services/bff/src/onenote/notes-gateway.ts` and `services/bff/src/exports/workbooks-gateway.ts`, as F-017's
`createMailGateway(connector, tokenFor?)`: `forUser(user, requestId)` builds the call context with the user's own
token; an unknown user gets an empty token and fails closed `unauthorised`. No route lives in a gateway.

## Sources used

As `plan.md` "Sources used".
