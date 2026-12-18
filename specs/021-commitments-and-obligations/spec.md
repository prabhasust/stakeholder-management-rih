# Feature Specification: Commitments and obligations

**Feature Branch**: `sdd/F-021`

**Created**: 2026-12-08

**Status**: Approved at G2 (9 Dec 2026, `governance/approvals/021-commitments-and-obligations/G2.yaml`) with five conditions, applied at the plan stage as SCH-01 to SCH-06 (`checklists/spec-changes.md`). The five defaults Q1 to Q5 were confirmed at G2 (condition 4) and are marked `(confirmed at G2)`.

**Input**: User description: "Feature F-021 - Commitments and obligations. Create the feature with --number 21 --short-name commitments-and-obligations. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.6. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated"

## Clarifications

### Session 2026-12-08 (specify, no person available)

Five questions were raised (`clarifications-pending.md`). Each has options and a recommended default. The default was applied under `prompts/clarify-headless.md` step 3. The product owner confirmed all five at G2 (9 Dec 2026, condition 4), with P-05 and the rule that Cancelled commitments are on no board column; each is now marked `(confirmed at G2)`.

- Q1: Does this feature send the commitment reminders in Teams and email (FS-COM-03, FS-NOT-01), or does it decide which reminders are due and leave the scheduled sending to the notifications feature (F-032)? → **Default B** (confirmed at G2): this feature holds the reminder rule and answers "which reminders are due on a given date, and to whom"; F-032 adds the scheduled job, delivers in Teams and email, applies mute settings and proves IT-12 end to end. This is the split F-012 already set ("reminders and notifications F-032") and F-023 used for escalation. Applied in FR-013 to FR-016, Story 4, Scope coverage.
- Q2: FS-COM-01's acceptance says "All fields required except closure note". Which fields does that mean? → **Default A** (confirmed at G2): the fields FS-COM-01 names (owner, due date, status, made by) and the title are required; description, consulted, informed, source interaction and closure note may be empty. Applied in FR-001, Story 1 sc. 1 and 5.
- Q3: What statuses does a commitment have, is "Overdue" a status, and what does "Cancelled" need? → **Default A** (confirmed at G2): a commitment is Open, In progress, Done or Cancelled (FS 8.4). Overdue is worked out from the due date, never stored. Done needs a closure note (FS-COM-04); Cancelled needs a reason, kept in the closure note (FS 8.4); a closed commitment may be reopened by a user who may update it, and its earlier note stays in the history. The pack items stored today with the word "overdue" are regenerated as Open or In progress with the same past due date. Applied in FR-007 to FR-010, FR-012, FR-033, Story 3.
- Q4: The first F-051 spec moved its work-record family and board view to F-021 (`moved-out.md`), but the F-021 brief does not mention them. How much does this feature take on? → **Default A** (confirmed at G2): this feature builds the board view (FS-COM-05, S8) and uses on its own screens the parts its requirements need: header highlights, related-list counts and the pinned "Overdue" and "Due soon" groups. The saved-views menu stays unshown until F-027 fills it (FS-RPT-06). The quick-view drawer and inline table editing are not built; they stay with the roadmap owner (OI-F051-02). On Home, this feature fills "Due soon", the hero's commitment count and the "Check commitments" tile only. Applied in FR-019 to FR-022, FR-026, FR-030, Scope coverage.
- Q5: Who may be named as consulted or informed, and what does naming them do? → **Default A** (confirmed at G2): any hub user who may open the commitment may be named. A person who is not a hub user, or a user who may not open the commitment, is refused with a plain-English message. Naming gives no access. Consulted users get no reminder (FS-NOT-01 lists none); informed users get the overdue reminders. Applied in FR-005, FR-006, FR-014, Story 2.

## User Scenarios & Testing

Terms: a **commitment** is a promise made between the client and a stakeholder, held in the hub (FS 5.2 `srih_commitment`, "Promise made"). **Made by** says which side made it: Client or Stakeholder (FS-COM-01). The **owner** is the commitment's responsible person, the user who must see it done (FS-DM-08: "'Owner' in this document means the responsible person"; FS-COM-02 "responsible"). **Consulted** and **informed** users are hub users named on the commitment (FS-COM-02). A commitment is **open** when its status is Open or In progress, and **closed** when it is Done or Cancelled (FS 8.4; Q3). **Today** is the current date in Canberra time (FS 9.6). An open commitment is **overdue** when its due date is before today (FS 8.4: "past its due date and not Done"; Q3). It is **due soon** when its due date is today or up to 7 days after today, both ends included (F-050 FR-035 and A-03: the first reminder of FS 5.4). A **reminder** is one message the reminder schedule (FS 5.4) calls for on one date, for one commitment and one recipient (Q1). A record a user **may open** is one the access model (F-006) returns to that user. **Hub user**, **seeded user** and **answer key** are as defined in the F-004 and F-048 specs. (src: FS 5.2, FS-DM-08, FS-COM-01, FS-COM-02, FS 8.4, FS 5.4, FS 9.6 @ Functional Specification v1.5)

### User Story 1 - Record a commitment (Priority: P1)

After a meeting or a call, an engager records the promise that was made: what it is, who made it, who owns it and when it is due. They can start it from the interaction, so it opens already linked to that meeting and its people.

**Source**: FS-COM-01, FS-INT-03, FS 5.2 (`srih_commitment`), FS 9.4 S8 @ Functional Specification v1.5; BI-01 ("what has been promised") @ Business intent 1.0.

**Why this priority**: Commitments are one of the things the hub exists to hold; reminders, the board, Home, the accountability view, dashboards and briefings all read them. The pilot measure is that 100% of commitments have an owner and a due date. **Source**: FS 11 ("Commitments: 100% have an owner and a due date"), FS 12 (BR-11) @ Functional Specification v1.5; SIM section 8 step 6 @ Integration Simulation Specification v1.5.

**Independent Test**: **Proposal** — As each seeded user of the answer key, create the answer key's commitment inputs, from the commitments page and from an interaction, then compare each saved commitment, each refusal and each link with the answer key.

**Acceptance Scenarios**:

1. **Given** a user whose role allows create, **When** they save a commitment with title, made by (Client or Stakeholder), owner, due date and status, **Then** it is saved with a scope they belong to and a sensitivity level they are cleared for, and it is listed on the commitments page. **Source**: FS-COM-01, FS 2.2 @ Functional Specification v1.5; NFR-SEC-D03 @ Non-Functional Specification v1.5; Q2 (confirmed at G2).
2. **Given** an interaction page the user may open, **When** they choose "Add commitment", **Then** the new commitment form opens with the interaction as its source and each person of the interaction linked with the role they held there; the user may remove a person before saving. **Source**: FS-INT-03 and its acceptance ("New commitment opens pre-linked to the interaction and its people") @ Functional Specification v1.5; F-016 FR-025.
3. **Given** the commitments page, a person's page or an interaction's timeline, **When** the user's role allows create, **Then** "New commitment" is offered; **and when** it does not (for example SRIH Executive), **Then** it is absent, not disabled. **Source**: FS 2.2, FS-ACC-01 @ Functional Specification v1.5; F-016 FR-025; design reference section 1.3.
4. **Given** a user whose role does not allow create or update for the commitment, **When** they try by any route, **Then** the hub refuses with a plain-English message and changes nothing. **Source**: FS 2.2, FS-ACC-01, FS-ACC-02 @ Functional Specification v1.5; F-006 FR-004.
5. **Given** an empty title, owner, due date, made by or status, a title over 200 characters, a due date that is not a date, or a made-by value other than Client or Stakeholder, **When** the user saves, **Then** the hub refuses with a message naming the field and saves nothing; **and given** an empty description, consulted, informed and source interaction, **Then** the commitment saves. **Source**: FS-COM-01 acceptance @ Functional Specification v1.5; NFR-DAT-06, NFR-UX-10 @ Non-Functional Specification v1.5; `commitment.schema.json` (title at most 200 characters); Q2 (confirmed at G2).
6. **Given** a save the hub receives twice (a retry), **When** both arrive, **Then** one commitment exists; **and given** a save based on a commitment another user changed since it was read, **Then** it is refused as a conflict and the other change is kept. **Source**: SIM-MCK-05 ("duplicate"), SIM-CON-04 ("conflict") @ Integration Simulation Specification v1.5; F-014 FR-010.
7. **Given** the records mock set to down, slow (10-second delay), throttled (HTTP 429) or bad data, **When** the user saves a commitment, **Then** they are told in plain English that the hub is busy or the save did not complete and what to do next, and no change is lost. **Source**: NFR-UX-10, NFR-AVL-12 @ Non-Functional Specification v1.5; IT-121, SIM-MCK-05 @ Integration Simulation Specification v1.5.

---

### User Story 2 - Say who is responsible, consulted and informed (Priority: P1)

Every commitment has one owner who must see it done. People who need a say are named as consulted, and people who need to know are named as informed, so the right people hear when it slips.

**Source**: FS-COM-02, FS-NOT-01, FS-DM-08 @ Functional Specification v1.5.

**Why this priority**: A commitment without a clear owner is the failure the hub is meant to stop; the reminders depend on the owner and informed users. **Source**: FS 11, FS-COM-02, FS-NOT-01 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — As each seeded user, name the answer key's owners, consulted and informed users on its commitments, including those that must be refused, and compare the saved names, the refusals and the change history with the answer key.

**Acceptance Scenarios**:

1. **Given** a user who may update a commitment, **When** they name another hub user as its owner, **Then** that user becomes the responsible person, the "own" rights move with it, and the change history records who changed it, when, and the earlier and new owner. **Source**: FS-DM-08, FS 2.2 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5; F-006 FR-004.
2. **Given** a proposed owner who may not open the commitment, or who holds no update right (a user holding only SRIH Executive or SRIH Approver), **When** the user saves, **Then** the hub refuses with a plain-English message that says who can be an owner, and the earlier owner is kept. **Source**: FS-ACC-03, FS-ACC-04, FS 2.2 @ Functional Specification v1.5; F-014 FR-015 and F-023 FR-007 (the same rule for stakeholders and risks); **Proposal**.
3. **Given** a user who may update a commitment, **When** they name hub users as consulted or informed, **Then** the names are saved and shown on the commitment page to every user who may open it. **Source**: FS-COM-02 @ Functional Specification v1.5; Q5 (confirmed at G2).
4. **Given** a proposed consulted or informed name that is not a hub user, or a hub user who may not open the commitment, **When** the user saves, **Then** the hub refuses with the same plain-English message for both, which says who can be named and does not say whether the person exists, and nothing is saved. **Source**: FS-ACC-03, FS-ACC-04, D20 @ Functional Specification v1.5; NFR-INT-13 @ Non-Functional Specification v1.5; Q5 (confirmed at G2).
5. **Given** a hub user named as consulted or informed, **When** they had no access to the commitment before, **Then** they still have none: naming gives no access. **Source**: FS-ACC-03, FS-ACC-04, FS-SOC-02 ("grants no access", the same rule for following) @ Functional Specification v1.5; Q5 (confirmed at G2).
6. **Given** a consulted or informed user who later loses access to the commitment (moved scope or clearance), **When** a reminder or the commitment page is next worked out, **Then** that user is not a recipient and is not shown by name to anyone who may not see them; their name stays in the change history. **Source**: FS-ACC-03, FS-ACC-04, FS-ACC-09 @ Functional Specification v1.5; DC-05 @ Data Classification and Privacy Standard v2.4.0; **Proposal**.

---

### User Story 3 - Move a commitment through its life and close it with a note (Priority: P1)

The owner marks a commitment In progress when work starts and Done when it is delivered, writing what was done. If it no longer applies it is Cancelled, with the reason. Nothing closes silently.

**Source**: FS-COM-04, FS 8.4, BRU-07 @ Functional Specification v1.5.

**Why this priority**: The closure note is the record that the promise was kept; without it the history cannot be trusted. **Source**: FS-COM-04, BRU-07 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — As each seeded user, move the answer key's commitments through every status change, with and without a note, and compare the result, the refusals and the history with the answer key.

**Acceptance Scenarios**:

