# Feature Specification: Documents and correspondence

**Feature Branch**: `sdd/F-024`

**Created**: 2026-12-09

**Status**: Draft for gate G2. Q1 to Q5 have a default applied and marked `(assumed - pending review)`; nobody has decided them yet. Q6 was decided by the product owner on 10 Dec 2026.

**Input**: User description: "Feature F-024 - Documents and correspondence. Create the feature with --number 24 --short-name documents-and-correspondence. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.9. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

## Clarifications

### Session 2026-12-09 (specify, no person available)

Six questions were raised (`clarifications-pending.md`). Q1 to Q5 each have a recommended default, applied below under `prompts/clarify-headless.md` step 3. None of those is a person's decision. The reviewer confirms or changes each one at G2. Q6 was decided by a person.

- Q1: FS 9.4 has no Documents screen and FS 9.3 no Documents menu item. Where do users work with documents? → **Default A (assumed - pending review)**: on the records they belong to. Each record page gets a Documents tab, which the F-050 "Documents" quick link opens (F-050 FR-055, UI-27). Each document also gets its own document page. No hub-wide documents list and no new menu item are added. Applied in FR-013, FR-014, Story 2.
- Q2: What does "tag" in FS-DOC-02 mean? → **Default A (assumed - pending review)**: a document is tagged with one document type from a configurable list and any number of topics from the hub's topic list (FS 5.2 `srih_topic`). Free-text tags are not allowed. Applied in FR-007, FR-008, Story 4.
- Q3: A document can link to several records (FS-DOC-02). What may it be linked to? This settles F-007's open proposal P-02. → **Default A (assumed - pending review)**: a document stays in its parent's folder. It may be linked only to further records that have the same scope and the same sensitivity as the document. Any other link is refused with a plain-English reason. Applied in FR-009, FR-012, Story 3.
- Q4: What is the "retention label matching the parent record" (FS-DOC-04)? → **Default A (assumed - pending review)**: a setting maps each kind of parent record to one retention label from F-008's retention label list. The label is applied on upload, in the same store step that applies the sensitivity label. If the parent's kind has no mapping, the upload is refused. The client's records management supplies the real mapping (NFR open item N9); this build tests with the pack's synthetic mapping. Applied in FR-003, FR-008, Story 1.
- Q5: How large may an uploaded file be? → **Default A (assumed - pending review)**: 1 to 4,194,304 bytes (4 MB), the limit F-007 already set (DEC-F007-07). A larger file is refused with a message that states the limit. Larger files (upload sessions) are not built in this feature. Applied in FR-004, Story 1.
- Q6: When the document store is down, is an upload saved, queued or refused? The texts conflict: IT-122, NFR-INT-03 and NFR-AVL-11 (work is not lost) against FS D12 and F-007 Q3 (the hub keeps no copy of a file). Options: A no queue, the user retries; B hold the upload and store it after recovery; C save the record with a file pending state and hold no file. → **Decided by the product owner on 10 Dec 2026: option A.** Nothing is saved or queued, no file is held outside the store, and the user is told to try again, as F-007 builds it. IT-122 needs a baseline change request, which the product owner raises. Applied in FR-005, Story 1 scenario 7.

## User Scenarios & Testing

Terms used in this spec:
- A **document** is a file held in the document store (SharePoint, SYS-004) together with its hub record, a pointer (FS 5.2 `srih_document`).
- **Correspondence** means the formal letters and ministerial correspondence held as documents of those document types (SYN content types 7 and 8). It needs no separate register: FS 12 maps BR-10 "Documents and correspondence" to FS-DOC-01 to 04.
- A document's **parent** is the record it was uploaded to. Its scope and sensitivity come from the parent (FS-ACC-07, BRU-11), and it is stored in the parent's **folder** (F-007 FR-003: one library per scope, one folder per sensitivity level).
- A **linked record** is any further record the document is linked to (Q3).
- **Tags** are the document type and the topics (Q2).
- The **sensitivity label** and **retention label** are the Microsoft 365 labels on the file (FS-DOC-04; F-008 FR-018, FR-019).
- A record or document a user **may open** is one the access model (F-006) returns to that user. For a document, that means the user may open its folder (F-007 FR-005).
- **Hub user** and **seeded user** are as the F-004 spec defines them.

(src: FS 5.2, FS-ACC-07, BRU-11, FS-DOC-01 to 04, FS 12 @ Functional Specification v1.5; SYN 8 @ Synthetic Data Specification v1.3; F-007 spec)

### User Story 1 - Upload a document to a record (Priority: P1)

An engager has a letter, a briefing note or a schedule that belongs to a stakeholder, a meeting, a commitment or a risk. They upload it from that record. The hub stores it in SharePoint with the record's scope and sensitivity, applies the matching sensitivity and retention labels, and lists it on the record.

**Source**: FS-DOC-01, FS-DOC-02, FS-DOC-04, FS-ACC-07, BRU-11 @ Functional Specification v1.5; BI-15 ("documents live in SharePoint") @ Business intent 1.0.

**Why this priority**: Every other story needs documents in the hub. FS 12 maps BR-10 to this section. **Source**: FS 12 (BR-10) @ Functional Specification v1.5.

**Independent Test**: **Proposal** — As each seeded user of the answer key, upload each of the answer key's generated files to each of its parent records. Then compare each outcome with the answer key: stored or refused, folder, labels, Document record and listing. Do the same with the documents, labels and records mocks each set to every fault mode.

**Acceptance Scenarios**:

1. **Given** a user whose role allows creating documents, and a record they may open (a person, organisation, interaction, commitment, risk, issue or position), **When** they upload a permitted file with title, document type and document date, **Then**:
   - the file is stored in the folder for the record's scope and sensitivity;
   - a Document record is saved with that scope and sensitivity, the user as responsible person, and the record as parent;
   - the document is listed on the record for every user who may open both;
   - no file content is held in the record store.
   **Source**: FS-DOC-01 and its acceptance ("No file content is stored in Dataverse"), FS-DOC-02, FS-ACC-07, BRU-11, FS-DM-08 @ Functional Specification v1.5; F-007 FR-003.
2. **Given** an upload to a record at Sensitive, **When** it completes, **Then**:
   - the file carries the sensitivity label that the label mapping setting gives for Sensitive;
   - it carries the retention label that the retention mapping gives for the parent's kind of record;
   - both labels show on the document page.
   **Source**: FS-DOC-04 and its acceptance ("Label applied on upload") @ Functional Specification v1.5; F-007 FR-035 (D1); F-008 FR-018, FR-019, D-LBL; Q4 (assumed - pending review).
