# Feature Specification: Stakeholder register and organisation structure

**Feature Branch**: `sdd/F-014`

**Created**: 2026-12-04

**Status**: Draft, revised after spec gate feedback 1 (2026-12-04). The spec may be reviewed before F-013 merges; the plan gate waits for F-013 (`features.yml`, F-014 `start_early`, 2026-12-04).

**Input**: User description: "Feature F-014 - Stakeholder register and organisation structure. Create the feature with --number 14 --short-name stakeholder-register-and-organisation. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.1. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated"

## Clarifications

### Session 2026-12-04 (specify, no person available)

Five questions were raised (`clarifications-pending.md`). At specify, four carried an assumed default and Q1 was left open.

### Session 2026-12-04 (spec gate feedback 1: product owner; also security lead and architect under WVR-001)

The written decision for Q1 to Q5 is `review/spec-feedback-1.md`. Every answer below is that decision.

- Q1: Which identity creates and updates internal people from the directory when no user is present? → **Decided A**: a listed service identity that may create and update people of type Internal only, nothing else, refused to user tokens (D19, NFR-SEC-A11, constitution P6). The catalogue owner has added this use to SYS-006 `acts_as` on the base branch; it reaches this branch when the base is merged in before G3. The SIM 3.2 inventory text is updated by its owner at the next baseline refresh, carried to G7. Applied in FR-023, Story 7, Integration touchpoints, Actors and access.
- Q2: Which sections of the record page does this feature fill? → **Decided A, changed**: (a) the page lists the linked commitments, issues, risks and documents the user may open, each with its stored status and date and no "open" filter; documents show document type and document date, not status. Which values count as "open" is defined by F-021 to F-024, each of which may then add the filter. (b) An organisation's page, card, linked lists and "last contact" are worked out over the people of the organisation and its units that the user may open (A-06, an assumption owned by the product owner). (c) Roles seen is shown on a person's page only. The timeline section is F-016's and the latest assessment section F-025's. Applied in FR-001, FR-003, FR-004, FR-017, Story 1.
- Q3: Does this feature build the administrator's screens for stakeholder groups, roles and classifications (FS-REG-08)? → **Decided B** (feedback 1 decides Q1 to Q5 and changes nothing here): behaviour only; the screens are F-034 (FS-ADM-01). Applied in FR-026.
- Q4: Who may confirm an unverified record? → **Decided A** (feedback 1 decides Q1 to Q5 and changes nothing here): a user holding SRIH Data Steward who may update that record. Applied in FR-025.
- Q5: Is a stakeholder's primary relationship owner the same person as its responsible person (FS-DM-08)? → **Decided A**: yes. Effects: (i) the creating user is the primary owner by default, and a user whose create right is "own" (SRIH Engager) may only name themselves; (ii) secondary owners get no "own" rights; (iii) only a user who may update the stakeholder may change its primary owner, and the change is audited. Applied in FR-012 to FR-014, Story 3.
- Units (feedback 1 item 4): a person in a unit points at the unit record; the duplicate check treats people under the same top organisation, units included, as the same organisation. Applied as A-08, FR-008, FR-019.
- FR-020 (feedback 1 item 6): the most restrictive form is required; the ring-fencing assessment (D14) confirms it.

### Session 2026-12-04 (G2 approval: product owner; also security lead and architect under WVR-001)

The G2 approval record (`governance/approvals/014-stakeholder-register-and-organisation/G2.yaml`, notes) decides the two pass-2 review findings and one worth-fixing item. The plan stage wrote them in (`checklists/spec-changes.md`).

- G2 decision 1, internal people: the directory sync gives each internal person sensitivity "general" and the hub-wide internal scope that every signed-in hub user may read but not change, holding only directory fields, so any user can link a colleague (FS-DM-02). Internal people are not stakeholders for FR-012 to FR-014: no primary owner, no relationship assignment. Their responsible person is the paired hub user (FS-DM-09); until a pair exists, none. Applied in FR-006, FR-014, FR-023, FR-030 item 10, FR-031, Story 7 sc. 5, SC-007.
- G2 decision 2, duplicate rule and hidden organisations: "top organisation" is worked out over the organisations the user may open, as FR-020 shows them. Applied in the Terms paragraph, FR-008, FR-020, A-08, FR-030 item 5, Story 2 sc. 9, SC-002.
- G2 decision 3: A-08 is settled; the "may instead" line is removed.
- G2 decision 4, FR-012: an SRIH Engager may not change a stakeholder's primary owner. Only a user whose update right covers the record by scope (FS 2.2) may reassign it, and the change is audited. Applied in FR-012, Story 3 sc. 9 and 10, SC-003, Actors and access.

### Session 2026-12-05 (plan gate feedback 1: coordinator agent for the product owner, overnight delegation of 4-5 December 2026)

Plan feedback 1 (`review/plan-feedback-1.md`) decides two points that touch this spec. The plan stage wrote them in (`checklists/spec-changes.md` SCH-19 to SCH-23).

- DEC-F014-12, naming a primary owner at create (FR-012 "assign" against FR-014 "unless they name another"): naming anyone other than oneself as primary owner at create needs the same "edit by scope" right as changing a primary owner. A user without it (SRIH Engager, SRIH Relationship Owner) is refused with the same reason and becomes the primary owner only by naming themselves or no one. Product owner, decided 5 Dec 2026. Applied in FR-014, SC-003, Actors and access.
- DEC-F014-13, who sees the change history: the store's change history is class `security`, which the Data Classification and Privacy Standard v2.4.0 shows only to compliance reviewers, so the raw history is shown to the SRIH Compliance Reviewer only. FR-012 ("ended assignments ... visible on the record as history"), FR-021 (earlier name and date) and Story 3 sc. 9 are met for other users from the ended owner assignments and a stored earlier name with its date, each at its own class. The requirements' text is not changed. The conflict between the standard and these requirements, and the other option (a business view of the history at the fields' own classes), is an open item for the compliance owner (plan OI-F014-08), who may choose that option later by change request.

### Session 2026-12-05 (tasks gate feedback 1: coordinator agent for the product owner, delegation of 5 December 2026)

Tasks feedback 1 (`review/tasks-feedback-1.md`, blocking item 1) decides one point that touches this spec (`checklists/spec-changes.md` SCH-24, SCH-25).

- DEC-F014-15, who is "each person of the cast" in FR-029: the government cast only (40 people, matching SYN 9.1). The client's own staff in the cast become person records only as internal people made by the directory sync (FR-023), exactly one per hub user account in the identity seed (F-009's membership record); the pack's internal-person items are the sync's output on the identity seed, upserted by the paired hub user, never separate seeded rows. The Local people count reconciles on the government population. Product owner, decided 5 Dec 2026. Applied in FR-029.

## User Scenarios & Testing

Terms: a **stakeholder** is a person or an organisation held in the register (FS 5.1, FS 5.2 "Relationship Assignment: Stakeholder (person or organisation)"). An **external person** is a person of type External; an **internal person** is a person of type Internal, one of the client's own people (FS-REG-05). A **relationship owner** is a hub user assigned to a stakeholder as **primary owner** or **secondary owner** (FS-REG-06; FS 5.2 assignment types Primary owner, Secondary). The **responsible person** is as FS-DM-08 defines it. A record a user **may open** is one the access model (F-006) returns to that user: in a scope they belong to, at a level they are cleared for. **Roles seen** is the list of roles a person has held on links, with a count and last date per role (FS-REG-04). A **unit** is a branch, section or team below an organisation, held as an organisation record with a parent (FS-REG-07; SYN-ORG-03); a person in a unit points at the unit record (A-08). The **top organisation** of a person or unit, for a given user, is the highest organisation above it that the user may open, as FR-020 shows the hierarchy to that user, or the unit itself if no organisation above it is one the user may open (G2 decision 2). **Hub user**, **hub group** and **seeded user** are as defined in the F-004 spec. (src: FS 5.1, FS 5.2, FS-REG-04 to FS-REG-07, FS-DM-08 @ Functional Specification v1.5; SYN-ORG-03 @ Synthetic Data Specification v1.3)

### User Story 1 - Find a stakeholder and see everything about them on one page (Priority: P1)

An engager needs to find a government contact quickly, by name or by what they know about them, and see on one page who the person is, who owns the relationship, which roles they have played and what is open with them.

**Source**: FS-REG-01 ("view ... and search"), FS-REG-03, FS-REG-09, FS 9.4 S3, S4 @ Functional Specification v1.5.

**Why this priority**: One trusted record of stakeholders is the product's first purpose, and every later MVP feature opens from the record page. **Source**: FS-REG-09 @ Functional Specification v1.5; BI-01 @ Business intent 1.0.

**Independent Test**: **Proposal** — In simulated mode, sign in as each seeded user of the answer key, run the answer key's search queries and filters on the stakeholder list, open each expected record and compare the page with the answer key.

**Acceptance Scenarios**:

1. **Given** a seeded engager, **When** they search the stakeholder list by a person's name, organisation, position title, branch, work email or work phone, **Then** the people and organisations the answer key expects for that user and query are listed, and nothing else. **Source**: FS-REG-01, FS-REG-03 acceptance ("Fields present and searchable") @ Functional Specification v1.5.
2. **Given** the stakeholder list, **When** the user filters by organisation, owner, role seen or status, or switches between card and table, **Then** the list shows only matching records, and each card shows name, title, organisation, status chip, last contact and owner. **Source**: FS 9.4 S3 @ Functional Specification v1.5.
3. **Given** a person the user may open, **When** they open it, **Then** one record page shows a header with name, title, organisation, status chip, owners and (when restricted) the sensitivity badge; sections for details, owners and roles seen; and lists of the commitments, issues and risks linked to the person that the user may open, each with its title, stored status and date and no "open" filter, and of the linked documents the user may open, each with its title, document type and document date (Q2, decided). **Source**: FS-REG-09, FS 9.3, FS 9.4 S4, FS 5.2 (`srih_document`) @ Functional Specification v1.5; spec feedback 1 item 2.
4. **Given** a seeded user of the Network scope, **When** they search for a word that appears only in a Retail-facing record, or open that record by a direct link, **Then** nothing is found and the direct link returns no record content. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; IT-30 @ Integration Simulation Specification v1.5.
5. **Given** a list total, a filter value or a "last contact" date, **When** it is shown, **Then** it is worked out only over records the user may open. **Source**: F-006 FR-029; FS-ACC-03 @ Functional Specification v1.5.
6. **Given** an organisation the user may open, **When** they open it, **Then** the page has the header, details and owners of scenario 3 and no Roles seen; its linked lists and its "last contact" are worked out over the people of the organisation and its units that the user may open, as the answer key records for that user; and it shows the organisation's place in the hierarchy as a tree and the list of its people. **Source**: FS 9.4 S5 @ Functional Specification v1.5; spec feedback 1 item 2 (b), (c); A-06.