1. **Given** a new commitment, **When** it is saved, **Then** its status is Open unless the user chose In progress. **Source**: FS 8.4 ("Open → In progress → Done") @ Functional Specification v1.5; Q3 (confirmed at G2).
2. **Given** an open commitment, **When** a user who may update it sets the status to Done with a closure note, **Then** it is Done, the note and who closed it and when are kept, and it leaves the default list view; **and when** they set Done without a note, **Then** the hub refuses with a message asking for the closure note and the status does not change. **Source**: FS-COM-04 and its acceptance ("Status cannot change to Done without a note"), BRU-07 @ Functional Specification v1.5.
3. **Given** an open commitment, **When** a user who may update it sets it to Cancelled, **Then** the hub requires a reason; with one, it is Cancelled and the reason is kept as its closure note; without one, it is refused. **Source**: FS 8.4 ("Cancelled (reason required)") @ Functional Specification v1.5; Q3 (confirmed at G2).
4. **Given** a Done or Cancelled commitment, **When** a user who may update it sets it back to Open or In progress, **Then** it reopens, the earlier closure note and who closed it stay in the change history, and the closure note field is empty for the next close. **Source**: Q3 (confirmed at G2); NFR-DAT-01 @ Non-Functional Specification v1.5; **Proposal**.
5. **Given** a status value other than Open, In progress, Done or Cancelled, including "Overdue", **When** a user saves it, **Then** the hub refuses with a message naming the field. **Source**: FS 8.4 @ Functional Specification v1.5; NFR-DAT-06 @ Non-Functional Specification v1.5; Q3 (confirmed at G2).
6. **Given** any role, **When** a user tries to delete a commitment, **Then** the hub refuses unless the role's delete right allows it: a user holding SRIH S&E Lead may soft delete and a user holding SRIH Data Steward may archive a commitment in their scope; either keeps its links and history, leaves every list, board, count, Home card and reminder, and can be restored by the same role; nobody can delete it outright. **Source**: FS 2.2, BRU-10 @ Functional Specification v1.5; F-006 FR-004; F-016 FR-035 (the same rule for interactions, decided at F-016 spec feedback 1).
7. **Given** a commitment, **When** it or its links are created, changed (including its due date, owner, consulted, informed and status), soft deleted, archived or restored, **Then** the change history records each change with who and when; **and given** a restricted commitment, **When** a user opens it, **Then** the read is logged with user, time and record. **Source**: FS-ACC-08 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5.

---

### User Story 4 - See what is overdue and get reminded before it is (Priority: P1)

An owner is reminded a week before, a day before and on the day a commitment is due, and every week after while it is still open. Overdue commitments stand out in red, with an icon and the word "Overdue", wherever they appear.

**Source**: FS-COM-03, FS 5.4 ("Commitment reminder: 7 days before, 1 day before, on the day, then weekly while overdue"), FS-NOT-01, FS 8.4 @ Functional Specification v1.5; IT-12 @ Integration Simulation Specification v1.5.

**Why this priority**: A promise to government that slips without anyone noticing is the risk this module exists to remove. It is showcase step 6 ("Commitment with owner, due date, reminder"). **Source**: FS-COM-03 @ Functional Specification v1.5; SIM section 8 step 6 @ Integration Simulation Specification v1.5; SYN 6.1 beat A6 ("Overdue commitment; reminders") @ Synthetic Data Specification v1.3.

**Independent Test**: **Proposal** — With the clock set to each date of the answer key's reminder window, ask which reminders are due and compare the commitments, the reminder kinds and the recipients with the answer key; open each view and check which commitments show as overdue.

**Acceptance Scenarios**:

1. **Given** an open commitment due on date D, **When** the reminders due on D−7, D−1 and D are asked for, **Then** each date has one reminder for the commitment, to its owner, saying which reminder it is ("due in 7 days", "due tomorrow", "due today"). **Source**: FS-COM-03, FS 5.4, FS-NOT-01 ("Owner") @ Functional Specification v1.5; IT-12 @ Integration Simulation Specification v1.5; Q1 (confirmed at G2).
2. **Given** the same commitment still open after D, **When** the reminders due on D+7, D+14 and every 7 days after are asked for, **Then** each date has one overdue reminder, to the owner and to each informed user; consulted users get none; no reminder is due on any other date. **Source**: FS 5.4 ("then weekly while overdue"), FS-NOT-01 ("Owner; informed users when overdue") @ Functional Specification v1.5; Q1, Q5 (confirmed at G2); **Proposal**: "weekly" counts from the on-the-day reminder.
3. **Given** a commitment that is Done or Cancelled, soft deleted or archived, **When** reminders are asked for on any date, **Then** none is due for it. **Source**: FS 5.4 ("while overdue"), FS 8.4 @ Functional Specification v1.5.
4. **Given** a recipient who may not open the commitment on the reminder date, **When** reminders are asked for, **Then** that user is not a recipient and nothing about the commitment reaches them. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; DC-05 @ Data Classification and Privacy Standard v2.4.0.
5. **Given** a reminder, **When** it is read, **Then** it holds the commitment's reference, title, due date, the reminder kind and the recipients, and nothing else: no description, closure note, linked people or stakeholder names. **Source**: SYS-003 `data_classes: general` @ integration-catalogue.yaml v2.7.0; DC-05, DC-08 @ Data Classification and Privacy Standard v2.4.0; **Proposal** (least data).
6. **Given** the same date asked for twice, **When** the reminders are compared, **Then** both answers are identical, so the scheduled job can repeat a run without sending a reminder twice. **Source**: NFR-INT-03, NFR-AVL-11 @ Non-Functional Specification v1.5; SIM-MCK-05 ("duplicate") @ Integration Simulation Specification v1.5; **Proposal**.
7. **Given** the hub administrator changes the reminder schedule setting, **When** reminders are next asked for, **Then** they follow the new schedule with no code release; **and when** any other user tries to change it, **Then** the hub refuses. **Source**: FS 5.4 (a Setting), FS-ADM-01 ("notification defaults") @ Functional Specification v1.5; F-006 FR-006.
8. **Given** an open commitment whose due date is before today, **When** it is shown in the list, the board, the commitment page, a person's or organisation's commitments list, a timeline entry or the Home "Due soon" card, **Then** it carries the overdue colour, the overdue icon and the word "Overdue", never colour alone; **and given** one due today, **Then** it is due soon, not overdue. **Source**: FS-COM-03 acceptance ("overdue items show red in all views"), FS 8.4, FS 9.2 (`color.alert.overdue`: "Red, with icon"), FS 9.5 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5.
9. **Given** a commitment's due date is moved, **When** reminders are next asked for, **Then** they follow the new date, and a reminder date already passed is not made up. **Source**: FS 5.4 @ Functional Specification v1.5; SYN 6.1 beat A6 ("slips") @ Synthetic Data Specification v1.3; **Proposal**.
10. **Given** the background service asking as its service identity, **When** it asks for the reminders due on a date, **Then** it receives the answer of scenarios 1 to 6 for every commitment, and nothing is sent by this feature; **and given** the reminder schedule setting cannot be read, **Then** no reminder is due, UST support is alerted, and no user sees an error. **Source**: D18, D19, D20 @ Functional Specification v1.5; NFR-AVL-11, NFR-INT-13 @ Non-Functional Specification v1.5; F-012 spec; Q1 (confirmed at G2); **Proposal** for the unreadable setting.
11. **Given** a commitment whose sensitivity is above general (Sensitive or Ministerial – restricted), **When** a reminder is due for it, **Then** the reminder carries only the commitment's reference and a link to it in the hub, never its kind, number of days, title, due date or description; **and given** any reminder, **Then** its recipients are carried only as hub user references, with no name or email. **Source**: G2 approval condition 1 (9 Dec 2026); SYS-003 `data_classes: general` @ integration-catalogue.yaml v2.7.0; DC-05, DC-08 @ Data Classification and Privacy Standard v2.4.0.

---

### User Story 5 - Work the commitments as a list and as a board (Priority: P1)

A user opens Commitments and sees every commitment they may open, overdue and due soon first. They filter by owner, status, made by, due date or the role a stakeholder played, or switch to a board with the columns Open, In progress, Overdue and Done and move cards between them.

**Source**: FS-COM-05, FS 9.4 S8, FS-ROL-01, FS-DM-05 @ Functional Specification v1.5; `features.yml` F-051 entry ("Board views (commitments: Open, In progress, Overdue, Done; S8)").

**Why this priority**: The list and board are screen S8; without them a commitment can be recorded but not managed. **Source**: FS 9.4 S8, FS-COM-05 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — As each seeded user, open the list and the board, apply each filter of the answer key, move the answer key's cards, and compare rows, columns, counts and results with the answer key.

**Acceptance Scenarios**:

1. **Given** a seeded user, **When** they open Commitments, **Then** the list holds exactly the open commitments the answer key expects for that user, each with title, made by, owner, due date and status pill; overdue commitments come first under the heading "Overdue", then due-soon commitments under "Due soon", then the rest in the chosen sort, each pinned group in due-date order. **Source**: FS 9.4 S8, FS-COM-03 @ Functional Specification v1.5; F-050 FR-035; first F-051 spec FR-007 (`moved-out.md`).
2. **Given** a commitment due exactly 7 days after today and one due 8 days after, **When** the list is shown, **Then** the first is under "Due soon" and the second is not. **Source**: F-050 FR-035 and A-03; first F-051 spec Story 1 sc. 11.
3. **Given** the list, **When** the user switches to the board, **Then** it has the columns Open, In progress, Overdue and Done: an overdue commitment is in Overdue whatever its stored status, other open commitments are in Open or In progress by status, and Done holds Done commitments; Cancelled commitments are on no column; each card shows title, owner's initials avatar and name, due date and status pill; "Show as table" shows the same commitments in the same order. **Source**: FS-COM-05, FS 9.4 S8 @ Functional Specification v1.5; first F-051 spec FR-004; F-050 "board column rule"; Q3, Q4 (confirmed at G2).
4. **Given** a user who may update a commitment, **When** they move its card to Open, In progress or Done, by pointer or by the keyboard "Move to…" menu, **Then** its status changes; a move to Done asks for the closure note first and saves nothing without it; Overdue is never a move target, and an overdue card moved to In progress stays in Overdue with an "In progress" pill. **Source**: FS-COM-05 acceptance ("Drag between columns updates status for users with edit rights"), FS-COM-04 @ Functional Specification v1.5; NFR-UX-05 @ Non-Functional Specification v1.5; first F-051 spec FR-004; Q3 (confirmed at G2); **Proposal** for the Overdue column.
5. **Given** a user who may not update a commitment, **When** the board is shown, **Then** no move is offered for its card; **and given** a move sent without the control, **Then** the hub refuses it and nothing changes. **Source**: FS-COM-05, FS-ACC-02 @ Functional Specification v1.5; first F-051 spec Story 1 sc. 7.
6. **Given** a board column holding more cards than one page, **When** it is shown, **Then** it shows the first page and a link "Show all <n> in the table" that opens the table filtered to that column, with n counted only over commitments the user may open. **Source**: first F-051 spec FR-004 and its Q5 (accepted at F-051 G2, 7 Dec 2026, moved to F-021).
7. **Given** the list or board, **When** the user filters by "has role Regulator", **Then** only commitments with at least one link holding the Regulator role are shown; the same works for every stakeholder role and client role; a link the user may not open never makes a commitment match. **Source**: FS-ROL-01 and its acceptance, FS-DM-05 @ Functional Specification v1.5.
8. **Given** the list or board, **When** the user filters by owner, status (including closed ones), overdue, due soon, made by or due date range, or searches by a word in the title, **Then** only matching commitments the user may open are shown. **Source**: FS 9.4 S8 @ Functional Specification v1.5; NFR-DAT-10 (keyword) @ Non-Functional Specification v1.5; **Proposal** for the filter list.
9. **Given** a seeded user of the Network scope, **When** they search for a word that appears only in a Retail-facing commitment, open it by a direct link, or look at any count, column or pinned group, **Then** nothing is found, the link returns no commitment content, and no count includes it. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; IT-30 @ Integration Simulation Specification v1.5; F-006 FR-029.
10. **Given** the Local pack in simulated mode, **When** the pipeline test loads the list, board and commitment pages and searches the list, **Then** at least 95% of page loads complete within 3 seconds and at least 95% of searches within 5 seconds. **Source**: NFR-PERF-02, NFR-PERF-03 @ Non-Functional Specification v1.5; NFR-001 (**Proposal** for the measurement).
11. **Given** the list or the board in this build, **When** it is shown, **Then** no saved-views menu, no quick-view drawer and no inline cell editing is offered; opening a commitment opens its page. **Source**: FS-RPT-06 @ Functional Specification v1.5; first F-051 spec FR-003; Q4 (confirmed at G2).