3. **Given** the labels step fails after the file is stored (labels mock down, or F-008's monthly cap on label calls reached), **When** the upload ends, **Then**:
   - the user is told "Stored, but the label was not applied";
   - the document shows "Label not applied" in words to every user who may open it, and is never shown as labelled;
   - a user who may update it can try the label again (**Proposal**).
   **Source**: F-007 FR-035 ("a failed label call MUST be reported to the caller as 'label not applied'"); F-008 FR-019 (monthly cap); NFR-UX-10 @ Non-Functional Specification v1.5.
4. **Given** a file of 0 bytes or of more than 4,194,304 bytes, a file type that is not on the allowed list, a file name the store refuses, or an empty title, type or date, **When** the user uploads, **Then**:
   - the hub refuses with a message that names the problem and, for size, states the 4 MB limit in words;
   - nothing is stored or saved.
   **Source**: DEC-F007-07 (F-007 plan); NFR-DAT-06, NFR-UX-10 @ Non-Functional Specification v1.5; Q5 (assumed - pending review); **Proposal** for the allowed list.
5. **Given** a parent whose kind of record has no retention label in the mapping, **When** the user uploads, **Then**:
   - the hub refuses and says that no retention label is set for this kind of record and that the hub administrator can set one;
   - nothing is stored.
   **Source**: FS-DOC-04 @ Functional Specification v1.5; Q4 (assumed - pending review).
6. **Given** a user whose role does not allow creating documents (SRIH Approver, SRIH Executive), or a record they may not open, **When** they try to upload, **Then**:
   - the hub refuses with a plain-English message and saves nothing;
   - for a record they may not open, the answer is the same as for a record that does not exist.
   **Source**: FS 2.2, FS-ACC-01, FS-ACC-02, FS-ACC-04 ("cannot find a restricted record by any route") @ Functional Specification v1.5; F-006 FR-004, FR-029.
7. **Given** the documents mock is down, slow (10-second delay), throttled (HTTP 429) or returns bad data, **When** the user uploads, **Then**:
   - the user is told in plain English that the document was not stored and to try again later;
   - no Document record is saved and nothing about the upload is visible to anyone;
   - the hub keeps no copy of the file.
   **Source**: F-007 Q3 (connector keeps no queue or copy); Q6 (decided by the product owner, 10 Dec 2026, option A); FS D12 @ Functional Specification v1.5; NFR-AVL-12, NFR-UX-10 @ Non-Functional Specification v1.5; IT-122 @ Integration Simulation Specification v1.5 (covered in part, see Scope coverage).
8. **Given** an upload that the hub receives twice (a retry), **When** both arrive, **Then** exactly one file and one Document record exist. **Source**: SIM-MCK-05 ("duplicate"), SIM-CON-04 @ Integration Simulation Specification v1.5.
9. **Given** an upload whose title or file name holds markup or an instruction (a pack injection trap), **When** the document is listed or opened, **Then**:
   - the title is shown as plain text;
   - the hub never opens or interprets the file's content to build any screen.
   **Source**: NFR-SEC-D08, NFR-AI-08 @ Non-Functional Specification v1.5; SIM-DAT-07 @ Integration Simulation Specification v1.5; F-007 (content treated as data).

---

### User Story 2 - Find and open a record's documents (Priority: P1)

A user opens a stakeholder, a meeting or a commitment and sees, under Documents, every document linked to it that they may open. They filter by type, topic, role and date, and open a document. The document page shows what it is, where it belongs, its labels and who it concerns.

**Source**: FS-REG-09 ("documents"), FS 9.4 S4 and S5 ("Documents"), FS-ROL-01, FS-INT-05 @ Functional Specification v1.5; F-050 FR-055, UI-27; Q1 (assumed - pending review).

**Why this priority**: The record page is where users look for papers before a meeting. A stored document that cannot be found has no value. **Source**: FS-REG-09 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — As each seeded user, open the Documents tab of each of the answer key's records and the page of each of its documents. Apply each filter of the answer key. Compare rows, counts, header facts, sections and refusals with the answer key.

**Acceptance Scenarios**:

1. **Given** a record the user may open, **When** they open its Documents tab (directly or through the "Documents" quick link), **Then** it lists exactly the documents linked to the record that the answer key expects for that user. Each row shows title, document type, document date and, when restricted, the sensitivity badge. Rows are ordered newest document date first (**Proposal**). **Source**: FS-REG-09, FS 9.4 S4 @ Functional Specification v1.5; F-050 FR-055, UI-27; F-014 Q2 ("documents show document type and document date, not status").
2. **Given** an organisation, **When** its Documents tab is opened, **Then** it lists the documents linked to the organisation itself and those listed through its people and the units below it, each only if the user may open it. **Source**: FS-INT-04 (child branches) @ Functional Specification v1.5; F-014 FR-004, A-06.
3. **Given** the Documents tab, **When** the user filters by "has role Regulator", **Then** only documents with at least one person link holding that role are listed. The same works for every stakeholder role and client role, and a link the user may not open never makes a document match. **Source**: FS-ROL-01 ("Every view of ... documents shall be filterable by stakeholder role and by client role"), FS-DM-05 @ Functional Specification v1.5.
4. **Given** the Documents tab, **When** the user filters by document type, topic or a document date range, or searches by a word in the title, **Then** only matching documents the user may open are listed, and any number shown counts only those. **Source**: FS-DOC-02 ("tag") @ Functional Specification v1.5; **Proposal** for the filter list.
5. **Given** a document the user may open, **When** they open its page, **Then**:
   - the header shows at most four facts: document type, document date, the parent record ("Stored with") and the responsible person;
   - the header has one primary action, "Open", and the sensitivity badge when the document is restricted;
   - the sections are details (title, type, date, topics, file name, size), labels, linked records (the parent marked "Stored with"), linked people with roles, and history.
   **Source**: FS 5.2 (`srih_document`), FS 9.3, FS 9.5 @ Functional Specification v1.5; design reference section 5 decisions 1 and 2; **Proposal** for the four facts.
6. **Given** the document page, **When** the user chooses "Open" or "Download", **Then** the file opens or downloads through the hub, the access check applies, and a read of a restricted document is logged with user, time and document. **Source**: FS-INT-05 ("opens the original for users who may see it"), FS-ACC-08 @ Functional Specification v1.5; F-007 FR-005; F-008 D5.
7. **Given** a Document record whose file no longer exists in the store, **When** the user opens it, **Then** the hub says "This file can't be found" and what to do next, and nothing else on the page changes. **Source**: SYN 12.2 (FS-DOC row: "missing attachments") @ Synthetic Data Specification v1.3; NFR-UX-10 @ Non-Functional Specification v1.5.
8. **Given** a link to a document from elsewhere in the hub (an assistant source, an interaction's "View source", a capture attachment, a person's documents section), **When** a user who may open the document follows it, **Then** the document page opens. **When** a user who may not open it follows it, **Then** they get the same "not found" answer as for a document that does not exist. **Source**: FS-ASK-02, FS-INT-05, FS-ACC-04 @ Functional Specification v1.5; DEC-F019-09 (F-019 implementation notes); DEC-F028-06 (F-028 plan).
9. **Given** a seeded user of the Network scope, **When** they search a Documents tab for a word that appears only in a Retail-facing document, open that document by a direct link or download address, or follow its source link, **Then** nothing is found and no content is returned. **Source**: FS-ACC-03, FS-ACC-04, FS-ACC-07 @ Functional Specification v1.5; IT-30, IT-31 @ Integration Simulation Specification v1.5.
10. **Given** the Local pack in simulated mode, **When** the pipeline test loads Documents tabs and document pages, **Then** at least 95% of page loads complete within 3 seconds. **Source**: NFR-PERF-02 @ Non-Functional Specification v1.5; NFR-001 (**Proposal** for the measurement).
11. **Given** any F-024 screen (Documents tab, document page, upload form, link and tag dialogs, label and refusal messages), **When** it is shown, **Then**:
    - it matches the one hub theme on the base (F-051, F-052) and contains no colour, size or spacing literal;
    - dates read like "27 Nov 2026" in Canberra time;
    - sensitivity, label state and document type each have an icon and a word;
    - a document card or list item shows a document icon and the word "Document";
    - the word "scope" appears nowhere.
    **Source**: FR-023, FR-026; FS 9.5, FS 9.6 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; product owner decision 7 Dec 2026; F-051 FR-051.
12. **Given** every screen this feature adds, **When** it is checked by an automated accessibility test, a keyboard walk-through and at each width of FS 9.7 (1200 px and over; 768 to 1199 px; under 768 px), **Then**:
    - no WCAG 2.1 AA failure is found;
    - text contrast is at least 4.5:1 (3:1 for large text and interface parts);
    - every function, choosing a file included, works by keyboard with visible focus;
    - forms are in one column under 768 px.
    **Source**: NFR-002; NFR-UX-01, 03, 05, 06 @ Non-Functional Specification v1.5; FS 9.7 @ Functional Specification v1.5.

---

### User Story 3 - Link one document to several records and to the people it concerns (Priority: P1)

A ministerial letter is about a commitment, came out of a meeting and concerns two officials. The engager links the one document to each of those records and to each person, with the role they played. They do not upload it again. Each record then lists the document, and role filters find it.

**Source**: FS-DOC-02 and its acceptance ("A document can link to several records"), FS-DM-01, FS-DM-04 @ Functional Specification v1.5; F-007 Q5, P-02; Q3 (assumed - pending review).

**Why this priority**: FS-DOC-02's acceptance test is linking to several records. One copy per document keeps labels and versions in one place. **Source**: FS-DOC-02 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — As each seeded user, add and end the answer key's links on documents. Compare each record's Documents tab, the document page, the role filter and the refusals with the answer key.

**Acceptance Scenarios**:

1. **Given** a document and a further record the user may open, with the same scope and the same sensitivity as the document, **When** a user who may update the document links them, **Then** the document is listed on that record too, it stays in its parent's folder, and it keeps its labels. **Source**: FS-DOC-02 @ Functional Specification v1.5; F-007 Q5, P-02; Q3 (assumed - pending review).
2. **Given** a further record in another scope, or at another sensitivity level, **When** the user tries to link the document to it, **Then** the hub refuses. The message says the document can only be linked to records with the same access level as the one it is stored with. Nothing changes. **Source**: F-007 P-02 ("a link to a record the document's folder does not cover is refused"), BRU-11, FS-ACC-07 @ Functional Specification v1.5; Q3 (assumed - pending review). The word "scope" is not shown (FS 9.6).
3. **Given** a document, **When** the user links a person with a role, **Then** the link holds exactly one role whose side matches the person's type (Stakeholder side for external people, Client side for internal people). A role of the wrong side, or a retired role, is refused for a new link, and a retired role on an existing link still shows. **Source**: FS-DM-01, FS-DM-04, FS-ADM-02, BRU-09 @ Functional Specification v1.5.
4. **Given** a link to a record or a person the user may not open, **When** the document page or a Documents tab is shown, **Then** that link is not shown, named or counted. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-006 FR-029.
5. **Given** a user who tries to link a document to a record they may not open, **When** they save, **Then** the hub refuses with the same message it gives for a record that does not exist. **Source**: FS-ACC-04 @ Functional Specification v1.5; **Proposal**.
6. **Given** a document's links, **When** a user who may update it ends one, **Then** the record no longer lists it. **And when** they try to end the link to the parent, **Then** the hub refuses: the parent link stays while the document exists. **Source**: F-007 FR-003 ("exactly one parent"); **Proposal**.
7. **Given** a document linked to a record, **When** a user who may open the record may not open the document (for example, it is soft-deleted or being moved), **Then** the record's Documents tab does not list it and no count includes it. **Source**: F-007 Q5 ("must not make a document visible to anyone who may not open its folder"); FS-ACC-04 @ Functional Specification v1.5.
8. **Given** a document and a person in another scope, or at another sensitivity level, than the document, **When** a user who may update the document links that person with a valid role, **Then** the hub refuses with the same message as for a record of another access level, and nothing changes. **Source**: FR-009, FR-010; BRU-11, FS-ACC-07 @ Functional Specification v1.5; Q3 (assumed - pending review); G2 approval record note (carried to the plan).

---

### User Story 4 - Tag a document so it can be found (Priority: P2)

The user gives each document a type (letter, ministerial correspondence, briefing note, technical document and so on) and the topics it covers, from the hub's lists, so that documents can be filtered and found later.

**Source**: FS-DOC-02 ("tag"), FS 5.2 (`srih_document` "document type"; `srih_topic`), FS-REG-08, FS-ADM-02, BRU-09 @ Functional Specification v1.5; NFR-DAT-06 @ Non-Functional Specification v1.5; Q2 (assumed - pending review).

**Why this priority**: Tags make documents findable. Upload and linking work without them. **Source**: FS-DOC-02 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — As each seeded user, set and change the answer key's tags. Compare the document page, the filters and the refusals with the answer key. Then change the document type list as the hub administrator and as another user.

**Acceptance Scenarios**:

1. **Given** a user who may update a document, **When** they set its document type and topics, **Then** each comes from its list, and the change is in the document's history with who and when. **Source**: FS-DOC-02, FS 5.2 @ Functional Specification v1.5; NFR-DAT-01, NFR-DAT-06 @ Non-Functional Specification v1.5; Q2 (assumed - pending review).
2. **Given** a value that is not on the list, or free text, **When** the user saves, **Then** the hub refuses with a message naming the field. **Source**: NFR-DAT-06 @ Non-Functional Specification v1.5; Q2 (assumed - pending review).
3. **Given** a document whose type or topic has since been retired, **When** it is shown, **Then** the value still shows, and it is not offered for a new choice. **Source**: FS-ADM-02, BRU-09 @ Functional Specification v1.5.
4. **Given** the hub administrator adds or retires a document type or an allowed file type, or changes the retention mapping, **When** a user next uploads or tags, **Then** the change applies with no code release. **When** any other user tries to change these lists, **Then** the hub refuses. **Source**: FS-REG-08, FS-ADM-01, FS-ADM-02 @ Functional Specification v1.5; F-006 FR-006; Q4 (assumed - pending review).

---

### User Story 5 - Work on a document together in Microsoft 365 (Priority: P2)

Two engagers revise a briefing note before a meeting. From the hub they each open the linked Word file for editing in Microsoft 365, and both edit at once, using Microsoft 365's own co-authoring and review features.

**Source**: FS-DOC-03 and its acceptance ("Two users can edit a linked Word file at once") @ Functional Specification v1.5.

**Why this priority**: Co-authoring is Microsoft 365's own feature. The hub's part is to open the right file, in its folder, for the right users. **Source**: FS-DOC-03 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — In simulated mode, check that "Edit in Microsoft 365" is offered to exactly the answer key's users and leads to the file in its folder. In sandbox mode, a person opens one linked Word file as two seeded users at once and records the result.

**Acceptance Scenarios**:

1. **Given** a Word, Excel or PowerPoint document and a user whose role allows updating it, **When** they open the document page, **Then** "Edit in Microsoft 365" is offered. Choosing it opens the file in place in the document store, with the user's own sign-in, and the hub makes no copy and sets no lock. **Source**: FS-DOC-03 @ Functional Specification v1.5; FS D12 @ Functional Specification v1.5; NFR-SEC-A11 @ Non-Functional Specification v1.5.
2. **Given** a user who may open the document but whose role does not allow updating it (SRIH Executive, SRIH Approver), **When** they open the document page, **Then** "Edit in Microsoft 365" is not shown, and "Open" is. **Source**: FS 2.2 @ Functional Specification v1.5; F-006 FR-004.
3. **Given** two seeded users in the sandbox who may update the same linked Word file, **When** both open it for editing at the same time, **Then** both can edit at once. This is recorded by a person as sandbox evidence. The mock does not copy co-authoring, so simulated mode proves only scenarios 1 and 2. **Source**: FS-DOC-03 acceptance @ Functional Specification v1.5; NFR-INT-11 @ Non-Functional Specification v1.5; F-007 mock "leaves out" list (co-authoring).

---

### User Story 6 - Keep documents current (Priority: P2)

The responsible person corrects a document's title or date, hands it to a colleague, or (with the right role) archives it. When the parent record's sensitivity changes, the document follows it to the right folder and label, and everyone sees its current state.

**Source**: FS-DM-08, FS 2.2, BRU-10, FS-ACC-07, FS-ACC-08 @ Functional Specification v1.5; NFR-DAT-01, NFR-DAT-03 @ Non-Functional Specification v1.5.

**Why this priority**: Documents need to stay correct and correctly protected after upload. **Source**: FS-ACC-07 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — As each seeded user, change, hand over, soft delete and archive the answer key's documents, and raise a parent's sensitivity. Compare the results, the refusals and the history with the answer key.

**Acceptance Scenarios**:

1. **Given** a user who may update a document, **When** they change its title, type, date or topics, **Then** the change is saved and is in the history with who, when, and the earlier and new values. **Source**: NFR-DAT-01 @ Non-Functional Specification v1.5; FS-ACC-08 @ Functional Specification v1.5.
2. **Given** a user who may update a document, **When** they name another hub user as responsible person, **Then** that user becomes responsible. A user who may not open the document, or whose role holds no update right on documents, is refused, and the earlier person is kept. **Source**: FS-DM-08, FS 2.2 @ Functional Specification v1.5; F-006 FR-004; F-023 FR-007 (the same rule for risks).
3. **Given** any role, **When** a user tries to delete a document, **Then**:
   - the hub refuses unless the role's delete right allows it (SRIH S&E Lead: soft delete; SRIH Data Steward: archive);
   - a soft-deleted or archived document leaves default lists but keeps its links, labels and history, and is listed when the user includes archived documents;
   - the file stays in the document store, and its disposal follows its retention label.
   **Source**: FS 2.2, BRU-10 @ Functional Specification v1.5; NFR-DAT-03 @ Non-Functional Specification v1.5; F-007 FR-002 (no delete of a file).
4. **Given** a parent record whose sensitivity or scope is changed, **When** the move of F-006 and F-007 completes (within 15 minutes, FS-ACC-07), **Then** the document page shows the new sensitivity and the new labels. Opened during the move, it says the document is being moved and to try again in a few minutes, and shows nothing from the old folder. **Source**: FS-ACC-07 and its acceptance @ Functional Specification v1.5; F-007 FR-006, plan feedback 1 ("never in two"); **Proposal** for the message.
5. **Given** a document, **When** it or its links are uploaded, tagged, changed, linked, unlinked, handed over, soft deleted or archived, **Then** the history records each change with who and when, and the change history is kept for at least seven years. **Source**: FS-ACC-08 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5.

---

### User Story 7 - Every case can be tested from the synthetic data pack (Priority: P1)

Every scenario above runs on data the pack generator produces, with a known right answer. The same data seeds the records, documents, and audit and labels mocks.

**Source**: F-024 brief; SYN-PRN-04, SYN-KEY-01, SYN-KEY-06, SYN-SEED-01, SYN 12.2 (FS-DOC row) @ Synthetic Data Specification v1.3; SIM-DAT-10 @ Integration Simulation Specification v1.5; constitution 1.6.0 P10.

**Why this priority**: No test data is written by hand, so no other story can be tested without the pack cases. **Source**: F-024 brief; NFR-SEC-D07 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — Build the pack twice from the same configuration and compare the two builds. Run the pack checks. Confirm every case of FR-027 has an answer-key entry, and that every test of this feature that checks seeded records reads its expected result from the answer key.

**Acceptance Scenarios**:

1. **Given** the extended generator, **When** the pack is built, **Then** it holds every case listed in FR-027, each with an answer-key entry written before the item. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.
2. **Given** two builds from the same configuration, **When** they are compared, **Then** they are identical. The records, documents and labels seeds agree on every document's identity, and they match the pack's items and counts. **Source**: SYN-PRN-07, SYN-CHK-15, SYN-CHK-16 @ Synthetic Data Specification v1.3; F-007 D4.
3. **Given** the extended pack, **When** the automated checks run, **Then**:
   - every person is invented, and every email uses the two simulation domains;
   - no barred identifier appears;
   - every generated file carries "SIMULATED DATA – NOT A REAL COMMUNICATION" in its footer, and every letter also carries a watermark;
   - the Local pack counts still reconcile within 5%;
   - any content the coding agent wrote is in the writing audit and screened, with each generation logged.
   **Source**: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-CHK-02, SYN-CHK-08, SYN-CHK-11 @ Synthetic Data Specification v1.3; SIM-DAT-09 @ Integration Simulation Specification v1.5.
4. **Given** the mocks seeded from the extended pack, **When** the contract tests and the five fault tests run in simulated mode through the one start command, **Then**:
   - every operation this feature adds passes;
   - the access probe finds no document or record outside the test user's scope on any route this feature adds;
   - all of this runs with no tenant and no internet.
   **Source**: SIM-CON-08, SIM-MCK-05, SIM-MCK-16, IT-109 @ Integration Simulation Specification v1.5; constitution 1.6.0 P10.
5. **Given** a test of this feature that checks seeded records, **When** it runs, **Then** it takes its expected result from the answer key, and it fails if it ran no answer-key case. **Source**: constitution 1.6.0 P10 (answer-key rule); SYN-KEY-06 @ Synthetic Data Specification v1.3.

---

### Edge Cases

- A file named like an existing document on the same record: both are kept as separate documents. The store's name rules apply, and the hub never overwrites a file (**Proposal**).
- The same upload arrives twice: one file and one record (FR-005).
- A document's parent is archived or soft-deleted: the document stays, keeps its parent link, and is listed wherever the user may still open it (**Proposal**). Disposal follows the retention label (NFR-DAT-03).
- A linked record (not the parent) later changes sensitivity or scope: the file does not move, because only the parent decides its folder (FS-ACC-07). The link stays, and each side is shown only to users who may open it (**Proposal**).
- The labels mock is down, or F-008's monthly label cap is reached: "Label not applied" (FR-003).
- The records mock is down after the file is stored: the user is told the upload did not complete. A retry stores no second file (FR-005). No document is listed without its record.
- A Document record whose file is missing in the store: "This file can't be found" (FR-015).
- A user opens a document by a link while its parent is being moved: "being moved" message; nothing from the old folder (FR-020).
- A document's responsible person leaves the client: the document keeps that person until changed (F-009). Reassignment is F-031 (NFR-DAT-09).
- A user may open a record but not one of its documents: the document is not listed, named or counted (FR-022).
- Executives and approvers: "Open" only, no upload, tag or edit (FR-001, FR-016).
- A phone under 768 px (Teams mobile): the upload form is in one column. Choosing a file uses the device's own picker (FS 9.7).

## Requirements

### Functional Requirements

**Uploading**

- **FR-001**: Users whose role allows creating documents MUST be able to upload a file to any record they may open of these kinds: person, organisation, interaction, commitment, risk, issue, position. That record becomes the document's parent.
  - Title, document type and document date MUST be required. The title MAY be filled in from the file name for the user to change (**Proposal**).
  - The responsible person MUST be the uploader.
  - A user whose role does not allow it (SRIH Approver, SRIH Executive, and per F-006 FR-004 any other) MUST be refused, and nothing changes.
  - A parent the user may not open MUST be refused with the same message as a record that does not exist.

  (src: FS-DOC-02, FS 2.2, FS-ACC-01, FS-ACC-02, FS-ACC-04, FS-DM-08 @ Functional Specification v1.5; F-006 FR-004, FR-029)
- **FR-002**: An uploaded document MUST take its parent's scope and sensitivity at upload.
  - It MUST be stored in the parent's folder through F-007's store operation.
  - The record store MUST hold the Document record (title, address, file identity, document type, document date, labels, scope, sensitivity, responsible person) and never the file's content.
  - No custom component MUST keep a copy of the file.

  (src: FS-DOC-01 and its acceptance, FS-ACC-07, BRU-11, FS D12, FS 5.2 (`srih_document`) @ Functional Specification v1.5; NFR-SEC-D03, NFR-SEC-A10 @ Non-Functional Specification v1.5; DC-01 @ Data Classification and Privacy Standard v2.4.0; F-007 FR-003, D3)
- **FR-003**: On upload, the file MUST receive two labels:
  - the sensitivity label that F-008's label mapping setting gives for the document's sensitivity;
  - the retention label that the retention mapping setting gives for the parent's kind of record (Q4).

  Both MUST be applied in F-007's store step. This feature MUST make no label call of its own (F-007 D1, FR-035). If that store step cannot apply a retention label, the plan MUST raise a change request at G3 (A-05).
  - A label step that fails MUST be shown as "Label not applied" in words, on the document and to the uploader, and never as labelled. A user who may update the document MAY ask for the label again (**Proposal**).
  - A parent kind with no retention mapping MUST be refused before anything is stored, with a message saying the hub administrator can set one (Q4).
  - Labels are general metadata. Everyone who may open the document MAY see them (F-008 D-LBL).

  (src: FS-DOC-04 and its acceptance @ Functional Specification v1.5; NFR-DAT-03 @ Non-Functional Specification v1.5; DC-04 @ Data Classification and Privacy Standard v2.4.0; F-007 FR-035; F-008 FR-018, FR-019)
- **FR-004**: A file MUST be refused before anything is stored when:
  - its size is outside 1 to 4,194,304 bytes;
  - its type is not on the allowed file-type list (a setting; **Proposal**);
  - its file name breaks the store's naming rules.

  Each refusal MUST name the problem in plain English. A size refusal MUST state the limit as "4 MB". Larger files are not supported in this feature (Q5). (src: DEC-F007-07 (F-007 plan); NFR-DAT-06, NFR-UX-10 @ Non-Functional Specification v1.5)
- **FR-005**: If the document store, the record store or the labels service is down, slow, throttled or returns bad data during an upload, the user MUST be told in plain English what did and did not happen and what to do next. No custom component MUST keep a copy of the file (F-007 Q3; Q6, decided by the product owner on 10 Dec 2026, option A). When the document store is down, nothing MUST be saved or queued and the user MUST be told to try again. No document MUST be listed without both its file and its record. Two uploads are the same upload when they come from the same signed-in user for the same parent record with the same title and the same file content. An upload that the hub receives more than once MUST result in one file and one Document record. (src: FS D12 @ Functional Specification v1.5; NFR-AVL-12, NFR-UX-10, NFR-INT-03 @ Non-Functional Specification v1.5; SIM-MCK-05, SIM-CON-04, IT-122 @ Integration Simulation Specification v1.5)
- **FR-006**: The hub MUST NOT open, run or interpret a file's content to build any screen or answer in this feature. A document's title and file name MUST be shown as plain text. (src: NFR-SEC-D08, NFR-AI-08 @ Non-Functional Specification v1.5; SIM-DAT-07 @ Integration Simulation Specification v1.5)

**Tagging**

- **FR-007**: A document MUST carry one document type from the document type list and MAY carry any number of topics from the topic list (FS 5.2 `srih_topic`). Free-text tags MUST NOT be accepted (Q2).
  - Users who may update a document MUST be able to change its tags. A value not on its list MUST be refused with a message naming the field.
  - Retired values MUST still show on documents that hold them and MUST NOT be offered for a new choice.

  (src: FS-DOC-02, FS 5.2, FS-ADM-02, BRU-09 @ Functional Specification v1.5; NFR-DAT-06 @ Non-Functional Specification v1.5)
- **FR-008**: Four lists MUST be settings that only the hub administrator may change, with no code release: the document type list, the allowed file-type list, the retention mapping (parent kind of record to retention label, chosen from F-008's retention list) and the topic list. A change MUST apply to the next upload or tag. Any other user MUST be refused. No real values are defined by this spec: the client supplies them (P-01), and this build tests with the pack's synthetic values. Until F-034 builds the admin screens, the hub administrator changes the four lists through an administrator-only settings route of the backend-for-frontend (the pattern of F-006's settings route and F-048's administrator-only check); any other user is refused. That route is the action tested in Story 4 scenario 4 and SC-006. The plan names the route (**Proposal**). (src: FS-REG-08, FS-ADM-01, FS-ADM-02, FS-DM-06 @ Functional Specification v1.5; NFR-DAT-03 @ Non-Functional Specification v1.5; F-006 FR-006; F-008 FR-018)

**Linking**

- **FR-009**: Users who may update a document MUST be able to link it to further records they may open of the kinds in FR-001. A further record MUST have the same scope and the same sensitivity as the document (Q3).
  - A person is a parent kind (FR-001), but after upload a person is linked only as a person with a role (FR-010), never as a further record. The kinds of further record are organisation, interaction, commitment, risk, issue and position. A link to a person follows FR-010 (a role) and also this rule: the person MUST have the same scope and the same sensitivity as the document, or the link is refused. A restricted document therefore cannot be linked to a general person, and cannot reach a general record through a person.
  - Any other link MUST be refused with a plain-English reason that does not use the word "scope".
  - A link to a record the user may not open MUST be refused with the same message as a record that does not exist.
  - The document MUST stay in its parent's folder; linking never moves or copies the file.
  - Links other than the parent link MAY be ended by a user who may update the document. The parent link MUST NOT be ended.

  (src: FS-DOC-02 and its acceptance, BRU-11, FS-ACC-07, FS 9.6 @ Functional Specification v1.5; F-007 Q5, P-02, FR-003)
- **FR-010**: Users who may update a document MUST be able to link it to people they may open, each link with exactly one role whose side matches the person's type, and MUST be able to end such a link. A role of the wrong side, or a retired role, MUST NOT be accepted for a new link. A retired role on an existing link MUST still show. A person MUST also pass the scope and sensitivity rule of FR-009 before the link is accepted. (src: FS-DM-01, FS-DM-04, FS-ADM-02, BRU-09 @ Functional Specification v1.5)
- **FR-011**: Every list of documents this feature shows MUST offer the role filter of FS-DM-05: a document "has role X" when any of its person links has role X. This applies to every stakeholder role and client role, and is worked out only over links the user may open. (src: FS-ROL-01, FS-DM-05 @ Functional Specification v1.5; F-006 FR-029)
- **FR-012**: A link MUST NOT grant access. A document MUST be shown only to users who may open it, and a linked record or person only to users who may open that record or person. (src: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-007 Q5)

**Viewing and opening**

- **FR-013**: Each record page of the kinds in FR-001 that is on the base MUST have a Documents tab: person and organisation (F-014), interaction (F-016), commitment (F-021) and risk (F-023). F-050's "Documents" quick link (FR-055) MUST open it. The tab:
  - MUST list the documents linked to the record that the user may open, with title, document type, document date and, when restricted, the sensitivity badge, newest document date first (**Proposal**);
  - MUST offer filters for document type, topic, role (FR-011) and document date range, and keyword search on the title (**Proposal** for the list);
  - MUST offer "Upload" and "Link a document" to users who may do so;
  - MUST NOT offer an "open" filter, because documents have no status (F-014 Q2).

  For an organisation, the list MUST include documents linked to the organisation and those listed through its people and the units below it (F-014 FR-004). The issue and position pages place the same tab when F-022 builds them. Until then, upload and linking to an issue or a position are tested through backend-for-frontend route tests with the pack's issue and position records; no page is needed, and F-022 adds the tab and its browser tests. No hub-wide documents list or new menu item is added (Q1). (src: FS-REG-09, FS 9.3, FS 9.4 S4, S5, FS-INT-04, FS-ROL-01 @ Functional Specification v1.5; F-050 FR-055, UI-27; F-014 Q2, FR-003, FR-004)
- **FR-014**: Each document MUST have a document page.
  - The header MUST be the work-record highlights panel with at most four facts: document type, document date, parent record ("Stored with") and responsible person (**Proposal**). It MUST have one primary action, "Open", and the sensitivity badge on a restricted document.
  - The sections MUST be: details (title, type, date, topics, file name, size), labels (the two labels, or "Label not applied"), linked records with the parent marked, linked people with roles, and history.
  - The heading of each related list MUST state the number of its entries the user may open, and no other number.

  (src: FS 5.2, FS 9.3, FS 9.5 @ Functional Specification v1.5; design reference section 5 decisions 1 and 2; F-051 work-record family)
- **FR-015**: Users who may open a document MUST be able to open and download it through the hub. Every read of a restricted document MUST be logged with user, time and document. A Document record whose file is missing MUST say "This file can't be found" and what to do next, and nothing else on the page MUST change. (src: FS-INT-05, FS-ACC-08 @ Functional Specification v1.5; F-007 FR-005; F-008 D5; SYN 12.2 (FS-DOC row) @ Synthetic Data Specification v1.3)
- **FR-016**: For a Word, Excel or PowerPoint document, users whose role allows updating it MUST be offered "Edit in Microsoft 365". It MUST open the file in place in the document store, with the user's own sign-in, so that co-authoring and review use Microsoft 365's own features.
  - The hub MUST make no copy, set no lock and need no check-out.
  - Users without an update right MUST NOT be offered it.
  - Co-authoring itself MUST be shown in sandbox mode by a person; mock results are not evidence of it.
  - If the plan finds that opening the file this way is a direct call from the web app, it MUST meet NFR-INT-06 and be listed in the plan.

  (src: FS-DOC-03 and its acceptance, FS D12, FS 2.2 @ Functional Specification v1.5; NFR-INT-06, NFR-INT-11, NFR-SEC-A11 @ Non-Functional Specification v1.5)
- **FR-017**: Every link to a document from elsewhere in the hub MUST open the document page for a user who may open the document. This covers assistant sources (F-019, F-028), an interaction's "View source" (F-016), capture attachments (F-018) and a person's or organisation's documents section (F-014). Any other user MUST get the same answer as for a document that does not exist. The plan MUST confirm the page's address with the shape F-019 already uses (DEC-F019-09) or change F-019's link with it. (src: FS-ASK-02, FS-INT-05, FS-ACC-04 @ Functional Specification v1.5; DEC-F019-09; DEC-F028-06)

**Keeping documents current**

- **FR-018**: Users who may update a document MUST be able to change its title, document type, document date and topics. They MUST be able to name another hub user as responsible person, who MUST be a hub user who may open the document and holds an update right on documents. Any other choice MUST be refused and the earlier person kept. (src: FS-DM-08, FS 2.2 @ Functional Specification v1.5; F-006 FR-004; F-023 FR-007)
- **FR-019**: No role MUST be able to delete a document outright.
  - A user holding SRIH S&E Lead MAY soft delete a document they may update, and a user holding SRIH Data Steward MAY archive one.
  - Either action MUST keep its links, labels and history and leave it out of default lists. It MUST be listed when the user includes archived documents.
  - The file MUST stay in the document store, and its disposal MUST follow its retention label, outside this feature.

  (src: FS 2.2, BRU-10 @ Functional Specification v1.5; NFR-DAT-03, NFR-DAT-05 @ Non-Functional Specification v1.5; F-007 FR-002; F-008 D-Q5)
- **FR-020**: When a parent record's scope or sensitivity changes, the document MUST follow it to the matching folder and label within 15 minutes. That move is F-006's cascade and F-007's move; this feature does not build it.
  - The document page MUST show the document's current sensitivity and label state.
  - During a move, the page MUST say the document is being moved and to try again in a few minutes, and MUST show nothing from the old folder (**Proposal**).
  - A change to a linked record that is not the parent MUST NOT move the file (**Proposal**).

  (src: FS-ACC-07 and its acceptance @ Functional Specification v1.5; F-007 FR-006, plan feedback 1)
- **FR-021**: The change history MUST record every upload, tag change, other change, link, unlink, change of responsible person, soft delete, archive and label retry, with who and when. The change history MUST be kept for at least seven years; retention itself is F-006 and F-008. (src: FS-ACC-08 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5)

**Access and display**

- **FR-022**: Everything this feature shows MUST be worked out only over documents, records and people the user may open: every list, count, filter value, search result, linked list, document page, download, "Edit in Microsoft 365" address and incoming link. None of these MUST return, name, count or link to anything else, by any route including a direct link. Every surface this feature adds MUST be added to the ring-fencing test pack, to the app canary sweep (IT-30) and to the documents canary sweep (IT-31). (src: FS section 4, FS-ACC-03, FS-ACC-04, FS-ACC-07 @ Functional Specification v1.5; NFR-RF-01 @ Non-Functional Specification v1.5; IT-30, IT-31 @ Integration Simulation Specification v1.5; DC-05 @ Data Classification and Privacy Standard v2.4.0; F-006 FR-027, FR-029)
- **FR-023**: Display rules:
  - Sensitivity, label state and document type MUST each be shown with an icon and a word, never by colour alone.
  - Dates MUST be shown as "27 Nov 2026" in Canberra time.
  - The word "scope" MUST NOT be shown to users.
  - A document card or list item MUST show a document icon and the word "Document". It MUST carry a type strip only if the plan adds a document kind colour token; otherwise it MUST have no strip (F-051 edge case).

  (src: FS 9.5, FS 9.6 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; F-051 FR-051)

**Messages, mocks and tests**

- **FR-024**: Every message this feature shows MUST say what happened and what to do next, in plain English. When the record store, the document store or the labels service is busy or unavailable, the user MUST be told so, and no confirmed record MUST be lost or changed. (src: NFR-UX-09, NFR-UX-10, NFR-AVL-12 @ Non-Functional Specification v1.5; IT-121, IT-122 @ Integration Simulation Specification v1.5)
- **FR-025**: Every operation this feature adds to the records, documents, or audit and labels mocks MUST:
  - be offered by that mock with its copy of the access rules;
  - have contract tests and a test for each of the five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate);
  - give the same contract-test result in simulated and sandbox mode.

  Every screen, route and download this feature adds MUST be served by the project's one start command in simulated mode and reached by at least one test through it. Every route that returns records or files MUST also be run by the access probe. (src: SIM-MCK-05, SIM-MCK-15, SIM-MCK-16, SIM-CON-08, IT-109, IT-115 @ Integration Simulation Specification v1.5; constitution 1.6.0 P10)

**Theme**

- **FR-026**: Every F-024 screen MUST be built from F-050's primitives and tokens and F-051's page, card and section-title components, with no colour, size or spacing literal. It MUST match the one hub theme on the base (F-051 target, F-052 theme version 3). The F-024 screens are the Documents tab, document page, upload form, link and tag dialogs, and the label and refusal messages. The G5 pack MUST show a screenshot of each F-024 screen in light, and of the Documents tab and the document page also in dark and contrast. The settings screens of FR-008 are F-034's, and this rule binds them when built. (src: product owner decision 7 Dec 2026 (F-023 spec feedback 1, section 1); F-051 FR-051; F-052 brief; NFR-UX-04, NFR-UX-07 @ Non-Functional Specification v1.5)

**Synthetic data pack and answer key**

- **FR-027**: The pack generator MUST be extended so the Local pack holds at least the cases below, generated by script, never by hand. Names are a **Proposal**; the plan confirms them.
  1. **Document records for the existing files**: a Document record in the records seed for each of the 17 files already in the documents seed, with its parent, type, date, labels and links. The files themselves are unchanged.
  2. **A parent of every kind**: at least one new document whose parent is each of person, organisation, interaction, commitment, risk, issue and position, spread across both scopes (Network, Retail-facing) and all three sensitivity levels.
  3. **Correspondence**: formal letters and ministerial correspondence in both scopes, with at least one Ministerial – restricted letter in each scope (SYN 12.2 "restricted letters"; SYN 6.2 beat A4). Papers and schedules (briefing note, board paper extract, technical document) are already in the documents seed.
  4. **`DOC-MULTI`**: one document linked to at least one record of every further kind (organisation, interaction, commitment, risk, issue, position; a person is linked with a role under item 6), all with the same scope and sensitivity.
  5. **Link refusal inputs**: for `DOC-MULTI`, a record in the other scope and a record at another sensitivity level (Q3), and a record the test user may not open.
  6. **Person links**: people in two or more roles, of both sides; a person the test user may not open; a person in another scope or at another sensitivity level than the document (Story 3 scenario 8); a link holding a retired role.
  7. **Tags**: every document type of the synthetic list; a document with a retired type; a document with several topics, one of them retired.
  8. **`DOC-LABEL-MISSING`**: a document whose label step failed ("Label not applied").
  9. **`DOC-FILE-MISSING`**: a Document record whose file is not in the documents seed (SYN 12.2 "missing attachments").
  10. **`DOC-ARCHIVED`** and **`DOC-SOFTDEL`**: each with links and history.
  11. **`DOC-HANDED-OVER`**: a document whose responsible person changed, with the history.
  12. **Upload inputs** (files the generator writes, each with the SIMULATED DATA footer, and letters with the watermark):
      - one file of each allowed type, including a Word (.docx), an Excel (.xlsx) and a PowerPoint (.pptx) file, so "Edit in Microsoft 365" (FR-016) can be tested;
      - a file of exactly 4,194,304 bytes (accepted) and one of 4,194,305 bytes (refused);
      - an empty file;
      - a file of a type not on the allowed list;
      - a file name the store refuses;
      - an upload with an injection trap in its title.
  13. **Settings**: a synthetic document type list, a synthetic allowed file-type list (with Word, Excel and PowerPoint types) and a synthetic retention mapping covering every parent kind, all marked as test data. As test configurations: one parent kind with no retention mapping, and one document type retired.
  14. **Canaries**: the pack's existing document canaries (at least one per scope at Ministerial – restricted) stay and are swept on every surface this feature adds.

  The 17 existing files, the existing Document record, and every item that earlier features' tests rely on MUST NOT be changed or removed. (src: F-024 brief; SYN 12.2 (FS-DOC row: "Letters, papers, schedules; restricted letters; missing attachments"), SYN 6.2, SYN 8.4 (Documents row: content types 7, 8, 9, 11, 13, 14, 15 "each in the folder for its scope and sensitivity"; Audit and labels row), SYN 9.6, SYN-SAF-10 @ Synthetic Data Specification v1.3; SIM-DAT-06, SIM-DAT-07, SIM-DAT-08, SIM-DAT-09 @ Integration Simulation Specification v1.5; F-007 Q6)
- **FR-028**: For each case of FR-027 and each seeded user who tests it, the answer key MUST record, before the item is generated:
  - each record's Documents tab rows, counts and filter results;
  - each document page's header, sections, labels, links and history as that user sees it;
  - the outcome of each upload, tag, link, unlink, change, hand-over, soft delete, archive, open, download and "Edit in Microsoft 365" attempt (allowed, or refused with which reason);
  - the folder and the two labels each upload must produce under each settings configuration;
  - each incoming link's result (page or not found);
  - the backend each item is seeded into (SYS-004, SYS-006, SYS-010), with the expected result of each connector test that uses it.

  The answer key MUST NOT be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3; constitution 1.6.0 P10)
