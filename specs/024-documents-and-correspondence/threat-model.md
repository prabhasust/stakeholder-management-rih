# Threat model (D04) — F-024

**Ready for review.** Drafted by the agent; the security lead reviews (GTE-SEC-03). STRIDE per element and trust
boundary; LINDDUN per new data flow; extra cases for files and connectors. Every control names its test; the pass and
fail criteria are in `test-strategy.md`.

## Elements and trust boundaries

| Element | Boundary crossed |
|---|---|
| E1 Document screens (`apps/web/src/features/documents/*`) | browser ↔ backend (B1) |
| E2 Read doors (`api/document-doors.ts`): tab, page, history, settings | B1; backend ↔ CON-08 as the user (B2) |
| E3 Content door (`openDocumentContent`) | B1; backend ↔ CON-05 as the user (B3) |
| E4 Upload door (`uploadDocument`) | B1, B2, B3; CON-05 ↔ CON-12 as the user (B4) |
| E5 Change, link, removal and label-retry doors | B1, B2 (B3, B4 for label retry) |
| E6 Settings door (`changeDocumentSetting`) | B1, B2 |
| E7 Store changes: new columns and tables, RS-24 to RS-26, cascade selection (CR-F024-01, -02) | B2 |
| E8 CON-05 change: retention label, relabel, type codes (CR-F024-03) | B3, B4 |
| E9 "Edit in Microsoft 365" navigation | browser ↔ SharePoint, the user's own sign-in (B5) |
| E10 Pack, seeds, generated upload files, answer key | build time only |

## STRIDE

| ID | Element | Threat | Control | Test |
|---|---|---|---|---|
| T-01 | E2 | **Information disclosure**: a document the user may not open reaches a tab row, `total`, a filter value or a search result | F-006 read sequence as the user on every door; counts and filter values over returned rows only; held moves left out | TS-03, TS-04, TS-16 |
| T-02 | E2 | **Disclosure** through the role filter or a linked list: a hidden person or record named or counted | person links and records read as the user; hidden left out of lists, counts and history | TS-15, TS-18, TS-23 |
| T-03 | E2, E3 | **Disclosure / existence oracle**: a different answer for a hidden versus a missing document, record or link | one 404 body for hidden, missing and unknown; `file_missing` only after the document is allowed | TS-04, TS-07, TS-13, TS-19 |
| T-04 | E3 | **Disclosure**: bytes sent before or without the access decision, or to a refused repeat | decide, log (restricted), then download; a kept reply never for content; P7 repeat decided again | TS-19, TS-03 |
| T-05 | E3 | **Repudiation**: a restricted read not logged | F-006 logged read before the first byte; fail closed `log_unavailable` | TS-19 |
| T-06 | E3, E1 | **Tampering / elevation through content**: an uploaded HTML or script file runs in the hub's origin when opened | `Content-Security-Policy: sandbox`, `nosniff`, `Content-Disposition`; the hub never parses content (FR-006); allowed file-type list **plus a fixed deny-list** (`html`, `htm`, `xhtml`, `svg`, `js`, `mjs`, `xml`, `xsl`, `swf`, `hta`) that no administrator can lift (`setting_invalid`); the real web app opening a synthetic PDF inline is recorded in TS-19 | TS-11, TS-12, TS-19. Pass: deny-listed extension refused, response carries both headers. Fail: a script or markup type accepted, or a header missing |
| T-07 | E1 | **Tampering**: a title or file name with markup or an instruction (injection trap) rendered or acted on | text nodes only; no AI reads it here; agent never follows it (A4) | TS-11 |
| T-08 | E4 | **Elevation**: an Approver or Executive uploads; an Engager uploads as someone else | F-006 `create` with the caller as `responsiblePerson`; no responsible-person input on upload | TS-07 |
| T-09 | E4 | **Disclosure**: a document stored in a folder wider than its parent (wrong scope or level) | target folder from the parent read as the user; F-007 DS-03 parent check; RS-13 | TS-05 |
| T-10 | E4 | **Denial of service**: very large bodies or many uploads | 5,600,000-character route limit, 413 read no further; 4 MB decoded limit; per-client rate limit; one upload at a time per request | TS-06 |
| T-11 | E4 | **Tampering / loss**: a retry makes a second file or record; a record without its file | UUID v5 id; exactly-once store; change set with id read-back; no record before the store | TS-09, TS-10 |
| T-12 | E4 | **Information disclosure**: file content kept by the backend (memory dump, log, temp file, queue) | content never logged (BE-20); no temp file; no queue (Q6); buffer released after the call | TS-05, TS-09 |
| T-13 | E5 | **Elevation**: linking a document to a record of another scope or level (widening who can find it) | same scope and sensitivity rule for records and people (FR-009, FR-010); store copy RS-25 | TS-13, TS-14 |
| T-14 | E5 | **Tampering**: ending another document's link, or the parent link | the link read as the user must belong to this document; parent is a column, not a link | TS-13 |
| T-15 | E5 | **Elevation**: handing a document to someone who may not open it, to hide it | named user must open and update it (`responsible_cannot_hold`) | TS-21 |
| T-16 | E5 | **Repudiation**: a change with no history, or history edited | history row in the same change set; RS-26 refuses update and delete | TS-23 |
| T-17 | E5 | **Tampering**: a hard delete removes evidence | no delete door; F-007 has no delete; soft delete and archive only | TS-22 |
| T-18 | E6 | **Elevation**: a non-administrator changes the type list, file types or retention mapping | F-006 `create`/`edit` on configuration; hub administrator only | TS-12 |
| T-19 | E6, E8 | **Tampering**: a retention mapping to a record-declaring or unknown label | `setting_invalid` against F-008's list; F-008 refuses record labels (D-OD3-5) | TS-12, TS-27 |
| T-20 | E7 | **Disclosure**: the cascade moves a document because a linked (non-parent) person changed scope | cascade selects by `parentRecord` (CR-F024-02 A) | TS-24 |
| T-21 | E7 | **Disclosure**: during a move, the page shows old-folder data | `state: moving` with id only; lists leave it out | TS-24 |
| T-22 | E9 | **Elevation**: "Edit in Microsoft 365" offered to a user without update rights, or reaching a file the user may not open | `editAddress` only after F-006 `edit`; SharePoint enforces folder permissions with the user's own sign-in (NFR-SEC-A10) | TS-20; sandbox TS-34 |
| T-35 | E9, E1 | **Tampering / elevation**: a bad stored `url` (other scheme, other host) becomes the link "Edit in Microsoft 365" opens, or the opened page gets a handle on the hub window | the backend returns `editAddress` only when the stored `url` is `https` and on the SharePoint host of the configured tenant, else `null`; contract `format: uri` and pattern; the link has `rel="noopener noreferrer"` (`document-screens-ui.md`) | TS-20. Pass: a `javascript:`, `http:` or other-host `url` gives `editAddress: null` and no link; the link in the page has both `rel` words. Fail: any other value returned or a link without `rel` |
| T-23 | E8 | **Spoofing**: CON-05 or CON-12 called with a service identity for a user action | connector refuses a non-signed-in identity on user operations (F-007) | TS-27 |
| T-24 | E10 | **Disclosure**: real data or a real name in generated files | cast only; screening; footer and watermark; WVR-002 writing audit | TS-31 |
| T-25 | E2 | **Disclosure**: the word-search matches file content the user cannot see in the row | title-only match over rows read | TS-16 |