---

### User Story 6 - Open one commitment, and see commitments where people and meetings are (Priority: P2)

A user opens a commitment and sees one page: a header with its due date, status, owner and the stakeholder it was made to, then its details, people, source interaction and history. The same commitment shows on the page of each person it is linked to and on the timeline.

**Source**: FS 9.4 S4, S8, FS-REG-09, FS-INT-04, FS-DM-01, FS-DM-04 @ Functional Specification v1.5; design reference sections 1.2, 1.3, 4 ("Timeline content: F-016 Interaction history, F-021 Commitments") and 5 (header facts).

**Why this priority**: People look for promises from the stakeholder's page and the meeting they came from as often as from the list. **Source**: FS-REG-09 ("open commitments") @ Functional Specification v1.5.

**Independent Test**: **Proposal** — Open each commitment of the answer key, and each linked person's and organisation's page and timeline, as each seeded user, and compare headers, sections, lists, counts and entries with the answer key.

**Acceptance Scenarios**:

1. **Given** a commitment the user may open, **When** they open it, **Then** the header is the work-record highlights panel with four facts — due date, status (as a pill), owner, and the stakeholder it was made to — one primary action, and the sensitivity badge on a restricted commitment. **Source**: design reference section 5 (decisions 1 and 2; "Commitment: Due date, Status, Owner, Stakeholder it was made to"); FS 9.3, FS 9.5 @ Functional Specification v1.5; first F-051 spec FR-001; Q4 (confirmed at G2).
2. **Given** a commitment linked to external people, **When** the fourth fact is shown, **Then** it names the first linked external person the user may open (by link date) and "and <n> more" for the others the user may open; **and given** linked external people none of whom the user may open, **Then** it shows "Hidden" with a lock icon; **and given** no linked external person, **Then** it shows "None recorded". **Source**: design reference section 5; first F-051 spec Story 1 sc. 2 ("the stakeholder a commitment was made to, where the user may not open that person ... shows as 'Hidden'"); FS 9.5 (empty state) @ Functional Specification v1.5; A-05; **Proposal** for which person is named.
3. **Given** the commitment page, **When** it is shown, **Then** it has sections for details (title, made by, description, due date, status, closure note), people (owner, consulted, informed, and linked people with their roles), the source interaction, and the change history of due date, owner and status; each related list heading states the number of its records the user may open, and no other number. **Source**: FS 5.2 (`srih_commitment`), FS-COM-02 @ Functional Specification v1.5; first F-051 spec FR-002.
4. **Given** a commitment and a person the user may open, **When** the user links the person with a role, **Then** the link holds exactly one role whose side matches the person's type; a role of the wrong side, or a retired role, is refused; a retired role on an existing link still shows. **Source**: FS-DM-01, FS-DM-04, FS-ADM-02, BRU-09 @ Functional Specification v1.5.
5. **Given** a commitment linked to a person, **When** a user who may open both opens the person's page, **Then** the commitment is in its commitments list with title, status and due date, overdue ones show "Overdue", and an "open" filter shows only Open and In progress commitments; the same holds on the page of that person's organisation; and the page's "Next steps" quick link and "Commitments" tab are shown and open those open commitments. **Source**: FS-REG-09 ("open commitments") @ Functional Specification v1.5; F-014 FR-003, FR-004 ("Which values count as 'open' is defined by F-021 to F-024"); F-050 FR-055, FR-059; Q3 (confirmed at G2).
6. **Given** a person's or organisation's timeline, **When** it is shown, **Then** each open commitment linked to its people that the user may open is an entry under "Upcoming and overdue" (overdue first, oldest due date first, then upcoming, soonest first), and each Done commitment is under "History" by its close date; each entry has the commitment icon, title, due date, people and status pill. **Source**: FS-INT-04, FS 9.4 S7 @ Functional Specification v1.5; design reference sections 1.3, 4; F-016 FR-001, FR-003.
7. **Given** a link to a person, an interaction or a user the viewer may not open, or a source interaction that is soft deleted or archived, **When** the commitment page is shown, **Then** the commitment opens and that link or source is not shown, named or counted; **and given** a user who tries to link a commitment to a record they may not open, **Then** the hub refuses with the same message it gives for a record that does not exist. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-006 FR-029; F-023 FR-019 (the same rule).
8. **Given** the commitment page, the list, the board and the person page lists, **When** dates, status, overdue and sensitivity are shown, **Then** dates read like "27 Nov 2026" in Canberra time, each status, overdue and sensitivity has an icon and a word, and the word "scope" appears nowhere. **Source**: FS 9.5, FS 9.6 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5.
9. **Given** every screen this feature adds, **When** it is checked by an automated accessibility test, a keyboard walk-through and at each width of FS 9.7 (1200 px and over; 768 to 1199 px; under 768 px), **Then** no WCAG 2.1 AA failure is found, text contrast is at least 4.5:1 (3:1 for large text and interface parts), every function including a board move works by keyboard with visible focus, and forms are in one column under 768 px. **Source**: NFR-002; NFR-UX-01, 03, 05, 06 @ Non-Functional Specification v1.5; FS 9.7 @ Functional Specification v1.5.
10. **Given** any F-021 screen (list, board, commitment page, commitment form, close and cancel dialogs, and the Home card of Story 7), **When** it is shown, **Then** it matches the one hub theme on the base (F-051, F-052), and a commitment card or list item carries the commitment type strip with an icon and the word "Commitment". **Source**: product owner decision 7 Dec 2026 (one theme; F-023 spec feedback 1, section 1); F-051 FR-051 ("Type strips"); F-052 brief.

---

### User Story 7 - See my commitments on Home (Priority: P2)

On Home, an engager sees how many of their commitments are due this week and a "Due soon" card with their overdue and due-soon commitments, and the "Check commitments" tile takes them to the list.

**Source**: FS 9.4 S1 ("2 commitments due this week"; tiles "Check commitments"; card row "Due soon") @ Functional Specification v1.5; F-051 FR-040, FR-055, A-06; ADR-F051-01.

**Why this priority**: Home is where an owner notices a slipping promise without searching. **Source**: FS 9.4 S1 @ Functional Specification v1.5; SYN 9.4 ("Commitments due this week: 6, of which 2 overdue") @ Synthetic Data Specification v1.3.

**Independent Test**: **Proposal** — As each seeded user, open Home at T and compare the hero count, the "Due soon" card and the tile with the answer key.

**Acceptance Scenarios**:

1. **Given** a seeded user who owns open commitments due in the week that holds today (Monday to Sunday, Canberra time), **When** Home is shown, **Then** the hero line states that number ("2 commitments due this week"), counting overdue ones of that week too; **and given** none, **Then** the hero line has no commitment part. **Source**: FS 9.4 S1 @ Functional Specification v1.5; F-051 A-06; SYN 9.4 @ Synthetic Data Specification v1.3; **Proposal** for "this week".
2. **Given** a seeded user, **When** Home is shown, **Then** the "Due soon" card lists the open commitments they own that are overdue or due soon, overdue first, each with title, due date and status, the overdue ones with the overdue icon and word, and links to the commitments list; **and given** none, **Then** the card shows its empty state with no count. **Source**: FS 9.4 S1, FS-COM-03 @ Functional Specification v1.5; F-051 FR-041, FR-055; ADR-F051-01; Q4 (confirmed at G2).
3. **Given** a user whose role may open the commitments page, **When** Home is shown, **Then** the "Check commitments" tile is shown and opens it; **and given** a role that may not, **Then** the tile is absent. **Source**: FS 9.4 S1 @ Functional Specification v1.5; F-051 FR-040.
4. **Given** a user who owns a commitment they can no longer open, or commitments in a scope they do not belong to, **When** Home is shown, **Then** neither the count nor the card includes or hints at them. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-006 FR-029.

---

### User Story 8 - Every case can be tested from the synthetic data pack (Priority: P1)

Every scenario above runs on data the pack generator produces, with a known right answer, and the same data seeds the records mock.

**Source**: F-021 brief; SYN-PRN-04, SYN-KEY-01, SYN-KEY-06, SYN-SEED-01, SYN 12.2 (FS-COM row) @ Synthetic Data Specification v1.3; SIM-DAT-10 @ Integration Simulation Specification v1.5.

**Why this priority**: No test data is written by hand; without the pack cases no other story can be tested. **Source**: F-021 brief; NFR-SEC-D07 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — Build the pack twice from the same configuration, compare, run the pack checks, and confirm every case of FR-032 has an answer-key entry.

**Acceptance Scenarios**:

1. **Given** the extended generator, **When** the pack is built, **Then** it holds every case listed in FR-032, each with an answer-key entry written before the item, and the counts FR-032 states. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.
2. **Given** two builds from the same configuration, **When** compared, **Then** they are identical, and the records seed matches the pack's items and counts. **Source**: SYN-PRN-07, SYN-CHK-15, SYN-CHK-16 @ Synthetic Data Specification v1.3.
3. **Given** the extended pack, **When** the automated checks run, **Then** every person is invented, every email uses the two simulation domains, no barred identifier appears, every item is marked as simulated data, the Local pack counts still reconcile within 5%, and any content the coding agent wrote is in the writing audit, screened, with each generation logged. **Source**: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-CHK-02, SYN-CHK-08, SYN-CHK-11 @ Synthetic Data Specification v1.3.
4. **Given** the records mock seeded from the extended pack, **When** the contract tests and the five fault tests run in simulated mode through the one start command, **Then** every record-store operation this feature adds passes, and the access probe finds no record outside the test user's scope on any route it adds, with no tenant and no internet. **Source**: SIM-CON-08, SIM-MCK-05, SIM-MCK-16, IT-109 @ Integration Simulation Specification v1.5; constitution 1.6.0 P10.

---

### Edge Cases

- A commitment is saved with a due date already in the past: it is saved and shows as overdue at once; the next reminder is the next weekly overdue date, and no earlier reminder is made up (FR-014; **Proposal**).
- A commitment is created 3 days before its due date: the 7-day reminder has passed and is not sent; the 1-day and on-the-day reminders are due (FR-014; **Proposal**).
- The owner is also named as informed: on an overdue date the owner gets one reminder, not two (FR-014; **Proposal**).
- A commitment's owner leaves the client: it keeps its owner until changed (F-009); reassignment is F-031 (NFR-DAT-09). The owner gets no reminder while they may not open it (FR-015).
- The reminder schedule setting is empty or cannot be read: no reminder is due, and the problem is reported to UST support, not to users (FR-016; NFR-AVL-11; **Proposal**).
- A commitment is moved on the board by two users at once: one succeeds; the other is told the commitment changed and sees its current column (FR-004).
- The source interaction is soft deleted, archived or one the user may not open: the commitment still opens; the source is not shown or named (FR-028).
- A stakeholder-made commitment (made by Stakeholder) has an internal owner: the owner is the user who follows it up; the header's fourth fact names the stakeholder who made it (FR-024).
- A user opens a closed, soft-deleted or archived commitment by direct link: it opens with its status in words if they may open it; otherwise nothing is returned (FR-027).
- A commitment's sensitivity is raised: users no longer cleared stop seeing it at once, in every list, count, Home card and reminder (FS-ACC-04).
- The records mock is down, slow, throttled, returns bad data or a duplicate: the user is told plainly the hub is busy or the save did not complete, and no change is lost (FR-034; IT-121).

## Requirements

### Functional Requirements

**Recording a commitment**