- **FR-029**: The records, documents, and audit and labels seeds built from the extended pack MUST:
  - carry each item's scope, sensitivity, responsible person and who may see it;
  - record the pack version;
  - keep dates as offsets from T;
  - agree on each document's identity (F-007 D4);
  - match the pack's items and counts.

  Two builds from the same pack and configuration MUST be identical. The Local pack counts of SYN 9.1 (10 organisations, 40 people, 150 interactions) MUST still reconcile within 5%. (src: SYN-SEED-01 to SYN-SEED-04, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16, SYN-PRN-07, SYN-TIM-01, SYN 9.1 @ Synthetic Data Specification v1.3; F-007 D4)
- **FR-030**: Pack safety:
  - Every person named in the new pack items MUST already be in the cast.
  - Emails MUST use only the two simulation domains.
  - No government, financial or health identifier MUST appear.
  - Every item MUST be marked as simulated data.
  - Any document title, file text, letter body or list value that the coding agent writes into the generator's configuration MUST be written under WVR-002, recorded in the writing audit and screened as decision 5 sets.
  - A record that fails a check MUST be fixed by changing the generator or its configuration and regenerating, and each generation MUST be logged.

  (src: SYN-SAF-01, SYN-SAF-03, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06 @ Synthetic Data Specification v1.3; SIM-DAT-01 to SIM-DAT-03 @ Integration Simulation Specification v1.5; baseline manifest decisions 4 and 5; WVR-002 @ governance/decisions)