---

### User Story 2 - Add and update people and organisations without creating duplicates (Priority: P1)

An authorised user adds a new contact or organisation, or corrects one. When what they enter looks like someone already in the register, the hub warns them and links to the existing record, so the register keeps one record per person and per organisation.

**Source**: FS-REG-01, FS-REG-02, FS-REG-03 @ Functional Specification v1.5.

**Why this priority**: One trusted record of stakeholders is the product's first purpose; duplicates break every count, timeline and briefing built on it. **Source**: BI-01 @ Business intent 1.0; FS-REG-02 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — Save each of the answer key's duplicate test inputs as the seeded user it names, and compare the warning (or its absence) with the answer key.

**Acceptance Scenarios**:

1. **Given** a user whose role allows create, **When** they create a person with name, organisation, position title, branch, work email, work phone and a primary owner, **Then** the person is saved with a scope and a sensitivity level, and found by search. **Source**: FS-REG-01, FS-REG-03 @ Functional Specification v1.5; NFR-SEC-D03 @ Non-Functional Specification v1.5.
2. **Given** an existing person the user may open, **When** the user saves a new or changed person with the same work email, **Then** a warning shows with a link to the existing record. **Source**: FS-REG-02 acceptance @ Functional Specification v1.5.
3. **Given** an existing person the user may open, **When** the user saves a person with the same name under the same top organisation (the same organisation or any of its units, for example one in a branch and one in a section of the same organisation), **Then** the same warning shows. **Source**: FS-REG-02 @ Functional Specification v1.5; spec feedback 1 item 4; A-08.
4. **Given** the pack's look-alike people (same surname and initial in different organisations), **When** one is saved, **Then** no warning shows for the other. **Source**: SYN-PPL-05 @ Synthetic Data Specification v1.3; FS-REG-02 @ Functional Specification v1.5.
5. **Given** a likely duplicate that the user may not open (another scope, or a level they are not cleared for), **When** they save, **Then** the warning, if any, reveals nothing about that record: no name, no link and no sign that it exists. **Source**: FS-ACC-03, FS-ACC-04 ("cannot find a restricted record by any route") @ Functional Specification v1.5; F-006 FR-029.
6. **Given** a person record, **When** its fields are listed in any form or screen, **Then** there is no role field and no field for a government or financial identifier, a health record or a personal contact detail. **Source**: FS-REG-03 acceptance, FS-DM-07, BRU-01, BRU-13 @ Functional Specification v1.5.
7. **Given** a user whose role does not allow create or update for a record (for example SRIH Executive), **When** they try, **Then** the hub refuses with a plain-English message and changes nothing. **Source**: FS 2.2, FS-ACC-01, FS-ACC-02 @ Functional Specification v1.5; F-006 FR-004.
8. **Given** a save that the hub receives twice (a retry), **When** both arrive, **Then** one record exists. **Source**: SIM-MCK-05 ("duplicate") @ Integration Simulation Specification v1.5; **Proposal**.
9. **Given** an existing person with the same name in a unit whose only shared ancestor with the new person's unit is an organisation the user may not open, **When** the user saves, **Then** no warning shows, exactly as for a hierarchy with the hidden level removed. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; G2 decision 2.

---

### User Story 3 - Know who owns each relationship (Priority: P1)

Each stakeholder has exactly one primary relationship owner and may have secondary owners. When ownership changes, the earlier owners stay in the record's history.

**Source**: FS-REG-06, BRU-08 @ Functional Specification v1.5.

**Why this priority**: Accountable owners are a business requirement in their own right, and the role "Relationship owner" and later features (accountability, digest, notifications) rely on them. **Source**: FS 12 (BR-28 covered by FS-REG-06), FS 2.1 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — For each owner case in the answer key, change owners as the named seeded user, including two users setting different primary owners at the same moment, and compare the owners and history with the answer key.

**Acceptance Scenarios**:

1. **Given** a stakeholder with a primary owner, **When** an authorised user makes another hub user primary owner, **Then** the earlier primary assignment ends at that moment and is kept in history with its start and end, and exactly one primary owner is current. **Source**: FS-REG-06 acceptance, BRU-08 @ Functional Specification v1.5; FS 5.2 (assignment start, end).
2. **Given** a stakeholder, **When** an authorised user adds or removes secondary owners, **Then** any number may be current, each with start and end kept. **Source**: FS-REG-06 @ Functional Specification v1.5.
3. **Given** two users who set different primary owners for the same stakeholder at the same moment, **When** both saves arrive, **Then** one succeeds, the other is told the record changed and nothing is lost, and exactly one primary owner is current. **Source**: BRU-08 @ Functional Specification v1.5; SIM-CON-04 ("conflict") @ Integration Simulation Specification v1.5.
4. **Given** a stakeholder, **When** a user tries to remove its primary owner without naming another, **Then** the hub refuses with a plain-English message. **Source**: BRU-08 @ Functional Specification v1.5.
5. **Given** a stakeholder whose primary owner changes, **When** the change is saved, **Then** the responsible person becomes the new primary owner in the same step, the earlier primary owner loses the "own" rights that came from it, and the new one gains them (Q5, decided). **Source**: FS-DM-08 @ Functional Specification v1.5; F-006 FR-004; spec feedback 1 item 3.
6. **Given** a migrated stakeholder in the pack with no primary owner, **When** it is opened, **Then** the page says plainly that it has no primary owner. **Source**: SYN 9.5 ("Stakeholder with no primary owner") @ Synthetic Data Specification v1.3.
7. **Given** a user creating a stakeholder, **When** the form opens, **Then** the creating user is the primary owner; and **when** a user whose update right does not cover the stakeholder by scope (an SRIH Engager, whose create right is "own", or an SRIH Relationship Owner) names another user as primary owner, **Then** the hub refuses with a plain-English message and creates nothing. **Source**: FS 2.2 (SRIH Engager Create "Own"), FS-DM-08 @ Functional Specification v1.5; F-006 FR-004; spec feedback 1 item 3 (i).
8. **Given** a user who is only a secondary owner of a stakeholder and whose role gives update on owned records only (SRIH Relationship Owner), **When** they try to update it, **Then** the hub refuses, because a secondary owner gets no "own" rights. **Source**: FS 2.2, FS-DM-08 @ Functional Specification v1.5; F-006 FR-004; spec feedback 1 item 3 (ii).
9. **Given** a user whose update right does not cover the stakeholder by scope, **When** they try to change its primary owner, **Then** the hub refuses; and **when** a user whose update right covers it by scope (SRIH S&E Lead, SRIH Data Steward) changes the primary owner, **Then** the change history records who changed it, when, and the earlier and new primary owner. **Source**: FS-REG-06, FS 2.2 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5; spec feedback 1 item 3 (iii); G2 decision 4.
10. **Given** an SRIH Engager who is the primary owner of a stakeholder they created, **When** they try to make another user its primary owner, **Then** the hub refuses with a plain-English message and nothing changes. **Source**: FS 2.2 (SRIH Engager Update "Own and shared") @ Functional Specification v1.5; G2 decision 4.

---

### User Story 4 - See the roles a person has played, without storing a role on the person (Priority: P2)

On a person's record the user sees "Roles seen": each role the person has held on interactions and other records, how many times and when last. The roles come from the links, so a new link with a new role shows up without anyone editing the person.

**Source**: FS-REG-04, D2, BRU-01, FS-DM-05 @ Functional Specification v1.5.

**Why this priority**: The same directorate and the same person appear in different roles; showing that is what the role lens exists for, and decision D2 forbids a role on the person. **Source**: SYN 4.2 (closing paragraph) @ Synthetic Data Specification v1.3; D2 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — For each person in the answer key, open the record as each seeded user and compare Roles seen (role, count, last date) with the answer key; then add one link with a new role and look again.

**Acceptance Scenarios**:

1. **Given** a person with confirmed links in two or more roles, **When** the record is opened, **Then** Roles seen lists each role with its count and last date, as the answer key records for that user. **Source**: FS-REG-04 @ Functional Specification v1.5.
2. **Given** a person, **When** a link with a new role is added to a confirmed interaction, **Then** Roles seen shows the new role without the person being edited. **Source**: FS-REG-04 acceptance @ Functional Specification v1.5.
3. **Given** a person with links on records the viewing user may not open, or on draft interactions, **When** the record is opened, **Then** those links are not counted and their roles and dates are not shown. **Source**: FS-INT-06, BRU-03, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-006 FR-029.
4. **Given** a role that has been retired, **When** a person's earlier links hold it, **Then** it still shows in Roles seen. **Source**: FS-ADM-02, BRU-09 @ Functional Specification v1.5.
5. **Given** the stakeholder list, **When** the user filters by a role seen, **Then** only people whose Roles seen (as worked out for that user) includes it are listed. **Source**: FS 9.4 S3 ("role seen") @ Functional Specification v1.5.

---

### User Story 5 - Understand an organisation's structure (Priority: P2)

Government organisations are deep hierarchies: directorate, branch, section, team. The user sees any organisation in its tree, moves a branch when a restructure happens, and keeps its people with it.

**Source**: FS-REG-07, FS 9.4 S5 @ Functional Specification v1.5; SYN 7.4 @ Synthetic Data Specification v1.3.

**Why this priority**: Relationship visualisation (BR-29) is met at MVP by the tree; restructures happen and must not lose people. **Source**: FS 12 (BR-29 covered by FS-REG-07) @ Functional Specification v1.5; SYN 7.4 @ Synthetic Data Specification v1.3.

**Independent Test**: **Proposal** — Open the tree from each organisation of the answer key's hierarchy as each seeded user and compare; move one branch to a new parent and check its people and units; try to move an organisation under its own descendant.

**Acceptance Scenarios**:

1. **Given** an organisation at any level of a hierarchy at least four levels deep, **When** the user opens its tree, **Then** they see its ancestors up to the top and its descendants below, as the answer key records for that user. **Source**: FS-REG-07 acceptance ("Tree view opens from any organisation") @ Functional Specification v1.5.
2. **Given** a branch with people and units, **When** an authorised user moves it under another organisation, **Then** its people and its units stay with it. **Source**: FS-REG-07 acceptance ("moving a branch keeps its people") @ Functional Specification v1.5.
3. **Given** an organisation, **When** a user tries to make it a child of itself or of one of its own descendants, **Then** the hub refuses with a plain-English message and changes nothing. **Source**: NFR-DAT-06 @ Non-Functional Specification v1.5; **Proposal** (no source names the case).
4. **Given** an organisation in the tree that the user may not open, with a unit below it that the user may open, **When** the tree, a parent field, a people list or the unit's page is shown, **Then** the hidden organisation is not shown or named, the unit appears under the nearest organisation above it that the user may open, and no depth, level number, gap, indent or count shows that a hidden level exists; the page and tree are the same as for a hierarchy where the unit's parent is that visible ancestor. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-006 FR-029; spec feedback 1 item 6.
5. **Given** a unit that was renamed on a known date, **When** the user opens it, **Then** current views show the new name and the record's change history shows the earlier name and the date it changed. **Source**: SYN-ORG-04, SYN 7.4 ("current views show the new name") @ Synthetic Data Specification v1.3; NFR-DAT-01 @ Non-Functional Specification v1.5.
6. **Given** an organisation, **When** its people list is shown, **Then** it lists the people of that organisation and of every unit below it that the user may open, each with the unit they belong to (A-06). **Source**: FS 9.4 S5 @ Functional Specification v1.5.

