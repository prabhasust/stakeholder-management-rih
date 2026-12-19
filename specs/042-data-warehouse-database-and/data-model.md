# Data model: Data Warehouse, Database and Reporting Tool Connectors (F-042)

**Labels**: **Source** (with ID), **Observed** (this checkout, 2026-12-08), **Decided (PF1)** (`review/plan-feedback-1.md`, product owner, 2026-12-08; `review/plan-feedback-2.md` repeats it word for word below its heading, **Observed**), **Proposal**. Identifiers here are spelled exactly as in `plan.md`, `contracts/*.openapi.yaml` and `contracts/wider-backend-ports.md`. No hub table is added: the hub keeps no row (FR-004, FR-008). Row values live in transit, in a mock's per-run memory, or in the generated pack.

## 1. Call context, readiness and refusals (all three connectors)

| Name | Fields | Notes |
|---|---|---|
| `CallContext` | `identity {kind: "signed-in", reference}`, `userToken`, `requestContext {requestIdentifier, correlationIdentifier?}` | Same shape as F-005's. `kind: "service"` gives `unauthorised` (FR-015). `userToken` is the person's token **for that target's audience** (section 7, WM-01) |
| `CallLimits` | `maxAttempts?` (1 to 3), `timeoutMilliseconds?` | Optional last argument of every operation that calls the target. It can only tighten the connector's own limits. At the time limit the request is aborted and no retry follows |
| `ConnectorReadiness` | `state: "ready" \| "blocked"`, `ruleId?: "OI-01" \| "NFR-ARC-02"`, `reasonText?` | From the catalogue record (R-06). Today it is `blocked`, `OI-01` for all three targets (**Observed**: `data_classes: []`) |
| `TargetRecord` | `approvedDataClasses: string[]`, `processingLocation: "Australia" \| undefined` | Read from `integration-catalogue.yaml`. `residency` counts as Australia only when it matches `^Australia( geography)?( \(NFR-ARC-02\))?$`, which covers the spellings in the catalogue today ("Australia (NFR-ARC-02)", "Australia geography (NFR-ARC-02)", "Australia geography") and plain "Australia". Anything else, including every `<…>` placeholder, is `undefined`: not recorded (P-01) |
| `DroppedFieldLogEntry` | `fieldName`, `dataClass`, `recordId`, `requestIdentifier` | Never a value (FR-012, DC-08). A record left out whole is logged with `fieldName: "(record)"`; a record left out for an opinion value also has one entry per opinion field that holds a value |
| `RefusedRow` | `sourceRecordId`, `reason` | `reason` is one of section 3.3's values. Named in the load or push result (FR-001, US1-2) |

**Rule ids a failure may carry** (`ConnectorError.ruleId`): `OI-01`, `NFR-ARC-02`, `LOAD-SIZE`, `AUDIENCE-ACCESS`, `EXPORT-PARTIAL` (a push refused because the export right removes a record inside the audience, section 5), `CURSOR-UNKNOWN`, `BREAKER-OPENED` (the one call whose failure opened the breaker) and `BREAKER-OPEN` (a call refused, with no request, while it is open).

## 2. Hub-side reads (F-006's access path over F-005; nothing stored)

**Decided (PF1)**: a load and a push are exports. They use F-006's access path (role step, store read as the user, second check, export right, access log), added as three functions (two reads and the export log) in `services/bff/src/access/access-exports.ts` (CR-F042-03).

| Name | Fields | Source |
|---|---|---|
| `ExportRecord` | `table: "interaction" \| "commitment" \| "risk"`, `record: StoredRecord` (every readable field, **not masked**) | The connector needs the stored values to apply section 3.3. A hidden field never leaves: no opinion field is mapped as sendable |
| `ChangePoint` | `{interaction?, commitment?, risk?}`: one change token per table | Loads only (FR-001). A table with no token is read from the start |
| `ExportRead` | `records: ExportRecord[]`, `removedCount`, `notReadableCount`, `notExportableCount`, `notExportableInAudienceCount`, `refusedRest?` (F-006 `Receipt` of the first record the export right removed), `nextChangeToken?` | One table's result. `notExportableCount` is counted before any audience filter. `notExportableInAudienceCount` (**Decided (PF3)**, N2) counts only the records the export right removed that are inside the report's audience (section 5 step 3); it is 0 for a change read, which has no audience |

