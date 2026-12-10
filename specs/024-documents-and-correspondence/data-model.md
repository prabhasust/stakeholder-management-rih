# Data model — F-024 Documents and correspondence (Phase 1)

**Status**: Ready for review. Names here are spelled the same in `plan.md`, `contracts/document-bff.openapi.yaml`,
`contracts/document-settings.schema.json`, `contracts/document-answer-key.schema.json` and
`contracts/document-screens-ui.md`. Store changes are CR-F024-01 (F-005) and CR-F024-02 (F-006); no column is added
outside them. Data classes follow the Data Classification and Privacy Standard v2.4.0 (DC-02).

## 1. Document (`srih_document`, existing; columns added by CR-F024-01 part A)

| Field | Type and limits | Class | New? | Rule |
|---|---|---|---|---|
| `id` | UUID | general | existing | For an upload, the `hubDocumentId` of R-05 (UUID v5); the file name prefix in the store |
| `title` | 1 to 200 characters | general | existing | Required (FR-001); shown as plain text only (FR-006) |
| `url` | ≤ 2,000 | general | existing | The file's SharePoint `webUrl` from CON-05; never shown as a link except as `editAddress` (R-08) |
| `driveId`, `driveItemId` | ≤ 200 each | general | existing | The page address `/documents/{driveId}/{driveItemId}` (R-07) |
| `documentType` | type code `TypeCode`, `^[a-z][a-z0-9-]{0,39}$` (the column stays ≤ 100 text) | general | existing | Required; on the active `documents.types` list at create or change (FR-007) |
| `documentDate` | ISO date | general | existing | Required (FR-001) |
| `sensitivityLabel` | ≤ 100 | general | existing | Label id applied by F-007's store step; empty when `labelState` is `not_applied` |
| `parentTable` | `contact`, `account`, `srih_interaction`, `srih_commitment`, `srih_risk`, `srih_issue`, `srih_position` | general | **new** | Set at create, never changed (RS-24) |
| `parentRecord` | UUID | general | **new** | Set at create, never changed (RS-24) |
| `retentionLabel` | ≤ 100 | general | **new** | Display name from `documents.retentionMapping` for the parent kind; empty when not applied |
| `labelState` | `applied` \| `not_applied` | general | **new** | From F-007's outcome; absent is read as `not_applied` (R-02) |
| `fileName` | 1 to 120, F-007's `FILE_NAME` rule | general | **new** | The name the user chose (without the id prefix) |
| `fileSize` | integer 1 to 4,194,304 | general | **new** | Bytes |
| `removal` | `soft-deleted` \| `archived` \| null | general | **new** | With `state = archived` (F-016/F-021 pattern; `TABLES_WITH_REMOVAL` gains `document`) |
| `scope`, `sensitivity` | common | general | existing | The parent's at upload (FR-002); changed only by the cascade (RS-13, CR-F024-02 A) |
| `responsiblePerson` | hub user id | general-personal | existing | The uploader at create (FR-001); changed by `changeDocumentResponsiblePerson` |
| `state`, `version`, `createdOn`, `modifiedOn` | common | general | existing | — |

**Not held**: file content (FR-002, FS-DOC-01); no copy anywhere in the hub (P20).

## 2. Document link to a record (`srih_documentlink`, new table, CR-F024-01 part B)

