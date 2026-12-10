# Data model (Phase 1) — F-033 Migration, import and knowledge capture

**Ready for review.** One spelling per identifier: the states, reasons and field names below are used unchanged in
`contracts/`, `plan.md` and the tests. Labels as in `research.md`. Every record carries the common fields of F-005
(`id`, `version`, `state`, `scope`, `sensitivity`, `responsiblePerson`) unless stated. Tables are in Dataverse
(records mock in simulated mode); **no F-033 component keeps a business record outside it** (P20).

## 1. Migration

### 1.1 Migration batch — `srih_migrationbatch` (existing table, extended by CR-F033-01 A)

| Field | Type, limit | Class | Rule |
|---|---|---|---|
| `source` | `aria-extract` \| `se-master-spreadsheet` | general | existing field, now an enum |
| `templateCode` | code from `migration.mappingTemplates`, ≤ 50 | general | fixed at start |
| `fileKind` | `organisations` \| `people` \| `history` \| `contacts` | general | from the template |
| `sourceName` | ≤ 200 | general | file name or workbook path; never the content |
| `status` | `staged` \| `checking` \| `checked` \| `loading` \| `loaded` \| `signed-off` | general | existing field, now an enum; §1.4 |
| `startedBy` | hub user reference | general-personal | the token user |
| `rowCount` | integer 0 to 2,000 | general | rows staged |
| `discardedColumns` | ≤ 60 names, each ≤ 100 | general | column names only, never values (P-02) |
| `signedOffBy`, `signedOffAt` | hub user, date-time | general-personal | set once (FR-015) |
| `reconciliation` | JSON `ReconciliationReport` ≤ 4,000 | general | snapshot written at sign-off |
| `scope`, `sensitivity` | common | — | default for rows; one the steward holds |

### 1.2 Migration row — `srih_migrationrow` (existing, extended by CR-F033-01 B)

| Field | Type, limit | Class | Rule |
|---|---|---|---|
| `migrationBatch` | batch id | general | existing |
| `rowNumber` | 1 to 2,000 (CSV file ≤ 1,000 rows; workbook table ≤ 2,000 rows; DEC-F033-06) | general | position in the file or table |
| `sourceKey` | ≤ 100 | general-personal | the template's key column (ARIA id or spreadsheet row id); used for re-import (FR-009) |
| `rowData` | JSON of mapped fields only ≤ 20,000 | restricted | existing; unmapped columns never stored (FR-003) |
| `checkResult` | `unchecked` \| `passed` \| `exception` | general | |
| `exceptionReason` | `organisation-not-matched` \| `duplicate-ambiguous` \| null | general | needs a steward action; automatic rejections (§1.5) are listed with the exceptions for the steward to see (Story 1 sc. 9) but need no action |
| `matchResult` | JSON `MatchResult` ≤ 2,000 | general | existing field; ids of records the steward may open only |
| `outcome` | `loaded` \| `merged` \| `rejected` \| null | general | exactly one at the end (FR-004) |
| `reason` | `person-has-left` \| `outside-your-scope` \| `required-field-missing` \| `organisation-not-matched` \| `duplicate-ambiguous` \| `interaction-incomplete` \| `rejected-by-steward` \| null | general | required when `outcome` is `rejected` |
| `stewardAction` | `accept` \| `merge` \| `reject` \| null | general | with `stewardActionBy`, `stewardActionAt`, `stewardNote` (≤ 500, general) |
| `chosenOrganisation`, `mergeTarget` | record ids | general | set by the steward's action, read as the steward first |
| `verified` | boolean | general | existing field: `true` when a steward acted on the row |
| `loadedRecord` | record id | general | the record created or merged into |
| `conflicts` | JSON `ConflictLine[]` ≤ 8,000 | as the fields held (max `general-personal`; `opinion` for an ARIA notes column, shown only with the column profile) | FR-007 |
| `scope`, `sensitivity` | common | — | from the mapping or batch default (FR-008) |

`MatchResult`: `{ kind: "new" | "matches-record" | "matches-row", target?: id, targetName?: ≤ 200, reason?:
"same-work-email" | "same-name-and-organisation" | "same-organisation-name" }`. `targetName` is the display name of a
record the steward may open, never of any other. The three `reason` values are exactly those of the contract's
`MatchResult.reason` (T002; `same-organisation-name` is the match rule for an organisation). **A record the steward
may not open is never a target** and is never named (FR-005).

`ConflictLine`: `{ recordKind: "person" | "organisation", record?: id, recordName?: ≤ 200, row: id, field,
spreadsheetValue?, ariaValue?, hubValue?, masked?: boolean, kept: "spreadsheet" | "hub" }`. `row` (the migration row)
is required. `masked` is true when the field is column-secured and the user lacks the profile; the values are then
null. An ARIA value that fills an empty field is not a conflict (FR-007).

