# Feature Specification: Risk and escalation register

**Feature Branch**: `sdd/F-023`

**Created**: 2026-12-07

**Status**: Draft, revised after spec feedback 1 and 2 (7 Dec 2026, `review/spec-feedback-1.md`, `review/spec-feedback-2.md`). Q1 option B, Q2 to Q5 option A and the Proposals for FR-020 (escalated first) and FR-011 (who may clear) were accepted by the reviewer at spec feedback 1.

**Input**: User description: "Feature F-023 - Risk and escalation register. Create the feature with --number 23 --short-name risk-and-escalation-register. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.8. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated"

## Clarifications

### Session 2026-12-07 (specify, no person available)

Five questions were raised (`clarifications-pending.md`). Each had a recommended default, applied below under `prompts/clarify-headless.md` step 3.

**Answered at spec feedback 1 (7 Dec 2026, reviewer under DLG-001):** Q1 option B and Q2 to Q5 option A are accepted as written. Lines that depend on one cite its question number with "accepted". The reviewer is a coordinator agent; the security lead may still reopen Q2. The Proposals for FR-020 (escalated risks first) and FR-011 (the owner or an S&E lead may clear) are accepted too.

- Q1: Does this feature deliver the escalation notification in Teams and email (FS-RSK-03), or does it raise the escalation and leave delivery to the notifications feature (F-032)? → **Default B** (accepted): this feature records the escalation and works out who is to be notified; F-032 delivers the notification in Teams and email and proves the 5-minute target. Applied in FR-013, FR-014, Story 3 sc. 4 and 5, Scope coverage.
- Q2: Who are the "named escalation contacts", and who may change them? → **Default A** (accepted): one list of hub users for each escalation level (ELT, Board), held as a setting that only the hub administrator may change (screens: F-034); a contact who may not open the risk is not named in the escalation and gets nothing; the escalating user is told how many contacts could not be notified, without names. Applied in FR-013, FR-014, FR-023, Story 3 sc. 4, 6 and 9.
- Q3: What does the "configurable matrix" decide? → **Default A** (accepted): the rating is likelihood × consequence (1 to 25); the matrix is a setting that gives each of the 25 cells a rating band (a name shown with an icon and a word; spec feedback 2 adds that each band also has a colour level, FR-004); no band values are invented for the product; the client supplies them (P-01), and this build tests with the pack's synthetic matrix. Applied in FR-003, FR-004, FR-023, Story 1 sc. 3 to 5.
- Q4: What statuses does a risk have, and which count as "open"? → **Default A** (accepted): Open and Closed; "open" means status Open; an escalated risk cannot be closed until the flag is cleared with a note. Applied in FR-006, FR-011, FR-020, Story 4.
- Q5: The design reference puts "Next review date" in the risk header, but the risk table of FS 5.2 has no review date. → **Default A** (accepted): no review date is added; the design reference itself says "where a name here differs, the specification wins"; the fourth header fact shows the escalation (level, or "Not escalated"). Applied in FR-008.

## User Scenarios & Testing

Terms: a **risk** is a stakeholder risk held in the register (FS 5.2 `srih_risk`). The **risk owner** is the risk's responsible person (FS-DM-08: "'Owner' in this document means the responsible person"). The **rating** is worked out from likelihood and consequence, each 1 to 5 (FS 5.2, FS-RSK-01); the **rating band** is the name the configured matrix gives that cell (Q3); a band's **colour level** is green, amber or red (spec feedback 2). An **escalation** is the manual flag of FS-RSK-02, with its **level** (ELT or Board, FS 8.5 step 1). **Escalation contacts** are the hub users named for a level (Q2). A record a user **may open** is one the access model (F-006) returns to that user. **Hub user** and **seeded user** are as defined in the F-004 spec. (src: FS 5.2, FS-DM-08, FS-RSK-01, FS-RSK-02, FS 8.5 @ Functional Specification v1.5)

### User Story 1 - Register a risk and see its rating (Priority: P1)

An engager or S&E lead records a stakeholder risk with its category, likelihood, consequence, owner and actions. The hub works out the rating so everyone reads the same number and band.

**Source**: FS-RSK-01, FS 5.2 (`srih_risk`), FS 9.4 S11 @ Functional Specification v1.5; BI-01 ("what is at risk") @ Business intent 1.0.

**Why this priority**: "What is at risk" is one of the four things the hub exists to hold (BI-01); escalation, the executive dashboard and briefings all read the register. **Source**: BI-01 @ Business intent 1.0; FS 12 (BR-15) @ Functional Specification v1.5.

**Independent Test**: **Proposal** — As each seeded user of the answer key, create the answer key's risk inputs, then compare each saved risk's rating and band with the answer key; save the invalid inputs and compare each refusal.

**Acceptance Scenarios**:

1. **Given** a user whose role allows create, **When** they save a risk with title, category, description, likelihood, consequence, owner and actions, **Then** the risk is saved with a scope they belong to and a sensitivity level they are cleared for, and it is listed in the register. **Source**: FS-RSK-01, FS 2.2 @ Functional Specification v1.5; NFR-SEC-D03 @ Non-Functional Specification v1.5.
2. **Given** a risk with likelihood 4 and consequence 5, **When** it is saved, **Then** its rating is 20, and nobody can type a rating. **Source**: FS-RSK-01 acceptance, FS 5.2 ("rating (calculated)") @ Functional Specification v1.5; Q3 (accepted).
3. **Given** the configured matrix, **When** a risk is shown, **Then** its rating chip shows the rating and the band the matrix gives its cell, with an icon and the band's word, never by colour alone. **Source**: FS-RSK-01 acceptance, FS 9.4 S11, FS 9.5 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; Q3 (accepted).
4. **Given** the hub administrator changes the band of one matrix cell, or the colour level of one band, **When** a risk or matrix cell it affects is next shown, **Then** it shows the new band and that band's colour with no code release, and no rating number changes; **and when** any other user tries to change the matrix, or a change would leave a band without one of the three colour levels, **Then** the hub refuses and keeps the earlier matrix. **Source**: FS-RSK-01 acceptance ("configurable matrix"), FS-ADM-01 ("rating scales") @ Functional Specification v1.5; F-006 FR-006; Q3 (accepted); spec feedback 2, item 3.
5. **Given** a likelihood or consequence outside 1 to 5, an empty required field, or a category that is not in the category list, **When** the user saves, **Then** the hub refuses with a message naming the field and saves nothing; **and given** an existing risk in a category since retired, **Then** it still shows that category, which is not offered for a new choice. **Source**: FS 5.2, FS-ADM-02 @ Functional Specification v1.5; NFR-DAT-06, NFR-UX-10 @ Non-Functional Specification v1.5.
6. **Given** a user whose role does not allow create or update for the risk (for example SRIH Executive), **When** they try, **Then** the hub refuses with a plain-English message and changes nothing. **Source**: FS 2.2, FS-ACC-01, FS-ACC-02 @ Functional Specification v1.5; F-006 FR-004.
7. **Given** a save the hub receives twice (a retry), **When** both arrive, **Then** one risk exists; **and given** a save based on a risk that another user changed since it was read, **Then** it is refused as a conflict and the other change is kept. **Source**: SIM-MCK-05 ("duplicate"), SIM-CON-04 ("conflict") @ Integration Simulation Specification v1.5; F-014 FR-010.
8. **Given** the records mock set to down, slow (10-second delay), throttled (HTTP 429) or bad data, **When** the user saves a risk, **Then** they are told in plain English that the hub is busy or the save did not complete and what to do next, and no change is lost. **Source**: NFR-UX-10 @ Non-Functional Specification v1.5; IT-121, SIM-MCK-05 @ Integration Simulation Specification v1.5.
9. **Given** a user saves a risk with an empty description and empty actions (both may be empty), **When** the save completes, **Then** the risk is saved, rated, listed and opened, and those two sections show a plain-English "none yet" line, not an error. **Source**: FS 5.2 (`srih_risk`), FS-RSK-01 @ Functional Specification v1.5; FR-001; spec feedback 1, section 4.
10. **Given** a matrix setting that gives one cell no band, **When** that cell or a risk in it is shown, **Then** it shows "No band set" in words, with the rating number on the risk and the count on the cell, in the neutral card colour and never green, amber or red. **Source**: FR-004; **Proposal**.

---

### User Story 2 - See the register as a table and as a matrix (Priority: P1)

A user opens the risk register and sees every risk they may open in a table with its rating chip and escalation flag, or in a likelihood-by-consequence matrix, and filters it by owner, status, escalation, category and the role a stakeholder played.

**Source**: FS 9.4 S11, FS-RSK-04, FS-DM-05 @ Functional Specification v1.5.

**Why this priority**: The register is the screen S11 names; without it a risk can be recorded but not managed. **Source**: FS 9.4 S11 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — As each seeded user, open the register in table and matrix views, apply each filter of the answer key, and compare the rows, cell counts and totals with the answer key.

**Acceptance Scenarios**:

1. **Given** a seeded user, **When** they open the register, **Then** the table lists exactly the risks the answer key expects for that user, each with title, rating chip, status, owner and escalation flag, and the escalated risks are shown first. **Source**: FS 9.4 S11 @ Functional Specification v1.5; `features.yml` F-051 entry ("overdue pinned first"); escalated first accepted at spec feedback 1.
2. **Given** the register, **When** the user switches to the matrix view, **Then** a 5 × 5 grid shows, for each likelihood and consequence, the number of listed risks in words ("1 risk", "3 risks", "No risks"), counted only over those the user may open, with the cell's band in words and its band's colour; choosing a cell lists those risks; every cell, an empty one too, is reached by keyboard; and the same information is offered as a table. **Source**: FS 9.4 S11 ("matrix view") @ Functional Specification v1.5; NFR-UX-05 @ Non-Functional Specification v1.5; `features.yml` F-051 entry ("risk matrix view ... with a matching table for keyboard users").
3. **Given** the register, **When** the user filters by "has role Regulator", **Then** only risks with at least one link holding the Regulator role are listed; the same works for every stakeholder role and client role; a link the user may not open never makes a risk match. **Source**: FS-RSK-04 acceptance ("Role filter works on the register"), FS-DM-05, FS-ROL-01 @ Functional Specification v1.5.
4. **Given** the register, **When** the user filters by owner, status, escalated or not, escalation level, category or rating band, or searches by a word in the title, **Then** only matching risks the user may open are listed. **Source**: FS 9.4 S11, FS-RSK-01 @ Functional Specification v1.5; NFR-DAT-10 (keyword) @ Non-Functional Specification v1.5; **Proposal** for the filter list.
5. **Given** a seeded user of the Network scope, **When** they search the register for a word that appears only in a Retail-facing risk, open that risk by a direct link, or look at the matrix cell that holds it, **Then** nothing is found, the link returns no risk content, and the cell count does not include it. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; IT-30 @ Integration Simulation Specification v1.5; F-006 FR-029.
6. **Given** F-051 is on the base at the rebase before G5, **When** a user opens Home, **Then** the "Open risks" card shows the full 5 × 5 matrix of the open risks that user may open, in the target's style, each cell with its count and band in words and its band's colour, and a link to the register; **and given** a user who may open no open risk, **Then** the card shows its empty state and no count, so no number hints at a hidden risk. If F-051 is not on the base then, the card is carried and the G5 pack says so (FR-031). **Source**: spec feedback 1, section 2; spec feedback 2; FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-051 "My work" Home (branch `sdd/F-051`).
7. **Given** the Local pack in simulated mode, **When** the pipeline test loads the register and risk pages and searches the register, **Then** at least 95% of page loads complete within 3 seconds and at least 95% of searches within 5 seconds. **Source**: NFR-PERF-02, NFR-PERF-03 @ Non-Functional Specification v1.5; NFR-001 (**Proposal** for the measurement).

---

### User Story 3 - Escalate a risk to ELT or Board (Priority: P1)

When a risk needs leadership attention, its owner or an S&E lead flags it for escalation to ELT or to Board. The hub records who did it, when and to whom, tells the escalation contacts, and keeps the risk in front of executives until the flag is cleared with a note.

**Source**: FS-RSK-02, FS-RSK-03, FS 8.5, FS-NOT-04 @ Functional Specification v1.5.

**Why this priority**: Escalation is the reason the register exists at MVP ("a register with owner and a manual escalation flag"); it is showcase step 8. **Source**: FS 6.8 @ Functional Specification v1.5; SIM section 8 step 8 @ Integration Simulation Specification v1.5.

**Independent Test**: **Proposal** — As the answer key's risk owner and S&E lead, escalate the pack's "ready to escalate" risk to each level, then check the flag, the record of who, when and to whom, the recipients worked out for the notification, the escalated list, and the refusals for other users; then clear the flag with and without a note.

**Acceptance Scenarios**:

1. **Given** the risk owner, or a user holding SRIH S&E Lead who may open the risk, **When** they flag it for escalation and choose ELT or Board, **Then** the risk shows as escalated, with who flagged it, when, and the level, to every user who may open it. **Source**: FS-RSK-02 and its acceptance ("Flag records who, when and to whom"), FS 8.5 step 1 @ Functional Specification v1.5.
2. **Given** any other user, including one who may update the risk, **When** they try to flag it, **Then** the hub refuses with a plain-English message and nothing changes; **and given** a closed risk, **Then** nobody can flag it. **Source**: FS-RSK-02 ("A risk owner or S&E lead") @ Functional Specification v1.5; FR-010 (**Proposal** for closed risks).
3. **Given** an escalated risk, **When** the owner or an S&E lead clears the flag, **Then** the hub requires a note; with a note, the flag is cleared and who cleared it, when and the note are kept in the risk's history; without one, it is refused. **Source**: FS 8.5 step 3 ("until the flag is cleared with a note") @ Functional Specification v1.5; who may clear accepted at spec feedback 1.
4. **Given** a risk escalated to a level, **When** the escalation is saved, **Then** the hub records one escalation event naming the risk, the level, who flagged it and when, and the escalation contacts of that level who may open the risk, for the notifications feature to deliver in Teams and email (F-032). **Source**: FS-RSK-03, FS-NOT-04, FS 8.5 step 2 @ Functional Specification v1.5; Q1, Q2 (accepted).
5. **Given** the escalation event, **When** it is read, **Then** it holds no description and no actions of the risk, and nothing else beyond the risk's reference, title, rating, level, who and when. **Source**: SYS-003 `data_classes: general` @ integration-catalogue.yaml v2.7.0; DC-05, DC-08 @ Data Classification and Privacy Standard v2.4.0; **Proposal** (least data).
6. **Given** an escalation contact who may not open the risk (another scope, or a level they are not cleared for), **When** the risk is escalated, **Then** that contact is not named in the event and gets nothing, and the escalating user is told how many contacts could not be notified, with no name; **and given** a level with no contacts, **Then** the escalation is saved and the user is told that no contact is set for that level. **Source**: FS-ACC-03, FS-ACC-04, FS-SOC-03 (the same rule for mentions) @ Functional Specification v1.5; Q2 (accepted).
7. **Given** escalated risks, **When** a user opens the list of escalated risks, **Then** it shows every escalated risk that user may open, newest escalation first, with level, who and when, until each flag is cleared. **Source**: FS-RSK-02 acceptance ("escalated risks appear on the executive dashboard"), FS 8.5 step 3 @ Functional Specification v1.5; **Proposal**: the list is the data the executive dashboard (F-027) shows.
8. **Given** a risk escalated twice at the same moment by two permitted users, **When** both saves arrive, **Then** one succeeds, the other is told the risk changed, and exactly one escalation event is recorded. **Source**: SIM-CON-04 ("conflict"), SIM-MCK-05 ("duplicate") @ Integration Simulation Specification v1.5; **Proposal**.
9. **Given** the hub administrator changes the ELT contact list, **When** a risk is next escalated to ELT, **Then** the event's recipients come from the new list, with no code release; **and when** any other user tries to change a contact list, **Then** the hub refuses. **Source**: FS-RSK-03, FS-ADM-01 @ Functional Specification v1.5; F-006 FR-006; Q2 (accepted).
10. **Given** a flag save that the hub receives twice (a retry), **When** both arrive, **Then** exactly one escalation event is recorded; **and given** the risk is later escalated at a different level, **Then** a new event is recorded for the new level; **and when** the level it already has is chosen again, **Then** nothing changes and no event is recorded (**Proposal**). **Source**: SIM-MCK-05 ("duplicate") @ Integration Simulation Specification v1.5; FR-013; spec feedback 1, section 4.

---

### User Story 4 - Keep a risk current: owner, actions, status (Priority: P2)

The risk owner updates the likelihood, consequence and actions as things change, and closes the risk when it no longer applies. Ownership can be handed to another user, and every change is in the history.

**Source**: FS-RSK-01, FS 5.2, FS-DM-08 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5.

**Why this priority**: A register is only useful if its ratings and actions stay current; escalation (Story 3) depends on a named owner. **Source**: FS 6.8 ("a register with owner") @ Functional Specification v1.5.

**Independent Test**: **Proposal** — As each seeded user, change likelihood, consequence, actions, owner and status on the answer key's risks, and compare the result, the refusals and the change history with the answer key.

**Acceptance Scenarios**:

1. **Given** a user who may update the risk, **When** they change likelihood or consequence, **Then** the rating and band change in the same save. **Source**: FS-RSK-01 @ Functional Specification v1.5.
2. **Given** a user who may update the risk, **When** they name another hub user as its owner, **Then** that user becomes the responsible person, the earlier owner loses the "own" rights that came from it, and the change history records who changed it, when, and the earlier and new owner. **Source**: FS-DM-08, FS 2.2 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5; F-006 FR-004.
3. **Given** a user naming an owner who may not open the risk, or who holds no update right (a user holding only SRIH Executive or SRIH Approver), **When** they save, **Then** the hub refuses with a plain-English message that says who can be an owner, and the earlier owner is kept. **Source**: FS-ACC-03, FS-ACC-04, FS 2.2 @ Functional Specification v1.5; F-014 FR-015 (the same rule for stakeholder owners); F-006 FR-004; spec feedback 1, section 4.
4. **Given** an open risk that is not escalated, **When** a user who may update it closes it, **Then** its status is Closed and it leaves the register's default view, but is listed when the user includes closed risks. **Source**: FS 5.2 (status) @ Functional Specification v1.5; Q4 (accepted).
5. **Given** an escalated risk, **When** a user tries to close it, **Then** the hub refuses and says the escalation must be cleared with a note first. **Source**: FS 8.5 step 3 @ Functional Specification v1.5; Q4 (accepted).
6. **Given** any role, **When** a user tries to delete a risk, **Then** the hub refuses unless the role's delete right allows it (SRIH S&E Lead: soft delete; SRIH Data Steward: archive), and a soft-deleted or archived risk keeps its links and history; **and given** an escalated risk, **Then** soft delete and archive are refused until the flag is cleared with a note (**Proposal**). **Source**: FS 2.2, BRU-10 @ Functional Specification v1.5; F-006 FR-004.
7. **Given** a risk, **When** it or its links are created, changed, soft deleted, archived, escalated or cleared, **Then** the change history records each change with who and when; **and given** a restricted risk, **When** a user opens it, **Then** the read is logged with user, time and record. **Source**: FS-ACC-08 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5.

---

### User Story 5 - Link a risk to the people, issues and interactions it concerns (Priority: P2)

A risk is about someone and something: the user links it to the stakeholders it concerns, each with the role they play, and to the issues and interactions it came from. The risk then shows on each linked person's page, and role filters work on it.

**Source**: FS-RSK-04, FS-DM-01, FS-DM-04, FS-INT-03 @ Functional Specification v1.5.

**Why this priority**: Without links, a risk cannot be found from a stakeholder's page, filtered by role, or counted on an organisation. **Source**: FS-REG-09, FS-RSK-04 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — As each seeded user, add and end the answer key's links on risks, then compare the risk page, the linked person's page, the role filter and the refusals with the answer key.

**Acceptance Scenarios**:

1. **Given** a risk and a person the user may open, **When** the user links the person with a role, **Then** the link holds exactly one role whose side matches the person's type (Stakeholder side for external people, Client side for internal people); a role of the wrong side is refused. **Source**: FS-DM-01, FS-DM-04 @ Functional Specification v1.5.
2. **Given** a risk, **When** the user links it to an issue or an interaction they may open, **Then** the risk page lists the linked people with their roles, the linked issues and the linked interactions, each that the user may open. **Source**: FS-RSK-04 @ Functional Specification v1.5.
3. **Given** a risk linked to a person, **When** a user who may open both opens the person's page, **Then** the risk is in its risks list with title, status and date, and an "open risks" filter shows only risks with status Open; the same holds on the page of that person's organisation; and neither page shows a rating, a band or the word "rating". **Source**: FS-REG-09 ("open ... risks") @ Functional Specification v1.5; F-014 FR-003 ("Which values count as 'open' is defined by F-021 to F-024, each of which may then add an 'open' filter"); Q4 (accepted).
4. **Given** a link to a person, an issue or an interaction the user may not open, **When** the risk page is shown, **Then** that link is not shown, named or counted. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-006 FR-029.
5. **Given** a user who tries to link a risk to a record they may not open, **When** they save, **Then** the hub refuses with the same message it gives for a record that does not exist. **Source**: FS-ACC-04 ("cannot find a restricted record by any route") @ Functional Specification v1.5; **Proposal**.
6. **Given** a link that holds a retired role, **When** the risk is shown, **Then** the role still shows, and it cannot be picked for a new link. **Source**: FS-ADM-02, BRU-09 @ Functional Specification v1.5.

---

### User Story 6 - Open one risk and see everything about it (Priority: P2)

A user opens a risk and sees one page: a header with its key facts and the escalation, its details, actions, links and history.

**Source**: FS 9.4 S11, FS 9.3 @ Functional Specification v1.5; design reference section 5 ("Header facts by record type").

**Why this priority**: The page is where owners update the risk and where executives land from an escalation. **Source**: FS 8.5 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — Open each risk of the answer key as each seeded user and compare the header, sections and badges with the answer key.

**Acceptance Scenarios**:

1. **Given** a risk the user may open, **When** they open it, **Then** the header is the work record family's highlights panel: at most four facts (rating, status, owner, escalation), one primary action, the sensitivity badge on a restricted risk, and status as a pill; all four facts show to every user who may open the risk, because the access model masks none of them. **Source**: design reference section 5 decisions 1 and 2, header facts table; FS 9.3, FS 9.5 @ Functional Specification v1.5; Q5 (accepted); `specs/051-design-system-families-for/review/moved-out.md` (branch `sdd/F-051`), work-record family row; spec feedback 2.
2. **Given** the risk page, **When** it is shown, **Then** it has sections for details (category, description, likelihood, consequence), actions, linked people with roles, linked issues and interactions, and the escalation history. **Source**: FS 5.2 (`srih_risk`), FS-RSK-02, FS-RSK-04 @ Functional Specification v1.5.
3. **Given** the risk page, the register and the escalated list, **When** dates, status, band, escalation and sensitivity are shown, **Then** dates read like "27 Nov 2026" in Canberra time, each status, band, escalation and sensitivity has an icon and a word, and the word "scope" appears nowhere. **Source**: FS 9.5, FS 9.6 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5.
4. **Given** the risk page's related lists (linked people, issues, interactions, escalation history), **When** a heading shows a number, **Then** it is the number of records in that list the user may open and no other number; a user who may open none sees 0 or the empty state, never a total that counts hidden records. **Source**: moved-out note (branch `sdd/F-051`); FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5.
5. **Given** any F-023 screen (register table, matrix, risk page, risk form, escalation and clearing dialogs, and the Home card where FR-031 builds it), **When** it is shown, **Then** it matches the one hub theme (FR-030): a risk card or list item carries the risk type strip with an icon and the word "Risk", and each matrix cell has the green, amber or red meaning colour of its band's colour level, with its count and band also in words. **Source**: product owner decision 7 Dec 2026 (spec feedback 1, section 1); spec feedback 2, items 2 and 3; `specs/051-design-system-families-for/design/target.html` (branch `sdd/F-051`).
6. **Given** every screen this feature adds, **When** it is checked by an automated accessibility test, a keyboard walk-through and at each width of FS 9.7 (1200 px and over; 768 to 1199 px; under 768 px), **Then** no WCAG 2.1 AA failure is found, text contrast is at least 4.5:1 (3:1 for large text and interface parts), every function works by keyboard with visible focus, and forms are in one column under 768 px. **Source**: NFR-002; NFR-UX-01, 03, 05, 06 @ Non-Functional Specification v1.5; FS 9.7 @ Functional Specification v1.5.

---

### User Story 7 - Every case can be tested from the synthetic data pack (Priority: P1)

Every scenario above runs on data the pack generator produces, with a known right answer, and the same data seeds the records mock.

**Source**: F-023 brief; SYN-PRN-04, SYN-KEY-01, SYN-KEY-06, SYN-SEED-01, SYN 12.2 (FS-RSK row) @ Synthetic Data Specification v1.3; SIM-DAT-10 @ Integration Simulation Specification v1.5.

**Why this priority**: No test data is written by hand; without the pack cases no other story can be tested. **Source**: F-023 brief; NFR-SEC-D07 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — Build the pack twice from the same configuration, compare, run the pack checks, and confirm every case of FR-026 has an answer-key entry.

**Acceptance Scenarios**:

1. **Given** the extended generator, **When** the pack is built, **Then** it holds every case listed in FR-026, each with an answer-key entry written before the item. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.
2. **Given** two builds from the same configuration, **When** compared, **Then** they are identical, and the records seed matches the pack's items and counts. **Source**: SYN-PRN-07, SYN-CHK-15, SYN-CHK-16 @ Synthetic Data Specification v1.3.
3. **Given** the extended pack, **When** the automated checks run, **Then** every person is invented, every email uses the two simulation domains, no barred identifier appears, every item is marked as simulated data, and the Local pack counts still reconcile within 5%; and any content the coding agent wrote is in the writing audit, screened, with each generation logged. **Source**: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-CHK-02, SYN-CHK-08, SYN-CHK-11 @ Synthetic Data Specification v1.3.
4. **Given** the records mock seeded from the extended pack, **When** the contract tests and the five fault tests run in simulated mode through the one start command, **Then** every record-store operation this feature adds passes, and the access probe finds no record outside the test user's scope on any route it adds, with no tenant and no internet. **Source**: SIM-CON-08, SIM-MCK-05, SIM-MCK-16, IT-109 @ Integration Simulation Specification v1.5; constitution 1.4.0 P10.

---

### Edge Cases

