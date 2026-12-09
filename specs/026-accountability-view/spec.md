# Feature Specification: Accountability view

**Feature Branch**: `sdd/F-026`

**Created**: 2026-12-10

**Status**: Draft, for the spec gate (G2). Four questions carry assumed defaults, pending review.

**Input**: User description: "Feature F-026 - Accountability view. Create the feature with --number 26 --short-name accountability-view. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.11. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated"

## Clarifications

### Session 2026-12-10 (specify, no person available)

Four questions were raised (`clarifications-pending.md`). Each has a recommended default, applied below under `prompts/clarify-headless.md` step 3. Nobody has decided them; the reviewer confirms or changes each at G2.

- Q1: Issues are one of the three things FS-ACV-01 puts in the view, but the issues feature (F-022) is not built: the baseline gives no issue statuses and there is no issue page yet. How does the view hold issues now? → **Default A** (assumed - pending review): the view shows the issues already in the record store, with their title, owner and status. An issue counts as closed when its stored status is "closed", and as open otherwise, until F-022 sets the issue statuses, which this view then follows. An issue card links to the issue page once F-022 provides it, and until then it is not a link. Applied in FR-002, FR-008, Story 1 sc. 5, Story 3 sc. 6.
- Q2: What are the board's columns, and can a card be moved on it? → **Default A** (assumed - pending review): the columns are Open, In progress, Overdue and Closed. Each item goes in a column by the rule of its own type (FR-007), and Cancelled commitments go in no column. The board is read-only: status changes are made where each type is managed (F-021 board, F-023 register, F-022). Applied in FR-007, FR-008, Story 3.
- Q3: What does "by owner" and "for a stakeholder" mean, and may the view count items per owner? → **Default A** (assumed - pending review): the list is grouped by owner. Each group heading names the owner and gives no count, and groups are ordered by owner name, never by how many items each owner holds. The stakeholder filter takes one person or one organisation; an organisation brings in the items linked to its people. Applied in FR-004, FR-005, FR-014, Story 1, Story 2 sc. 2, Governance flags.
- Q4: FS-ACV-02's cards show a due date, but FS 5.2 gives issues and risks no due date. → **Default A** (assumed - pending review): a commitment card shows its due date. An issue or risk card shows "No due date" in words, and no field is added. Only commitments can be overdue or due soon. Applied in FR-001, FR-003, FR-007, Story 3 sc. 2.

## User Scenarios & Testing

Terms: an **accountability item** is an issue, a commitment or a risk, as held in the record store (FS 5.2 `srih_issue`, `srih_commitment`, `srih_risk`). An item's **owner** is its responsible person (FS-DM-08: "'Owner' in this document means the responsible person"). A **stakeholder** is an external person or an organisation (FS 5.1, FS 5.2). An item is **linked to** a person when it has a link to that person, and to an organisation when it has a link to one of that organisation's people (as F-014 FR-003 and FR-004 list them). An item is **open** or **closed**, and a commitment is **overdue** or **due soon**, by the rules of its own type (FR-002, FR-003). An item a user **may open** is one the access model (F-006) returns to that user. **Hub user**, **seeded user** and **answer key** are as defined in the F-004 and F-048 specs. (src: FS 5.1, FS 5.2, FS-DM-08, FS-ACV-01 @ Functional Specification v1.5)

### User Story 1 - See who owns what for a stakeholder (Priority: P1)

An engager or S&E lead preparing to meet a stakeholder opens the accountability view and picks that stakeholder. On one screen they see every open issue, commitment and risk linked to that stakeholder, grouped by the person who owns each one.

**Source**: FS-ACV-01 and its acceptance ("A user can answer 'who owns what' for a stakeholder on one screen"), FS 9.4 S12 ("Combined list and board of issues, commitments, risks by owner"), FS 9.3 (navigation: Engagement, Accountability) @ Functional Specification v1.5.

**Why this priority**: The view is how the hub answers "who owns what" across three kinds of work. Owners of commitments and risks are recorded by F-021 and F-023, but no single place shows them together. **Source**: FS-ACV-01 @ Functional Specification v1.5; FS 12 (BR-28 "Accountable owners") @ Functional Specification v1.5.

**Independent Test**: **Proposal**. As each seeded user of the answer key, open the view with the answer key's stakeholder filters, then compare the rows, owner groups and order with the answer key.

**Acceptance Scenarios**:

1. **Given** a seeded engager and a stakeholder linked to open issues, commitments and risks with four different owners, **When** they open the accountability view and choose that stakeholder, **Then** one screen lists every open item linked to that stakeholder that they may open, grouped by owner. Each row shows its type with an icon and a word ("Issue", "Commitment", "Risk"), title, owner, due date and status. **Source**: FS-ACV-01 and its acceptance, FS 9.4 S12 @ Functional Specification v1.5; Q3 (assumed).
2. **Given** that list, **When** it is shown, **Then** owner groups are in owner-name order, and each heading names the owner and holds no count. Within a group, overdue items come first under "Overdue", then due-soon items under "Due soon", then the rest. **Source**: FS 9.4 S12 @ Functional Specification v1.5; F-050 FR-035; Q3 (assumed).
3. **Given** an organisation chosen as the stakeholder, **When** the list is shown, **Then** it holds the items linked to any of that organisation's people that the user may open, each item once. **Source**: FS-ACV-01 @ Functional Specification v1.5; F-014 FR-004; Q3 (assumed).
4. **Given** the default view, **When** it opens, **Then** it lists open items only: commitments that are Open or In progress, risks that are Open, and issues that are not closed. Closed items are listed only when the user chooses to include them. **Source**: F-021 FR-010, F-023 FR-006; Q1 (assumed).
5. **Given** an issue in the record store, **When** it is listed, **Then** it shows its title, owner and stored status. It counts as closed when its status is "closed", and as open otherwise. Its row opens the issue page once F-022 provides one, and until then the row is not a link. **Source**: FS-ACV-01, FS 5.2 (`srih_issue`) @ Functional Specification v1.5; Q1 (assumed).
6. **Given** a commitment or risk row, **When** the user chooses it, **Then** the commitment page (F-021) or risk page (F-023) opens. **Source**: FS 9.4 S8, S11 @ Functional Specification v1.5; F-021 FR-023, F-023 FR-008.
7. **Given** a user whose role may open no issue, commitment or risk (hub administrator, compliance reviewer, UST support administrator), **When** they look for the view, **Then** it is not in their navigation, and a direct request for it is refused with a plain-English message. **Source**: FS 2.2, FS-ACC-01 @ Functional Specification v1.5; F-006 FR-006.
8. **Given** a seeded user and filters that match nothing they may open, **When** the view is shown, **Then** it shows the empty state in one sentence with one action to clear the filters, and no count. **Source**: FS 9.5 ("Empty state") @ Functional Specification v1.5; F-023 FR-019.
9. **Given** the records mock set to down, slow (10-second delay), throttled (HTTP 429), bad data or duplicate, **When** the user opens or filters the view, **Then** they are told in plain English that the hub is busy or the list could not load, and offered a retry. No item is shown twice. **Source**: NFR-UX-10 @ Non-Functional Specification v1.5; SIM-MCK-05, IT-121 @ Integration Simulation Specification v1.5.
10. **Given** the Local pack in simulated mode, **When** the pipeline's timing test opens the list and the board and applies the answer key's filters, **Then** at least 95% of loads complete within 3 seconds, and at least 95% of filtered views within 5 seconds. **Source**: NFR-PERF-02, NFR-PERF-03 @ Non-Functional Specification v1.5; NFR-001 (**Proposal** for the method).