### 1.3 Mapping template — setting `migration.mappingTemplates` (CR-F033-02 D)

`{ code, source, fileKind, targetTable: "account" | "contact" | "srih_interaction", keyColumn, columns: [{
sourceColumn, hubField, required }] }`, ≤ 10 templates, ≤ 60 columns each. Defaults shipped (**Proposal**, field
names are F-014 and F-016 fields):

| Code | Source | File kind | Maps (source → hub) |
|---|---|---|---|
| `aria-organisations` | `aria-extract` | `organisations` | `OrgId` → key; `OrgName` → `name`*; `ParentOrg` → `parentOrganisation` (by name); `OrgType` → `organisationType` |
| `aria-people` | `aria-extract` | `people` | `ContactId` → key; `FirstName` → `givenName`; `LastName` → `familyName`*; `Organisation` → `organisation`* (by name); `Title` → `positionTitle`; `Email` → `workEmail`; `Phone` → `workPhone`; `Status` → `personStatus` |
| `aria-history` | `aria-extract` | `history` | `ActivityId` → key; `Date` → `occurredAt`*; `Type` → `interactionType`*; `Subject` → `subject`*; `ContactIds` → people (by `ContactId`, role from `Role`); `StaffEmail` → internal person; `Notes` → `notes` (opinion, column-secured) |
| `se-contacts` | `se-master-spreadsheet` | `contacts` | `Row` → key; `First name`, `Surname`*, `Organisation`*, `Position`, `Work email`, `Work phone` as above. `Comments` and `Status colour` are **not mapped** (DEC-F033-05) |

\* required (FR-004). Any column not listed — including any identifier, health or personal-contact column — is
discarded and named in `discardedColumns` (FR-003, REG-009).

### 1.4 Batch states

```
staged ──check steps──► checking ──last row checked──► checked ──load steps──► loading ──last row──► loaded ──sign-off──► signed-off
```

- `checked` → `loading` is refused while any row has `checkResult: exception` and no `stewardAction`
  (`exceptions_open`, 409), and, for a `people` batch from `aria-extract`, while no `contacts` batch of the same scope
  is `loaded` or `signed-off` (`spreadsheet_first`, 409; ADR-F033-02).
- Steward actions are allowed in `checked` only. A `signed-off` batch refuses every change and load (FR-015).
- Sign-off requires `loaded` and a reconciliation whose counts balance (§1.5).

### 1.5 Row outcomes

| Check | Automatic result | Load result |
|---|---|---|
| Person left | `rejected`, `person-has-left` | not loaded |
| Scope not held by the steward | `rejected`, `outside-your-scope` | not loaded |
| Required field empty | `rejected`, `required-field-missing` | not loaded |
| Organisation not matched | exception `organisation-not-matched` | steward `accept` with `chosenOrganisation` → `loaded`, verified; `reject` → `rejected-by-steward` |
| One clear duplicate | `passed`, `MatchResult.matches-record` | `merged`; target's `verified` unchanged; filled fields in its history (A-09) |
| Ambiguous duplicate | exception `duplicate-ambiguous` | `merge` with `mergeTarget` → `merged`; `accept` → `loaded` as new; `reject` |
| History incomplete (F-016 confirm rules not met, or a person not loaded) | `rejected`, `interaction-incomplete` | not loaded |
| Already loaded in an earlier batch (same `sourceKey`, same source, record still held) | `passed`, `matches-record` | `merged` with no change (FR-009) |
| Otherwise | `passed`, `new` | `loaded`; record `verified: false` unless a steward acted (FR-013) |

`ReconciliationReport` (FR-014): per table written (`contact`, `account`, `srih_interaction`, `srih_link`):
`{ table, sourceRows, loaded, merged, rejected, recordsCreated }`, and `balanced = sourceRows == loaded + merged +
rejected` for every table.

## 2. OneNote import

### 2.1 Capture item additions (`srih_captureitem`, CR-F033-03)

| Field | Value |
|---|---|
| `sourceType` | new value `onenote-page` |
| `sourceReference` | the page id (≤ 2,000) |
| `sourceTitle` | page title ≤ 200, `sensitive` (new optional field) |
| `sourceChangedAt` | page last-changed date-time (new optional field) |
| `noteText`, `proposedSummaryAndFields` | **empty** for `onenote-page` until the user opens it; page text is never stored on the item |
| `scope`, `sensitivity` | F-018's `captureAccessOf()` defaults for the user (A-07 pattern) |