- A user proposed as owner holds only SRIH Executive or SRIH Approver, or may not open the risk: refused, earlier owner kept (FR-007).
- A user who may open no open risk views the Home "Open risks" card: the empty state, no count (FR-031, FR-019).
- A risk's owner leaves the client: the risk keeps its owner until changed (F-009); reassignment is F-031 (NFR-DAT-09).
- An escalation contact list for a level is empty: the escalation is still saved and the escalating user is told that no contact is set for that level (**Proposal**).
- An escalated risk is escalated again to the other level: the earlier escalation stays in the history and the new level, who and when replace the current ones; a new event is recorded (**Proposal**).
- A risk's sensitivity is raised while it is escalated: contacts and dashboard viewers who are no longer cleared stop seeing it at once (FS-ACC-04); no new notification is sent (**Proposal**).
- The matrix setting is missing a cell: the risk shows its rating number, and the cell its count, with "No band set" in words and the neutral card colour; the hub administrator is the one who can fix it (**Proposal**).
- A matrix cell holds more risks than fit: it shows the first page and links to the register table filtered to that cell (**Proposal**, from the moved-out note's matrix edges).
- The records mock is down, slow, throttled, returns bad data or a duplicate: the user is told plainly the hub is busy or the save did not complete, and no change is lost (FR-024; IT-121).
- A user opens a closed, soft-deleted or archived risk by direct link: it opens with its status in words if they may open it; otherwise nothing is returned.
- A risk linked only to people in another scope: the user sees the risk (if they may open it) but none of those links (FR-019).

## Requirements

### Functional Requirements

**Registering and rating a risk**

- **FR-001**: Users MUST be able to create and update risks as their role allows (F-006 FR-004), and MUST be refused otherwise with no change made. A risk MUST hold title, category, description, likelihood (1 to 5), consequence (1 to 5), rating, owner (its responsible person), actions, status and the escalation fields (FR-010). Title, category, likelihood, consequence and owner MUST be required; actions and description MAY be empty (**Proposal**: FS-RSK-01 names category, likelihood, consequence, owner and actions; the plan confirms which are required). A required field left empty, a value outside its range, or a category not in the category list MUST be refused with a message naming the field. (src: FS-RSK-01, FS 5.2 (`srih_risk`), FS 2.2, FS-ACC-01, FS-ACC-02 @ Functional Specification v1.5; NFR-DAT-06 @ Non-Functional Specification v1.5; F-006 FR-004)
- **FR-002**: Each new risk MUST carry a scope the user belongs to and a sensitivity level they are cleared for from creation. (src: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; NFR-SEC-D03 @ Non-Functional Specification v1.5; DC-01 @ Data Classification and Privacy Standard v2.4.0)
- **FR-003**: The rating MUST be likelihood × consequence (1 to 25), worked out by the hub at every save that changes either value; no user MUST be able to set it (Q3, accepted). (src: FS-RSK-01 acceptance, FS 5.2 ("rating (calculated)") @ Functional Specification v1.5)
- **FR-004**: The risk matrix MUST be a setting that gives each of the 25 likelihood-and-consequence cells a rating band, and gives each band one of three colour levels (green, amber, red), set by the hub administrator together with the band's name. A cell's colour MUST be its band's colour level, never a rule in code (such as a rating threshold) and never a match on the band's name; any colour a rating chip carries follows the same rule. The colours MUST come from the green, amber and red meaning tokens (`color.status.good`, `color.status.cooling`, `color.status.risk`) and MUST always appear with the band's word. A cell with no band MUST show "No band set" in the neutral card colour (**Proposal**). Only the hub administrator MUST be able to change the matrix; a change that would leave a band without one of the three levels MUST be refused (**Proposal**); a change MUST show on every risk and cell at once, with no code release, and MUST NOT change any rating number. If the F-005 settings schema cannot hold the colour level in the matrix setting's value, the plan MUST raise a change request at G3 (A-07). The rating chip MUST show the rating and its band with an icon and a word. No band name, colour level or cell assignment is defined by this spec: the client supplies the matrix (P-01); this build is tested with the pack's synthetic matrix (FR-026 item 1). The admin screen for the matrix is F-034 (FS-ADM-01) (Q3, accepted). (src: FS-RSK-01 acceptance ("using a configurable matrix"), FS-ADM-01 ("rating scales"), FS 9.5 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; F-006 FR-006; spec feedback 2, item 3)
- **FR-005**: A save the hub receives more than once MUST create or change the risk once. A save based on a risk that someone else has changed since it was read MUST be refused as a conflict with a plain-English message and MUST NOT overwrite the other change. (src: SIM-MCK-05 ("duplicate"), SIM-CON-04 ("conflict") @ Integration Simulation Specification v1.5; F-014 FR-010)

**Keeping a risk current**

- **FR-006**: A risk's status MUST be Open or Closed; a new risk MUST be Open. Closing MUST be refused while the risk is escalated, with a message saying the escalation must first be cleared with a note. A closed risk MUST be left out of the register's default view and listed when the user chooses to include closed risks (Q4, accepted). (src: FS 5.2 (status), FS 8.5 step 3 @ Functional Specification v1.5)
- **FR-007**: A user who may update a risk MUST be able to name another hub user as its owner. The new owner MUST become the responsible person in the same step, so the "own" rights of F-006 FR-004 move with it. An owner MUST be a hub user who may open the risk and holds an update right on risks; a user holding only SRIH Executive or SRIH Approver MUST NOT be named owner. Naming one, or any user who may not open the risk, MUST be refused with a plain-English message and the earlier owner kept; this applies at creation and at every change of owner. Every change of owner MUST be in the change history with who, when, and the earlier and new owner. (src: FS-DM-08, FS 2.2 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5; F-006 FR-004; F-014 FR-015)
- **FR-008**: Each risk MUST have one record page: a header with at most four facts — rating with band, status (as a pill), owner, and escalation (level, or "Not escalated") — one primary action, and the sensitivity badge on a restricted risk, laid out as the work record family's highlights panel; all four facts MUST show to every user who may open the risk (the access model masks none of them); and sections for details, actions, linked people with roles, linked issues, linked interactions and escalation history. The heading of each related list MUST state the number of its records the user may open, and no other number. No review date is added (Q5, accepted). F-023 does not build the family; it uses it as F-051 (or F-050 until then) provides it. (src: FS 9.3, FS 9.4 S11, FS 9.5, FS 5.2 @ Functional Specification v1.5; design reference section 5 decisions 1 and 2; spec feedback 2)
- **FR-009**: No role MUST be able to delete a risk outright. A user holding SRIH S&E Lead MAY soft delete and a user holding SRIH Data Steward MAY archive a risk they may update; either MUST keep its links and history and leave it out of default views. Both MUST be refused while the risk is escalated, so an escalation leaves view only when cleared with a note (**Proposal**). (src: FS 2.2, BRU-10 @ Functional Specification v1.5; F-006 FR-004)

**Escalation**

- **FR-010**: Only the risk's owner, or a user holding SRIH S&E Lead who may open the risk, MUST be able to flag it for escalation, choosing ELT or Board. Every other user MUST be refused, whatever their update rights. A closed risk MUST NOT be flagged (**Proposal**). Setting the flag MUST record who flagged it, when, and the level, and MUST show them on the risk to every user who may open it. Escalating an escalated risk to the other level MUST keep the earlier escalation in the history (**Proposal**). (src: FS-RSK-02 and its acceptance, FS 8.5 step 1, FS 5.2 ("escalation flag, escalated to, escalated on") @ Functional Specification v1.5)
- **FR-011**: The owner or a user holding SRIH S&E Lead who may open the risk (the same users as FR-010; accepted at spec feedback 1) MUST be able to clear the flag, and MUST give a note to do so; a clear without a note MUST be refused. Who cleared it, when and the note MUST be kept in the risk's escalation history. (src: FS 8.5 step 3 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5)
- **FR-012**: Users MUST be able to list the escalated risks they may open, newest escalation first, each with its level, who and when, until its flag is cleared. This list is the data the executive dashboard shows; the dashboard itself is F-027 (FS-RPT-01). (src: FS-RSK-02 acceptance ("escalated risks appear on the executive dashboard"), FS 8.5 step 3 @ Functional Specification v1.5)
- **FR-013**: Setting the flag MUST record exactly one escalation event, at the same moment, naming the risk, its title and rating, the level, who flagged it and when, and the escalation contacts of that level who may open the risk. The event MUST NOT hold the risk's description or actions or any other field (**Proposal**: least data; SYS-003 takes class `general` only). A flag save the hub receives more than once MUST record one event; a change of level MUST record a new event; choosing the level the risk already has MUST change nothing and record none (**Proposal**). Delivering the notification in Teams and email within 5 minutes, and keeping risk escalation from being muted, is F-032 (FS-NOT-04), which reads this event (Q1, accepted). (src: FS-RSK-03, FS-NOT-04, FS 6.17 ("Users may mute any channel except risk escalation"), FS 8.5 step 2 @ Functional Specification v1.5; SYS-003 @ integration-catalogue.yaml v2.7.0; DC-05, DC-08 @ Data Classification and Privacy Standard v2.4.0)
- **FR-014**: An escalation contact who may not open the risk MUST NOT be named in the escalation event and MUST receive nothing about it. The escalating user MUST be told how many contacts of the level could not be notified because of this, with no name; if the level has no contacts, they MUST be told that no contact is set (Q2, accepted). (src: FS-ACC-03, FS-ACC-04, FS-SOC-03 @ Functional Specification v1.5; DC-05 @ Data Classification and Privacy Standard v2.4.0)

**Links**

- **FR-015**: Users who may update a risk MUST be able to link it to people they may open, each link with exactly one role whose side matches the person's type, and MUST be able to end a link. A role of the wrong side, or a retired role, MUST NOT be accepted for a new link; a retired role on an existing link MUST still show. (src: FS-RSK-04, FS-DM-01, FS-DM-04, FS-ADM-02, BRU-09 @ Functional Specification v1.5)
- **FR-016**: Users who may update a risk MUST be able to link it to issues and interactions they may open, and the risk page MUST list them. Raising a risk from inside an interaction, pre-linked to it, is F-016's interaction form (FS-INT-03); the issue page's list of linked risks is F-022. (src: FS-RSK-04, FS-INT-03, FS-POS-02 @ Functional Specification v1.5)
- **FR-017**: The register MUST offer the role filter of FS-DM-05: a risk "has role X" when any of its links has role X, for every stakeholder role and client role, worked out only over links the user may open. (src: FS-RSK-04 acceptance, FS-DM-05, FS-ROL-01 @ Functional Specification v1.5; F-006 FR-029)
- **FR-018**: A risk MUST appear in the risks list of each linked person's page and, through its people, of their organisation's page (F-014 FR-003, FR-004). For risks, "open" MUST mean status Open, and the person and organisation risks lists MUST offer an "open" filter and MUST NOT show a rating or band (FR-022) (Q4, accepted). (src: FS-REG-09 @ Functional Specification v1.5; F-014 FR-003, FR-004)

**The register and access**

- **FR-019**: Every list, search, filter value, total, matrix cell count, linked list, escalated list and escalation event MUST be worked out only over records the user may open, and MUST NOT return, name, count or link to any other record, by any route including a direct link. A link to a record the user may not open MUST be refused with the same message as a record that does not exist. Every surface this feature adds MUST be added to the ring-fencing test pack and to the app canary sweep. (src: FS section 4, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; NFR-RF-01 @ Non-Functional Specification v1.5; IT-30 @ Integration Simulation Specification v1.5; DC-05 @ Data Classification and Privacy Standard v2.4.0; F-006 FR-027, FR-029)
- **FR-020**: Users MUST be able to open the register as a table and as a 5 × 5 matrix of likelihood by consequence. The table MUST show title, rating chip, status, owner and escalation flag, with escalated risks first (**Proposal**). The matrix MUST apply the same filters as the table and show likelihood across and consequence up, as the target does (**Proposal** for both). Each cell MUST state in words the number of listed risks in it ("1 risk", "3 risks", "No risks"), counted only over those the user may open, with its band in words and its band's colour (FR-004), and MUST list them when chosen. Every cell, an empty one too, MUST be reached by keyboard, and the matrix MUST also be offered as a table. The register MUST offer filters for owner, status, escalated, escalation level, category, rating band and role (FR-017), and keyword search on the title (**Proposal** for the filter list; escalated first is accepted). A number in any register heading MUST be the number of listed risks, counted only over those the user may open. (src: FS 9.4 S11, FS-RSK-04 @ Functional Specification v1.5; NFR-UX-05, NFR-DAT-10 @ Non-Functional Specification v1.5; `features.yml` F-051 entry)
- **FR-021**: Every create, change, soft delete, archive, escalation and clear of a risk or its links MUST be in the change history, and every read of a restricted risk MUST be logged with user, time and record. The change history is kept for at least seven years (retention itself: F-006, F-008). (src: FS-ACC-08 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5)
- **FR-022**: Status, rating band, escalation and sensitivity MUST each be shown with an icon and a word, never by colour alone. Dates MUST be shown as "27 Nov 2026" in Canberra time, and the word "scope" MUST NOT be shown to users. The word "rating" MUST appear only for a risk: the risk header fact, the matrix, the register table (with its filters and the escalated list) and the Home card. It MUST never appear beside a person, organisation or relationship: not on their pages, cards or lists, and not in the risk page's list of linked people. The owner named beside a risk's rating is who is responsible for the risk, not something rated. (src: FS 9.5, FS 9.6 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; moved-out note and the first F-051 spec FR-005, branch `sdd/F-051`; spec feedback 2)

**Settings**

- **FR-023**: The escalation contacts MUST be one list of hub users for each level (ELT, Board), held as a setting. Only the hub administrator MUST be able to change them; a change MUST apply to the next escalation with no code release. The risk categories MUST come from the category list (FS 5.2 `srih_category`), whose retired values MUST still show and not be offered. The admin screens for contacts, categories and the matrix are F-034 (Q2, accepted). (src: FS-RSK-03, FS-ADM-01, FS-ADM-02, FS 5.2 (`srih_setting`, `srih_category`) @ Functional Specification v1.5; F-006 FR-006)

**Messages, mocks and tests**

- **FR-024**: Every message this feature shows MUST say what happened and what to do next, in plain English. When the record store is busy or unavailable the user MUST be told so, and no change MUST be lost. (src: NFR-UX-09, NFR-UX-10 @ Non-Functional Specification v1.5; IT-121 @ Integration Simulation Specification v1.5)
- **FR-025**: Every record-store operation this feature adds MUST be offered by the records mock with its copy of the access rules, MUST have contract tests and a test for each of the five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate), and MUST give the same contract-test result in simulated and sandbox mode. Every screen and route this feature adds MUST be served by the project's one start command in simulated mode and reached by at least one test through it; every route that returns records MUST also be run by the access probe. (src: SIM-MCK-05, SIM-MCK-15, SIM-MCK-16, SIM-CON-08, IT-109, IT-115 @ Integration Simulation Specification v1.5; constitution 1.4.0 P10)