---

### User Story 2 - Filter by owner, stakeholder, role and status (Priority: P1)

A user narrows the view to one owner, one stakeholder, one role or one status, or any mix of them, and sees the active filters stated in words.

**Source**: FS-ACV-01 ("filterable by owner, stakeholder, role and status"), FS-ROL-01, FS-DM-05 @ Functional Specification v1.5.

**Why this priority**: The four filters are named in FS-ACV-01. The role filter is how the hub answers "what do we owe the Regulator" (FS-ROL-01 acceptance). **Source**: FS-ACV-01, FS-ROL-01 @ Functional Specification v1.5.

**Independent Test**: **Proposal**. For each filter combination in the answer key and each seeded user, compare the listed items with the answer key.

**Acceptance Scenarios**:

1. **Given** the owner filter set to one hub user, **When** applied, **Then** the view lists only items whose owner is that user, of all three types. The owner choices are only hub users who own at least one item the viewer may open. **Source**: FS-ACV-01, FS-DM-08 @ Functional Specification v1.5.
2. **Given** the stakeholder filter, **When** the user searches for a person or organisation, **Then** only stakeholders they may open are offered. A stakeholder they may not open is never offered or named, and a direct request naming one gives the same result as a stakeholder that does not exist. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-006 FR-029; Q3 (assumed).
3. **Given** the role filter set to "Regulator", **When** applied, **Then** the view lists only items with a link in the Regulator role. The match is worked out only over links the user may open, and it is offered for every stakeholder role and client role. **Source**: FS-DM-05, FS-ROL-01 and its acceptance ("Selecting 'Regulator' shows only artefacts with a Regulator link") @ Functional Specification v1.5.
4. **Given** the status filter, **When** the user chooses Open, In progress, Overdue, Due soon or Closed, or chooses to include closed items, **Then** the view lists the items each type's rule puts in that status (FR-002, FR-003). **Source**: FS-ACV-01 @ Functional Specification v1.5; F-021 FR-010, FR-012; F-023 FR-006.
5. **Given** two or more filters, **When** applied together, **Then** an item is listed only if it meets every one, and the active filters are stated in words above the list with a way to clear each. **Source**: FS-ACV-01 @ Functional Specification v1.5; design reference section 1.3 (filters "with the active filter stated in words").
6. **Given** a retired role on an existing link, **When** the role filter is offered, **Then** the retired role can still be chosen to find items that hold it. **Source**: BRU-09, FS-ADM-02 @ Functional Specification v1.5.
7. **Given** a saved link to the view whose stakeholder filter names a person the user may no longer open, **When** they follow it, **Then** that filter is dropped, the view says in plain English that one filter could not be applied without naming it, and the other filters still apply. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; FR-006 (**Proposal** for the message).

---

### User Story 3 - See the view as a card board by status (Priority: P1)

A user switches the view to a board. Each issue, commitment and risk is a card in its status column, showing its type, title, owner and due date.

**Source**: FS-ACV-02 and its acceptance ("Cards show type, title, owner, due date"), FS 9.4 S12 @ Functional Specification v1.5.

**Why this priority**: FS-ACV-02 requires the board. It shows at a glance what is overdue and what is still open across the three types. **Source**: FS-ACV-02 @ Functional Specification v1.5.

**Independent Test**: **Proposal**. For each seeded user and each filter in the answer key, compare the board's columns and cards with the answer key.

**Acceptance Scenarios**:

1. **Given** the board, **When** shown, **Then** it has the columns Open, In progress, Overdue and Closed. An overdue commitment is in Overdue whatever its status. Other open commitments are in Open or In progress by status, Done commitments are in Closed, and Cancelled commitments are in no column. Open risks are in Open, and closed risks in Closed. Issues are in Open or Closed by FR-002. **Source**: FS-ACV-02, FS 9.4 S8 @ Functional Specification v1.5; F-021 FR-019; Q2 (assumed).
2. **Given** a card, **When** shown, **Then** it carries its type strip with an icon and a word, its title, its owner's initials avatar and name, and its due date. An issue or risk card shows "No due date". It also carries its status pill. **Source**: FS-ACV-02 acceptance @ Functional Specification v1.5; F-050 FR-032; Q4 (assumed).
3. **Given** the board, **When** the user chooses "Show as table", **Then** the same items are shown in the same order, and the board applies the same filters as the list. **Source**: F-050 FR-032; F-021 FR-019.
4. **Given** a column holding more than 25 items the user may open, **When** shown, **Then** it shows the first 25 and then a link "Show all <n> in the table", which opens the table filtered to that column; n is counted only over items the user may open. **Source**: F-013 FR-009; F-021 FR-021; FS 9.8 @ Functional Specification v1.5.
5. **Given** any card, **When** the user tries to drag it, or a move request is sent to the hub, **Then** nothing moves and nothing changes. The board offers no move by pointer or keyboard, and a move request is refused. **Source**: FS-ACV-02 @ Functional Specification v1.5; FS-ACC-02; Q2 (assumed).
6. **Given** a card, **When** chosen by pointer or keyboard, **Then** it opens the record as in Story 1 sc. 5 and 6. **Source**: Q1 (assumed); F-021 FR-023, F-023 FR-008.
7. **Given** the board, **When** used by keyboard alone, **Then** every column and card can be reached, with a visible focus indicator. Each column heading states in words the number of its items the user may open. **Source**: NFR-UX-05 @ Non-Functional Specification v1.5; F-050 FR-030.
8. **Given** the list and the board in the light, dark and contrast themes, **When** checked against the hub theme, **Then** all of the following hold:
   - they use only F-050 tokens and F-051 components, with no colour, size or spacing literal;
   - every text pair passes 4.5:1 contrast (3:1 for large text and interface parts);
   - type, status, overdue and sensitivity each carry an icon and a word;
   - at under 768 px the board and list follow FS 9.7;
   - the G5 pack holds the six screenshots.

   **Source**: FS 9.5, FS 9.7 @ Functional Specification v1.5; NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-06 @ Non-Functional Specification v1.5; F-051 FR-051; FR-013.

---

### User Story 4 - Only what I may open (Priority: P1)

A Network-scope user never sees, by any route, an item from the Retail-facing scope or one above their clearance. Nothing in the view hints that such an item exists: no row, card, count, owner name, stakeholder name or filter value.

**Source**: FS section 4, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; NFR-RF-01 @ Non-Functional Specification v1.5.

**Why this priority**: The view gathers three record types onto one screen. If it leaked, it would show more than any single register does. **Source**: FS section 4 ("The same rules apply to screens, documents, reports and AI") @ Functional Specification v1.5; DC-05 @ Data Classification and Privacy Standard v2.4.0.

**Independent Test**: **Proposal**. Run the view, every filter and every board column as each seeded user, then run the canary sweep and the access probe over every route the feature adds.

**Acceptance Scenarios**:

1. **Given** a Network-scope user and a stakeholder linked to an item in the Retail-facing scope that carries a canary phrase, **When** they view that stakeholder's items, **Then** the item, its canary, its owner (as owner of that item) and any count that includes it are absent from the list, the board, the column headings and the filter values. **Source**: FS-ACC-03 acceptance @ Functional Specification v1.5; IT-30 @ Integration Simulation Specification v1.5.
2. **Given** a user without Ministerial – restricted clearance and a restricted item linked to a stakeholder they may open, **When** they view that stakeholder, **Then** the restricted item is absent by every route, including a direct link. **Source**: FS-ACC-04 and its acceptance @ Functional Specification v1.5.
3. **Given** a stakeholder whose only linked items the user may not open, **When** that stakeholder is chosen, **Then** the empty state shows, the same as for a stakeholder with no items, with no count. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-023 FR-019.
4. **Given** a user who may open a restricted item, **When** the view lists it, **Then** it carries the sensitivity badge, and the read is logged with user, time and record. **Source**: FS 9.3 ("A sensitivity badge shows on every restricted record"), FS-ACC-08 @ Functional Specification v1.5.
5. **Given** soft-deleted and archived items, **When** any user views the list or board, **Then** they are absent. **Source**: BRU-10 @ Functional Specification v1.5; F-021 FR-011; F-023 FR-009.
6. **Given** the records mock with its copy of the access rules, **When** the access probe runs every route this feature adds as each seeded user, **Then** it finds no item outside that user's scope or clearance. **Source**: SIM-MCK-16, IT-109 @ Integration Simulation Specification v1.5.

---

### User Story 5 - Every case can be tested from the synthetic data pack (Priority: P1)

Every scenario above runs on data that the pack generator produces, with a known right answer, and the same data seeds the records mock.

**Source**: F-026 brief; SYN-PRN-04, SYN-KEY-01, SYN-KEY-06, SYN-SEED-01 @ Synthetic Data Specification v1.3; SIM-DAT-10 @ Integration Simulation Specification v1.5.

**Why this priority**: No test data is written by hand, and SYN 12.2 has no row for FS-ACV. Without the new pack cases no other story can be tested. **Source**: F-026 brief; SYN 12.2 @ Synthetic Data Specification v1.3; NFR-SEC-D07 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal**. Build the pack twice from the same configuration, compare the builds, run the pack checks, and confirm every case of FR-018 has an answer-key entry.

**Acceptance Scenarios**:

1. **Given** the extended generator, **When** the pack is built, **Then** it holds every case listed in FR-018 in the counts stated, each with an answer-key entry written before the item. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.
2. **Given** two builds from the same configuration, **When** compared, **Then** they are identical, and the records seed matches the pack's items and counts. **Source**: SYN-PRN-07, SYN-CHK-15, SYN-CHK-16 @ Synthetic Data Specification v1.3.
3. **Given** the extended pack, **When** the automated checks run, **Then** every check passes:
   - every person is invented;
   - every email uses the two simulation domains;
   - no barred identifier appears;
   - every item is marked as simulated data;
   - the Local pack counts still reconcile within 5%;
   - any content the coding agent wrote is in the writing audit and screened, with each generation logged.

   **Source**: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-CHK-02, SYN-CHK-08, SYN-CHK-11 @ Synthetic Data Specification v1.3.
4. **Given** the records mock seeded from the extended pack, **When** the contract tests and the five fault tests run in simulated mode through the one start command, **Then** every record-store operation this feature adds passes, with no tenant and no internet. **Source**: SIM-CON-08, SIM-MCK-05, IT-115 @ Integration Simulation Specification v1.5; constitution 1.6.0 P10.

---

### Edge Cases

- An item whose owner has left the client keeps that owner until it is changed (F-009). It is listed under that owner, and reassignment is F-031 (NFR-DAT-09).
- An item linked to no person is listed in the unfiltered view and under its owner. It is never under a stakeholder filter (FR-005).
- An item linked to two people of the chosen organisation is listed once (FR-005).
- An item linked to the chosen stakeholder in two roles is listed once, and both roles match the role filter (FS-DM-05).
- A commitment due today is not overdue. One due 7 days after today is due soon, and one due 8 days after today is neither (F-021 FR-012).
- An escalated risk stays in Open. Its escalation is shown on the risk page (F-023), not as a board column (**Proposal**).
- An issue whose stored status is neither "open" nor "closed" counts as open until F-022 defines the statuses, and its status pill shows the stored word (Q1).
- The record store is down, slow, throttled, returns bad data or sends a duplicate. The user is told plainly that the hub is busy or the list could not load, and what to do next (FR-016; IT-121).
- A user follows a saved link to the view whose filter names a person, organisation or owner they may no longer open. The filter is dropped with a plain-English line saying one filter could not be applied, without naming it (**Proposal**).

## Requirements

### Functional Requirements

**What the view shows**

- **FR-001**: Users who may open issues, commitments or risks MUST be able to open one accountability view listing together the issues, commitments and risks they may open. Each row MUST show the item's type (Issue, Commitment, Risk) with an icon and a word, its title, its owner's name, its due date and its status pill. A commitment MUST show its due date. An issue or risk MUST show "No due date" in words, and no due-date field is added to either (Q4, assumed - pending review). Positions, interactions and documents MUST NOT be listed. (src: FS-ACV-01, FS 9.4 S12, FS 5.2 (`srih_issue`, `srih_commitment`, `srih_risk`), FS-DM-08 @ Functional Specification v1.5)
- **FR-002**: Each type MUST be open or closed by its own rule:
  - A commitment is open when its status is Open or In progress, and closed when Done or Cancelled (F-021 FR-007, FR-010).
  - A risk is open when its status is Open, and closed when Closed (F-023 FR-006).
  - An issue is closed when its stored status is "closed", and open otherwise, until F-022 sets the issue statuses. After that, the view MUST use F-022's rule with no change to this view's other rules (Q1, assumed - pending review).

  The default view MUST list open items only, and closed items MUST be listed when the user chooses to include them. (src: FS-ACV-01 ("status"), FS 8.4 @ Functional Specification v1.5; F-021 FR-007, FR-010; F-023 FR-006)
- **FR-003**: A commitment MUST be overdue when it is open and its due date is before today in Canberra time. A commitment due today MUST NOT be overdue. A commitment MUST be due soon when it is open and its due date is today or up to 7 days after today. These are F-021 FR-012's rules, which this view MUST use. Issues and risks MUST NOT be shown as overdue or due soon (Q4, assumed - pending review). An overdue commitment MUST be shown with the overdue colour, the overdue icon and the word "Overdue" in the list and on the board. (src: FS-COM-03 acceptance ("overdue items show red in all views"), FS 8.4 @ Functional Specification v1.5; F-021 FR-012)
- **FR-004**: The list MUST be grouped by owner, with groups in alphabetical order of owner name. Each group heading MUST name the owner and MUST NOT hold a count, rank or any other measure of that person. Within each group:
  - overdue items come first under "Overdue";
  - then due-soon items under "Due soon";
  - then the rest by due date (earliest first), followed by items with no due date by title (**Proposal** for the order of the rest).

  The list MUST keep the place for the saved-views menu and MUST NOT show the menu until F-027 fills it (Q3, assumed - pending review). (src: FS 9.4 S12 ("by owner") @ Functional Specification v1.5; F-050 FR-031, FR-035; DC-09 @ Data Classification and Privacy Standard v2.4.0)

**Filters**