---

### User Story 6 - Archive a record without losing its history (Priority: P2)

When a person or organisation is no longer relevant, a data steward or S&E lead archives it. It leaves the everyday lists, but its history, links and owners stay.

**Source**: FS-REG-01 acceptance, BRU-10, FS 2.2 @ Functional Specification v1.5.

**Why this priority**: The register must stay current without deleting the history that later briefings and audits rely on. **Source**: BRU-10 @ Functional Specification v1.5; NFR-DAT-01, NFR-DAT-09 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — Archive the answer key's archive cases as each role, then check default lists, search, the "include archived" choice and the record's history.

**Acceptance Scenarios**:

1. **Given** a user holding SRIH Data Steward or SRIH S&E Lead who may update a record, **When** they archive it, **Then** it no longer appears in default lists or default search, and its links, owners and history are kept. **Source**: FS-REG-01 acceptance, FS 2.2 (Delete: "Soft delete", "Archive") @ Functional Specification v1.5; F-006 FR-004.
2. **Given** an archived record the user may open, **When** they choose to include archived records, **Then** it is listed and opens with an "Archived" status shown in words. **Source**: FS-REG-01 ("hides from default views") @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5.
3. **Given** a user of any other role, **When** they try to archive, **Then** the hub refuses; and no role can delete a person or organisation. **Source**: FS 2.2, BRU-10 @ Functional Specification v1.5; F-006 FR-004.

---

### User Story 7 - The client's own people come from the directory (Priority: P2)

The client's staff appear in the register as internal people, created and kept up to date from the directory, paired one-to-one with their hub account. Nobody types them in by hand.

**Source**: FS-REG-05, FS-DM-09 @ Functional Specification v1.5.

**Why this priority**: Every interaction needs an internal person link (FS-DM-02), and owners and approvals use the paired hub user (FS-DM-09). **Source**: FS-DM-02, FS-DM-09 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — Start the hub on the identity mock's seed, run the directory pick-up on demand, and compare the internal people with the answer key; then try to create an internal person by hand.

**Acceptance Scenarios**:

1. **Given** the seeded hub user accounts in the identity mock, **When** the directory is picked up, **Then** each has exactly one internal person, with name, position title, work email and work phone from the directory, paired with that account. **Source**: FS-REG-05, FS-DM-09 @ Functional Specification v1.5.
2. **Given** a directory change to a hub user's name or position title, **When** the directory is next picked up, **Then** the internal person shows the new value. **Source**: FS-DM-09 ("The directory sync keeps the pair in step") @ Functional Specification v1.5.
3. **Given** any user, **When** they try to create a person of type Internal, or change a directory-sourced field of an internal person, by hand, **Then** the hub refuses with a plain-English message. **Source**: FS-REG-05 acceptance ("Internal people cannot be created by hand") @ Functional Specification v1.5; **Proposal** for the changed-field part.
4. **Given** the directory sync's service identity, **When** it tries to create or update anything other than a person of type Internal (an external person, an organisation, a relationship assignment, a link) or to archive or delete any record, **Then** the record store refuses and nothing changes; **and when** a request made with a user's token asks to act as that service identity, **Then** it is refused. **Source**: D19 @ Functional Specification v1.5; NFR-SEC-A11 @ Non-Functional Specification v1.5; constitution 1.4.0 P6; spec feedback 1 item 1.
5. **Given** an internal person created by the directory sync, **When** any signed-in user who may view business records in either scope opens or searches for it, **Then** it is found with sensitivity "general", its directory fields only, no owners section and no primary owner, and the paired hub user as its responsible person; **and when** any user tries to change or archive it, **Then** the hub refuses. **Source**: FS-DM-02, FS-DM-09 @ Functional Specification v1.5; G2 decision 1.

---

### User Story 8 - Unverified records are visible as such until a steward confirms them (Priority: P3)

Records migrated without checking carry an "Unverified" flag. Users see the badge and treat the record with care until a data steward confirms it.

**Source**: FS-REG-10, FS-MIG-03 @ Functional Specification v1.5.

**Why this priority**: The flag must exist before migration (F-033) loads records and before the assistant (F-028) decides what to leave out. **Source**: FS-REG-10, BRU-06 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — Open the pack's unverified records, check the badge, confirm one as a data steward and as a user without that role.

**Acceptance Scenarios**:

1. **Given** an unverified person or organisation the user may open, **When** it appears in a list, a search result or its record page, **Then** it carries an "Unverified" badge with an icon and the word. **Source**: FS-REG-10 acceptance @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5.
2. **Given** an unverified record, **When** a user holding SRIH Data Steward who may update it confirms it in one action, **Then** the flag is cleared and who confirmed it and when is recorded (Q4, decided). **Source**: FS-REG-10 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5.
3. **Given** a user without that role, **When** they try to confirm an unverified record, **Then** the hub refuses. **Source**: FS-REG-10 ("until a steward confirms them") @ Functional Specification v1.5.

---

### User Story 9 - Changes to groups, roles and classifications take effect at once (Priority: P3)

When the hub administrator adds a stakeholder group, a role or a classification, it can be used straight away; when they retire one, it can no longer be picked but still shows on existing records.

**Source**: FS-REG-08, FS-ADM-02, BRU-09 @ Functional Specification v1.5.

**Why this priority**: New stakeholder groups and roles are added by setting, not redesign. **Source**: FS-DM-06 @ Functional Specification v1.5; NFR-CAP-03 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — As the seeded hub administrator, add a role and retire another through the hub; then, as an engager, check what can be picked and what shows.

**Acceptance Scenarios**:

1. **Given** the hub administrator adds a role in settings, **When** a user next adds a link, **Then** the new role can be picked, with no code release. **Source**: FS-REG-08 acceptance @ Functional Specification v1.5.
2. **Given** the hub administrator retires a stakeholder group, role or classification, **When** a user creates or edits a record, **Then** the retired value cannot be picked, and records and links that already hold it still show it. **Source**: FS-ADM-02 acceptance, BRU-09 @ Functional Specification v1.5.
3. **Given** a user who is not the hub administrator, **When** they try to add, change or retire one of these values, **Then** the hub refuses. **Source**: F-006 FR-006; FS 2.2 @ Functional Specification v1.5.

---

### User Story 10 - Every case can be tested from the synthetic data pack (Priority: P1)

Every scenario above runs on data the pack generator produces, with a known right answer, and the same data seeds the records mock and the identity mock.

**Source**: F-014 brief; SYN-PRN-04, SYN-KEY-01, SYN-SEED-01 @ Synthetic Data Specification v1.3; SIM-DAT-10 @ Integration Simulation Specification v1.5.

**Why this priority**: No test data is written by hand; without the pack cases, no other story can be tested. **Source**: F-014 brief; NFR-SEC-D07 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — Build the pack twice from the same configuration, compare, run the pack checks, and confirm every case in FR-030 has an answer-key entry.

**Acceptance Scenarios**:

1. **Given** the extended generator, **When** the pack is built, **Then** it holds every case listed in FR-030, each with an answer-key entry written before the item. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.
2. **Given** two builds from the same configuration, **When** compared, **Then** they are identical, and the records and identity seeds match the pack's items and counts. **Source**: SYN-PRN-07, SYN-CHK-15, SYN-CHK-16 @ Synthetic Data Specification v1.3.
3. **Given** the extended pack, **When** the automated checks run, **Then** every person is invented, every email uses the two simulation domains, every phone number is in the fictional range, no barred identifier appears, every item is marked as simulated data, and the Local pack counts still reconcile within 5%. **Source**: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-CHK-02, SYN-CHK-08, SYN-CHK-11 @ Synthetic Data Specification v1.3.

---

### Edge Cases

- A likely duplicate exists only in a scope or level the user may not open: nothing about it is revealed (FR-009); two records may then exist until a data steward finds them (duplicate merge is FS-R2-03, Release 2).
- Two people share a name and organisation but are different people: the warning shows, and the user may still save (A-04).
- A person has links in the same role on the same interaction twice (for example a duplicated attendee): FR-016 counts links, as FS-REG-04 says; the answer key records the expected count. **Proposal**: the plan states whether a link is counted once per artefact.
- A branch is moved under an organisation in another ring-fence scope: each organisation keeps its own scope and sensitivity; nothing about a record moves into a scope it was not in (FS-ACC-03). **Proposal**.
- An organisation with units is archived: its units and people are not archived with it, and stay in the tree under it (**Proposal**; A-05).
- An owner is a user who may not open the stakeholder: the hub refuses the assignment (FR-015, **Proposal**).
- A primary owner leaves the client: the assignment stays until changed (F-009 FR-009, decided A); flagging and reassignment are F-031 (F-009 P-01).
- The records mock is down, slow, throttled, returns bad data or a duplicate: the user is told plainly the hub is busy or the save did not complete, and no change is lost (FR-027; IT-121).
- A user opens a record by direct link after it was archived: it opens with the "Archived" status if they may open it; otherwise nothing is returned (FR-022, FR-002).
- The directory pick-up fails: internal people keep their last values; F-009 FR-010 decides access, not this feature.

## Requirements

### Functional Requirements

**Finding and viewing stakeholders**