### Non-Functional Requirements

- **NFR-001**: Documents tabs and document pages MUST load within 3 seconds for 95% of requests. **Proposal** for the measurement method: the baseline names "Load test and production monitoring", so in this feature the target is measured by an automated test in the pipeline in simulated mode with the Local pack. The load test at 200 concurrent users and at the year-3 volume of 40,000 documents is F-036. (src: NFR-PERF-01, NFR-PERF-02, NFR-PERF-09, NFR 3.1 (Documents: 2,000 MVP; 10,000 year 1; 40,000 year 3) @ Non-Functional Specification v1.5)
- **NFR-002**: Every screen this feature adds MUST:
  - meet WCAG 2.1 level AA;
  - keep text contrast at 4.5:1 or better (3:1 for large text and interface parts);
  - work by keyboard with a visible focus indicator, including choosing a file and every dialog;
  - never use colour as the only signal;
  - follow the responsive rules of FS 9.7: desktop 1200 px and over, full shell; tablet 768 to 1199 px, navigation collapses to icons; phone under 768 px, bottom bar and forms in one column;
  - use plain English at about a Year 8 reading level.

  (src: NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-UX-09 @ Non-Functional Specification v1.5; FS 9.7 @ Functional Specification v1.5)
- **NFR-003**: All test data MUST be synthetic, and the simulated suite MUST pass with no tenant and no internet. Mock results MUST NOT be treated as proof that the real document store, labels service or record store enforces the rules, or that co-authoring works. (src: NFR-SEC-D07, NFR-INT-09, NFR-INT-10, NFR-INT-11 @ Non-Functional Specification v1.5)