- **FR-001**: Users MUST be able to create and update commitments as their role allows (F-006 FR-004), and MUST be refused otherwise with no change made. A commitment MUST hold title, made by (Client or Stakeholder), description, owner (its responsible person), consulted users, informed users, due date, status, source interaction and closure note. Title, made by, owner, due date and status MUST be required; description, consulted, informed, source interaction and closure note MAY be empty (Q2, confirmed at G2). A required field left empty, a title over 200 characters, a due date that is not a date, or a value outside its list MUST be refused with a message naming the field. (src: FS-COM-01 and its acceptance ("All fields required except closure note"), FS 5.2 (`srih_commitment`), FS 2.2, FS-ACC-01, FS-ACC-02, FS 11 ("100% have an owner and a due date") @ Functional Specification v1.5; NFR-DAT-06 @ Non-Functional Specification v1.5; F-006 FR-004)
- **FR-002**: Each new commitment MUST carry a scope the user belongs to and a sensitivity level they are cleared for from creation. (src: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; NFR-SEC-D03 @ Non-Functional Specification v1.5; DC-01 @ Data Classification and Privacy Standard v2.4.0)
- **FR-003**: This feature MUST fill the "Add commitment" place of the interaction page and the "New commitment" quick action of the timeline (F-016 FR-025). Choosing either MUST open the commitment form with the interaction as its source and each of its people linked with the role they held there, which the user may remove before saving. The place and action MUST be shown only to a user whose role allows creating a commitment. (src: FS-INT-03 and its acceptance @ Functional Specification v1.5; F-016 FR-025; design reference section 1.3)
- **FR-004**: A save the hub receives more than once MUST create or change the commitment once. A save based on a commitment that someone else has changed since it was read MUST be refused as a conflict with a plain-English message and MUST NOT overwrite the other change; this includes a board move. (src: SIM-MCK-05 ("duplicate"), SIM-CON-04 ("conflict") @ Integration Simulation Specification v1.5; F-014 FR-010)

**Responsible, consulted and informed**

- **FR-005**: A user who may update a commitment MUST be able to name another hub user as its owner. The new owner MUST become the responsible person in the same step, so the "own" rights of F-006 FR-004 move with it. An owner MUST be a hub user who may open the commitment and holds an update right on commitments; a user holding only SRIH Executive or SRIH Approver, or any user who may not open the commitment, MUST NOT be named owner, at creation or later, and the attempt MUST be refused with a plain-English message saying who can be owner, keeping the earlier owner (**Proposal**, the rule of F-014 FR-015 and F-023 FR-007). (src: FS-COM-02 ("who is responsible"), FS-DM-08, FS 2.2 @ Functional Specification v1.5; F-006 FR-004)
- **FR-006**: A user who may update a commitment MUST be able to name hub users as consulted and as informed, and remove them. A name MUST be a hub user who may open the commitment; any other name, including a person who is not a hub user, MUST be refused with one plain-English message that does not reveal whether that person exists. Naming MUST NOT give access to the commitment. Consulted and informed users MUST be shown on the commitment page to users who may open it, except a named user the viewer may not see (Q5, confirmed at G2). (src: FS-COM-02 @ Functional Specification v1.5; FS-ACC-03, FS-ACC-04, FS-SOC-02 ("grants no access"), D20 @ Functional Specification v1.5; NFR-INT-13 @ Non-Functional Specification v1.5)

**Status and closing**

- **FR-007**: A commitment's status MUST be one of Open, In progress, Done and Cancelled; a new commitment MUST be Open unless the user chooses In progress. "Overdue" MUST NOT be a stored status (Q3, confirmed at G2). (src: FS 8.4 ("Open → In progress → Done ... or Cancelled") @ Functional Specification v1.5)
- **FR-008**: A change to Done MUST be refused without a closure note. A change to Cancelled MUST be refused without a reason, and the reason MUST be kept as its closure note (Q3, confirmed at G2; A-04). Who closed it and when MUST be kept. (src: FS-COM-04 and its acceptance, BRU-07, FS 8.4 ("closure note required", "reason required") @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5)
- **FR-009**: A user who may update a Done or Cancelled commitment MUST be able to reopen it to Open or In progress. The earlier closure note, who closed it and when MUST stay in the change history, and the closure note field MUST be empty after reopening (Q3, confirmed at G2; **Proposal**). (src: FS 8.4, FS-COM-05 ("Drag between columns updates status") @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5)
- **FR-010**: Done and Cancelled commitments MUST be left out of the list's default view and listed when the user chooses to include closed commitments. For commitments, "open" MUST mean status Open or In progress (Q3, confirmed at G2). (src: FS 8.4, FS-REG-09 ("open commitments") @ Functional Specification v1.5; F-014 FR-003)
- **FR-011**: No role MUST be able to delete a commitment outright. A user holding SRIH S&E Lead MAY soft delete, and a user holding SRIH Data Steward MAY archive, a commitment in their scope; the same role MAY restore it. A soft-deleted or archived commitment MUST keep its links and history and MUST leave every list, board, count, Home card, timeline and reminder until restored. (src: FS 2.2, BRU-10 @ Functional Specification v1.5; F-006 FR-004; F-016 FR-035)

**Overdue and reminders**

- **FR-012**: A commitment MUST be overdue when it is open and its due date is before today in Canberra time; a commitment due today MUST NOT be overdue. It MUST be due soon when it is open and its due date is today or up to 7 days after today. Every view this feature adds or fills MUST show an overdue commitment with the overdue colour, the overdue icon and the word "Overdue": the list, the board, the commitment page, the person and organisation commitments lists, the timeline entry and the Home card. Overdue views added by other features (accountability F-026, dashboards F-027, briefing F-030, digest F-031) MUST use this rule; this feature does not build them (Q3, confirmed at G2). (src: FS-COM-03 and its acceptance ("overdue items show red in all views"), FS 8.4 ("A commitment past its due date and not Done shows Overdue"), FS 9.2 (`color.alert.overdue`), FS 9.5, FS 9.6 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; F-050 FR-035, A-03)
- **FR-013**: The reminder schedule MUST be a setting whose default is the one in FS 5.4: 7 days before the due date, 1 day before, on the day, then weekly while overdue. Only the hub administrator MUST be able to change it, and a change MUST apply to the next reminders asked for with no code release. The admin screen is F-034 (FS-ADM-01). (src: FS 5.4 ("Commitment reminder"), FS-ADM-01 ("notification defaults") @ Functional Specification v1.5; F-006 FR-006)
- **FR-014**: For any date, the hub MUST answer which reminders are due on it. For each open commitment with due date D, under the default schedule, a reminder MUST be due on D−7, D−1 and D to its owner, and on D+7, D+14 and every 7 days after while it stays open, to its owner and each informed user (**Proposal**: "weekly" counts from the on-the-day reminder). No reminder MUST be due on any other date, for a Done, Cancelled, soft-deleted or archived commitment, or to a consulted user. A reminder date that passed before the commitment was created, or before its due date was moved, MUST NOT be made up. A user who is both owner and informed MUST get one reminder per date. Asking twice for the same date MUST give the same answer (Q1, Q5, confirmed at G2). (src: FS-COM-03, FS 5.4, FS-NOT-01 ("Owner; informed users when overdue") @ Functional Specification v1.5; IT-12 @ Integration Simulation Specification v1.5; NFR-INT-03 @ Non-Functional Specification v1.5)
- **FR-015**: A reminder MUST name as recipients only users who may open the commitment on that date, and MUST hold only the commitment's reference, a link to it in the hub, title, due date, the reminder kind (due in 7 days, due tomorrow, due today, overdue) and the recipients; it MUST NOT hold the description, closure note, linked people or any stakeholder name (**Proposal**: least data; SYS-003 takes class `general` only). For a commitment whose sensitivity is above general (Sensitive or Ministerial – restricted), the reminder MUST carry only the reference and the link (and its recipients as hub user references), never the title, due date, reminder kind, number of days or description (G2 condition 1, narrowed by the security lead at plan gate feedback 1). Recipients MUST be carried only as hub user references (class general), never as names or email addresses (G2 approval condition 1). (src: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; SYS-003 @ integration-catalogue.yaml v2.7.0; DC-05, DC-08 @ Data Classification and Privacy Standard v2.4.0)
- **FR-016**: Running the reminder job every day, delivering each reminder in Teams and email to hub users only, applying users' mute choices, and proving IT-12 end to end are F-032 (FS-NOT-01), which reads the answer of FR-014 (Q1, confirmed at G2). This feature MUST make that answer available to the background service as its service identity, for every commitment, with the recipient rule of FR-015 applied, and MUST report an unreadable schedule setting to UST support, not to users (**Proposal**). (src: FS-COM-03, FS-NOT-01, D18, D19, D20 @ Functional Specification v1.5; NFR-INT-13, NFR-AVL-11 @ Non-Functional Specification v1.5; F-012 spec (reminders: F-032))

**List and board**

- **FR-017**: Users MUST be able to open the commitments they may open as a list and as a board. The list MUST show title, made by, owner, due date and status pill; overdue commitments MUST come first under "Overdue", then due-soon commitments under "Due soon", then the rest in the chosen sort, each pinned group in due-date order. The list MUST offer filters for owner, status (including closed), overdue, due soon, made by, due date range and role (FR-018), and keyword search on the title (**Proposal** for the filter list). A number in any list or board heading MUST be counted only over commitments the user may open. (src: FS 9.4 S8, FS-COM-03 @ Functional Specification v1.5; NFR-DAT-10 @ Non-Functional Specification v1.5; F-050 FR-035; first F-051 spec FR-007)
- **FR-018**: The list and board MUST offer the role filter of FS-DM-05: a commitment "has role X" when any of its links has role X, for every stakeholder role and client role, worked out only over links the user may open. (src: FS-ROL-01 and its acceptance, FS-DM-05 @ Functional Specification v1.5; F-006 FR-029)
- **FR-019**: The board MUST have the columns Open, In progress, Overdue and Done. An overdue commitment MUST be in Overdue whatever its stored status; other open commitments MUST be in Open or In progress by status; Done commitments MUST be in Done; Cancelled commitments MUST be on no column. Each card MUST show title, the owner's initials avatar and name, due date and status pill. "Show as table" MUST show the same commitments in the same order. The board MUST apply the same filters as the list (Q3, Q4, confirmed at G2). (src: FS-COM-05, FS 9.4 S8 @ Functional Specification v1.5; first F-051 spec FR-004; F-050 "board column rule")
- **FR-020**: A user who may update a commitment MUST be able to move its card to Open, In progress or Done by pointer and by a keyboard "Move to…" menu, and the move MUST change its status. A move to Done MUST ask for the closure note and save nothing without it (FR-008). Overdue MUST NOT be a move target; an overdue card moved to In progress MUST stay in Overdue with its new status pill (**Proposal**). No move MUST be offered on a card the user may not update, and a move sent without the control MUST be refused with no change. (src: FS-COM-05 and its acceptance, FS-COM-04, FS-ACC-02 @ Functional Specification v1.5; NFR-UX-05 @ Non-Functional Specification v1.5; first F-051 spec FR-004)
- **FR-021**: A board column holding more cards than one page MUST show the first page, as F-013 pages lists, then a link "Show all <n> in the table" that opens the table filtered to that column, with n counted only over commitments the user may open; the board MUST never load an unbounded set. (src: first F-051 spec FR-004 and Q5 (accepted at F-051 G2, moved to F-021); FS 9.8 @ Functional Specification v1.5; FE-12 @ Front-end standard 2.7.0; F-013 FR-008)
- **FR-022**: Each work-record list of this feature MUST keep the place for the saved-views menu and MUST NOT show the menu until F-027 fills it. The quick-view drawer and inline editing in tables are not built by this feature (Q4, confirmed at G2). (src: FS-RPT-06 @ Functional Specification v1.5; first F-051 spec FR-003, FR-006; `moved-out.md`; OI-F051-02)

**The commitment page and links**