States are F-018's: `new` → `confirmed` | `dismissed`. On `confirmed`, the page content is stored once as a document
(CON-05, parent the interaction, `hubDocumentId` derived from the capture item id so a repeat is safe). On
`dismissed`, the F-018 minimum only (FR-019).

### 2.2 Import step result

`{ created: n (0 to 20), skipped: [{ pageRef, reason: "already-imported" }], notImported: [{ pageRef, reason:
"bad_data" | "too_large" }], next: cursor | null }`. These are exactly the contract's values (T002). `no-text-found`
is **not** a `notImported` reason: a page with no text still creates the item, with the note "no text found" (P-06),
so it counts in `created`; `bad_data` and `too_large` create none (FR-021).

## 3. Knowledge capture session

### 3.1 Session — `srih_knowledgesession` (existing, extended by CR-F033-01 C)

| Field | Type, limit | Class | Rule |
|---|---|---|---|
| `title` | ≤ 200 | general | |
| `participant`, `facilitator` | hub user references | general-personal | existing; facilitator = token user |
| `date` | date | general | existing: the planned date |
| `heldOn` | date | general | set by "held" |
| `status` | `planned` \| `held` \| `proposed` \| `confirmed` \| `closed` | general | P-08 |
| `transcriptLink` | document reference | general | existing |
| `recordsProposed`, `recordsConfirmed` | integer | general | existing |
| `spotCheckBy`, `spotCheckAt`, `spotCheckNote` (≤ 500) | | general-personal | |
| `scope`, `sensitivity` | common | — | set by the facilitator within their own (A-07) |

```
planned ──held──► held ──document attached + proposals asked──► proposed ──no proposal open──► confirmed ──spot-check, close──► closed
```

`held` needs `heldOn` ≤ today. Proposals may be asked only when a document is attached. A session moves to
`confirmed` automatically when its last open proposal is decided. `close` requires `confirmed` and a spot-check
(A-10). With the AI unavailable the session stays `held` with its document and records are entered by hand (FR-026);
a person may then record the spot-check and close it from `held` only when no proposal exists (**Proposal**).

### 3.2 Session proposal — `srih_sessionproposal` (new table, CR-F033-01 D)

| Field | Type, limit | Class | Rule |
|---|---|---|---|
| `knowledgeSession` | session id | general | parent |
| `proposalKind` | `person` \| `interaction` \| `issue` \| `state-of-play` | general | FS-KCS-02 |
| `proposedValues` | JSON ≤ 8,000 | opinion | shown "AI suggested"; column-secured fields kept apart |
| `sourcePassage` | ≤ 1,000 | sensitive | FS-AIG-03 |
| `linkTo` | record id | general | an existing person found by FS-REG-02 over records the **participant** may open (Story 5 sc. 6) |
| `status` | `open` \| `accepted` \| `edited` \| `rejected` | general | decided by the participant only |
| `decidedBy`, `decidedAt` | | general-personal | |
| `createdRecord` | record id | general | exactly one per accepted or edited proposal |
| `scope`, `sensitivity` | the session's | — | |

## 4. Excel export

### 4.1 Export list registry (`services/bff/src/exports/export-lists.ts`, shared)

`ExportList = { listId, title, table, columns: [{ field, header, dataClass }], query adapter }`. Registered in this
feature: `stakeholders`, `organisation-people`, `risks`, `escalated-risks`, `commitments`, `capture-inbox`,
`removed-interactions`, `relationship-priority`, `migration-batches`. Later features register theirs. `listId`
pattern `^[a-z][a-z0-9-]{0,49}$`.

### 4.2 Workbook (in the user's drive; not a hub record)

- Path: `/me/drive/root:/<exports.workbookFolder>/<listId>.xlsx` (setting default `SRIH exports`, CR-F033-02 D).
- Worksheet `List`, table `SRIHList`: header row + rows, columns in the list's order, only allowed columns.
- Worksheet `About`, table `SRIHAbout` (two columns `item`, `value`): `list`, `filters` (JSON), `sort`, `exportedAt`,
  `leftOutColumns` (names), `leftOutRowCount`, `simulatedNote` ("SIMULATED DATA – not real records" while
  `CON07_MODE` is `simulated`; P-09).
- What may be written (Q5 interim A): columns of class `general` or `general-personal`; rows with `sensitivity:
  general` and a scope that is not ring-fenced. Everything else is left out and counted.

### 4.3 Export result (`ExportResult`)

`{ listId, workbookName, openUrl (https only), rowCount, leftOutColumns: string[], leftOutRowCount, refreshed:
boolean }`. Logged: F-006 access-log entry (`operation: export`, user, time, list, record ids) and a `record.export`
security event with `rows` (FR-032).