- **FR-001**: Users MUST be able to list and search people and organisations. Search MUST match name, organisation, position title, branch, work email and work phone. The list MUST offer filters for organisation, owner, role seen and status, and a card or table view; each card MUST show name, title, organisation, status chip, last contact and primary owner. Archived records MUST be left out unless the user chooses to include them. "Status" is the record's own status (person: Active, Moved, Left) until F-025 adds the relationship status (A-03). "Last contact" of a person is the date of the latest confirmed interaction linked to the person that the user may open; "last contact" of an organisation is the latest of those dates over the people of the organisation and its units that the user may open (A-06). (src: FS-REG-01, FS-REG-03 acceptance @ Functional Specification v1.5; FS 9.4 S3, FS 5.2 (person status) @ Functional Specification v1.5)
- **FR-002**: Every list, search, filter value, total, card, tree, people list, "last contact" date and Roles seen MUST be worked out only over records the user may open, and MUST NOT return, name, count or link to any other record, by any route including a direct link. Every surface this feature adds MUST be added to the ring-fencing test pack and to the app canary sweep. (src: FS section 4, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; NFR-RF-01 @ Non-Functional Specification v1.5; IT-30 @ Integration Simulation Specification v1.5; DC-05 @ Data Classification and Privacy Standard v2.4.0; F-006 FR-027, FR-029)
- **FR-003**: Each person MUST have one record page with a header (name, title, organisation, status chip, owners and, on a restricted record, the sensitivity badge) and these sections: details, owners, roles seen, timeline, commitments, issues, risks, documents and latest assessment. This feature MUST fill details, owners and roles seen, and MUST show read-only lists of the commitments, issues and risks linked to the person that the user may open, each with its title, its stored status, its date and a link to it, with no "open" filter; and of the documents linked to the person that the user may open, each with its title, document type, document date and a link to it (a document has no status). Which values count as "open" is defined by F-021 to F-024, each of which may then add an "open" filter to its own list. The timeline section is filled by F-016 and the latest assessment section by F-025, and each is not shown until its feature adds it; "Brief me" is F-030 (Q2, decided). (src: FS-REG-09, FS 9.3, FS 9.4 S4, FS 5.2 (`srih_document`, `srih_link`) @ Functional Specification v1.5; `features.yml` F-016 entry ("the record page's timeline slot"); spec feedback 1 item 2 (a))
- **FR-004**: Each organisation MUST have a record page with the header, details and owners of FR-003, plus its place in the hierarchy as a tree (FR-018) and its people list (A-06). Its linked commitments, issues, risks and documents (shown as FR-003 shows them) and its "last contact" MUST be worked out over the people of the organisation and its units that the user may open (A-06). Roles seen MUST NOT be shown on an organisation's page or card (Q2, decided). (src: FS-REG-09, FS 9.4 S5, FS 5.2 (`srih_link`: "Person-to-artefact connection") @ Functional Specification v1.5; spec feedback 1 item 2 (b), (c))
- **FR-005**: A record at a restricted sensitivity level MUST show the sensitivity badge (lock icon and level name) on its page, card and table row. Status, archived and unverified MUST each be shown with an icon and a word, never by colour alone. (src: FS 9.3, FS 9.5 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5)

**Creating and updating**

- **FR-006**: Users MUST be able to create and update external people and organisations as their role allows, and MUST be refused otherwise with no change made. Each new external person or organisation MUST carry a scope the user belongs to and a sensitivity level they are cleared for from creation, and a primary owner (FR-014). An internal person MUST carry the hub-wide scope and sensitivity "general" (FR-023; G2 decision 1). (src: FS-REG-01, FS 2.2, FS-ACC-01, FS-ACC-02 @ Functional Specification v1.5; NFR-SEC-D03 @ Non-Functional Specification v1.5; DC-01 @ Data Classification and Privacy Standard v2.4.0; F-006 FR-004)
- **FR-007**: A person record MUST hold full name, organisation (the organisation or unit record the person belongs to, A-08), position title, branch, work email, work phone and relationship owners. It MUST have no role field, and no field for a government or financial identifier, a health record or a personal contact detail. An organisation record MUST hold name, stakeholder group, parent organisation, organisation type and status. A required field left empty, or a value outside its reference list, MUST be refused with a message naming the field. (src: FS-REG-03, FS-DM-07, BRU-01, BRU-13, FS 5.2 @ Functional Specification v1.5; NFR-PRV-02, NFR-DAT-06 @ Non-Functional Specification v1.5)
- **FR-008**: When a person is saved, the hub MUST warn of a likely duplicate if a person the user may open has the same work email, or the same full name and the same top organisation (two people are in the same organisation when their organisation records share the same top organisation, units included; A-08), and the warning MUST link to the existing record. The top organisation MUST be worked out over the organisations the user may open, as FR-020 shows the hierarchy to that user: an organisation the user may not open never makes two people "the same organisation" (G2 decision 2). When an organisation is saved, the hub MUST warn if an organisation the user may open has the same name (**Proposal**: the FS rule is stated for people only). Matching MUST ignore letter case and surrounding spaces (**Proposal**). The user MAY then cancel, open the existing record, or save anyway (A-04). (src: FS-REG-02 and its acceptance @ Functional Specification v1.5; spec feedback 1 item 4)
- **FR-009**: The duplicate check MUST reveal nothing about a record the user may not open: no name, no link, no count and no message that differs because such a record exists. (src: FS-ACC-03, FS-ACC-04 ("cannot find a restricted record by any route") @ Functional Specification v1.5; F-006 FR-029)
- **FR-010**: A save the hub receives more than once (a retry) MUST create or change the record once. A save based on a record that someone else has changed since it was read MUST be refused as a conflict with a plain-English message, and MUST NOT overwrite the other change (**Proposal**). (src: SIM-MCK-05 ("duplicate"), SIM-CON-04 ("conflict") @ Integration Simulation Specification v1.5; `features.yml` F-013 entry ("idempotent writes"))
- **FR-011**: A person of type Internal MUST NOT be created by hand, and the fields of an internal person that come from the directory MUST NOT be changed by hand (**Proposal** for the second part); each attempt MUST be refused with a plain-English message. (src: FS-REG-05 acceptance, FS-DM-09 @ Functional Specification v1.5)

**Relationship owners**

- **FR-012**: Only a user whose update right covers the stakeholder by scope (FS 2.2: SRIH S&E Lead "All in scope", SRIH Data Steward "Scope") MUST be able to assign or change its primary owner; an SRIH Engager ("Own and shared") and an SRIH Relationship Owner ("Owned stakeholders") MUST be refused, even on a stakeholder they own (G2 decision 4). Only users who may update a stakeholder MUST be able to add or end its secondary owners. Each owner is a hub user; every other user MUST be refused. At most one primary owner MUST be current at any moment, including when two saves arrive together. Making a new primary owner MUST end the earlier primary assignment at the same moment. The primary owner MUST NOT be removed except by naming another. Every assignment MUST keep its type, start and end, and ended assignments MUST stay visible on the record as history. Every change of primary owner MUST be audited: the change history records who made it, when, and the earlier and new primary owner. (src: FS-REG-06 and its acceptance, BRU-08, FS 5.2 (Relationship Assignment) @ Functional Specification v1.5; FS-DM-09 ("assignments ... use the user") @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5; spec feedback 1 item 3 (iii))
- **FR-013**: A stakeholder's responsible person MUST be its current primary owner. Changing the primary owner MUST change the responsible person in the same step, so the "own" rights of F-006 FR-004 move from the earlier primary owner to the new one (Q5, decided). Secondary owners MUST get no "own" rights from their assignment: a user who is only a secondary owner has only the rights their role gives on records in their scope. A stakeholder with no primary owner (migrated, SYN 9.5) keeps its responsible person until a primary owner is assigned. (src: FS-DM-08 ("'Owner' in this document means the responsible person"), FS 2.2 @ Functional Specification v1.5; F-005 FR-021; F-006 FR-004; spec feedback 1 item 3 (ii))
- **FR-014**: A stakeholder created in the hub MUST have exactly one primary owner from creation, and the creating user MUST be that primary owner unless they name another. Only a user who may assign a primary owner under FR-012 (an update right covering the stakeholder by scope) MUST be able to name another user; any other user, including an SRIH Engager (create right "own") and an SRIH Relationship Owner, MUST only be able to name themselves, and naming another user MUST be refused with a plain-English message and nothing created (DEC-F014-12). A stakeholder with no primary owner MUST say so in words on its page and card. Internal people are not stakeholders for FR-012 to FR-014: they have no primary owner, no secondary owner and no relationship assignment, and their page and card show no owners; their responsible person is the paired hub user (FS-DM-09), and none until a pair exists (G2 decision 1). (src: BRU-08, FS 2.2 (SRIH Engager Create "Own"), FS-DM-08 @ Functional Specification v1.5; SYN 9.5 @ Synthetic Data Specification v1.3; F-006 FR-004; spec feedback 1 item 3 (i))
- **FR-015**: The hub MUST refuse to make a user an owner of a stakeholder that user may not open, with a plain-English message (**Proposal**: no source names the case). (src: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5)

**Roles seen**

- **FR-016**: A person's record MUST show Roles seen: each role the person holds on a link, with the number of links in that role and the date of the latest one. It MUST be worked out from links at the time it is shown, never stored on the person, and MUST count only links on artefacts that are not drafts and that the viewing user may open. A retired role MUST still show. Adding a link MUST change Roles seen without the person being edited. (src: FS-REG-04 and its acceptance, D2, BRU-01, BRU-03, FS-INT-06, FS-ADM-02, FS 5.1 @ Functional Specification v1.5; F-006 FR-029)
- **FR-017**: The "role seen" filter on the stakeholder list MUST use the same rule as FR-016 for the user who filters, and MUST list people only, since Roles seen belongs to people (FR-004). (src: FS 9.4 S3, FS-DM-05 @ Functional Specification v1.5; spec feedback 1 item 2 (c))

**Organisation hierarchy**

- **FR-018**: Organisations MUST form a hierarchy of any depth through their parent organisation. A tree MUST open from any organisation, showing its ancestors to the top and its descendants. (src: FS-REG-07 and its acceptance @ Functional Specification v1.5)
- **FR-019**: Users who may update an organisation MUST be able to move it to another parent; its people and its units MUST stay with it, because they point at it (A-08) and the move changes only its parent. A move that would make an organisation its own ancestor MUST be refused with a plain-English message (**Proposal**). (src: FS-REG-07 acceptance @ Functional Specification v1.5; NFR-DAT-06 @ Non-Functional Specification v1.5)
- **FR-020**: An organisation the user may not open MUST NOT be shown or named in a tree, a parent field, a people list or any page. Organisations below it that the user may open MUST be shown under the nearest organisation above it that the user may open, with no depth, level number, gap, indent or count that reveals a hidden level: what the user sees MUST be the same as for a hierarchy in which that visible ancestor is the direct parent. The ring-fencing assessment (D14) MUST confirm before G3 that this, and the duplicate warning of FR-008 worked out over the same visible hierarchy, reveal nothing under FS-ACC-03 and FS-ACC-04 (G2 decision 2). (src: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-006 FR-029; spec feedback 1 item 6)
- **FR-021**: A renamed organisation MUST show its current name in current views, and its change history MUST keep the earlier name and the date of the change. Showing the name that applied on the day on older records (SYN-ORG-04, SYN 7.4) is carried by F-016 (timeline). (src: SYN-ORG-04, SYN 7.4 @ Synthetic Data Specification v1.3; NFR-DAT-01 @ Non-Functional Specification v1.5; spec feedback 1 item 5)

**Archive**