- **FR-005**: The view MUST offer four filters, which apply together:
  - **Owner**: the hub users who own at least one item the viewer may open.
  - **Stakeholder**: one external person or one organisation the viewer may open. For a person, the view lists items linked to that person. For an organisation, it lists items linked to any of its people, each item once (Q3, assumed - pending review).
  - **Role**: FS-DM-05's rule ("has role X" when any of its links has role X), for every stakeholder role and client role, retired roles included. It is worked out only over links the viewer may open.
  - **Status**: Open, In progress, Overdue, Due soon or Closed, with a choice to include closed items.

  An item MUST be listed only if it meets every active filter. The active filters MUST be stated in words, each with a way to clear it. (src: FS-ACV-01, FS-DM-05, FS-ROL-01 and its acceptance, BRU-09 @ Functional Specification v1.5; F-014 FR-003, FR-004; design reference section 1.3)
- **FR-006**: A filter value naming a person, organisation or hub user the viewer may not open MUST be treated as one that does not exist. It MUST NOT be offered, named or counted. When a saved or shared link carries such a value, the view MUST drop it and say in plain English that one filter could not be applied, without naming it (**Proposal** for the message). (src: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-006 FR-029; F-023 FR-019)

**Board**

- **FR-007**: The view MUST be available as a board with the columns Open, In progress, Overdue and Closed (Q2, assumed - pending review). Placement:
  - An overdue commitment MUST be in Overdue whatever its stored status.
  - Other open commitments MUST be in Open or In progress by status, and Done commitments in Closed. Cancelled commitments MUST be in no column (F-021 FR-019).
  - Open risks MUST be in Open, and Closed risks in Closed.
  - Open issues MUST be in Open, and closed issues in Closed (FR-002).

  Each card MUST show:
  - the type strip, with an icon and the word "Issue", "Commitment" or "Risk";
  - the title;
  - the owner's initials avatar and name;
  - the due date, or "No due date" (Q4);
  - the status pill.

  "Show as table" MUST show the same items in the same order. The board MUST apply the same filters as the list. (src: FS-ACV-02 and its acceptance, FS 9.4 S8, S12 @ Functional Specification v1.5; F-021 FR-019; F-050 FR-032)
- **FR-008**: The board and list MUST be read-only. No card MUST be offered a move by pointer or keyboard, no field MUST be editable in the view, and a move or change request sent to any route this feature adds MUST be refused with no change made (Q2, assumed - pending review). Choosing an item MUST open its record page: the commitment page (F-021 FR-023) or the risk page (F-023 FR-008). An issue MUST open the issue page once F-022 provides it. Until then an issue row or card MUST NOT be a link (Q1, assumed - pending review). (src: FS-ACV-02, FS-ACC-02 @ Functional Specification v1.5; F-021 FR-023; F-023 FR-008)
- **FR-009**: When a board column holds more than 25 items the user may open, it MUST show the first 25 and then a link "Show all <n> in the table". The link MUST open the table filtered to that column, with n counted only over items the user may open. The board MUST never load an unbounded set. (src: FS 9.8 @ Functional Specification v1.5; F-013 FR-008, FR-009; F-021 FR-021; FE-12 @ Front-end standard 2.7.0)

**Access**

- **FR-010**: Every row, card, column, group, filter value, total and heading MUST be worked out only over items, links, people and organisations the user may open. The view MUST NOT return, name, count or link to any other record, by any route including a direct link. A request for an item the user may not open MUST be refused with the same message as an item that does not exist. Every surface and route this feature adds MUST be added to the ring-fencing test pack and to the app canary sweep. (src: FS section 4, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; NFR-RF-01 @ Non-Functional Specification v1.5; IT-30 @ Integration Simulation Specification v1.5; DC-05 @ Data Classification and Privacy Standard v2.4.0; F-006 FR-027, FR-029)
- **FR-011**: The view MUST be in the navigation as "Accountability" under Engagement, and only for users whose roles may read issues, commitments or risks. These are SRIH Engager, Relationship Owner, S&E Lead, Approver, Data Steward and Executive. For any other user, the item MUST NOT be shown, and a request for the view MUST be refused with a plain-English message. (src: FS 9.3, FS 2.2, FS-ACC-01 @ Functional Specification v1.5; F-006 FR-004, FR-006)
- **FR-012**: Soft-deleted and archived items MUST NOT appear in the view. A restricted item MUST carry the sensitivity badge, and every read of a restricted item through the view MUST be logged with user, time and record. (src: BRU-10, FS 9.3, FS-ACC-08 @ Functional Specification v1.5; F-021 FR-011; F-023 FR-009)

**Presentation**

- **FR-013**: Type, status, overdue and sensitivity MUST each be shown with an icon and a word, never by colour alone. Dates MUST be shown as "27 Nov 2026" in Canberra time, and the word "scope" MUST NOT be shown to users. Every F-026 screen (list, board and its table) MUST:
  - be built from F-050's primitives and tokens and F-051's page, card and section-title components;
  - contain no colour, size or spacing literal;
  - match the one hub theme on the base (F-051 target, F-052 theme version 3).

  The G5 pack MUST show a screenshot of the list and the board in light, dark and contrast. (src: FS 9.5, FS 9.6 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; product owner decision 7 Dec 2026 (F-023 spec feedback 1, section 1); F-051 FR-051; F-052 brief; F-021 FR-030)
- **FR-014**: The list total and each board column heading MUST state in words the number of listed items the user may open, and no other number. Owner group headings MUST hold no number (FR-004; Q3). (src: F-050 FR-030; F-021 FR-021; F-023 FR-019, FR-020)
- **FR-015**: When nothing the user may open matches, the view MUST show the empty state: one sentence and one action, which clears the filters. It MUST be the same whether nothing exists or nothing is visible. (src: FS 9.5 ("Empty state: one sentence and one action") @ Functional Specification v1.5; F-023 FR-019)

**Messages and mocks**

- **FR-016**: Every message this feature shows MUST say what happened and what to do next, in plain English. When the record store is busy or unavailable, the user MUST be told so and offered a retry. (src: NFR-UX-09, NFR-UX-10 @ Non-Functional Specification v1.5; IT-121 @ Integration Simulation Specification v1.5)
- **FR-017**: Every record-store operation this feature adds MUST meet these rules:
  - the records mock offers it, with its copy of the access rules;
  - it has contract tests and a test for each of the five fault modes: down; slow (10-second delay); throttled (HTTP 429); bad data; duplicate;
  - it gives the same contract-test result in simulated and sandbox mode.

  Every screen and route this feature adds MUST be served by the project's one start command in simulated mode and reached by at least one test through it. Every route that returns records MUST also be run by the access probe. (src: SIM-MCK-05, SIM-MCK-15, SIM-MCK-16, SIM-CON-08, IT-109, IT-115 @ Integration Simulation Specification v1.5; constitution 1.6.0 P10)

**Synthetic data pack and answer key**

