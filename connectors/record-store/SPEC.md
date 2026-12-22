# CON-08 record store connector: pointer to the approved specification

The approved text is `specs/005-record-store-connector-and/connector-specification.md` (FR-006, FR-008, SIM-CON-02, SIM-CON-08). This file does not repeat it.

- Target: `SYS-006` Dataverse, acting as the signed-in user. A service identity is refused before any call.
- Port: `port.ts` (contracts/record-store-port.md). No delete. No restore, except of a removed interaction (F-016) or commitment (F-021), through `restoreRecord`.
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

- **Change sets** (`applyChangeSet`): 2 to 10 writes (F-016 raised this to 60, below) in one `$batch` change set, as the signed-in user; a create, a change on a version, or the end of an assignment, each with the body and version header of a single write. All or none: the store keeps none of a change set with a failing write, and two change sets on one version give one `conflict`. Repeated only on 503 and 429.
- **History values**: `readChangeHistory` with an `AuditCallContext` selects `changedata` and returns each audited column's earlier and new value. The values are asked for only after the private-mark check (`isAuditCallContext`, mark in `audit-call-mark.ts`); a cast is not an audit call context and goes the user way. The context is made only by `testing/audit-call-context.ts`, never exported from `index.ts`, never reachable from `services/` or `apps/` (a transitive import test). Outside simulated mode: `unavailable`, no call. F-006's `access-reads.readChangeHistory` and `ChangeHistoryEntry` are unchanged.
- **Hierarchy** (`listAbove`, `listUnder`): `Microsoft.Dynamics.CRM.Above` and `Under` on organisations, as the user; a hidden level is left out with no count. Outside simulated mode: `unavailable`, no call, until OI-F014-01 confirms the real operators.
- **`whereIn`** on `listRecords`: 1 to 100 values as `Microsoft.Dynamics.CRM.In`; otherwise `bad_data` before any call.
- **Directory sync** (`writeInternalPerson`, third service use): a `DirectorySyncCallContext` only (`not_allowed` otherwise); upsert by hub user, create with the fixed values, then directory fields only after 412. The store's RS-18 refuses anything else.
- **Commitment reminder check** (`readReminderFacts`, `readReminderInformed`, `readReminderSetting`, `readReminderTitles`; F-021 DEC-F021-01, fourth service use): a `ReminderCheckCallContext` only (`not_allowed` otherwise, before any request is built), and only in simulated mode (`unavailable` elsewhere until a person sets and checks the store role in sandbox, OI-F021-01). Read only, in two steps: step 1 gives the listed facts of each open or in-progress commitment, the hub user ids of its informed people and the text of `commitment.reminders`; step 2 gives a title for a general commitment only. The store's RS-23 refuses anything else.
- **Organisation fields**: `source`, `verified`, `earlierName`, `nameChangedOn`; an organisation stored without `verified` reads as `true` when it is asked for (`withStoredDefaults`).
- Tests: `tests/contract/record-store-{change-sets,history-values,directory-sync,organisation-fields,hierarchy,where-in,f014-faults,f014-request-id}.test.ts`, `tests/security/audit-call-context.test.ts`.

## F-024 changes (CR-F024-01, as built)

The approved change is `specs/024-documents-and-correspondence/architecture/CR-F024-01-record-store-document-columns-and-tables.md`. The port has no new operation.

- **Document fields**: `parentTable`, `parentRecord`, `retentionLabel`, `labelState`, `fileName`, `fileSize` and `removal` are new. `parentTable` and `parentRecord` are set at create and never changed (the store refuses a change, RS-25, `bad_data` naming the field and carrying the rule). `document` joins `TABLES_WITH_REMOVAL`, so a removal is written with `state` and `removal` in one update.
- **Two tables**: `document-link` (entity set `srih_documentlinks`, a link to a further record, ended by archive, never deleted) and `document-history` (`srih_documenthistories`, created and read only, RS-27). Each is a child of a document and takes its scope and level. The entity set names are an **ASSUMPTION** a person confirms in sandbox (OI-F024-04).
- **Topics**: `Relationship` gains `documentTopics` (`srih_document_topic` to `srih_topics`). `ListQuery.expandTopics` and `relatedTo` now apply to an interaction and a document; `topicsNavigationOf` and `topicsRelationshipOf` in `mapping.ts` name the relationship of each. Any other interaction-only option on a document is refused.
- Tests: `tests/contract/record-store-f024.contract.test.ts`, `tests/contract/record-store-f024-cascade.test.ts`.

## F-023 changes (CR-F023-01, as built)

The approved change is `specs/023-risk-and-escalation-register/architecture/CR-F023-01-record-store-risk-escalation-tables.md`. The port has no new operation.