- **FR-022**: Users holding SRIH Data Steward or SRIH S&E Lead who may update a person or organisation MUST be able to archive it. An archived record MUST be left out of default lists and default search, MUST be listed when the user chooses to include archived records, MUST show "Archived" in words, and MUST keep its links, owners and history. No role MUST be able to delete a person or organisation. Restoring an archived record is not part of this feature (A-05). (src: FS-REG-01 acceptance, FS 2.2, BRU-10 @ Functional Specification v1.5; F-005 FR-003; F-006 FR-004)

**Internal people**

- **FR-023**: Each hub user account in the directory MUST have exactly one internal person, created and kept in step automatically from the directory (name, position title, work email, work phone), paired one-to-one with that account, with no person acting in the hub. Each internal person MUST carry sensitivity "general" and the hub-wide internal scope that every signed-in hub user may read but not change, and MUST hold only directory fields (name, position title, unit, work email and work phone), so any user can link a colleague to an interaction (FS-DM-02). If the access model (F-006) has no such scope, the plan raises a change request against F-006 instead of defining one. Its responsible person MUST be the paired hub user, and none until a pair exists; it has no relationship owners (FR-014) (G2 decision 1). The directory is read through CON-01, read-only, as the service, as SIM 3.2 already provides. Internal people MUST be written to SYS-006 through CON-08 by a listed service identity with the least permission: it MAY create and update people of type Internal only, and nothing else (no external person, organisation, relationship assignment or link, and no archive or delete); every other write it attempts MUST be refused. The record store MUST refuse that service use to user tokens. The use is listed in SYS-006 `acts_as` in the integration catalogue by its owner (on the base branch; it reaches this branch when the base is merged in before G3) and in the plan's Constitution Check; the SIM 3.2 inventory text is updated by its owner at the next baseline refresh, carried to G7 (Q1, decided A). Marking an internal person Moved or Left is not part of this feature (F-009 P-01 proposes F-031). (src: FS-REG-05, FS-DM-09, D19 @ Functional Specification v1.5; NFR-SEC-A11 @ Non-Functional Specification v1.5; SIM 3.2, SIM-CON-06 @ Integration Simulation Specification v1.5; SYS-001, SYS-006 @ integration-catalogue.yaml; constitution 1.4.0 P6; spec feedback 1 item 1)

**Unverified records**

- **FR-024**: A person or organisation flagged unverified MUST show an "Unverified" badge (icon and word) in lists, search results and its page. Records created by hand in the hub are not flagged. Leaving unverified records out of AI answers is F-028 (BRU-06, open item O8). (src: FS-REG-10 and its acceptance, FS-MIG-03, BRU-06 @ Functional Specification v1.5)
- **FR-025**: A user holding SRIH Data Steward who may update an unverified record MUST be able to confirm it in one action, which clears the flag and records who and when (Q4, decided). Every other user MUST be refused. (src: FS-REG-10 ("until a steward confirms them"), FS 2.1 (Data steward: "Review, merge, fix, recertify") @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5)

**Reference values**

- **FR-026**: A stakeholder group, role or classification (organisation type and category) that the hub administrator adds MUST be usable in the register and on links at once, with no code release; one the administrator retires MUST no longer be offered for new choices and MUST still show on every record and link that holds it. Only the hub administrator MUST be able to add, change or retire them. The administrator's screens for these values are F-034 (FS-ADM-01) (Q3, decided). (src: FS-REG-08 and its acceptance, FS-ADM-02, BRU-09, FS-DM-06 @ Functional Specification v1.5; NFR-CAP-03 @ Non-Functional Specification v1.5; F-006 FR-006)

**Messages, mocks and tests**

- **FR-027**: Every message this feature shows MUST say what happened and what to do next, in plain English. When the record store is busy or unavailable the user MUST be told so, and no change MUST be lost. Dates MUST be shown as "27 Nov 2026" in Canberra time, and the word "scope" MUST NOT be shown to users. (src: NFR-UX-09, NFR-UX-10 @ Non-Functional Specification v1.5; IT-121 @ Integration Simulation Specification v1.5; FS 9.5, FS 9.6 @ Functional Specification v1.5)
- **FR-028**: Every record-store and directory operation this feature adds MUST be offered by the records mock and the identity mock with their copy of the access rules, MUST have contract tests and a test for each of the five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate), and MUST give the same contract-test result in simulated and sandbox mode. Every screen and route this feature adds MUST be served by the project's one start command in simulated mode and reached by at least one test through it; every route that returns records MUST also be run by the access probe. (src: SIM-MCK-05, SIM-MCK-15, SIM-MCK-16, SIM-CON-08, IT-109, IT-115 @ Integration Simulation Specification v1.5; constitution 1.4.0 P10)

**Synthetic data pack and answer key**

- **FR-029**: The register's people and organisations in the records seed MUST be built from the pack's organisation reference file and cast, by script: one organisation record for each organisation and unit of the Local pack, and one person record for each person of the government cast. The client's own staff in the cast MUST NOT be seeded as person records; they become internal people only through the directory sync (FR-023), exactly one per hub user account in the identity seed (F-009's membership record) (DEC-F014-15). Every link in the records seed MUST name a person record that is in the seed. Items earlier features' tests rely on MUST NOT be changed or removed. (src: SYN-ORG-01, SYN-ORG-03, SYN 8.4 ("Records (CON-08): ... organisations, people, interactions, links"), SYN 9.1, SYN-CHK-04 @ Synthetic Data Specification v1.3; F-014 brief; DEC-F014-15)
- **FR-030**: The pack generator MUST be extended so the pack holds at least one of each case below, generated by script, never by hand:
  1. a hierarchy at least four levels deep (ACT Government, an organisation, a branch, a section), with branches holding people;
  2. one rename of an invented unit, with the date of the change (SYN 7.4 style);
  3. people and organisations in both scopes (Network, Retail-facing) and at each sensitivity level, including an organisation the user may not open with a unit below it that the user may open, and a Retail-facing record carrying a canary phrase;
  4. people with confirmed links in two or more roles, including two roles in one meeting; a person with links on a draft interaction; a person with links on a record in another scope; a link holding a retired role;
  5. for duplicate tests: an input with the same work email as an existing person; one with the same name and organisation; one with the same name in a different unit of the same top organisation; the look-alike pair (same surname and initial, different organisations); one whose only match is a record the test user may not open; a same-name pair in two units whose only shared ancestor is an organisation the test user may not open (expected: no warning; G2 decision 2); an organisation with the same name as an existing one;
  6. stakeholders with one current primary owner and none, one and several secondary owners; stakeholders whose owners changed, with ended assignments; at least one stakeholder with no primary owner (SYN 9.5); a seeded user who is only a secondary owner of a stakeholder; and the seeded SRIH Engager's create cases (naming themselves, naming another user);
  7. archived people and organisations with links and history;
  8. unverified people and organisations (SYN 9.4);
  9. external people with status Moved and Left (SYN 7.3);
  10. for each seeded hub user account in the identity seed, the expected internal person (FR-023), with the hub-wide internal scope, sensitivity "general", directory fields only, no relationship assignment and the paired hub user as responsible person; and one directory change to a hub user's position title (G2 decision 1);
  11. a retired stakeholder group, role and classification still held by existing records.

  (src: F-014 brief; SYN 5.2 ("At least 6 play two roles in the same meeting"), SYN-PPL-05, SYN 7.3, SYN 7.4, SYN-ORG-03, SYN-ORG-04, SYN 9.3, SYN 9.4, SYN 9.5, SYN 9.6 (canaries), SYN 12.2 (FS-REG row) @ Synthetic Data Specification v1.3; SIM-DAT-06, SIM-DAT-08 @ Integration Simulation Specification v1.5)
- **FR-031**: For each case of FR-030 and each seeded user who tests it, the answer key MUST record, before the item is generated: the expected search and list results for the answer key's queries and filters; Roles seen (role, count, last date); each record page's linked lists and "last contact", including an organisation's, worked out over its people and its units' people; the tree; the duplicate outcome, worked out over the hierarchy as that user sees it; the owners and their history; the archive and unverified outcomes; the internal person, with its scope, sensitivity "general", directory fields, no owners, its responsible person (the paired hub user) and that every seeded user who may view business records in either scope finds it and may not change or archive it (G2 decision 1); and the backends each item is seeded into (SYS-006; SYS-001 for item 10) with the expected result of each connector test that uses it. The answer key MUST NOT be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3)
- **FR-032**: The seeds built from the extended pack MUST carry each item's scope, sensitivity, responsible person and who may see it, record the pack version, keep dates as offsets from T and match the pack's items and counts. Two builds from the same pack and configuration MUST be identical. The Local pack counts of SYN 9.1 (10 organisations, 40 people, 150 interactions) MUST still reconcile within 5% (A-02). (src: SYN-SEED-01 to SYN-SEED-04, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16, SYN-PRN-07, SYN-TIM-01, SYN 9.1 @ Synthetic Data Specification v1.3)
- **FR-033**: Every person in the extended pack MUST be invented and already in the cast; emails MUST use only the two simulation domains; phone numbers MUST come from the fictional range; no government, financial or health identifier MUST appear; every item MUST be marked as simulated data. Any invented name the coding agent writes into the generator's configuration (for example the renamed unit) MUST be written under WVR-002, recorded in the writing audit and screened as decision 5 sets; a record that fails a check MUST be fixed by changing the generator or its configuration and regenerating, and each generation MUST be logged. (src: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06 @ Synthetic Data Specification v1.3; SIM-DAT-01 to SIM-DAT-03 @ Integration Simulation Specification v1.5; baseline manifest decisions 4 and 5; WVR-002 @ governance/decisions)

### Non-Functional Requirements

- **NFR-001**: The stakeholder list and record pages MUST load within 3 seconds for 95% of requests, and register search MUST return within 5 seconds for 95% of queries. **Proposal** (measurement method, not from the baseline, which names "Load test and production monitoring" and "Load test"): in this feature they are measured by an automated test in the pipeline in simulated mode with the Local pack. The load test at 200 concurrent users and at year-3 volumes (5,000 people, 800 organisations) is F-036. (src: NFR-PERF-01, NFR-PERF-02, NFR-PERF-03, NFR-PERF-09, NFR 3.1 @ Non-Functional Specification v1.5)
- **NFR-002**: Every screen this feature adds MUST meet WCAG 2.1 level AA, work by keyboard with a visible focus indicator, never use colour as the only signal, follow the responsive rules of FS 9.7, and use plain English at about a Year 8 reading level. (src: NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-UX-09 @ Non-Functional Specification v1.5; FS 9.7 @ Functional Specification v1.5)
- **NFR-003**: All test data MUST be synthetic, and the simulated suite MUST pass with no tenant and no internet. Mock results MUST NOT be treated as proof that the real record store or directory enforces the rules. (src: NFR-SEC-D07, NFR-INT-09, NFR-INT-10, NFR-INT-11 @ Non-Functional Specification v1.5)

