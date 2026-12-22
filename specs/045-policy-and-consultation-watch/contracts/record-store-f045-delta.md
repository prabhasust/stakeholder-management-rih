# Record store delta (CON-08 / SYS-006): F-045

**Status**: Proposal for G3. Version 1.0.0. Follows the steps F-022 used for new tables (ADR-F022-06, CR-F022-11);
canonical names and fields as in `data-model.md` §1. Rule numbers are written `RS-W1` to `RS-W6` here; the first
implement task gives them the next free `RS-` numbers in `mocks/record-store/description.ts` and records the mapping in
`implementation-notes.md` (as DEC-F022-10 did).

## 1. Tables added (canonical model)

| Canonical name | Store table | `x-scope-rule` | Kind class (`packages/access-model/kind-classes.ts`) | `SIMULATED_ONLY_TABLES` |
|---|---|---|---|---|
| `watch-item` | `srih_watchitem` | `own` (set from settings at create; never changed) | `business` | yes |
| `watch-item-issue` | `srih_watchitemissue` | `pair-stricter:srih_watchitem,srih_issue` | `business` | yes |
| `watch-decision` | `srih_watchdecision` | `pair-stricter:srih_watchitem,<target table>` | `business` | yes |
| `watch-receipt` | `srih_watchreceipt` | `parent:srih_watchitem` | `business` | yes |
| `watch-read-position` | `srih_watchreadposition` | `own` | `business` | yes |

Changed: `link.schema.json` `x-artefact-tables` gains `srih_watchitem` (CR-F045-01). Every field carries `x-data-class`
as in `data-model.md` §1. F-005's `record-store-webapi.openapi.yaml` and `records-seed.schema.json` list the five tables
(CR-F045-02).

## 2. Records mock rules

| Rule | Statement | Refusal |
|---|---|---|
| RS-W1 Watch read identity | `MOCK-RECORDS-POLICY-WATCH-PERSONA` may only: read `srih_watchitem` by (`sourceId`, `sourceItemId`) and by id; create and update `srih_watchitem` with the fields of `data-model.md` §1.1 only; read, create and update `srih_watchreadposition`. Every other table, field, filter, `$expand` or action, including every read of `contact`, `account`, `srih_issue`, `srih_link`, `srih_watchreceipt`, `srih_watchdecision` and `srih_watchitemissue`, is refused before the store is read | 403, logged with the persona (RS-W6) |
| RS-W2 Watch item writes | Only `MOCK-RECORDS-POLICY-WATCH-PERSONA` creates or updates `srih_watchitem`; `scope`, `sensitivity`, `responsiblePerson`, `sourceId`, `sourceItemId` never change after create; no caller archives or deletes a watch item | 403 for any other caller; 400 for a changed fixed field |
| RS-W3 One item per source item | (`sourceId`, `sourceItemId`) unique; a create that repeats it is a 412 so the caller updates instead | 412 |
| RS-W4 One decision per pair | (`watchItem`, `targetKind`, `target`) unique on `srih_watchdecision`; rows never updated or deleted; `decidedBy`, `decidedOn` set by the store from the caller | 412 `duplicate_decision`; the BFF maps it to 409 `already_decided` |
| RS-W5 Links and receipts | `srih_watchitemissue`: one `active` row per pair; only `state` → `archived` (with `removedBy`, `removedOn`, store-set) may change. `srih_watchreceipt`: (`watchItem`, `receiptId`) unique; only `status`, `lastCheckedAt`, `statusStoredBy` may change. Rows returned only to a caller who may open both ends (pair tables) or the watch item (receipts). `srih_link` rows with a `watchitem:` artefact may be archived (CR-F045-01) | 412 duplicate; 400 changed fixed field; 404 when the caller may not open both ends |
| RS-W6 Caller recorded in the request log | Every request records the persona of the token in the request log entry (`persona`, CR-F045-07 on F-002's `MockRequestLog`), so a test can list every call the watch read identity made (SC-002) | — |

The mock applies a copy of the access rules; evidence for access comes from the real service (NFR-INT-11).

## 3. Call context

`connectors/record-store/port.ts` gains `createPolicyWatchCallContext()` (a branded context with its own symbol mark,
as `createDirectorySyncCallContext` and `createReminderCheckCallContext` are), whose token is issued to
`MOCK-RECORDS-POLICY-WATCH-PERSONA` (`mocks/shared/persona.ts`, CR-F045-02). The port offers this context only three
operations: `readWatchState` (watch items by source item id, and the read position), `upsertWatchItem` and
`saveReadPosition`. No other port operation accepts it (type check and runtime check).

## 4. Outside simulated mode

The five tables answer `unavailable` for the whole call (503 at the BFF, nothing written, never an empty list that
says there are none), as F-022's tables do, until the real Dataverse solution holds them (DEC-F005-02). The watch read
identity has no live form until OI-F045-SVC is closed and the identity is listed in the Catalogue.

## Sources used

See `plan.md` "Sources used".