### Key Entities

- **Document**: a pointer to a file in the document store. Fields: title, address, file identity (drive and item), document type, document date, sensitivity label, retention label, label state, scope, sensitivity, responsible person, state (active, archived, soft-deleted). The table exists (F-005 `srih_document`). The retention label and label state are not in its schema (A-03). **Source**: FS 5.2 @ Functional Specification v1.5; F-007 D3.
- **Document link to a record**: connects a document to its parent and to further records of the kinds in FR-001. Only interaction-to-document exists today (A-04). **Source**: FS-DOC-02 @ Functional Specification v1.5.
- **Link (person to document)**: one role per link (existing, F-005 `srih_link`). **Source**: FS 5.2, FS-DM-04 @ Functional Specification v1.5.
- **Topic**: from the topic list (existing, `srih_topic`). Connecting a document to topics is new (A-04). **Source**: FS 5.2 @ Functional Specification v1.5; Q2.
- **Document settings**: the document type list, the allowed file-type list and the retention mapping (new settings). **Source**: FS-ADM-01, FS 5.2 (`srih_setting`) @ Functional Specification v1.5; Q2, Q4.
- **Document answer-key entry**: the expected results of FR-028 for one case and one seeded user. Test-only. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Uploads (FR-001 to FR-004):
  - 100% of the answer key's permitted uploads end with the file in the folder for the parent's scope and sensitivity, both labels equal to the answer key (or "Label not applied" where the case says so), one Document record, and 0 bytes of file content in the record store or any custom component.
  - 100% of the refusal inputs of FR-027 item 12 are refused with the message the answer key expects, and 0 of them store anything.