- **FR-023**: Each commitment MUST have one record page: a header with four facts — due date, status (as a pill), owner, and the stakeholder it was made to (FR-024) — one primary action, and the sensitivity badge on a restricted commitment, laid out as the work-record highlights panel; and sections for details, people (owner, consulted, informed, linked people with their roles), the source interaction and the change history of due date, owner and status. Each related list heading MUST state the number of its records the user may open, and no other number. (src: FS 9.3, FS 9.4 S8, FS 9.5, FS 5.2 @ Functional Specification v1.5; design reference section 5 decisions 1 and 2 and header facts; first F-051 spec FR-001, FR-002)
- **FR-024**: The fourth header fact MUST name the first linked external person the user may open, by link date, with "and <n> more" for the other linked external people the user may open; it MUST show "Hidden" with a lock icon when the commitment has linked external people none of whom the user may open, and "None recorded" when it has none (**Proposal**; A-05). (src: design reference section 5 ("Stakeholder it was made to"); first F-051 spec FR-001 and Story 1 sc. 2; FS 9.5 @ Functional Specification v1.5)
- **FR-025**: Users who may update a commitment MUST be able to link it to people they may open, each link with exactly one role whose side matches the person's type, and MUST be able to end a link. A role of the wrong side, or a retired role, MUST NOT be accepted for a new link; a retired role on an existing link MUST still show. (src: FS-DM-01, FS-DM-04, FS-ADM-02, BRU-09 @ Functional Specification v1.5)
- **FR-026**: A commitment MUST appear in the commitments list of each linked person's page and, through its people, of their organisation's page (F-014 FR-003, FR-004), with its due date and the overdue marking of FR-012; those lists MUST offer an "open" filter (FR-010). This feature MUST add a commitments entry kind to the timeline (F-016 FR-003): an open commitment is overdue or upcoming by its due date; a Done commitment is history by its close date; Cancelled, soft-deleted and archived commitments are not entries. The record page's quick-link "Next steps" and the "Commitments" tab (F-050 FR-055, FR-059) MUST be filled with the person's or organisation's open commitments. (src: FS-REG-09, FS-INT-04, FS 9.4 S4, S5, S7 @ Functional Specification v1.5; design reference sections 1.3, 4; F-014 FR-003, FR-004; F-016 FR-003; F-050 FR-055, FR-059)

**Access, history and display**

- **FR-027**: Every list, board column, pinned group, search, filter value, total, linked list, timeline entry, Home count and card, and reminder MUST be worked out only over records the user may open, and MUST NOT return, name, count or link to any other record, by any route including a direct link. A link to a record the user may not open MUST be refused with the same message as a record that does not exist. Every surface this feature adds MUST be added to the ring-fencing test pack and to the app canary sweep. (src: FS section 4, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; NFR-RF-01 @ Non-Functional Specification v1.5; IT-30 @ Integration Simulation Specification v1.5; DC-05 @ Data Classification and Privacy Standard v2.4.0; F-006 FR-027, FR-029)
- **FR-028**: A source interaction the user may not open, or one that is soft deleted or archived, MUST NOT be shown or named on the commitment page; the commitment itself MUST still open. (src: FS-ACC-03, FS-ACC-04, FS-INT-05 @ Functional Specification v1.5; F-016 FR-035)
- **FR-029**: Every create, change, close, reopen, soft delete, archive and restore of a commitment or its links, and every change of its due date, owner, consulted, informed and status, MUST be in the change history with who and when, and every read of a restricted commitment MUST be logged with user, time and record. The change history is kept for at least seven years (retention itself: F-006, F-008). (src: FS-ACC-08 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5)
- **FR-030**: Status, overdue and sensitivity MUST each be shown with an icon and a word, never by colour alone. Dates MUST be shown as "27 Nov 2026" in Canberra time, and the word "scope" MUST NOT be shown to users. Every F-021 screen (list, board, commitment page, commitment form, close and cancel dialogs, Home card) MUST be built from F-050's primitives and tokens and F-051's page, card and section-title components, with no colour, size or spacing literal, and MUST match the one hub theme on the base (F-051 target, F-052 theme version 3). A commitment card or list item MUST carry the commitment type strip with an icon and the word "Commitment". The G5 pack MUST show a screenshot of each F-021 screen in light, and of the list, board and commitment page also in dark and contrast. The settings screen for the reminder schedule is F-034's and this theme rule binds it when built. (src: FS 9.5, FS 9.6 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; product owner decision 7 Dec 2026 (F-023 spec feedback 1, section 1); F-051 FR-051; F-052 brief)

**Home**

- **FR-031**: This feature MUST register through the Home card framework (ADR-F051-01): the "Due soon" card, listing the open commitments the user owns that are overdue or due soon, overdue first, with title, due date and status, and a link to the list; the hero line's commitment count, the number of open commitments the user owns that are due in the Monday-to-Sunday week holding today in Canberra time, overdue ones included (**Proposal** for "this week"); and the "Check commitments" tile, shown only to a role that may open the list. A user with nothing to show MUST see the card's empty state with no count, and the hero line MUST then have no commitment part. "Needs attention" and "Recent changes" are not filled by this feature (Q4, confirmed at G2; A-08). (src: FS 9.4 S1 @ Functional Specification v1.5; F-051 FR-040, FR-041, FR-055, A-06; ADR-F051-01; SYN 9.4 @ Synthetic Data Specification v1.3)

**Synthetic data pack and answer key**

- **FR-032**: The pack generator MUST be extended so the Local pack holds at least the cases below, generated by script, never by hand. Names are a **Proposal**; the plan confirms them.
  1. **Reminder ladder** (10 commitments, one seeded engager as owner, one informed user and one consulted user each): `COM-DUE-P8` (due T+8: not due soon, no reminder in the window), `COM-DUE-P7` (due T+7: due soon, 7-day reminder at T), `COM-DUE-P1` (due T+1), `COM-DUE-0` (due T: on-the-day reminder, not overdue), `COM-OVD-1` (due T−1: overdue, no reminder at T), `COM-OVD-7` (due T−7: overdue reminder at T to owner and informed), `COM-OVD-14` (due T−14: second weekly reminder at T), `COM-OVD-INPROG` (In progress, due T−3), `COM-DONE-PAST` (Done with a closure note, due T−5), `COM-CANC-PAST` (Cancelled with a reason, due T−5);
  2. **Week at T** (6 commitments, owned by the seeded S&E lead): due in the Monday-to-Sunday week holding T, 2 of them before T (overdue) and 4 from T on, all open, so the state at T is "6 due this week, of which 2 overdue" (SYN 9.4);
  3. **Showcase step 6** (3 commitments, `COM-C6-1` to `COM-C6-3`): made in one storyline C meeting (beat C6), at least one made by Client and one by Stakeholder, each linked to the meeting and its people with their roles, with owner, due date and a reminder due in the answer key's window (SYN 12.1 step 6);
  4. **Slipped** (1, `COM-SLIPPED`, storyline A beat A6): due date moved later once, now overdue, with both dates in the change history;
  5. **Lifecycle** (1, `COM-INPROG`): In progress and not overdue; with the ladder's Done and Cancelled cases this covers every status;
  6. **Responsible, consulted, informed** (6): `COM-RACI` with two consulted and two informed users; `COM-OWN-ENGAGER`, `COM-OWN-RELOWNER`, `COM-OWN-SELEAD` and `COM-OWN-STEWARD` (one owned by each role that may own); `COM-OWNER-CHANGED` (owner changed, with the history);
  7. **Access** (5): `COM-CANARY` (Retail-facing, carrying a canary phrase); `COM-RESTRICTED` (Ministerial – restricted); `COM-HIDDEN-PERSON` (linked only to an external person the test user may not open); `COM-HIDDEN-SOURCE` (source interaction the test user may not open); `COM-RETAIL-OVD` (Retail-facing, overdue, owned by a Retail-facing user);
  8. **Links** (2): `COM-ROLES` (people of both sides, one person in two roles); `COM-RETIRED-ROLE` (a link holding a retired role);
  9. **Removed** (2): `COM-SOFTDEL` (soft deleted) and `COM-ARCHIVED` (archived), each with links and history;
  10. **Board paging** (26, `COM-PAGE-01` to `COM-PAGE-26`): open, due after T+8, owned by one seeded user, so the Open column holds more than one page of 25;
  10a. **Reminder content by sensitivity** (2, G2 condition 1): `COM-REM-SENSITIVE` (Sensitive, open, due T+1: a reminder at T with reference and link only: no kind, no days) and `COM-REM-RESTRICTED` (Ministerial – restricted, open, due T: a reminder at T with reference and link only: no kind, no days), each owned by a seeded user cleared for its level, with one informed user;
  11. **Totals**: the 64 cases above (items 1 to 10a) are added to the records seed as new commitments. The 20 commitments of the Local generation plan keep the split of SYN 9.3 (11 done, 4 open, 2 in progress, 3 overdue; 14 made by Client, 6 by Stakeholder), and the placeholder commitments already in the records seed stay as they are; both are counted in the answer key (**Proposal**: the 64 are test cases, as F-023's named risks were). The 3 plan commitments now stored as "overdue" MUST be stored as Open or In progress with the same past due date, so they remain the overdue 15% (SYN 9.3, SIM 6.4) (Q3, confirmed at G2; A-07);
  12. **Inputs that must be refused, and settings** (20 cases: 17 refusal inputs and 3 schedule configurations, played against the commitments above, adding no new commitment): an owner holding only SRIH Executive, one holding only SRIH Approver, and one who may not open the commitment; a consulted or informed name that is not a hub user and one who may not open the commitment; each required field empty; a title of 201 characters; a due date that is not a date; a made-by value outside the list; the status "Overdue"; Done without a note; Cancelled without a reason; a board move by a user who may not update; and, as test configurations, the default reminder schedule, one changed schedule (one offset added and one removed) and an unreadable schedule.

  Every item earlier features' tests rely on MUST NOT be changed or removed, except the stored status word of item 11, whose effect on those tests the plan lists. (src: F-021 brief; SYN 12.2 (FS-COM row: "Hard, soft and vague-date commitments; overdue set; both directions"), SYN 9.3 (commitments split), SYN 9.4 ("Commitments due this week: 6, of which 2 overdue"), SYN 6.1 beat A6, SYN 6.3 beat C6, SYN 12.1 step 6, SYN 9.6 (canaries), SYN-CHK-04 @ Synthetic Data Specification v1.3; SIM 6.4 ("Commitments 200, 15% overdue"), SIM-DAT-06, SIM-DAT-08 @ Integration Simulation Specification v1.5)
- **FR-033**: For each case of FR-032 and each seeded user who tests it, the answer key MUST record, before the item is generated: the expected list rows, pinned groups, board columns and filter results; each commitment page's header facts, sections, links and history as that user sees it; the person and organisation lists and timeline entries; the Home count, "Due soon" card and tile; the outcome of each create, update, owner change, consulted and informed change, status change, board move, close, cancel, reopen, soft delete, archive and restore attempt (allowed, or refused with which reason); the reminders due on each date from T−1 to T+21 under each schedule configuration, with their kinds and recipients; the validation refusals; and the backend each item is seeded into (SYS-006) with the expected result of each connector test that uses it. The answer key MUST NOT be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3)
- **FR-034**: Every message this feature shows MUST say what happened and what to do next, in plain English. When the record store is busy or unavailable the user MUST be told so, and no change MUST be lost. (src: NFR-UX-09, NFR-UX-10, NFR-AVL-12 @ Non-Functional Specification v1.5; IT-121 @ Integration Simulation Specification v1.5)
- **FR-035**: Every record-store operation this feature adds MUST be offered by the records mock with its copy of the access rules, MUST have contract tests and a test for each of the five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate), and MUST give the same contract-test result in simulated and sandbox mode. Every screen, route and the reminder answer this feature adds MUST be served by the project's one start command in simulated mode and reached by at least one test through it; every route that returns records MUST also be run by the access probe. (src: SIM-MCK-05, SIM-MCK-15, SIM-MCK-16, SIM-CON-08, IT-109, IT-115 @ Integration Simulation Specification v1.5; constitution 1.6.0 P10)
- **FR-036**: The records seed built from the extended pack MUST carry each item's scope, sensitivity, responsible person and who may see it, record the pack version, keep dates as offsets from T and match the pack's items and counts. Two builds from the same pack and configuration MUST be identical. The Local pack counts of SYN 9.1 (10 organisations, 40 people, 150 interactions) MUST still reconcile within 5%. Every person named in the new items MUST already be in the cast; emails MUST use only the two simulation domains; no government, financial or health identifier MUST appear; every item MUST be marked as simulated data. Any commitment title, description, closure note or reason the coding agent writes into the generator's configuration MUST be written under WVR-002, recorded in the writing audit and screened as decision 5 sets; a record that fails a check MUST be fixed by changing the generator or its configuration and regenerating, and each generation MUST be logged. (src: SYN-SEED-01 to SYN-SEED-04, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16, SYN-PRN-07, SYN-TIM-01, SYN 9.1, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06 @ Synthetic Data Specification v1.3; SIM-DAT-01 to SIM-DAT-03 @ Integration Simulation Specification v1.5; baseline manifest decisions 4 and 5; WVR-002 @ governance/decisions)

### Non-Functional Requirements