- **Risk fields**: `escalatedTo` is the level (`elt` or `board`), no longer a user lookup; `escalatedBy` is new. A clear writes `null` to all three escalation fields, and the lookup is emptied with a null bind. `rating` is read only: the store works it out.
- **Three tables**: `risk-escalation`, `escalation-event`, `risk-relation` (entity sets `srih_riskescalations`, `srih_escalationevents`, `srih_riskrelations`), each a child of a risk, with the lookups `risk`, `actedBy` and `flaggedBy`.
- **Append only**: the store refuses a change or archive of a history or event row (`forbidden`, RS-21).
- Tests: `tests/contract/record-store-f023.contract.test.ts`, `tests/contract/record-store-f023-history.test.ts`.

## F-016 changes (CR-F016-01, as built; the D11 delta for CON-08)

The approved change is `specs/016-interaction-history/architecture/CR-F016-01-record-store-interactions.md`. F-005's specification is another feature's file and is not edited; this section says what the code now does. The contract is `record-store-webapi.openapi.yaml`, version 1.4.0 (CR-F016-01). The new operations are on `InteractionStorePort` (`port.ts`), beside `RecordStorePort`, so earlier features' stand-ins stay as they are. `capabilities()` is unchanged.

| Operation (port) | What it sends | Retries |
|---|---|---|
| `restoreRecord(context, table, id, version)` | `PATCH /{set}({id})`, `If-Match`, body `{statecode: 0, srih_removal: null}` (an interaction or a commitment), or `{statecode: 0}` for any other table. The store, not the connector, refuses a restore RS-12 does not allow | Only when the store did not apply it (503, 429), as every save |
| `listRelated(context, table, id, relationship, query?)` | `GET /{set}({id})/srih_interaction_topic` (or, F-021, `srih_commitment_consulted` / `srih_commitment_informed`, which lead to `person` rows) with `$select`; follows the next page, at most 10 pages. Gives `{records}` with each row's id and version | As every read |
| `disassociate(context, table, id, relationship, targetId)` | `DELETE /{set}({id})/{navigation}/$ref?$id=<address>`. A pair not attached is `not_found` | Only when the store did not apply it (503, 429) |
| `listRecords` options, interactions only (`interaction-terms.ts`) | `linkedPersonIn` (1 to 100 ids) as `srih_links/any(l:In(...) and l/statecode eq 0)`; `occurredBetween` (UTC date-times, from before to) as `ge` and `lt`; `textContains` (1 to 100 characters) as `contains()` over subject and summary joined by `or`, never notes; `relatedTo` as `srih_interaction_topic/any(...)`; `draftOwner` (a hub user id) as confirmed, or draft and owned by that user; `removal` (needs `includeArchived`); `after` (one value for each sort field, and the id) as a keyset filter; `orderBy` of one or two fields, then the id. A bad value is `bad_data` naming the option, before any call; an option for another table is refused | As every read |
| `applyChangeSet(context, writes)` | 2 to 60 writes (F-014: 10). A write may also be `associate` or `disassociate` of a topic: a `POST` to the `$ref`, or a `DELETE` with `$id` | Only when the store did not apply it (503, 429) |

- **Fault modes**: each new operation gives the same result shape as its mock under down (`unavailable`), slow (`timeout`), throttled (`throttled`), bad data (`bad_data` on a read; a change set is not applied) and duplicate (each row once). Tested in `tests/contract/record-store-interactions.test.ts`.
- **Mapping** (`mapping.ts`): `interaction.removal` is the column `srih_removal` (`archived`, `soft-deleted` or null); `interaction.interactionType` is a code, not a list of six (the store checks it against the setting `interaction.types`, RS-06 and RS-07).
- **Not built here**: the sandbox forms of these filters, and whether Dataverse can enforce RS-20 by row security (OI-F016-01, OI-F016-02).
- Tests: `tests/contract/record-store-interactions.test.ts`, `tests/contract/record-store-change-history.test.ts`.

## F-016 PR gate changes (CR-F016-09, proposed; approval at G5)

Contract overlay: `specs/016-interaction-history/contracts/record-store-hidden-links.openapi.yaml`.

- `hasHiddenLinks(context, id)` (`InteractionStorePort`): `GET srih_interactions({id})/Microsoft.Dynamics.CRM.srih_HasHiddenLinks()`, as the signed-in user. Gives `{hidden}`: no name and no count. Retries as every read. Outside simulated mode: `unavailable`, no call, so a confirm and a date change are refused there. CR-F016-09 is accepted with conditions (DEC-F016-CR09); the security lead's review of the Dataverse rule and a person's sandbox test are open. The hub writes one access-log entry for each question.
- `listRecords` option `expandTopics`, interactions only: `$expand=srih_interaction_topic($select=...)`; each row then holds `topics`, so no call is made for each interaction.
- `listRecords` option `textSkips`: fields the keyword search leaves out because the hub's own setting hides them from the caller. F-006's read step sets it. The store cannot know this setting.
- `createRecord(context, table, fields, callerId?)`: the caller may choose the new row's id, so that a repeated send cannot create a second record.