- **SC-002**: Store and retry failures (FR-005): with each mock in each fault mode, 0 documents are listed without both file and record, 0 copies of a file are kept by the hub, and 0 retried uploads create a second file or record.
- **SC-003**: Lists and pages (FR-011, FR-013, FR-014): for 100% of the answer key's records, filters and seeded users, the Documents tab rows and counts and the document page equal the answer key.
- **SC-004**: Access (FR-012, FR-017, FR-022):
  - 0 documents, records or people the user may not open appear in any list, count, filter value, search, linked list, page, download or edit address, or open by direct or incoming link;
  - the canary sweeps (IT-30, IT-31) find 0 canaries outside their scope on every surface this feature adds.
- **SC-005**: Links (FR-009, FR-010): 100% of the answer key's permitted links make the document appear on the linked record. 0 links to a record of another scope or sensitivity, of the wrong role side, with a retired role, or to the parent's link end are accepted. 0 files move or are copied because of a link.
- **SC-006**: Tags and settings (FR-007, FR-008): 0 free-text or off-list tags are accepted, and 0 retired values are offered. A settings change by the hub administrator applies to the next upload or tag with 0 releases. 0 settings changes by other users succeed.
- **SC-007**: Co-authoring (FR-016): "Edit in Microsoft 365" is offered to 100% and only to the answer key's users with update rights, and leads to the file in its own folder. In the sandbox run by a person, two seeded users edit one linked Word file at once, and the result is recorded.
- **SC-008**: Keeping current (FR-018, FR-019, FR-021): 0 outright deletes succeed. 100% of soft deletes and archives keep links, labels, history and the file. 100% of changes are in the history with who and when.
- **SC-009**: Page loads (NFR-001): in the pipeline test in simulated mode, at least 95% of Documents tab and document page loads complete within 3 seconds.
- **SC-010**: The pack (FR-027 to FR-030): 100% of the cases in FR-027 are in the pack, each with an answer-key entry. Two builds are identical. The Local pack counts reconcile within 5%. All pack safety checks pass. 100% of this feature's tests that check seeded records read the answer key.
- **SC-011**: Mocks (FR-025): 100% of the operations this feature adds pass their contract tests and five fault tests in simulated mode, and every route it adds is reached through the one start command.
- **SC-012**: Theme (FR-026): 100% of F-024 screens contain 0 colour, size or spacing literals. The G5 pack holds a light screenshot of every F-024 screen, and a dark and a contrast screenshot of the Documents tab and the document page.

## Assumptions

- **A-01 — Existing parts reused (Observed)**: The following exist and are reused, all read in this session:
  - F-007: the store, read, download, list and move operations, `connectors/document-store/port.ts`.
  - F-007's documents mock, including its "leaves out" list (versions, co-authoring, upload sessions, retention labels), `mocks/document-store/description.ts`.
  - F-008: CON-12 labels with the sensitivity and retention label lists as settings (FR-018, FR-019).
  - F-005: the Document, link and topic tables. `document.schema.json` has title, url, driveId, driveItemId, documentType (free text, at most 100 characters), sensitivityLabel and documentDate, all class `general`. It has no tag, topic or retention-label field.
  - F-006 rights; F-013 page building blocks; the Documents sections of F-014 (title, type, date, no link); F-016's interaction documents list and "View source"; F-018's attachment storing.
  - The documents seed `data/synthetic/seeds/sys-004.json` (pack 2.16.0) holds 17 files, all parented by interactions, of seven types. The records seed holds two `srih_documents` rows.
- **A-02 — Local pack**: This feature extends the Local pack (SYN 9.1). The Pilot pack's 2,000 documents and 60 formal letters (12 restricted, SYN 9.2) are not built here. (src: SYN 9.1, SYN 9.2 @ Synthetic Data Specification v1.3)
- **A-03 — Retention label and label state on the Document record**: FS 5.2 lists only "sensitivity label". The plan states where the retention label and the label state are held. A schema change needs DC-02 classification, an ADR and a G3 change request.
- **A-04 — Document links to records and topics**: Links of FS 5.2 join a person to an artefact. The record store has only an interaction-to-document relationship. The plan states how document links to the other record kinds, and to topics, are held. A schema change needs an ADR.
- **A-05 — Retention label in the store step**: F-007's store operation applies only the sensitivity label today (F-007 FR-035, D1). Applying the retention label in the same step changes F-007's operation and its mock. The plan raises a change request at G3 if it does.
- **A-06 — Virus scanning**: scanning uploaded files for malware is not in the baseline. The hub relies on the document store's own protection and builds none of its own.
- **A-07 — Opening or downloading is a read, not an export**: FS-ACC-02 "export" means producing Excel, Word or PDF from hub records. Opening or downloading the stored file is a read, logged under FS-ACC-08 for restricted documents. The security lead confirms this at G3.
- **A-08 — No "Email" action**: an F-050 implementation note lists an "Email" round action for F-024. FS 6.9 has no such requirement, and D20 and NFR-INT-13 limit sending, so this feature adds none.
- **A-09 — Roadmap dependency**: `features.yml` lists only F-016 as F-024's dependency. F-007 OI-05 asked a person to add F-007. Both F-007 and F-008 are merged, so the build is not blocked. Changing the roadmap is a person's decision.

## Dependencies

| Feature | What F-024 needs from it | State |
|---|---|---|
| F-005 Record store connector | Document, link, topic and setting tables; CON-08; records mock and seed | Merged |
| F-006 Access model | Rights per role and action; scope and sensitivity; totals over visible records; parent-change cascade; ring-fencing test pack | Merged |
| F-007 Document store connector | CON-05 store, read, download, list, move; documents mock and seed; label trigger (D1) | Merged |
| F-008 Audit, labels, security monitoring | CON-12 labels and their lists; read audit for documents (D5) | Merged |
| F-010, F-013 Shell and record screens framework | Layout, record page, tabs, forms, the one start command | Merged |
| F-014, F-016, F-021, F-023 | The person, organisation, interaction, commitment and risk pages that get the Documents tab | Merged |
| F-018 Capture | Attachments stored as documents (FS-CAP-09) listed in the interaction's tab | Merged |
| F-019, F-028 Assistant | Document source links that land on the document page (DEC-F019-09, DEC-F028-06) | Merged |
| F-048 Local data pack | The generator, cast and reconciliation this feature extends | Merged |
| F-050, F-051, F-052 Design system and theme | Primitives, tokens, "Documents" quick link and tab, page and card components, theme version 3 | Merged |

Features that build on this one: F-022 (Documents tab on issue and position pages); F-028 (search by meaning over documents); F-030 (briefing sources); F-033 (data quality); F-034 (admin screens for the settings of FR-008, bound by FR-026); F-035 (feed items for documents); F-036 (load at year-3 volumes; sandbox co-authoring evidence; IT-25 retention and hold run). The records retention, hold and disposal feature of F-008 D-Q5 builds on it too.

## Baseline decisions applied

