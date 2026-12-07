# Feature Specification: Issues, positions and message library

**Feature Branch**: `sdd/F-022`

**Created**: 2026-12-08

**Status**: Draft (specify stage). G2 not approved.

**Input**: User description: "Feature F-022 - Issues, positions and message library. Create the feature with --number 22 --short-name issues-positions-and-message. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.7. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated"

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-08. A default marked `(assumed - pending review)` was applied under `prompts/clarify-headless.md` step 3 because no person was available; it is not a person's decision.

## Clarifications

### Session 2026-12-08 (specify, no person available)

Five questions were raised (`clarifications-pending.md`). Each carries a recommended default, applied below and marked **(assumed - pending review)**. None is a person's decision; the product owner confirms or changes each at the spec gate. No `[NEEDS CLARIFICATION]` marker is left.

- Q1: Who is the "one named approver" of a position (FS-POS-04, FS open item O4)? → **Default A** (assumed - pending review): each position names one approver, chosen by a user who may update the position from the hub users who hold SRIH Approver and may open the position. Only that named approver may approve or return a version of it. Applied in FR-013, FR-016, Story 3.
- Q2: Who may see a position version that is still a draft (BRU-03)? → **Default A** (assumed - pending review): a Draft version is seen only by the position's owner and the version's authors; a version In review is also seen by the named approver. A position that has never had an approved version is seen only by those people. Everyone else who may open the position sees only its approved versions. Applied in FR-019, Story 4.
- Q3: What does the approver's "update positions in review" right (FS 2.2) allow? → **Default A** (assumed - pending review): the approver records a decision (approve, or return with a comment) on the version in review. The approver does not change its wording; a change of wording goes back to the authors through a return. Applied in FR-016, FR-017, Actors and access.
- Q4: Which statuses does an issue have, and which count as "open" (F-014 Q2 left this to F-022)? → **Default A** (assumed - pending review): Open and Closed; only Open counts as open. Applied in FR-003, FR-009.
- Q5: Who may retire a position, and is retirement final? → **Default A** (assumed - pending review): a user who may update the position retires it in one action, which is recorded with who and when; a retired position is not brought back, and its wording is reused only through a new position. Applied in FR-021, Story 3.

## User Scenarios & Testing

Terms: an **issue** is a record of type issue, opportunity, sensitivity or emerging topic, with a **state of play** summary (FS-POS-01; FS 5.2 `srih_issue`). A **position** is an entry in the **message library**: a position statement, key message, template or question-handling note (FS-POS-03; FS 5.2 `srih_position`). A position has numbered **versions** that hold its wording (FS 5.2 `srih_positionversion`). The **current approved version** is the newest approved version of a position that is not retired; it is the only version used in briefs and AI answers (FS-POS-06). An **author** of a version is a user who created it or changed its wording (Assumption A-04). The **owner** of an issue or position is its responsible person (FS-DM-08). The **named approver** is the approver recorded on the position (FS 5.2; Q1). A record a user **may open** is one the access model (F-006) returns to that user. **Stakeholder**, **person**, **organisation** and **unit** are as defined in the F-014 spec. (src: FS-POS-01, FS-POS-03, FS-POS-06, FS 5.2, FS-DM-08 @ Functional Specification v1.5; F-014 spec, Terms)

### User Story 1 - Record an issue and see where it stands (Priority: P1)

An engager records an issue, opportunity, sensitivity or emerging topic, writes a short state of play, and links the people involved, with the role each plays, the interactions where it came up and the positions that answer it. Anyone who may open it sees the whole picture on one page, and sees its state of play on the records of the people linked to it.

**Source**: FS-POS-01, FS-POS-02, FS 9.4 S9 @ Functional Specification v1.5.

**Why this priority**: Issues and their state of play are a business requirement in their own right (BR-06, BR-13), and positions, briefs and the accountability view hang off them. **Source**: FS 12 (BR-06, BR-13 rows) @ Functional Specification v1.5; BI-01 @ Business intent 1.0.

**Independent Test**: **Proposal** — In simulated mode, as each seeded user of the answer key, create an issue of each type, link people with roles, interactions and positions, then open the issue list, the issue page and each linked person's page, and compare with the answer key.

**Acceptance Scenarios**:

1. **Given** a user whose role allows create, **When** they create an issue, **Then** they can choose its type from issue, opportunity, sensitivity and emerging topic, and must give a title and a state of play; the issue is saved with a scope and a sensitivity level, status Open and the creating user as owner. **Source**: FS-POS-01 acceptance ("Types selectable"), FS 5.2, FS-DM-08 @ Functional Specification v1.5; NFR-SEC-D03 @ Non-Functional Specification v1.5; Q4 (assumed - pending review).
2. **Given** an issue the user may open, **When** they open its page, **Then** it shows the title, type chip, status, owner, description and state of play, and lists the linked people (each with role and organisation), the linked interactions and the linked positions; each position shows its current approved wording with a lock icon, or says in words that it has no approved version. **Source**: FS-POS-02 acceptance ("Issue page lists all three"), FS 9.4 S9, FS 9.5 @ Functional Specification v1.5.
3. **Given** a person linked to an issue the viewer may open, **When** the viewer opens that person's record page, **Then** the issue appears in the page's issue list with its type and its state of play; **and given** an organisation, **then** its page shows the same for the issues linked to the people of the organisation and its units that the viewer may open. **Source**: FS-POS-01 acceptance ("state of play shown on linked stakeholders") @ Functional Specification v1.5; F-014 FR-003, FR-004, A-06.
4. **Given** a user who may update an issue, **When** they link a person, **Then** the link must carry exactly one role whose side matches the person's type, and the link is refused with a plain-English message if no role is given. **Source**: FS-DM-01, FS-DM-04, FS-ROL-02 @ Functional Specification v1.5.
5. **Given** a linked person, interaction or position that the viewer may not open, **When** the issue page or a list is shown, **Then** it is not listed, named or counted. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-006 FR-029.
6. **Given** the issue list, **When** the user filters by type, status, stakeholder role or client role, **Then** only matching issues are listed, each with its type chip; an issue "has role X" when any of its links has role X. **Source**: FS 9.4 S9, FS-ROL-01, FS-DM-05 @ Functional Specification v1.5.
7. **Given** an interaction the user may open, **When** they start a new issue from it, **Then** the issue opens already linked to the interaction and to its people with their roles. **Source**: FS-INT-03 @ Functional Specification v1.5.
8. **Given** an Open issue the user may update, **When** they close it, **Then** its status becomes Closed, it stays on every page that lists it with the status in words, and it no longer counts as open. **Source**: Q4 (assumed - pending review); NFR-UX-04 @ Non-Functional Specification v1.5.

---

### User Story 2 - Find the approved message to use (Priority: P1)

Before a meeting or a reply, an engager searches the message library for what the organisation has agreed to say on a topic: the position statement, the key messages, a template or the question-handling notes. They see the approved wording, marked as approved and locked, and nothing that is still a draft.

**Source**: FS-POS-03, FS-POS-06, FS-POS-08, FS 9.4 S10 @ Functional Specification v1.5.

**Why this priority**: An approved messaging repository is a business requirement (BR-12), and every brief and AI answer depends on knowing which wording is approved. **Source**: FS 12 (BR-12 row) @ Functional Specification v1.5; BI-18 @ Business intent 1.0.

**Independent Test**: **Proposal** — As each seeded user, run the answer key's library searches and filters (issue, role, type, status), open each expected position and compare the cards, the shown wording and the version history with the answer key.

**Acceptance Scenarios**:

1. **Given** the library, **When** a user searches by a word in a position's title or in the wording they are shown, **Then** the positions the answer key expects for that user and query are listed, and nothing else. **Source**: FS-POS-03 acceptance ("Library searchable") @ Functional Specification v1.5.
2. **Given** the library, **When** the user filters by issue, stakeholder role, client role, type or status, **Then** only matching positions are listed; a position "has role X" when any of its links has role X. **Source**: FS-POS-03 acceptance ("filterable by issue, role and type"), FS-POS-08 acceptance ("Role filter works on the library"), FS-DM-05 @ Functional Specification v1.5.
3. **Given** a position card, **When** it is shown, **Then** it gives title, type, issue, status and review date, and the review date says "Review overdue" in words with an icon when it has passed. **Source**: FS 9.4 S10, FS-POS-07 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5.
4. **Given** a position with a current approved version, **When** a user who may open it opens its page, **Then** the page shows the current approved wording with a lock icon and the word "Approved", the version number and approval date, and the version history of every approved version, newest first. **Source**: FS 9.4 S10 ("current approved text, version history ... Approved text shows a lock icon") @ Functional Specification v1.5.
5. **Given** a position that also has a newer version in Draft or In review, **When** a user who is not its owner, an author or (for In review) the named approver opens it, **Then** they see only the approved versions, and the current approved wording is still the one shown as approved. **Source**: BRU-03, FS-POS-06 @ Functional Specification v1.5; Q2 (assumed - pending review).
6. **Given** a retired position, **When** it is listed or opened, **Then** it shows "Retired" in words, has no current approved version, and its earlier approved versions show as history only. **Source**: FS-POS-04 ("→ Retired"), FS-POS-06 acceptance ("never quotes a draft or retired version") @ Functional Specification v1.5.
7. **Given** a user who may update a position, **When** they link a person to it, **Then** the link carries exactly one role, like a link on any other record. **Source**: FS-POS-08, FS-DM-01, FS-DM-04 @ Functional Specification v1.5.

