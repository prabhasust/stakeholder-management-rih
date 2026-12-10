# Research — F-024 Documents and correspondence (Phase 0)

**Status**: Ready for review. Every unknown in the Technical Context and every assumption the spec handed to the plan
(A-03, A-04, A-05, A-07, FR-008 "the plan names the route", FR-016 direct call, FR-017 page address, FR-023 type strip,
FR-027 "the plan confirms" the names) is decided below as a **Proposal** for G3, unless it says **Decided**. Facts read
from the merged code in this session (10 Dec 2026) are marked **Observed** with the file; reasoning is **Inferred**.

## R-01 — Doors: one document contract over F-006, following F-013, F-014 and F-023 conventions

- **Decision**: one contract, `contracts/document-bff.openapi.yaml`, 15 operations in the backend-for-frontend
  (5 read, 10 write) under three path roots that cannot collide with each other:
  `/api/v1/documents` (upload, and one document by `{driveId}/{itemId}`), `/api/v1/record-documents/{table}/{recordId}`
  (a record's Documents tab) and `/api/v1/document-settings` (the three settings). Every door runs F-006's read or
  change sequence (`access-reads.ts`, `access-changes.ts`, `withChangeLogged`) as the signed-in user, then the document
  rules of `data-model.md` §5. Conventions reused unchanged: F-013 record-door conventions RDC-01 to RDC-13, `Cursor`,
  `PageSize`; F-014 `IfMatch`, `HubUserRef`, `ReferenceValueRef`, `once()`; F-006 `Problem`, `RequestId`,
  `IdempotencyKey`; F-023's link-door shape (`POST …/{linkId}/end`, decided by `edit` on the owning record alone).
  (ADR-F024-01)
- **Rationale**: the same shape the F-014, F-021 and F-023 reviews passed; one access path (P7); no new framework (P3).
- **Alternatives**: F-013's generic record doors are read-only and cannot store a file. One path root for everything
  (`/api/v1/documents/settings`, `/api/v1/documents/for/…`) collides with `/api/v1/documents/{driveId}/{itemId}` when
  a drive id is the word `settings` or `for`; rejected.

## R-02 — Where the parent, retention label and label state are held (A-03)

- **Decision**: seven new columns on `srih_document` (CR-F024-01 part A, ADR-F024-02): `parentTable`, `parentRecord`,
  `retentionLabel`, `labelState`, `fileName`, `fileSize`, `removal`. All `general` (DC-02 classification in
  `data-model.md` §1; labels are general metadata, F-008 D-LBL). `parentTable` and `parentRecord` are set at create and
  never changed (new mock rule RS-24). `labelState` is `applied` or `not_applied`; a row with no value (a capture
  attachment written before CR-F024-05) is shown as "Label not applied" (fail safe; never shown as labelled).
- **Observed**: `document.schema.json` has title, url, driveId, driveItemId, documentType (≤ 100), sensitivityLabel,
  documentDate; `x-scope-rule: no-parent` (the store does not derive its scope from a parent). `TABLES_WITH_REMOVAL`
  in `connectors/record-store/mapping.ts:396` holds interaction and commitment, the two tables with a `removal` column.
- **Rationale**: the parent decides the folder (F-007 FR-003, FS-ACC-07) and is read on every Documents tab, so it is a
  column, not a link row; a document has exactly one. The retention label and label state are what the document page
  shows (FR-003, FR-014) without a CON-12 call per page (budget R-12).
- **Alternatives**: the parent as an `srih_link` row: links join a person to an artefact (F-005 `link-stricter`) and
  carry a role, so a non-person parent cannot be one. Reading labels from CON-12 on every page: one metered-free but
  slow call per view and a second source of truth; rejected. A separate label-state table: more than one column needs.

## R-03 — How document links to records and to topics are held (A-04)

- **Decision** (ADR-F024-03):
  - **Further records**: a new child table `srih_documentlink` (`child-of:srih_document`): `document`, `linkedTable`
    (`account`, `srih_interaction`, `srih_commitment`, `srih_risk`, `srih_issue`, `srih_position`), `linkedRecord`.
    Ending a link archives the row (the `srih_riskrelation` pattern, **Observed** `risk-relation.schema.json`,
    `services/bff/src/risks/risk-relations.ts`). The parent is never a row here; it is the document's own column.
  - **People**: the existing `srih_link` (person, artefact = the document, role) (**Observed** `link.schema.json`
    `x-artefact-tables` includes `srih_document`). A person is a parent kind (FR-001) but is linked afterwards only as a
    person with a role (FR-010), never through `srih_documentlink`. This is the "one rule for a person link" the G2
    record carries to the plan (SCH-01).
  - **Topics**: the existing many-to-many pattern of interaction topics, a new relationship `documentTopics`
    (navigation `srih_document_topic`, target `srih_topics`) in `ASSOCIATIONS` (**Observed** `mapping.ts:420`), and
    `expandTopics` widened from interaction to document (CR-F024-01 part C).
- **Rationale**: one child-table pattern already reviewed (F-023); person links already have roles and the role filter
  (FS-DM-05); topics reuse F-016's association so topic lists and retired-topic handling stay one definition (P3).
- **Alternatives**: one generic "document link" table for people, records and topics: forks `srih_link`'s role rule.
  Topic ids as a text column: no referential integrity, no retired-value check by the store.

## R-04 — The retention label is applied in F-007's store step (A-05; FR-003)

- **Decision** (ADR-F024-04, CR-F024-03): `StoreRequest` gains an optional `retentionLabelName`. The connector sends
  it with the sensitivity label in its existing single CON-12 `applyLabels` call (**Observed**: F-008's `LabelChange`
  already carries `sensitivityLabelId` and `retentionLabelName`, `audit-labels-port.ts:48-53`). The outcome stays
  `stored` or `stored_label_not_applied`; a refusal of the retention label by F-008's rules (not on the list, declares a
  record, monthly cap) is `stored_label_not_applied`. A new port operation `relabelDocument(context, ref,
  {retentionLabelName})` applies the folder's sensitivity label and the given retention label again, as the user, for
  the "try the label again" action (FR-003). F-024 makes no label call of its own (F-007 D1, FR-035).