- **FR-018**: The pack generator MUST be extended so that the Local pack holds the cases below. They are generated by script, never by hand. The names and the choice of cast people are a **Proposal**; the plan confirms them. **S1** is one external person of the cast, in Network scope and General sensitivity, whose organisation has at least one other external person (**S2**).
  1. **Who owns what for S1** (12 items, each linked to S1, with owners spread over one seeded engager, one relationship owner, one S&E lead and one data steward, each owning at least one item):
     - Issues (3): `ACV-ISS-OPEN` (open); `ACV-ISS-CLOSED` (closed); `ACV-OPP-OPEN` (issue type opportunity, open).
     - Commitments (6): `ACV-COM-OPEN` (Open, due T+20); `ACV-COM-DUESOON` (Open, due T+3); `ACV-COM-INPROG` (In progress, due T+10); `ACV-COM-OVD` (Open, due T−3); `ACV-COM-DONE` (Done, with a closure note); `ACV-COM-CANC` (Cancelled, with a reason).
     - Risks (3): `ACV-RSK-OPEN` (Open); `ACV-RSK-ESC` (Open, escalated); `ACV-RSK-CLOSED` (Closed).

     The links use at least two stakeholder roles, and at least one item also has a client-side link in a client role. Every column of FR-007 is filled, and the Cancelled commitment is in none.
  2. **Organisation** (1): `ACV-ORG-PEER` (a commitment, open, linked to S2 and not to S1). With item 7's `ACV-TWO-PEOPLE`, choosing the organisation lists items linked to either person, each once.
  3. **Access** (3): `ACV-CANARY` (a Retail-facing issue linked to S1, carrying a canary phrase); `ACV-RESTRICTED` (a Ministerial – restricted commitment linked to S1); `ACV-HIDDEN-ONLY` (a Retail-facing risk that is the only item linked to a second external person, S3, in Network scope).
  4. **Removed** (2): `ACV-SOFTDEL` (a soft-deleted commitment linked to S1) and `ACV-ARCHIVED` (an archived risk linked to S1), each with links and history.
  5. **Roles** (2): `ACV-TWO-ROLES` (an issue linked to S1 by two links, in two different stakeholder roles); `ACV-RETIRED-ROLE` (a commitment linked to S1 by a link holding a retired role).
  6. **No stakeholder** (1): `ACV-NO-LINK` (an open risk linked to no person).
  7. **Organisation, two people** (1): `ACV-TWO-PEOPLE` (an open issue linked to both S1 and S2).
  8. **Totals**: the 22 items above (items 1 to 7) add 6 issues, 10 commitments and 6 risks to the records seed as new test cases (**Proposal**, as F-021 and F-023 did). For the board-paging case of FR-009, the 26 open commitments `COM-PAGE-01` to `COM-PAGE-26` that F-021 added are reused. Every other issue, commitment and risk already in the records seed stays as it is and is counted in the answer key's expected results for every view and filter.
  9. **Users**: among the seeded users already in the pack:
     - a Network user without Ministerial – restricted clearance;
     - a Network user with that clearance;
     - a Retail-facing user;
     - a user holding only SRIH Executive;
     - a hub administrator.

     The generator adds a seeded user only where one of these is missing.

  Every item that earlier features' tests rely on MUST NOT be changed or removed. (src: F-026 brief; SYN 9.3 (the scopes, sensitivity levels and stakeholder roles it names), SYN 9.6 (canaries), SYN 12.2 (no FS-ACV row), SYN-CHK-04 @ Synthetic Data Specification v1.3; SIM-DAT-06, SIM-DAT-08 @ Integration Simulation Specification v1.5; F-021 FR-032 item 10)
- **FR-019**: For each case of FR-018 and each seeded user who tests it, the answer key MUST record the following before the item is generated:
  - the expected list rows, owner groups and their order, and pinned groups;
  - the board columns and cards, with each column's count;
  - the result of each filter and filter combination the answer key names, covering each filter alone, owner with stakeholder, stakeholder with role, and each status;
  - the owner and stakeholder filter choices offered;
  - the outcome of each refused request: a move, a change, a direct link to a hidden item, and a filter naming a hidden person;
  - which reads are logged;
  - the backend each item is seeded into (SYS-006), with the expected result of each connector test that uses it.

  The answer key MUST NOT be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3)
- **FR-020**: The records seed built from the extended pack MUST carry each item's scope, sensitivity, responsible person and who may see it. It MUST also record the pack version, keep dates as offsets from T, and match the pack's items and counts. Two builds from the same pack and configuration MUST be identical. The Local pack counts of SYN 9.1 MUST still reconcile within 5%: 10 organisations, 40 people and 150 interactions. The new items MUST also meet these rules:
  - every person named in them is already in the cast;
  - emails use only the two simulation domains;
  - no government, financial or health identifier appears;
  - every item is marked as simulated data.

  Any title, description, state of play, closure note or reason that the coding agent writes into the generator's configuration MUST be written under WVR-002, recorded in the writing audit and screened as decision 5 sets. A record that fails a check MUST be fixed by changing the generator or its configuration and regenerating. Each generation MUST be logged. (src: SYN-SEED-01 to SYN-SEED-04, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16, SYN-PRN-07, SYN-TIM-01, SYN 9.1, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06 @ Synthetic Data Specification v1.3; SIM-DAT-01 to SIM-DAT-03 @ Integration Simulation Specification v1.5; baseline manifest decisions 4 and 5; WVR-002 @ governance/decisions)

### Non-Functional Requirements

- **NFR-001**: The list and board MUST load within 3 seconds for 95% of requests, and a filtered view MUST return within 5 seconds for 95% of requests. **Proposal** (the measurement method is not from the baseline, which names "Load test and production monitoring" and "Load test"): in this feature they are measured by an automated test in the pipeline, in simulated mode with the Local pack. The load test at 200 concurrent users is F-036. (src: NFR-PERF-01, NFR-PERF-02, NFR-PERF-03 @ Non-Functional Specification v1.5)
- **NFR-002**: Every screen this feature adds MUST:
  - meet WCAG 2.1 level AA;
  - keep text contrast at 4.5:1 or better (3:1 for large text and interface parts);
  - work by keyboard with a visible focus indicator;
  - never use colour as the only signal;
  - follow the responsive rules of FS 9.7: desktop 1200 px and over, full shell; tablet 768 to 1199 px, navigation collapses to icons; phone under 768 px, bottom bar;
  - use plain English at about a Year 8 reading level.

  (src: NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-UX-09 @ Non-Functional Specification v1.5; FS 9.7 @ Functional Specification v1.5)
- **NFR-003**: All test data MUST be synthetic, and the simulated suite MUST pass with no tenant and no internet. Mock results MUST NOT be treated as proof that the real record store enforces the rules. (src: NFR-SEC-D07, NFR-INT-09, NFR-INT-10, NFR-INT-11 @ Non-Functional Specification v1.5)

### Key Entities