---

### User Story 3 - Get a position approved by one named approver (Priority: P1)

An author drafts a position or a new version of it and submits it. The named approver reviews it and either approves it or returns it with a comment. On approval the version gets the next number, is locked, and becomes the wording everyone uses; the previous one stays as history.

**Source**: FS-POS-04, FS-POS-05, FS 8.3 @ Functional Specification v1.5; SIM 8 step 7, IT-13 @ Integration Simulation Specification v1.5.

**Why this priority**: Basic approval is part of the MVP (BR-14 basic), and showcase step 7 plays it. Separation of duties (an author cannot approve) is a security requirement. **Source**: FS 6.7 ("Basic approval at MVP"), FS 12 (BR-14 row), BRU-05 @ Functional Specification v1.5; NFR-SEC-A03 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — Play the pack's approval cases as the seeded users the answer key names: submit, approve, return, re-submit, approve as the author, approve as an approver who is not named, and retire; compare statuses, version numbers, the current approved version and the recorded decisions with the answer key. Play showcase step 7 on the pack's pricing position.

**Acceptance Scenarios**:

1. **Given** a user whose role allows create, **When** they create a position, **Then** they give its title and type (position statement, key message, template or question-handling note), may link it to an issue, and write the first version's wording; the position and the version are Draft, with the creating user as owner and author. **Source**: FS-POS-03, FS-POS-04, FS 5.2 @ Functional Specification v1.5.
2. **Given** a Draft version and a named approver, **When** a user who may update the position submits it, **Then** the version and the position move to In review, who submitted it and when are recorded, and the event is recorded for the approver's notification. **Source**: FS-POS-04, FS 8.3 steps 1 and 2, FS 5.2 (submitted by and on) @ Functional Specification v1.5; FS-NOT-02 (notification carried by F-032).
3. **Given** a version In review, **When** the named approver, who is not one of its authors, approves it, **Then** it gets the next version number (1, 2, 3 … in the order of approval, with no gap), is locked, becomes the current approved version, and who approved it and when are recorded; the version it replaces stays as locked history and is no longer current. **Source**: FS-POS-05, FS 8.3 steps 4 and 5, FS 5.2 (approved by and on, locked) @ Functional Specification v1.5.
4. **Given** a version In review, **When** an author of that version asks to approve it, whatever roles they hold, **Then** the approval is refused with a plain-English message and nothing changes. **Source**: FS-POS-04 acceptance ("the author cannot approve their own draft"), BRU-05 @ Functional Specification v1.5; F-006 FR-005; IT-13 @ Integration Simulation Specification v1.5.
5. **Given** a version In review, **When** a user who is not the named approver (including another SRIH Approver) asks to approve or return it, **Then** the hub refuses with a plain-English message and nothing changes. **Source**: FS-POS-04 acceptance ("Only the approver can approve") @ Functional Specification v1.5; Q1 (assumed - pending review).
6. **Given** a version In review, **When** the named approver returns it, **Then** a comment is required, the version goes back to Draft with the comment kept and shown to its owner and authors, and the event is recorded for the author's and owner's notification. **Source**: FS 8.3 step 3 ("returns with a comment") @ Functional Specification v1.5; FS-NOT-03 (notification carried by F-032).
7. **Given** an approved version, **When** any user, in any role, tries to change its wording or any of its details, **Then** the change is refused and the version is unchanged; **and when** a user who may update the position chooses to edit it, **Then** a new Draft version is made, starting from the current approved wording, and the approved version stays current until the new one is approved. **Source**: FS-POS-05 and its acceptance ("Editing an approved position creates a new draft version"), BRU-04 @ Functional Specification v1.5; NFR-SEC-D06 @ Non-Functional Specification v1.5.
8. **Given** a position, **When** a user who may update it retires it, **Then** it shows Retired, it has no current approved version, no version of it can be submitted or approved, and who retired it and when are recorded (Q5). **Source**: FS-POS-04, FS-POS-06 @ Functional Specification v1.5; Q5 (assumed - pending review).
9. **Given** the pack's pricing position with versions 1 to 3 approved and a version In review with real changes from version 3, **When** the named approver approves it, **Then** it becomes version 4, locked and current, and version 3 becomes history. **Source**: SIM 8 step 7 @ Integration Simulation Specification v1.5; SYN 9.4 ("Positions in review: 1 awaiting approval"), SYN 12.1 step 7 @ Synthetic Data Specification v1.3.
10. **Given** two decisions or changes on the same version at the same moment (for example an approval and a return), **When** both arrive, **Then** one succeeds, the other is told the record changed, and nothing is lost. **Source**: SIM-CON-04 ("conflict") @ Integration Simulation Specification v1.5; **Proposal**.

---

### User Story 4 - Keep drafts private until they are submitted (Priority: P1)

A draft position is work in progress. Only its owner and authors see it; once submitted, the named approver sees it too. No one else, and no brief or AI answer, ever uses draft wording.

**Source**: BRU-03, FS-POS-06 @ Functional Specification v1.5; F-006 spec (BRU-03 row: "applied by the features that hold drafts (F-016, F-018, F-022)").

**Why this priority**: Showing or quoting unapproved wording is the risk the message library exists to prevent. **Source**: FS-POS-06, BRU-06 @ Functional Specification v1.5; BI-18 @ Business intent 1.0.

**Independent Test**: **Proposal** — For each draft and in-review case in the answer key, open the library, search, filter and open by direct link as each seeded user, and check who sees the draft.

**Acceptance Scenarios**:

1. **Given** a position whose only version is Draft, **When** any user other than its owner and the version's authors searches, filters, lists or opens it by direct link, **Then** it is not found and nothing about it is shown or counted. **Source**: BRU-03 @ Functional Specification v1.5; Q2 (assumed - pending review); F-006 FR-029.
2. **Given** a version In review, **When** the named approver opens the position, **Then** they see the version's wording labelled "In review — not approved"; **when** any other user who is not its owner or an author opens it, **Then** they do not see that version. **Source**: FS 8.3 step 2, BRU-03 @ Functional Specification v1.5; Q2 (assumed - pending review).
3. **Given** draft or in-review wording shown to a user who may see it, **When** it is shown, **Then** it is labelled in words as not approved, and it is never shown with the lock icon or the word "Approved". **Source**: FS-POS-06, FS 9.5 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5.
4. **Given** any position, **When** another feature asks for the wording to use (briefs, AI answers), **Then** only the current approved version is offered, and a position with none offers nothing. **Source**: FS-POS-06 and its acceptance @ Functional Specification v1.5; F-028 FR-013.

---

### User Story 5 - Keep positions up to date (Priority: P2)

Approved positions go out of date. Each carries a review date; when it passes, the owner sees that the review is overdue.

**Source**: FS-POS-07, FS 5.4 ("Review period: position 3 months") @ Functional Specification v1.5.

**Why this priority**: Out-of-date messages are a reputational risk; the steward's work list (F-031) builds on the flag. **Source**: FS-POS-07, FS-DQ-02 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — Open the pack's positions past their review date as their owners and as other users; approve a version and check the new review date.

**Acceptance Scenarios**:

1. **Given** a version is approved, **When** the approval is saved, **Then** the position's next review date is set to the approval date plus the position review period setting (default 3 months). **Source**: FS 5.4, FS-DQ-02 ("next review date set from configurable review periods") @ Functional Specification v1.5; NFR-DAT-08 @ Non-Functional Specification v1.5.
2. **Given** a position that is not retired and whose next review date has passed, **When** it appears on a library card or its page, **Then** it shows "Review overdue" with an icon and the word; **and when** its owner filters the library to their own positions with a review overdue, **Then** it is listed. **Source**: FS-POS-07 ("overdue reviews are flagged to the owner"), FS 9.4 S10 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5.
3. **Given** a user who may update a position, **When** they change its next review date, **Then** the date changes without a new version and without unlocking any version. **Source**: FS-POS-05, FS 5.2 (next review date is a position field, not a version field) @ Functional Specification v1.5; **Proposal**.