- **NFR-001**: The list, board and commitment pages MUST load within 3 seconds for 95% of requests, and list search MUST return within 5 seconds for 95% of queries. **Proposal** (measurement method, not from the baseline, which names "Load test and production monitoring" and "Load test"): in this feature they are measured by an automated test in the pipeline in simulated mode with the Local pack. The load test at 200 concurrent users and at the load data set (3,000 commitments, SIM 6.4) is F-036. (src: NFR-PERF-01, NFR-PERF-02, NFR-PERF-03 @ Non-Functional Specification v1.5; SIM 6.4 @ Integration Simulation Specification v1.5)
- **NFR-002**: Every screen this feature adds MUST meet WCAG 2.1 level AA, keep text contrast at 4.5:1 or better (3:1 for large text and interface parts), work by keyboard with a visible focus indicator (including every board move), never use colour as the only signal, follow the responsive rules of FS 9.7 (desktop 1200 px and over: full shell; tablet 768 to 1199 px: navigation collapses to icons; phone under 768 px: bottom bar and forms in one column), and use plain English at about a Year 8 reading level. (src: NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-UX-09 @ Non-Functional Specification v1.5; FS 9.7 @ Functional Specification v1.5)
- **NFR-003**: All test data MUST be synthetic, and the simulated suite MUST pass with no tenant and no internet. Mock results MUST NOT be treated as proof that the real record store enforces the rules. (src: NFR-SEC-D07, NFR-INT-09, NFR-INT-10, NFR-INT-11 @ Non-Functional Specification v1.5)

### Key Entities

- **Commitment**: A promise made: title, made by (Client, Stakeholder), description, owner (responsible person), consulted users, informed users, due date, status (Open, In progress, Done, Cancelled), source interaction, closure note, scope, sensitivity. Existing table (F-005, `srih_commitment`); consulted and informed are held as associations (A-01). **Source**: FS 5.2, FS-COM-01, FS-COM-02, FS 8.4 @ Functional Specification v1.5.
- **Reminder**: One reminder due on one date for one commitment: commitment reference, title, due date, kind, recipients. Worked out, not entered by a person; whether it is stored is decided at plan. **Source**: FS-COM-03, FS 5.4, FS-NOT-01 @ Functional Specification v1.5; Q1.
- **Reminder schedule**: A setting holding the reminder offsets (default FS 5.4). **Source**: FS 5.4, FS 5.2 (`srih_setting`) @ Functional Specification v1.5.
- **Link**: A person-to-commitment connection with one role (existing, F-005 `srih_link`). **Source**: FS 5.2, FS-DM-04 @ Functional Specification v1.5.
- **Commitment answer-key entry**: The expected results of FR-033 for one case and one seeded user. Test-only. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.

## Success Criteria

### Measurable Outcomes

- **SC-001**: 100% of saved commitments in the answer key have an owner, a due date, a made-by value and a status; 100% of the validation inputs of FR-032 item 12 are refused with a message naming the field; 0 saves succeed for a user whose role does not allow them. (src: FR-001, FS 11)
- **SC-002**: 0 commitments reach Done without a closure note or Cancelled without a reason; 100% of closes, reopens and owner changes are in the change history with who and when; 0 outright deletes succeed. (src: FR-005, FR-008, FR-009, FR-011, FR-029)
- **SC-003**: For every date from T−1 to T+21 and every schedule configuration of FR-032, the reminders due equal the answer key: 100% of expected reminders are due, 0 others are due, 0 go to a consulted user or to a user who may not open the commitment, 0 hold a description, closure note or stakeholder name, 0 for a commitment above general hold anything but its reference and link (no kind, days, title or due date), and 0 carry a recipient's name or email; asking twice gives the same answer 100% of the time. (src: FR-013 to FR-015)
- **SC-004**: For 100% of the answer key's filters, for every seeded user, the list rows, pinned groups and board columns equal the answer key; 100% of overdue commitments show the overdue icon and the word "Overdue" in every view of FR-012; 0 commitments due today show as overdue. (src: FR-012, FR-017 to FR-019)
- **SC-005**: 100% of permitted board moves change the status the answer key expects; 0 moves succeed for users who may not update; 0 moves to Done succeed without a note; 0 cards are dropped on Overdue; 0 board columns load more than one page. (src: FR-020, FR-021)
- **SC-006**: 0 commitments the user may not open appear in any list, board, pinned group, search, filter value, total, linked list, timeline, Home count or card, or reminder, or open by direct link; the canary sweep finds 0 canaries outside their scope; 100% of owner, consulted and informed names that the rules refuse are refused. (src: FR-005, FR-006, FR-027)
- **SC-007**: For 100% of the answer key's commitments, the commitment page header, the person and organisation lists, the timeline entries and the Home count, card and tile equal the answer key for each seeded user. (src: FR-023 to FR-026, FR-031)
- **SC-008**: In the pipeline test in simulated mode, at least 95% of list, board and commitment page loads complete within 3 seconds and at least 95% of searches within 5 seconds. (src: NFR-001)
- **SC-009**: 100% of the cases in FR-032 are in the pack in the counts stated, each with an answer-key entry; two builds are identical; the Local pack counts reconcile within 5%; all pack safety checks pass. (src: FR-032, FR-033, FR-036)
- **SC-010**: 100% of the record-store operations this feature adds pass their contract tests and five fault tests in simulated mode, and every route it adds is reached through the one start command. (src: FR-035)
- **SC-011**: 100% of F-021 screens contain 0 colour, size or spacing literals; the G5 pack holds a light screenshot of every F-021 screen and a dark and a contrast screenshot of the list, board and commitment page. (src: FR-030)

## Assumptions

- **A-01 — Existing parts reused (Observed)**: The commitment table exists from F-005 (`packages/canonical-model/schemas/commitment.schema.json`: title at most 200 characters, madeBy `client` or `stakeholder`, description and closureNote of class sensitive, dueDate, status as free text of at most 50 characters, sourceInteraction; required on create: title, madeBy, scope, sensitivity, responsible person; its title says "consulted and informed are associations, not fields"). The due date and status are not required by that schema, so FR-001 needs a change the plan raises at G3. Links come from F-005 (the link table already lists `srih_commitment` as an artefact table), rights from F-006 (FR-004, FR-006, FR-029), the record page and list building blocks from F-013, the timeline and the "Add commitment" place from F-016 (FR-003, FR-025), the person and organisation lists from F-014 (FR-003, FR-004), the Home card framework from F-051 (ADR-F051-01), and the board, highlights and pinned-group parts from F-050. The records seed (`data/synthetic/seeds/sys-006.json`, pack 2.14.0) holds 34 commitment rows with 34 distinct identifiers (counted at plan stage, SCH-05): the 20 plan commitments COM-001 to COM-020, 6 placeholder rows titled "Synthetic commitment …" (PACK-COM-001 to 006), 6 design-system cases (PACK-COM-5001 to 5006) and 2 F-016 cases (PACK-COM-7001, 7002); stored statuses done 12, open 14, in progress 5, "overdue" 3; no link row points at a commitment. The Local plan (`local-generation-plan.json`) sets 20 commitments: 11 done, 4 open, 2 in progress, 3 overdue; 14 by Client, 6 by Stakeholder. The seed's settings hold `commitment.reminders` with the FS 5.4 text. (src: files read in this session)
- **A-02 — Local pack**: This feature extends the Local pack (SYN 9.1), the only pack built so far (F-048). The Pilot pack's 200 commitments (SYN 9.2, SIM 6.4) are not part of this feature. (src: SYN 9.1, SYN 9.2 @ Synthetic Data Specification v1.3)
- **A-03 — "6.16" in FS-COM-02**: FS-COM-02's acceptance says consulted and informed users "receive the notifications set in 6.16". Section 6.16 is data quality and the digest; the notifications are in 6.17, where FS-NOT-01 names the owner, and informed users when overdue, and names no notification for consulted users. This spec reads the reference as 6.17. The weekly digest's "what is overdue" (FS-DQ-05) is F-031. (src: FS-COM-02, FS 6.16, FS 6.17 @ Functional Specification v1.5)
- **A-04 — Cancel reason**: FS 8.4 needs a reason to cancel; FS 5.2 has no reason column. This spec keeps the reason in the closure note field (Q3); the plan confirms, or raises an ADR if a separate field is needed. (src: FS 8.4, FS 5.2 @ Functional Specification v1.5)
- **A-05 — Stakeholder it was made to**: FS 5.2 has no "made to" column. The fourth header fact is worked out from the commitment's links to external people (FR-024). (src: FS 5.2 @ Functional Specification v1.5; design reference section 5)
- **A-06 — Release 2 and AI not built**: AI-spotted commitments (FS-R2-12) are Release 2. A deadline AI proposes from a capture, offered as a draft commitment (FS-AIC-04), is F-020; it creates commitments through this feature's rules. Hard, soft and vague-date commitments in source text (SYN 12.2, SYN-MSY-03, SYN-MSY-13) test that detection, not this feature. (src: FS-R2-12, FS-AIC-04 @ Functional Specification v1.5; SYN 12.2 @ Synthetic Data Specification v1.3)
- **A-07 — Stored "overdue" word**: Three plan commitments are stored with the status word "overdue" (`local-generation-plan.json`, `hub-records.ts`). F-016's timeline tests and F-050's board column rule read overdue from the due date. The plan lists every test that reads the stored word before item 11 of FR-032 changes it. (src: files read in this session; F-016 spec Story 8; F-050 implementation notes)
- **A-08 — Home rows**: ADR-F051-01 lists F-021 as registering "Due soon", "Needs attention" and "Recent changes". FS 9.4 S1 and FS-PRI-05 put "Needs attention" with stakeholders (F-025), and recent changes belong to the activity feed (F-035). This feature fills "Due soon" only (Q4). (src: ADR-F051-01; FS 9.4 S1, FS-PRI-05, FS-SOC-01 @ Functional Specification v1.5)

## Dependencies

| Feature | What F-021 needs from it | State |
|---|---|---|
| F-005 Record store connector and data model | Commitment, link and setting tables; CON-08; records mock and seed | Merged |
| F-006 Access model | Role and action rights; scope and sensitivity rules; totals over visible records; ring-fencing test pack | Merged |
| F-008 Audit, labels, security monitoring | Read logging of restricted records | Merged |
| F-010 Web app shell | Navigation ("My commitments" under My work), layout, error and empty states | Merged |
| F-012 Background service | The service identity and run history the reminder job will use (job itself: F-032) | Merged |
| F-013 Record screens framework | List, record page, form, filter and search building blocks; paging; the one start command | Merged |
| F-014 Stakeholder register | Person and organisation pages' commitments lists; owner rule | Merged |
| F-016 Interaction history | Timeline entry kinds; "Add commitment" place and "New commitment" quick action | Merged |
| F-048 Local data pack | The generator, cast and reconciliation this feature extends | Merged |
| F-050, F-051, F-052 Design system and theme | Primitives, tokens, board and highlights parts, pinned groups, Home card framework, theme version 3 | Merged |

G2 condition 5: F-032 takes over sending commitment reminders and will depend on F-021; the roadmap owner updates `features.yml`. Features that build on this one: F-020 (AI-proposed deadlines become draft commitments, FS-AIC-04), F-026 (accountability view), F-027 (dashboards: outstanding commitments), F-028 (search by meaning), F-030 (briefing "open commitments" and "Points to note"), F-031 (digest: what is overdue), F-032 (sends the reminders; FS-NOT-01; IT-12), F-034 (admin screen for the reminder schedule), F-035 (feed of changes to commitments), F-036 (load test; IT-12 end to end).

## Baseline decisions applied