### Key Entities

- **Person**: An individual, external or internal: full name, organisation, position title, branch, work email, work phone, person type (External, Internal), status (Active, Moved, Left), source, verified, scope, sensitivity, responsible person; no role. Existing (F-005). **Source**: FS 5.2 @ Functional Specification v1.5.
- **Organisation**: A department, agency, branch, section or team: name, stakeholder group, parent organisation, organisation type, status, scope, sensitivity, responsible person. Existing (F-005). **Source**: FS 5.2 @ Functional Specification v1.5.
- **Relationship assignment**: A hub user's ownership of a stakeholder: stakeholder, user, type (Primary owner, Secondary), start, end. Existing (F-005); the Steward type is F-031's. **Source**: FS 5.2 @ Functional Specification v1.5.
- **Roles seen**: Worked out, never stored: per role, the count and latest date of the person's links that the viewer may open. **Source**: FS-REG-04 @ Functional Specification v1.5.
- **Likely duplicate warning**: The outcome of a save that matches a record the user may open. Not stored. **Source**: FS-REG-02 @ Functional Specification v1.5.
- **Register answer-key entry**: The expected results of FR-031 for one case and one seeded user. Test-only. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For 100% of the answer key's queries and filters, for every seeded user, the list and search results equal the answer key; 0 records the user may not open appear in any list, search, filter value, total, tree, people list, Roles seen or duplicate warning, or open by direct link, and the canary sweep finds 0 canaries outside their scope. (src: FR-001, FR-002, FR-009, FR-020; IT-30)
- **SC-002**: 100% of the pack's duplicate inputs that match a record the user may open give a warning with a link to that record; 0 warnings for the look-alike pair; 0 warnings for the same-name pair whose only shared ancestor is an organisation the user may not open; 0 messages differ when the only match is a record the user may not open. (src: FR-008, FR-009; G2 decision 2)
- **SC-003**: For 100% of stakeholders in the pack, and in a test where two saves set different primary owners at the same moment, exactly one primary owner is current at every moment (0 for the planted no-owner cases), and the owner history equals the answer key; 100% of primary-owner changes are in the change history with who, when, earlier and new owner; 0 saves succeed where an SRIH Engager or an SRIH Relationship Owner names another user as primary owner (at creation or later; DEC-F014-12), where an SRIH Relationship Owner changes a primary owner, where a user who may not update the stakeholder changes its owners, or where a user who is only a secondary owner updates on "own" rights; 0 internal people have an owner. (src: FR-012 to FR-014; G2 decisions 1 and 4)
- **SC-004**: For 100% of people in the answer key, Roles seen (role, count, last date) equals the answer key for every seeded user; after a link with a new role is added, the role shows with 0 edits to the person. (src: FR-016)
- **SC-005**: For 100% of organisations in the pack's hierarchy, the tree each seeded user sees equals the answer key; after a branch is moved, 100% of its people and units are still under it; 100% of moves that would make an organisation its own ancestor are refused; for the pack's hidden organisation with a visible unit, what the user sees is identical to the answer key's tree with the hidden level removed (0 depth, gap or count differences). (src: FR-018 to FR-020)
- **SC-006**: 0 archived records appear in default lists or default search; 100% appear when the user includes archived records and may open them; 100% keep their links, owners and history; 0 delete actions succeed. (src: FR-022)
- **SC-007**: 100% of hub user accounts in the identity seed have exactly one internal person matching the answer key after a pick-up, each with the hub-wide internal scope, sensitivity "general" and the paired hub user as responsible person, and found by 100% of seeded users who may view business records in either scope; 0 changes or archives of an internal person by a user succeed; the position-title change shows after the next pick-up; 0 attempts to create an internal person by hand succeed; 0 writes by the directory sync's service identity to anything other than a person of type Internal succeed, and 0 user-token requests for that service use succeed. (src: FR-011, FR-023)
- **SC-008**: 100% of unverified records show the badge on every surface where they appear; 100% of confirmations by a permitted data steward record who and when; 0 confirmations by other users succeed. (src: FR-024, FR-025)
- **SC-009**: A role added by the hub administrator can be picked on the next link with 0 releases; 0 retired values are offered for new choices; 100% of records and links holding a retired value still show it. (src: FR-026)
- **SC-010**: In the pipeline test in simulated mode, at least 95% of list and record page loads complete within 3 seconds and at least 95% of searches within 5 seconds. (src: NFR-001)
- **SC-011**: 100% of the cases in FR-030 are in the pack, each with an answer-key entry; two builds are identical; the Local pack counts reconcile within 5%; all pack safety checks pass. (src: FR-029 to FR-033)
- **SC-012**: 100% of the record-store and directory operations this feature adds pass their contract tests and five fault tests in simulated mode, and every route it adds is reached through the one start command. (src: FR-028)

## Assumptions

- **A-01 — Existing parts reused (Observed)**: The person, organisation and relationship assignment tables, archive-only records and the no-role rule exist from F-005 (`packages/canonical-model/schemas/person.schema.json`, `organisation.schema.json`, `relationship-assignment.schema.json`); the role and action rights from F-006 (FR-004, FR-006, FR-029); the identity mock and CON-01 from F-004; the shell from F-010. The records seed today (`data/synthetic/seeds/sys-006.json`) holds 7 organisation and 8 person rows (distinct `accountid` and `contactid` values, counted at the plan stage) with placeholder names, no hierarchy, no owners and no unverified, archived, Moved or Left cases; the organisation reference file holds 12 organisations, each with a flat list of invented units and no history (`data/synthetic/generated/pack.json`, read in this session). (src: files read in this session)
- **A-02 — Local pack and units**: This feature extends the Local pack (SYN 9.1), the only pack built so far (F-048). Branches, sections and teams are units in the reference file (SYN-ORG-03) and are not counted among its 10 organisations. The Pilot pack of SYN 9.2 is not part of this feature. (src: SYN 9.1, SYN-ORG-03 @ Synthetic Data Specification v1.3; `features.yml` F-048 entry)
- **A-03 — Status on the list**: Until F-025 adds relationship status (Strong, Steady, Cooling, At risk), the status chip and filter use the record's own status. (src: FS 9.4 S3, FS 5.2, FS 5.4 @ Functional Specification v1.5)
- **A-04 — Duplicate warning, not a block**: FS-REG-02 asks for a warning, so a user may save after it; merging duplicates is Release 2 (FS-R2-03). (src: FS-REG-02, FS-R2-03 @ Functional Specification v1.5)
- **A-05 — Archive scope**: Archiving an organisation does not archive its units or people, and restoring an archived record is not offered; no source asks for either. (src: FS-REG-01, BRU-10 @ Functional Specification v1.5)
- **A-06 — An organisation is worked out over its people (owner: product owner)**: An organisation's people list, card, linked commitments, issues, risks and documents, and "last contact" are worked out over the people of the organisation and of every unit below it that the user may open, as FS-INT-04 rolls up child branches for the timeline; links join a person to an artefact only (FS 5.2 `srih_link`). Roles seen is not shown for an organisation. (src: FS 9.4 S5, FS-INT-04, FS 5.2 @ Functional Specification v1.5; spec feedback 1 item 2 (b), (c))
- **A-07 — Classifications**: "Classifications" in FS-REG-08 means organisation type and the category list (FS 5.2 `srih_category`). (src: FS-REG-08, FS 5.2 @ Functional Specification v1.5)
- **A-08 — A person in a unit points at the unit (owner: product owner)**: A person who belongs to a branch, section or team holds the unit's organisation record as their organisation, not the top organisation with the branch as free text; this is why moving a unit keeps its people (FR-019). The free-text branch field stays on the person as FS-REG-03 lists it and does not place the person in the hierarchy. The duplicate check (FR-008) treats two people as in the same organisation when their organisation records share the same top organisation, units included, worked out over the organisations the user may open (G2 decision 2). **Settled (G2 decision 3)**: feedback 1 item 4 is kept as written, with G2 decision 2. Where "ACT Government" is held as an organisation record at the top of the hierarchy (FR-030 item 1), a user who may open it gets a name-and-organisation check across every directorate below it (more warnings, never fewer; a warning does not block saving, A-04). (src: FS-REG-02, FS-REG-03, FS-REG-07 @ Functional Specification v1.5; F-005 `person.schema.json` (`organisation` reference); spec feedback 1 item 4)

## Dependencies

| Feature | What F-014 needs from it | State |
|---|---|---|
| F-004 Sign-in with Entra | CON-01, the identity mock and its seed, hub groups | Merged |
| F-005 Record store connector and data model | Person, organisation and assignment tables; CON-08; records mock and seed | Merged |
| F-006 Access model | Role and action rights; scope and sensitivity rules; totals over visible records; ring-fencing test pack | Merged |
| F-009 Joiners, movers and leavers | Access follows the directory; records of a leaver stay | Merged |
| F-010 Web app shell | Navigation, layout, role lens chip, error and empty states | Merged |
| F-013 Record screens framework | List, record page, form, filter and search building blocks; paging, error and idempotent-write conventions; the one start command | Not merged. The spec may be reviewed now; the plan gate waits for F-013 (`features.yml`) |
| F-048 Local data pack | The generator, cast, organisation reference file and reconciliation this feature extends | Merged |

Features that build on this one: F-015, F-016 (timeline section), F-021 to F-025 (assessment section: F-025), F-028 (unverified left out of AI), F-030 ("Brief me"), F-031 (stewards, review dates, Moved and Left of internal people), F-032 (owner-changed notification), F-033 (migration, export), F-034 (admin screens), F-035 (follow).

## Baseline decisions applied