---

### User Story 6 - Every case can be tested from the synthetic data pack (Priority: P1)

Every scenario above runs on data the pack generator produces, with a known right answer, and the same data seeds the records mock.

**Source**: F-022 brief; SYN-PRN-04, SYN-KEY-01, SYN-SEED-01 @ Synthetic Data Specification v1.3; SIM-DAT-10 @ Integration Simulation Specification v1.5.

**Why this priority**: No test data is written by hand; without the pack cases no other story can be tested. **Source**: F-022 brief; NFR-SEC-D07 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — Build the pack twice from the same configuration, compare, run the pack checks, and confirm every case in FR-030 has an answer-key entry.

**Acceptance Scenarios**:

1. **Given** the extended generator, **When** the pack is built, **Then** it holds every case listed in FR-030, each with an answer-key entry written before the item. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.
2. **Given** two builds from the same configuration, **When** compared, **Then** they are identical, and the records seed matches the pack's items and counts. **Source**: SYN-PRN-07, SYN-CHK-15, SYN-CHK-16 @ Synthetic Data Specification v1.3.
3. **Given** the extended pack, **When** the automated checks run, **Then** every item is marked as simulated data, every named person is from the cast, no position wording states as fact a government decision, determination, price or date that has not been published, and the Local pack counts still reconcile within 5%. **Source**: SYN-SAF-01, SYN-SAF-04, SYN-SAF-10, SYN-CHK-08 @ Synthetic Data Specification v1.3.

---

### Edge Cases

- The named approver leaves, loses the SRIH Approver role or can no longer open the position while a version is In review: they can no longer approve it (access follows the directory, F-009); a user who may update the position names another approver, and the version stays In review (FR-013).
- The named approver is also an author of the version in review (for example they started the draft): they may not approve it (FR-016); the owner names another approver.
- A position has a newer version In review while its previous approved version is current: briefs and AI answers keep using the current approved version until the new one is approved (FR-018).
- An author wants to fix a typo in a version already In review: the approver returns it, the author fixes it and re-submits (Q3). **Proposal**: no withdraw action; a person may ask for one at the spec gate.
- An issue is linked to a person, interaction or position in another scope: the link exists, but a viewer who may not open the other record sees no trace of it (FR-007).
- An issue is closed while positions are linked to it: the positions keep their status and current approved version; closing an issue retires nothing (**Proposal**).
- A position's issue is one the viewer may not open: the position card and page show no issue and no sign that one exists (FR-007).
- A retired role is held on an existing link to an issue or position: it still shows (BRU-09; F-014 FR-026).
- Two users edit the same Draft version at the same moment: one save succeeds and the other is told the record changed; nothing is lost (FR-024).
- The records mock is down, slow, throttled, returns bad data or a duplicate: the user is told plainly the hub is busy or the save did not complete, and no change is lost; an approval is never half-done (a version is never approved without being locked and numbered) (FR-025, FR-026; IT-121).
- A save of a decision is received twice (a retry): it takes effect once; the version gets one number (FR-024).

## Requirements

### Functional Requirements

**Issues**