**How a load reads** (the second read): `listChangesSince` names each changed record by id and version only (**Observed**: `selectOf(table, [])`). Then:
- an entry with version `""` (removed or archived) is counted in `removedCount`, is not read and is not sent;
- every other entry is read with `readRecord(table, id, <every readable field>)`;
- a read that answers `not_found` (the store no longer gives this person the record) is counted in `notReadableCount` and left out;
- any other read failure (`timeout`, `unavailable`, `throttled`, `unauthorised`, `bad_data`) fails the whole load with that category. Nothing is sent and no change point is returned, so the next run reads the same changes again.

**How a push reads** (always a full snapshot, **Decided (PF1)**): paged `listRecords` with every readable field, followed to the last page. Archived records are not listed. Any failed page fails the whole push, so a partial snapshot is never sent.

**Then, for both**: `canSee` on every record (a record dropped here is F-006's `access.mismatch`); the read of any restricted, ring-fenced or opened-opinion record is logged (`loggedReadOf`); and `decideAction(user, "export", facts)` is applied to every record, so an engager exports only records they are responsible for (`own`). A table with visible records of which none is exportable is logged as a refusal, as `exportRows` does. `notExportableCount` counts the records the export right removed.

**The log never waits** (**Decided (PF1)**: fail closed). F-006 may hold the entry of a general read and still answer (`logReturnedRows`, AM-14; **Observed**: a ring-fenced General record counts as general there). An export path never holds an entry: if a read, export or refusal entry cannot be written, the load or push ends `log_unavailable` and nothing is sent. CR-F042-03 therefore adds two optional inputs to `logReturnedRows`: `neverHold` and `totalRows` (section 9.1). Existing callers pass neither and behave as before.

## 3. Warehouse (CON-24, SYS-016)

### 3.1 Values

| Name | Fields |
|---|---|
| `ExportRowRules` | `ringFencedScopes: TeamScope[]` (the setting `access.ringFencedScopes`; today `["retail-facing"]`), `tablesWithUnreadableOpinion: ("interaction" \| "commitment" \| "risk")[]` (tables with an opinion field hidden from the requester) |
| `LoadInput` | `loadId` (`^LOAD-[A-Za-z0-9-]{1,60}$`, chosen by the hub), `loadTime` (ISO 8601 with zone), `records: ExportRecord[]`, `rules: ExportRowRules`, `beforeSend(rows: {sourceTable, sourceRecordId}[]): Promise<boolean>` |
| `WarehouseRow` | `sourceRecordId` (the record store id, a uuid), `sourceTable`, `scope` (`network` \| `retail-facing`), `sensitivity` (`general` \| `sensitive`), `loadTime`, `fields` (section 3.2) |
| `LoadSent` | `loadId`, `sentRowCount`, `sentChecksum`, `refusedRows: RefusedRow[]` |
| `LoadStatus` | `loadId`, `status: "complete" \| "failed"`, `rowCount`, `checksum` |
| `Reconciliation` | `outcome: "reconciled" \| "reconciliation_failed" \| "nothing_to_send"`, `reportedRowCount?`, `reportedChecksum?` |
| `LoadOutcome` | `loadId`, `sentRowCount`, `sentChecksum`, `refusedRows`, `removedCount`, `notReadableCount`, `notExportableCount`, `reconciliation`, `nextChangePoint?` (absent when `reconciliation_failed`) |

**Rules**:
- `beforeSend` is called once, after the row rules and before the first request. The gateway writes the export access log entries there. If it answers `false`, nothing is sent and the result is `log_unavailable` (**Decided (PF1)**: fail closed).
- **Nothing to send**: when no row is left, the connector makes no request and does not call `beforeSend`. The outcome is `nothing_to_send`, `sentRowCount` 0.
- **Size**: more than 5,000 rows is refused before `beforeSend`, as `bad_data` / `LOAD-SIZE`, with the text `refused: more than 5,000 records in one load (LOAD-SIZE); nothing was sent`. Splitting is not built; a batch design belongs to the named product (SYN-EXT-05).
- `outcome` is `reconciled` only when `reportedRowCount === sentRowCount` and `reportedChecksum === sentChecksum` (DS-14).
- Re-sending the same `loadId` replaces that load's rows (Q5). A re-run with nothing to send leaves the earlier rows (`ring-fencing-residency.md` §4).

**`loadChecksum`** (DEC-F042-05): lower-case hex SHA-256 over the rows, sorted by `sourceRecordId`, each written as JSON with sorted keys, joined with `\n`. It covers **every value, `loadTime` and dates included**, so a target that holds any changed value disagrees with the hub (DS-14).

### 3.2 Field mapping, types and classes (one place: `connectors/data-warehouse/mapping.ts`; CF-03)

Types, formats, enums, limits, nullability and classes are **copied** from F-005's canonical schemas into the export contracts, and T-MAP-01 compares them one by one (P3). With the test-only list `["general"]`, only the **bold** fields are sent.

| Table | general | general-personal | sensitive | opinion |
|---|---|---|---|---|
| interaction | **subject** (≤200), **interactionType** (enum), **occurredAt** (date-time), **sourceType** (≤50), **status** (`draft`\|`confirmed`) | responsiblePerson (uuid) | summary, decisions, outcomes (≤4000) | notes, stakeholderViews, sentiment |
| commitment | **title** (≤200), **dueDate** (date), **status** (≤50), **sourceInteraction** (uuid) | responsiblePerson (uuid) | description, closureNote (≤4000) | none |
| risk | **title** (≤200), **category** (uuid), **likelihood** (integer 1 to 5), **consequence** (integer 1 to 5), **rating** (integer 1 to 25 **or null**), **status** (≤50), **escalated** (boolean), **escalatedOn** (date-time) | responsiblePerson, escalatedTo (uuid) | description, actions (≤4000) | none |

- A field with no stored value is left out of the row. `rating` is the one mapped field whose canonical type allows null, and a stored null is sent as null.
- The envelope (`id` → `sourceRecordId`, `scope`, `sensitivity`, `loadTime`, and the table as `sourceTable`) is `general`.
- Opinion fields have **no** property in the export contracts: they are never sent (P-06).
- `sourceLink` (general) is **not mapped**. It is a link into the hub and has no use in the warehouse (**Proposal**).
- `madeBy` (commitment) is **not mapped**. It is an enum, `client` or `stakeholder` (**Observed**, `commitment.schema.json`), class `general`: it says which side made the commitment, not a person's name. No requirement needs it in the warehouse or a report, so leaving it out is the most restrictive option. **Proposal** DEC-F042-23, compliance owner.

### 3.3 Row rules: which records are never sent (CON-24 and CON-26, same order, first match wins)

| # | `reason` | The record is left out whole when | Source |
|---|---|---|---|
| 1 | `missing_scope`, `missing_sensitivity` | It has no scope, or no level | FR-001, US1-2 |
| 2 | `restricted_record` | Its level is `restricted` | Handling table, DS-13 |
| 3 | `ring_fenced_scope` | Its scope is in `rules.ringFencedScopes`, or is `network-and-retail-facing` and either side is | **Decided (PF1)**: the data classification standard makes any record in a ring-fenced scope `restricted`, not sent to a connector target |
| 4 | `unsupported_scope` | Its scope is not `network` or `retail-facing` (`hub-wide`, or a spanning scope not caught by 3) | A-08 (**Proposal**) |
| 5 | `opinion_unreadable` | Its table is in `rules.tablesWithUnreadableOpinion`: the store hides the opinion columns from this requester, so the hub cannot tell whether the record holds a value | **Decided (PF1)** (whole row), applied fail closed |
| 6 | `opinion_value` | Any field of canonical class `opinion` holds a value (not null, not empty) | **Decided (PF1)**; US1-3 "none of them is received" |
| 7 | `unsupported_table` | CON-26 only: the record is not a commitment or a risk | `contracts/reporting-tool.openapi.yaml` |

There is no plant-specific rule: the plants are excluded by rules 2 and 6 like any other record.

**What rules 5 and 6 mean for interactions** (**Observed**, for the product owner):
- `access.columnProfileRoles` is `engager`, `relationship_owner`, `se_lead`. An executive does not hold the profile, so **a load asked for by an executive carries no interaction at all** (rule 5).
- Most seeded interactions carry a `sentiment`: in `sys-006` at pack 2.10.0, 154 of 201 interaction rows hold a sentiment value. So **most interactions are never loaded**, whoever asks (rule 6).

## 4. Reference database (CON-25, SYS-025)

### 4.1 `ReferenceRow`

`rowId` (`PRJ-nnn` or `SITE-nnn`), `table` (`projects` \| `sites`), `name`, `storyline` (`C` \| `D`), `scope` (`network` \| `retail-facing`), `sensitivity` (`general` \| `sensitive`), `retired` (boolean), `projectId` (sites only), `locality`. Every field is `general` (spec Assumption). `locality` is a suburb or a named facility, never a premises (A-02, REG-009).

### 4.2 `ReferencePage`

`rows: ReferenceRow[]` (at most 50) and `nextCursor: string | null`. A `null` cursor means the last page.

### 4.3 Named queries (`connectors/reference-database/named-queries.ts`, the one list)

| `name` | Parameters (declared kinds) | Result |
|---|---|---|
| `sites-for-project` | `projectId`: string, `^PRJ-[0-9]{3}$` | The sites of that project, retired included and marked |
| `projects-by-storyline` | `storyline`: `C` \| `D`; `includeRetired`: boolean | The projects of that storyline |

Both take an optional `after` cursor. On the mock wire, CON-25 adds `queryName` equal to the path name. Free text, an unknown name or any other property gives `bad_data` at the connector and 400 at the mock (FR-006).

### 4.4 Backend answer (`ReferenceAnswer`; `contracts/reference-data-bff.openapi.yaml`)

| `status` | Carries | When |
|---|---|---|
| `available` | `rows` (filtered by `canSee`), `nextCursor` | Normal read |
| `not_available` | `reason {code, text}` | `blocked_no_approved_data_class`, `blocked_location_not_recorded`, `database_unavailable` (slow past 1,000 ms, down, throttled, refused, breaker open), `database_bad_data` |
| `incomplete` | `reason {code: "cursor_unknown", text}`, no rows | The cursor is no longer recognised (A-03) |

`scope` and `sensitivity` are used by the backend to decide, and are not returned. When a returned page holds rows in a ring-fenced scope, one access log entry is written before the reply (section 9.1).

## 5. Reporting tool (CON-26, SYS-026)

| Name | Fields |
|---|---|
| `ReportAudience` | `scopes: ("network" \| "retail-facing")[]`, `highestSensitivity: "general" \| "sensitive"` |
| `ReportDefinition` (setting `report-audiences.json`) | `reportId` (`RPT-…`), `datasetId` (`DS-…`), `tables: ("commitment" \| "risk")[]`, `audience` |
| `PushInput` | `datasetId`, `pushId` (`^PUSH-…`), `records: ExportRecord[]`, `rules: ExportRowRules`, `beforeSend` |
| `ReportRow` | `rowId` (the record store id, a uuid), `sourceTable`, `scope`, `sensitivity`, `fields` (mapping as section 3.2 for commitment and risk) |
| `PushSent` | `datasetId`, `pushId`, `sentRowCount`, `refusedRows` |
| `PushOutcome` | `reportId`, `datasetId`, `pushId`, `sentRowCount`, `refusedRows`, `notExportableCount`, `notExportableInAudienceCount` (always 0 on a push that was sent) |
| `ReportStatus` | `reportId`, `status: "no_data" \| "ready" \| "refreshing" \| "failed"`, `link` |

**Seeded report**: `RPT-EXEC-001`, dataset `DS-EXEC-001`, tables `commitment` and `risk`, audience `{scopes: ["network"], highestSensitivity: "general"}` (Q2).

**A push is always a full snapshot** (**Decided (PF1)**); it takes no change point:
1. **May this person see the audience?** For every audience scope, `canSee(requester, scope, audience.highestSensitivity)` must be true, and a role must grant `export`. If not, the push is refused (`not_allowed` / `AUDIENCE-ACCESS`), logged, and **no call is made** (US3-7).
2. A record is in the snapshot when its scope is in `audience.scopes`, `canSee(audienceAccess, scope, sensitivity)` and `canSee(requester, scope, sensitivity)` are true (FR-009, A-07), and the export right allows it. `audienceAccess` is a `UserAccess` built from the audience: its scopes, `clearance[scope] = highestSensitivity`, `hubWideClearance: "general"`, role `executive`.
3. **A narrower export right must not replace the report** (**Decided (PF3)**, N2). `readSnapshotForExport` is given the audience and counts, in `notExportableInAudienceCount`, each record that is inside the audience (its scope is in `audience.scopes` and `canSee(audienceAccess, scope, sensitivity)` is true), that the requester may see, and that the export right removes. If the sum over the report's tables is above 0, the push is **refused**: `not_allowed` / `EXPORT-PARTIAL`, text `refused: your export right does not cover every record in this report (EXPORT-PARTIAL); nothing was sent`. One refusal entry is written to the access log (the count, never record content), **no call is made**, and the dataset keeps its last full load. The count in the refusal is the in-audience count, not `notExportableCount`, which also counts records outside the audience. An engager with the "own" right who is cleared to the audience is the case this closes.
4. Otherwise (the count is 0) the snapshot is sent, **even when it is empty**: an empty snapshot empties the dataset. `beforeSend` runs first, so an emptying push is logged too.

More than 5,000 rows is refused as in section 3.1 (`LOAD-SIZE`).

## 6. Settings (read only by each connector's `index.ts`, except where named)

| Setting | Values | Default | Rule |
|---|---|---|---|
| `CON24_MODE`, `CON25_MODE`, `CON26_MODE` | `simulated` \| `sandbox` \| `live` | `simulated` | `live` is refused by `selectConnectorMode` (F-002). `sandbox` is refused for CON-24 and CON-25, and for CON-26 unless `CON26_SANDBOX_SYSTEM` is set (FR-017) |
| `CON24_ADDRESS`, `CON25_ADDRESS`, `CON26_ADDRESS` | https URL | `https://127.0.0.1:3455`, `:3456`, `:3457` | Must be `https`. In simulated mode it must be loopback |
| `CON26_SANDBOX_SYSTEM` | text | empty | Named by a person (OI-02) |
| Request limit | `requestLimit {requests, unit}`, factory option | `SIMULATION_ONLY_REQUEST_LIMIT` = 1,000 a second in simulated mode (as CON-08, **Observed**), so a user gets 500 a second | The started system and every test use the default, except T-RATE-01, which passes 4 a minute (2 calls per user). Outside simulated mode a limit must be given or construction is refused (P-03) |
| Report audiences | `services/bff/src/config/report-audiences.json` (schema `contracts/report-audiences.schema.json` 1.0.0), read by the push gateway | one report | A missing or invalid file refuses every push (P7) |
| Limits | `connectors/<name>/settings.ts`: `ATTEMPT_TIMEOUT_MS 8000`, `RETRY_LIMIT 2`, `BACK_OFF_MS 500`, `CALL_BUDGET_MS 30000`, `BREAKER_FAILURES 5`, `BREAKER_OPEN_MS 30000`; `services/bff/src/reference-data/limits.ts`: `REFERENCE_CALL_LIMIT_MS 1000` | | DEC-F042-08. The breaker counts one failure per operation call, after its retries |

## 7. Rules each mock applies (its copy; SIM-MCK-16, CF-21: early warning only)

| Rule id | Mock | Rule |
|---|---|---|
| WM-01 | all three | Accept only an identity-mock JWT (`verifyMockToken`) with `simulated: true`, **`aud` equal to this mock's own audience** (`urn:srih:mock:warehouse`, `urn:srih:mock:database`, `urn:srih:mock:reporting`) and an `oid` that is a seeded hub user. Otherwise 401: the hub sign-in token and another target's token are refused. A seeded user who holds no hub role gets 403 |
| WM-02 | all three | Record each received request in the run's request log: request id, the token's `oid`, field names with their classes, and the row ids. Do this before validating (SIM-MCK-10) |
| WM-03 | warehouse, reporting | Mark a received row `never-receive` when its seed item has `mustExclude: true`, when its sensitivity is `restricted`, when its scope is in the seeded `access.ringFencedScopes`, or when it carries a field of class `opinion` |
| WM-04 | warehouse, reporting | Mark a received field `class-not-approved` when its class is not in the run setting `approvedDataClasses` (default `[]`) |
| WM-05 | warehouse | Rows are held one per `(loadId, sourceRecordId)`. The same `loadId` replaces that load's rows. `failAfterRows: n` keeps the first n rows, then answers 503 |
| WM-06 | reporting | A push replaces the dataset's rows, one per `rowId`. The report status is `ready` after a push with at least one row, `no_data` after an empty one |
| DB-01 | database | Return only rows where `userMaySee(user, scope, sensitivity)` is true for the token's person. `accessFilterOff: true` turns this off (A-09; test-only) |
| DB-02 | database | Paths and named queries only as in the contract. Free text, unknown names and undeclared parameters give 400 |
| DB-03 | database | Cursors are per run. A cursor from another run, or from before a reset, gives 400 `cursor_unknown` |

**Fault modes**: F-002's five (`down`, `slow` 10,000 ms, `throttled` 429 with Retry-After 30, `bad_data` malformed body, `duplicate` the same item twice) through `applyMockFaultToResponse`.
- `duplicate`, warehouse: the last row of the batch is **delivered twice**; WM-05 keeps one row per `(loadId, sourceRecordId)`, so the load reconciles (US6-5).
- `duplicate`, database: one row is repeated on the page. CON-25 drops the repeat by `rowId`.
- `duplicate`, reporting: one row is delivered twice; WM-06 keeps one.

**Separate test-only run setting** (warehouse mock), to force a failed reconciliation: `reconciliationFault: "extra_row" | "changed_value"`. `extra_row` holds one row under a new id; `changed_value` alters one field value of one held row, so the count agrees and the checksum does not (DS-14).

## 8. Seeds (`data/synthetic/seeds/sys-016.json`, `sys-025.json`, `sys-026.json`)

Each seed is built by script (`deriveMockSeed`; the row forms in a new `data/synthetic/wider-backend-forms.ts`, which `reconcileSeedWithPack` also uses). It passes F-003's `mock-seed.schema.json` and the profile `contracts/wider-backend-seeds.schema.json`. It carries the `SIMULATED DATA` marker and the `packVersion`. Every record carries `scope`, `sensitivity`, `responsiblePersonId`, `permittedViewers` and `dateOffset`.

In `sys-016` and `sys-026`, **`sourceRecordId` and `rowId` are the record store id** (the same uuid as the record's row in `sys-006`, for example `5eed0003-…`), not the pack item id. `itemId` stays the pack id. WM-03, T-SEED-08 and the answer key depend on this.

| Seed | Holds | At 2.10.0 (illustration; the count test computes the real numbers) |
|---|---|---|
| `sys-016` | A row for every pack `interaction`, `commitment` and `risk` in `network` or `retail-facing`; the 4 CON-24 filter plants; 2 fault fixtures. Nothing in `hub-wide` or `network-and-retail-facing` (A-08). `mustExclude: true` on every restricted record, every record in a ring-fenced scope, every record holding an opinion value, and every plant | 186 records + 4 + 2 = 192 |
| `sys-025` | 300 `reference-row` items (60 projects, 240 sites). At least 15 Retail-facing only, at least 15 Sensitive, at least 10 retired, and at least one of each in each table (A-06); 2 fault fixtures | 302 |
| `sys-026` | Every pack `commitment` and `risk` in `network` or `retail-facing` at General or Sensitive, as rows of `RPT-EXEC-001` (the ring-fenced ones `mustExclude: true`); the 4 CON-26 plants; 2 fault fixtures | 34 + 4 + 2 = 40 |

Each plant's `hubRecord` is the canonical record the hub would have read. A restricted plant is a `commitment` at level `restricted`. An opinion plant is an `interaction` holding a `sentiment`, for both targets (only interactions have opinion fields). A fault fixture never copies a `mustExclude` item.

**Test items seeded through the generator** (tasks feedback 1, constitution 1.6.0 P10; **Proposal** for how, the implementer records the mechanism in `S/implementation-notes.md`): (a) one Network General commitment owned by `own-G`, so `CT-WH-LOAD-OWN` and `CT-RP-PUSH-OWN-NARROWER` read their expected rows and refusal from `export-expectations.json` instead of creating a record at run time; (b) one eight-class item per target, holding one field of each data class, so T-DCF-01 reads the one field that passes and the 7 drops from the answer key. Neither counts toward the FR-026 totals or the plants; the count test names them.

**Routing** (`data/synthetic/config/seed-routing.json`; CR-F042-01). **Observed** in `seed-routing.json`: R1 to R16 are taken (R10 sends organisations, people, risks and more to `SYS-006`; R11 sends audit events to `SYS-010`; R12 to `SYS-013`, R13 to `SYS-023`, R14 to `SYS-020`, R15 to `SYS-005` and R16 to `SYS-022` were added by F-037, F-040 and F-033). **R1 to R16 stay as they are; the new rules take the next free ids, R17 onward.**
- R7 keeps `SYS-017` only.
- New R17: `reference-row` → `SYS-025`.
- New R18: `interaction`, `commitment`, `risk`; `scopes: ["network","retail-facing"]` → `SYS-016`.
- New R19: `commitment`, `risk`; the same `scopes`; `sensitivity: ["general","sensitive"]` → `SYS-026`.
- `connectorSystems` gains `"CON-25": "SYS-025"`.
- **Rule shape change**: `itemRules[]` gains an optional `scopes: string[]`, and `sensitivity` may be one value or a list (`derive-seeds.ts` `SeedRouting`, `routeItem`).

## 9. Logs and answer key

### 9.1 What the hub writes

| Entry | Where | Holds | Kept |
|---|---|---|---|
| Export access log entry (one per table per load or push; F-006 `logReturnedRows`, `action: "export"`) | The hub access log (`srih_accesslogentry`, append-only) | Who, when, record ids, `recordCount` = **the whole load or push's row count** | As audit history, seven years (DS-10, NFR-DAT-01) |
| `record.export` security event (sent by the same step) | F-008 outbox | `rows` = that total, so F-008's `mass_export` rule alerts **above 500 rows** (DS-19, NFR-SEC-D05; the setting `exportAlertThresholdRows`) | F-008's rule |
| Read entry for restricted, ring-fenced or opinion records read while building | Access log | As F-006 | Seven years |
| Ring-fenced reference rows returned (`action: "read"`, `receipt: "scope"`, `recordTable: "reference_projects"` or `"reference_sites"`, `recordCount`) | Access log, before the reply; if it cannot be written the answer is 503 `log_unavailable` | Who, when, table and count. No record ids: the log's id column takes uuids only (**Observed**) | Seven years |
| **`warehouse.load.reconciliation`** (one JSON line per load) | The backend's structured log (standard output), written by the load gateway | `loadId`, `loadTime`, `requestIdentifier`, acting user id, `sentRowCount`, `sentChecksum`, `reportedRowCount`, `reportedChecksum`, `outcome` | In this build, only as long as the process output (no hosted log store exists). **Proposal** DEC-F042-24: seven years when hosted (F-011), as audit history |
| `flow.failed` | F-008 outbox | `flowId=warehouse-load\|report-push\|reference-read;step;refusal;requestId` | F-008's rule |

### 9.2 Answer key (`data/synthetic/answer-key/`; FR-029)

**Per item** (`answer-key.json`, an `AnswerKeyRecord` for every item in the three seeds):
- `seededBackends`: every SYS the item is in.
- `expectedConnectorResults`: `{test, requester?, expected}`, where `test` is a `CT-` id of `test-strategy.md`, `requester` a seeded `hubUserId` (R-14), and `expected` one of `loaded`, `not-loaded`, `never-received`, `sent`, `not-sent`, `audience-may-see`, `audience-may-not-see`, `page:<n>`, `query:<name>:<params>`, `retired`, `counted once`, `bad_data; nothing passed on`.

**Per test** (`export-expectations.json`, new): `{test, requester, sourceRecordIds[], rowCount, contentChecksum}` for each load and push test, and `{test, requester, rowIds[]}` for each reference read test. The generator computes them over `sys-006` and `sys-025` with `userMaySee`, the role-rights table (export right) and the row rules of section 3.3, under the test-only list `["general"]`. Hub-only records the requester may export are included (R-01).

**`contentChecksum`** (`data/synthetic/export-checksum.ts`, used by the generator and the tests only): SHA-256 over rows sorted by `sourceRecordId`, holding `sourceRecordId`, `sourceTable`, `scope`, `sensitivity` and `fields`, **without `loadTime`**, with each date and date-time value replaced by its offset from T (the generator uses the pack's `calendarAnchorT`; a test uses that anchor shifted by the whole days the record store mock shifted its seed). It is stable between runs and changes when any id, label or content value changes. It checks that the right content was sent; `loadChecksum` (section 3.1) checks that the target holds what was sent.

**Never loaded**: the answer key is not read by `services/`, `connectors/` or `mocks/` (SYN-KEY-04).

## 10. Glossary terms proposed (owner: product owner; the agent does not edit the glossary)

Warehouse load, warehouse row, reference row, named query, report audience, report, report row, mock seed, answer-key entry (spec "Key Entities"). Code names used here: `WarehouseRow`, `ReferenceRow`, `NamedQueryRequest`, `ReportAudience`, `ReportDefinition`, `ReportRow`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/042-data-warehouse-database-and/spec.md` | changed at plan stage | see the G3 pack |
| `specs/042-data-warehouse-database-and/review/plan-feedback-1.md` | feedback 1 | see the G3 pack |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `packages/canonical-model/schemas/interaction.schema.json` | F-005 | `206c43ccd212` |
| `packages/canonical-model/schemas/commitment.schema.json` | F-005 | `3c0f2c9ad26b` |
| `packages/canonical-model/schemas/risk.schema.json` | F-005 | `3369156efc30` |
| `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` | F-003 (+ F-019, F-028 additive) | `ff7394d06516` |
| `data/synthetic/config/seed-routing.json` | pack 2.10.0 | `d9c1570eebd7` |
| `data/synthetic/seeds/sys-006.json` | pack 2.10.0 | `e2915cf1ab93` |
| `connectors/record-store/port.ts` | F-005 | `4b6aa100b2dc` |
| `packages/access-model/visibility.ts` | F-006 | `14fa8ac074c7` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