| Decision | Where it applies in this spec |
|---|---|
| 1 — Auto mode for AI output is not built | Not applicable: no AI output in this feature (FS-AIC-04 is F-020) |
| 2 — Pilot on mocks and synthetic data; no connector switched to live | FR-035 (simulated in this build; sandbox run by a person) |
| 3 — Integration console | Not applicable |
| 4 — The coding agent writes invented content only under WVR-002 | FR-036 |
| 5 — Names screened against a test list only | FR-036: people come only from the cast; any new invented text is screened |
| 6 — Pilot in a UST Azure environment in Australia | No new hosting; the schedule is a setting (FR-013) |

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row.

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope parts |
|---|---|---|---|---|
| FS-COM-01 | Functional Specification v1.5 | Covered | FR-001, FR-002; Story 1 sc. 1, 4, 5; SC-001 | - |
| FS-COM-02 | Functional Specification v1.5 | Covered in part | FR-005, FR-006, FR-014; Story 2; Story 4 sc. 2; SC-006 | Delivering the notifications: F-032 (Q1, A-03) |
| FS-COM-03 | Functional Specification v1.5 | Covered in part | FR-012 to FR-016; Story 4; SC-003, SC-004 | Sending reminders in Teams and email: F-032 (Q1). Overdue in other features' views: F-026, F-027, F-030, F-031 by FR-012's rule |
| FS-COM-04 | Functional Specification v1.5 | Covered | FR-008; Story 3 sc. 2; Story 5 sc. 4; SC-002 | - |
| FS-COM-05 | Functional Specification v1.5 | Covered | FR-017, FR-019 to FR-021; Story 5 sc. 1, 3 to 6; SC-004, SC-005 | - |
| FS 6.6 | Functional Specification v1.5 | Covered | Stories 1 to 5 | - |
| FS 8.4 | Functional Specification v1.5 | Covered | FR-007 to FR-010, FR-012; Story 3; Story 4 sc. 8 | - |
| FS 5.4 (commitment reminder) | Functional Specification v1.5 | Covered | FR-013, FR-014; Story 4 sc. 1, 2, 7 | Admin screen: F-034 |
| FS-NOT-01, FS 6.17 (mute) | Functional Specification v1.5 | Covered in part | FR-014, FR-015 (who is due a reminder) | Delivery, channels and mute: F-032 |
| FS 6.16, FS-DQ-05 | Functional Specification v1.5 | Out of scope | Cited in A-03 only | Digest: F-031 |
| FS 5.2 (`srih_commitment`, `srih_link`, `srih_setting`) | Functional Specification v1.5 | Covered | Key Entities; FR-001, FR-013, FR-025 | Tables themselves: F-005; A-01, A-04, A-05 for the plan |
| FS 2.2, FS-ACC-01, FS-ACC-02 | Functional Specification v1.5 | Covered | FR-001, FR-005, FR-011, FR-020; Story 1 sc. 3, 4; Story 3 sc. 6; Story 5 sc. 5 | Rights themselves: F-006 |
| FS section 4, FS-ACC-03, FS-ACC-04 | Functional Specification v1.5 | Covered | FR-002, FR-005, FR-006, FR-015, FR-027, FR-028; Story 2 sc. 2, 4 to 6; Story 5 sc. 9; Story 6 sc. 7; Story 7 sc. 4; SC-006 | The access model itself: F-006 |
| FS-ACC-08 | Functional Specification v1.5 | Covered | FR-029; Story 3 sc. 7 | Logging mechanism: F-006, F-008 |
| FS-ACC-09 | Functional Specification v1.5 | Covered in part | Story 2 sc. 6 (a user who loses access is no longer a recipient) | Joiners, movers, leavers: F-009 |
| FS-DM-01, FS-DM-04, FS-DM-05 | Functional Specification v1.5 | Covered | FR-018, FR-025; Story 5 sc. 7; Story 6 sc. 4 | - |
| FS-DM-08 | Functional Specification v1.5 | Covered | FR-005; Story 2 sc. 1 | - |
| FS-ROL-01 | Functional Specification v1.5 | Covered in part | FR-018 (commitments list and board) | Role filter on other views and the role lens chip: F-015 |
| FS-REG-09 | Functional Specification v1.5 | Covered in part | FR-026 ("open" commitments and filter); Story 6 sc. 5 | The rest of the page: F-014 |
| FS-INT-03 | Functional Specification v1.5 | Covered in part | FR-003; Story 1 sc. 2 | Issues and risks: F-022, F-023 |
| FS-INT-04, FS 9.4 S7 | Functional Specification v1.5 | Covered in part | FR-026 (commitments entry kind); Story 6 sc. 6 | The timeline itself: F-016 |
| FS-INT-05 | Functional Specification v1.5 | Covered in part | FR-028 (hidden source) | Source links: F-016 |
| FS-ADM-01, FS-ADM-02, BRU-09 | Functional Specification v1.5 | Covered in part | FR-013, FR-025; Story 4 sc. 7; Story 6 sc. 4 | Admin screens: F-034 |
| FS-SOC-02 | Functional Specification v1.5 | Out of scope | Cited in FR-006 for the same "grants no access" rule | Following: F-035 |
| FS-SOC-01 | Functional Specification v1.5 | Out of scope | Cited in A-08 | Feed of commitment changes: F-035 |
| FS-PRI-05 | Functional Specification v1.5 | Out of scope | Cited in A-08 | "Needs attention": F-025 |
| FS-AIC-04 | Functional Specification v1.5 | Out of scope | A-06 | F-020 |
| FS-R2-12 | Functional Specification v1.5 | Out of scope | A-06 | Release 2 |
| FS-RPT-06 | Functional Specification v1.5 | Out of scope | FR-022 keeps the saved-views place unshown | F-027 |
| BRU-07 | Functional Specification v1.5 | Covered | FR-008; Story 3 sc. 2 | - |
| BRU-10 | Functional Specification v1.5 | Covered | FR-011; Story 3 sc. 6 | - |
| D18, D19, D20 | Functional Specification v1.5 | Covered in part | FR-006, FR-016 (reminder answer for the service identity; nothing sent outside) | The job and delivery: F-032 |
| FS 9.4 S8 | Functional Specification v1.5 | Covered | FR-017, FR-019 to FR-021, FR-023; Story 5; Story 6 | - |
| FS 9.4 S1 | Functional Specification v1.5 | Covered in part | FR-031; Story 7 | Other rows and counts: F-018, F-023, F-025, F-035 (A-08) |
| FS 9.4 S4, S5 | Functional Specification v1.5 | Covered in part | FR-026 (commitments sections, "Next steps", Commitments tab) | The pages: F-014 |
| FS 9.2, 9.3, 9.5, 9.6, 9.7, 9.8 | Functional Specification v1.5 | Covered | FR-012, FR-021, FR-023, FR-030, NFR-002 | - |
| FS 11 (Commitments measure) | Functional Specification v1.5 | Covered | FR-001; SC-001 | Pilot measurement: F-036 |
| FS 12 (BR-11) | Functional Specification v1.5 | Covered | Stories 1 to 5 (met through FS-COM-01 to 05) | - |
| BI-01 | Business intent 1.0 | Covered | Story 1 | - |
| Design reference sections 1.2, 1.3, 4, 5 (commitment header facts) | Design reference, draft 30 Nov 2026 | Covered | FR-023, FR-024, FR-026; Story 6 sc. 1, 2, 6 | - |
| `moved-out.md`: work-record family (first F-051 FR-001 to FR-003, FR-006, FR-007) and board (FR-004, Q5) | F-051 hand-off, `specs/051-design-system-families-for/review/moved-out.md` | Covered in part (Q4) | FR-017, FR-019 to FR-024; Story 5 sc. 1 to 6; Story 6 sc. 1 to 3 | Quick-view drawer and inline table editing: not built, with the roadmap owner (OI-F051-02); saved-views menu: F-027 |
| ADR-F051-01 Home rows; F-051 FR-040, FR-041, A-06 | F-051 (merged) | Covered in part | FR-031; Story 7 | "Needs attention": F-025; "Recent changes": F-035 (A-08) |
| Product owner decision 7 Dec 2026 (one theme); F-051 FR-051; F-052 theme version 3 | F-051, F-052 (merged) | Covered | FR-030; Story 6 sc. 10; SC-011 | - |
| NFR-PERF-02, NFR-PERF-03 | Non-Functional Specification v1.5 | Covered in part | NFR-001; Story 5 sc. 10; SC-008 | Load test and production monitoring: F-036 |
| NFR-PERF-01 | Non-Functional Specification v1.5 | Out of scope | - | Load at 200 users: F-036 |
| NFR-PERF-08 | Non-Functional Specification v1.5 | Out of scope | - | 5-minute delivery: F-032 |
| NFR-UX-01, 03, 04, 05, 06, 09, 10 | Non-Functional Specification v1.5 | Covered | NFR-002, FR-012, FR-030, FR-034; Story 6 sc. 8, 9; Story 1 sc. 7 | Independent audit: F-036 |
| NFR-SEC-D03, NFR-SEC-D07 | Non-Functional Specification v1.5 | Covered | FR-002, NFR-003 | - |
| NFR-DAT-01 | Non-Functional Specification v1.5 | Covered in part | FR-005, FR-008, FR-009, FR-029 | Retention itself: F-006, F-008 |
| NFR-DAT-06 | Non-Functional Specification v1.5 | Covered | FR-001; Story 1 sc. 5; Story 3 sc. 5 | - |
| NFR-DAT-09 | Non-Functional Specification v1.5 | Out of scope | Edge case (owner leaves) | Reassignment: F-031 |
| NFR-DAT-10 | Non-Functional Specification v1.5 | Covered in part | FR-017 (keyword search on the list) | Search by meaning and across records: F-028 |
| NFR-RF-01 | Non-Functional Specification v1.5 | Covered | FR-027; SC-006 | Re-run at every release: F-036 |
| NFR-INT-03, NFR-AVL-11, NFR-AVL-12 | Non-Functional Specification v1.5 | Covered in part | FR-014 (same answer twice), FR-016 (unreadable schedule reported), FR-034 | Job retries: F-012, F-032 |
| NFR-INT-09, NFR-INT-10, NFR-INT-11, NFR-INT-13 | Non-Functional Specification v1.5 | Covered | NFR-003, FR-006, FR-035 | - |
| SIM 6.4 (commitments) | Integration Simulation Specification v1.5 | Covered in part | FR-032 item 11 (Local pack keeps 15% overdue) | Pilot and load data sets: F-036 (A-02) |
| SIM section 8 step 6 | Integration Simulation Specification v1.5 | Covered in part | FR-032 item 3; Stories 1, 4 | Reminder delivery shown: F-032; end to end: F-036 |
| IT-12 | Integration Simulation Specification v1.5 | Covered in part | FR-014; Story 4 sc. 1, 2; SC-003 | Teams and mail delivery: F-032 |
| SIM-CON-04, SIM-CON-08, SIM-MCK-05, SIM-MCK-15, SIM-MCK-16 | Integration Simulation Specification v1.5 | Covered | FR-004, FR-035 | - |
| SIM-DAT-01 to 03, SIM-DAT-06, SIM-DAT-08, SIM-DAT-10 | Integration Simulation Specification v1.5 | Covered | FR-032, FR-036; Story 8 | - |
| IT-30, IT-109, IT-115, IT-121 | Integration Simulation Specification v1.5 | Covered | FR-027, FR-034, FR-035; SC-006, SC-010 | Sandbox runs: a person |
| SIM 3.2 | Integration Simulation Specification v1.5 | Covered | Integration touchpoints (CON-08 as the signed-in user) | - |
| SYN 12.2 (FS-COM row) | Synthetic Data Specification v1.3 | Covered in part | FR-032 items 1, 3, 11 (overdue set; both directions) | Hard, soft and vague-date commitments in text: F-020 (A-06) |
| SYN 9.3 (commitments), SYN 9.4 (due this week) | Synthetic Data Specification v1.3 | Covered | FR-032 items 2, 11; FR-031 | - |
| SYN 6.1 A6, SYN 6.3 C6, SYN 12.1 step 6 | Synthetic Data Specification v1.3 | Covered | FR-032 items 3, 4 | - |
| SYN 9.1, 9.6 | Synthetic Data Specification v1.3 | Covered | FR-032 item 7 (`COM-CANARY`), FR-036 | - |
| SYN 9.2 | Synthetic Data Specification v1.3 | Out of scope | Cited in A-02 only | Pilot pack: not built by this feature |
| SYN-PRN-04, SYN-PRN-07 | Synthetic Data Specification v1.3 | Covered | FR-033, FR-036 | - |
| SYN-KEY-01, 04, 06 | Synthetic Data Specification v1.3 | Covered | FR-033 | - |
| SYN-SEED-01 to 04; SYN-CHK-02, 04, 08, 11, 15, 16; SYN-TIM-01 | Synthetic Data Specification v1.3 | Covered | FR-032, FR-036 | - |
| SYN-SAF-01, 06, 09, 10; SYN-GEN-03, 06 | Synthetic Data Specification v1.3 | Covered | FR-036 | Client clearance of names: F-036 (decision 5) |
| SYN-MSY-03, SYN-MSY-13 | Synthetic Data Specification v1.3 | Out of scope | A-06 | F-020 |
| Constitution P10 | Constitution 1.6.0 | Covered | FR-035 | - |
| FE-12 | Front-end standard 2.7.0 | Covered | FR-021; Story 5 sc. 6 | - |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Engager (SRIH Engager) | Views commitments in scope; creates commitments (create "own": they are the owner); updates own and shared ones; moves their cards; gets reminders as owner. **Source**: FS 2.2, FS-COM-01; F-006 FR-004 | Their scopes and clearance |
| Relationship owner (SRIH Relationship Owner) | Views and creates commitments in scope; updates as F-006 FR-004 allows. **Source**: FS 2.2 | Their scopes and clearance |
| S&E lead (SRIH S&E Lead) | Creates and updates all commitments in scope; soft deletes and restores. **Source**: FS 2.2 | All in scope |
| Data steward (SRIH Data Steward) | Creates and updates commitments in scope; archives and restores. **Source**: FS 2.2 | Their scopes and clearance |
| Approver, Executive (SRIH Approver, SRIH Executive) | View only; may be named consulted or informed; cannot be owner. **Source**: FS 2.2 | Their scopes and clearance |
| Hub administrator | Changes the reminder schedule (setting); no business records by default. **Source**: FS 2.2, FS-ADM-01; F-006 FR-006 | Configuration only |
| Compliance reviewer, UST support administrator | No business records in this feature (F-006 FR-006); UST support is told of an unreadable schedule (FR-016). **Source**: FS 2.2 | None |
| Background service (service identity) | Reads which reminders are due, for F-032 to send (FR-016). **Source**: D18, D19 | Least permission, listed in the connector inventory (F-012) |
| Synthetic-data maintainer and tests | Rebuild the pack, seeds and answer key; play the cases. **Source**: SYN-SEED-01, SYN-KEY-06 | Synthetic data only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Commitment: title, made by, due date, status, source interaction | general (F-005 schema) | Existing | No |
| Commitment: description, closure note (and cancel reason, A-04) | sensitive (F-005 schema) | Existing | May mention people; invented only |
| Commitment: owner (responsible person) | general-personal (F-005 common fields) | Existing | Hub user |
| Commitment: consulted, informed | general-personal (to be classified at plan, DC-02) | New association (A-01) | Hub users |
| Reminder | general (reference and link; kind, days, title and due date only when the commitment is general; recipients as hub user references only, G2 condition 1) | New | Hub users, by reference only |
| Reminder schedule (setting) | general | Existing setting key `commitment.reminders` (A-01) | No |
| Link: person, commitment, role | general-personal (F-005 schema) | Existing | Yes; invented people only |
| Commitment answer-key entries | general; test-only | New | References invented people |