- **FR-001**: Users whose role allows create MUST be able to create issues, and users whose role allows update MUST be able to update them; everyone else MUST be refused with no change made. An issue MUST have a title, a type (issue, opportunity, sensitivity or emerging topic), a state of play, a scope and a sensitivity level from creation, and an owner; the creating user is the owner. It MAY have a description and a category. A required field left empty, or a value outside its reference list, MUST be refused with a message naming the field. (src: FS-POS-01, FS 5.2 (`srih_issue`), FS 2.2, FS-DM-08 @ Functional Specification v1.5; NFR-SEC-D03, NFR-DAT-06 @ Non-Functional Specification v1.5; DC-01 @ Data Classification and Privacy Standard v2.4.0; F-006 FR-004)
- **FR-002**: An issue MUST be linkable to people (each link carrying exactly one role whose side matches the person's type), to interactions and to positions, by a user who may update the issue and may open the record being linked; a link to a record the user may not open MUST be refused with a plain-English message that reveals nothing about that record. A link to a person without a role MUST be refused. A position belongs to at most one issue; an issue may have any number of positions. (src: FS-POS-02, FS-DM-01, FS-DM-04, FS-ROL-02, FS 5.2 (`srih_position`: issue) @ Functional Specification v1.5; F-014 FR-015)
- **FR-003**: An issue's status MUST be Open or Closed; a new issue is Open; a user who may update it MAY close it or reopen it. Only Open counts as open wherever another feature lists open issues (F-014 FR-003) (Q4, assumed - pending review). (src: FS 5.2 (issue status) @ Functional Specification v1.5; F-014 Q2 (decided: "which values count as 'open' is defined by F-021 to F-024"))
- **FR-004**: Each issue MUST have a page showing title, type chip, status, owner, description and state of play, and lists of the linked people (each with role and organisation), linked interactions and linked positions that the viewer may open. Each linked position MUST show its current approved wording with the lock icon, or say in words that it has no approved version. The page header MUST show status and owner; priority and next review date are not shown (A-05). (src: FS-POS-02 and its acceptance, FS 9.4 S9, FS 9.5 @ Functional Specification v1.5; design reference 1.2 and header facts table @ design-reference draft 30 Nov 2026)
- **FR-005**: The issue list MUST show each issue with its type chip, status and owner, and MUST be filterable by type, status, stakeholder role and client role, where an issue "has role X" when any of its links that the viewer may open has role X; it MUST be searchable by title and state of play. (src: FS 9.4 S9, FS-ROL-01, FS-DM-05 @ Functional Specification v1.5; NFR-DAT-10 (keyword part) @ Non-Functional Specification v1.5)
- **FR-006**: On a person's record page, each linked issue in the issue list (F-014 FR-003) MUST also show its type and its state of play; an organisation's page MUST show the same for the issues linked to the people of the organisation and its units that the viewer may open (F-014 A-06). (src: FS-POS-01 acceptance ("state of play shown on linked stakeholders"), FS-REG-09 @ Functional Specification v1.5; F-014 FR-003, FR-004)
- **FR-007**: Every list, search, filter value, total, page and linked list this feature adds MUST be worked out only over records the viewer may open, and MUST NOT return, name, count or link to any other record, by any route including a direct link. Every surface this feature adds MUST be added to the ring-fencing test pack and the app canary sweep. (src: FS section 4, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; NFR-RF-01 @ Non-Functional Specification v1.5; IT-30 @ Integration Simulation Specification v1.5; DC-05 @ Data Classification and Privacy Standard v2.4.0; F-006 FR-029)
- **FR-008**: When a user starts a new issue from an interaction they may open, the issue MUST open already linked to that interaction and to its people with their roles. The action on the interaction form is F-016's (FS 9.4 S6). (src: FS-INT-03 and its acceptance @ Functional Specification v1.5)
- **FR-009**: No role MUST be able to delete an issue, a position or a position version. (src: BRU-10 @ Functional Specification v1.5; NFR-SEC-D06 @ Non-Functional Specification v1.5)

**Message library**

- **FR-010**: Users whose role allows create MUST be able to create positions. A position MUST have a title, a type (position statement, key message, template or question-handling note), a scope and a sensitivity level from creation, an owner (the creating user) and a first version holding its wording; it MAY name an issue. (src: FS-POS-03, FS 5.2 (`srih_position`, `srih_positionversion`), FS 2.2, FS-DM-08 @ Functional Specification v1.5; DC-01 @ Data Classification and Privacy Standard v2.4.0; A-03)
- **FR-011**: The library MUST be searchable by words in a position's title and in the wording the viewer is shown, and filterable by issue, stakeholder role, client role, type and status, where a position "has role X" when any of its links that the viewer may open has role X. Each card MUST show title, type, issue, status and review date. People MUST be linkable to positions with exactly one role per link, as for issues (FR-002). (src: FS-POS-03 and its acceptance, FS-POS-08 and its acceptance, FS-DM-05, FS 9.4 S10 @ Functional Specification v1.5; NFR-DAT-10 (keyword part) @ Non-Functional Specification v1.5)
- **FR-012**: Each position MUST have a page showing the current approved wording with the lock icon, the word "Approved", its version number and approval date; the history of all approved versions, newest first; and, only to the users FR-019 allows, any Draft or In review version. The page MUST offer Submit or Approve (and Return) only to the users allowed to take that action. (src: FS 9.4 S10, FS 9.5 @ Functional Specification v1.5)

**Approval**

- **FR-013**: Each position MUST name one approver: a hub user who holds SRIH Approver and may open the position, chosen by a user who may update the position. Naming anyone else MUST be refused with a plain-English message. The named approver MAY be changed by a user who may update the position, including while a version is In review; the change is audited (Q1, assumed - pending review). (src: FS-POS-04 ("One named approver approves"), FS 5.2 (position: approver), FS 2.2 (SRIH Approver), FS open item O4 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5)
- **FR-014**: A position and its versions MUST move only through Draft → In review → Approved, and a position MAY then be Retired. A position's status MUST be the status of its newest version, or Retired. A position MUST have at most one version in Draft or In review at a time (**Proposal**). (src: FS-POS-04, FS 8.3 @ Functional Specification v1.5)
- **FR-015**: A user who may update the position MUST be able to submit its Draft version, only when the position has a named approver. Submitting MUST move the version and the position to In review and record who submitted it and when. The submission MUST be recorded as an event that F-032 uses to notify the named approver. (src: FS-POS-04, FS 8.3 steps 1 and 2, FS 5.2 (submitted by, submitted on), FS-NOT-02 @ Functional Specification v1.5)
- **FR-016**: Only the named approver MUST be able to approve or return a version In review, and never when they are an author of that version, whatever roles they hold. The approver MUST NOT change the version's wording (Q3, assumed - pending review). Every refused attempt MUST give a plain-English reason and change nothing. (src: FS-POS-04 and its acceptance, FS 2.2 (SRIH Approver: "Update: positions in review", "Cannot approve own draft"), BRU-05 @ Functional Specification v1.5; NFR-SEC-A03 @ Non-Functional Specification v1.5; F-006 FR-005; IT-13 @ Integration Simulation Specification v1.5)
- **FR-017**: Approving MUST, in one step that either completes or leaves nothing changed: give the version the next version number (approved versions numbered 1, 2, 3 … in the order of approval, with no gap); lock it; make it the position's current approved version; record who approved it and when; and set the position's next review date (FR-022). The version it replaces MUST stay locked, as history, and stop being current. Returning MUST require a comment, MUST put the version back to Draft with the comment kept and shown to the owner and authors, and MUST be recorded as an event that F-032 uses to notify the author and owner. (src: FS-POS-05, FS 8.3 steps 3 to 5, FS 5.2 (version number, approved by and on, locked), FS-NOT-03 @ Functional Specification v1.5)
- **FR-018**: A position MUST have exactly one current approved version (its newest approved version) or none (never approved, or retired). Only the current approved version MUST be offered as the wording to use, to every other feature that quotes a position (briefs, F-030; AI answers, F-028) and on every surface of this feature; Draft, In review, earlier approved and retired wording MUST NOT be offered as wording to use. (src: FS-POS-06 and its acceptance, FS 8.3 step 5, BRU-06 @ Functional Specification v1.5; F-028 FR-013)
- **FR-019**: A version in Draft MUST be seen only by the position's owner and the version's authors; a version In review MUST also be seen by the named approver. A position that has never had an approved version MUST be found, listed, counted and opened only by those same people. Draft and In review wording MUST be labelled in words as not approved and MUST NOT carry the lock icon or the word "Approved" (Q2, assumed - pending review). (src: BRU-03, FS-POS-06, FS 9.5 @ Functional Specification v1.5; F-006 spec (BRU-03 row); NFR-UX-04 @ Non-Functional Specification v1.5)
- **FR-020**: An approved version MUST NOT be changed by anyone, in any role, by any route, including the hub administrator, the UST support administrator and any service identity. Editing an approved position MUST make a new Draft version that starts from the current approved wording; the approved version stays current until another is approved. (src: FS-POS-05 and its acceptance, BRU-04 @ Functional Specification v1.5; NFR-SEC-D06 ("Tamper test by each role") @ Non-Functional Specification v1.5)
- **FR-021**: A user who may update a position MUST be able to retire it in one action, recorded with who and when. A retired position MUST have no current approved version, MUST show "Retired" in words, MUST keep all its versions as history, and MUST NOT accept a new version, a submission or an approval. Retirement is final (Q5, assumed - pending review). (src: FS-POS-04, FS-POS-06 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5)

**Review dates**

- **FR-022**: Approving a version MUST set the position's next review date to the approval date plus the position review period setting (default 3 months). A user who may update the position MAY change the next review date; this MUST NOT create a version or unlock one. (src: FS-POS-07, FS 5.4 ("Review period: position 3 months"), FS-DQ-02 @ Functional Specification v1.5; NFR-DAT-08 @ Non-Functional Specification v1.5)
- **FR-023**: A position that is not retired and whose next review date is before today (Canberra time) MUST show "Review overdue" with an icon and the word on its library card and its page, and its owner MUST be able to filter the library to their own positions with a review overdue. Listing overdue reviews for the steward on the data quality view is F-031. (src: FS-POS-07 and its acceptance, FS-DQ-02, FS-NOT-05, FS 9.6 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5)

**Changes, messages, mocks and tests**

- **FR-024**: Every create, change, link, submission, approval, return, retirement and change of named approver MUST be audited with who, when and what changed. A save the hub receives more than once (a retry) MUST take effect once. A save based on a record someone else has changed since it was read MUST be refused as a conflict with a plain-English message and MUST NOT overwrite the other change (**Proposal**). (src: FS-ACC-08 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5; SIM-MCK-05 ("duplicate"), SIM-CON-04 ("conflict") @ Integration Simulation Specification v1.5; `features.yml` F-013 entry ("idempotent writes"))
- **FR-025**: Every message this feature shows MUST say what happened and what to do next, in plain English. When the record store is busy or unavailable the user MUST be told so, and no change MUST be lost. Status, type, Approved, In review, Draft, Retired and Review overdue MUST each be shown with an icon and a word, never by colour alone. Dates MUST be shown as "27 Nov 2026" in Canberra time, and the word "scope" MUST NOT be shown to users. (src: FS 9.5, FS 9.6 @ Functional Specification v1.5; NFR-UX-04, NFR-UX-09, NFR-UX-10 @ Non-Functional Specification v1.5; IT-121 @ Integration Simulation Specification v1.5)
- **FR-026**: Every record-store operation this feature adds MUST be offered by the records mock with its copy of the access rules, MUST have contract tests and a test for each of the five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate), and MUST give the same contract-test result in simulated and sandbox mode. Every screen and route this feature adds MUST be served by the project's one start command in simulated mode and reached by at least one test through it; every route that returns records MUST also be run by the access probe. (src: SIM-MCK-05, SIM-MCK-15, SIM-MCK-16, SIM-CON-08, IT-109, IT-115 @ Integration Simulation Specification v1.5; constitution 1.4.0 P10)
- **FR-027**: In simulated mode, showcase step 7 ("A position is approved: submit, approve, version locked") MUST be playable from the pack, by the scenario engine's `user.action` event and by hand, on the pack's pricing position. (src: SIM 8 step 7, SIM 7.2 (`user.action`: "an approver approves a position") @ Integration Simulation Specification v1.5; SYN 12.1 step 7 @ Synthetic Data Specification v1.3)

**Synthetic data pack and answer key**