| Decision | Where it applies in this spec |
|---|---|
| 1 — Auto mode for AI output is not built | Not applicable: no AI output |
| 2 — Pilot on mocks and synthetic data; no connector switched to live | FR-025, NFR-003 (simulated in this build; sandbox run by a person) |
| 3 — Integration console | Not applicable |
| 4 — The coding agent writes invented content only under WVR-002 | FR-030 |
| 5 — Names screened against a test list only | FR-030: people come only from the cast; any new invented name is screened |
| 6 — Pilot in a UST Azure environment in Australia | No new hosting; files stay in the document store in Australia (NFR-ARC-02) |

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row.

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope parts |
|---|---|---|---|---|
| FS-DOC-01 | Functional Specification v1.5 | Covered | FR-001, FR-002, FR-013; Story 1 sc. 1; SC-001 | Store structure itself: F-007 |
| FS-DOC-02 | Functional Specification v1.5 | Covered | FR-001, FR-007, FR-009 to FR-012; Stories 1, 3, 4; SC-001, SC-005, SC-006 | - |
| FS-DOC-03 | Functional Specification v1.5 | Covered | FR-016; Story 5; SC-007 | Co-authoring itself is Microsoft 365's; its evidence comes from the sandbox (NFR-INT-11) |
| FS-DOC-04 | Functional Specification v1.5 | Covered | FR-003, FR-008; Story 1 sc. 2, 3, 5; SC-001 | The label call itself: F-007 and F-008 |
| FS 6.9 (section) | Functional Specification v1.5 | Covered | Stories 1 to 6 | - |
| FS 12 (BR-10) | Functional Specification v1.5 | Covered | Through FS-DOC-01 to 04 | - |
| FS-ACC-07, BRU-11 | Functional Specification v1.5 | Covered in part | FR-002, FR-009, FR-020; Story 1 sc. 1; Story 3 sc. 2; Story 6 sc. 4 | The move within 15 minutes: F-006 cascade, F-007 move |
| FS section 4, FS-ACC-03, FS-ACC-04 | Functional Specification v1.5 | Covered | FR-001, FR-012, FR-017, FR-022; Story 2 sc. 8, 9; Story 3 sc. 4, 5; SC-004 | The access model itself: F-006 |
| FS-ACC-01, FS-ACC-02, FS 2.2 | Functional Specification v1.5 | Covered | FR-001, FR-016, FR-018, FR-019; Story 1 sc. 6; Story 5 sc. 2; Story 6 sc. 3 | Rights themselves: F-006 |
| FS-ACC-08 | Functional Specification v1.5 | Covered | FR-015, FR-021; Story 2 sc. 6; Story 6 sc. 5 | Logging mechanism: F-006, F-008 |
| FS D12, D20 | Functional Specification v1.5 | Covered | FR-002, FR-005, FR-016; A-08 | - |
| FS-ACC-10 | Functional Specification v1.5 | Out of scope | Actors table (support administrators have no role here) | Elevation: F-008 |
| NFR-INT-13 | Non-Functional Specification v1.5 | Covered | A-08 (nothing sent outside; no "Email" action) | - |
| NFR-ARC-02 | Non-Functional Specification v1.5 | Covered | Baseline decision 6 row; files stay in the document store in Australia | Residency of the store itself: the tenant's settings, checked by a person (SIM-TEN) |
| NFR-AI-04 | Non-Functional Specification v1.5 | Out of scope | Governance flags (documents are already an AI source) | Assistant sources: F-019, F-028 |
| NFR open item N9 (records retention schedule) | Non-Functional Specification v1.5 | Out of scope | FR-008, P-01 (the client supplies the retention mapping) | Evoenergy records management |
| FS-DM-01, FS-DM-04, FS-DM-05, FS-ROL-01 | Functional Specification v1.5 | Covered in part | FR-010, FR-011; Story 2 sc. 3; Story 3 sc. 3 | The role lens chip across views: F-015 |
| FS-DM-06, FS-REG-08, FS-ADM-01, FS-ADM-02, BRU-09 | Functional Specification v1.5 | Covered in part | FR-007, FR-008, FR-010; Story 4 | Admin screens: F-034 |
| FS-DM-08 | Functional Specification v1.5 | Covered | FR-001, FR-018; Story 6 sc. 2 | - |
| BRU-10 | Functional Specification v1.5 | Covered | FR-019; Story 6 sc. 3 | - |
| FS-REG-09, FS 9.4 S4, S5 | Functional Specification v1.5 | Covered in part | FR-013; Story 2 sc. 1, 2 | The rest of the page: F-014 |
| FS-INT-04 | Functional Specification v1.5 | Covered in part | FR-013 (organisation rolls up its units); Story 2 sc. 2 | Timeline: F-016 |
| FS-INT-05 | Functional Specification v1.5 | Covered in part | FR-015, FR-017; Story 2 sc. 6, 8 | "View source" itself: F-016 |
| FS-ASK-02 | Functional Specification v1.5 | Covered in part | FR-017 (document sources land on the document page); Story 2 sc. 8 | The answer and its sources: F-028 |
| FS-CAP-09 | Functional Specification v1.5 | Out of scope | Attachments appear in the interaction's Documents tab (FR-013) | Storing attachments: F-018 |
| FS 9.3, 9.5, 9.6, 9.7 | Functional Specification v1.5 | Covered | FR-013, FR-014, FR-023, NFR-002 | - |
| FS 5.2 (`srih_document`, `srih_link`, `srih_topic`, `srih_setting`) | Functional Specification v1.5 | Covered | Key Entities; FR-002, FR-007, FR-008, FR-010 | Tables: F-005; A-03, A-04 for the plan |
| BI-15 | Business intent 1.0 | Covered | FR-002; Story 1 | - |
| Design reference section 5 (decisions 1, 2) | Design reference, draft 30 Nov 2026 | Covered | FR-014; Story 2 sc. 5 | - |
| NFR-PERF-02 | Non-Functional Specification v1.5 | Covered in part | NFR-001 (pipeline measurement is a Proposal); Story 2 sc. 10; SC-009 | Load test and production monitoring: F-036 |
| NFR-PERF-01, NFR-PERF-09, NFR 3.1 (documents) | Non-Functional Specification v1.5 | Out of scope | NFR-001 cites them | Load at 200 users and 40,000 documents: F-036 |
| NFR-UX-01, 03, 04, 05, 06, 07, 09, 10 | Non-Functional Specification v1.5 | Covered | NFR-002, FR-023, FR-024, FR-026; Story 2 sc. 11, 12; Story 1 sc. 7 | Independent audit: F-036 |
| NFR-SEC-A10, NFR-SEC-A11, NFR-SEC-D03, NFR-SEC-D07, NFR-SEC-D08 | Non-Functional Specification v1.5 | Covered | FR-002, FR-006, FR-016, NFR-003 | - |
| NFR-DAT-01, NFR-DAT-06 | Non-Functional Specification v1.5 | Covered | FR-004, FR-007, FR-021 | Retention of the history: F-006, F-008 |
| NFR-DAT-03, NFR-DAT-05 | Non-Functional Specification v1.5 | Covered in part | FR-003 (retention label on upload), FR-019 (no deletion) | Records design, hold and disposal: the new feature of F-008 D-Q5 |
| NFR-DAT-09 | Non-Functional Specification v1.5 | Out of scope | Edge case (responsible person leaves) | Reassignment: F-031 |
| NFR-AVL-12, NFR-INT-03 | Non-Functional Specification v1.5 | Covered | FR-005, FR-024 | - |
| NFR-AI-08 | Non-Functional Specification v1.5 | Covered in part | FR-006 (content never interpreted here) | Assistant behaviour: F-019, F-028 |
| NFR-INT-06 | Non-Functional Specification v1.5 | Covered | FR-016 (listed in the plan if it applies) | - |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Non-Functional Specification v1.5 | Covered | NFR-003, FR-016, FR-025 | Sandbox runs: a person |
| NFR-RF-01 | Non-Functional Specification v1.5 | Covered | FR-022; SC-004 | Re-run at every release: F-036 |
| SIM 3.2 (CON-05, CON-08, CON-12) | Integration Simulation Specification v1.5 | Covered | Integration touchpoints | - |
| SIM-CON-04, SIM-CON-08, SIM-MCK-05, SIM-MCK-15, SIM-MCK-16 | Integration Simulation Specification v1.5 | Covered | FR-005, FR-025 | - |
| SIM-DAT-01 to 03, SIM-DAT-06 to 10 | Integration Simulation Specification v1.5 | Covered | FR-027, FR-030; Story 7 | - |
| IT-30, IT-31, IT-109, IT-115, IT-121 | Integration Simulation Specification v1.5 | Covered | FR-022, FR-024, FR-025; SC-004, SC-011 | Sandbox runs: a person |
| IT-122 | Integration Simulation Specification v1.5 | Covered in part | FR-005; Story 1 sc. 7 | A user's upload is not queued, because the hub keeps no copy (F-007 Q3; Q6, decided by the product owner on 10 Dec 2026, option A). Job-stored documents and their storing after recovery: F-018. IT-122 needs a baseline change request, raised by the product owner |
| IT-25 | Integration Simulation Specification v1.5 | Out of scope | - | Retention and hold run: the feature of F-008 D-Q5, F-036 |
| SYN 12.2 (FS-DOC row), SYN 6.2, SYN 8 (content types 7, 8), SYN 8.4 | Synthetic Data Specification v1.3 | Covered | FR-027 items 2, 3, 9 | - |
| SYN 9.1, 9.6 | Synthetic Data Specification v1.3 | Covered | FR-027 item 14, FR-029 | - |
| SYN 9.2 | Synthetic Data Specification v1.3 | Out of scope | Cited in A-02 only | Pilot pack: not built by this feature |
| SYN-PRN-04, SYN-PRN-07 | Synthetic Data Specification v1.3 | Covered | FR-028, FR-029 | - |
| SYN-KEY-01, 04, 06 | Synthetic Data Specification v1.3 | Covered | FR-028 | - |
| SYN-SEED-01 to 04; SYN-CHK-02, 08, 11, 15, 16; SYN-TIM-01 | Synthetic Data Specification v1.3 | Covered | FR-027, FR-029, FR-030 | - |
| SYN-SAF-01, 03, 06, 09, 10; SYN-GEN-03, 06 | Synthetic Data Specification v1.3 | Covered | FR-030 | Client clearance of names: F-036 (decision 5) |
| Constitution P10 (served when started; answer-key rule) | Constitution 1.6.0 | Covered | FR-025, FR-028; Story 7 sc. 4, 5 | - |
| Product owner decision 7 Dec 2026 (one theme); F-051 FR-051; F-052 | F-051, F-052 (merged) | Covered | FR-023, FR-026; Story 2 sc. 11; SC-012 | - |
| F-050 FR-055, UI-27 (Documents quick link and tab) | F-050 (merged) | Covered | FR-013 | - |
| F-007 Q5, P-02, D1, FR-035, OI-04 (b) | F-007 (merged) | Covered | FR-003, FR-005, FR-009 (Q3) | OI-04 (b): the plan carries an end-to-end IT-122 test for upload failure |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Engager (SRIH Engager) | Uploads (create "own"); tags, links, opens for editing the documents they may update; opens and downloads documents in scope. **Source**: FS 2.2; F-006 FR-004 | Their scopes and clearance |
| Relationship owner (SRIH Relationship Owner) | Uploads in scope; updates as F-006 FR-004 allows. **Source**: FS 2.2 | Their scopes and clearance |
| S&E lead (SRIH S&E Lead) | Uploads and updates all documents in scope; soft deletes. **Source**: FS 2.2 | All in scope |
| Data steward (SRIH Data Steward) | Uploads and updates in scope; archives. **Source**: FS 2.2 | Their scopes and clearance |
| Approver, Executive (SRIH Approver, SRIH Executive) | Open and download only. **Source**: FS 2.2 | Their scopes and clearance |
| Hub administrator | Changes the document type list, allowed file types and retention mapping (settings); no business records by default. **Source**: FS 2.2, FS-ADM-01; F-006 FR-006 | Configuration only |
| Compliance reviewer | Reads the change history and audit reports (F-006, F-008); no new action here. **Source**: FS 2.2 | Audit only |
| UST support administrator | None in this feature. **Source**: FS 2.2, FS-ACC-10 | None |
| Synthetic-data maintainer and tests | Rebuild the pack, seeds and answer key; play the cases. **Source**: SYN-SEED-01, SYN-KEY-06 | Synthetic data only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Document: title, address, file identity, document type, document date, sensitivity label | general (F-005 schema) | Existing | No; a title may name a person (invented only) |
| Document: responsible person | general-personal (F-005 common fields) | Existing | Hub user |
| Document: retention label, label state | general (labels are general metadata, F-008 D-LBL); to be classified at plan (DC-02) | New (A-03) | No |
| File content | The class matching its sensitivity: General → general, Sensitive → sensitive, Ministerial – restricted → restricted (F-007 Q4) | Existing (store) | May hold views about named stakeholders |
| Document link to a record; document topics | general; to be classified at plan (DC-02) | New (A-04) | No |
| Link: person, document, role | general-personal (F-005 schema) | Existing | Yes; invented people only |
| Settings: document type list, allowed file types, retention mapping | general | New | No |
| Document answer-key entries | general; test-only | New | References invented people |

