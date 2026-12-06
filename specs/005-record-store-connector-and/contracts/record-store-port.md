# Contract: Record store port (CON-08), the interface hub code calls

**Status**: Ready for review (G3). This is an in-process TypeScript interface, not an HTTP interface, so it is written here rather than in OpenAPI (API-01 covers HTTP and messages). It is implemented in `connectors/record-store/port.ts` exactly as below. Canonical types come from `packages/canonical-model/` (data-model.md).

**Source**: FR-001 to FR-005, FR-012, FR-043; SIM-CON-04; CF-01, CF-02, CF-08.

## Caller context (every operation)

| Field | Type | Rule |
|---|---|---|
| `identity` | `ConnectorIdentity` (F-002) with `kind: "signed-in"` | Required. `kind: "service"` is refused with `forbidden` before any call (FR-001, CF-06). F-005 has no call with no user present (**Decision** CHK014 option A) |
| `userToken` | string | The signed-in user's delegated token (a mock token in simulated mode). Never logged |
| `requestContext` | `RequestContext` (F-002) | The request identifier from the web app, carried unchanged to the target as `x-ms-client-request-id` (FR-012) |

## Operations

Every operation returns `ConnectorResult<T>` from F-002 (`connectors/shared/result.ts`). No operation throws for an expected failure.