No opinion field (notes, sentiment, stakeholder views, relationship comment) is added or shown. A reminder carries no sensitive field (FR-015). Every commitment carries scope and sensitivity from creation (DC-01). (src: Data Classification and Privacy Standard v2.4.0; F-005 schemas)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | Hub to record store and back, as the signed-in user; the reminder answer read by the background service as its service identity (FR-016) | Commitments, links, consulted and informed users, the reminder schedule setting: list, search, read, create, update, soft delete, archive, restore | general, general-personal, sensitive | Catalogue release F; simulated only in this build |
| SYS-003 Microsoft Teams | CON-04 | Not used by this feature | Reminder messages: F-032 (Q1) | general | MVP; F-032 |
| SYS-002 Outlook mail | CON-02 | Not used by this feature | Reminder mail: F-032 (Q1) | general | MVP; F-032 |
| SYS-008 Power BI | CON-10 | Not used by this feature | Outstanding commitments on dashboards: F-027 | general, sensitive | MVP; F-027 |

**Source**: integration-catalogue.yaml v2.7.0 (SYS-006 acts as the signed-in user; SYS-003 class `general` only). SIM 3.2 @ Integration Simulation Specification v1.5 ("CON-02 Outlook mail, CON-04 Teams (notifications only): Reminders and the digest are sent on a schedule, to hub users only").

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-PERF-02, NFR-PERF-03 | Page load (3 s) and search (5 s) for 95% (NFR-001) |
| NFR-PERF-01 | Load at 200 users: F-036 |
| NFR-PERF-08 | 5-minute delivery of reminders: F-032 |
| NFR-UX-01, 03, 04, 05, 06, 09, 10 | Accessible, plain-English screens and messages; keyboard board moves; overdue never by colour alone |
| NFR-SEC-D03, NFR-SEC-D07 | Classification on every commitment; synthetic test data |
| NFR-DAT-01, NFR-DAT-06 | Change history; validation |
| NFR-DAT-10 | Keyword search on the list |
| NFR-RF-01 | Ring fence on every new surface, including reminders |
| NFR-INT-03, NFR-AVL-11, NFR-AVL-12 | Same reminder answer on a repeat run; failures reported; no change lost |
| NFR-INT-09, NFR-INT-10, NFR-INT-11, NFR-INT-13 | Mocks with no tenant; mock credentials; evidence from real services; nothing sent outside |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Commitments list and board, commitment page, person and organisation commitments lists, timeline entries, the Home "Due soon" card and count, and the reminder answer that feeds notifications. Ring-fencing and residency assessment (D14) before G3; each surface added to the ring-fencing test pack (FR-027) |
| Scores, ranks, profiles or records opinion about a person | No | Commitments record promises with a due date and status; nothing scores, ranks or rates a person. Overdue is a fact about a commitment. The owner filter lists commitments by owner but gives no count, ranking or measure per person |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006/CON-08 only. The CON-08 connector specification and the records mock specification (D11) are updated for any operation this feature adds. CON-04 and CON-02 are not used (Q1) |
| Needs live use of a system the catalogue marks `not_approved` | No | SYS-006 is `baseline`; no live use (decision 2) |
| The web app would call a service directly, not through the backend-for-frontend | No | All calls go through the backend-for-frontend |
| Sends anything to a person or system outside the organisation | No | Reminders go only to hub users; consulted and informed must be hub users (FR-006); delivery is F-032, to hub users only |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub or a mock. The coding agent writes the generator and its configuration, including invented commitment titles, descriptions, closure notes and reasons (FR-036, WVR-002). Assessment: an E09 check before G3 that the agent-written pack content is logged in the writing audit and screened |
| Adds a licence, service or usage charge | No | No new licence or service; commitments are in the record store's tables (F-005). The cost model (D13) states this as zero, with the reason |
| Touches a regulatory obligation | Yes | Potential rows: REG-001 (ring fence on new surfaces), REG-003 (data about people: owner, consulted, informed), REG-007 (commitment history and closure notes as evidence; To confirm). The compliance owner decides applicability; this spec decides none |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption (Observed) | Existing parts from F-005, F-006, F-008, F-010, F-012 to F-014, F-016, F-048, F-050 to F-052 are reused; due date and status are not required by the F-005 schema, so the plan raises a change at G3 | Tech lead | G3 |
| A-02 | Assumption | The Local pack only; the Pilot pack is not built here | Product owner | G2 |
| A-03 | Assumption | FS-COM-02's "6.16" means 6.17 (Notifications) | Product owner | G2 |
| A-04 | Assumption | The cancel reason is kept in the closure note field | Architect | G3 |
| A-05 | Assumption | "Stakeholder it was made to" is worked out from links | Product owner | G2 |
| A-06 | Assumption | AI-proposed and AI-spotted commitments are F-020 and Release 2 | Product owner | G2 |
| A-07 | Assumption | The 3 plan commitments stored as "overdue" are stored as Open or In progress; the plan lists every test that reads the stored word | Tech lead | G3 |
| A-08 | Assumption | This feature fills the Home "Due soon" row only, not "Needs attention" or "Recent changes" | Product owner | G2 |
| P-01 | Proposal | "Weekly while overdue" counts from the on-the-day reminder (D+7, D+14, …); no reminder date that already passed is made up | Product owner | G2 |
| P-02 | Proposal | Owner rule of F-014 FR-015 and F-023 FR-007 applies to commitments (FR-005) | Product owner | G2 |
| P-03 | Proposal | A reminder holds only reference, link and recipients, plus title, due date, kind and days for a general commitment only (FR-015) | Security lead | G2 |
| P-04 | Proposal | Overdue is not a board move target; an overdue card stays in Overdue (FR-020) | Product owner | G2 |
| P-05 | Proposal | "Due this week" on Home is the Monday-to-Sunday week holding today (FR-031) | Product owner | G2 |
| P-06 | Proposal | The 64 named pack cases (62 + 2 by G2 condition 1) are added as test cases beyond the Local plan's 20 (FR-032 item 11) | Product owner | G2 |
| Q1 to Q5 | Defaults confirmed at G2 (condition 4) | See Clarifications and `clarifications-pending.md` | Product owner; security lead for Q5 | G2 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Commitment, made by, owner (of a commitment), consulted, informed, open, closed, overdue, due soon, reminder, reminder schedule, closure note | **Proposed for the glossary**; owner: glossary owner. Not in the approved glossary (it holds placeholders only); defined in this spec's Terms paragraph from FS 5.2, FS-COM-01 to 04, FS 5.4, FS 8.4 |
| Hub user, seeded user, answer key | Defined in the F-004 and F-048 specs |
| Access probe, canary sweep, one start command | Defined in the F-016 spec (proposed glossary terms) |
| Role, scope, sensitivity, responsible person | Defined in FS 2.2, FS-ACC-03, FS-ACC-04, FS-DM-08 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-021 brief, 2026-12-08 | Not a file |
| `AGENTS.md` | Repository instructions | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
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
| `features.yml` | Backlog | `3b3e0837f49a` |
| `governance/standards/frontend-standard.md` | 2.7.0 (FE-12) | `b8e12203c5c5` |
| `specs/006-access-model/spec.md` | F-006 spec (merged; FR-004, FR-006, FR-027, FR-029) | `96fd3dc3aafd` |
| `specs/012-background-service-and-scheduled/spec.md` | F-012 spec (merged; reminders: F-032) | `c5c7fc6d6cfa` |
| `specs/014-stakeholder-register-and-organisation/spec.md` | F-014 spec (merged; FR-003, FR-004, FR-010, FR-015) | `80f19385b670` |
| `specs/016-interaction-history/spec.md` | F-016 spec (merged; FR-003, FR-025, FR-035) | `5e899892bce6` |
| `specs/023-risk-and-escalation-register/spec.md` | F-023 spec (merged; FR-007, FR-019) | `48f3da5ac64c` |
| `specs/050-design-system-and-modern/spec.md` | F-050 spec (merged; FR-035, FR-055, FR-059, A-03) | `ea5835680ebf` |
| `specs/050-design-system-and-modern/implementation-notes.md` | F-050 ("board column rule") | `a5f6748041ee` |
| `specs/051-design-system-families-for/spec.md` | F-051 spec (merged; FR-040, FR-041, FR-051, FR-055, A-06) | `bc2126e91d5f` |
| First F-051 spec, commit `e90b42d` | FR-001 to FR-007, Story 1 (read in this session) | `e8e1218eda3d` (as cited in `moved-out.md`) |
| `specs/051-design-system-families-for/review/moved-out.md` | F-051 hand-off | `7e50e984910d` |
| `specs/051-design-system-families-for/clarifications-pending.md` | F-051 Q5 (accepted at G2) | `327cc08bfb29` |
| `specs/051-design-system-families-for/architecture/ADR-F051-01-home-cards-and-header-controls-as-framework-registries.md` | F-051 ADR | `8b562bd3bcbc` |
| `packages/canonical-model/schemas/commitment.schema.json` | F-005 (read in this session) | `3c0f2c9ad26b` |
| `packages/canonical-model/schemas/link.schema.json` | F-005 (read in this session) | `dba4ef3861ef` |
| `data/synthetic/hub-records.ts` | Records seed generator (read in this session) | `c06b6122c07d` |
| `data/synthetic/local-interactions.ts` | Local pack commitments (read in this session) | `9d943e269fb7` |
| `data/synthetic/config/local-generation-plan.json` | Local plan (read in this session) | `a49a13715dcd` |
| `data/synthetic/config/pack.json` | T = 2026-12-01 (read in this session) | `215b818992a2` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |

## Gate status

G2: not approved (filled only by the approval record)