- **Accountability item**: One issue, commitment or risk as the view shows it: type, title, owner, due date (commitments only), status, open or closed, overdue and due soon (commitments only), sensitivity. It is worked out from the existing tables and never stored. **Source**: FS 5.2, FS-ACV-01, FS-ACV-02 @ Functional Specification v1.5.
- **Issue, Commitment, Risk**: The existing tables (F-005 `srih_issue`, `srih_commitment`, `srih_risk`), with rules from F-021 and F-023, and from F-022 for issues once built. Nothing is added to them. **Source**: FS 5.2 @ Functional Specification v1.5.
- **Link**: A person-to-artefact connection with one role (existing, F-005 `srih_link`), used by the stakeholder and role filters. **Source**: FS 5.2, FS-DM-05 @ Functional Specification v1.5.
- **Accountability answer-key entry**: The expected results of FR-019 for one case and one seeded user. Test-only. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For every stakeholder filter in the answer key and every seeded user, a user can answer "who owns what" from one screen. In 100% of cases the list's items, owner groups and order equal the answer key, and 0 owner group headings hold a count. (src: FR-001, FR-004, FS-ACV-01 acceptance)
- **SC-002**: For 100% of the answer key's filters and combinations, for every seeded user, the listed items equal the answer key. 0 owner or stakeholder choices name a person the user may not open. (src: FR-005, FR-006)
- **SC-003**: For 100% of the answer key's items, the board column equals the answer key, and 100% of cards show type, title, owner and either a due date or "No due date". 0 Cancelled commitments appear on a column, 0 commitments due today show as overdue, and 0 columns load more than 25 cards. (src: FR-002, FR-003, FR-007, FR-009)
- **SC-004**: 0 moves or changes succeed through any route this feature adds. 100% of commitment and risk items open their record page. 0 issue items are links until F-022 provides an issue page. (src: FR-008)
- **SC-005**: 0 items the user may not open appear in any row, card, column count, list total, filter value or owner group, or open by direct link. The canary sweep finds 0 canaries outside their scope, and the access probe finds 0 records outside the user's scope on any route this feature adds. 100% of reads of restricted items through the view are logged. (src: FR-010, FR-012)
- **SC-006**: 0 users without a role that may read issues, commitments or risks see the navigation item or open the view. (src: FR-011)
- **SC-007**: In the pipeline test in simulated mode, at least 95% of list and board loads complete within 3 seconds, and at least 95% of filtered views within 5 seconds. (src: NFR-001)
- **SC-008**: 100% of the cases in FR-018 are in the pack in the counts stated (22 new items: 6 issues, 10 commitments, 6 risks), each with an answer-key entry. Two builds are identical, the Local pack counts reconcile within 5%, and all pack safety checks pass. (src: FR-018 to FR-020)
- **SC-009**: 100% of the record-store operations this feature adds pass their contract tests and five fault tests in simulated mode, and every route it adds is reached through the one start command. (src: FR-017)
- **SC-010**: Both F-026 screens contain 0 colour, size or spacing literals. The G5 pack holds light, dark and contrast screenshots of the list and the board. (src: FR-013)

## Assumptions

- **A-01 — Existing parts reused (Observed)**: The following were read in this session:
  - **Issue schema**: the issue table exists from F-005 (`packages/canonical-model/schemas/issue.schema.json`). It holds title, issueType (issue, opportunity, sensitivity, emerging-topic), category, stateOfPlay and description (class sensitive), and status as free text of at most 50 characters. It includes the responsible person, scope and sensitivity.
  - **Link schema**: the link schema lists `srih_issue`, `srih_commitment` and `srih_risk` as artefact tables.
  - **Records seed**: the seed (`data/synthetic/seeds/sys-006.json`, pack 2.16.0) holds 260 issue rows, with stored statuses "open" in 256 rows and "closed" in 4. It also holds 176 commitment rows, 118 risk rows and 1,540 link rows. These are row counts, found by text search; distinct items are counted at plan stage.
  - **Reused features**: commitments and their rules come from F-021, risks and their rules from F-023, and rights from F-006 (FR-004, FR-006, FR-029). The list, paging and record-page building blocks come from F-013, the person and organisation item lists from F-014, and the board, pinned groups, type strips and theme from F-050 to F-052.

  (src: files read in this session)
- **A-02 — Local pack**: This feature extends the Local pack (SYN 9.1), the only pack built so far (F-048). The Pilot pack is not part of this feature. (src: SYN 9.1, SYN 9.2 @ Synthetic Data Specification v1.3)
- **A-03 — Owner is the responsible person**: For every type, "owner" is the responsible person of FS-DM-08. For a commitment it is not the consulted or informed users (F-021 FR-006), and for a stakeholder it is not the relationship owner of FS-REG-06. (src: FS-DM-08, FS-REG-06, FS-COM-02 @ Functional Specification v1.5)
- **A-04 — "Type" on a card**: The "type" on FS-ACV-02's card is the kind of item (Issue, Commitment or Risk). An issue's own type (issue, opportunity, sensitivity, emerging topic) belongs to the issues feature's screens (FS-POS-01, F-022). (src: FS-ACV-02, FS-POS-01 @ Functional Specification v1.5)
- **A-05 — No new record-store data**: The view reads existing tables and adds no field, table or setting. If the plan finds that a new record-store operation is needed, it is listed for the CON-08 and records mock specifications (D11). Any schema change needs an ADR and a G3 change request. (src: AGENTS.md "Rules")

## Dependencies

| Feature | What F-026 needs from it | State |
|---|---|---|
| F-005 Record store connector and data model | Issue, commitment, risk and link tables; CON-08; records mock and seed | Merged |
| F-006 Access model | Role and action rights; scope and sensitivity rules; totals over visible records; ring-fencing test pack | Merged |
| F-008 Audit, labels, security monitoring | Read logging of restricted records | Merged |
| F-010 Web app shell | Navigation ("Accountability" under Engagement), layout, error and empty states | Merged |
| F-013 Record screens framework | List, paging (25 per page) and filter building blocks; the one start command | Merged |
| F-014 Stakeholder register | People, organisations and which people belong to an organisation | Merged |
| F-021 Commitments and obligations | Commitment statuses, open, overdue and due-soon rules, the board column rule, commitment page; `COM-PAGE-01` to `COM-PAGE-26` | Merged |
| F-023 Risk and escalation register | Risk statuses and the risk page | Merged |
| F-048 Local data pack | The generator, cast and reconciliation this feature extends | Merged |
| F-050, F-051, F-052 Design system and theme | Primitives, tokens, board, pinned groups, type strips, page and card components, theme version 3 | Merged |
| F-022 Issues, positions and message library | Issue statuses and the issue page | Not built. This spec does not wait for it (Q1) |

Features that build on this one: F-022 (its issue statuses and page plug into FR-002 and FR-008), F-027 (saved views; dashboards by owner), F-036 (load test).

## Baseline decisions applied