No column-secured opinion field (notes, sentiment, stakeholder views, relationship comment) is added or shown. Every document carries scope and sensitivity from creation (DC-01). (src: Data Classification and Privacy Standard v2.4.0; F-005 schemas; F-007 Q4; F-008 D-LBL)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-004 SharePoint Online | CON-05 | Hub to store and back, as the signed-in user | Files: store, read details, open, download, list; "Edit in Microsoft 365" address | general, sensitive, restricted | Catalogue release F; simulated only in this build |
| SYS-010 Microsoft 365 audit and Purview labels | CON-12 | Hub to labels service, on behalf of the signed-in user, inside F-007's store step | Sensitivity and retention label applied to a file; label read back | general | Catalogue release F; simulated only in this build |
| SYS-006 Dataverse | CON-08 | Hub to record store and back, as the signed-in user | Document records, document links to records and people, topics, settings, history | general, general-personal | Catalogue release F; simulated only in this build |

**Source**: integration-catalogue.yaml v2.7.0 (SYS-004 acts as the signed-in user, data classes general, sensitive, restricted; SYS-010 "reads and applies sensitivity and retention labels"; SYS-006 as the signed-in user). SIM 3.2 @ Integration Simulation Specification v1.5. **Observed**: the catalogue on this branch lists `["general", "security"]` for SYS-010. F-008 FR-019 records that `general`, needed for a label identifier, is added by a commit on the base. The plan confirms the data class.

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-PERF-02 | Page load 3 s for 95% (NFR-001) |
| NFR-PERF-01, NFR-PERF-09, NFR 3.1 | Load at 200 users and at 40,000 documents: F-036 |
| NFR-UX-01, 03, 04, 05, 06, 07, 09, 10 | Accessible, plain-English, themed screens and messages |
| NFR-SEC-A10 | Permissions per folder, never per file |
| NFR-SEC-A11 | Every store call made as the signed-in user |
| NFR-SEC-D03, NFR-SEC-D07, NFR-SEC-D08 | Classification on every document; synthetic data; text shown as text |
| NFR-DAT-01, NFR-DAT-03, NFR-DAT-05, NFR-DAT-06 | History; retention labels; no deletion; validation |
| NFR-AVL-12, NFR-INT-03 | No loss and plain messages when a service is down |
| NFR-AI-08 | Injection traps in documents are never interpreted here |
| NFR-INT-06 | "Edit in Microsoft 365" listed if it is a direct call |
| NFR-RF-01 | Ring fence on every new surface |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Mocks with no tenant; mock credentials; evidence from real services (co-authoring) |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Documents tabs, document page, open and download, "Edit in Microsoft 365" address, and the landing page for document links from the assistant and other features. Ring-fencing and residency assessment (D14) before G3; each surface added to the ring-fencing test pack and canary sweeps (FR-022) |
| Scores, ranks, profiles or records opinion about a person | Yes | Nothing is scored or ranked. Uploaded files, such as briefing notes and talking points, may record views about named stakeholders. The privacy and automated-decision assessment (D12) covers what files may hold and confirms that nothing here is automated decision-making (REG-003; REG-004 is To confirm) |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-004/CON-05, SYS-010/CON-12 (inside F-007's store step) and SYS-006/CON-08. The CON-05, CON-12 and CON-08 connector specifications and the documents, labels and records mock specifications (D11, D15) are updated for every operation this feature adds (A-04, A-05) |
| Needs live use of a system the catalogue marks `not_approved` | No | All three are `baseline`; no live use (decision 2) |
| The web app would call a service directly, not through the backend-for-frontend | Yes, to confirm at plan | All data calls go through the backend-for-frontend. "Edit in Microsoft 365" sends the user's browser to the file in SharePoint with their own sign-in (FR-016). The plan decides whether that is a direct call. If it is, it must meet NFR-INT-06 and be listed in the plan |
| Sends anything to a person or system outside the organisation | No | Nothing is sent. No "Email" action is added (A-08) |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub or a mock. The coding agent writes the generator and its configuration, including invented document titles, letter text and list values (FR-030, WVR-002). Assessment: an E09 check before G3 that the agent-written pack content is logged in the writing audit and screened. Documents are already an AI source (NFR-AI-04); this feature changes nothing about that |
| Adds a licence, service or usage charge | Yes | Applying a sensitivity label is a metered call: USD 0.00185 per call, paid by the client in sandbox and live, and zero in simulated mode (F-008 FR-019, D-OD3-4). Each upload adds one. Files use the client's existing SharePoint storage. Cost model (D13) with build and run classes |
| Touches a regulatory obligation | Yes | Potential rows: REG-001 (ring fence on new surfaces), REG-002 (files stay in Australia), REG-003 (files about people), REG-004 (To confirm), REG-006 (retention labels), REG-007 (documents as evidence; To confirm), REG-008 (accessibility). The compliance owner decides applicability; this spec decides none |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption (Observed) | Existing parts from F-005 to F-008, F-013, F-014, F-016, F-018, F-048 and F-050 to F-052 are reused; 17 files in the documents seed, all parented by interactions | Tech lead | G3 |
| A-02 | Assumption | The Local pack holds the document cases; the Pilot pack is not built here | Product owner | G2 |
| A-03 | Assumption | The plan decides where the retention label and label state are held (possible schema change, ADR) | Architect | G3 |
| A-04 | Assumption | The plan decides how document-to-record and document-to-topic links are held (possible schema change, ADR) | Architect | G3 |
| A-05 | Assumption | Applying the retention label in F-007's store step may change that operation and its mock (change request at G3) | Architect | G3 |
| A-06 | Assumption | No malware scanning is built; the store's own protection is relied on | Security lead | G3 |
| A-07 | Assumption | Opening or downloading a stored file is a read, not an export (FS-ACC-02) | Security lead | G3 |
| A-08 | Assumption | No "Email" action is added | Product owner | G2 |
| A-09 | Assumption | Adding F-007 to F-024's `depends_on` (F-007 OI-05) is a roadmap change for a person | Product owner | Replanning |
| P-01 | Proposal | The client supplies the document type list, the allowed file types and the retention mapping (with records management, NFR open item N9); until then only the pack's synthetic values exist | Product owner | Before F-036 |
| P-02 | Proposal | The detailed choices marked **Proposal** in the stories and FRs: four header facts, newest-first order, the filter list, "Label not applied" retry, the "being moved" message, non-parent links that do not move the file, a title filled in from the file name, and the allowed file-type list | Product owner | G2 |
| Q1 to Q5 | Default (assumed - pending review) | See Clarifications and `clarifications-pending.md` | Product owner; privacy / compliance owner (Q4, with the client's records management) | G2 |
| Q6 | Decision (product owner, 10 Dec 2026, option A) | See Clarifications. IT-122 needs a baseline change request, raised by the product owner | Product owner | Before G3 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Document, correspondence, parent, linked record, tag, document type, sensitivity label, retention label, label state | **Proposed for the glossary**; owner: glossary owner. Not in the approved glossary (it holds placeholders only). Defined in this spec's Terms paragraph from FS 5.2, FS-DOC-01 to 04, FS-ACC-07 |
| Hub user, seeded user | Defined in the F-004 spec |
| Role, scope, sensitivity, responsible person | Defined in FS 2.2, FS-ACC-03, FS-ACC-04, FS-DM-08 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-024 brief, 2026-12-09 | Not a file |
| `AGENTS.md` | Repository instructions | `477b983e4ed1` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decisions 1 to 6 | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/business-intent.md` | 1.0, 30 Nov 2026 | `4062d4989d2c` |
| `governance/baseline/design-reference.md` | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `14193be7f1d5` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/regulatory/obligations-register.yaml` | Register (REG-001 to REG-010) | `57fa401f20fb` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
| `features.yml` | Backlog draft (F-024 entry) | `3b3e0837f49a` |
| `specs/007-document-store-connector/spec.md` | F-007 spec (merged; Q3, Q4, Q5, Q6, D1, D3, D4, P-02, OI-04, OI-05, FR-002, FR-003, FR-005, FR-006, FR-035) | `faeba7bbea25` |
| `specs/007-document-store-connector/plan.md` | F-007 plan (DEC-F007-07, DEC-F007-16) | `c8c160772b3f` |
| `specs/008-audit-labels-security-monitoring/spec.md` | F-008 spec (merged; FR-018, FR-019, D-LBL, D-Q5, D-OD3-4) | `99176c4147c3` |
| `specs/005-record-store-connector-and/data-model.md` | F-005 data model (link-stricter, N1) | `867e12f0f8bb` |
| `specs/014-stakeholder-register-and-organisation/spec.md` | F-014 spec (Q2, FR-003, FR-004, A-06) | `80f19385b670` |
| `specs/016-interaction-history/spec.md` | F-016 spec ("View source") | `5e899892bce6` |
| `specs/018-capture/spec.md` | F-018 spec (FS-CAP-09, IT-122 handling) | `b7c507508356` |
| `specs/021-commitments-and-obligations/spec.md` | F-021 spec (theme rule pattern) | `d393e45d836a` |
| `specs/023-risk-and-escalation-register/spec.md` | F-023 spec (FR-007 owner rule; layout pattern) | `48f3da5ac64c` |
| `specs/050-design-system-and-modern/spec.md` | F-050 spec (FR-055) | `ea5835680ebf` |
| `specs/050-design-system-and-modern/contracts/design-system-ui.md` | F-050 UI contract (UI-27) | `ed85bbbf2dad` |
| `specs/051-design-system-families-for/spec.md` | F-051 spec (FR-051 type strips) | `bc2126e91d5f` |
| `specs/019-assistant-connector-and-ai/implementation-notes.md` | DEC-F019-09 | `9a7fa9538d78` |
| `specs/028-ask-in-plain-english/plan.md` | DEC-F028-06 | `4837be19cbd0` |
| `packages/canonical-model/schemas/document.schema.json` | F-005 (read in this session) | `fae1a2c72646` |
| `packages/canonical-model/schemas/link.schema.json` | F-005 (read in this session) | `dba4ef3861ef` |
| `data/synthetic/seeds/sys-004.json` | Documents seed, pack 2.16.0 (counted in this session) | `206a90ef61c6` |
| `data/synthetic/seeds/sys-006.json` | Records seed, pack 2.16.0 (counted in this session) | `4117feffcec9` |
| `data/synthetic/documents-seed.ts` | Documents seed generator | `d7138bb0d449` |
| `mocks/document-store/description.ts` | Documents mock "leaves out" list | `33ed67987262` |
| `connectors/document-store/port.ts` | CON-05 operations | `8d314fc55416` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd v2.7.0 | `b68c85187c06` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |

## Gate status

G2: not approved (filled only by the approval record)