| Decision | Where it applies in this spec |
|---|---|
| 1 — Auto mode for AI output is not built | Not applicable: no AI output |
| 2 — Pilot on mocks and synthetic data; no connector switched to live | FR-023, FR-028 (simulated in this build; sandbox run by a person) |
| 3 — Integration console | Not applicable |
| 4 — The coding agent writes invented content only under WVR-002 | FR-033 |
| 5 — Names screened against a test list only | FR-033: people come only from the cast; any new invented name is screened |
| 6 — Pilot in a UST Azure environment in Australia | No new hosting; client values are settings (FR-026) |

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row.

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope parts |
|---|---|---|---|---|
| FS-REG-01 | Functional Specification v1.5 | Covered | FR-001, FR-006, FR-022; Story 1 sc. 1, 2; Story 2 sc. 1; Story 6 | - |
| FS-REG-02 | Functional Specification v1.5 | Covered | FR-008 (same top organisation, A-08), FR-009, FR-010; Story 2 sc. 2 to 5, 8; SC-002 | Merge of duplicates: FS-R2-03, Release 2 |
| FS-REG-03 | Functional Specification v1.5 | Covered | FR-001, FR-007; Story 1 sc. 1; Story 2 sc. 1, 6 | - |
| FS-REG-04 | Functional Specification v1.5 | Covered | FR-016, FR-017; Story 4; SC-004 | - |
| FS-REG-05 | Functional Specification v1.5 | Covered | FR-011, FR-023 (Q1 decided A; G2 decision 1); Story 7 sc. 1 to 5; SC-007 | Moved and Left of internal people: F-031 (F-009 P-01) |
| FS-REG-06 | Functional Specification v1.5 | Covered | FR-012 to FR-015 (G2 decision 4); Story 3 sc. 1 to 10; SC-003 | Owner-changed notification FS-NOT-07: F-032 |
| FS-REG-07 | Functional Specification v1.5 | Covered | FR-018 to FR-021; Story 5; SC-005 | - |
| FS-REG-08 | Functional Specification v1.5 | Covered in part | FR-026; Story 9; SC-009 | Admin screens: F-034 (FS-ADM-01) (Q3) |
| FS-REG-09 | Functional Specification v1.5 | Covered in part | FR-003, FR-004; Story 1 sc. 3, 6 (Q2 decided) | Timeline section: F-016; latest assessment section: F-025; "Brief me": F-030; which values count as "open", and the "open" filter on commitments, issues and risks: F-021 to F-024 |
| FS-REG-10 | Functional Specification v1.5 | Covered in part | FR-024, FR-025; Story 8; SC-008 | Left out of AI answers: F-028 (BRU-06, O8); flag set on migration: F-033 (FS-MIG-03) |
| FS 9.4 S3, S4, S5 | Functional Specification v1.5 | Covered in part | FR-001, FR-003, FR-004; Story 1 | Relationship status chip: F-025; Brief me: F-030; assessment history: F-025 |
| FS 9.3, 9.5, 9.6, 9.7 | Functional Specification v1.5 | Covered | FR-005, FR-027, NFR-002 | Role filter chip on lists: F-015 |
| FS 2.2 | Functional Specification v1.5 | Covered | FR-006, FR-022, FR-025; Story 2 sc. 7; Story 6 sc. 3 | Rights themselves: F-006 |
| FS section 4, FS-ACC-01 to FS-ACC-04 | Functional Specification v1.5 | Covered in part | FR-002, FR-009, FR-015, FR-020 (most restrictive form; D14 confirms before G3); Story 1 sc. 4, 5; Story 5 sc. 4; SC-001, SC-005 | The access model itself: F-006 |
| FS-DM-05 | Functional Specification v1.5 | Covered in part | FR-017 (the "has role X" rule applied to the role-seen filter) | Role filters on artefact views: F-015 |
| FS-DM-06 | Functional Specification v1.5 | Covered | FR-026; Story 9 | - |
| FS-DM-02 | Functional Specification v1.5 | Out of scope | Cited for Story 7's priority only | The link rule itself: F-005 |
| FS 5.1, FS 5.2 | Functional Specification v1.5 | Covered | Key Entities; FR-007, FR-012, FR-016 | Tables themselves: F-005 |
| FS 5.4 | Functional Specification v1.5 | Out of scope | Cited in A-03 only (status rating scale) | Relationship status: F-025 |
| FS 12 (BR-28, BR-29 rows) | Functional Specification v1.5 | Covered | Stories 3 and 5 (cited for priority; met through FS-REG-06, FS-REG-07) | - |
| FS-ACC-05 | Functional Specification v1.5 | Out of scope | No hidden field is shown or added (Data and classification) | Latest assessment section: F-025 |
| FS-INT-04 | Functional Specification v1.5 | Out of scope | Cited in A-06 only | Timeline: F-016 |
| FS-ADM-01 | Functional Specification v1.5 | Out of scope | - | Admin screens: F-034 (Q3) |
| FS-NOT-07 | Functional Specification v1.5 | Out of scope | - | Owner-changed notification: F-032 |
| FS-R2-03 | Functional Specification v1.5 | Out of scope | A-04 | Duplicate merge: Release 2 |
| FS-DM-07 | Functional Specification v1.5 | Covered | FR-007; Story 2 sc. 6 | - |
| FS-DM-08 | Functional Specification v1.5 | Covered | FR-013, FR-014; Story 3 sc. 5, 7, 8 (Q5 decided A) | - |
| FS-DM-09 | Functional Specification v1.5 | Covered | FR-023 (Q1 decided A); Story 7 sc. 1, 2, 4 | Seeded pairing: F-005, F-006 |
| FS-INT-06, BRU-03 | Functional Specification v1.5 | Covered in part | FR-016; Story 4 sc. 3 | Drafts themselves: F-016 |
| FS-ADM-02, BRU-09 | Functional Specification v1.5 | Covered in part | FR-016, FR-026; Story 4 sc. 4; Story 9 sc. 2 | Other reference lists: F-034 |
| FS-MIG-03 | Functional Specification v1.5 | Covered in part | FR-024 (the flag shown) | Setting the flag on import: F-033 |
| BRU-01, BRU-08, BRU-10, BRU-13 | Functional Specification v1.5 | Covered | FR-007, FR-012, FR-022 | - |
| BRU-06 | Functional Specification v1.5 | Out of scope | - | AI answers: F-028 |
| D2, D19 | Functional Specification v1.5 | Covered | FR-016; FR-023 (listed least-permission service identity for directory sync, Q1 decided A); Story 7 sc. 4 | SIM 3.2 inventory text: its owner, at the next baseline refresh (carried to G7) |
| NFR-SEC-A11 | Non-Functional Specification v1.5 | Covered | FR-023; Story 7 sc. 4; SC-007 | - |
| Constitution P6 | Constitution 1.4.0 | Covered | FR-023 (service use listed, least permission, refused to user tokens); Story 7 sc. 4 | Listing in the plan's Constitution Check: G3 |
| NFR-PERF-02, NFR-PERF-03 | Non-Functional Specification v1.5 | Covered in part | NFR-001 (targets; the pipeline measurement is a Proposal); SC-010 | Load test and production monitoring: F-036 |
| NFR-PERF-01, NFR-PERF-09, NFR 3.1 | Non-Functional Specification v1.5 | Out of scope | - | Load at 200 users and year-3 volumes: F-036 |
| NFR-UX-01, 04, 05, 06, 09, 10 | Non-Functional Specification v1.5 | Covered | NFR-002, FR-005, FR-027 | Independent audit: F-036 |
| NFR-SEC-D03, NFR-SEC-D07 | Non-Functional Specification v1.5 | Covered | FR-006, NFR-003 | - |
| NFR-PRV-02, NFR-DAT-06 | Non-Functional Specification v1.5 | Covered | FR-007, FR-019 | - |
| NFR-DAT-01 | Non-Functional Specification v1.5 | Covered in part | FR-012 (primary-owner change audited), FR-021, FR-025; Story 3 sc. 9 | Audit retention itself: F-006, F-008 |
| NFR-DAT-09 | Non-Functional Specification v1.5 | Out of scope | Edge case (owner leaves) | Reassignment: F-031 (F-009 P-01) |
| NFR-DAT-10 | Non-Functional Specification v1.5 | Covered in part | FR-001 (keyword search of people and organisations) | Search by meaning and across other records: F-028 and the record features |
| NFR-CAP-03 | Non-Functional Specification v1.5 | Covered | FR-026 | - |
| NFR-RF-01 | Non-Functional Specification v1.5 | Covered | FR-002; SC-001 | Re-run at every release: F-036 |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Non-Functional Specification v1.5 | Covered | NFR-003, FR-028 | - |
| SIM 3.2, SIM-CON-04, SIM-CON-06, SIM-CON-08 | Integration Simulation Specification v1.5 | Covered | FR-010, FR-023, FR-028 | - |
| SIM-MCK-05, SIM-MCK-15, SIM-MCK-16 | Integration Simulation Specification v1.5 | Covered | FR-010, FR-028 | - |
| SIM-DAT-01 to 03, SIM-DAT-06, SIM-DAT-08, SIM-DAT-10 | Integration Simulation Specification v1.5 | Covered | FR-030, FR-033; Story 10 | - |
| IT-30, IT-109, IT-115, IT-121 | Integration Simulation Specification v1.5 | Covered | FR-002, FR-027, FR-028; SC-001, SC-012 | Sandbox runs: a person |
| SYN-PRN-04, SYN-PRN-07 | Synthetic Data Specification v1.3 | Covered | FR-031, FR-032 | - |
| SYN-ORG-01, 03, 04; SYN 7.3, 7.4 | Synthetic Data Specification v1.3 | Covered in part | FR-021, FR-029, FR-030 items 1, 2, 9 | "History shows the name that applied on the day" on older records: F-016 (timeline); the real mid-2025 directorate restructure needs a checked world fact (SYN-SAF-05); P-02 |
| SYN-SAF-05 | Synthetic Data Specification v1.3 | Out of scope | - | The real restructure needs a checked world fact recorded by a person (P-02) |
| SYN-PPL-05, SYN 5.2, SYN 4.2 | Synthetic Data Specification v1.3 | Covered | FR-030 items 4, 5 | - |
| SYN 9.1, 9.3, 9.4, 9.5, 9.6 | Synthetic Data Specification v1.3 | Covered in part | FR-030, FR-032 | Pilot pack volumes: not in this feature (A-02) |
| SYN-KEY-01, 04, 06 | Synthetic Data Specification v1.3 | Covered | FR-031 | - |
| SYN-SEED-01 to 04; SYN-CHK-02, 04, 08, 11, 15, 16; SYN-TIM-01 | Synthetic Data Specification v1.3 | Covered | FR-029, FR-032, FR-033 | - |
| SYN-SAF-01, 06, 09, 10; SYN-GEN-03, 06 | Synthetic Data Specification v1.3 | Covered | FR-033 | Client clearance of names: F-036 (decision 5) |
| SYN 12.2 (FS-REG row) | Synthetic Data Specification v1.3 | Covered in part | FR-030 | "60 organisations in a tree" and "148 never-contacted people" are Pilot pack figures (A-02) |
| BI-01 | Business intent 1.0 | Covered | Stories 1, 2 | - |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Engager (SRIH Engager) | Finds and views stakeholders; creates own, naming only themselves as primary owner (FR-014); updates own and shared. **Source**: FS 2.1, FS 2.2; F-006 FR-004. Adds and ends secondary owners on stakeholders they may update; may not change a primary owner, even on a stakeholder they own (G2 decision 4). **Source**: FR-012 | Their scopes and clearance |
| Relationship owner (SRIH Relationship Owner) | Creates in scope, naming only themselves as primary owner (FR-014; DEC-F014-12); updates owned stakeholders, meaning those where they are the primary owner (FR-013; a secondary owner gets no "own" rights). **Source**: FS 2.1, FS 2.2; F-006 FR-004. Adds and ends secondary owners on stakeholders they may update; may not change a primary owner (G2 decision 4). **Source**: FR-012 | Their scopes and clearance |
| S&E lead (SRIH S&E Lead) | All of the above in scope; changes primary owners in scope (G2 decision 4); archives. **Source**: FS 2.2 | All in scope |
| Data steward (SRIH Data Steward) | Creates and updates in scope; changes primary owners in scope (G2 decision 4); archives; confirms unverified records (Q4). **Source**: FS 2.1, FS 2.2, FS-REG-10 | Their scopes and clearance |
| Approver, Executive (SRIH Approver, SRIH Executive) | View only in this feature. **Source**: FS 2.2 | Their scopes and clearance |
| Hub administrator | Adds, changes and retires groups, roles and classifications (FR-026); no business records by default. **Source**: FS 2.2, F-006 FR-006 | Configuration only |
| Compliance reviewer, UST support administrator | No business records in this feature (F-006 FR-006; F-009 FR-026). **Source**: FS 2.2 | None |
| Hub service (directory sync) | Reads the directory through CON-01 as the service, read-only; creates and updates people of type Internal through CON-08 as a listed service identity, and nothing else; the use is refused to user tokens (Q1 decided A). **Source**: FS-REG-05, D19; NFR-SEC-A11; constitution P6; SIM 3.2; FR-023 | Least permission: people of type Internal only |
| Synthetic-data maintainer and tests | Rebuild the pack, seeds and answer key; play the cases. **Source**: SYN-SEED-01, SYN-KEY-06 | Synthetic data only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Person: names, organisation, position title, branch, work email, work phone, person type, status, source, verified | general-personal (F-005 schema) | Existing | Yes; invented people only |
| Organisation: name | public (F-005 schema) | Existing | No |
| Organisation: group, parent, type, status | general (F-005 schema) | Existing | No |
| Relationship assignment: stakeholder, user, type, start, end | general-personal (F-005 schema) | Existing | Yes |
| Roles seen (worked out, not stored) | general-personal, from links | New view of existing data | Yes |
| Duplicate warning (not stored) | As the record it names | New view | Yes |
| Primary-owner change: who, when, earlier and new owner (FR-012) | security for the change history (F-005 decision) | Existing history, new use | Hub users only |
| Unverified confirmation: who and when | security for the change history (F-005 decision) | Existing field, new use | Hub user only |
| Organisation: earlier name and the date it changed (FR-021; DEC-F014-13) | public (as the name); general (the date) | New field (plan ADR-F014-06) | No |
| Register answer-key entries | general; test-only | New | References invented people |