| Decision | Where it applies in this spec |
|---|---|
| 1 — Auto mode for AI output is not built | Not applicable: no AI output |
| 2 — Pilot on mocks and synthetic data; no connector switched to live | FR-017 (simulated in this build; sandbox run by a person) |
| 3 — Integration console | Not applicable |
| 4 — The coding agent writes invented content only under WVR-002 | FR-020 |
| 5 — Names screened against a test list only | FR-020: people come only from the cast; any new invented text is screened |
| 6 — Pilot in a UST Azure environment in Australia | No new hosting or setting |

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row.

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope parts |
|---|---|---|---|---|
| FS-ACV-01 | Functional Specification v1.5 | Covered | FR-001 to FR-006, FR-010; Story 1 sc. 1 to 6, 8; Story 2 sc. 1 to 7; SC-001, SC-002 | Issue statuses and issue page: F-022 (Q1) |
| FS-ACV-02 | Functional Specification v1.5 | Covered | FR-007 to FR-009; Story 3 sc. 1 to 7; SC-003, SC-004 | - |
| FS 6.11 | Functional Specification v1.5 | Covered | Stories 1 to 3 | - |
| FS 9.4 S12 | Functional Specification v1.5 | Covered | FR-001, FR-004, FR-007; Story 1 sc. 1, 2; Story 3 sc. 1 | - |
| FS 9.4 S8, S11 | Functional Specification v1.5 | Covered in part | FR-007 (column rule), FR-008 (opens the pages); Story 1 sc. 6 | The screens themselves: F-021, F-023 |
| FS 9.3 | Functional Specification v1.5 | Covered | FR-011, FR-012; Story 1 sc. 7; Story 4 sc. 4 | - |
| FS 9.5, 9.6, 9.7, 9.8 | Functional Specification v1.5 | Covered | FR-009, FR-013, FR-015, NFR-002; Story 1 sc. 8; Story 3 sc. 4, 8 | - |
| FS 5.1, FS 5.2 (`srih_issue`, `srih_commitment`, `srih_risk`, `srih_link`) | Functional Specification v1.5 | Covered | Key Entities; FR-001, FR-005; Story 1 sc. 5 | Tables themselves: F-005 (A-05) |
| FS 8.4 | Functional Specification v1.5 | Covered | FR-002, FR-003 (by F-021's rules); Story 2 sc. 4 | Lifecycle itself: F-021 |
| FS-COM-03 (overdue in all views) | Functional Specification v1.5 | Covered in part | FR-003; Story 3 sc. 1; SC-003 | Reminders: F-021, F-032 |
| FS-COM-02 | Functional Specification v1.5 | Out of scope | Cited in A-03 only | Consulted and informed: F-021 |
| FS-POS-01 | Functional Specification v1.5 | Out of scope | Cited in A-04 only | Issue types and screens: F-022 |
| FS-DM-05, FS-ROL-01 | Functional Specification v1.5 | Covered in part | FR-005; Story 2 sc. 3; SC-002 | Role filters on other views and the role lens chip: F-015 |
| FS-DM-08 | Functional Specification v1.5 | Covered | FR-001, FR-004, FR-005; A-03 | - |
| FS-REG-06 | Functional Specification v1.5 | Out of scope | Cited in A-03 only | Relationship owners: F-014 |
| FS 12 (BR-28) | Functional Specification v1.5 | Out of scope | Cited for the priority of Story 1 | Met by FS-REG-06: F-014 |
| FS 2.2, FS-ACC-01, FS-ACC-02 | Functional Specification v1.5 | Covered | FR-008, FR-011; Story 1 sc. 7; Story 3 sc. 5; SC-004, SC-006 | Rights themselves: F-006 |
| FS section 4, FS-ACC-03, FS-ACC-04 | Functional Specification v1.5 | Covered | FR-006, FR-010; Story 2 sc. 2; Story 4 sc. 1 to 3; SC-005 | The access model itself: F-006 |
| FS-ACC-08 | Functional Specification v1.5 | Covered | FR-012; Story 4 sc. 4; SC-005 | Logging mechanism: F-006, F-008 |
| FS-ADM-02, BRU-09 | Functional Specification v1.5 | Covered in part | FR-005 (retired roles can be filtered); Story 2 sc. 6 | Role list admin: F-034 |
| BRU-10 | Functional Specification v1.5 | Covered | FR-012; Story 4 sc. 5 | - |
| Design reference section 1.3 (active filter stated in words) | Design reference, draft 30 Nov 2026 | Covered | FR-005; Story 2 sc. 5 | - |
| Product owner decision 7 Dec 2026 (one theme); F-051 FR-051; F-052 theme version 3 | F-051, F-052 (merged) | Covered | FR-013; Story 3 sc. 8; SC-010 | - |
| NFR-PERF-02, NFR-PERF-03 | Non-Functional Specification v1.5 | Covered in part | NFR-001; Story 1 sc. 10; SC-007 | Load test and production monitoring: F-036 |
| NFR-PERF-01 | Non-Functional Specification v1.5 | Out of scope | - | Load at 200 users: F-036 |
| NFR-UX-01, 03, 04, 05, 06, 09, 10 | Non-Functional Specification v1.5 | Covered | NFR-002, FR-013, FR-016; Story 1 sc. 9; Story 3 sc. 7, 8 | Independent audit: F-036 |
| NFR-SEC-D07 | Non-Functional Specification v1.5 | Covered | NFR-003; Story 5 | - |
| NFR-DAT-09 | Non-Functional Specification v1.5 | Out of scope | Edge case (owner leaves) | Reassignment: F-031 |
| NFR-RF-01 | Non-Functional Specification v1.5 | Covered | FR-010; SC-005 | Re-run at every release: F-036 |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Non-Functional Specification v1.5 | Covered | NFR-003, FR-017 | - |
| SIM 3.2 | Integration Simulation Specification v1.5 | Covered | Integration touchpoints (CON-08 as the signed-in user) | - |
| SIM-CON-08, SIM-MCK-05, SIM-MCK-15, SIM-MCK-16 | Integration Simulation Specification v1.5 | Covered | FR-017; Story 1 sc. 9; Story 4 sc. 6; Story 5 sc. 4 | - |
| SIM-DAT-01 to 03, SIM-DAT-06, SIM-DAT-08, SIM-DAT-10 | Integration Simulation Specification v1.5 | Covered | FR-018, FR-020; Story 5 | - |
| IT-30, IT-109, IT-115, IT-121 | Integration Simulation Specification v1.5 | Covered | FR-010, FR-016, FR-017; Story 1 sc. 9; Story 4 sc. 1, 6; SC-005, SC-009 | Sandbox runs: a person |
| SYN 9.1, 9.3, 9.6 | Synthetic Data Specification v1.3 | Covered | FR-018 items 1, 3, 9; FR-020 | - |
| SYN 9.2 | Synthetic Data Specification v1.3 | Out of scope | Cited in A-02 only | Pilot pack: not built by this feature |
| SYN 12.2 | Synthetic Data Specification v1.3 | Covered | FR-018 (adds the cases SYN 12.2 does not list for FS-ACV) | - |
| SYN-PRN-04, SYN-PRN-07 | Synthetic Data Specification v1.3 | Covered | FR-019, FR-020 | - |
| SYN-KEY-01, 04, 06 | Synthetic Data Specification v1.3 | Covered | FR-019; Story 5 sc. 1 | - |
| SYN-SEED-01 to 04; SYN-CHK-02, 04, 08, 11, 15, 16; SYN-TIM-01 | Synthetic Data Specification v1.3 | Covered | FR-018, FR-020; Story 5 sc. 2, 3 | - |
| SYN-SAF-01, 06, 09, 10; SYN-GEN-03, 06 | Synthetic Data Specification v1.3 | Covered | FR-020; Story 5 sc. 3 | Client clearance of names: F-036 (decision 5) |
| Constitution P10 | Constitution 1.6.0 | Covered | FR-017 | - |
| FE-12 | Front-end standard 2.7.0 | Covered | FR-009; Story 3 sc. 4 | - |
| DC-01, DC-05, DC-09 | Data Classification and Privacy Standard v2.4.0 | Covered | FR-004, FR-010; Data and classification; Governance flags | - |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Engager (SRIH Engager) | Opens the view; sees items in scope; filters; reads only. **Source**: FS 2.2, FS-ACV-01 | Their scopes and clearance |
| Relationship owner (SRIH Relationship Owner) | As engager. **Source**: FS 2.2 | Their scopes and clearance |
| S&E lead (SRIH S&E Lead) | As engager, across all in scope. **Source**: FS 2.2 | All in scope |
| Data steward (SRIH Data Steward) | As engager. **Source**: FS 2.2 | Their scopes and clearance |
| Approver, Executive (SRIH Approver, SRIH Executive) | Read only, as for every view. **Source**: FS 2.2 | Their scopes and clearance |
| Hub administrator, compliance reviewer, UST support administrator | No access to the view (FR-011; F-006 FR-006). **Source**: FS 2.2 | None |
| Owner (hub user named as responsible person) | Named in the view beside the items they own, only to users who may open those items. **Source**: FS-DM-08 | Not changed by this feature |
| Synthetic-data maintainer and tests | Rebuild the pack, seeds and answer key, and run the cases. **Source**: SYN-SEED-01, SYN-KEY-06 | Synthetic data only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Issue, commitment, risk: title, type, status, due date | general (F-005 schemas) | Existing; shown, not changed | No |
| Issue, commitment, risk: owner (responsible person) | general-personal (F-005 common fields) | Existing; shown and grouped by | Hub user |
| Link: person, artefact, role | general-personal (F-005 schema) | Existing; used by filters | Yes; invented people only |
| Stakeholder filter (person or organisation name) | general-personal (F-005 person and organisation schemas) | Existing; shown as a filter value | Yes; invented people only |
| Accountability answer-key entries | general; test-only | New | References invented people |

No sensitive or opinion field is shown: descriptions, state of play, actions, closure notes, notes, sentiment and stakeholder views are not in the view. No field, table or setting is added (A-05). Every record keeps the scope and sensitivity it carries from creation (DC-01). (src: Data Classification and Privacy Standard v2.4.0; F-005 schemas)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | Record store to hub, read only, as the signed-in user | Issues, commitments, risks, links, people, organisations and roles: list and read | general, general-personal | Catalogue release F; simulated only in this build |
| SYS-008 Power BI | CON-10 | Not used by this feature | Dashboards by owner: F-027 | general, sensitive | MVP; F-027 |

**Source**: integration-catalogue.yaml v2.7.0 (SYS-006 acts as the signed-in user, so row and column security apply). SIM 3.2 @ Integration Simulation Specification v1.5.

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-PERF-02, NFR-PERF-03 | List and board load (3 s) and filtered view (5 s) for 95% (NFR-001) |
| NFR-PERF-01 | Load at 200 users: F-036 |
| NFR-UX-01, 03, 04, 05, 06, 09, 10 | Accessible, plain-English screens and messages; keyboard-reachable board; type, status and overdue never shown by colour alone |
| NFR-SEC-D07 | Synthetic test data |
| NFR-RF-01 | Ring fence on the new view, every filter and every board column |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Mocks with no tenant; mock credentials; evidence from real services |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | The accountability list, board and its table, and the owner and stakeholder filter choices. Ring-fencing and residency assessment (D14) before G3, with each surface added to the ring-fencing test pack and canary sweep (FR-010) |
| Scores, ranks, profiles or records opinion about a person | No | The view lists items by their owner but holds no count, rank or measure per owner, and orders owners by name (FR-004, Q3 default). If the reviewer picks Q3 option B (counts or workload per owner), this flag becomes Yes and the privacy and automated-decision assessment (D12, REG-004) is needed before G3 |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006/CON-08 only, read only. Any record-store operation the plan adds is written into the CON-08 connector specification and the records mock specification (D11) |
| Needs live use of a system the catalogue marks `not_approved` | No | SYS-006 is `baseline`; no live use (decision 2) |
| The web app would call a service directly, not through the backend-for-frontend | No | All calls go through the backend-for-frontend |
| Sends anything to a person or system outside the organisation | No | The view sends nothing; it is read-only and shown only to hub users |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub or in a mock. The coding agent writes the generator and its configuration, including invented item titles, descriptions, states of play, closure notes and reasons (FR-020, WVR-002). Assessment: an E09 check before G3 that the agent-written pack content is logged in the writing audit and screened |
| Adds a licence, service or usage charge | No | No new licence or service; the view reads existing record-store tables (F-005). The cost model (D13) states this as zero, with the reason |
| Touches a regulatory obligation | Yes | Potential rows: REG-001 (ring fence on a new surface), REG-003 (owner names of hub users shown together). The compliance owner decides applicability; this spec decides none |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption (Observed) | Existing parts from F-005, F-006, F-008, F-010, F-013, F-014, F-021, F-023, F-048 and F-050 to F-052 are reused; the issue status is free text, stored as "open" or "closed" in the seed | Tech lead | G3 |
| A-02 | Assumption | The Local pack only; the Pilot pack is not built here | Product owner | G2 |
| A-03 | Assumption | "Owner" is the responsible person for every type | Product owner | G2 |
| A-04 | Assumption | The card's "type" is Issue, Commitment or Risk | Product owner | G2 |
| A-05 | Assumption | No field, table or setting is added; any new record-store operation goes to D11 | Architect | G3 |
| P-01 | Proposal | Within an owner group, after overdue and due soon, items are ordered by due date, then items with no due date by title (FR-004) | Product owner | G2 |
| P-02 | Proposal | A saved link whose filter names someone the user may no longer open drops that filter with a message that does not name it (FR-006) | Security lead | G2 |
| P-03 | Proposal | The 22 named pack cases are added as test cases, and F-021's `COM-PAGE-*` items are reused for board paging (FR-018 item 8) | Product owner | G2 |
| P-04 | Proposal | An escalated risk stays in Open; escalation is not a board column (Edge Cases) | Product owner | G2 |
| Q1 to Q4 | Assumed defaults, pending review | See Clarifications and `clarifications-pending.md` | Product owner; security lead for Q3 | G2 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Accountability item, accountability view, owner (of an item), open, closed, overdue, due soon, owner group | **Proposed for the glossary**; owner: glossary owner. Not in the approved glossary (it holds placeholders only). Defined in this spec's Terms paragraph from FS 5.2, FS-DM-08 and FS-ACV-01, and from F-021 and F-023 |
| Stakeholder | FS 5.1, FS 5.2 (organisations and external people) |
| Hub user, seeded user, answer key | Defined in the F-004 and F-048 specs |
| Access probe, canary sweep, one start command | Defined in the F-016 spec (proposed glossary terms) |
| Role, scope, sensitivity, responsible person | Defined in FS 2.2, FS-ACC-03, FS-ACC-04, FS-DM-08 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-026 brief, 2026-12-10 | Not a file |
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
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
| `features.yml` | Backlog (F-026 entry) | `3b3e0837f49a` |
| `governance/standards/frontend-standard.md` | 2.7.0 (FE-12) | `b8e12203c5c5` |
| `specs/006-access-model/spec.md` | F-006 spec (merged; FR-004, FR-006, FR-027, FR-029) | `96fd3dc3aafd` |
| `specs/013-record-screens-framework/spec.md` | F-013 spec (merged; FR-008, FR-009) | `46d06b2158a4` |
| `specs/014-stakeholder-register-and-organisation/spec.md` | F-014 spec (merged; FR-003, FR-004) | `80f19385b670` |
| `specs/021-commitments-and-obligations/spec.md` | F-021 spec (merged; FR-006, FR-007, FR-010 to FR-012, FR-019, FR-021, FR-023, FR-030, FR-032) | `d393e45d836a` |
| `specs/023-risk-and-escalation-register/spec.md` | F-023 spec (merged; FR-006, FR-008, FR-009, FR-019, FR-020) | `48f3da5ac64c` |
| `specs/050-design-system-and-modern/spec.md` | F-050 spec (merged; FR-030 to FR-032, FR-035) | `ea5835680ebf` |
| `specs/051-design-system-families-for/spec.md` | F-051 spec (merged; FR-051) | `bc2126e91d5f` |
| `packages/canonical-model/schemas/issue.schema.json` | F-005 (read in this session) | `080d718bfa28` |
| `packages/canonical-model/schemas/link.schema.json` | F-005 (read in this session) | `dba4ef3861ef` |
| `data/synthetic/hub-records.ts` | Records seed generator (read in this session) | `c6ad42493845` |
| `data/synthetic/seeds/sys-006.json` | Records seed, pack 2.16.0 (rows counted in this session) | `4117feffcec9` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |

## Gate status

G2: not approved (filled only by the approval record)