## F-018 changes (CR-F018-01, as built)

- Four tables: `calendar-opt-in`, `calendar-read-point`, `capture-rate`, `waiting-attachment` (`CAPTURE_TABLE_NAMES`). `capture-item` gains `interaction`, `sharedIdentity` and `noteText` (class `opinion`, secured); `interaction` gains `sharedIdentity`.
- Relationship `documents` (`srih_interaction_document`), served by `associate`, `disassociate`, `listRelated` and change sets. `listRelated` follows at most 10 pages, so 250 documents fit.
- The five capture tables belong to one user each: the store answers anyone else as for a missing row, and refuses a change to a closed capture item or an opt-in row (`bad_data`, RS-21). The connector adds no rule of its own (CF-04).
- Not built here: the real store's user-owned tables and User-depth privileges (data-model §8; a person sets and checks them, OI-10).
- F-031 (CR-F031-02, contract 1.8.0, after F-022's 1.7.0): `issue` and `position` gain `steward`; `interaction` gains `confirmedOn`; `person`, `organisation` and `position` gain `lastRecertifiedOn`; one new table `digest-choice` (`user`, `channel`, `day`; owner-only, RS-21). The mapping reads the contract's `x-canonical` names, so it holds no list of its own. A write that names `confirmedOn` or `lastRecertifiedOn` on its own is refused as `bad_data` (RS-46).
- F-032 (CR-F032-01, contract 1.9.0, after F-031's 1.8.0): two new tables, `notification` (`srih_notifications`) and `notification-choice` (`srih_notificationchoices`), and the notification job's reads, claim and reminder create. RS-47 to RS-51 apply in the store; the connector adds no rule of its own.
- F-045 (CR-F045-02, DEC-F045-20, contract 1.10.0, after F-032's 1.9.0): five new entity sets for the policy and consultation watch, `srih_watchitems`, `srih_watchitemissues`, `srih_watchdecisions`, `srih_watchreceipts` and `srih_watchreadpositions`, and `srih_watchitems` as a link artefact table. Additive; the mapping reads the contract's `x-canonical` names. The rules are RS-52 to RS-57 (listed in `mocks/record-store/SPEC.md`).

## F-022 changes (CR-F022-03 and CR-F022-11, as built; the D11 delta for CON-08)

- A new port `PositionStorePort` (`port.ts`), beside `RecordStorePort`: `openVersionState`, `discardOpenDraft` and `changePositionState`, each the signed-in user's call at `POST srih_positions({id})/Microsoft.Dynamics.CRM.<action>`, with the correlation id and the `LogRequestId` and `LogDetail` the store writes its own access log entry from. `discardOpenDraft` also takes the position row's version as its `If-Match` (`record-store-f022.openapi.yaml` requires it; the plan's table left it out, so this follows the contract).
- Retries, one row per action: `openVersionState` is a read, so up to 3 attempts on unavailable, throttled and time-out. The two writes are resent once, and only after unavailable or throttled; a time-out is never resent and comes back as `timeout` (the door turns it into `outcome_unknown`). A 409 is a decision: category `refused` with the contract's `reason`, never retried. A 503 that names `srih_accesslogentryid` is `log_unavailable`.
- Each reply holds exactly the contract's properties: one with an extra property (wording, a title, an author) is refused `bad_data`, so a store that leaks content is caught here.
- Mode check on each port operation (not a filter on rows; P18, IA-19): outside simulated mode `readRecord`, `listRecords`, `countRecords`, `readChangeHistory`, `listChangesSince`, `createRecord`, `updateRecord`, `archiveRecord`, `associate`, `applyChangeSet` and F-006's `changeScopeAndSensitivity` on `position`, `position-version`, `position-return` or `issue-interaction` answer `unavailable` with no call. So does a search that names one of them, and a link list whose `artefact` filter is `position:<id>`. Until RS-20 to RS-24 and RS-26 exist in the real store and a person has proved the record of refused writes in sandbox (`sandbox-handoff.md`), sandbox answers the same.
- The tables `position`, `position-version` and `position-return`, and the columns of `data-model.md` section 1, are in `mapping.ts`; the error category `refused` and its `reason` are in `failure.ts` and `vendor-errors.ts` (T009).
- Mock rule numbers: the plan's RS-20 to RS-26 are RS-38 to RS-44 in the code and the contract files, because RS-20 to RS-37 were taken (`implementation-notes.md`, T003).