No opinion field (notes, sentiment, stakeholder views, relationship comment) is shown or added by this feature; the latest assessment section is F-025 (Q2). Every record carries scope and sensitivity from creation (DC-01). Only work details are held (DC-06). (src: Data Classification and Privacy Standard v2.4.0; F-005 FR-024; FS-ACC-05 @ Functional Specification v1.5)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | Hub to record store and back, as the signed-in user | People, organisations, relationship assignments and links: list, search, read, create, update, archive | public, general, general-personal | Catalogue release F; simulated only in this build |
| SYS-006 Dataverse | CON-08 | Hub to record store, no user present, as a listed service identity that may create and update people of type Internal only; refused to user tokens | Internal people created and updated from the directory (FR-023; Q1 decided A) | general-personal | Catalogue release F; simulated only in this build |
| SYS-001 Microsoft Entra ID | CON-01 | Directory to hub, read-only, as the service | Hub user accounts: name, position title, work email, work phone | general-personal | Catalogue release F; simulated only in this build |

**Source**: integration-catalogue.yaml v2.7.0 (SYS-001 `general-personal`; SYS-006 all classes, acts as the signed-in user). The directory-sync service use of SYS-006 has been added to `acts_as` by the catalogue owner on the base branch and reaches this branch when the base is merged in before G3 (spec feedback 1 item 1). SIM 3.2 @ Integration Simulation Specification v1.5; its inventory text is updated by its owner at the next baseline refresh, carried to G7. D19 @ Functional Specification v1.5; NFR-SEC-A11 @ Non-Functional Specification v1.5.

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-PERF-02, NFR-PERF-03 | Page load (3 s) and search (5 s) for 95% (NFR-001) |
| NFR-PERF-01, NFR-PERF-09 | Load at 200 users and year-3 volumes: F-036 |
| NFR-UX-01, 04, 05, 06, 09, 10 | Accessible, plain-English screens and messages |
| NFR-SEC-D03, NFR-SEC-D07 | Classification on every record; synthetic test data |
| NFR-SEC-A11 | Directory sync writes internal people with a listed least-permission service identity (FR-023) |
| NFR-PRV-02 | Work details only |
| NFR-DAT-01, NFR-DAT-06 | Change history; validation |
| NFR-DAT-10 | Keyword search of people and organisations |
| NFR-CAP-03 | New groups by setting |
| NFR-RF-01 | Ring fence on every new surface |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Mocks with no tenant; mock credentials; evidence from real services |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Stakeholder list and search, person and organisation pages, tree, people list, Roles seen, linked-record lists and the duplicate warning. Ring-fencing and residency assessment (D14) before G3; each surface added to the ring-fencing test pack (FR-002) |
| Scores, ranks, profiles or records opinion about a person | Yes | No score, rank or opinion is added. Roles seen summarises a named person's history and the duplicate check matches people; the privacy and automated-decision assessment (D12) confirms or rules out that this is profiling (REG-004 is To confirm) |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006/CON-08 and SYS-001/CON-01. The CON-08 and CON-01 connector specifications and the records and identity mock specifications (D11) are updated for any operation this feature adds; CON-08 is also used by a listed service identity for internal people only (FR-023, Q1 decided A), which the plan lists in its Constitution Check (P6) |
| Needs live use of a system the catalogue marks `not_approved` | No | Both are `baseline`; no live use (decision 2) |
| The web app would call a service directly, not through the backend-for-frontend | No | All calls go through the backend-for-frontend |
| Sends anything to a person or system outside the organisation | No | Nothing is sent; owner-change notification is F-032 |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub or a mock. The coding agent writes the generator and its configuration, including any invented unit name (FR-033, WVR-002). Assessment: an E09 check before G3 that the new pack content adds no agent-written prose beyond the logged names |
| Adds a licence, service or usage charge | No | No new licence or service; people and organisations are already in the record store's tables (F-005). The cost model (D13) states this as zero, with the reason |
| Touches a regulatory obligation | Yes | Potential rows: REG-001 (ring fence on new surfaces), REG-002 (SYS-001 residency is a placeholder in the catalogue), REG-003 (data about people), REG-004 (To confirm), REG-007 (archived records kept with history; To confirm). The compliance owner decides applicability; this spec decides none |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption (Observed) | Existing parts from F-004, F-005, F-006, F-010 and F-048 are reused; the records seed lacks the register cases | Tech lead | G3 |
| A-02 | Assumption | The Local pack is extended; units are not counted among its 10 organisations | Product owner | G2 |
| A-03 | Assumption | Status on the list is the record's own status until F-025 | Product owner | G2 |
| A-04 | Assumption | A duplicate warning does not block saving | Product owner | G2 |
| A-05 | Assumption | Archiving an organisation does not archive its units or people; no restore | Product owner | G2 |
| A-06 | Assumption | An organisation's people list, card, linked lists and "last contact" are worked out over the people of the organisation and its units that the user may open; no Roles seen on an organisation | Product owner | G2 |
| A-07 | Assumption | "Classifications" are organisation type and category | Product owner | G2 |
| A-08 | Assumption (settled, G2 decisions 2 and 3) | A person in a unit points at the unit record; the duplicate check compares top organisations, units included, over the organisations the user may open | Product owner | G2 (settled) |
| P-01 | Decided (human-owned files) | Q1 is decided A. The catalogue owner has added the directory-sync service use to SYS-006 `acts_as` on the base branch; it reaches this branch when the base is merged in. The SIM 3.2 inventory text is updated by its owner at the next baseline refresh | Catalogue owner; SIM 3.2 owner | Catalogue: before G3; SIM 3.2: G7 |
| P-02 | Proposal | A person records the earlier names of the mid-2025 directorate restructure, with source and date checked, in the world facts file, so a later feature can play the real restructure (SYN 7.4, SYN-SAF-05) | Product owner | Before F-036 |
| Q1 to Q5 | Decided (spec feedback 1) | See Clarifications and `clarifications-pending.md` | Product owner, security lead, architect | Decided at G2, round 1 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Stakeholder, organisation, person, relationship owner, roles seen, unit, top organisation | **Proposed for the glossary**; owner: glossary owner. Not in the approved glossary (it holds placeholders only); defined in this spec's Terms paragraph from FS 5.1, 5.2 and FS-REG-04 to 07 |
| Hub user, hub group, seeded user | Defined in the F-004 spec |
| Role, scope, sensitivity, responsible person | Defined in FS 2.2, FS-ACC-03, FS-ACC-04, FS-DM-08 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-014 brief, 2026-12-04 | Not a file |
| `AGENTS.md` | Repository instructions | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decisions 1 to 6 | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/business-intent.md` | 1.0, 30 Nov 2026 | `4062d4989d2c` |
| `governance/baseline/design-reference.md` | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `967b17b44fea` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
| `features.yml` | Backlog draft | `1e6a6a679132` |
| `specs/005-record-store-connector-and/spec.md` | F-005 spec (merged) | `92a4e3930a25` |
| `specs/006-access-model/spec.md` | F-006 spec (merged) | `96fd3dc3aafd` |
| `specs/009-joiners-movers-and-leavers/spec.md` | F-009 spec (merged) | `78b6708d75b2` |
| `packages/canonical-model/schemas/person.schema.json` | F-005 (read in this session) | `e07f79f7b310` |
| `packages/canonical-model/schemas/organisation.schema.json` | F-005 (read in this session) | `72ef171108ae` |
| `packages/canonical-model/schemas/relationship-assignment.schema.json` | F-005 (read in this session) | `891c845fa31c` |
| `data/synthetic/types.ts` | Pack types (read in this session) | `ab88db66cb72` |
| `data/synthetic/hub-records.ts` | Records seed generator (read in this session) | `15b7edf28e03` |
| `data/synthetic/config/local-generation-plan.json` | F-048 (read in this session) | `a49a13715dcd` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd v2.7.0 | `b68c85187c06` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |
| `specs/014-stakeholder-register-and-organisation/review/spec-feedback-1.md` | Spec gate feedback 1 (decision for Q1 to Q5) | `d26a9bf24fa2` |
| `specs/014-stakeholder-register-and-organisation/reviews/spec-review.md` | Independent review, pass 1 | `ea1b4e29fc3d` |

## Gate status

G2: not approved (filled only by the approval record)