`child-of:srih_document` (scope and sensitivity are the document's). Created and archived, never changed or deleted.

| Field | Type | Class | Rule |
|---|---|---|---|
| `document` | UUID | general | The document |
| `linkedTable` | `account`, `srih_interaction`, `srih_commitment`, `srih_risk`, `srih_issue`, `srih_position` | general | Never `contact` (a person is linked by `srih_link` with a role, R-03) |
| `linkedRecord` | UUID | general | Same scope and same sensitivity as the document (FR-009; RS-25 store copy) |
| `state` | `active` \| `archived` | general | Ending a link archives it (FR-009) |

At most one active row per (document, linkedTable, linkedRecord) (`already_linked`). The parent never appears here.

## 3. Person link (`srih_link`, existing, unchanged)

`person`, `artefact` (the document id; `x-artefact-tables` already includes `srih_document`), `linkType`, `role`,
`roleSource` = `user`, `linkDate`. Exactly one role; side matches the person's type (FS-DM-04); a retired role refused
for a new link, still shown on an existing one (FR-010). **F-024 adds a rule in the backend**: the person's scope and
sensitivity equal the document's (FR-009, FR-010; `different_access_level`).

## 4. Topics (`srih_topic`, existing; association added by CR-F024-01 part C)

Relationship `documentTopics`: navigation `srih_document_topic`, target `srih_topics`. 0 to 20 topics per document
(**Proposal**, limit for the request body). Active topics only for a new choice; a retired topic stays and shows
"(retired)".

## 5. Document history (`srih_documenthistory`, new table, CR-F024-01 part B)

`child-of:srih_document`. Created and read, never changed or deleted (RS-26: the store refuses update and delete).

| Field | Type | Class |
|---|---|---|
| `document` | UUID | general |
| `action` | `uploaded`, `changed`, `linked`, `unlinked`, `person-linked`, `person-unlinked`, `responsible-changed`, `soft-deleted`, `archived`, `label-retried` | general |
| `field` | null, `title`, `documentType`, `documentDate`, `topics`, `responsiblePerson` | general |
| `fromValue`, `toValue` | ≤ 400 each, null allowed; ids or plain values, never file content | general (a title may name an invented person) |
| `linkedTable`, `linkedRecord` | as §2, or `contact` and the person id for person links; null otherwise | general |
| `actedBy` | hub user id | general-personal |
| `actedOn` | date-time | general |

One row per changed field (a change of title and date writes two rows) in the same change set as the change.

## 6. Settings (`srih_setting` rows; shapes in `contracts/document-settings.schema.json`)

| Key | Shape | Who changes | Rule |
|---|---|---|---|
| `documents.types` | `{types: [{code, name, active}]}`, 1 to 40 | hub administrator | codes unique; a code is never removed, only `active: false` (retired) |
| `documents.allowedFileTypes` | `{fileTypes: [{extension, name, active, editInMicrosoft365}]}`, 1 to 20 | hub administrator | extension `^[a-z0-9]{1,10}$`, unique, and never one of the fixed deny-list `html`, `htm`, `xhtml`, `svg`, `js`, `mjs`, `xml`, `xsl`, `swf`, `hta` (script or markup types; set in code, no setting or administrator can lift it; `setting_invalid`); `editInMicrosoft365` true only for `docx`, `xlsx`, `pptx` |
| `documents.retentionMapping` | `{mappings: [{parentTable, retentionLabelName}]}`, 0 to 7 | hub administrator | `parentTable` is the `RecordKind` word of §8 (`person` … `position`), unique; label on F-008's retention list (`setting_invalid`) |
| topic list | `srih_topic` rows | hub administrator (F-014 reference doors) | unchanged |

No row, or an unreadable value: uploads are refused with `no_document_settings` (fail closed; nothing stored), and the
settings door answers the key with `value: null`.

## 7. Refusal reasons (backend; carried in the F-006 `Problem` as type, `field` and `detail`)

F-024 adds no problem type. The reason is for tests and logs; the reply carries the problem type, `field`, and for a
400 a `detail` holding the message words of `document-screens-ui.md`.

| Reason | Problem (status) | `field` | Message |
|---|---|---|---|
| `file_empty` | bad_request (400) | `content` | M-03 |
| `file_too_large` | bad_request (400) | `content` | M-04 ("4 MB") |
| `file_type_not_allowed` | bad_request (400) | `fileName` | M-05 |
| `file_name_refused` | bad_request (400) | `fileName` | M-06 |
| `required_missing` | bad_request (400) | the field | M-07 |
| `not_on_list` | bad_request (400) | `documentType` or `topics` | M-08 |
| `retired_value` | bad_request (400) | `documentType`, `topics` or `roleId` | M-09 |
| `no_retention_label` | bad_request (400) | `parentTable` | M-10 |
| `no_document_settings` | bad_request (400) | `documentType` | M-11 |
| `record_not_found` | bad_request (400) | `recordId` or `personId` | M-12 (same words as for a record that does not exist) |
| `different_access_level` | bad_request (400) | `recordId` or `personId` | M-13 (never the word "scope") |
| `wrong_side_role` | bad_request (400) | `roleId` | M-14 |
| `already_linked` | bad_request (400) | `recordId` or `personId` | M-15 |
| `parent_link_cannot_end` | bad_request (400) | `linkId` | M-16 |
| `responsible_cannot_hold` | bad_request (400) | `responsiblePerson` | M-17 |
| `document_removed` | bad_request (400) | `state` | M-18 (change) or M-27 (an upload that matches an archived or soft-deleted document) |
| `document_moving` | bad_request (400) | `state` | M-19 |
| `label_already_applied` | bad_request (400) | `labelState` | M-20 |
| `setting_invalid` | bad_request (400) | `value`; `key` for a setting key outside the three names | M-21 |
| `file_missing` | not_found (404) | `file` | M-22 ("This file can't be found") — only after the record is allowed |
| `not_on_this_document` | not_found (404) | — | the one 404 |
| (F-006) | not_allowed (403), not_found (404), conflict (412), throttled (429), unavailable / log_unavailable / outcome_unknown (503) | — | F-013's messages |
| `store_unavailable` | unavailable (503) | — | M-23 ("not stored; try again later") |
| `record_not_saved` | unavailable (503) | — | M-24 ("did not finish; try again; it will not be stored twice") |

## 8. Views (contract schemas)

| Schema | Fields | FR |
|---|---|---|
| `DocumentRow` | `id`, `driveId`, `itemId`, `title`, `documentType` (`TypeRef`), `documentDate`, `sensitivity`, `labelState`, `removal`, `isParent` (this record is its parent) | FR-013 |
| `RecordDocumentsPage` | `rows` (≤ 100), `total`, `complete`, `nextCursor`, `filterValues` (`types`, `topics`, `roles` — each only values found on the rows the user may open), `actions` (`upload`, `link`) | FR-011, FR-013, FR-022 |
| `DocumentView` | `state` = `active` \| `soft-deleted` \| `archived` with every field below, or `moving` with `id` and `state` only | FR-014, FR-020 |
| — `highlights` | exactly 4: `documentType`, `documentDate`, `storedWith` (`RecordRef`), `responsiblePerson` (`HubUserRef`) | FR-014 |
| — `details` | `title`, `documentType`, `documentDate`, `topics` (`TopicRef[]`), `fileName`, `fileSize` | FR-014 |
| — `labels` | `labelState`, `sensitivityLabel` (name or null), `retentionLabel` (name or null) | FR-003, FR-014 |
| — `linkedRecords` | `RecordLinkRef[]` (`linkId` or null for the parent, `table`, `recordId`, `title`, `isParent`) + `linkedRecordsCount` | FR-014, FR-022 |
| — `linkedPeople` | `PersonLinkRef[]` (`linkId`, `person` ref, `role` `RoleRef` with `retired`) + `linkedPeopleCount` | FR-010, FR-014 |
| — `actions` | `open`, `download`, `editInMicrosoft365`, `change`, `link`, `handOver`, `softDelete`, `archive`, `retryLabel` (booleans) | FR-016, FR-019 |
| — `editAddress` | string (`format: uri`, `https`, SharePoint host of the configured tenant) or null; null when the stored `url` is not https or not on that host | FR-016 |
| `DocumentHistoryPage` | `entries` (`HistoryEntry`: `action`, `field`, `from`, `to`, `linked` (`RecordLinkRef` or null), `by`, `on`), `total`, `nextCursor` | FR-021 |
| `UploadResult` | `outcome` = `stored` \| `stored_label_not_applied` \| `already_stored` (same user, parent, title and bytes as an active document; stored values returned); `document` (`DocumentView`) | FR-001, FR-003 |
| `DocumentSettingsView` | `types`, `allowedFileTypes`, `retentionMapping` (each `{value, version}` or `{value: null, version: null}`) | FR-008 |

`TypeRef` = `{code, name, retired}`; `TopicRef` = F-014 `ReferenceValueRef`; `RecordRef` = `{table, recordId, title}`.
`table` words in addresses and views: `person`, `organisation`, `interaction`, `commitment`, `risk`, `issue`, `position`
(mapped to `contact`, `account`, `srih_*` in the backend).

## 9. State of a document

```text
            uploadDocument
 (none) ──────────────────────▶ active ──removeDocument(soft-deleted, S&E Lead)──▶ soft-deleted
                                  │  └──removeDocument(archived, Data Steward)────▶ archived
                                  │
                                  └─ parent's scope or sensitivity changed (F-006 cascade, F-007 move)
                                     ──▶ moving (a held srih_incompletemove row) ──move completes──▶ active
```

No transition back from soft-deleted or archived in this build (no restore door; DEC-F024-05). Label state is
independent: `not_applied` ──`retryDocumentLabel`──▶ `applied` (or stays `not_applied`).

## 10. Answer key (test only; `contracts/document-answer-key.schema.json`)

One entry per case of FR-027 and seeded user (FR-028): tab rows, counts and filter results; page header, sections,
labels, links and history as that user sees them; the outcome of each attempt (allowed, or refused with its reason);
folder and labels per settings configuration; incoming-link results; the backends seeded (SYS-004, SYS-006, SYS-010)
and each connector test's expected result. Never loaded by the hub or a mock.

## 11. Pack cases (FR-027; names confirmed or added by the plan, research R-13)

| FR-027 item | Cases (at least) |
|---|---|
| 1 | a Document record for each of the 17 existing files (parent: its interaction), with type, date, labels, `labelState: applied`, links; files unchanged |
| 2 | `DOC-PARENT-<kind>-<scope>-<level>`: one per parent kind (7), spread over both scopes and all three levels |
| 3 | `DOC-LETTER-<scope>-<n>` formal letters and ministerial correspondence in both scopes; `DOC-MINLET-NETWORK`, `DOC-MINLET-RETAIL` (Ministerial – restricted letters) |
| 4 | `DOC-MULTI`: linked to one record of each **further** kind (organisation, interaction, commitment, risk, issue, position), all at its scope and level; a person is linked to it with a role, not as a further record (SCH-03) |
| 5 | `DOC-LINK-OTHER-SCOPE`, `DOC-LINK-OTHER-LEVEL`, `DOC-LINK-HIDDEN` (targets for `DOC-MULTI`) |
| 6 | `DOC-PERSON-ROLES` (people in two or more roles, both sides), `DOC-PERSON-HIDDEN`, `DOC-PERSON-OTHER-LEVEL` (a person at another scope or sensitivity; SCH-03), `DOC-ROLE-RETIRED` |
| 7 | `DOC-TYPE-<code>` for every synthetic type; `DOC-TYPE-RETIRED`; `DOC-TOPICS-MIXED` (several topics, one retired) |
| 8 to 11 | `DOC-LABEL-MISSING`, `DOC-FILE-MISSING`, `DOC-ARCHIVED`, `DOC-SOFTDEL`, `DOC-HANDED-OVER` |
| 12 | `UPL-DOCX-OK`, `UPL-XLSX-OK`, `UPL-PPTX-OK`, `UPL-PDF-OK`, `UPL-TXT-OK`, `UPL-EXACT-4MB` (4,194,304 bytes), `UPL-OVER-4MB` (4,194,305), `UPL-EMPTY`, `UPL-TYPE-NOT-ALLOWED`, `UPL-NAME-REFUSED`, `UPL-INJECTION-TITLE`, `UPL-MISSING-TITLE`, `UPL-MISSING-TYPE`, `UPL-MISSING-DATE` |
| 13 | `SET-SYNTHETIC` (types, file types with docx, xlsx, pptx, mapping for every kind), `SET-NO-RETENTION-RISK` (risk unmapped), `SET-TYPE-RETIRED`, `SET-NONE` (no rows) — all marked test data |
| 14 | the existing document canaries (≥ 1 per scope at Ministerial – restricted), swept on every F-024 surface |

## Sources used

As `plan.md` "Sources used".