## 5. Connector forms (hub types returned by the ports)

| Port | Type | Fields |
|---|---|---|
| `NotesPort` (CON-06) | `Notebook` | `notebookRef`, `name`, `lastChangedAt` (owned only) |
| | `Section` | `sectionRef`, `notebookRef`, `name` |
| | `PageSummary` | `pageRef`, `sectionRef`, `title`, `lastChangedAt` |
| | `PageContent` | `pageRef`, `title`, `lastChangedAt`, `text` (≤ 100,000), `hasImagesOrAttachments` |
| `WorkbooksPort` (CON-07) | `WorkbookTable` | `columns: string[]`, `rows: (string \| number \| boolean \| null)[][]`, `workbookName` |
| | `WrittenWorkbook` | `workbookName`, `openUrl`, `rowsWritten`, `created: boolean` |

Full port contract: `contracts/notes-workbooks-ports.md`.

## 6. Seeds (pack 2.18.0)

Each item carries `scope`, `sensitivity`, `dataClass`, `responsiblePersonId` (seeded hub user), `permittedViewers`
(seeded hub users), `location` (`notebookRef`/`sectionRef` or `workbookPath`), `dateOffset` (days from T),
`realInterfaceForm` (Graph shape) and `mockSeedForm`, `simulatedMarking: true`. Schemas:
`contracts/notes-seed.schema.json`, `contracts/workbooks-seed.schema.json` (profiles of F-003's
`mock-seed.schema.json`). Minimum counts (Q7, FR-052; checked by TS-30):

| Seed or file | Minimum in the Local pack | Pilot count recorded |
|---|---|---|
| Notes (type 17) | 2 engagers' notebooks, pages over 18 months before T, uneven; each of the 3 note-quality levels; ≥ 1 injection trap page; CON-06 access plants; 2 fault fixtures | — |
| Workbooks (types 18, 14) | 1 S&E master spreadsheet (the spreadsheet side of every disagree plant); ≥ 1 type-14 spreadsheet; ≥ 1 earlier export workbook; CON-07 access plants; 2 fault fixtures | — |
| ARIA extract (type 19) | ≥ 1 of each: duplicate person, leaver, disagreement, missing or misspelt organisation; history rows | 40, 55, 30, 20 (SYN 9.5) |
| Unverified records at T (records seed) | ≥ 1 | 14 (SYN 9.4) |
| Transcript (type 20) | 1, with ≥ 1 injection trap | — |

## 7. Answer key — `data/synthetic/answer-key/migration-answer-key.json`

Schema `contracts/migration-answer-key.schema.json`. Entries: `seedItems[]` (backend, location, owner, tests with
expected results), `migrationRows[]` (file, row, expected `outcome`, `reason`, `mergeTarget`, `expectUnverified`,
`conflictLines[]`), `batches[]` (expected `ReconciliationReport`), `extractions[]` (page or transcript → expected
people, organisations, roles, type, topics, sentiment, decisions, commitments, issues, state of play, scope,
sensitivity), `plants[]` (access, fault, injection), `exports[]` (user, list → expected row ids, left-out columns and
row count). Written before the items; loaded by no hub or mock module (FR-055, SYN-KEY-04).

**SC-007 key rule (T002).** Q5 option A is final (the owner's decision, 10 Dec 2026). The `exports[]` entries follow
option A: an export carries only `general` and `general-personal` columns and rows; the left-out columns and the row
count in each entry are computed on that rule. Where `spec.md` still says "interim", the key and the tests follow
option A.

**F-014 note (T002).** F-014 already holds `source` and `verified` on people and organisations, so FR-013 needs no F-014
change: F-033 sets `source: "aria-extract"` or the spreadsheet source and `verified: false` from the batch (§1.5).

## 8. Messages (Proposal, UI-F033; DEC-F033-15)

| Code | Words |
|---|---|
| `spreadsheet_first` | "Load the S&E master spreadsheet for this scope first." |
| `exceptions_open` | "Act on every exception before you load." |
| `batch_closed` | "This batch is signed off and can't be changed." |
| `ai_unavailable` | "Suggestions aren't available right now. You can add records yourself." |
| `not_available_yet` | "This kind of record can't be added from a session yet." |
| `too_many_rows` | "This list has more than 10,000 rows. Narrow it with a filter, then export." |
| `export_left_out` | "Some columns or rows weren't exported because the workbook can't hold that information." |
| `refresh_overwrites` | "Refreshing replaces the list in your workbook. Changes you made to the list are lost." |

## Sources used

As `plan.md` "Sources used".