## LINDDUN (new data flows)

| Flow | Threat | Control | Test |
|---|---|---|---|
| F1 Upload of a file that may hold views about named stakeholders | **Unawareness / non-compliance**: opinion stored outside the record's protection | file takes the parent's scope and sensitivity and label (FS-ACC-07); privacy assessment D12 | TS-05 |
| F2 Person links with a role | **Linkability**: people linked to documents others cannot see | links shown only over records and people the user may open | TS-14, TS-18 |
| F3 Document history (who changed what) | **Identifiability**: staff activity visible | history visible only to users who may open the document; work actions only | TS-23 |
| F4 Restricted-read log | **Detectability** of who read what | access log is `report` class, compliance reviewers only (F-006) | TS-19 |
| F5 Label calls to SYS-010 | **Disclosure** beyond need | only the document id and label ids are sent (F-008 FR-019) | TS-27 |

## Residual risks for the security lead

- Mock results are not proof: real SharePoint folder permissions, labels and co-authoring are sandbox items (OI-F024-03,
  OI-F024-04, TS-34).
- A file stored without its record (record store failed, never retried) stays in its folder, labelled, outside the hub
  (OI-F024-06; F-033 reports it).
- An address made before a cross-scope move answers 404 afterwards (OI-F024-07); nothing leaks.
- No malware scanning in the hub for this build (spec A-06; **decided** DEC-F024-07, product owner as security lead, 10 Dec 2026). The hub relies on Microsoft 365's built-in malware detection in SharePoint, serves files sandboxed, and refuses risky types (T-06). A person confirms the SharePoint scanning in sandbox mode (sandbox hand-off, OI-F024-09, TS-35).

## Sources used

As `plan.md` "Sources used".