- **Also in CR-F024-03**: `checkStoreRequest` refuses any document type outside a fixed list of seven
  (**Observed** `document-store-connector.ts:47-50, 612`). FR-008 makes the list a setting, so the connector accepts
  any type code of 1 to 100 characters matching `^[a-z][a-z0-9-]{0,99}$` (its column's limit); the backend checks
  it against the setting, whose codes are at most 40 characters (`TypeCode`, `^[a-z][a-z0-9-]{0,39}$`).
- **Rationale**: one call, one place, the one the spec requires (FR-003 "Both MUST be applied in F-007's store step").
  A retry without the bytes: the hub keeps no copy (FS D12), so a relabel operation is the only way to retry.
- **Alternatives**: retry by storing again: needs the bytes, which the hub does not keep; rejected. A label call from
  F-024 through CON-12: breaks F-007 D1; rejected.
- **Port version**: 1.0.0 → 1.1.0 (additive).

## R-05 — What makes two uploads the same upload (FR-005; Q6 decided)

- **Decision** (ADR-F024-06): the backend works out `hubDocumentId` = UUID version 5 of the text
  `"{user object id}|{parentTable}|{parentRecord}|{title}|{SHA-256 of the file bytes}"` under a fixed F-024 namespace
  UUID. That id is the Document record's id and the file-name prefix F-007 already uses for exactly-once
  (`{hubDocumentId}--{fileName}`, DEC-F007-06, **Observed** `mapping.ts:42`, `store-once.ts:15-24`). A second upload
  with the same id: the store finds the same file (same bytes, success), and the record create finds the same id
  (read back; success). Exactly one file and one record. The id leaves out type, date and topics (FR-005's sameness
  rule), so: (a) the same file sent again with a different type, date or topics is a match and is answered
  `already_stored` with the stored values, the new ones not applied (M-26); (b) a match that is soft-deleted or archived
  is refused, `document_removed` (M-27), and is not brought back; (c) the same file sent to a second parent has a
  different id (the parent is in the text): a new file in that parent's folder and a new record. `Idempotency-Key` is also required, as on every write door
  (F-006 `createIdempotentReplies`), and a kept reply is given only after a fresh access decision (P7).
- **No queue** (Q6, **Decided** by the product owner, 10 Dec 2026, option A): if the document store is down, slow,
  throttled or sends bad data, nothing is saved or queued and no file is held; the user is told to try again. If the
  file is stored but the record store fails, the reply says the upload did not complete and a retry finishes it without
  a second file (`record_not_saved`). The F-018 precedent is the same id-first pattern (**Observed**
  `services/bff/src/capture/store-attachment.ts:27-31`).
- **Residual**: a file stored with no record (record store failed, user never retried) stays in its folder, labelled,
  visible only to that folder's audience in SharePoint and never in the hub. Named OI-F024-06 for F-033 (data quality)
  to report; not hidden.
- **Alternatives**: a random id per attempt: a retry makes a second file. An outbox: forbidden by Q6 and D12.

## R-06 — Settings and the route the hub administrator uses before F-034 (FR-008)

- **Decision**: three setting rows (F-005 `srih_setting`, value ≤ 4,000 characters, key pattern `^[a-z][a-zA-Z0-9.]*$`,
  **Observed**): `documents.types`, `documents.allowedFileTypes`, `documents.retentionMapping`, each in the shape of
  `contracts/document-settings.schema.json`. The fourth list, topics, is the existing `topic` reference list, changed
  through F-014's reference-value doors (`POST/PATCH /api/v1/register/reference-values/topic…`, **Observed**
  `register-reference-doors.ts`, `reference-values.ts:12`). **The route** for the three settings:
  `GET /api/v1/document-settings` (`getDocumentSettings`, any signed-in hub user with F-006 `view` on configuration)
  and `PUT /api/v1/document-settings/{key}` (`changeDocumentSetting`), decided by F-006 `create`/`edit` on the setting
  row (configuration class: hub administrator only), the pattern of F-023's `risk-settings-doors.ts` with `If-Match`
  being the row's version or `new`. A change applies to the next upload or tag; nothing is cached (R-12).