- **FR-028**: Every issue, position and version in the records seed MUST carry a type from FR-001 or FR-010 and a status from FR-003 or FR-014, with the version numbering and locking of FR-017. Items earlier features' tests rely on MUST NOT be removed, and a value of theirs changed to meet this rule MUST be listed in the plan with each test that reads it (A-07). (src: SYN-CHK-04, SYN 8.4 ("Records (CON-08): ... issues, positions (content type 10)") @ Synthetic Data Specification v1.3; F-022 brief)
- **FR-029**: The answer key MUST record, for each case of FR-030 and each seeded user who tests it, before the item is generated: the expected issue list, library search and filter results for the answer key's queries; what each issue page and position page shows (including which versions the user sees, the current approved version and the history); the state of play shown on each linked person's and organisation's page; the outcome of each create, link, submit, approve, return, edit, retire and tamper attempt; the review-overdue flags; and the backends each item is seeded into (SYS-006) with the expected result of each connector test that uses it. The answer key MUST NOT be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3)
- **FR-030**: The pack generator MUST be extended so the Local pack holds at least one of each case below, generated by script, never by hand:
  1. issues of each of the four types, each with a state of play, in both scopes (Network, Retail-facing) and at each sensitivity level, including an Open and a Closed issue;
  2. issues linked to people with roles (including one person in two roles on one issue), to interactions and to positions; an issue with no position (SYN 9.5 "Issue with no approved position"); an issue linked to a person, an interaction and a position that a test user may not open; a link holding a retired role;
  3. positions of each of the four types, linked to an issue and to people with roles, and a position whose issue the test user may not open;
  4. the pricing position of storyline A: versions 1, 2 and 3 approved, each with real changes from the one before, and a version In review with real changes from version 3, named approver a seeded SRIH Approver (SYN 6.1 beats A1, A3; SYN 9.4; SYN 12.1 step 7); its wording worded as hypothetical where it touches a government decision, price or date (SYN-SAF-04);
  5. a position whose only version is Draft, with an owner and an author who are different users; a version In review authored by a seeded approver who is also its named approver; and a version returned with a comment;
  6. two seeded SRIH Approvers who may open the same position (one named, one not), and one who may not open it;
  7. a retired position with approved versions as history;
  8. positions whose next review date is past (SYN 9.5 "Positions past review date"), one of them retired, and one due in the future;
  9. a Retail-facing issue and a Retail-facing position each carrying a canary phrase in its state of play or wording (SYN 9.6);
  10. an approved, locked version for the tamper test by each of the nine roles and by each listed service identity.

  The Local pack holds at least one of each case; the Pilot pack figures (30 positions with 70 versions; 40 issues: 28 issues, 5 opportunities, 4 sensitivities, 3 emerging topics; 5 positions past review date; 7 issues with no approved position) are not part of this feature (A-02). (src: F-022 brief; SYN 6.1, SYN 6.4 (beat D3: "Issue; position; approval"), SYN 6.3 (beat C5: "Issue of type 'opportunity'"), SYN 8 content type 10 ("Three to four versions with real changes between them"), SYN 9.2, SYN 9.4, SYN 9.5, SYN 9.6, SYN 12.1 step 7, SYN 12.2 (FS-POS row) @ Synthetic Data Specification v1.3; SIM-DAT-06, SIM-DAT-08 @ Integration Simulation Specification v1.5)
- **FR-031**: The seeds built from the extended pack MUST carry each item's scope, sensitivity, responsible person and who may see it, record the pack version, keep dates as offsets from T and match the pack's items and counts. Two builds from the same pack and configuration MUST be identical. The Local pack counts of SYN 9.1 (10 organisations, 40 people, 150 interactions) MUST still reconcile within 5%. (src: SYN-SEED-01 to SYN-SEED-04, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16, SYN-PRN-07, SYN-TIM-01, SYN 9.1 @ Synthetic Data Specification v1.3)
- **FR-032**: Every person named in the extended pack MUST already be in the cast; no government, financial or health identifier MUST appear; every item MUST be marked as simulated data. All new written content (issue titles, states of play, position titles and wording, return comments) MUST be written by the coding agent under WVR-002, recorded in the writing audit and checked by the pack's safety checks; any new invented name MUST be screened as baseline decision 5 sets. A record that fails a check MUST be fixed by changing the generator or its configuration and regenerating, and each generation MUST be logged. (src: SYN-SAF-01, SYN-SAF-04, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06 @ Synthetic Data Specification v1.3; SIM-DAT-01 to SIM-DAT-03 @ Integration Simulation Specification v1.5; baseline manifest decisions 4 and 5; WVR-002 @ governance/decisions)

### Non-Functional Requirements

- **NFR-001**: The issue list, issue page, library and position page MUST load within 3 seconds for 95% of requests, and issue and library search MUST return within 5 seconds for 95% of queries. In this feature, quick checks of these pages at the budget run in simulated mode with the Local pack; the load test at 200 concurrent users and year-3 volumes (issues 400; positions and versions 300, SIM load data set) is F-036 (A-06). (src: NFR-PERF-01, NFR-PERF-02, NFR-PERF-03, NFR-PERF-09 @ Non-Functional Specification v1.5; SIM 6.4 (load data set) @ Integration Simulation Specification v1.5)
- **NFR-002**: Every screen this feature adds MUST meet WCAG 2.1 level AA, work by keyboard with a visible focus indicator, never use colour as the only signal, follow the responsive rules of FS 9.7 (desktop ≥ 1200 px, tablet 768–1199 px, phone < 768 px), and use plain English at about a Year 8 reading level. (src: NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-UX-09 @ Non-Functional Specification v1.5; FS 9.7 @ Functional Specification v1.5)
- **NFR-003**: Approved versions MUST pass a tamper test by each role (FR-020). (src: NFR-SEC-D06 @ Non-Functional Specification v1.5)
- **NFR-004**: All test data MUST be synthetic, and the simulated suite MUST pass with no tenant and no internet. Mock results MUST NOT be treated as proof that the real record store enforces the rules; that evidence comes from sandbox runs by a person. (src: NFR-SEC-D07, NFR-INT-09, NFR-INT-10, NFR-INT-11 @ Non-Functional Specification v1.5)

### Key Entities

- **Issue**: Title, type (issue, opportunity, sensitivity, emerging topic), category, description, state of play, status (Open, Closed), owner, scope, sensitivity. Existing table (F-005). **Source**: FS 5.2 @ Functional Specification v1.5.
- **Position**: Title, type (position statement, key message, template, question-handling note), issue, current approved version, status (Draft, In review, Approved, Retired), owner, named approver, next review date, scope, sensitivity. Existing table (F-005). **Source**: FS 5.2, FS-POS-03, FS-POS-04 @ Functional Specification v1.5.
- **Position version**: Position, version number (given on approval), wording, status (Draft, In review, Approved), locked, submitted by and on, approved by and on, return comment, authors. Existing table (F-005); the return comment and authors may be new fields (A-04). **Source**: FS 5.2, FS 8.3 @ Functional Specification v1.5.
- **Link**: Person to issue or position, with one role. Existing (F-005). **Source**: FS 5.2, FS-DM-01, FS-DM-04 @ Functional Specification v1.5.
- **Approval event**: Submitted, approved, returned or retired, with who and when, for audit and for F-032's notifications. **Source**: FS-ACC-08, FS-NOT-02, FS-NOT-03 @ Functional Specification v1.5.
- **Issues and positions answer-key entry**: The expected results of FR-029 for one case and one seeded user. Test-only. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For 100% of the answer key's issue-list and library queries and filters, for every seeded user, the results equal the answer key; 0 records the user may not open appear in any list, search, filter value, total or linked list, or open by direct link; the canary sweep finds 0 canaries outside their scope. (src: FR-005, FR-007, FR-011; IT-30)
- **SC-002**: 100% of issues in the pack show their state of play on every linked person's page, and on their organisations' pages, for every seeded user who may open both, as the answer key records. (src: FR-006)
- **SC-003**: 0 approvals succeed by an author of the version, by an approver who is not the named one, or on a retired position; 100% of approvals by the named approver give the next number with no gap, lock the version and make it current; 100% of returns without a comment are refused. (src: FR-013 to FR-017, FR-021)
- **SC-004**: 0 changes to an approved version succeed, in a tamper test by each of the nine roles and each listed service identity; 100% of edits of an approved position make a new Draft version and leave the approved one current. (src: FR-020; NFR-003)
- **SC-005**: For 100% of positions in the pack, the version offered as the wording to use equals the answer key's current approved version (none for never-approved and retired positions); 0 Draft, In review, earlier or retired versions are offered. (src: FR-018)
- **SC-006**: 0 draft or in-review versions are seen by any seeded user other than those FR-019 allows, on any surface or by direct link; 0 draft wording carries the lock icon or the word "Approved". (src: FR-019)
- **SC-007**: 100% of the pack's positions past their review date (not retired) show "Review overdue" on card and page, 0 retired or future-dated ones do, and 100% of approvals set the next review date to the approval date plus 3 months. (src: FR-022, FR-023)
- **SC-008**: Showcase step 7 plays in simulated mode on the pricing position and ends with version 4 approved, locked and current and version 3 as history. (src: FR-027)
- **SC-009**: 100% of submissions, approvals, returns, retirements and changes of named approver are in the audit with who and when; a retried decision takes effect once in 100% of retry tests. (src: FR-024)
- **SC-010**: In the in-feature quick checks in simulated mode, at least 95% of issue list, issue page, library and position page loads complete within 3 seconds and at least 95% of searches within 5 seconds. (src: NFR-001)
- **SC-011**: 100% of the cases in FR-030 are in the pack, each with an answer-key entry; two builds are identical; the Local pack counts reconcile within 5%; all pack safety checks pass. (src: FR-028 to FR-032)
- **SC-012**: 100% of the record-store operations this feature adds pass their contract tests and five fault tests in simulated mode, and every route it adds is reached through the one start command. (src: FR-026)

