# CR-F013-01 — Record store port: sort, and search inside one table over chosen fields

**Needs input.** Change request on F-005's merged artifacts, raised by F-013 at the plan stage (FR-012, FR-031,
G2 decision "the plan shows that F-005's searchRecords supports a one-table, chosen-fields search or raises a change
request on F-005"). Decision **DEC-F013-04**; owner: architect (F-005 owner role, WVR-001); decided by G3. Approving
G3 approves this change request. Additive only: every existing caller and test keeps working.

## Why

| Need (F-013) | What F-005 provides today (Observed in this branch) | Gap |
|---|---|---|
| Sort a list by a column across pages (FR-010) | `ListQuery` has `where`, `hasRole`, `fields`, `includeArchived`, `pageSize`, `cursor`; no order. The records mock lists `$orderby` as left out (`mocks/record-store/description.ts`) | No sort |
| Search one list's table over its searchable fields and show that list's columns (FR-012) | `searchRecords(keyword, { top, cursor, count })` searches every business table, returns `{ table, id, display }` | No table choice; no fields per hit |

Sorting or filtering in the backend over one store page is wrong across pages; reading every row is unbounded
(FR-008). So the store must sort and scope the search.

## Change

| Artifact (F-005) | Change |
|---|---|
| `connectors/record-store/port.ts` `ListQuery` | add `orderBy?: { field: string; direction: "asc" \| "desc" }` — one canonical field; the connector always adds the primary id ascending as the tie-breaker so no record appears twice across pages |
| `connectors/record-store/port.ts` `SearchOptions` | add `tables?: TableName[]` (1 table in F-013's use; at most 5) and `fields?: string[]` (1 to 60 canonical fields) |
| `connectors/record-store/port.ts` `SearchHit` | add `fields?: RecordFields` (present only when `fields` was asked; secured fields `null` as for `readRecord`) |
| `record-store-port.md` operations table | the two rows gain the new inputs and limits; `cursor` limits unchanged (list: as today; search: 0 to 10,000) |
| `record-store-connector.ts` | `listRecords`: `$orderby=<column> <dir>,<idcolumn> asc` when `orderBy` is set; `searchRecords`: `entities` from `tables` with each entity's `selectColumns` from `fields` |
| `record-store-webapi.openapi.yaml` (copied interface) | `listRecords` gains `$orderby` (pattern: one column and direction, then the id column ascending); `searchRecords` request `entities[]` items gain `selectColumns` |
| `mocks/record-store/odata-query.ts`, `search.ts`, `lookups.ts`, `description.ts` | support exactly the forms above; refuse any other `$orderby` (400, as for unsupported OData today); RS-10 unchanged: hidden columns are never searched and read `null`; a sort on a column hidden from the caller is refused 400 (else the order would tell the value) |
| F-006 `access-reads.ts` | no logic change: `listRecords` already passes `query` through, `searchRecords` passes `options`; the second check and logging stay as they are |

## Vendor facts to confirm (OI-F013-01)

Dataverse Web API `$orderby` with paging, and Dataverse search v2 per-entity `selectColumns`, are copied from the
vendor's public documentation as F-005 did (DEC-F005-15, "[Confirm]"). A person confirms them before sandbox mode.
Until then the mock's form is the proposed shape for simulated mode only.

## Tests (in F-013's tasks, test first)

- Connector: `orderBy` sends the expected `$orderby`; two pages in a sorted list hold no record twice; a sort on a
  hidden column is refused `bad_data` naming the field.
- Mock: sorted pages match a sort of the seed; `entities` with one table returns only that table; `selectColumns`
  returns only those columns, hidden ones `null`; any other `$orderby` is 400.
- Port parity: existing F-005 suites pass unchanged (no caller uses the new fields).

## Rollback

Revert the commits of this CR; no stored data changes. F-013's sort and list search then stop working, nothing else.
