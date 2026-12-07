# CON-08 record store connector: pointer to the approved specification

The approved text is `specs/005-record-store-connector-and/connector-specification.md` (FR-006, FR-008, SIM-CON-02, SIM-CON-08). This file does not repeat it.

- Target: `SYS-006` Dataverse, acting as the signed-in user. A service identity is refused before any call.
- Port: `port.ts` (contracts/record-store-port.md). No delete and no restore.
- Contract: `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`, the file the records mock also reads.
- Factory: `index.ts` is the only place `CON08_MODE` is read. It refuses `live`, a processing location outside Australia and an address that is not https; sandbox mode also needs a configured request limit (F-036 supplies it).
- Files: `record-store-connector.ts` (operations, retries, breaker, diagnostics), `write-once.ts` (exactly-once saves), `mapping.ts` (the only file with vendor column names), `vendor-errors.ts` (status to category), `web-api-client.ts` (https, TLS 1.2 or higher, the attempt limit), `settings.ts` (limits, classes), `failure.ts`, `contract.ts`.
- Limits, as built: 8,000 ms an attempt, 30,000 ms a call, 2 retries, never sooner than `Retry-After`, breaker opens after 5 failed calls for 30,000 ms, 50% of the configured request limit for each user. Where the build differs from the specification, `implementation-notes.md` says so.
- Tests: `tests/integration/record-store-*.test.ts`, `tests/unit/record-store-*.test.ts`, `tests/contract/record-store-*.test.ts`.

## F-006 changes (D11 delta, as built)

The approved delta is `specs/006-access-model/connector-impact.md` §1. F-005's specification is another feature's file and is not edited; this section says what the code now does (checked at F-006 T104).

- **Contract**: the connector loads F-005's slice with F-006's overlay `specs/006-access-model/contracts/record-store-access.openapi.yaml` merged in (`loadAccessContracts` in `contract.ts`, the default). A schema defined twice is an error. The records mock reads the same two files.
- **Identities**: every F-005 operation still acts as the signed-in user and refuses any other identity before a request is built (`forbidden`). F-006 adds the BFF's backend service identity: a `ServiceCallContext` made only by `createServiceCallContext` (`port.ts`). It sends its own token and never a user's. The rate limiter keys on its reference, so it has its own allowance. In Azure it is a managed identity with no secret; in simulated mode it is the records mock's run-bound service persona token, which the mock accepts in simulated mode only.

| Operation (port) | Called as | What it sends | Retries |
|---|---|---|---|
| `changeScopeAndSensitivity(context, table, id, version, target, log)` (`ScopeChangePort`) | the signed-in user | `POST /{set}({id})/Microsoft.Dynamics.CRM.srih_ChangeScopeAndSensitivity`, `If-Match`, body `{Scope, Sensitivity, LogRequestId, LogDetail?}`. The target scope must be `network` or `retail-facing`. The reply must hold exactly `ChildrenReset`, `LinksReset`, `DocumentsHeld`, `Version`, `LogEntryId` | Never. A conflict, a timeout or a throttled reply comes back at once; after a timeout or a throttle the outcome is unknown |
| `appendAccessLogEntry(serviceContext, entry)` | the service identity only | `POST /srih_accesslogentries`; the entry's `id` (the BFF's logEntryId) is sent as `srih_accesslogentryid`; the body is checked against `AccessLogEntryCreate`. The store sets `createdon` and `createdby` | A timed-out create is not repeated (the code's own comment; the BFF's queue decides what happens next) |
| `countRecords(serviceContext, table, cell)` | the service identity only | `GET /{set}/$count` with a `$filter` on one scope and one sensitivity. Only a whole number comes back: no row, column or id | As every read |
| `listAccessLogEntries(context, query)` (`AccessLogListPort`) | the signed-in user (the compliance reviewer); the service identity is refused | `GET /srih_accesslogentries`, `$orderby=createdon asc`, `$top` at most 100, `$filter` on record table and id, or on a period; `$skiptoken` for the next page. Each row is checked against the overlay contract | As every read |