- **Retention mapping check**: every label named must be on F-008's retention list (`listRetentionLabels`, setting
  `retentionLabels`, **Observed** `connectors/audit-labels/index.ts:176`), else 400 `setting_invalid`.
- **Rationale**: one rights rule (F-006), one pattern (F-023), no new screen before F-034.
- **Alternatives**: F-006's `/api/v1/access/settings/{key}`: its keys are access settings only (**Observed**
  `access-settings-routes.ts:120, 214`). F-041's `refusalOfNonAdministrator`: a role-name check, a second rights
  definition (P3). Rejected.
- **Size check**: 40 types × (code 40 + name 60 + flag) and 20 file types and 7 mappings all fit in 4,000 characters;
  the schema's `maxItems` keep it so.

## R-07 — The document page address and incoming links (FR-017)

- **Decision**: the page address is `/documents/{driveId}/{itemId}`, the shape F-019 already writes (**Observed**
  `services/bff/src/assistant/answer-view.ts:105-108`, DEC-F019-09); **F-019 is unchanged**. F-024 registers the page
  with F-010's `registerFeaturePage("documents", …)`. The read door finds the Document record by `driveId` and
  `driveItemId` as the user. Hidden, missing and unknown give one 404 body.
- **Incoming links changed by CR-F024-06**: F-016 "View source" for a document answers the hub page address, not
  SharePoint's `webUrl` (**Observed** `source-view.ts:93` returns `openUrlOf(webUrl)`); F-014's documents section rows
  and F-018's stored-attachment rows link to the page.