| Operation | Input (limits) | Success value | Failures it can return | Target call (contract `operationId`) |
|---|---|---|---|---|
| `health()` | — | `{ status: "ok" \| "unavailable", mode }` | — | none in simulated mode beyond a `readRecord` of a fixed reference row |
| `capabilities()` | — | the operation names in this table | — | none |
| `createRecord(table, fields)` | `table`: one of the 25 tables; `fields`: canonical fields of that table, sizes as the contract | `{ id, version }` | `bad_data` (field named), `forbidden`, `throttled`, `timeout`, `unavailable`, `unauthorised` | `writeRecord` with `If-None-Match: *` |
| `readRecord(table, id, fields)` | `fields`: 1 to 60 names | the record; secured fields `null` | `not_found`, `bad_data`, `forbidden`, `throttled`, `timeout`, `unavailable`, `unauthorised` | `readRecord` |
| `listRecords(table, query)` | `query`: filter on canonical fields, `hasRole` (FR-019), `includeArchived` (default false), `pageSize` 1 to 100, `cursor`; F-013 CR-F013-01: `orderBy` `{ field, direction: asc \| desc }`, one canonical field, the id ascending always added after it; a field the table lacks is `bad_data` naming `orderBy`, a field hidden from the caller is `bad_data` naming the field (RS-10) | `{ records, nextCursor? }` with no record twice | as readRecord | `listRecords` |
| `updateRecord(table, id, version, changes)` | `version` from the last read; `changes` never holds `scope` or `sensitivity` | `{ version }` | `conflict`, `bad_data` (including RS-13 when `scope` or `sensitivity` is in `changes`, refused before any call), `not_found`, and the transient ones | `writeRecord` with `If-Match` |
| `archiveRecord(table, id, version)` | as update | `{ version }` | as update | `writeRecord` setting `statecode` 1 |
| `associate(table, id, relationship, targetId)` | `relationship`: topics, consulted, informed | `{}` | as update | `associateRecords` |
| `searchRecords(keyword, options)` | `keyword` 1 to 100 characters; `top` 1 to 100 (default 100); `cursor` (the store's `skip`, 0 to 10,000); F-013 CR-F013-01: `tables` 1 to 5 (default every searched table), `fields` 1 to 60 canonical fields (with `tables`) | `{ hits: [{ table, id, display, fields? }], count, nextCursor? }`; `fields` only when asked, a hidden field `null`; `count` counts only records the user may see | as listRecords | `searchRecords` |
| `listChangesSince(table, changeToken?)` | `changeToken` from the previous call, or none to start | `{ changed: records, nextChangeToken }`; a record appears as changed when it is created, changed or archived and the user may see it | as listRecords | `listRecords` with `Prefer: odata.track-changes` |
| `readChangeHistory(table, id)` | — | `[{ action: "create" \| "change" \| "archive", by, at }]` | `not_found` for a hidden record and for a missing id, the same answer (never an empty list); otherwise as readRecord | `readChangeHistory` |

There is **no** delete operation (**Decision** Q2) and no restore. `capabilities()` never lists either, and a test checks the connector never sends `DELETE`. **Every operation takes one record**: several links for one meeting are several calls with a result each, there is no all-or-none batch, and the caller repeats the calls that failed (CHK042, **Decision** option A; F-013 is told of this limit). **The same change, exactly once** means one call and its own retries; two calls are two changes, so F-013 must prevent a double submit (CHK015, **Decision** option A). A write whose attempt times out is not retried inside the call (CHK017).

## Failure meaning (shared taxonomy, CF-08)

| Target reply | Category | Notes |
|---|---|---|
| 400 with `SRIH:<rule>:<column>` (RS-01 to RS-08, RS-13) | `bad_data` | `ConnectorError` gains `fieldName` (canonical name) and `ruleId`. These are added to F-002's `ConnectorError` as optional fields |
| 400 other, or a body that fails the contract | `bad_data` | Malformed content is never passed on (Story 5 scenario 4) |
| 401 | `unauthorised` | |
| 403 | `forbidden` | |
| 404 | `not_found` | Same for missing and not-visible, including the change history |
| 412 on update or archive | `conflict` unless the record already holds exactly the values sent (an earlier attempt of the same call succeeded), then success | research R-06 |
| 412 on create | success if the record with that id is readable (an earlier attempt succeeded), otherwise `conflict` | research R-06 |
| 429 | `throttled`, with `retryAfterMilliseconds` | Retried within the call budget, never sooner than `Retry-After` |
| 503, connection refused, circuit open | `unavailable` | |
| no reply within the attempt time limit (8,000 ms) | `timeout` | A write is not retried inside the call; its outcome is unknown, and a repeat of the call completes once |
| the same record twice in a page | — | Returned once (`duplicate` is never surfaced for lists) |

The caller is never told a change was saved unless the target confirmed it (FR-005). The connector keeps no queue and no copy of an unsaved change (**Decision**, product owner 2026-12-01).

## F-014 additions (CR-F014-01)

**Source**: F-014 FR-010, FR-012, FR-020, FR-021, FR-023, FR-024, FR-025, FR-028; ADR-F014-02, ADR-F014-03; DEC-F014-13; OI-F014-01. The operations sit in `RegisterStorePort` beside `RecordStorePort` (as F-006's do), so earlier stand-ins of `RecordStorePort` are unchanged and `capabilities()` still lists the table above only. The "no all-or-none batch" rule above is replaced for these writes by `applyChangeSet`; every other operation still takes one record.

### Who may call what (service uses)

| Context | Made by | Token | Operations | Refused |
|---|---|---|---|---|
| `CallContext` (signed-in user) | the BFF, per request | the user's | every operation in the table above, `applyChangeSet`, `listAbove`, `listUnder`, `listRecords` with `whereIn`, and `readChangeHistory` without values | `writeInternalPerson` (`not_allowed`), a service identity anywhere (`forbidden`) |
| `ServiceCallContext` (F-006) | `createServiceCallContext` | the service identity's | `appendAccessLogEntry`, `countRecords` | everything else |
| `DirectorySyncCallContext` (new, third service use) | `createDirectorySyncCallContext` | the directory sync identity's (`records-directory-sync` in the mock) | `writeInternalPerson` only | everything else (`not_allowed`); the store refuses any other route (RS-18) |
| `AuditCallContext` (new; not a service use and not a user route) | `createAuditCallContext`, exported only from `connectors/record-store/testing/audit-call-context.ts`, never from `index.ts`; made in CON-08 contract tests only | `records-audit`, run-bound, simulated only | `readChangeHistory` with values | everything else; outside simulated mode `unavailable` with no call |

### Operations

| Operation | Input (limits) | Success value | Failures it can return | Target call (contract `operationId`) |
|---|---|---|---|---|
| `applyChangeSet(writes)` | 2 to 10 writes: `{ action: "create", table, id, fields }`, `{ action: "update", table, id, version, changes }` (never `scope` or `sensitivity`), `{ action: "end-assignment", id, version, end }`; every `id` a uuid | `{ written: [{ table, id, version }] }`, in the order sent | `bad_data` (1 or more than 10 writes, before any call), `conflict` (a stale version; none of the writes is kept), `not_found`, `forbidden`, and the transient ones; repeated only on 503 and 429 | `applyChangeSet` (`$batch`) |
| `readChangeHistory(table, id)` with an `AuditCallContext` | `id` a uuid | `[{ action, by, at, changes: [{ field, earlier, new }] }]`, `changes` holding the audited columns only | as `readChangeHistory`; `unavailable` outside simulated mode, with no call | `readChangeHistory` selecting `changedata` |
| `listAbove(organisation, id, fields)` | `fields` 1 to 60 | `{ records }`: the ancestors the user may see; no count of the rest | as listRecords; `unavailable` outside simulated mode until OI-F014-01, with no call | `listRecords` with `Microsoft.Dynamics.CRM.Above` |
| `listUnder(organisation, id, { fields, pageSize, cursor })` | `pageSize` 1 to 100 | `{ records, nextCursor? }`: the descendants the user may see; no count | as `listAbove` | `listRecords` with `Microsoft.Dynamics.CRM.Under` |
| `listRecords(table, { whereIn: { field, values } })` | `values` 1 to 100 | as listRecords | `bad_data` naming `whereIn` for 0 or more than 100 values, before any call | `listRecords` with `Microsoft.Dynamics.CRM.In` |
| `writeInternalPerson(person)` | `hubUser` a uuid; `familyName`; optional `givenName`, `positionTitle`, `branch`, `workEmail`, `workPhone` | `{ id, version }` | `not_allowed` for any other context; `forbidden` (RS-18); the transient ones | `writeInternalPerson` (`PATCH /contacts(srih_hubuser=…)`, `If-None-Match: *`, then `If-Match: *` after 412) |

An organisation now has `source`, `verified`, `earlierName` and `nameChangedOn`. A stored organisation without `verified` reads as `true` when `verified` is asked for.
