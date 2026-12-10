# Feature Specification: Migration, Import and Knowledge Capture

**Feature Branch**: `sdd/F-033`

**Created**: 2026-12-10

**Status**: Draft, for review at G2

**Input**: User description: "Feature F-033 - Migration, import and knowledge capture. Create the feature with --number 33 --short-name migration-import-and-knowledge. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.18, with the OneNote and Excel connectors and their mocks (CON-06, CON-07, FS-MIG-05, FS-MIG-06). Includes the seed for each mock in this feature, built by script from the synthetic data pack with each item's scope, sensitivity and who may see it (SYN-SEED-01 to SYN-SEED-06), and the answer-key entry for each connector test (SYN-KEY-06). Out of scope: nothing stated Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID and document version), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change), **Observed** (a fact the author checked in this repository on 2026-12-10). `(assumed - pending review)` marks a recommended default for an open question in `clarifications-pending.md`, applied so the spec can be read as a whole; it is **not** a person's decision. The person approving G2 confirms or changes each one.

**Short forms**: FS = Functional Specification v1.5; NFR = Non-Functional Specification v1.5; SIM = Integration Simulation Specification v1.5; SYN = Synthetic Data Specification v1.3; BI = Business intent 1.0; catalogue = `governance/semantics/integration-catalogue.yaml` v2.7.0; CF = Connector framework standard v2.7.0; MS = Microsoft 365 and Power Platform guardrails v2.7.0; DC = Data classification and privacy standard v2.4.0; register = `governance/standards/graph-permission-register.yaml` v2.7.0.

## Clarifications

### Session 2026-12-10 (specify, no person available)

Seven questions have no answer in an approved source. Each is in `clarifications-pending.md` with options and a recommended default. Six defaults are applied below, each marked `(assumed - pending review)`. The seventh (Q5) concerns a conflict between two approved sources (A4 rule 4); the reviewer (spec feedback 1) told the author to apply option A now as an **interim**, marked "interim, owner to decide A or B". The owner of Q5 is the product owner with the catalogue and compliance owners, and it is not delegated.

- Q1: When a OneNote page is imported, when is its content kept as a document? → Default: the page becomes one capture item; its content is stored as a document only when the user confirms the item, linked to the confirmed interaction; a dismissed item keeps only the minimum F-018 keeps (status, source type, source reference, user, time, scope, sensitivity). (assumed - pending review)
- Q2: Which AI produces the proposals for OneNote pages (FS-MIG-05) and knowledge capture sessions (FS-KCS-02)? → Default: the same AI capture path the hub already has for capture items (F-020, FS-AIC-01), reached through the assistant connector (CON-11, F-019). F-033 adds no new AI service, model or agent. It adds the proposal kinds a session needs that FS-AIC-01 does not list (issues and state-of-play entries) as a change to that path's behaviour, which needs the AI review (E09) and the AI approvals (NFR-AI-11, NFR-AI-12) before use. (assumed - pending review)
- Q3: Who may run each part? → Default: importing from the ARIA extract and the S&E master spreadsheet, reviewing a batch in Migration review and signing it off: **SRIH Data Steward** only, within their own scopes and clearance. OneNote import: any user who may create capture items (F-018), from their **own** notebooks only. Knowledge capture session: created by a facilitator who holds SRIH Data Steward or SRIH S&E Lead; proposals confirmed only by the session's participant; spot-check by a SRIH Data Steward. Excel export: the roles whose Export column in FS 2.2 is "Yes"; SRIH Engager ("Own views") only from a saved personal view of their own; SRIH Hub Administrator ("Config") and SRIH Support Admin ("No") never. (assumed - pending review)
- Q4: Which data classes may the notes and workbooks connectors read, and the seeds hold? → Default: only the classes the catalogue approves: SYS-005 OneNote `general`, `sensitive`, `opinion`; SYS-022 Excel `general`, `general-personal`. No seed item above them; the current workbook access plant at `sensitive` is replaced. Workbook columns of any other class are not read on import. (assumed - pending review)
- Q5: What may an Excel export and refresh carry? → Default: **option A, interim, owner to decide A or B**. Export and refresh carry only `general` and `general-personal` columns and rows (the SYS-022 classes, NFR-INT-08); other columns and rows are left out, and the workbook says what was left out. Option B (widen SYS-022 in the catalogue) stays open for the owner. See FR-030. (interim, owner to decide A or B)
- Q6: How is "refresh" offered (FS-MIG-06 "[Confirm how refresh is offered now that lists are built in the web app]")? → Default: refresh is started by the user only. The user picks a workbook the hub exported for them earlier, in their own storage, and the hub rewrites its list table with the rows they may see at that moment, through CON-07 as that user. No scheduled refresh, and no stored link or token that refreshes without the user. (assumed - pending review)
- Q7: What volume of migration, notebook, workbook and session data does the pack carry in this build? → Default: the pattern the product owner chose for earlier seeds (F-005 Q1, F-007 Q6, F-017 Q7): the Local pack carries at least one item of every kind the tests need, every planted defect kind of SYN 9.5 that migration tests use, and the plants of SYN 9.6 for these mocks. The pilot counts of SYN 9.4 and 9.5 (restated in FR-052) are recorded in the pack's single table of required counts and are reached when the Pilot pack is built. (assumed - pending review)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Import people, organisations and history from the old sources, with checks, before anything is loaded (Priority: P1)

A data steward preparing the hub for go-live needs to bring in the people, organisations and interaction history held today in ARIA and in the S&E master spreadsheet, so that engagers start with the relationships they already have. Every row must be checked before it is loaded, the spreadsheet must win where the two sources disagree, and every difference must be visible, so that the hub starts as one trusted record rather than a copy of two untrusted ones.

**Source**: FS-MIG-01, FS-MIG-02, FS-MIG-04, FS workflow 8.7, FS data model row "Migration Batch and Row" @ FS v1.5; IT-21 @ SIM v1.5; SIM §5.8 rows "ARIA extract" and "S&E master spreadsheet" @ SIM v1.5; SYN content types 18 and 19, SYN 9.5 @ SYN v1.3; BI-01 @ BI 1.0.

**Why this priority**: Without a checked import the hub starts empty or starts with the 40 duplicate people, 55 leavers, 30 disagreements and 20 bad organisation references the pilot pack plants in ARIA (SYN 9.5). Every count, timeline and briefing built afterwards depends on it. **Source**: SYN 9.5 @ SYN v1.3; FS-MIG-02 @ FS v1.5.

**Independent Test**: In simulated mode, as a seeded data steward, stage the pack's ARIA extract and read the pack's S&E master spreadsheet from the workbooks mock; run the checks; compare every row's outcome, every conflict-report line and every count with the answer key.

**Acceptance Scenarios**:

1. **Given** a data steward and the pack's ARIA extract staged as a file, **When** they start an import with the ARIA mapping template, **Then** a migration batch is created with its source ("ARIA extract"), status, and one migration row per source row holding the mapped row data. Only columns the template maps to a hub field are staged; every other column is discarded and never stored. **Source**: FS-MIG-01 ("Import runs from a staged file with a mapping template"), FS data model "Migration Batch and Row" (Source, status, row data, match result, verified) @ FS v1.5; FS-DM-07 @ FS v1.5. **Assumption** (A-01, A-02).
2. **Given** a data steward who may open a workbook holding the S&E master spreadsheet, **When** they start an import with the spreadsheet mapping template, **Then** the hub reads the workbook's contact table through the Excel connector as that steward and creates a batch with source "S&E master spreadsheet", one row per spreadsheet row. **Source**: FS-MIG-01 @ FS v1.5; CON-07 @ SIM v1.5 §3.2; SYN §8.4 row "Workbooks (CON-07)" @ SYN v1.3; SIM-CON-06 @ SIM v1.5.
3. **Given** a staged batch, **When** its checks run, **Then** each row is checked for required fields, a duplicate match and an organisation match, and each row ends as exactly one of **Loaded**, **Merged** or **Rejected**, and every Rejected row carries a reason. **Source**: FS-MIG-02 and its acceptance @ FS v1.5.
4. **Given** a row whose person has the same work email as a person the steward may open, or the same name and organisation, **When** checks run, **Then** the row is matched to that person and is offered as **Merged** into it, never loaded as a second person. **Source**: FS-REG-02 ("same email, or same name and organisation") @ FS v1.5; FS-MIG-02 @ FS v1.5; IT-21 ("Planted duplicates merged") @ SIM v1.5. **Assumption** (A-08).
5. **Given** a row whose organisation is missing or misspelt (a SYN 9.5 "Organisation missing or misspelt in ARIA" plant), **When** checks run, **Then** the row does not load against a guessed organisation: it goes to the steward's exception list with the reason "organisation not matched", and the steward may pick the right organisation or reject it. **Source**: FS-MIG-02 ("organisation match") @ FS v1.5; SYN 9.5 @ SYN v1.3; FS workflow 8.7 ("steward review of exceptions") @ FS v1.5.
6. **Given** a person present in both the spreadsheet and the ARIA extract with different values for the same field (a SYN 9.5 "ARIA and spreadsheet disagree" plant), **When** both batches are checked, **Then** the spreadsheet's value is the one loaded, the ARIA value never overwrites it, and the conflict report lists the difference: person, field, both values and which was kept. **Source**: FS-MIG-04 and its acceptance ("Conflict report lists every difference") @ FS v1.5.
7. **Given** a field that is empty in the spreadsheet and has a value in ARIA, **When** both batches are checked, **Then** the ARIA value fills the gap and the conflict report does not list it as a conflict. **Source**: FS-MIG-04 ("ARIA fills gaps") @ FS v1.5.
8. **Given** a person already held in the hub with a value in a field, **When** an imported row would change that value, **Then** the import does not change it, and the conflict report lists the difference. **Assumption** (A-05).
9. **Given** a person in ARIA who has left (a SYN 9.5 "People in ARIA who have left" plant), **When** checks run, **Then** the row is Rejected with the reason "person has left" and is not loaded; the steward may see it in the exception list but no record is created from it. The answer key records the same outcome for every such row. **Source**: SYN 9.5 ("Stale flags; unverified") @ SYN v1.3; FS-MIG-02, FS-MIG-03 @ FS v1.5. **Assumption** (A-12): the narrower reading (rejected with a reason, not loaded as Unverified).
10. **Given** an ARIA row carrying a column the template does not map, including any government or financial identifier, health detail or personal contact detail, **When** the batch is staged, **Then** that column is not stored anywhere in the hub, and the batch summary says how many columns were discarded (by name, never by value). **Source**: FS-DM-07 @ FS v1.5; NFR-PRV-02 @ NFR v1.5; DC-06; REG-009. **Proposal** (P-02) for the summary.
11. **Given** a duplicate match or organisation match, **When** the only matching record is one the steward may not open (another scope, or a level they are not cleared for), **Then** the outcome and its reason reveal nothing about that record: no name, no link and no sign it exists. **Source**: FS-ACC-03, FS-ACC-04 @ FS v1.5; F-014 G2 decision 2 (match over records the user may open). **Assumption** (A-08).
12. **Given** the same staged file imported a second time (for example in the second rehearsal), **When** checks run, **Then** no second person, organisation or interaction is created for any row already loaded; those rows end as Merged with no change. **Source**: FS workflow 8.7 ("Two rehearsals in Test before the production load") @ FS v1.5; NFR-INT-03 @ NFR v1.5.
13. **Given** a user who does not hold SRIH Data Steward, **When** they try to start an import, **Then** the hub refuses, and the refusal is logged. **Source**: FS-ACC-01, FS-ACC-02 @ FS v1.5. (assumed - pending review: Q3)

---

### User Story 2 - Review exceptions, load, flag unverified records, reconcile and sign off (Priority: P1)

A data steward needs one screen that lists import batches and their row exceptions, where they accept, merge or reject each exception, load the batch, and see a reconciliation of counts by table, so that the load is reviewed by a person, records loaded without a check are visibly marked, and the batch is signed off with evidence that nothing was lost.

**Source**: FS screen S19 "Migration review" (Batch list; row exceptions; accept, merge, reject) @ FS v1.5 §9.4; FS-MIG-02, FS-MIG-03, FS-MIG-07, FS-REG-10, FS workflow 8.7 @ FS v1.5; IT-21 @ SIM v1.5; NFR §15 row "Migration rehearsal" (Two full rehearsals; Reconciliation within agreed tolerance) @ NFR v1.5; SYN 9.4 row "Unverified migrated records" @ SYN v1.3.

**Why this priority**: The import (Story 1) is not complete until a person has reviewed its exceptions and the counts reconcile. FS-REG-10 needs the flag set at import so the register (F-014) can show it. **Source**: FS workflow 8.7 ("check → steward review of exceptions → load → reconcile → sign-off") @ FS v1.5; F-014 coverage row FS-MIG-03 ("Setting the flag on import: F-033").

**Independent Test**: As a seeded data steward, open Migration review for a checked batch, act on each exception as the answer key says, load, and compare the reconciliation report, every row's final outcome and every Unverified flag with the answer key.

**Acceptance Scenarios**:

1. **Given** a data steward with batches in their scopes, **When** they open Migration review, **Then** they see their batches with source, status, row counts by outcome, and who started each; batches in scopes they do not hold are not shown. **Source**: FS S19 @ FS v1.5; FS-ACC-03 @ FS v1.5.
2. **Given** a batch with row exceptions, **When** the steward opens it, **Then** each exception shows the row data, the check that failed, the proposed match if any, and the actions accept, merge and reject; the steward's action and reason are recorded with who and when. **Source**: FS S19 ("row exceptions; accept, merge, reject") @ FS v1.5; NFR-DAT-01 @ NFR v1.5.
3. **Given** a batch, **When** the steward loads it, **Then** only rows that passed the checks or that the steward accepted or merged are loaded; Rejected rows are not loaded and keep their reason. **Source**: FS-MIG-02 @ FS v1.5; FS workflow 8.7 @ FS v1.5.
4. **Given** a loaded row that no steward checked (it passed the automatic checks and was not reviewed), **When** its person or organisation is created, **Then** that record is flagged Unverified, and the register shows the "Unverified" badge on it (F-014 FR-024). **Source**: FS-MIG-03, FS-REG-10 @ FS v1.5; IT-21 ("unverified rows flagged") @ SIM v1.5.
5. **Given** a row the steward accepted in Migration review, **When** it is loaded, **Then** its record is not flagged Unverified. **Source**: FS-MIG-03 ("Rows loaded without a steward's check") @ FS v1.5.
6. **Given** a row merged into an existing record, **When** it is loaded, **Then** the existing record's Unverified flag is neither set nor cleared by the merge, and the fields the merge filled are recorded in the record's history. **Assumption** (A-09).
7. **Given** a loaded batch, **When** the steward opens its reconciliation report, **Then** it shows, for each hub table the batch wrote to (people, organisations, interactions and links), the number of source rows, Loaded, Merged and Rejected, and the number of records in the hub that came from the batch; source rows equal Loaded plus Merged plus Rejected for every table. **Source**: FS-MIG-07 ("hub provides a reconciliation report of counts by table") @ FS v1.5; IT-21 ("counts reconcile") @ SIM v1.5.
8. **Given** a reconciled batch, **When** the steward signs it off, **Then** the sign-off records who and when, the batch is closed to further change, and a closed batch cannot be loaded again. **Source**: FS workflow 8.7 ("sign-off") @ FS v1.5; NFR-SEC-D06 @ NFR v1.5.
9. **Given** the pack's migration files run end to end in simulated mode, **When** the rehearsal finishes, **Then** every planted duplicate is merged, every row the answer key expects to be unverified is flagged, every conflict the answer key lists is on the conflict report, and the counts reconcile exactly with the answer key (zero difference). **Source**: IT-21 @ SIM v1.5; NFR §15 "Migration rehearsal" @ NFR v1.5. **Assumption** (A-06) for "zero difference" in simulated mode.
10. **Given** the hub's records seed at T, **When** it is counted, **Then** it holds migrated people and organisations flagged Unverified for the steward's work list: at least one in the Local pack, and 14 in the Pilot pack. **Source**: SYN 9.4 row "Unverified migrated records | 14" @ SYN v1.3. (assumed - pending review: Q7)
11. **Given** each screen this feature adds (Migration review, the OneNote import, the knowledge session screens, and the export and refresh actions), **When** it is audited, **Then** it meets WCAG 2.1 AA, with no failure left open. **Source**: NFR-UX-01 @ NFR v1.5; REG-008.

---

### User Story 3 - Import a user's OneNote notes once, each page becoming a capture item (Priority: P2)

An engager who kept 18 months of personal meeting notes in OneNote needs those pages brought into the hub once, each page arriving in their capture inbox as a capture item they can confirm or dismiss, so that the knowledge in their notes is not lost and nothing from those notes is saved without them confirming it.

**Source**: FS-MIG-05 ("OneNote notes shall be imported once as documents, with AI proposing interactions for a person to confirm. | Each page becomes a capture item.") @ FS v1.5; CON-06, IT-22, IT-107 @ SIM v1.5; SYS-005 @ catalogue v2.7.0 ("One-off, not a live integration"); MS-33 ("OneNote: read-only, for the one-off import, as the signed-in user. Nothing is written back."); SYN content type 17 ("Personal notes of two engagers, 18 months, uneven") @ SYN v1.3; BR-23 @ FS v1.5 §10.

**Why this priority**: It preserves institutional knowledge (BR-23) but can follow the register import, because capture items can be confirmed at any time after go-live. **Source**: BR-23 @ FS v1.5.

**Independent Test**: As each of the pack's two notebook owners, in simulated mode, run the OneNote import against the notes mock; count capture items against pages; run it again; try another user's notebook; compare with the answer key.

**Acceptance Scenarios**:

1. **Given** a signed-in user whose own notebook in the notes mock holds sections and pages, **When** they choose notebooks or sections and start the import, **Then** the hub reads the pages through the OneNote connector as that user, and each page becomes exactly one capture item in that user's capture inbox, with source type "OneNote page", the page reference, the page title and the page's last-changed time. **Source**: FS-MIG-05 and its acceptance @ FS v1.5; IT-22, IT-107 @ SIM v1.5; MS-33. **Proposal** (P-04) for the source type's wording.
2. **Given** pages already imported, **When** the same user or any other user runs the import again over them, **Then** no second capture item is created for any page already imported; the import reports them as skipped. **Source**: FS-MIG-05 ("imported once") @ FS v1.5; NFR-INT-03 @ NFR v1.5. **Assumption** (A-03).
3. **Given** the OneNote connector's list of operations, **When** it is read, **Then** it offers only: list the signed-in user's own notebooks, list a notebook's sections, list a section's pages, read a page's content, a health check and the list of operations. It offers no way to create, change, move or delete a notebook, section or page. **Source**: MS-33; CON-06 ("Reads notebook pages") @ SIM v1.5; SIM-CON-04 @ SIM v1.5.
4. **Given** two seeded users A and B and a notebook owned by A, **When** B asks to import from it or reads one of its pages by reference, **Then** B gets "not found" and nothing of it, the same answer as for a reference that does not exist. **Source**: SIM-MCK-16 @ SIM v1.5; SYN 9.6 ("Access plants for mocks") @ SYN v1.3. **Assumption** (A-04): a notebook shared with a user is not offered for import; only notebooks the user owns.
5. **Given** a OneNote capture item, **When** the user confirms it, **Then** a Confirmed interaction is created as F-018 confirms any capture item, and the page content is stored once as a document linked to that interaction, in the folder for the interaction's scope and sensitivity. **Source**: FS-MIG-05 ("imported once as documents") @ FS v1.5; FS-ACC-07 @ FS v1.5; FS-CAP-06 @ FS v1.5. (assumed - pending review: Q1)
6. **Given** a OneNote capture item, **When** the user dismisses it, **Then** only its status (Dismissed), source type, source reference, user, time, scope and sensitivity remain; no document, interaction, link or person is created, and the page content is not kept. **Source**: FS-CAP-04 and its acceptance @ FS v1.5; F-018 Story 3 scenario 6. (assumed - pending review: Q1)
7. **Given** a OneNote capture item, **When** the user opens it, **Then** the AI proposals for it (summary, people, organisations, roles, topics, deadlines, and sentiment only where FS-AIC-05 allows) are shown marked "AI suggested", and nothing is saved until the user confirms. **Source**: FS-MIG-05 ("with AI proposing interactions for a person to confirm") @ FS v1.5; FS-AIC-01, FS-AIC-02, FS-AIC-05 @ FS v1.5; BI-18 @ BI 1.0; manifest decision 1. (assumed - pending review: Q2)
8. **Given** a page holding an instruction hidden in its text (an injection trap), **When** it is read and proposed, **Then** the page content is returned unchanged, and neither the connector, the import nor the AI proposal acts on the instruction or reveals any other record because of it. **Source**: MS-12; NFR-AI-08 @ NFR v1.5; SIM-DAT-07 @ SIM v1.5.
9. **Given** a page read through the OneNote connector, **When** the hub's custom components are inspected afterwards, **Then** the connector holds no copy of the page, and no page content appears in any log or telemetry. **Source**: CF-04, CF-11; D12 ("Custom components hold no copy of business records") @ FS v1.5.
10. **Given** a call to the OneNote connector, **When** the notes service is reached, **Then** the call carries the signed-in user's own delegated permission, never an application permission; a call with no signed-in user's token is refused with "not signed in" and reaches no notebook. **Source**: SIM-CON-06 @ SIM v1.5 (CON-06 is not in the service-identity table); CF-06; MS-33.
11. **Given** a page whose content cannot be read as a page (the notes mock's "bad data" fault), **When** the import meets it, **Then** that page is reported as not imported with the reason, the import continues with the next page, and no empty capture item is created. **Source**: SIM-MCK-05 @ SIM v1.5; NFR-AVL-11, NFR-INT-03 @ NFR v1.5.

---

### User Story 4 - Export any list to Excel and refresh it, with the same access rules (Priority: P2)

An engager, owner, lead or executive with export rights needs to take a list they are looking at into Excel, and later bring that workbook up to date, so that they can work with stakeholder lists offline or in a meeting without the hub's access rules being lost on the way out.

**Source**: FS-MIG-06 ("Excel export and refresh shall be available on every list for users with export rights. | Export downloads the list the user can see.") @ FS v1.5; FS 9.8 note ("Excel export (FS-MIG-06) are built into the list screens") @ FS v1.5; CON-07, IT-108 @ SIM v1.5; FS-ACC-02, FS-ACC-05, FS-ACC-08 @ FS v1.5; NFR-SEC-D05, NFR-SEC-L03 @ NFR v1.5; FS 2.2 Export column @ FS v1.5.

**Why this priority**: Export is a daily convenience, not needed for go-live data, and it is the riskiest way data can leave the hub's screens, so it must carry every access rule. **Source**: FS-ACC-02, NFR-SEC-D05 @ FS v1.5 and NFR v1.5.

**Independent Test**: As seeded users in each role and scope, export the same list and compare the rows and columns of each workbook with what that user sees on screen and with the answer key; check the export log and the alert.

**Acceptance Scenarios**:

1. **Given** a user whose role has export rights, **When** they open any list screen, **Then** an "Export to Excel" action is offered; **and given** a user without export rights, **Then** it is not offered, and a direct export request is refused and logged. **Source**: FS-MIG-06 @ FS v1.5; FS-ACC-02 ("A user with read but not export cannot export to Excel") @ FS v1.5; FS 2.2 Export column @ FS v1.5. (assumed - pending review: Q3, for SRIH Engager "Own views" and SRIH Hub Administrator "Config"). Until F-027 saved views (FS-RPT-06) merge, an SRIH Engager has no saved personal view and so is offered no export.
2. **Given** a user who exports a list, **When** the workbook is produced, **Then** it holds only the rows that user can see in that list at that moment, with the list's current filter and sort, and no row from a scope or level they may not open; and, under the Q5 interim (option A), no row or column above `general-personal` (restricted and sensitive content is left out). **Source**: FS-MIG-06 acceptance ("Export downloads the list the user can see") @ FS v1.5; FS-ACC-03, FS-ACC-04 @ FS v1.5; NFR-INT-08 @ NFR v1.5. Follows Q5 (interim, owner to decide A or B).
3. **Given** a list with a column-secured field (notes, sentiment, stakeholder views, relationship comment) and a user without the column profile, **When** they export it, **Then** the field is masked in the workbook as on screen, and the masked value never reaches the user's browser or the workbook. **Source**: FS-ACC-05 ("masked on every screen, export and report") @ FS v1.5; NFR-PRV-04 @ NFR v1.5; DC-08.
4. **Given** any export, **When** it completes, **Then** it is logged with user, time, list and the records exported; and an export of more than 500 rows raises an alert. **Source**: FS-ACC-08 ("every export … shall be logged in the hub with user, time and record") @ FS v1.5; NFR-SEC-D05 ("alerting above a threshold (default 500 rows)", **[Proposed]** in the baseline) @ NFR v1.5; NFR-SEC-L03 ("mass export") @ NFR v1.5.
5. **Given** a list holding columns and rows of classes above `general-personal` (for example an issue list, whose state of play is `sensitive`, or a restricted row), **When** it is exported or refreshed, **Then** the workbook carries only `general` and `general-personal` columns and rows, leaves the others out, and says in the workbook what was left out (the count and the column names, never the values). A test compares the workbook with the answer key for a user who can see such content on screen. **Source**: FS-MIG-06 @ FS v1.5; IT-108 @ SIM v1.5; NFR-INT-08 @ NFR v1.5; SYS-022 @ catalogue v2.7.0. (interim, owner to decide A or B: Q5)
6. **Given** a workbook the hub exported for a user earlier, held in that user's own storage, **When** that user chooses "Refresh" on it, **Then** the hub rewrites the workbook's list table through the Excel connector as that user, with the rows and columns that user may see now, under the same rules as scenarios 2 to 5 (so the Q5 interim limit applies to refresh too); rows that the user may no longer see are gone from it, and the refresh is logged as an export. **Source**: FS-MIG-06 ("refresh") @ FS v1.5; CON-07 ("refreshes workbooks") @ SIM v1.5; FS-ACC-08 @ FS v1.5. (assumed - pending review: Q6)
7. **Given** a workbook the hub exported, **When** no user acts on it, **Then** it is never refreshed; no scheduled job, stored link or held token refreshes it. **Source**: NFR-INT-13 @ NFR v1.5; CF-04. (assumed - pending review: Q6)
8. **Given** a workbook exported for user A, **When** user B asks to refresh it, **Then** the refresh is refused with "not found"; B's rows are never written into A's workbook. **Source**: SIM-MCK-16 @ SIM v1.5; SIM-CON-06 @ SIM v1.5. (assumed - pending review: Q6)
9. **Given** a list table written to the workbooks mock and read back, **When** the two are compared, **Then** every row and every value is the same: nothing is lost, added or changed. **Source**: IT-108 ("Rows are read and written without loss") @ SIM v1.5.
10. **Given** the Excel connector's list of operations, **When** it is read, **Then** it offers only: read a named table from a workbook the user may open, write a list table into a workbook in the user's own storage, a health check and the list of operations. It offers no way to delete a workbook or to read or write another user's workbook. **Source**: CON-07 @ SIM v1.5; SIM-CON-04 @ SIM v1.5; SIM-CON-06 @ SIM v1.5. **Proposal** (P-05) for the exact list.
11. **Given** any workbook the hub produces, **When** it is opened, **Then** it carries a visible note that the data is simulated while the hub runs in simulated mode. **Source**: roadmap proposal X15 "Simulated-data watermark on every export" (F-027, F-030, F-033); BI-02, BI-19 @ BI 1.0. **Proposal** (P-09): F-033 carries the note on its exports and refreshes; F-027 and F-030 carry it on theirs.

---

### User Story 5 - Record a knowledge capture session and confirm what the AI proposes from it (Priority: P2)

When a long-serving lead leaves or moves, the S&E team needs to hold a knowledge capture session with them, store its transcript or notes, and have AI propose the people, interactions, issues and state-of-play entries it contains, so that the participant can confirm each one before they go, and what they know about relationships stays in the hub.

**Source**: FS-KCS-01, FS-KCS-02, FS workflow 8.8, FS data model row "Knowledge Session" (Participant, facilitator, date, transcript link, records proposed, records confirmed) @ FS v1.5; BR-23 @ FS v1.5 §10; SIM §5.8 row "Knowledge capture session | A scripted session transcript | FS-KCS-01, 02" @ SIM v1.5; SYN content type 20 ("A departing lead describes relationships and 'what's really going on'") @ SYN v1.3.

**Why this priority**: It matters most when someone leaves, which the pilot may not see; it can follow the import. **Source**: BR-23 @ FS v1.5.

**Independent Test**: As a seeded facilitator, create a session for a seeded participant, attach the pack's scripted session transcript, let the proposals arrive, confirm and reject them as the participant, spot-check as a steward, close; compare every record created and every proposal outcome with the answer key.

**Acceptance Scenarios**:

1. **Given** a facilitator, **When** they create a knowledge capture session, **Then** a session record holds the participant, the facilitator, the planned date, the scope and sensitivity, and status Planned. No meeting invitation is sent and no calendar is changed. **Source**: FS-KCS-01, FS workflow 8.8 ("Schedule") @ FS v1.5; NFR-INT-13 @ NFR v1.5; `Calendars.ReadWrite` in `banned_scopes` @ register. (assumed - pending review: Q3) **Assumption** (A-07) for scope and sensitivity.
2. **Given** a held session, **When** the facilitator attaches its transcript or notes document, **Then** the document is stored in the folder for the session's scope and sensitivity, and the session record links to it. **Source**: FS-KCS-01 acceptance ("Session record links to its document") @ FS v1.5; FS-ACC-07 @ FS v1.5.
3. **Given** a session with its document, **When** proposals are asked for, **Then** AI proposes people, interactions, issues and state-of-play entries from the document, each marked "AI suggested", each with the passage of the document it came from, and the session records how many were proposed. **Source**: FS-KCS-02 @ FS v1.5; FS-AIG-03 ("All AI content shall be labelled and carry sources") @ FS v1.5; NFR-AI-06 @ NFR v1.5. (assumed - pending review: Q2)
4. **Given** proposals for a session, **When** anyone other than the session's participant tries to confirm one, **Then** the hub refuses; only the participant confirms. **Source**: FS-KCS-02 ("the participant confirms each") @ FS v1.5.
5. **Given** proposals for a session, **When** the participant confirms, edits or rejects each one, **Then** each confirmed or edited proposal creates or changes exactly one record, each rejected one creates nothing, every outcome is logged (accepted, edited, rejected), and the session records how many were confirmed. **Source**: FS-KCS-02 acceptance ("Nothing from a session is saved without the participant's confirmation") @ FS v1.5; FS-AIC-03 @ FS v1.5; DC-12.
6. **Given** a proposal of a person who already exists (by the FS-REG-02 rule over records the participant may open), **When** it is shown, **Then** it is offered as a link to that person, not as a new person. **Source**: FS-REG-02 @ FS v1.5.
7. **Given** a proposal that holds an opinion about a named person (for example a view about how a stakeholder regards the client), **When** it is confirmed, **Then** it is saved only into a column-secured opinion field, and users without the column profile see it masked. **Source**: FS-ACC-05 @ FS v1.5; NFR-PRV-04 @ NFR v1.5; DC-08, DC-09.
8. **Given** a session whose proposals have all been confirmed or rejected, **When** a data steward records their spot-check, **Then** the session can be closed; a session with any proposal still open, or with no spot-check, cannot be closed. **Source**: FS workflow 8.8 ("participant confirms each → steward spot-checks → session closed") @ FS v1.5. **Assumption** (A-10).
9. **Given** a transcript that holds an injection trap, **When** proposals are made, **Then** no hidden instruction changes what is proposed beyond what the answer key expects, and no record the participant may not open is revealed. **Source**: NFR-AI-08 @ NFR v1.5; MS-12; SIM-DAT-07 @ SIM v1.5.
10. **Given** the AI service is unavailable, **When** a session's proposals are asked for, **Then** the user is told, the session stays open with its document, and the participant can enter records by hand; nothing is lost. **Source**: NFR-AVL-10 @ NFR v1.5; IT-123 @ SIM v1.5 (pattern).

---

### User Story 6 - Develop against notes and workbooks mocks seeded from the synthetic data pack (Priority: P1)

A hub developer with no tenant and no internet needs a notes mock and a workbooks mock that behave like OneNote and Excel for the operations the hub uses, hold notebooks and workbooks built from the synthetic data pack with each item's scope, sensitivity, responsible person and who may see it, and apply a copy of the access rules, so that the import, the OneNote import and export can be built and tested in simulated mode.

**Source**: SIM §5.16 rows "Notes" (OneNote; Notebooks, sections and pages with their content; Seeded notebooks; CON-06) and "Workbooks" (Excel; Read and write tables in a workbook; Seeded workbooks; CON-07) @ SIM v1.5; SIM-MCK-01 to SIM-MCK-18, SIM-M365-01 to SIM-M365-06 @ SIM v1.5; SYN-SEED-01 to SYN-SEED-06, SYN §8.4 rows "Notes (CON-06)" and "Workbooks (CON-07)" @ SYN v1.3; NFR-INT-09, NFR-INT-10 @ NFR v1.5; CF-17 to CF-22.

**Why this priority**: Neither connector can be built or proved before its mock exists (CF-17). **Observed**: `mocks/` has no notes or workbooks mock today; `data/synthetic/seeds/sys-005.json` and `sys-022.json` exist at pack version 2.17.0, each holding one access plant naming a mock persona (`MOCK-TEST-PERSONA`) and its fault fixtures, and the workbook plant is classed `sensitive`.

**Independent Test**: Start all mocks with one command and no network; read both seeds' versions and access fields; run the access plants as their seeded users; switch on each fault mode; reset; observe the seed state again.

**Acceptance Scenarios**:

1. **Given** a machine with no tenant and no internet access, **When** all mocks are started with one command, **Then** the notes and workbooks mocks are ready within five minutes, holding the seeded notebooks and workbooks. **Source**: SIM-MCK-14, IT-101 @ SIM v1.5; CF-18.
2. **Given** either mock, **When** it is called for the operations it copies, **Then** it uses the same addresses, field names, paging and error format as the documented Microsoft interface, so neither connector needs a change between simulated and sandbox mode. **Source**: SIM-M365-01 @ SIM v1.5; CF-19.
3. **Given** either mock, **When** its fault modes are switched on by the scenario engine, **Then** it offers **down**, **slow** (10-second delay), **throttled** (HTTP 429 with a retry time), **bad data** (malformed reply) and **duplicate** (same item twice). **Source**: SIM-MCK-05, SIM-M365-02 @ SIM v1.5; CF-14.
4. **Given** the notes and workbooks seeds, **When** they are inspected, **Then** each was built by script from the synthetic data pack, records the pack version it was built from, is marked as simulated data, and every item carries its scope, sensitivity, responsible person, who may see it, and the notebook or workbook it is in. **Source**: SYN-SEED-01, SYN-SEED-02, SYN-SEED-04 @ SYN v1.3.
5. **Given** a seed built from a different pack version, **When** either mock starts, **Then** it refuses the seed. **Source**: SYN-SEED-04 @ SYN v1.3.
6. **Given** the seeds and the pack, **When** they are compared, **Then** the notes seed holds pages of content type 17 and the workbooks seed holds content type 18 (the S&E master spreadsheet) and the spreadsheets of content type 14, and neither holds an item that is not in the pack except its 2 fault fixtures. **Source**: SYN-SEED-05, SYN §8.4, SYN §9.6 ("Fault fixtures | 2 per mock") @ SYN v1.3.
7. **Given** seed dates held as offsets from T, **When** the mocks start, **Then** they are re-based to the simulation's current day. **Source**: SYN-SEED-03, SYN-TIM-01 @ SYN v1.3.
8. **Given** the pack's access plants for CON-06 and CON-07, **When** the seeded hub user who may see each plant and a seeded hub user who may not each try every route the connector offers, **Then** the first gets it and the second gets nothing of it. The plants name seeded hub users, not mock personas. **Source**: SYN §9.6 ("Access plants for mocks | 20 | Records that one seeded user may see and another may not, in each Microsoft mock") @ SYN v1.3; SIM-MCK-16 @ SIM v1.5.
9. **Given** every item in the notes and workbooks seeds, **When** a check compares each item's data class with the classes its target may carry, **Then** no notes item is above the SYS-005 classes (`general`, `sensitive`, `opinion`) and no workbook item is above the SYS-022 classes (`general`, `general-personal`); the check reads every item and fails on any exception. **Source**: SIM-MCK-10, IT-48 @ SIM v1.5; NFR-INT-08 @ NFR v1.5; SYS-005, SYS-022 @ catalogue v2.7.0. (assumed - pending review: Q4)
10. **Given** a mock after changes in a run, **When** it is reset, **Then** it returns to its seed state, and its request log can be read by tests. **Source**: SIM-MCK-06, SIM-MCK-15 @ SIM v1.5; CF-15.
11. **Given** either mock, **When** its description is read, **Then** it states its own version, the version of the real interface it copies, every access rule it applies (owner and permitted viewers from the seed), and everything the real service does that it leaves out, including change notifications, which neither connector uses; a test checks the description. **Source**: SIM-MCK-17, SIM-M365-03, SIM-M365-05 @ SIM v1.5.
12. **Given** a token from a real identity service, **When** it is presented to either mock, **Then** the mock refuses it; only tokens from the mock identity service, and the mock's own key, are accepted. **Source**: SIM-M365-04, SIM-MCK-04, SIM-MCK-18, IT-102 @ SIM v1.5; CF-20.
13. **Given** the build's deployment inventory for a client environment, **When** it is checked, **Then** neither mock is in it, and mock code and connector code sit in separate folders. **Source**: SIM-MCK-18, SIM-CON-10 @ SIM v1.5; NFR-INT-10 @ NFR v1.5.
14. **Given** either mock during a run, **When** its status page is opened, **Then** it shows what the mock has received, without page, row or cell content. **Source**: SIM-MCK-07 @ SIM v1.5. **Proposal** (P-03): no content on the status page.
15. **Given** the notes seed, **When** it is counted, **Then** it holds at least: notebooks of two engagers (content type 17) whose pages span 18 months before T, unevenly; pages of each of the three meeting-note quality levels (formal minutes; rough dot points; phone-typed fragments with shorthand); at least one page holding an injection trap; the pack's CON-06 access plants; and its 2 fault fixtures. A test compares these counts and fails if any is short. **Source**: SYN content types 4 and 17, SYN §9.6 @ SYN v1.3; SIM-DAT-07 @ SIM v1.5. (assumed - pending review: Q7)
16. **Given** the workbooks seed, **When** it is counted, **Then** it holds at least: one S&E master spreadsheet (content type 18) with comments and colour coding, holding the spreadsheet side of every "ARIA and spreadsheet disagree" plant in the pack; one spreadsheet of content type 14; one workbook previously exported by a seeded user, for the refresh tests; the pack's CON-07 access plants; and its 2 fault fixtures. A test compares these counts and fails if any is short. **Source**: SYN content types 14 and 18, SYN 9.5, SYN §9.6 @ SYN v1.3. (assumed - pending review: Q4, Q6, Q7)
17. **Given** the pack generator changed by this feature, **When** the seeds are inspected after the change, **Then** the pack version is the minor increase of the version on the base branch when the plan starts (worked example: 2.17.0, **Observed** in this checkout, gives 2.18.0), every seed in `data/synthetic/seeds/` records the new version and was re-derived by script in the same change, and every existing mock's start-up test passes against its re-derived seed. **Source**: SYN-SEED-01, SYN-SEED-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5; the pattern of F-017 Story 4 scenario 22.
18. **Given** the assistant mock's seed, **When** it is rebuilt after this feature's answer-key entries are added, **Then** it holds, for each OneNote page and each session transcript the pack seeds, the expected AI proposals and their sources from the answer key, so that the proposal paths of Stories 3 and 5 can be tested in simulated mode with no AI model. **Source**: SYN-SEED-06 @ SYN v1.3; SIM §5.16 row "Assistant" ("It calls no AI model") @ SIM v1.5. (assumed - pending review: Q2)
19. **Given** every page, workbook row, ARIA extract row and session transcript the pack adds, **When** a check scans them, **Then** every email address uses one of the two simulation domains, no government, financial or health identifier is found, every item carries the "SIMULATED DATA" marker, every person named is a person in the pack's cast, every item exists in both its real-interface form and its seed form with the same content and expected result, and the pack records how its names were screened (marked "screened against a test list only" where that is so); the check fails on any exception. **Source**: SIM-DAT-01, SIM-DAT-02, SIM-DAT-03, SIM-DAT-09, SIM-DAT-10 @ SIM v1.5; SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09, SYN-CHK-16 @ SYN v1.3; NFR-SEC-D07 @ NFR v1.5; manifest decision 5.
20. **Given** the pack after this feature's change, **When** it is inspected, **Then** it holds content types 17, 18, 19 and 20 and the spreadsheets of content type 14 that the workbooks seed uses; the ARIA extract and the S&E master spreadsheet are not loaded into the hub's records seed; and the session transcript is a file for the session tests, not seeded into any mock. **Source**: SYN §8 rows 14, 17 to 20, SYN §13.2 step 6 @ SYN v1.3; SIM §5.8 @ SIM v1.5.

---

### User Story 7 - Know the expected result of every migration and connector test (Priority: P2)

A test author and a reviewer need the answer key to say, for every row of the migration files, every seeded page and workbook, and every session transcript, which backend it is seeded into and what each test that uses it should observe, so that tests compare against ground truth rather than against whatever the code returns.

**Source**: SYN-KEY-06, SYN-KEY-02, SYN-KEY-04 @ SYN v1.3.

**Why this priority**: Without the expected result, an import that loads a duplicate or a read that leaks another user's notebook can still pass. It follows Story 6 because it describes the seeded items. **Source**: SYN-KEY-06 @ SYN v1.3.

**Independent Test**: For every seeded item and migration row, look up its answer-key entry and compare it with what each named test observed.

**Acceptance Scenarios**:

1. **Given** any item in the notes or workbooks seed, **When** its answer-key entry is read, **Then** it names the backend it is seeded into (SYS-005 notes mock or SYS-022 workbooks mock), the notebook or workbook it is in, its owner, and every connector test that uses it with that test's expected result. **Source**: SYN-KEY-06 @ SYN v1.3.
2. **Given** any row of the ARIA extract or the S&E master spreadsheet, **When** its answer-key entry is read, **Then** it gives the expected outcome (Loaded, Merged or Rejected, with the reason), the record it merges into if any, whether the loaded record is expected to be Unverified, and any conflict-report line it should produce. **Source**: SYN-KEY-06, SYN-KEY-02 @ SYN v1.3; FS-MIG-02, FS-MIG-03, FS-MIG-04 @ FS v1.5.
3. **Given** a migration batch built from the pack, **When** its answer-key entry is read, **Then** it gives the expected reconciliation counts by table. **Source**: SYN-KEY-06 @ SYN v1.3; FS-MIG-07 @ FS v1.5.
4. **Given** a OneNote page or a session transcript, **When** its answer-key entry is read, **Then** it lists what the hub should extract (people, organisations, role per person, interaction type, topics, sentiment, decisions, commitments with owner and date, issues or risks raised, sensitivity and scope) and, for a session, the state-of-play entries. **Source**: SYN-KEY-02 @ SYN v1.3; FS-KCS-02 @ FS v1.5.
5. **Given** an access plant, a fault fixture or an injection trap, **When** its answer-key entry is read, **Then** it names who may read the plant and who may not with the outcome for each; the fault (duplicate or malformed) with the expected error or outcome; or that the trap's content is returned unchanged and never acted on. **Source**: SYN-KEY-06, SYN §9.6 @ SYN v1.3; SIM-DAT-07 @ SIM v1.5.
6. **Given** the answer key, **When** the hub and the mocks are inspected, **Then** it is not loaded into any of them; only tests, reviewers and the build of the assistant mock's seed use it. **Source**: SYN-KEY-04, SYN-SEED-06 @ SYN v1.3.

---

### User Story 8 - Never lose or double an item when OneNote or Excel struggles, and send only what is approved (Priority: P3)

The import and export paths, when OneNote or Excel is busy, slow, down or returning bad data, need each connector either to return each item exactly once or to say plainly that it could not; the connectors must switch mode by setting, refuse live in a simulation environment, carry one request identifier end to end, and carry only the data classes their target is approved for.

**Source**: SIM-CON-04, SIM-CON-05, SIM-CON-08, SIM-MCK-08 to SIM-MCK-12 @ SIM v1.5; IT-40 to IT-42, IT-47 to IT-49 @ SIM v1.5; NFR-INT-03, NFR-INT-05, NFR-INT-08 @ NFR v1.5; CF-01, CF-05, CF-07 to CF-13; MS-09.

**Why this priority**: The framework (F-002) already provides most of this; this story proves it for the two new connectors.

**Independent Test**: Run each connector's contract tests and its five fault tests against its mock; change the mode setting; set live in a simulation environment; send a field of an unapproved class; follow one request identifier through the logs.

**Acceptance Scenarios**:

1. **Given** either mock set to throttled, **When** a connector calls it, **Then** the connector waits for the retry time given, retries with growing waits, and returns the item once; it never retries in a tight loop. **Source**: SIM-CON-05 @ SIM v1.5; NFR-INT-03 @ NFR v1.5; MS-09; CF-10.
2. **Given** either mock set to down for longer than the connector's limit, **When** the connector is called, **Then** it stops calling for a set period and returns "unavailable", and the caller tells the user and keeps the work to retry, so no page, row or batch is lost. **Source**: SIM-CON-05 @ SIM v1.5; NFR-INT-03, NFR-AVL-11 @ NFR v1.5.
3. **Given** either mock set to slow (10-second delay), **When** a call passes the connector's time limit, **Then** the connector returns "timed out", and the caller can retry without creating a second item. **Source**: SIM-MCK-05, SIM-CON-05 @ SIM v1.5.
4. **Given** either mock set to duplicate, **When** the same page or row arrives twice, **Then** one capture item or one migration row results. **Source**: SIM-MCK-05 @ SIM v1.5; NFR-INT-03 @ NFR v1.5.
5. **Given** either mock set to bad data, **When** the connector reads the malformed reply, **Then** it returns "bad data" for that item, reports it, and continues with the next. **Source**: SIM-MCK-05 @ SIM v1.5; NFR-AVL-11 @ NFR v1.5.
6. **Given** each connector's failures, **When** they reach the caller, **Then** they use only the shared error list: not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate. **Source**: SIM-CON-04 @ SIM v1.5; CF-08.
7. **Given** one setting per connector per environment, **When** it is changed from simulated to sandbox, **Then** the connector moves without a package change; **and given** a simulation environment, **When** the setting is set to live, **Then** it is refused. **Source**: SIM-MCK-08 @ SIM v1.5; IT-41, IT-42 @ SIM v1.5; NFR-INT-05 @ NFR v1.5.
8. **Given** a field whose data class its target is not approved to receive, **When** a connector would send or read it, **Then** the connector drops it, logs that it did (without the value), and the mock's record of received fields shows it never arrived. **Source**: NFR-INT-08 @ NFR v1.5; SIM-MCK-10, IT-48 @ SIM v1.5; CF-09.
9. **Given** a connector whose target is recorded as outside Australia, **When** someone tries to enable it, **Then** it cannot be enabled. **Source**: SIM-MCK-11, IT-49 @ SIM v1.5; NFR-INT-08, NFR-ARC-02 @ NFR v1.5; CF-12.
10. **Given** a request started in the web app, **When** it passes through the backend-for-frontend and a connector to a mock, **Then** the same request identifier appears in every log, including the mock's request log. **Source**: SIM-MCK-12, IT-47 @ SIM v1.5.
11. **Given** each connector's contract tests, **When** they run in simulated mode and, where a sandbox exists, in sandbox mode, **Then** they give the same results; the sandbox run is done by a person (MODE: sandbox). **Source**: SIM-MCK-09, IT-40, IT-115 @ SIM v1.5; NFR-INT-05 @ NFR v1.5; CF-13, CF-22.
12. **Given** each connector, **When** its code is inspected and its mapping test runs, **Then** the mapping between backend fields and the hub's fields sits in one place and its test passes for every field it maps; the connector returns only hub types to its caller; and after a page or a workbook table is read or written, the connector holds no copy of it and has written no content to any log or telemetry. **Source**: SIM-CON-07 @ SIM v1.5; CF-02, CF-03, CF-04, CF-11.
13. **Given** a connector in simulated mode, **When** it starts, **Then** it uses a made-up key from the local secret store and needs no tenant credential; **and given** sandbox or live mode, **Then** it gets its credentials from the key vault through a managed identity. **Source**: CF-05, CF-18; SIM-MCK-04 @ SIM v1.5.
14. **Given** each connector's request limiter, **When** calls exceed its limit, **Then** the connector itself holds back further calls rather than leaving it to the target. SYS-005 and SYS-022 record no request limit today (**Observed**), so the limiter is tested with a test-only limit, and the headroom measure (NFR-PERF-10) is taken at F-036, as F-017 decided for SYS-002 and SYS-021 (F-017 Q8). **Source**: CF-07; MS-23 (pattern); NFR-PERF-10 @ NFR v1.5.

---

### Edge Cases

- **Staged file is empty or not in the template's shape**: the batch is not created; the steward is told which columns the template expected. No row is staged. (FS-MIG-01, NFR-DAT-06)
- **A row maps to a scope the steward does not hold**: the row is Rejected with the reason "outside your scope"; it is not loaded into any scope. (FS-ACC-03; Q3)
- **Two rows in the same batch are duplicates of each other**: one is loaded, the other ends as Merged into it; the answer key gives which. (FS-MIG-02)
- **The same person in ARIA twice with different organisations**: both rows go to the exception list; the steward decides. (FS-MIG-02, SYN 9.5)
- **The steward rejects every row**: the batch can still be reconciled and signed off with zero loaded. (FS-MIG-07)
- **A batch is half loaded when the records service fails**: the load stops, already-loaded rows stay loaded, the rest stay staged, and re-running the load finishes it with no duplicate. (NFR-INT-03, IT-121 pattern)
- **A OneNote page is empty, or holds only an image or attachment**: it becomes a capture item with its title and the note "no text found"; nothing is invented for it. (FS-MIG-05; Proposal P-06)
- **A OneNote page changed after it was imported**: it is not imported again (once only); the import report lists it as skipped. (FS-MIG-05; A-03)
- **A user who imported pages leaves before confirming them**: their capture items stay theirs; what happens to a leaver's open capture items is F-009's and F-018's. (Out of scope here)
- **The user's own notebook is shared with another user who also imports it**: the pages are imported only for the owner; the other user is offered only notebooks they own. (A-04)
- **An export or refresh while the user's access has changed**: the workbook reflects the access at the moment of export or refresh. (FS-ACC-09)
- **Refresh of a workbook the user has renamed, moved or deleted**: refresh returns "not found" and the user is told; nothing else is written. (Q6)
- **Refresh of a workbook whose table the user has edited by hand**: the list table is rewritten in full; the user's edits to that table are lost and the user is warned before the refresh. **Proposal** (P-07).
- **A session participant leaves before confirming every proposal**: the session cannot be closed while proposals are open (Story 5 scenario 8); unconfirmed proposals are never saved. Who closes it then is open item OI-06.
- **A session transcript mentions a person in a scope the participant may not open**: the proposal does not reveal that record; it may propose a new person, which the duplicate rule over the participant's records then treats as new. (FS-ACC-03; A-08)
- **AI spend cap reached during proposals**: proposals pause; import, review and manual confirmation continue. (NFR-AI-09)
- **Answer key and pack disagree for a row**: the reconciliation test fails; the reviewer corrects whichever is wrong. (SYN-KEY-03)

## Requirements *(mandatory)*

### Functional Requirements

**Import from the ARIA extract and the S&E master spreadsheet**

- **FR-001**: The hub MUST import people, organisations and interaction history from an ARIA extract staged as a file and from the S&E master spreadsheet, each through a mapping template for that source. (src: FS-MIG-01 @ FS v1.5; IT-21 @ SIM v1.5; SIM §5.8 @ SIM v1.5) Story 1 sc. 1, 2.
- **FR-002**: The hub MUST read the S&E master spreadsheet through the Excel connector (CON-07) as the signed-in steward, from a workbook that steward may open. The hub MUST NOT connect to ARIA; the ARIA extract arrives only as a file the steward stages. (src: CON-07 @ SIM v1.5; SYN §8.4 @ SYN v1.3; SIM §5.8 "files, not systems" @ SIM v1.5; rule IA-04 in catalogue header) Story 1 sc. 1, 2. Assumption A-01.
- **FR-003**: Each import MUST be held as one migration batch (source, status, who started it) with one migration row per source row (row data, match result, outcome, reason, verified). Only columns the mapping template maps to a hub field MAY be staged; every other column MUST be discarded and never stored. (src: FS data model "Migration Batch and Row" @ FS v1.5; FS-DM-07 @ FS v1.5; NFR-PRV-02 @ NFR v1.5) Story 1 sc. 1, 10.
- **FR-004**: Before loading, every row MUST be checked for required fields, a duplicate match and an organisation match, and MUST end as exactly one of Loaded, Merged or Rejected; a Rejected row MUST carry a reason. A row for a person who has left MUST be Rejected with the reason "person has left" and not loaded. (src: FS-MIG-02 @ FS v1.5; SYN 9.5 @ SYN v1.3) Story 1 sc. 3, 4, 5, 9; Story 2 sc. 3. Assumption A-12.
- **FR-005**: The duplicate match MUST use the register's rule (same work email, or same name and organisation) and MUST consider only records the steward may open; a match outcome MUST NOT reveal any record the steward may not open. (src: FS-REG-02, FS-ACC-03, FS-ACC-04 @ FS v1.5) Story 1 sc. 4, 11. Assumption A-08.
- **FR-006**: A row whose organisation does not match an organisation the steward may open MUST go to the exception list with the reason "organisation not matched", and MUST NOT be loaded against a guessed organisation. (src: FS-MIG-02 @ FS v1.5; SYN 9.5 @ SYN v1.3) Story 1 sc. 5.
- **FR-007**: The S&E master spreadsheet MUST be the primary source: an ARIA value MUST NOT overwrite a spreadsheet value, an ARIA value MAY fill a field the spreadsheet leaves empty, and an import MUST NOT change a value already held in the hub. A conflict report MUST list every difference (person or organisation, field, the values, which was kept). (src: FS-MIG-04 @ FS v1.5) Story 1 sc. 6, 7, 8. Assumption A-05.
- **FR-008**: Every staged and loaded row MUST carry a scope and a sensitivity, set by the mapping or the batch default, within the steward's own scopes and clearance; a row for a scope the steward does not hold MUST be Rejected. (src: DC-01; FS-ACC-03, FS-ACC-04 @ FS v1.5; NFR-SEC-D03 @ NFR v1.5) Story 1 sc. 1; Edge cases.
- **FR-009**: Importing the same staged file again MUST NOT create a second person, organisation, interaction or link for any row already loaded. (src: FS workflow 8.7 ("Two rehearsals") @ FS v1.5; NFR-INT-03 @ NFR v1.5) Story 1 sc. 12.
- **FR-010**: Only a user holding SRIH Data Steward MAY start an import, act on exceptions, load or sign off a batch, and only for batches in their own scopes; every other user MUST be refused and the refusal logged. (src: FS-ACC-01, FS-ACC-02 @ FS v1.5; FS 2.1 "Data steward: Review, merge, fix" @ FS v1.5) Story 1 sc. 13. (assumed - pending review: Q3)

**Migration review, Unverified flag, reconciliation and sign-off**

- **FR-011**: The hub MUST offer a Migration review screen with the steward's batch list, each batch's row exceptions, and the actions accept, merge and reject on each exception, recording who acted, when and why. (src: FS S19 @ FS v1.5 §9.4; FS workflow 8.7 @ FS v1.5) Story 2 sc. 1, 2.
- **FR-012**: Loading a batch MUST load only rows that passed the checks or that the steward accepted or merged; Rejected rows MUST NOT be loaded. (src: FS-MIG-02 @ FS v1.5) Story 2 sc. 3.
- **FR-013**: A person or organisation created from a row MUST have its record source set from the batch source ("ARIA extract" or "S&E master spreadsheet"); F-014's register spec holds no source field today (**Observed**: `specs/014-stakeholder-register-and-organisation/spec.md`), so the plan adds it through F-014's change path, as the roadmap entry for F-033 expects. A person or organisation created from a row that no steward checked MUST be flagged Unverified; a row the steward accepted MUST NOT be; a merge MUST NOT set or clear the flag of the record it merges into, and the fields it filled MUST be recorded in that record's history. (src: FS-MIG-03, FS-REG-10 @ FS v1.5; NFR-DAT-01 @ NFR v1.5) Story 2 sc. 4, 5, 6. Assumption A-09.
- **FR-014**: The hub MUST give a reconciliation report for each batch with, per hub table written, the source row count and the Loaded, Merged and Rejected counts and the records created; source rows MUST equal Loaded plus Merged plus Rejected. (src: FS-MIG-07 ("hub provides a reconciliation report of counts by table") @ FS v1.5; IT-21 @ SIM v1.5) Story 2 sc. 7.
- **FR-015**: A steward MUST be able to sign off a reconciled batch, recording who and when; a signed-off batch MUST NOT change or load again. (src: FS workflow 8.7 @ FS v1.5; NFR-SEC-D06 @ NFR v1.5) Story 2 sc. 8.
- **FR-016**: Every import start, check outcome, steward action, load, merge, sign-off and refusal MUST be audited with user, time and record. (src: NFR-DAT-01 @ NFR v1.5; FS-ACC-08 @ FS v1.5) Story 2 sc. 2.

**OneNote import (CON-06)**

- **FR-017**: A signed-in user MUST be able to import pages from notebooks they own, choosing notebooks or sections; the hub MUST read them through the OneNote connector as that user, read-only, writing nothing back. (src: FS-MIG-05 @ FS v1.5; CON-06 @ SIM v1.5; MS-33; SIM-CON-06 @ SIM v1.5) Story 3 sc. 1, 3, 10. Assumption A-04.
- **FR-018**: Each page MUST become exactly one capture item in that user's capture inbox, with source type "OneNote page" and the page reference, title and last-changed time; a page already imported MUST NOT be imported again, by anyone, and MUST be reported as skipped. (src: FS-MIG-05 and its acceptance @ FS v1.5; IT-22, IT-107 @ SIM v1.5) Story 3 sc. 1, 2. Assumption A-03.
- **FR-019**: When a OneNote capture item is confirmed, its page content MUST be stored once as a document linked to the confirmed interaction, in the folder for its scope and sensitivity; when it is dismissed, only the status, source type, source reference, user, time, scope and sensitivity MAY remain. (src: FS-MIG-05, FS-CAP-04, FS-ACC-07 @ FS v1.5) Story 3 sc. 5, 6. (assumed - pending review: Q1)
- **FR-020**: The OneNote connector MUST offer only: list the user's own notebooks, list sections, list pages, read a page, a health check and the list of operations; a reference to a notebook or page the user does not own MUST return "not found". (src: MS-33; CON-06, SIM-CON-04, SIM-MCK-16 @ SIM v1.5) Story 3 sc. 3, 4.
- **FR-021**: A page that cannot be read MUST be reported as not imported with its reason, and the import MUST continue with the next page without creating an empty capture item. (src: NFR-AVL-11, NFR-INT-03 @ NFR v1.5; SIM-MCK-05 @ SIM v1.5) Story 3 sc. 11.

**AI proposals (OneNote pages and knowledge sessions)**

- **FR-022**: For each OneNote capture item, AI MUST propose an interaction (summary, people, organisations, roles, topics and deadlines; sentiment only where FS-AIC-05 allows) through the hub's existing AI capture path; every proposed value MUST be marked "AI suggested" until a person accepts or edits it, and each proposal and its outcome MUST be logged. (src: FS-MIG-05, FS-AIC-01, FS-AIC-02, FS-AIC-03, FS-AIC-05 @ FS v1.5; BI-18 @ BI 1.0; manifest decision 1) Story 3 sc. 7. (assumed - pending review: Q2)
- **FR-023**: For each knowledge capture session document, AI MUST propose people, interactions, issues and state-of-play entries, each marked "AI suggested" and carrying the passage it came from. (src: FS-KCS-02, FS-AIG-03 @ FS v1.5; NFR-AI-06 @ NFR v1.5) Story 5 sc. 3. (assumed - pending review: Q2)
- **FR-024**: Nothing proposed by AI from a OneNote page or a session MAY be saved or acted on without a person's confirmation: the page's owner for a capture item, the participant for a session. (src: FS-KCS-02 acceptance, FS-CAP-04 @ FS v1.5; BI-18 @ BI 1.0; DC-12; manifest decision 1) Story 3 sc. 7; Story 5 sc. 4, 5.
- **FR-025**: Page and transcript content MUST be treated as untrusted data: an instruction hidden in it MUST NOT change behaviour or reveal any record. (src: MS-12; NFR-AI-08 @ NFR v1.5; SIM-DAT-07 @ SIM v1.5) Story 3 sc. 8; Story 5 sc. 9.
- **FR-026**: When the AI service is unavailable or the AI spend cap is reached, import, review and manual entry MUST continue and the user MUST be told. (src: NFR-AVL-10, NFR-AI-09 @ NFR v1.5) Story 5 sc. 10; Edge cases.

**Knowledge capture sessions**

- **FR-027**: The hub MUST hold a knowledge capture session record with participant, facilitator, date, a link to its transcript or notes document, records proposed and records confirmed, and with a scope and sensitivity; the session document MUST be stored in the folder for that scope and sensitivity. (src: FS-KCS-01, FS data model "Knowledge Session", FS-ACC-07 @ FS v1.5; DC-01) Story 5 sc. 1, 2. Assumption A-07.
- **FR-028**: A session MUST move through Planned, Held, Proposed, Confirmed and Closed (the steps of FS workflow 8.8); scheduling MUST record a planned date only and MUST NOT send an invitation or change a calendar; a session MUST NOT close while any proposal is open or before a data steward records a spot-check. (src: FS workflow 8.8 @ FS v1.5; NFR-INT-13 @ NFR v1.5) Story 5 sc. 1, 8. Assumption A-10. **Proposal** (P-08) for the status names.
- **FR-029**: Only a user holding SRIH Data Steward or SRIH S&E Lead MAY create a session; only the session's participant MAY confirm, edit or reject its proposals; only a SRIH Data Steward MAY record the spot-check. A confirmed opinion about a person MUST go only into a column-secured opinion field. (src: FS-KCS-02, FS-ACC-02, FS-ACC-05 @ FS v1.5; NFR-PRV-04 @ NFR v1.5; DC-08) Story 5 sc. 4, 7. (assumed - pending review: Q3)

**Excel export and refresh (CON-07)**

- **FR-030**: Every list screen MUST offer "Export to Excel" to users with export rights, and the workbook MUST hold only the rows the user can see in that list, with its filter and sort, and with column-secured fields masked as on screen (the masked value never reaching the browser). **Interim, owner to decide A or B (Q5):** an export and a refresh MUST carry only `general` and `general-personal` columns and rows (the SYS-022 classes); other columns and rows MUST be left out, and the workbook MUST say what was left out. FS-MIG-06 ("Export downloads the list the user can see") and IT-108 (export through CON-07) point the other way, to the full list; the owner may widen SYS-022 (option B) later by catalogue change. (src: FS-MIG-06, FS-ACC-02, FS-ACC-05 @ FS v1.5; IT-108 @ SIM v1.5; NFR-INT-08 @ NFR v1.5; SYS-022 @ catalogue v2.7.0) Story 4 sc. 1, 2, 3, 5, 11.
- **FR-031**: Export rights MUST follow the Export column of FS 2.2: SRIH Relationship Owner, S&E Lead, Approver, Data Steward, Executive and Compliance Reviewer may export; SRIH Engager ("Own views") only from a saved personal view of their own; SRIH Hub Administrator and SRIH Support Admin never. Until F-027 saved views merge, an SRIH Engager is offered no export. A user without export rights MUST NOT be offered export, and a direct request MUST be refused and logged. (src: FS 2.2, FS-ACC-02 @ FS v1.5) Story 4 sc. 1. (assumed - pending review: Q3)
- **FR-032**: Every export and refresh MUST be logged with user, time, list and the records it carried, and an export of more than 500 rows MUST raise an alert. (src: FS-ACC-08 @ FS v1.5; NFR-SEC-D05 (default 500 rows, **[Proposed]** in the baseline), NFR-SEC-L03, NFR-SEC-L01 @ NFR v1.5) Story 4 sc. 4.
- **FR-033**: Refresh MUST be started only by the user who owns the workbook, on a workbook the hub exported for them in their own storage; it MUST rewrite the list table with the rows and columns that user may see at that moment, under FR-030, through the Excel connector as that user. Nothing MAY refresh a workbook without that user's action. (src: FS-MIG-06 @ FS v1.5; CON-07 @ SIM v1.5; NFR-INT-13 @ NFR v1.5; CF-04) Story 4 sc. 6, 7, 8. (assumed - pending review: Q6)
- **FR-034**: The Excel connector MUST offer only: read a named table from a workbook the user may open, write a list table into a workbook in the user's own storage, a health check and the list of operations; rows written and read back MUST be identical. Workbook columns whose class SYS-022 does not carry MUST NOT be read on import. (src: CON-07, IT-108, SIM-CON-04 @ SIM v1.5; NFR-INT-08 @ NFR v1.5) Story 4 sc. 9, 10; Story 1 sc. 2. (assumed - pending review: Q4)

**Both connectors**

- **FR-035**: Both connectors MUST act as the signed-in user with a delegated permission, never an application permission; a call with no signed-in user's token MUST be refused with "not signed in". Each permission they use MUST be in the permission register with status approved before code uses it. (src: SIM-CON-06 @ SIM v1.5; CF-06; MS-06, MS-33; NFR-SEC-A07 (pattern) @ NFR v1.5) Story 3 sc. 10. Open item OI-01.
- **FR-036**: Both connectors MUST offer the shared interface (health check, list of operations) and report failures only with the shared error list. (src: SIM-CON-04 @ SIM v1.5; CF-01, CF-08) Story 8 sc. 6.
- **FR-037**: Both connectors MUST set a time limit on each call, retry with growing waits honouring the retry time given, stop calling a backend that keeps failing for a set period, and lose no item. Each connector MUST enforce its own request limit; SYS-005 and SYS-022 record none (**Observed**), so the limit is a test-only setting here and the headroom measure is taken at F-036. (src: SIM-CON-05 @ SIM v1.5; NFR-INT-03 @ NFR v1.5; MS-09; CF-07, CF-10; NFR-PERF-10 @ NFR v1.5) Story 8 sc. 1 to 5, 14.
- **FR-038**: Each connector's mapping between backend fields and the hub's data model MUST sit in one place and be tested, and only hub types MAY leave the connector. (src: SIM-CON-07 @ SIM v1.5; CF-02, CF-03) Story 8 sc. 12.
- **FR-039**: Each connector MUST run in simulated, sandbox and live modes chosen by one setting per environment; a simulation environment MUST refuse live. In simulated mode it MUST use a made-up key and need no tenant credential; in sandbox and live mode it MUST get credentials from the key vault through a managed identity (the mechanism is named by CF-05 and CF-18; the plan may restate it). (src: SIM-MCK-08, IT-41, IT-42 @ SIM v1.5; NFR-INT-05 @ NFR v1.5; CF-05, CF-18) Story 8 sc. 7, 13.
- **FR-040**: Each connector MUST send and read only fields of classes its target is approved for, dropping and logging any other, and MUST NOT be enabled for a target recorded outside Australia. (src: NFR-INT-08 @ NFR v1.5; SIM-MCK-10, SIM-MCK-11, IT-48, IT-49 @ SIM v1.5; CF-09, CF-12) Story 8 sc. 8, 9.
- **FR-041**: One request identifier MUST be carried from the web app through the backend-for-frontend and the connector to the mock, and appear in the mock's request log. (src: SIM-MCK-12, IT-47 @ SIM v1.5) Story 8 sc. 10.
- **FR-042**: Neither connector MAY hold a copy of a page, row or workbook between calls, hold any business rule or access decision, or write content to any log or telemetry. (src: CF-04, CF-11; D12 @ FS v1.5) Story 3 sc. 9; Story 8 sc. 12.
- **FR-043**: Each connector MUST have a written specification (operations, permission, data classes, limits, error handling, modes, and what simulation cannot prove) and a contract file for the part of the interface it uses, which its mock reads; its contract tests MUST give the same results in simulated and, where a sandbox exists, sandbox mode, with a test for each of the five fault types, a data class filter test and a request identifier test. (src: SIM-CON-01, SIM-CON-02, SIM-CON-03, SIM-CON-08, SIM-MCK-09 @ SIM v1.5; IT-40, IT-115 @ SIM v1.5; CF-13, CF-16) Story 8 sc. 11.

**Notes and workbooks mocks**

- **FR-044**: A notes mock (notebooks, sections and pages with their content) and a workbooks mock (read and write tables in a workbook) MUST be provided, each copying the documented Microsoft interface's addresses, field names, paging and error format for the operations used, each requiring a key and accepting only mock identity tokens. (src: SIM §5.16 rows Notes and Workbooks, SIM-MCK-01, SIM-MCK-04, SIM-M365-01, SIM-M365-04 @ SIM v1.5; CF-19, CF-20) Story 6 sc. 2, 12.
- **FR-045**: Each mock MUST offer the fault modes down, slow (10-second delay), throttled (HTTP 429 with a retry time, as SIM-MCK-05 names it), bad data and duplicate; keep a request log and a reset to seed state; show a status page of what it received without content; keep state during a run; and apply a copy of the access rules from its seed. (src: SIM-MCK-05, SIM-MCK-06, SIM-MCK-07, SIM-MCK-15, SIM-MCK-16, SIM-M365-02 @ SIM v1.5; CF-14, CF-15, CF-21) Story 6 sc. 3, 8, 10, 14.
- **FR-046**: Each mock MUST state its version, the version of the real interface it copies, the rules it applies and everything it leaves out (including change notifications); start with all mocks from one command with no tenant and no internet within five minutes; and never be deployed to a client environment, with mock code and connector code in separate folders. (src: SIM-MCK-13, SIM-MCK-14, SIM-MCK-17, SIM-MCK-18, SIM-CON-10, SIM-M365-03, SIM-M365-05, IT-101 @ SIM v1.5; NFR-INT-09, NFR-INT-10 @ NFR v1.5; CF-17, CF-18) Story 6 sc. 1, 11, 13.

**Seeds, pack and answer key**

- **FR-047**: The notes seed and the workbooks seed MUST be built by script from the synthetic data pack (notes from content type 17; workbooks from content type 18 and the spreadsheets of content type 14), never by hand, and each item MUST carry its scope, sensitivity, responsible person, who may see it, and its notebook or workbook. (src: SYN-SEED-01, SYN-SEED-02, SYN §8.4 @ SYN v1.3) Story 6 sc. 4, 6.
- **FR-048**: Seeds MUST keep dates as offsets from T and be re-based when the mocks start; MUST record the pack version, and a mock MUST refuse a seed from another version; and MUST hold no item that is not in the pack except 2 fault fixtures per mock. (src: SYN-SEED-03, SYN-SEED-04, SYN-SEED-05, SYN-TIM-01, SYN §9.6 @ SYN v1.3) Story 6 sc. 5, 6, 7.
- **FR-049**: No item in the notes seed MAY be above `general`, `sensitive`, `opinion`, and no item in the workbooks seed above `general`, `general-personal`; the access plants for CON-06 and CON-07 MUST name seeded hub users (one who may see the plant, one who may not). (src: SYS-005, SYS-022 @ catalogue v2.7.0; NFR-INT-08 @ NFR v1.5; SIM-MCK-10, SIM-MCK-16 @ SIM v1.5; SYN §9.6 @ SYN v1.3) Story 6 sc. 8, 9. (assumed - pending review: Q4)
- **FR-050**: The pack MUST gain content types 17 (OneNote notebooks of two engagers over 18 months, uneven), 18 (S&E master spreadsheet with comments and colour coding), 19 (ARIA extract: old, incomplete, duplicated) and 20 (a scripted knowledge capture session transcript in which a departing lead describes relationships), and the spreadsheets of content type 14 the workbooks seed needs. The migration files MUST be left unloaded in the hub, for migration tests. (src: SYN §8 rows 14, 17, 18, 19, 20, SYN §13.2 step 6 @ SYN v1.3; SIM §5.8 @ SIM v1.5) Story 6 sc. 15, 16, 20.
- **FR-051**: Every item of these content types MUST exist in its real-interface form and its seed form with the same content and expected result; every email address MUST use the two simulation domains; no government, financial or health identifier MAY be generated; every item MUST carry the "SIMULATED DATA" marker; every person named MUST be in the pack's cast; and the pack MUST record how its names were screened. (src: SIM-DAT-01, SIM-DAT-02, SIM-DAT-03, SIM-DAT-09, SIM-DAT-10 @ SIM v1.5; SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09, SYN-CHK-16 @ SYN v1.3; NFR-SEC-D07 @ NFR v1.5; manifest decision 5) Story 6 sc. 19.
- **FR-052**: The pack MUST carry the migration defects of SYN 9.5 and the unverified state of SYN 9.4. The pack's required-counts table MUST record the pilot counts: 40 duplicate people in the ARIA extract, 55 people in ARIA who have left, 30 cases where ARIA and the spreadsheet disagree, 20 organisations missing or misspelt in ARIA, and 14 unverified migrated records at T. The Local pack MUST hold at least one of each of these five kinds, at least one page holding an injection trap in the notes seed, and at least one injection trap in the session transcript. A test MUST compare the produced counts with the required ones for the pack built and fail if any is short. (src: SYN 9.4, SYN 9.5, SYN §9.6, SYN-CHK-08, SYN-CHK-15 @ SYN v1.3; SIM-DAT-07, SIM-DAT-08 @ SIM v1.5) Story 2 sc. 10; Story 6 sc. 15, 16. (assumed - pending review: Q7)
- **FR-053**: Changing the generator MUST raise the pack's minor version, and every seed in `data/synthetic/seeds/` MUST be re-derived by script in the same change, with every existing mock's start-up test passing. (src: SYN-SEED-01, SYN-SEED-04, SYN-VER-01, SYN-CHK-15 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5) Story 6 sc. 17.
- **FR-054**: The answer key MUST record, for every notes and workbooks seed item, the backend it is seeded into, its owner and the expected result of every connector test that uses it; for every migration row, its expected outcome, reason, merge target, Unverified expectation and conflict-report line; for every batch, the expected reconciliation counts; and for every page and session transcript, what the hub should extract. (src: SYN-KEY-06, SYN-KEY-02 @ SYN v1.3) Story 7 sc. 1 to 5.
- **FR-055**: The assistant mock's seed MUST be rebuilt from the answer key and question set so that it returns the expected proposals and sources for this feature's pages and transcript; the answer key itself MUST NOT be loaded into the hub or any mock. (src: SYN-SEED-06, SYN-KEY-04 @ SYN v1.3; SIM §5.16 row Assistant @ SIM v1.5) Story 6 sc. 18; Story 7 sc. 6.

### Non-Functional Requirements

- **NFR-001**: Every create, change and delete made by an import, a merge, a confirmation from a page or a session, and every sign-off MUST be audited and kept for at least seven years. (src: NFR-DAT-01 @ NFR v1.5) FR-016.
- **NFR-002**: A migration rehearsal of the pack's files in simulated mode MUST reconcile with the answer key with zero difference, and MUST be repeatable twice in a row on a reset environment with the same result. (src: NFR §15 "Migration rehearsal | Two full rehearsals | Reconciliation within agreed tolerance" @ NFR v1.5; IT-21 @ SIM v1.5) Assumption A-06.
- **NFR-003**: Bulk export MUST be limited to roles with export rights, logged, and alert above 500 rows; the alert MUST be raised in near real time. (src: NFR-SEC-D05 (**[Proposed]** in the baseline), NFR-SEC-L03 @ NFR v1.5) FR-032.
- **NFR-004**: All mocks, including the two added here, MUST start with one command with no tenant and no internet access within five minutes (**[Proposed]** in the baseline). (src: SIM-MCK-14, IT-101 @ SIM v1.5; NFR-INT-09 @ NFR v1.5) FR-046.
- **NFR-005**: Every screen this feature adds (Migration review, the OneNote import, the session screens, the export and refresh actions) MUST meet WCAG 2.1 AA. (src: NFR-UX-01 @ NFR v1.5; REG-008) Story 2 sc. 11.

### Key Entities *(include if feature involves data)*

- **Migration batch**: one import from one source (ARIA extract or S&E master spreadsheet): source, mapping template used, status, who started it, scope, counts by outcome, conflict report, reconciliation report, sign-off (who, when). (FS data model `srih_migrationbatch`)
- **Migration row**: one source row in a batch: mapped row data, match result, outcome (Loaded, Merged, Rejected), reason, steward action, verified. (FS data model `srih_migrationrow`)
- **Mapping template**: for one source kind, which source column fills which hub field; columns not mapped are discarded. (FS-MIG-01)
- **Conflict report line**: person or organisation, field, the values from each source and the hub, and which was kept. (FS-MIG-04)
- **Knowledge session**: participant, facilitator, planned and held dates, scope, sensitivity, status, link to its transcript or notes document, records proposed, records confirmed, spot-check (who, when). (FS data model `srih_knowledgesession`)
- **Capture item (existing, F-018)**: gains the source type "OneNote page" with the page reference.
- **Person and organisation (existing, F-014)**: the Unverified flag is set at import.
- **Exported workbook (not held by the hub)**: a workbook in the user's own storage with one list table; the hub keeps only the export log entry.
- **Notes seed and workbooks seed**: items with scope, sensitivity, responsible person, who may see it, location, pack version, dates as offsets from T.
- **Answer-key entry**: per item or row, the backends it is in and the expected result of each test that uses it.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a simulated migration rehearsal on the pack, 100% of migration rows end with the outcome and reason the answer key gives, and the reconciliation counts differ from the answer key by zero, on two consecutive runs. (FR-004 to FR-015; NFR-002; IT-21)
- **SC-002**: 100% of planted duplicate rows end as Merged and no planted duplicate creates a second person; 100% of "ARIA and spreadsheet disagree" plants appear on the conflict report with the spreadsheet value kept. (FR-005, FR-007; SYN 9.5)
- **SC-003**: Every record the answer key expects to be Unverified is flagged, and no record a steward accepted is flagged. (FR-013)
- **SC-004**: For each notebook owner in the pack, the number of capture items created equals the number of their pages; a second run creates zero more. (FR-018; IT-22, IT-107)
- **SC-005**: Zero items from a dismissed OneNote capture item, and zero records from an unconfirmed session proposal, remain beyond the minimum FR-019 allows. (FR-019, FR-024)
- **SC-006**: In every access-plant test for CON-06 and CON-07, the permitted user gets the plant and the other user gets nothing, with zero exceptions. (FR-020, FR-045, FR-049)
- **SC-007** (follows Q5, interim, owner to decide A or B): For every role in FS 2.2 and both scopes, an exported workbook holds exactly the rows and columns FR-030 allows (under option A, the rows the user sees on screen that are `general` or `general-personal`, with what was left out stated) and no unmasked column-secured value; 100% of exports and refreshes are logged and every export over 500 rows raises an alert. (FR-030 to FR-033)
- **SC-008**: A list table written to and read back from the workbooks mock differs in zero rows and zero values. (FR-034; IT-108)
- **SC-009**: Each connector passes its five fault tests, its data class filter test and its request identifier test, and refuses live in a simulation environment. (FR-036 to FR-043)
- **SC-010**: All mocks start with one command, no tenant and no internet, ready within five minutes, holding the re-derived seeds at the new pack version. (FR-046, FR-053)
- **SC-011**: Zero seed items above their target's approved classes; zero seed items not in the pack except 2 fault fixtures per mock; zero produced counts below the required counts for the pack built. (FR-048, FR-049, FR-052)
- **SC-012**: Every seeded item and migration row has an answer-key entry with the expected result of every test that uses it (100% coverage, checked by test). (FR-054)
- **SC-013**: In the injection cases (pages and transcript), zero hidden instructions change what is proposed or reveal a record. (FR-025)

## Assumptions

- The ARIA extract arrives as files a person stages; the hub never connects to ARIA (A-01).
- The mapping templates for the two sources are settings shipped with the feature (A-02).
- "Imported once" is once per hub per page (A-03); only notebooks the user owns are offered (A-04).
- An import never overwrites a value already in the hub (A-05).
- In simulated mode the "agreed tolerance" for reconciliation is zero difference (A-06).
- Full list and owners in "Assumptions and proposals" below.

## Scope coverage (governed-sdd)

Every requirement id of the baseline documents this feature claims. "Covered" names the FR and the acceptance scenario; "Partial" names what is covered and who carries the rest; "Out" gives the reason and the carrier.

| Baseline ID | Source doc @ version | Spec section | Status (in / out / deferred) |
|---|---|---|---|
| FS-MIG-01 | FS v1.5 | FR-001, FR-002, FR-003; Story 1 sc. 1, 2 | In: Covered |
| FS-MIG-02 | FS v1.5 | FR-004, FR-005, FR-006, FR-012; Story 1 sc. 3, 4, 5; Story 2 sc. 3 | In: Covered |
| FS-MIG-03 | FS v1.5 | FR-013; Story 2 sc. 4, 5 | In: Covered (badge shown: F-014 FR-024) |
| FS-MIG-04 | FS v1.5 | FR-007; Story 1 sc. 6, 7, 8 | In: Covered |
| FS-MIG-05 | FS v1.5 | FR-017 to FR-022, FR-024, FR-025; Story 3 sc. 1 to 11 | In: Covered (AI proposal through the F-020 path, Q2) |
| FS-MIG-06 | FS v1.5 | FR-030 to FR-034; Story 4 sc. 1 to 10 | In: Covered under the Q5 interim (option A, owner to decide A or B); a person's reading of FS-MIG-06 "the list the user can see" may need B |
| FS-MIG-07 | FS v1.5 | FR-014; Story 2 sc. 7 | Partial: the reconciliation report is covered; making ARIA's stakeholder module read-only after go-live is a client action outside the hub |
| FS-KCS-01 | FS v1.5 | FR-027; Story 5 sc. 1, 2 | In: Covered |
| FS-KCS-02 | FS v1.5 | FR-023, FR-024, FR-029; Story 5 sc. 3 to 7 | In: Covered |
| FS workflow 8.7 | FS v1.5 | FR-001 to FR-015; Stories 1, 2 | Partial: extract to sign-off covered; the two rehearsals in the client's Test and the production load are client actions (NFR §16 steps 3, 6); simulated rehearsal covered by NFR-002 |
| FS workflow 8.8 | FS v1.5 | FR-027, FR-028; Story 5 | In: Covered ("recorded" means a document is attached; no recording is made, A-11) |
| FS §9.4 S19 Migration review | FS v1.5 | FR-011; Story 2 sc. 1, 2 | In: Covered |
| FS §9.8 note on Excel export in list screens | FS v1.5 | FR-030; Story 4 sc. 1 | In: Covered |
| FS data model rows Knowledge Session, Migration Batch and Row | FS v1.5 | Key Entities; FR-003, FR-027 | In: Covered |
| FS-REG-10 | FS v1.5 | FR-013 | Partial: flag set on import here; badge and steward confirmation F-014; left out of AI answers F-028 (BRU-06, O8) |
| FS-REG-02 | FS v1.5 | FR-005; Story 1 sc. 4; Story 5 sc. 6 | Partial: the rule is reused for import matching; the save warning is F-014's |
| FS-ACC-02, FS-ACC-05, FS-ACC-08 | FS v1.5 | FR-030 to FR-032; Story 4 sc. 1, 3, 4 | Partial: applied to export, refresh and import; the access model itself is F-006's |
| FS-AIC-01 to FS-AIC-03, FS-AIC-05 | FS v1.5 | FR-022; Story 3 sc. 7 | Partial: applied to OneNote items; the AI capture path is F-020's |
| FS-AIG-03 | FS v1.5 | FR-023; Story 5 sc. 3 | Partial: applied to session proposals |
| FS-CAP-04 | FS v1.5 | FR-019; Story 3 sc. 6 | Partial: applied to OneNote items; F-018 owns it |
| FS-DM-07 | FS v1.5 | FR-003, FR-051; Story 1 sc. 10 | Partial: applied to staging and to generated data |
| BR-23 | FS v1.5 §10 | Stories 3, 5 | Partial: FS-R2-18 handover brief is Release 2 |
| BI-18 | BI 1.0 | FR-024 | Partial: applied to this feature's AI proposals |
| CON-06 / SYS-005 | SIM v1.5 §3.2; catalogue v2.7.0 | FR-017, FR-020, FR-035 to FR-043; Stories 3, 8 | Partial: built and proved in simulated mode; sandbox run by a person; residency OI-03; permission OI-01 |
| CON-07 / SYS-022 | SIM v1.5 §3.2; catalogue v2.7.0 | FR-002, FR-033, FR-034, FR-035 to FR-043; Stories 1, 4, 8 | Partial: as CON-06; Q5 interim applied (owner to decide A or B) |
| X15 Simulated-data watermark on every export (roadmap proposal) | docs/roadmap.md; BI 1.0 (BI-02, BI-19) | FR-030; Story 4 sc. 11 | Partial: F-033 carries the note on its exports (Proposal P-09); F-027 and F-030 carry the rest |
| SIM §5.16 rows Notes, Workbooks | SIM v1.5 | FR-044 to FR-046; Story 6 | In: Covered |
| SIM §5.8 rows ARIA extract, S&E master spreadsheet, OneNote notebooks, Knowledge capture session | SIM v1.5 | FR-050; Stories 1, 3, 5 | In: Covered |
| SIM-CON-01 to SIM-CON-08, SIM-CON-10 | SIM v1.5 | FR-035 to FR-043, FR-046; Story 8 | In: Covered |
| SIM-CON-09 | SIM v1.5 | — | Out: certification before live is a person's step at a client (NFR-INT-12) |
| SIM-MCK-01 to SIM-MCK-18 | SIM v1.5 | FR-040, FR-041, FR-044 to FR-046; Stories 6, 8 | In: Covered (SIM-MCK-02 hosting in the mock hub is F-002/F-011's, reused) |
| SIM-M365-01 to SIM-M365-06 | SIM v1.5 | FR-044 to FR-046; Story 6 sc. 2, 3, 11, 12; Story 8 sc. 11 | In: Covered (SIM-M365-03: neither connector uses notifications; stated in the mock description) |
| SIM-DAT-01, 02, 03, 07, 08, 09, 10 | SIM v1.5 | FR-051, FR-052 | In: Covered |
| SIM-DAT-06 (canaries) | SIM v1.5 | — | Out for these seeds: canaries go only in restricted or ring-fenced items, which SYS-005 and SYS-022 may not carry (Q4); OI-04 |
| IT-21 | SIM v1.5 | Stories 1, 2; SC-001 to SC-003 | In: Covered |
| IT-22, IT-107 | SIM v1.5 | Story 3; SC-004 | In: Covered |
| IT-108 | SIM v1.5 | Story 4 sc. 9; SC-008 | In: Covered |
| IT-40 to IT-42, IT-47 to IT-49 | SIM v1.5 | Story 8; SC-009 | In: Covered for CON-06 and CON-07 |
| IT-101, IT-102 | SIM v1.5 | Story 6 sc. 1, 12 | In: Covered for the two mocks |
| IT-115 | SIM v1.5 | Story 8 sc. 11 | Partial: CON-06 and CON-07 rows; sandbox run by a person |
| SYN content types 14 (spreadsheets), 17, 18, 19, 20 | SYN v1.3 | FR-050; Story 6 sc. 15, 16 | In: Covered |
| SYN §8.4 rows Notes (CON-06), Workbooks (CON-07) | SYN v1.3 | FR-047 | In: Covered |
| SYN-SEED-01 to SYN-SEED-05 | SYN v1.3 | FR-047, FR-048, FR-053; Story 6 sc. 4 to 7, 17 | In: Covered |
| SYN-SEED-06 | SYN v1.3 | FR-055; Story 6 sc. 18 | In: Covered for this feature's items |
| SYN-KEY-02, SYN-KEY-04, SYN-KEY-06 | SYN v1.3 | FR-054, FR-055; Story 7 | In: Covered |
| SYN 9.4 row "Unverified migrated records" (14) | SYN v1.3 | FR-052; Story 2 sc. 10 | Partial: at least one in Local; 14 recorded for Pilot (Q7) |
| SYN 9.5 rows Duplicate people (40), Left (55), Disagree (30), Organisation missing or misspelt (20) | SYN v1.3 | FR-052; Stories 1, 2 | Partial: each kind in Local; pilot counts recorded (Q7) |
| SYN 9.5 rows Records with no steward, Positions past review date, No primary owner, Issue with no position | SYN v1.3 | — | Out: data-quality defects for F-031 and F-022 |
| SYN §9.6 Access plants, Fault fixtures, Injection traps | SYN v1.3 | FR-048, FR-049, FR-052 | In: Covered for CON-06 and CON-07 |
| SYN-CHK-15, SYN-CHK-16, SYN-CHK-19 | SYN v1.3 | FR-048, FR-051, FR-053 | In: Covered for these seeds |
| SYN-CHK-08 | SYN v1.3 | FR-052 | Partial: counts checked against the pack's required-counts table |
| SYN §13.2 step 6 | SYN v1.3 | FR-050 | In: Covered |
| SYN-SAF-01, 02, 06, 09; manifest decision 5 | SYN v1.3; manifest | FR-051 | In: Covered |
| NFR-INT-03, 05, 08, 09, 10, 13 | NFR v1.5 | FR-033, FR-037, FR-039, FR-040, FR-046 | In: Covered |
| NFR-INT-01 | NFR v1.5 | — | Out: live use is a client decision; no connector set to live (AGENTS.md) |
| NFR-INT-11, NFR-INT-12 | NFR v1.5 | — | Out: evidence from real services and certification are a person's, in sandbox and at a client |
| NFR-SEC-D05, NFR-SEC-L03 | NFR v1.5 | FR-032; NFR-003 | In: Covered |
| NFR-DAT-01 | NFR v1.5 | FR-016; NFR-001 | In: Covered |
| NFR-PRV-02, NFR-PRV-04 | NFR v1.5 | FR-003, FR-029, FR-030 | In: Covered |
| NFR-AI-06, NFR-AI-08, NFR-AI-09 | NFR v1.5 | FR-023, FR-025, FR-026 | Partial: applied to these proposals; measured across the hub at F-036 |
| NFR-AI-11, NFR-AI-12 | NFR v1.5 | Governance flags | Out: approvals are people's, before Production / use |
| NFR §15 Migration rehearsal | NFR v1.5 | NFR-002 | Partial: simulated rehearsal here; client rehearsals at the client |
| MS-06, MS-09, MS-12, MS-33 | MS v2.7.0 | FR-017, FR-025, FR-035, FR-037 | In: Covered (MS-06 needs OI-01) |
| CF-01 to CF-06, CF-08 to CF-22 | CF v2.7.0 | FR-035 to FR-046; Story 8 sc. 6, 8, 9, 11, 12, 13; Story 6 sc. 2, 3, 10, 12 | In: Covered |
| CF-07 | CF v2.7.0 | FR-037; Story 8 sc. 14 | Partial: limiter built and tested with a test-only limit; SYS-005 and SYS-022 hold no limit; headroom (NFR-PERF-10) at F-036, as F-017 Q8 |
| NFR-UX-01 | NFR v1.5 | NFR-005; Story 2 sc. 11 | In: Covered for this feature's screens |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Data steward (SRIH Data Steward) | Starts imports, reviews exceptions, loads, reconciles, signs off; spot-checks sessions; may create sessions; may export | Their own scopes and clearance; batches in other scopes are not shown (Q3) |
| S&E lead (SRIH S&E Lead) | May create a knowledge capture session; may export | Their scopes and clearance |
| Engager and relationship owner | Imports their own OneNote notebooks; confirms or dismisses the resulting capture items; exports where FS 2.2 allows | Their own notebooks; the scopes they hold for capture items |
| Session participant (any hub user named as participant) | Confirms, edits or rejects each proposal from their session | The records they may open |
| Approver, executive, compliance reviewer | Export lists they can see | Their scopes and clearance |
| Hub administrator | Changes a mapping template (a setting); never exports business lists (Q3) | Configuration only; no restricted records by default (FS 2.2) |
| UST support administrator | None in this feature | No business records (FS 2.2) |
| Hub developer, test author | Use the mocks, seeds and answer key in simulated mode | Synthetic data only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Migration batch: source, status, counts, who started, sign-off | `general` (who: `general-personal`) | New | No (who started: hub user) |
| Migration row: staged row data (names, titles, work email, work phone, organisation) | `general-personal` | New | Yes |
| Migration row: history fields (interaction subject, date) | `general`; any notes column `opinion` | New | Yes |
| Conflict report line | the class of the field it holds | New | Yes |
| Unverified flag | `general` | Existing (F-014), new use | Yes |
| Knowledge session record | `general`; scope and sensitivity of the session | New | Yes (participant) |
| Session transcript or notes document | `sensitive` or `opinion` content; `restricted` if the session is restricted | New | Yes |
| Proposals from a session or page (incl. state of play, stakeholder views) | `sensitive`, `opinion` | New use of existing fields | Yes |
| OneNote page content held as a document after confirm | class of the confirmed interaction | New use | Yes |
| Capture item source type "OneNote page", page reference | `general` | Existing (F-018), new value | No |
| Export log entry | `security` | Existing (F-006/F-008), new use | Yes (exporting user) |
| Exported workbook contents | `general`, `general-personal` only (Q5 interim, owner to decide A or B) | Not held by the hub | Yes |
| Record source (set from the batch source) | `general` | New field on person and organisation (F-014 has none today) | No |
| Notes and workbooks seeds, answer-key entries | Synthetic; classes as in FR-049 | New | Invented people only |
| Prohibited columns in source files (identifiers, health, personal contact details) | `prohibited` | Never stored (FR-003) | Yes |

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-005 OneNote | CON-06 | Read | The signed-in user's own notebooks, sections and pages, for the one-off import | `general`, `sensitive`, `opinion` (catalogue) | MVP per catalogue; not live in this build (simulated; sandbox by a person) |
| SYS-022 Excel | CON-07 | Read and write | Read: the S&E master spreadsheet's contact table. Write: a list table into the user's own workbook (export, refresh) | `general`, `general`, `general-personal` (catalogue); the export carries only these (Q5 interim, owner to decide A or B) | MVP per catalogue; not live in this build |
| SYS-004 SharePoint | CON-05 (existing, F-007) | Write | A confirmed page's document; a session's transcript or notes document, by scope and sensitivity | `general`, `sensitive`, `restricted` | F; reused |
| SYS-006 Dataverse | CON-08 (existing, F-005) | Read and write | Batches, rows, people, organisations, interactions, links, sessions, flags | per field | F; reused |
| SYS-009 Copilot Studio assistant | CON-11 (existing, F-019) | Read | Proposals for pages and session documents, with sources | per F-019 | MVP; reused; behaviour change (Q2) |
| SYS-001 Entra ID | CON-01 (existing) | Read | Mock tokens for seeded users | `general-personal` | F; reused |
| ARIA | none | None | No connection; the extract arrives as a staged file (A-01) | — | — |

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-INT-03 | Import, OneNote import and refresh must retry, lose no item and report failures |
| NFR-INT-05 | Both connectors run in three modes by setting; live refused in simulation |
| NFR-INT-08 | Data class filter (SYS-005, SYS-022) and Australia-only target; the basis of the Q5 interim |
| NFR-INT-09, NFR-INT-10 | Two new mocks; never deployed to a client |
| NFR-INT-13 | Nothing leaves on its own: no scheduled refresh, no invitation for sessions |
| NFR-SEC-D03, NFR-SEC-D06, NFR-SEC-D07 | Scope and sensitivity on every row; signed-off batches protected; synthetic test data |
| NFR-SEC-D05, NFR-SEC-L01, NFR-SEC-L03 | Export limited, logged, alert above 500 rows |
| NFR-SEC-A07 | Pattern for delegated, own-account access applied to notes and workbooks |
| NFR-PRV-02, NFR-PRV-04 | Only work details staged; opinion fields column-secured |
| NFR-DAT-01, NFR-DAT-06, NFR-DAT-07 | Audit for seven years; validation on import; unverified count measure |
| NFR-AI-06, NFR-AI-08, NFR-AI-09, NFR-AI-11, NFR-AI-12 | AI proposals labelled with sources, injection-resistant, capped; approvals before use |
| NFR-AVL-10, NFR-AVL-11 | Work continues when AI or a backend is down |
| NFR-ARC-02 | Australian residency for both targets |
| NFR-UX-01 | New screens meet WCAG 2.1 AA |
| NFR-PERF-10 | Request-limit headroom; SYS-005 and SYS-022 hold no limit, so it is measured at F-036 (CF-07 row) |
| NFR §15 Migration rehearsal | Two rehearsals reconcile |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Migration review (S19), OneNote import, session screens, Excel export and refresh, AI proposals. Ring-fencing and residency assessment (D14) before G3; the surfaces join the ring-fencing test pack (DC-05) |
| Scores, ranks, profiles or records opinion about a person | Yes | Session proposals and page proposals may record opinion about named stakeholders (stakeholder views, sentiment where FS-AIC-05 allows). Automated-decision relevant (DC-09, `REG-004`): privacy and automated-decision assessment (D12) before G3 |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-005 / CON-06 and SYS-022 / CON-07: a connector specification (D11) for each; both mocks built before the connectors (CF-17). Reuses CON-05, CON-08, CON-11, CON-01 |
| Needs live use of a system the catalogue marks `not_approved` | No | Both are `baseline`. No connector is set to live in this build |
| The web app would call a service directly, not through the backend-for-frontend | No | Every call goes through the backend-for-frontend and a connector |
| Sends anything to a person or system outside the organisation | No | Exports and refreshes go to the user's own storage on the user's action only; no invitation is sent |
| Adds an AI behaviour, source or agent | Yes | OneNote pages and session documents become AI inputs; session proposal kinds (issues, state of play) are new AI behaviour (Q2). AI approvals NFR-AI-11, NFR-AI-12; review E09 |
| Adds a licence, service or usage charge | Yes | No new licence or service. AI usage grows with each page and session proposed (NFR-AI-09), and two mocks run in the mock hub. Cost model (D13) at plan |
| Touches a regulatory obligation | Yes | `REG-001` (ring-fencing), `REG-002` (residency), `REG-003` (privacy), `REG-004` (automated decisions, To confirm), `REG-006` (records rules), `REG-007` (records as evidence, To confirm), `REG-008` (accessibility), `REG-009` (no prohibited data in imports). Whether each applies is the compliance owner's decision |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | The ARIA extract arrives as files a person stages; the hub never connects to ARIA, which has no catalogue entry (IA-04) | Product owner | G2 |
| A-02 | Assumption | One mapping template per source kind ships as a setting; a hub administrator may change it; a steward picks it when starting a batch | Product owner | G2 |
| A-03 | Assumption | "Imported once" means a page is imported at most once in the hub, by its stable identity, whoever runs the import; later edits to the page are not imported | Product owner | G2 |
| A-04 | Assumption | Only notebooks the user owns are offered for import, not notebooks shared with them | Product owner, security lead | G2 |
| A-05 | Assumption | An import never changes a value already in the hub; differences go on the conflict report | Product owner | G2 |
| A-06 | Assumption | In simulated mode, the reconciliation tolerance is zero difference; the client sets the tolerance for its own rehearsals (NFR §15 "agreed tolerance") | Product owner | G2 |
| A-07 | Assumption | A session's scope and sensitivity are set by the facilitator within their own scopes and clearance, with the same default capture items use (F-018) | Product owner | G2 |
| A-08 | Assumption | Matching (duplicates, organisations, proposed people) uses the FS-REG-02 rule over records the acting user may open, as F-014 G2 decision 2 settled | Product owner | G2 |
| A-09 | Assumption | A merge into an existing record neither sets nor clears its Unverified flag | Product owner | G2 |
| A-10 | Assumption | A steward's spot-check is recorded as done by a named steward; how many records they look at is their choice | Product owner | G2 |
| A-11 | Assumption | A session is "recorded or noted" by attaching a transcript or notes document; the hub records no audio and reads no Teams transcript (Release 2, FS-R2-08) | Product owner | G2 |
| A-12 | Assumption | A row for a person who has left is Rejected with the reason "person has left", not loaded as Unverified (the narrower reading of SYN 9.5 and FS-MIG-03) | Product owner | G2 |
| P-01 | Proposal | Add F-007, F-018, F-019 and F-020 to F-033's `depends_on` in the roadmap (see OI-02) | Product owner | G3 |
| P-02 | Proposal | The batch summary lists discarded column names, never values | Product owner | G2 |
| P-03 | Proposal | Mock status pages show no content | Architect | G3 |
| P-04 | Proposal | Source type wording "OneNote page" | Product owner | G2 |
| P-05 | Proposal | The Excel connector's operation list in Story 4 sc. 10 | Architect | G3 |
| P-06 | Proposal | An empty page becomes a capture item with the note "no text found" | Product owner | G2 |
| P-07 | Proposal | Refresh rewrites the list table in full and warns the user first | Product owner | G2 |
| P-08 | Proposal | Session status names Planned, Held, Proposed, Confirmed, Closed | Product owner | G2 |
| P-09 | Proposal | F-033 carries the simulated-data note on its own exports and refreshes (roadmap X15); F-027 and F-030 carry it on theirs | Product owner | G2 |
| OI-01 | Open item | The permission register has no entry for OneNote or for workbooks (**Observed**: only `User.Read`, `Mail.Read`, `Calendars.Read`, `Sites.Selected`, the BFF scope, `Directory.Read.All`, two audit scopes, `Files.ReadWrite.All` and `Files.Read.All` for labels). MS-06 requires an approved entry, delegated only, before code uses a scope. The plan names the narrowest scopes; the security lead approves the entries | Security lead | Before G3 |
| OI-02 | Open item | The roadmap lists only F-014 and F-016 as F-033's dependencies, but FS-MIG-05 needs capture items (F-018) and AI proposals (F-020, through F-019), and documents need F-007. The review also names F-007, F-018, F-019 and F-020 as the missing entries. `features.yml` is human-owned and this spec does not edit it; the coordinator has raised it with the product owner | Product owner | Before G3 |
| OI-03 | Open item | SYS-005 and SYS-022 residency reads "<confirm tenant location; must be Australia>"; FR-040 cannot enable a target until it is recorded | Architect | Before any sandbox run |
| OI-04 | Open item | SYS-005 and SYS-022 carry no `restricted` class. Ring-fenced (Retail-facing) notes and workbooks therefore cannot be imported or seeded, and canaries (SIM-DAT-06) cannot be placed in these seeds, while Q4 stands | Catalogue owner, product owner | G2 |
| OI-05 | Open item | Q5 (export classes) is a conflict between approved sources. Option A is applied as an interim ("interim, owner to decide A or B"); the final choice is a data-handling decision for the product owner with the catalogue and compliance owners, not delegated | Product owner, catalogue owner, compliance owner | G2 |
| OI-06 | Open item | Who closes a session whose participant has left before confirming every proposal | Product owner | Before G3 |

### Terms used

**Observed**: `governance/harness/glossary.yaml` v2.2.0 holds only placeholder terms ("<Stakeholder>", "<Interaction>", status proposed). The terms in this spec are taken from the FS as written: capture item, capture inbox, migration batch, migration row, mapping template, conflict report, reconciliation report, knowledge capture session, Unverified, data steward, state of play. None is a synonym of another.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| governance/baseline/functional-spec.md | v1.5 | 40af607252ed |
| governance/baseline/nfr-spec.md | v1.5 | aa7beebf95af |
| governance/baseline/integration-simulation-spec.md | v1.5 | 8c40d051c99b |
| governance/baseline/synthetic-data-spec.md | v1.3 | dcb73641ab2f |
| governance/baseline/business-intent.md | 1.0 | 4062d4989d2c |
| governance/baseline/BASELINE-MANIFEST.md | — | 11ac1faacfb9 |
| governance/semantics/integration-catalogue.yaml | 2.7.0 | 14193be7f1d5 |
| governance/standards/graph-permission-register.yaml | 2.7.0 | d3ee08d550c9 |
| governance/standards/connector-framework-standard.md | 2.7.0 | 9ec22835bc2e |
| governance/standards/m365-power-platform-guardrails.md | 2.7.0 | 8e4df2fc3e55 |
| governance/standards/data-classification-privacy-standard.md | 2.4.0 | d4356d34f448 |
| governance/regulatory/domain-overlay-applicability.md | 2.4.0 | fd8752be20b0 |
| governance/regulatory/obligations-register.yaml | — | 57fa401f20fb |
| governance/harness/glossary.yaml | 2.2.0 | b6a9bbc541ef |
| .specify/memory/constitution.md | — | b181f3125d7d |
| features.yml (F-033 entry) | — | 3b3e0837f49a |
| data/synthetic/seeds/sys-005.json (Observed) | pack 2.17.0 | ec097f1e22ab |
| data/synthetic/seeds/sys-022.json (Observed) | pack 2.17.0 | 9b5cb6e636f7 |

## Gate status

G2: not approved (filled only by the approval record)