- **Known limit** (Inferred): a cross-scope move gives the file a new item in another library, so an address made
  before the move answers 404 for everyone (nothing leaks). F-019 makes links from the current index; F-016's stored
  source keeps the old pair. Named OI-F024-07 for F-049 (scope change) and F-016's owner; not hidden.
- **Quick link**: F-050's row links to `/documents/for/{recordId}` (**Observed** `QuickLinkRow.tsx:41`), which would
  match the page address with drive id `for`. CR-F024-04 gives `QuickLinkRow` an `onDocuments` callback that opens the
  record's own Documents tab, as F-021's CR-F021-09 did for "Next steps"; the Documents link is drawn only then.

## R-08 — "Open", "Download" and "Edit in Microsoft 365" (FR-015, FR-016; NFR-INT-06)

- **Decision** (ADR-F024-07):
  - **Open and Download** go through the hub: `GET /api/v1/documents/{driveId}/{itemId}/content?disposition=inline|attachment`
    reads the record as the user (F-006), then CON-05 `downloadDocument` as the user, and streams the bytes with
    `Content-Security-Policy: sandbox`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store` and the stored
    file name. Risky types never get this far: `html`, `htm`, `xhtml`, `svg`, `js`, `mjs`, `xml`, `xsl`, `swf` and `hta`
    are refused in the allowed-list setting (a fixed deny-list; `setting_invalid`). `disposition=inline` with
    `sandbox` may stop a browser's built-in PDF viewer; TS-19 opens a synthetic PDF through the real web app and records
    what the browser does; if the viewer is blocked that is raised to the product owner as a finding, and no header is
    weakened to hide it. Malware: no scanning in the hub (DEC-F024-07, decided); SharePoint's built-in detection is
    relied on and a person confirms it in sandbox (TS-35). A restricted read is logged by F-006's logged-read step (`loggedReadOf`, `access-logging-steps.ts`)
    before any byte is sent, failing closed (`log_unavailable`). (**Observed**: no separate "D5" function exists;
    F-008 D5's restricted-read logging is F-006's logged read.)
  - **Edit in Microsoft 365**: the page view carries `editAddress`, the file's own SharePoint address with
    `?web=1&action=edit`, only when the file is Word, Excel or PowerPoint and F-006 allows `edit` on the Document record.
    The browser **navigates** to it (top-level, new tab). The web app makes no API call, holds no token for SharePoint
    and receives no data; SharePoint signs the user in itself and enforces the folder's permissions (NFR-SEC-A10).
- **Is it a direct call?** **No** (Inferred, IA-01): a direct call is the web app calling a Microsoft API itself. The
  IA-01 matrix would rule a direct call out here anyway (the data is sensitive and ring-fenced, rows 2 and 6). A
  navigation is listed in the plan's direct-call table for transparency, with the reason it is not one. The security
  lead confirms at G3 (DEC-F024-08).
- **A-07** (opening or downloading is a read, not an export): applied; the security lead confirms (DEC-F024-07).
- **Alternatives**: redirect to SharePoint for "Open": the hub could not log restricted reads (FS-ACC-08). A
  pre-authenticated download address handed to the browser: leaves the hub's access check and is forbidden by F-007
  (the address is followed once and dropped, **Observed** `document-store-connector.ts:350`).

## R-09 — Document history (FR-021; Story 6 sc. 5)

- **Decision** (ADR-F024-05): a new child table `srih_documenthistory` (`child-of:srih_document`, created and read,
  never changed): `document`, `action` (`uploaded`, `changed`, `linked`, `unlinked`, `person-linked`,
  `person-unlinked`, `responsible-changed`, `soft-deleted`, `archived`, `label-retried`), `field` (null or
  `title`, `documentType`, `documentDate`, `topics`, `responsiblePerson`), `fromValue`, `toValue` (≤ 400 each, ids or
  plain values, never file content), `linkedTable`, `linkedRecord` (for link rows), `actedBy`, `actedOn`. Written in the
  same change set as the change it records, as F-021's `srih_commitmenthistory` (**Observed** schema).
- **Shown**: newest first; a row naming a linked record or person the user may not open is left out and not counted
  (FR-022). Seven years: rows are never deleted (the store refuses deletes); retention itself is F-006 and F-008.
- **Alternatives**: F-006's access log: class `report`, compliance reviewers only, so it cannot feed the page. CON-08
  `readChangeHistory`: the audit call context only (F-014 pattern), not a user read.

## R-10 — Who may do what (FR-001, FR-016, FR-018, FR-019)

- **Decision**: no new grant. F-006 `ROLE_RIGHTS` on the `business` class decide every write on `srih_document`
  (**Observed** `role-rights.ts:39-118`, `kind-classes.ts` `srih_document: "business"`):
  - upload = `create` with the parent's scope and sensitivity and `responsiblePerson` = the uploader (Engager: own;
    Relationship Owner, S&E Lead, Data Steward: in scope; Approver, Executive: none);
  - change, tag, link, unlink, hand over, label retry, "Edit in Microsoft 365" = `edit` on the Document record;
  - soft delete = `delete` with condition `soft-delete` (S&E Lead); archive = `delete` with condition `archive` (Data
    Steward).
  - New tables `srih_documentlink` and `srih_documenthistory` get class `business` (CR-F024-02 part B); without a
    class F-006 grants nothing (P7).
- **Links**: decided by `edit` on the document alone, plus the target read as the user (F-023 B1 pattern); the target's
  scope and sensitivity must equal the document's (Q3). The store copies that rule (RS-25) as early warning.
- **Responsible person** (FR-018): the named user must be a hub user who may open the document and whose roles give
  `edit` on documents in its scope (F-014's `accessOfNamedUser` and `mayOpen`, **Observed** `register/owners.ts`, the
  F-023 FR-007 pattern).

## R-11 — The parent-change cascade follows the parent, not person links (FR-020)

- **Observed**: `mocks/record-store/scope-change.ts:139` `linkedDocumentIdsOf` picks the documents that move with a
  record by following `srih_link` rows whose person is the record. Under F-024 a person link carries a role and is not
  the parent, so changing a linked person's scope would move a document whose parent is another record. That breaks
  FR-020 ("a change to a linked record that is not the parent MUST NOT move the file") and FS-ACC-07.
- **Decision**: CR-F024-02 part A changes the cascade (F-006's rule, copied in the records mock RS-14) to pick the
  documents whose `parentRecord` is the record. F-024 builds no move (FR-020); this is the selection only.
- **Interim**: until the CR is approved, TS-24 is written and expected to fail, and the tasks stage keeps it blocking.

## R-12 — Lists, filters, budgets and the "being moved" state (FR-011, FR-013, FR-014, FR-020)

- **Decision**: a Documents tab reads, as the user: documents with `parentRecord` = the record; active
  `srih_documentlink` rows naming the record, then those documents by `whereIn` (100 per call); for a person, active
  `srih_link` rows with the person and an artefact in `srih_document`; for an organisation, the same over the
  organisation, its people and the units below it through F-014's `rollUpOf` (**Observed**
  `services/bff/src/register/roll-up.ts`, 300 cap). At most **500 documents** are read; beyond that `complete: false`
  and the screen says so. Order: document date newest first, then title, then id. Type, topic, date range and title
  keyword (every word, ignoring case, over titles already read; never file content) are matched by the backend over the
  rows read. The role filter reads person links as the user with `whereIn artefact` over the visible document ids, 100
  a call (F-023 B4 pattern). Counts and filter values are worked out over the rows returned only.
- **Held moves**: documents with a held `srih_incompletemove` row (`state = held`, read as the user, class `business`
  "hidden exactly where its Document is hidden", **Observed** `kind-classes.ts`) are left out of lists and counts; the
  page answers `state: moving` with no other field (FR-020; "nothing from the old folder").
- **Not cached**: settings, lists and labels are read on each call; nothing is kept across users (IA-12).
- **Budgets** (NFR-PERF-10, IA-11): `nfr-verification-plan.md`.

## R-13 — Pack, answer key and names (FR-027 to FR-030)

- **Decision**: `data/synthetic/document-items.ts` and `data/synthetic/document-answer-key.ts` (beside the existing
  `documents-seed.ts` and `documents-answer-key.ts`, **Observed**), wired into `generate-pack.ts` the way
  `risk-items.ts` is; agent-written text in `data/synthetic/config/document-plan.json` under WVR-002, screened and
  logged in `answer-key/writing-audit.json`. The answer key is `answer-key/document-answer-key.json` in the shape of
  `contracts/document-answer-key.schema.json`, written before the items. Pack version: the next free minor at this
  feature's rebase (base **Observed** `2.16.0`, so `2.17.0` unless another feature merges first; re-read at the first
  task). The 17 existing files and every earlier item are unchanged.
- **Names confirmed** (FR-027 "the plan confirms"): `DOC-MULTI`, `DOC-LABEL-MISSING`, `DOC-FILE-MISSING`,
  `DOC-ARCHIVED`, `DOC-SOFTDEL`, `DOC-HANDED-OVER` as written; added `DOC-PARENT-<kind>-<scope>-<level>`,
  `DOC-LETTER-*`, `DOC-MINLET-<scope>`, `DOC-LINK-OTHER-SCOPE`, `DOC-LINK-OTHER-LEVEL`, `DOC-LINK-HIDDEN`,
  `DOC-PERSON-OTHER-LEVEL` (the G2 carried item), `DOC-PERSON-HIDDEN`, `DOC-ROLE-RETIRED`, `DOC-TYPE-RETIRED`,
  `DOC-TOPICS-MIXED`, `UPL-<case>` upload inputs and `SET-<configuration>` settings configurations
  (`data-model.md` §7).
- **Upload input files**: written by the generator (`.docx`, `.xlsx`, `.pptx`, `.pdf`, `.txt` minimal valid files with
  the SIMULATED DATA footer; letters with the watermark), the 4,194,304- and 4,194,305-byte files built by padding a
  generated file, never committed as binaries beyond the generator's output folder (`data/synthetic/generated/uploads/`).

## R-14 — Screens on the design reference (FR-023, FR-026; P21)

- **Decision**: every screen composes `design/design-system.md` (**Observed** present on the base) §8 components and
  §13 rules; the Documents tab uses the §9 list pattern; the document page uses the §12.1 record-page pattern with
  F-021's `WorkRecordHighlights` (**Observed** `shared/records/WorkRecordHighlights.tsx`, exactly 4 facts); forms the
  §12.4 pattern. **No document kind colour token** exists (**Observed** `packages/design-tokens/tokens.ts:68-69` has
  interaction, commitment, issue, risk), and F-024 adds none, so document items carry **no type strip** (F-051 edge
  case), only the document icon and the word "Document" (FR-023).
- **Tabs**: person and organisation pages get a Documents tab (CR-F024-04, F-014 pages); the interaction page fills its
  existing `documents` slot; commitment and risk pages render a new `documents` slot (CR-F024-04). The issue and
  position pages are F-022's.

## R-15 — Tooling (exact)

**Observed** `package.json`: Node.js 24.18.0, npm 11.16.0 (engines); TypeScript 5.9.3; React and React DOM 19.3.1;
Vite 7.3.8; Vitest 4.0.15; @playwright/test 1.65.1; @axe-core/playwright 4.14.1; ESLint 9.39.1; tsx 4.20.6; ajv 8.17.1.
No new package. The UUID v5 is built with `node:crypto` (`createHash("sha1")`, RFC 9562 §5.5) in
`services/bff/src/documents/upload-id.ts`. F-023's `services/bff/src/risks/escalation-ids.ts` exports only
`escalationEventId(riskId, riskVersion)` (**Observed**), so it is not reused as is; the tasks stage checks whether its
v5 step can be shared without a change to F-023's file, and otherwise keeps the small F-024 function.

## Sources used

As `plan.md` "Sources used".