- A user's context on `appendAccessLogEntry` or `countRecords` is refused before any request (`not_allowed`).
- **Append-only log**: `updateRecord`, `archiveRecord` and `associate` refuse the table `access-log-entry` before sending (`bad_data`, rule RS-15).
- **Error mapping** added in `vendor-errors.ts`: a 403 whose message starts `SRIH:RS-<nn>:<column>` (F-006's bound action, RS-15) is the hub's access rule refusing, so it becomes `not_allowed` with the rule and the field; a plain 403 stays `forbidden`. A 503 naming `srih_accesslogentryid` means the bound action could not write its log entry and changed nothing, so it becomes `log_unavailable`. A 400 `SRIH:RS-14:<column>` is `bad_data` naming the field, as before.
- **Rule id clash**: the overlay contract calls the bound action RS-14. F-008's merged records mock already uses RS-14 for its table privileges. Neither is renamed until CR-F006-02 is decided (`specs/006-access-model/change-requests.md`).
- **Not built**: the sandbox source of the user's token (the on-behalf-of exchange) and of the service identity's token. Only the simulated start (`scripts/simulated-access-services.ts`) builds F-006's services.
- **Not carried**: a Document's `moveStatus`. The overlay contract has no column for it (contract gap; T074, T075 open).
- Tests: `tests/unit/record-store-service-identity.test.ts`, `tests/security/access-log-integrity.test.ts`, `tests/integration/access-scope-change.test.ts`, `tests/integration/access-impact-route.test.ts`, `tests/integration/access-log-routes.test.ts`, `tests/contract/access-contract-files.test.ts`.

## F-014 changes (CR-F014-01, as built)

The approved change is `specs/014-stakeholder-register-and-organisation/architecture/CR-F014-01-record-store-change-sets-history-hierarchy-directory-sync.md`. The port text is in F-005's `contracts/record-store-port.md` ("F-014 additions"); the contract is `record-store-webapi.openapi.yaml` 1.3.0.

- **Change sets** (`applyChangeSet`): 2 to 10 writes in one `$batch` change set, as the signed-in user; a create, a change on a version, or the end of an assignment, each with the body and version header of a single write. All or none: the store keeps none of a change set with a failing write, and two change sets on one version give one `conflict`. Repeated only on 503 and 429.
- **History values**: `readChangeHistory` with an `AuditCallContext` selects `changedata` and returns each audited column's earlier and new value. The values are asked for only after the private-mark check (`isAuditCallContext`, mark in `audit-call-mark.ts`); a cast is not an audit call context and goes the user way. The context is made only by `testing/audit-call-context.ts`, never exported from `index.ts`, never reachable from `services/` or `apps/` (a transitive import test). Outside simulated mode: `unavailable`, no call. F-006's `access-reads.readChangeHistory` and `ChangeHistoryEntry` are unchanged.
- **Hierarchy** (`listAbove`, `listUnder`): `Microsoft.Dynamics.CRM.Above` and `Under` on organisations, as the user; a hidden level is left out with no count. Outside simulated mode: `unavailable`, no call, until OI-F014-01 confirms the real operators.
- **`whereIn`** on `listRecords`: 1 to 100 values as `Microsoft.Dynamics.CRM.In`; otherwise `bad_data` before any call.
- **Directory sync** (`writeInternalPerson`, third service use): a `DirectorySyncCallContext` only (`not_allowed` otherwise); upsert by hub user, create with the fixed values, then directory fields only after 412. The store's RS-18 refuses anything else.
- **Organisation fields**: `source`, `verified`, `earlierName`, `nameChangedOn`; an organisation stored without `verified` reads as `true` when it is asked for (`withStoredDefaults`).
- Tests: `tests/contract/record-store-{change-sets,history-values,directory-sync,organisation-fields,hierarchy,where-in,f014-faults,f014-request-id}.test.ts`, `tests/security/audit-call-context.test.ts`.

## F-023 changes (CR-F023-01, as built)

The approved change is `specs/023-risk-and-escalation-register/architecture/CR-F023-01-record-store-risk-escalation-tables.md`. The port has no new operation.

- **Risk fields**: `escalatedTo` is the level (`elt` or `board`), no longer a user lookup; `escalatedBy` is new. A clear writes `null` to all three escalation fields, and the lookup is emptied with a null bind. `rating` is read only: the store works it out.
- **Three tables**: `risk-escalation`, `escalation-event`, `risk-relation` (entity sets `srih_riskescalations`, `srih_escalationevents`, `srih_riskrelations`), each a child of a risk, with the lookups `risk`, `actedBy` and `flaggedBy`.
- **Append only**: the store refuses a change or archive of a history or event row (`forbidden`, RS-21).
- Tests: `tests/contract/record-store-f023.contract.test.ts`, `tests/contract/record-store-f023-history.test.ts`.