## Assumptions

- **A-01 — Existing parts reused (Observed)**: The issue, position, position version and link tables exist from F-005 (`packages/canonical-model/schemas/issue.schema.json`, `position.schema.json`, `position-version.schema.json`); the role and action rights and the own-draft refusal from F-006 (FR-004, FR-005, FR-029); the record pages and their issue lists from F-014 (FR-003, FR-004); the records mock and CON-08 from F-005; the shell from F-010. The records seed today holds placeholder issues ("Synthetic issue …", type `issue`, status `open`), placeholder positions (type `policy`, status `draft`) each with one Draft version 1, one version 2 drafted by a seeded approver (the F-006 own-draft case) and 101 bulk issues for the F-006 large-read case; it holds no opportunity, sensitivity or emerging-topic issue, no link from a person to an issue or position, and no approved, locked, returned or retired version (`data/synthetic/hub-records.ts`, read in this session). (src: files read in this session)
- **A-02 — Local pack only**: This feature extends the Local pack (SYN 9.1), the only pack built so far (F-048). The Pilot pack figures of SYN 9.2 and 9.5 are not part of this feature. (src: SYN 9.1, SYN 9.2 @ Synthetic Data Specification v1.3; F-014 A-02)
- **A-03 — Position types**: FS 5.2 describes the position table as "Approved message, statement, template, Q&A" and FS-POS-03 as "position statements, key messages, templates and question-handling notes". They are read as the same four types, named as FS-POS-03 names them. (src: FS 5.2, FS-POS-03 @ Functional Specification v1.5)
- **A-04 — Authors**: An author of a version is any user who created it or changed its wording. The own-draft rule (BRU-05) applies to every author, not only the user who submitted it. This is the most restrictive reading of "the author cannot approve their own draft". (src: FS-POS-04, BRU-05 @ Functional Specification v1.5; F-006 FR-005)
- **A-05 — Issue header facts**: The design reference proposes Status, Owner, Priority and Next review date for an issue's header. FS 5.2 gives an issue no priority and no review date, and the design reference says the specification wins where they differ. The header shows status and owner; an issue's review date is F-031's (FS-DQ-02). (src: design-reference draft 30 Nov 2026, header facts table and closing note; FS 5.2, FS-DQ-02 @ Functional Specification v1.5)
- **A-06 — Speed checks**: The approved targets (NFR-PERF-02, 03) apply unchanged. Following the product owner's standing decision of 7 Dec 2026 (waiver WVR-PERF-01, drafted, not yet recorded in `governance/decisions/`), this feature runs only quick checks of its key pages; repeated-load and load runs are in the one end-to-end pass before F-036. If the waiver is not recorded by G3, the plan carries the full in-feature measurement instead. (src: NFR-PERF-01 to 03, 09 @ Non-Functional Specification v1.5)
- **A-07 — Earlier placeholder values**: The earlier placeholder positions carry type `policy`, which is not one of the four types. The plan lists each earlier test that reads that value before the generator changes it (FR-028). (src: `data/synthetic/hub-records.ts`, read in this session)
- **A-08 — Role filter**: The library and issue list carry the role filter that FS-POS-03 and FS-POS-08 ask for. The role lens across all screens (the role chip in the shell, FS-ROL-01 for other views) is F-015's; where F-015 provides a shared role filter first, this feature uses it. (src: FS-POS-03, FS-POS-08, FS-ROL-01 @ Functional Specification v1.5; `features.yml` F-015 entry)

## Dependencies

| Feature | What F-022 needs from it | State |
|---|---|---|
| F-005 Record store connector and data model | Issue, position, position version and link tables; CON-08; records mock and seed | Merged |
| F-006 Access model | Role and action rights; own-draft refusal (FR-005); scope and sensitivity rules; ring-fencing test pack | Merged |
| F-010 Web app shell | Navigation, layout, error and empty states | Merged |
| F-013 Record screens framework | List, record page, form, filter and search building blocks; idempotent writes; the one start command | Merged |
| F-014 Stakeholder register | Person and organisation pages and their issue lists | Merged |
| F-043 Scenario engine | `user.action` events for showcase step 7 | Merged |
| F-048 Local data pack | The generator, cast and reconciliation this feature extends | Merged |

Features that build on this one: F-015 (role lens), F-016 ("raise issue" from an interaction), F-026 (accountability view of issues), F-028 (current approved positions in AI answers), F-030 (approved positions in briefs, "Brief me" from an issue, "positions due for review" in Points to note), F-031 (stewards and overdue reviews on the data quality view), F-032 (notifications FS-NOT-02, 03), F-035 (follow an issue), F-045 (policy watch linked to issues).

## Baseline decisions applied