**Theme and Home**

- **FR-030**: Every F-023 screen (register table, matrix, risk page, risk form, escalation and clearing dialogs, and the Home card where FR-031 builds it) MUST be built from F-050's primitives and tokens, with no colour, size or spacing literal, and MUST match the one hub theme, `specs/051-design-system-families-for/design/target.html` on branch `sdd/F-051` (brand sidebar with icons, white header with an accent line, grey canvas, white cards, round icon badges on card titles, coloured type strips, sentence case). A risk card or list item MUST carry the risk type strip with an icon and the word "Risk". Matrix cells MUST use the green, amber and red meaning colours from tokens as FR-004 sets (amber is `color.status.cooling`, never slate), with each cell's count and band also in words for screen readers. The settings screens for the matrix and contacts are not F-023 screens: F-034 builds them (FR-004, FR-023), and this theme rule binds F-034 when it does. If F-051 is on the base at F-023's plan stage, the screens compose F-051's page, card and section-title components; if not, they adopt them at the rebase before G5. If F-051 is still not on the base then, the screens stay on F-050's primitives and tokens and the G5 pack says its components are not adopted (**Proposal**). In every case the G5 pack MUST show a screenshot of each F-023 screen in light, and of the register and the risk page also in dark and contrast, next to the target; the coordinator rejects a screen that does not match. (src: product owner decision 7 Dec 2026, spec feedback 1, section 1; spec feedback 2, items 2 and 3; NFR-UX-04 @ Non-Functional Specification v1.5)
- **FR-031**: F-023 MUST register the "Open risks" Home card of F-051's "My work" Home through the framework. The card MUST show the full 5 × 5 matrix of the open risks the user may open, in the target's style (the target's 3 × 3 grid is only an illustration), with counts and bands in words, each cell in its band's colour (FR-004), and a link to the register. A user who may open no open risk MUST see the card's empty state and never a count that hints at hidden risks (FR-019). If F-051 is still not on the base at the rebase before G5, the card is recorded as carried and the G5 pack says so. (src: spec feedback 1, section 2; spec feedback 2; FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5)

**Synthetic data pack and answer key**

- **FR-026**: The pack generator MUST be extended so the Local pack holds at least the cases below, generated by script, never by hand:
  1. a synthetic risk matrix setting that gives every one of the 25 cells a band and every band a colour level, using all three levels, marked as test data (Q3); and, as test configurations, one cell moved to another band, one band given another colour level, a band with no colour level (refused) and a matrix with one cell unset;
  2. **25 matrix risks**: exactly 25 new risks, one in each of the 25 likelihood-and-consequence cells, spread across both scopes (Network, Retail-facing) and all sensitivity levels (**Proposal**: SYN 12.2 says "across the matrix"). None is escalated, closed, soft-deleted or archived, and none is in a retired category;
  3. **16 additional named risks**, each its own risk and not one of the 25 (**Proposal** for the names; the plan confirms): `RSK-ESC-ELT`, `RSK-ESC-BOARD` and `RSK-ESC-RECENT` (the 3 escalated risks: at least one to each level, with who, when and level, and `RSK-ESC-RECENT` escalated within the 7 days before T, SYN 9.4 "1 new this week"); `RSK-READY` (the B7 risk "ready to escalate": not escalated, owner set, linked to a person in the Regulator role); `RSK-CLEARED` (escalated earlier, cleared with a note); `RSK-TWICE` (escalated to ELT, then to Board, then cleared with a note, so it is not escalated in the seed); `RSK-CLOSED`; `RSK-SOFTDEL` (soft-deleted); `RSK-ARCHIVED`; `RSK-RETIRED-CAT` (a retired category); `RSK-OWNER-CHANGED` (owner changed, with the history); `RSK-OWN-ENGAGER`, `RSK-OWN-RELOWNER`, `RSK-OWN-SELEAD` and `RSK-OWN-STEWARD` (one risk owned by each of the four roles that may be owner; the "not owned" case for each role is met by the 25 matrix risks, which other users own); and `RSK-CANARY` (a Retail-facing risk carrying a canary phrase). Closed, soft-deleted and archived risks each carry links and history. Every escalation in the seed other than `RSK-ESC-RECENT`'s is dated more than 7 days before T;
  4. **Totals**: 25 matrix risks + 16 additional risks = 41 new risks. The 18 existing placeholder risks (36 seed rows, two per risk) stay as they are and are counted in the answer key, so the records seed holds 59 risks, exactly 3 of them escalated, as SYN 12.2 says. SYN 12.2 and SIM 6.4 ("25 risks, 3 escalated") are met as 25 matrix risks plus the 3 escalated risks, which are additional to them (spec feedback 1, section 4);
  5. escalation contact lists for ELT and Board, each holding at least one seeded user who may open every escalated risk and one who may not open at least one of them; and one level with an empty list for one test configuration;
  6. links on the matrix risks and the additional risks: people in two or more roles, of both sides; a person, an issue or an interaction the test user may not open; a link holding a retired role;
  7. for the owner rule (FR-007): users holding only SRIH Executive or SRIH Approver, as inputs that must be refused as owner;
  8. for the validation tests: inputs with likelihood and consequence 0 and 6, an empty required field, a category not in the list, and a save with empty description and actions (which is allowed).

  The 18 placeholder risks already in the records seed, and every item earlier features' tests rely on, MUST NOT be changed or removed. (src: F-023 brief; spec feedback 1, section 4; spec feedback 2, items 1 and 3; SYN 12.2 (FS-RSK row: "25 risks across the matrix; 3 escalated; one ready to escalate"), SYN 9.4 ("Escalated risks: 1 new this week"), SYN 6.2 beats B5 and B7, SYN 12.1 step 8, SYN 9.6 (canaries), SYN-CHK-04 @ Synthetic Data Specification v1.3; SIM 6.4 ("Risks: 25, 3 escalated"), SIM-DAT-06, SIM-DAT-08 @ Integration Simulation Specification v1.5)
- **FR-027**: For each case of FR-026 and each seeded user who tests it, the answer key MUST record, before the item is generated: the expected register rows, matrix cell counts and filter results for the answer key's filters; each of the 25 cells' band and colour level, for the synthetic matrix and each test configuration of FR-026 item 1; each risk's rating and band; each risk page's header, links and history as that user sees it; the outcome of each create, update, owner change, close, delete, escalate and clear attempt (allowed, or refused with which reason); each escalation event's recipients and the count of contacts not notified; the validation refusals; and the backend each item is seeded into (SYS-006) with the expected result of each connector test that uses it. The answer key MUST NOT be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3)
- **FR-028**: The records seed built from the extended pack MUST carry each item's scope, sensitivity, responsible person and who may see it, record the pack version, keep dates as offsets from T and match the pack's items and counts. Two builds from the same pack and configuration MUST be identical. The Local pack counts of SYN 9.1 (10 organisations, 40 people, 150 interactions) MUST still reconcile within 5%. (src: SYN-SEED-01 to SYN-SEED-04, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16, SYN-PRN-07, SYN-TIM-01, SYN 9.1 @ Synthetic Data Specification v1.3)
- **FR-029**: Every person named in the new pack items MUST already be in the cast; emails MUST use only the two simulation domains; no government, financial or health identifier MUST appear; every item MUST be marked as simulated data. Any risk title, description, action, clearing note or band name the coding agent writes into the generator's configuration MUST be written under WVR-002, recorded in the writing audit and screened as decision 5 sets; a record that fails a check MUST be fixed by changing the generator or its configuration and regenerating, and each generation MUST be logged. (src: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06 @ Synthetic Data Specification v1.3; SIM-DAT-01 to SIM-DAT-03 @ Integration Simulation Specification v1.5; baseline manifest decisions 4 and 5; WVR-002 @ governance/decisions)

### Non-Functional Requirements

- **NFR-001**: The register and risk pages MUST load within 3 seconds for 95% of requests, and register search MUST return within 5 seconds for 95% of queries. **Proposal** (measurement method, not from the baseline, which names "Load test and production monitoring" and "Load test"): in this feature they are measured by an automated test in the pipeline in simulated mode with the Local pack. The load test at 200 concurrent users and at the load data set (250 risks, SIM 6.4) is F-036. (src: NFR-PERF-01, NFR-PERF-02, NFR-PERF-03 @ Non-Functional Specification v1.5; SIM 6.4 @ Integration Simulation Specification v1.5)
- **NFR-002**: Every screen this feature adds MUST meet WCAG 2.1 level AA, keep text contrast at 4.5:1 or better (3:1 for large text and interface parts), including on coloured matrix cells, work by keyboard with a visible focus indicator, never use colour as the only signal, follow the responsive rules of FS 9.7 (desktop 1200 px and over: full shell; tablet 768 to 1199 px: navigation collapses to icons; phone under 768 px: bottom bar and forms in one column), and use plain English at about a Year 8 reading level. (src: NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-UX-09 @ Non-Functional Specification v1.5; FS 9.7 @ Functional Specification v1.5)
- **NFR-003**: All test data MUST be synthetic, and the simulated suite MUST pass with no tenant and no internet. Mock results MUST NOT be treated as proof that the real record store enforces the rules. (src: NFR-SEC-D07, NFR-INT-09, NFR-INT-10, NFR-INT-11 @ Non-Functional Specification v1.5)

### Key Entities

- **Risk**: A stakeholder risk: title, category, description, likelihood, consequence, rating (worked out), owner (responsible person), actions, status (Open, Closed), escalation flag, escalated to (level), escalated on, scope, sensitivity. Existing table (F-005, `srih_risk`). **Source**: FS 5.2 @ Functional Specification v1.5.
- **Escalation**: The flag's current state (level, who, when) and its history (each set and clear, with who, when and the clearing note). Who flagged it is not a column of FS 5.2; the plan states where it is held (A-04). **Source**: FS-RSK-02, FS 8.5 @ Functional Specification v1.5.
- **Escalation event**: The record of one escalation for the notifications feature: risk reference, title, rating, level, who, when, and the contacts who may open the risk. **Source**: FS-RSK-03, FS-NOT-04 @ Functional Specification v1.5; Q1.
- **Risk matrix**: A setting giving a band to each of the 25 cells and a colour level (green, amber, red) to each band. **Source**: FS-RSK-01, FS 5.2 (`srih_setting`) @ Functional Specification v1.5; Q3.
- **Escalation contacts**: A setting holding one list of hub users per level. **Source**: FS-RSK-03 @ Functional Specification v1.5; Q2.
- **Link**: A person-to-risk connection with one role (existing, F-005 `srih_link`); risk-to-issue and risk-to-interaction connections (A-05). **Source**: FS 5.2, FS-RSK-04 @ Functional Specification v1.5.
- **Risk answer-key entry**: The expected results of FR-027 for one case and one seeded user. Test-only. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For 100% of the answer key's risks, the rating equals likelihood × consequence and the band and the cell colour equal the configured matrix's band and colour level for that cell; after a band change, 100% of risks in that cell show the new band with 0 rating numbers changed and 0 releases; after a colour-level change, 100% of that band's cells show the new colour; 0 matrix changes by other users, or leaving a band without a level, succeed. (src: FR-003, FR-004)
- **SC-002**: For 100% of the answer key's filters and both views, for every seeded user, the register rows and matrix cell counts equal the answer key; 0 risks the user may not open appear in any list, search, filter value, total, matrix cell, linked list, escalated list or escalation event, or open by direct link; the canary sweep finds 0 canaries outside their scope. (src: FR-017, FR-019, FR-020)
- **SC-003**: 100% of escalations by the owner or a permitted S&E lead record who, when and level; 0 escalations or clears by any other user succeed; 0 clears without a note succeed; 0 escalated risks are closed, soft-deleted or archived; 0 closed risks are escalated; for 100% of escalations exactly one event is recorded, its recipients equal the answer key, it names 0 contacts who may not open the risk and holds 0 descriptions or actions; a contact-list change by the hub administrator applies to the next escalation, and 0 contact-list changes by other users succeed. (src: FR-006, FR-010, FR-011, FR-013, FR-014, FR-023)
- **SC-004**: 100% of escalated risks a user may open are on that user's escalated list until cleared, and 0 cleared risks are. (src: FR-012)
- **SC-005**: 100% of the validation inputs of FR-026 item 8 are refused with a message naming the field; 0 saves succeed for a user whose role does not allow them; 100% of owner changes are in the change history with who, when, earlier and new owner; 0 outright deletes succeed. (src: FR-001, FR-007, FR-009, FR-021)
- **SC-006**: For 100% of the answer key's links, the risk page, the linked person's page and the role filter equal the answer key; 0 wrong-side or retired roles are accepted for a new link; 100% of links to records the user may not open are refused with the "not found" message; 0 person, organisation or relationship pages, cards or lists show a rating, a band or the word "rating". (src: FR-015 to FR-018)
- **SC-007**: In the pipeline test in simulated mode, at least 95% of register and risk page loads complete within 3 seconds and at least 95% of searches within 5 seconds. (src: NFR-001)
- **SC-008**: 100% of the cases in FR-026 are in the pack, each with an answer-key entry; two builds are identical; the Local pack counts reconcile within 5%; all pack safety checks pass. (src: FR-026 to FR-029)
- **SC-009**: 100% of the record-store operations this feature adds pass their contract tests and five fault tests in simulated mode, and every route it adds is reached through the one start command. (src: FR-025)
- **SC-010**: 100% of F-023 screens contain 0 colour, size or spacing literals and are built from F-050 primitives and tokens; the G5 pack holds a light screenshot of every F-023 screen and a dark and a contrast screenshot of the register and the risk page, each next to the target; 0 matrix cells use slate for amber. (src: FR-030)
- **SC-011**: Where F-051 is on the base at the rebase before G5, the Home "Open risks" card shows, for every seeded user, all 25 cells with the counts and colours the answer key expects; a user who may open no open risk sees the empty state with 0 counts; 0 hidden risks are hinted at. Where it is not, the card is carried and the G5 pack says so. (src: FR-031, FR-019)

## Assumptions

- **A-01 — Existing parts reused (Observed)**: The risk table exists from F-005 (`packages/canonical-model/schemas/risk.schema.json`: title, category, description, actions, likelihood and consequence 1 to 5, rating 1 to 25 read-only "calculated by F-023", status, escalated, escalatedTo, escalatedOn, scope, sensitivity, responsible person); links, categories and settings from F-005; rights from F-006 (FR-004, FR-006, FR-029); the record page and list building blocks from F-013; the person and organisation pages' risks lists from F-014 (FR-003, FR-004). The records seed (`data/synthetic/seeds/sys-006.json`) holds 36 risk rows for 18 distinct risks (two rows per risk), none escalated (counted at plan stage, SCH-01); `data/synthetic/hub-records.ts` gives each placeholder risk likelihood 3 and consequence 3 and links no person to it (read in this session). (src: files read in this session)
- **A-02 — Local pack**: This feature extends the Local pack (SYN 9.1), the only pack built so far (F-048). The 25 risks and 3 escalated of SYN 12.2 and SIM 6.4 are met in the Local pack because the matrix and escalation tests need them; the Pilot pack is not part of this feature. (src: SYN 9.1, SYN 9.2, SYN 12.2 @ Synthetic Data Specification v1.3; SIM 6.4 @ Integration Simulation Specification v1.5)
- **A-03 — "Escalated to" is a level**: FS 8.5 step 1 says the user "chooses ELT or Board"; the F-005 schema types `escalatedTo` as an identifier of class general-personal. The plan reconciles the field with a level (a reference value, not a person) and raises an ADR if the schema must change. (src: FS 8.5, FS 5.2 @ Functional Specification v1.5; `risk.schema.json`)
- **A-04 — Who flagged and the clearing note**: FS-RSK-02 requires the flag to record who; FS 5.2 has no "escalated by" or clearing-note column. The plan states where they are held so that every user who may open the risk sees them (the store's change history is class `security`, shown only to compliance reviewers, F-014 DEC-F014-13); a new field needs DC-02 classification and an ADR. (src: FS-RSK-02, FS 5.2 @ Functional Specification v1.5; DC-02 @ Data Classification and Privacy Standard v2.4.0)
- **A-05 — Risk to issue and interaction**: Links of FS 5.2 join a person to an artefact; FS 5.2 has no risk-to-issue or risk-to-interaction column. The plan states how these are held; a schema change needs an ADR. (src: FS 5.2, FS-RSK-04 @ Functional Specification v1.5)
- **A-06 — Release 2 not built**: Automatic alerts from thresholds and routing to ELT and Board (FS-R2-02) are Release 2. (src: FS 6.8, FS-R2-02 @ Functional Specification v1.5)
- **A-07 — Matrix setting size and shape**: The F-005 setting holds `value` as text of at most 4,000 characters (`setting.schema.json`, read in this session). The plan checks that the matrix, with each band's colour level, fits; if it cannot, it raises a change request at G3 (FR-004). (src: spec feedback 2, item 3)

## Dependencies

| Feature | What F-023 needs from it | State |
|---|---|---|
| F-005 Record store connector and data model | Risk, link, category and setting tables; CON-08; records mock and seed | Merged |
| F-006 Access model | Role and action rights; scope and sensitivity rules; totals over visible records; ring-fencing test pack | Merged |
| F-008 Audit, labels, security monitoring | Read logging of restricted records | Merged |
| F-010 Web app shell | Navigation ("Risks" under Engagement), layout, error and empty states | Merged |
| F-013 Record screens framework | List, record page, form, filter and search building blocks; idempotent-write conventions; the one start command | Merged |
| F-014 Stakeholder register | Person and organisation pages' risks lists; owner rule (FR-015) | Merged |
| F-048 Local data pack | The generator, cast and reconciliation this feature extends | Merged |
| F-050 Design system and modern UI | Primitives and tokens; the pack's `DS-RISK-*` cases | Merged |
| F-051 Design system theme and families | The hub theme (`design/target.html`), page, card and section-title components, "My work" Home and its "Open risks" card, work-record highlights panel, related lists | Not merged; this spec does not wait for it. If it is on the base at plan stage the screens compose it; if not, they adopt it at the rebase before G5 (FR-030, FR-031) |

Features that build on this one: F-016 (raise a risk from an interaction, FS-INT-03), F-022 (issue page lists linked risks), F-026 (accountability view), F-027 (executive dashboard shows escalated risks), F-028 (search by meaning across risks), F-030 (briefing "risks" section), F-032 (delivers the escalation notification; FS-NOT-04), F-034 (admin screens for the matrix with its colour levels, contacts and categories, bound by the theme rule of FR-030), F-036 (load test; IT-14 end to end).

## Baseline decisions applied

| Decision | Where it applies in this spec |
|---|---|
| 1 — Auto mode for AI output is not built | Not applicable: no AI output |
| 2 — Pilot on mocks and synthetic data; no connector switched to live | FR-025 (simulated in this build; sandbox run by a person) |
| 3 — Integration console | Not applicable |
| 4 — The coding agent writes invented content only under WVR-002 | FR-029 |
| 5 — Names screened against a test list only | FR-029: people come only from the cast; any new invented name is screened |
| 6 — Pilot in a UST Azure environment in Australia | No new hosting; the matrix and contacts are settings (FR-004, FR-023) |

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row.

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope parts |
|---|---|---|---|---|
| FS-RSK-01 | Functional Specification v1.5 | Covered | FR-001 to FR-004; Story 1 sc. 1 to 5; SC-001, SC-005 | Matrix admin screen: F-034 |
| FS-RSK-02 | Functional Specification v1.5 | Covered in part | FR-010, FR-011, FR-012; Story 3 sc. 1 to 3, 7; SC-003, SC-004 | The executive dashboard itself: F-027 (FS-RPT-01) |
| FS-RSK-03 | Functional Specification v1.5 | Covered in part | FR-013, FR-014 (event and recipients); Story 3 sc. 4 to 6; SC-003 | Delivery in Teams and email within 5 minutes: F-032 (Q1, accepted) |
| FS-RSK-04 | Functional Specification v1.5 | Covered | FR-015 to FR-018; Story 5; Story 2 sc. 3; SC-006 | Issue page's list of risks: F-022 |
| FS 6.8 (MVP basic risk) | Functional Specification v1.5 | Covered | Stories 1 to 6 | - |
| FS 8.5 | Functional Specification v1.5 | Covered in part | FR-010 to FR-013; Story 3 | Step 2 delivery: F-032; step 3 dashboard: F-027 |
| FS-NOT-04, FS 6.17 (no mute for risk escalation) | Functional Specification v1.5 | Covered in part | FR-013 (event and recipients) | Delivery and mute settings: F-032 |
| FS-R2-02 | Functional Specification v1.5 | Out of scope | A-06 | Release 2 |
| FS 9.4 S11 | Functional Specification v1.5 | Covered | FR-008, FR-020; Story 2 sc. 1, 2; Story 6 | - |
| FS 9.3, 9.5, 9.6, 9.7 | Functional Specification v1.5 | Covered | FR-008, FR-022, NFR-002 | - |
| FS 5.2 (`srih_risk`, `srih_link`, `srih_category`, `srih_setting`) | Functional Specification v1.5 | Covered | Key Entities; FR-001, FR-015, FR-023 | Tables themselves: F-005; A-03 to A-05 for the plan |
| FS 2.2, FS-ACC-01, FS-ACC-02 | Functional Specification v1.5 | Covered | FR-001, FR-007, FR-009; Story 1 sc. 6; Story 4 sc. 6 | Rights themselves: F-006 |
| FS section 4, FS-ACC-03, FS-ACC-04 | Functional Specification v1.5 | Covered | FR-002, FR-014, FR-019; Story 2 sc. 5; Story 5 sc. 4, 5; SC-002 | The access model itself: F-006 |
| FS-ACC-08 | Functional Specification v1.5 | Covered | FR-021 | Logging mechanism: F-006, F-008 |
| FS-DM-01, FS-DM-04, FS-DM-05 | Functional Specification v1.5 | Covered | FR-015, FR-017; Story 5 sc. 1; Story 2 sc. 3 | - |
| FS-DM-08 | Functional Specification v1.5 | Covered | FR-007, FR-010; Story 4 sc. 2 | - |
| FS-ROL-01 | Functional Specification v1.5 | Covered in part | FR-017 (the register's role filter) | Role filters on other views and the role lens chip: F-015 |
| FS-REG-09 | Functional Specification v1.5 | Covered in part | FR-018 ("open" risks and filter); Story 5 sc. 3 | The rest of the page: F-014 |
| FS-INT-03 | Functional Specification v1.5 | Covered in part | FR-016 (risk linked to an interaction) | Raising a risk from the interaction form: F-016 |
| FS-POS-02 | Functional Specification v1.5 | Out of scope | FR-016 cites it for the issue side | Issue page: F-022 |
| FS-ADM-01, FS-ADM-02, BRU-09 | Functional Specification v1.5 | Covered in part | FR-004, FR-015, FR-023; Story 1 sc. 4; Story 5 sc. 6 | Admin screens: F-034 |
| FS-SOC-03 | Functional Specification v1.5 | Out of scope | Cited in FR-014 for the same rule | Mentions: F-035 |
| FS-RPT-01 | Functional Specification v1.5 | Out of scope | FR-012 provides the escalated list | Executive dashboard: F-027 |
| BRU-10 | Functional Specification v1.5 | Covered | FR-009; Story 4 sc. 6 | - |
| FS 12 (BR-15, BR-17 rows) | Functional Specification v1.5 | Covered in part | Stories 1 to 3 (cited for priority; met through FS-RSK-01 to 04) | BR-17 Release 2 part: FS-R2-02 |
| BI-01 | Business intent 1.0 | Covered | Story 1 | - |
| Spec feedback 1, section 1: the hub theme (product owner decision 7 Dec 2026), `design/target.html` | F-051 target, branch `sdd/F-051` | Covered | FR-030; Story 6 sc. 5; SC-010 | Building the theme and its components: F-051. Matrix and contacts settings screens: F-034, bound by the same rule |
| Spec feedback 1, section 2: Home "Open risks" card | F-051 "My work" Home | Covered (carried if F-051 is not on the base at rebase) | FR-031; Story 2 sc. 6; SC-011 | The Home and its card framework: F-051 |
| Moved-out note: highlights panel, related-list counts | `moved-out.md`, branch `sdd/F-051` | Covered | FR-008; Story 6 sc. 1, 4 | Saved-views place and quick-view drawer of the same family: not built here (spec feedback 1, section 3); F-021 |
| Moved-out note: risk matrix and the "rating" allow-list (first F-051 FR-005) | `moved-out.md`, branch `sdd/F-051` | Covered: "rating" only for a risk, never beside a person, organisation or relationship | FR-020, FR-022; Story 2 sc. 2; Story 5 sc. 3; SC-006 | Its chart-palette cell shading is replaced by the meaning colours (spec feedback 1, section 1) |
| Design reference section 5 (decisions 1, 2; header facts) | Design reference, draft 30 Nov 2026 | Covered | FR-008; Story 6 sc. 1 (Q5, accepted) | "Next review date": not added (Q5) |
| NFR-PERF-02, NFR-PERF-03 | Non-Functional Specification v1.5 | Covered in part | NFR-001 (targets; the pipeline measurement is a Proposal); Story 2 sc. 7; SC-007 | Load test and production monitoring: F-036 |
| NFR-PERF-01 | Non-Functional Specification v1.5 | Out of scope | - | Load at 200 users: F-036 |
| NFR-UX-01, 03, 04, 05, 06, 09, 10 | Non-Functional Specification v1.5 | Covered | NFR-002, FR-022, FR-024; Story 6 sc. 3, 6; Story 1 sc. 8 | Independent audit: F-036 |
| NFR-SEC-D03, NFR-SEC-D07 | Non-Functional Specification v1.5 | Covered | FR-002, NFR-003 | - |
| NFR-DAT-01 | Non-Functional Specification v1.5 | Covered in part | FR-007, FR-011, FR-021 | Retention itself: F-006, F-008 |
| NFR-DAT-06 | Non-Functional Specification v1.5 | Covered | FR-001; Story 1 sc. 5 | - |
| NFR-DAT-09 | Non-Functional Specification v1.5 | Out of scope | Edge case (owner leaves) | Reassignment: F-031 |
| NFR-DAT-10 | Non-Functional Specification v1.5 | Covered in part | FR-020 (keyword search on the register) | Search by meaning and across records: F-028 |
| NFR-RF-01 | Non-Functional Specification v1.5 | Covered | FR-019; SC-002 | Re-run at every release: F-036 |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Non-Functional Specification v1.5 | Covered | NFR-003, FR-025 | - |
| SIM 6.4 (risks) | Integration Simulation Specification v1.5 | Covered in part | FR-026 items 2 to 4 (Local pack) | Pilot and load data sets: F-036 (A-02) |
| SIM 3.2 | Integration Simulation Specification v1.5 | Covered | Integration touchpoints (CON-08 as the signed-in user) | - |
| SYN 9.2 | Synthetic Data Specification v1.3 | Out of scope | Cited in A-02 only | Pilot pack: not built by this feature (A-02) |
| SIM section 8 step 8, IT-14 | Integration Simulation Specification v1.5 | Covered in part | FR-010 to FR-013; FR-026 item 3 | Notification and dashboard parts: F-032, F-027; end to end: F-036 |
| SIM-CON-04, SIM-CON-08, SIM-MCK-05, SIM-MCK-15, SIM-MCK-16 | Integration Simulation Specification v1.5 | Covered | FR-005, FR-025 | - |
| SIM-DAT-01 to 03, SIM-DAT-06, SIM-DAT-08, SIM-DAT-10 | Integration Simulation Specification v1.5 | Covered | FR-026, FR-029; Story 7 | - |
| IT-30, IT-109, IT-115, IT-121 | Integration Simulation Specification v1.5 | Covered | FR-019, FR-024, FR-025; SC-002, SC-009 | Sandbox runs: a person |
| SYN 12.2 (FS-RSK row), SYN 9.4 (escalated risks), SYN 6.2 (B5, B7), SYN 12.1 step 8 | Synthetic Data Specification v1.3 | Covered | FR-026 items 2 to 4 | - |
| SYN 9.1, 9.6 | Synthetic Data Specification v1.3 | Covered | FR-026 item 3 (`RSK-CANARY`), FR-028 | - |
| SYN-PRN-04, SYN-PRN-07 | Synthetic Data Specification v1.3 | Covered | FR-027, FR-028 | - |
| SYN-KEY-01, 04, 06 | Synthetic Data Specification v1.3 | Covered | FR-027 | - |
| SYN-SEED-01 to 04; SYN-CHK-02, 04, 08, 11, 15, 16; SYN-TIM-01 | Synthetic Data Specification v1.3 | Covered | FR-026, FR-028, FR-029 | - |
| SYN-SAF-01, 06, 09, 10; SYN-GEN-03, 06 | Synthetic Data Specification v1.3 | Covered | FR-029 | Client clearance of names: F-036 (decision 5) |
| Constitution P10 | Constitution 1.4.0 | Covered | FR-025 | - |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Engager (SRIH Engager) | Views risks in scope; creates risks (create "own": they are the owner); updates risks they own; escalates and clears risks they own. **Source**: FS 2.2, FS-RSK-02; F-006 FR-004 | Their scopes and clearance |
| Relationship owner (SRIH Relationship Owner) | Views and creates risks in scope; updates as F-006 FR-004 allows; escalates and clears risks they own. **Source**: FS 2.2, FS-RSK-02 | Their scopes and clearance |
| S&E lead (SRIH S&E Lead) | Creates and updates all risks in scope; escalates and clears any risk they may open; soft deletes. **Source**: FS 2.2, FS-RSK-02 | All in scope |
| Data steward (SRIH Data Steward) | Creates and updates risks in scope; archives; may not escalate unless the owner. **Source**: FS 2.2, FS-RSK-02 | Their scopes and clearance |
| Approver, Executive (SRIH Approver, SRIH Executive) | View only, including the escalated list; escalation contacts are usually executives. **Source**: FS 2.2, FS 8.5 | Their scopes and clearance |
| Hub administrator | Changes the matrix, the escalation contacts and the category list (settings); no business records by default. **Source**: FS 2.2, FS-ADM-01; F-006 FR-006 | Configuration only |
| Compliance reviewer, UST support administrator | No business records in this feature (F-006 FR-006). **Source**: FS 2.2 | None |
| Escalation contact | A hub user named for a level; is named in an escalation event only for a risk they may open (Q2). **Source**: FS-RSK-03 | Their own scopes and clearance; the setting grants no access |
| Synthetic-data maintainer and tests | Rebuild the pack, seeds and answer key; play the cases. **Source**: SYN-SEED-01, SYN-KEY-06 | Synthetic data only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Risk: title, category, likelihood, consequence, rating, status, escalated, escalated on | general (F-005 schema) | Existing | No |
| Risk: description, actions | sensitive (F-005 schema) | Existing | May mention people; invented only |
| Risk: escalated to | general-personal in the F-005 schema; a level per FS 8.5 (A-03) | Existing; class to be confirmed at plan | No, if a level |
| Risk: owner (responsible person) | general-personal (F-005 common fields) | Existing | Hub user |
| Escalation: who flagged, who cleared, clearing note | To be classified at plan (DC-02); the note may be sensitive | New (A-04) | Hub users |
| Escalation event | general (title, rating, level, when); general-personal (who, recipients) | New | Hub users |
| Risk matrix, escalation contacts (settings) | general; contacts general-personal | New settings | Contacts: hub users |
| Link: person, risk, role | general-personal (F-005 schema) | Existing | Yes; invented people only |
| Risk answer-key entries | general; test-only | New | References invented people |

No opinion field (notes, sentiment, stakeholder views, relationship comment) is added or shown. The escalation event carries no sensitive field (FR-013). Every risk carries scope and sensitivity from creation (DC-01). (src: Data Classification and Privacy Standard v2.4.0; F-005 schemas)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | Hub to record store and back, as the signed-in user | Risks, links, categories, settings (matrix, contacts), escalation history and events: list, search, read, create, update, soft delete, archive | general, general-personal, sensitive | Catalogue release F; simulated only in this build |
| SYS-003 Microsoft Teams | CON-04 | Not used by this feature | Escalation notification: F-032 (Q1) | general | MVP; F-032 |
| SYS-002 Outlook mail | CON-02 | Not used by this feature | Escalation notification mail: F-032 (Q1); F-017 decided its connector sends nothing (F-017 Q4) | general | MVP; F-032 |
| SYS-008 Power BI | CON-10 | Not used by this feature | Executive dashboard: F-027 | general, sensitive | MVP; F-027 |

**Source**: integration-catalogue.yaml v2.7.0 (SYS-006 acts as the signed-in user; SYS-003 class `general` only). SIM 3.2 @ Integration Simulation Specification v1.5.

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-PERF-02, NFR-PERF-03 | Page load (3 s) and search (5 s) for 95% (NFR-001) |
| NFR-PERF-01 | Load at 200 users: F-036 |
| NFR-UX-01, 03, 04, 05, 06, 09, 10 | Accessible, plain-English screens and messages; matrix table twin |
| NFR-SEC-D03, NFR-SEC-D07 | Classification on every risk; synthetic test data |
| NFR-DAT-01, NFR-DAT-06 | Change history; validation |
| NFR-DAT-10 | Keyword search on the register |
| NFR-RF-01 | Ring fence on every new surface, including the escalation event |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Mocks with no tenant; mock credentials; evidence from real services |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Register table and matrix, risk page, escalated list, linked lists on person and organisation pages, the Home "Open risks" card, and the escalation event that feeds a notification. Ring-fencing and residency assessment (D14) before G3; each surface added to the ring-fencing test pack (FR-019) |
| Scores, ranks, profiles or records opinion about a person | Yes | The rating scores a risk, not a person, but a risk is linked to named stakeholders and its description may describe them. The privacy and automated-decision assessment (D12) confirms or rules out that this is profiling (REG-004 is To confirm) |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006/CON-08 only. The CON-08 connector specification and the records mock specification (D11) are updated for any operation this feature adds. CON-04 and CON-02 are not used (Q1) |
| Needs live use of a system the catalogue marks `not_approved` | No | SYS-006 is `baseline`; no live use (decision 2) |
| The web app would call a service directly, not through the backend-for-frontend | No | All calls go through the backend-for-frontend |
| Sends anything to a person or system outside the organisation | No | Escalation contacts are hub users; delivery is F-032, to hub users only (`features.yml` F-032) |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub or a mock. The coding agent writes the generator and its configuration, including invented risk titles, descriptions, actions, clearing notes and band names (FR-029, WVR-002). Assessment: an E09 check before G3 that the agent-written pack content is logged in the writing audit and screened |
| Adds a licence, service or usage charge | No | No new licence or service; risks are in the record store's tables (F-005). The cost model (D13) states this as zero, with the reason |
| Touches a regulatory obligation | Yes | Potential rows: REG-001 (ring fence on new surfaces), REG-003 (data about people), REG-004 (To confirm), REG-007 (escalation history as evidence; To confirm). The compliance owner decides applicability; this spec decides none |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption (Observed) | Existing parts from F-005, F-006, F-008, F-010, F-013, F-014 and F-048 are reused; the records seed has 18 placeholder risks (36 rows), none escalated | Tech lead | G3 |
| A-02 | Assumption | The Local pack holds the 25-risk, 3-escalated cases | Product owner | G2 |
| A-03 | Assumption | "Escalated to" is a level (ELT or Board); the plan reconciles the F-005 field type | Architect | G3 |
| A-04 | Assumption | Who flagged and the clearing note are held where users who may open the risk see them; the plan decides where | Architect | G3 |
| A-05 | Assumption | Risk-to-issue and risk-to-interaction connections need a way to be held; the plan decides | Architect | G3 |
| A-06 | Assumption | Release 2 automatic alerts and routing are not built | Product owner | G2 |
| A-07 | Assumption | The F-005 setting value can hold the matrix with each band's colour level; if not, a change request at G3 | Architect | G3 |
| P-01 | Proposal | The client supplies the risk matrix bands (names, colour levels and which cells each covers); add as an open item for the client; until then only the pack's synthetic matrix exists | Product owner | Before F-036 |
| Q1 to Q5 | Accepted (spec feedback 1, reviewer under DLG-001) | See Clarifications and `clarifications-pending.md` | Security lead may reopen Q2 | Closed |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Risk, risk owner, rating, rating band, colour level, escalation, escalation level, escalation contacts, escalation event | **Proposed for the glossary**; owner: glossary owner. Not in the approved glossary (it holds placeholders only); defined in this spec's Terms paragraph from FS 5.2, FS-RSK-01 to 03, FS 8.5 |
| Hub user, seeded user | Defined in the F-004 spec |
| Role, scope, sensitivity, responsible person | Defined in FS 2.2, FS-ACC-03, FS-ACC-04, FS-DM-08 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-023 brief, 2026-12-07 | Not a file |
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
| `specs/014-stakeholder-register-and-organisation/spec.md` | F-014 spec (merged) | `80f19385b670` |
| `specs/017-outlook-mail-and-calendar/spec.md` | F-017 spec (merged; Q4) | `75e5dc642c22` |
| `specs/006-access-model/spec.md` | F-006 spec (merged; FR-004, FR-006, FR-027, FR-029) | `96fd3dc3aafd` |
| `packages/canonical-model/schemas/risk.schema.json` | F-005 (read in this session) | `3369156efc30` |
| `data/synthetic/hub-records.ts` | Records seed generator (read in this session) | `8e4ee94962b2` |
| `data/synthetic/config/register-plan.json` | F-014 generator plan (read in this session) | `ec6f839ccce7` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd v2.7.0 | `b68c85187c06` |
| `specs/051-design-system-families-for/design/target.html` | F-051 theme target, branch `sdd/F-051` (read in this session) | `e8b004dd6bbc` |
| `specs/051-design-system-families-for/review/moved-out.md` | F-051 moved-out note, branch `sdd/F-051` (read in this session) | `7e50e984910d` |
| `specs/023-risk-and-escalation-register/review/spec-feedback-1.md` | Spec feedback 1, 7 Dec 2026 | `3b27da9477b1` |
| `specs/023-risk-and-escalation-register/review/spec-feedback-2.md` | Spec feedback 2, 7 Dec 2026 | `c733696eac4c` |
| `specs/051-design-system-families-for/spec.md` | First F-051 spec at commit `e90b42d`, FR-005 (read in this session) | `e8e1218eda3d` |
| `packages/canonical-model/schemas/setting.schema.json` | F-005 (read in this session) | `ee881480877d` |
| `packages/design-tokens/tokens.ts` | F-050 (read in this session) | `a601766fd4d1` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |

## Gate status

G2: not approved (filled only by the approval record)