| Decision | Where it applies in this spec |
|---|---|
| 1 — Auto mode for AI output is not built | FR-018: no AI writes or approves a position; a person approves every version |
| 2 — Pilot on mocks and synthetic data; no connector switched to live | FR-026 (simulated in this build; sandbox run by a person) |
| 3 — Integration console | Not applicable |
| 4 — The coding agent writes invented content only under WVR-002 | FR-032 (issue and position text, the pricing position's versions) |
| 5 — Names screened against a test list only | FR-032: people only from the cast; any new invented name is screened |
| 6 — Pilot in a UST Azure environment in Australia | No new hosting; the review period is a setting (FR-022) |

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row.

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope parts |
|---|---|---|---|---|
| FS 6.7 ("Basic approval at MVP") | Functional Specification v1.5 | Covered | FR-013 to FR-021; Story 3 | Multi-step routing and request intake: FS-R2-01, Release 2 |
| FS-POS-01 | Functional Specification v1.5 | Covered | FR-001, FR-003, FR-006; Story 1 sc. 1, 3, 8; SC-002 | - |
| FS-POS-02 | Functional Specification v1.5 | Covered | FR-002, FR-004; Story 1 sc. 2, 4, 5 | - |
| FS-POS-03 | Functional Specification v1.5 | Covered | FR-010, FR-011; Story 2 sc. 1 to 3; SC-001 | - |
| FS-POS-04 | Functional Specification v1.5 | Covered | FR-013 to FR-016, FR-021 (Q1, Q3, Q5 assumed); Story 3 sc. 1 to 5, 8; SC-003 | Approver notification: F-032 |
| FS-POS-05 | Functional Specification v1.5 | Covered | FR-017, FR-020; Story 3 sc. 3, 7, 9; SC-003, SC-004 | - |
| FS-POS-06 | Functional Specification v1.5 | Covered in part | FR-018, FR-019; Story 2 sc. 5, 6; Story 4; SC-005, SC-006 | Use in briefs: F-030; use in AI answers: F-028 (FR-013) |
| FS-POS-07 | Functional Specification v1.5 | Covered in part | FR-022, FR-023; Story 5; SC-007 | Flag to the steward on the data quality view: F-031 (FS-DQ-02); FS-NOT-05: F-031, F-032 |
| FS-POS-08 | Functional Specification v1.5 | Covered | FR-011; Story 2 sc. 2, 7 | - |
| FS 8.3 | Functional Specification v1.5 | Covered | FR-015, FR-017; Story 3 sc. 2, 3, 6 | Notification itself: F-032 |
| FS 9.4 S9, S10 | Functional Specification v1.5 | Covered | FR-004, FR-005, FR-011, FR-012; Story 1 sc. 2, 6; Story 2 sc. 3, 4 | "Brief me" from an issue: F-030 |
| FS 9.5, 9.6, 9.7 | Functional Specification v1.5 | Covered | FR-012, FR-019, FR-025, NFR-002 | - |
| FS 2.1, FS 2.2 | Functional Specification v1.5 | Covered | FR-001, FR-010, FR-013, FR-016; Actors and access | Rights themselves: F-006 |
| FS section 4, FS-ACC-03, FS-ACC-04 | Functional Specification v1.5 | Covered in part | FR-002, FR-007, FR-019; Story 1 sc. 5; Story 4 sc. 1; SC-001, SC-006 | The access model itself: F-006 |
| FS-ACC-08 | Functional Specification v1.5 | Covered in part | FR-024; SC-009 | "Who saw what" report: F-008 |
| FS 5.2 (`srih_issue`, `srih_position`, `srih_positionversion`, `srih_link`) | Functional Specification v1.5 | Covered | Key Entities; FR-001, FR-010, FR-017 | Tables themselves: F-005 |
| FS 5.4 (review period: position) | Functional Specification v1.5 | Covered | FR-022; Story 5 sc. 1 | - |
| FS-DM-01, FS-DM-04, FS-DM-05 | Functional Specification v1.5 | Covered | FR-002, FR-005, FR-011; Story 1 sc. 4, 6; Story 2 sc. 2, 7 | - |
| FS-DM-08 | Functional Specification v1.5 | Covered | FR-001, FR-010 (owner is the creating user) | - |
| FS-ROL-01 | Functional Specification v1.5 | Covered in part | FR-005, FR-011 (issue list and library) | Other views and the shell role chip: F-015 (A-08) |
| FS-ROL-02 | Functional Specification v1.5 | Covered in part | FR-002 (role required on a link to an issue or position) | Interactions: F-016 |
| FS-INT-03 | Functional Specification v1.5 | Covered in part | FR-008; Story 1 sc. 7 | The action on the interaction form: F-016 |
| FS-REG-09 | Functional Specification v1.5 | Covered in part | FR-006 (state of play in the record page's issue list) | The page itself: F-014 |
| FS-DQ-02 | Functional Specification v1.5 | Covered in part | FR-022 (positions' review date set on approval) | Other records and the steward list: F-031 |
| FS-NOT-02, FS-NOT-03 | Functional Specification v1.5 | Covered in part | FR-015, FR-017 (events recorded) | Sending the Teams notification: F-032 |
| FS-NOT-05 | Functional Specification v1.5 | Out of scope | Cited in FR-023 only | Weekly digest to the steward: F-031 |
| FS open item O4 | Functional Specification v1.5 | Covered in part | FR-013 (Q1 default) | Client decision on who approves: product owner with the client before G7 |
| FS-R2-01, FS-R2-03 (gap reporting), FS-R2-21 | Functional Specification v1.5 | Out of scope | - | Release 2: full approval, gap reporting, message guard (SYN content type 11 conflicting talking points) |
| BRU-03 | Functional Specification v1.5 | Covered | FR-019 (Q2 assumed); Story 4; SC-006 | - |
| BRU-04, BRU-05 | Functional Specification v1.5 | Covered | FR-016, FR-020; Story 3 sc. 4, 7; SC-003, SC-004 | - |
| BRU-06 | Functional Specification v1.5 | Covered in part | FR-018 (current approved positions only) | AI answers: F-028 |
| BRU-09, BRU-10 | Functional Specification v1.5 | Covered | FR-009; Edge cases | - |
| FS 12 (BR-06, BR-12, BR-13, BR-14 rows) | Functional Specification v1.5 | Covered | Stories 1 to 3 (cited for priority; met through FS-POS-01 to 06) | BR-14 full: FS-R2-01, Release 2 |
| NFR-SEC-A03 | Non-Functional Specification v1.5 | Covered | FR-016; SC-003 | - |
| NFR-SEC-D03, NFR-SEC-D07 | Non-Functional Specification v1.5 | Covered | FR-001, FR-010, NFR-004 | - |
| NFR-SEC-D06 | Non-Functional Specification v1.5 | Covered | FR-009, FR-020, NFR-003; SC-004 | Confirmed historical records: F-016 |
| NFR-DAT-01 | Non-Functional Specification v1.5 | Covered in part | FR-013, FR-021, FR-024; SC-009 | Seven-year retention: F-005, F-008 |
| NFR-DAT-06 | Non-Functional Specification v1.5 | Covered | FR-001 | - |
| NFR-DAT-08 | Non-Functional Specification v1.5 | Covered in part | FR-022 (position review period) | Other record types: F-031 |
| NFR-DAT-10 | Non-Functional Specification v1.5 | Covered in part | FR-005, FR-011 (keyword search of issues and positions) | Search by meaning: F-028 |
| NFR-PERF-02, NFR-PERF-03 | Non-Functional Specification v1.5 | Covered in part | NFR-001 (quick checks); SC-010 | Repeated-load runs: end-to-end pass before F-036 (A-06) |
| NFR-PERF-01, NFR-PERF-09 | Non-Functional Specification v1.5 | Out of scope | - | Load at 200 users and year-3 volumes: F-036 |
| NFR-UX-01, 04, 05, 06, 09, 10 | Non-Functional Specification v1.5 | Covered | NFR-002, FR-025 | Independent audit: F-036 |
| NFR-RF-01 | Non-Functional Specification v1.5 | Covered | FR-007; SC-001 | Re-run at every release: F-036 |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Non-Functional Specification v1.5 | Covered | NFR-004, FR-026 | - |
| SIM 8 step 7, SIM 7.2, IT-13 | Integration Simulation Specification v1.5 | Covered in part | FR-016, FR-017, FR-020, FR-027; Story 3 sc. 4, 9; SC-008 | IT-13 "Approver notified" (Teams): F-032 |
| SIM-CON-04, SIM-CON-08, SIM-MCK-05, SIM-MCK-15, SIM-MCK-16 | Integration Simulation Specification v1.5 | Covered | FR-024, FR-026 | - |
| IT-30, IT-109, IT-115, IT-121 | Integration Simulation Specification v1.5 | Covered | FR-007, FR-025, FR-026; SC-001, SC-012 | Sandbox runs: a person |
| SIM-DAT-01 to 03, SIM-DAT-06, SIM-DAT-08, SIM-DAT-10 | Integration Simulation Specification v1.5 | Covered | FR-030, FR-032; Story 6 | - |
| SIM 6.4 (load data set: issues 400; positions and versions 300) | Integration Simulation Specification v1.5 | Out of scope | Cited in NFR-001 | F-036 |
| SYN 6.1 (A1, A3), SYN 6.3 (C5), SYN 6.4 (D3) | Synthetic Data Specification v1.3 | Covered | FR-030 items 1, 4 | - |
| SYN 8 content type 10 | Synthetic Data Specification v1.3 | Covered | FR-030 item 4 | - |
| SYN 8 content type 11 (conflicting talking points) | Synthetic Data Specification v1.3 | Out of scope | - | Message guard: FS-R2-21, Release 2 |
| SYN 9.1, 9.4, 9.5, 9.6 | Synthetic Data Specification v1.3 | Covered in part | FR-030 items 2, 4, 8, 9; FR-031 | Pilot figures: not in this feature (A-02) |
| SYN 9.2 (positions and versions 30 and 70; issues 40) | Synthetic Data Specification v1.3 | Out of scope | Cited in FR-030 | Pilot pack (A-02) |
| SYN 12.1 step 7, SYN 12.2 (FS-POS row) | Synthetic Data Specification v1.3 | Covered in part | FR-027, FR-030 items 4, 5 | "Conflicting talking points": Release 2 (FS-R2-21) |
| SYN-PRN-04, SYN-PRN-07 | Synthetic Data Specification v1.3 | Covered | FR-029, FR-031 | - |
| SYN-KEY-01, 04, 06 | Synthetic Data Specification v1.3 | Covered | FR-029 | - |
| SYN-SEED-01 to 04; SYN 8.4 (Records row); SYN-CHK-04, 08, 15, 16; SYN-TIM-01 | Synthetic Data Specification v1.3 | Covered | FR-028, FR-031 | - |
| SYN-SAF-01, 04, 06, 09, 10; SYN-GEN-03, 06 | Synthetic Data Specification v1.3 | Covered | FR-030 item 4, FR-032 | Client clearance of content: F-036 (decision 4) |
| BI-01, BI-18 | Business intent 1.0 | Covered | Stories 1 to 4 (a person approves every version) | - |
| Constitution P10 | Constitution 1.4.0 | Covered | FR-026 | - |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Engager (SRIH Engager) | Creates issues and positions (own); updates own and shared; links people, interactions and positions; drafts and submits versions; names an approver; retires own positions. **Source**: FS 2.1, FS 2.2; F-006 FR-004 | Their scopes and clearance |
| Relationship owner (SRIH Relationship Owner) | Creates issues and positions in scope; updates as FS 2.2 allows. **Source**: FS 2.2 | Their scopes and clearance |
| S&E lead (SRIH S&E Lead) | All of the above in scope; governs messaging. Sees draft versions only where they are the owner or an author (Q2). **Source**: FS 2.1 ("govern messaging"), FS 2.2 | All in scope |
| Approver (SRIH Approver) | When named on a position: sees its version In review, approves or returns it with a comment; never approves a version they authored; does not change wording (Q3). Otherwise views as their scope allows; creates nothing. **Source**: FS 2.1, FS 2.2, BRU-05; F-006 FR-005 | Their scopes and clearance |
| Data steward (SRIH Data Steward) | Creates and updates in scope as FS 2.2 allows; overdue-review list is F-031. **Source**: FS 2.2 | Their scopes and clearance |
| Executive (SRIH Executive) | View only. **Source**: FS 2.2 | Their scopes and clearance |
| Hub administrator | Sets the position review period (existing setting); no business records by default; cannot change an approved version. **Source**: FS 2.2; FS 5.4 | Configuration only |
| Compliance reviewer, UST support administrator | No business records in this feature; cannot change an approved version. **Source**: FS 2.2; F-006 FR-006 | None |
| Scenario engine (simulated mode only) | Plays the seeded approver's `user.action` for showcase step 7 (FR-027). **Source**: SIM 7.2 | As the seeded user it plays |
| Synthetic-data maintainer and tests | Rebuild the pack, seeds and answer key; play the cases. **Source**: SYN-SEED-01, SYN-KEY-06 | Synthetic data only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Issue: title, type, category, status | general (F-005 schema) | Existing | No |
| Issue: description, state of play | sensitive (F-005 schema) | Existing | May mention people |
| Position: title, type, issue, current approved version, status, next review date | general (F-005 schema) | Existing | No |
| Position: named approver | general-personal (F-005 schema) | Existing field, new use | Hub user |
| Position version: wording | sensitive (F-005 schema) | Existing | No |
| Position version: number, status, locked, submitted on, approved on | general (F-005 schema) | Existing | No |
| Position version: submitted by, approved by | general-personal (F-005 schema) | Existing | Hub user |
| Position version: return comment, authors | Proposed sensitive (comment) and general-personal (authors), to be classified under DC-02 at the plan | New fields, if the plan needs them (A-04) | Hub users |
| Link (person to issue or position, with role) | general (F-005 schema) | Existing table, new use | Yes; invented people only |
| Approval events in the audit | security (F-005 decision) | Existing audit, new events | Hub users only |
| Issues and positions answer-key entries | general; test-only | New | References invented people |

No opinion field (notes, sentiment, stakeholder views, relationship comment) is shown or added. Every record carries scope and sensitivity from creation (DC-01). Only work details are held (DC-06). (src: Data Classification and Privacy Standard v2.4.0; FS-ACC-05 @ Functional Specification v1.5)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | Hub to record store and back, as the signed-in user | Issues, positions, position versions and links: list, search, read, create, update, submit, approve, return, retire | general, general-personal, sensitive, security (audit) | Catalogue release F; simulated only in this build |

No other backend is used. Notifications through SYS-004 Teams (CON-04) are F-032. **Source**: integration-catalogue.yaml v2.7.0 (SYS-006: all classes, acts as the signed-in user).

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-PERF-02, NFR-PERF-03 | Page load (3 s) and search (5 s) for 95% (NFR-001) |
| NFR-PERF-01, NFR-PERF-09 | Load at 200 users and year-3 volumes: F-036 |
| NFR-SEC-A03 | Separation of duties: authors cannot approve |
| NFR-SEC-D06 | Approved positions protected from change; tamper test by each role |
| NFR-SEC-D03, NFR-SEC-D07 | Classification on every record; synthetic test data |
| NFR-DAT-01, NFR-DAT-06, NFR-DAT-08 | Audit; validation; configurable review period |
| NFR-DAT-10 | Keyword search of issues and positions |
| NFR-UX-01, 04, 05, 06, 09, 10 | Accessible, plain-English screens and messages |
| NFR-RF-01 | Ring fence on every new surface |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Mocks with no tenant; mock credentials; evidence from real services |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Issue list and page, library, position page, version history, state of play on record pages, and the current-approved-version rule that briefs and AI answers rely on. Ring-fencing and residency assessment (D14) before G3; each surface added to the ring-fencing test pack (FR-007) |
| Scores, ranks, profiles or records opinion about a person | Yes | No score, rank or opinion field is added. But a state of play is free text shown on a named person's record, and issues of type "sensitivity" may concern a person. The privacy and automated-decision assessment (D12) confirms or rules out that this records opinion about a person (REG-003; REG-004 is To confirm) |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006/CON-08. The CON-08 connector specification and the records mock specification (D11) are updated for every operation this feature adds |
| Needs live use of a system the catalogue marks `not_approved` | No | SYS-006 is `baseline`; no live use (decision 2) |
| The web app would call a service directly, not through the backend-for-frontend | No | All calls go through the backend-for-frontend |
| Sends anything to a person or system outside the organisation | No | Nothing is sent; notifications to hub users are F-032 |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub or a mock in this feature. (1) The coding agent writes the new pack content, including the pricing position's four versions, under WVR-002 (FR-032): E09 review before G3 and the writing audit. (2) FR-018 decides which wording the assistant (F-028) and briefs (F-030) may use, so it is an AI source rule: AI approvals NFR-AI-11 and NFR-AI-12 are not newly triggered (no new AI service), and the E09 review checks FR-018 against F-028 FR-013 |
| Adds a licence, service or usage charge | No | No new licence or service; the tables exist (F-005). The cost model (D13) states this as zero, with the reason |
| Touches a regulatory obligation | Yes | Potential rows: REG-001 (ring fence on new surfaces), REG-003 (state of play may mention people), REG-004 (To confirm), REG-007 (approved positions as tamper-evident records; To confirm). The compliance owner decides applicability; this spec decides none |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption (Observed) | Existing parts from F-005, F-006, F-010, F-013, F-014, F-043 and F-048 are reused; the records seed lacks the issue and position cases | Tech lead | G3 |
| A-02 | Assumption | Only the Local pack is extended | Product owner | G2 |
| A-03 | Assumption | The four position types are named as FS-POS-03 names them | Product owner | G2 |
| A-04 | Assumption | Every author of a version is barred from approving it | Product owner | G2 |
| A-05 | Assumption | Issue header shows status and owner only | Product owner | G2 |
| A-06 | Assumption | Quick speed checks in-feature; repeated-load and load runs at the end-to-end pass (WVR-PERF-01, to be recorded) | Product owner | G3 |
| A-07 | Assumption | Earlier placeholder position type `policy` is changed only after the plan lists the tests that read it | Tech lead | G3 |
| A-08 | Assumption | Library and issue list carry their own role filter; the shell role lens is F-015's | Product owner | G2 |
| P-01 | Proposal | At most one Draft or In review version per position (FR-014) | Product owner | G2 |
| P-02 | Proposal | Conflict refusal and retry handling (FR-024), as in F-014 FR-010 | Tech lead | G3 |
| P-03 | Proposal | Closing an issue retires nothing; no withdraw-from-review action | Product owner | G2 |
| Q1 to Q5 | Assumed - pending review | See Clarifications and `clarifications-pending.md` | Product owner | G2 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Issue, state of play, position, message library, version, current approved version, author, named approver | **Proposed for the glossary**; owner: glossary owner. Not in the approved glossary (it holds placeholders only); defined in this spec's Terms paragraph from FS-POS-01 to 06 and FS 5.2 |
| Stakeholder, person, organisation, unit | Defined in the F-014 spec |
| Role, scope, sensitivity, owner (responsible person) | Defined in FS 2.2, FS-ACC-03, FS-ACC-04, FS-DM-08 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-022 brief, 2026-12-08 | Not a file |
| `AGENTS.md` | Repository instructions | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decisions 1 to 6 | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/business-intent.md` | 1.0, 30 Nov 2026 | `4062d4989d2c` |
| `governance/baseline/design-reference.md` | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
| `features.yml` | Backlog draft | `11669a7267aa` |
| `specs/006-access-model/spec.md` | F-006 spec (merged) | `96fd3dc3aafd` |
| `specs/014-stakeholder-register-and-organisation/spec.md` | F-014 spec (merged) | `80f19385b670` |
| `specs/028-ask-in-plain-english/spec.md` | F-028 spec (merged) | `bd225cda44ea` |
| `packages/canonical-model/schemas/issue.schema.json` | F-005 (read in this session) | `080d718bfa28` |
| `packages/canonical-model/schemas/position.schema.json` | F-005 (read in this session) | `edbd96127f58` |
| `packages/canonical-model/schemas/position-version.schema.json` | F-005 (read in this session) | `0c864a4c0952` |
| `data/synthetic/hub-records.ts` | Records seed generator (read in this session) | `8e4ee94962b2` |
| `data/synthetic/config/pack.json` | Pack 2.10.0 (read in this session) | `508a8c222e9e` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd v2.7.0 | `b68c85187c06` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |

## Gate status

G2: not approved (filled only by the approval record)
