# Feature Specification: Interaction history

**Feature Branch**: `sdd/F-016`

**Created**: 2026-12-06

**Status**: Draft, for the spec gate (G2)

**Input**: User description: "Feature F-016 - Interaction history. Create the feature with --number 16 --short-name interaction-history. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.3. Also the shared timeline building block moved here from F-013 (F-013 spec approval item 3; FS 9.4 S7) - "Upcoming and overdue" then "History", each entry with type icon, date, subject, people and role chips - which the record page's timeline slot shows and later features reuse. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated"

## Clarifications

### Session 2026-12-06 (specify, no person available)

Six questions were raised (`clarifications-pending.md`; Q6 was added at spec review pass 1). Each carries a recommended default, applied below and marked (assumed - pending review), as `prompts/clarify-headless.md` step 3 describes. None is a person's decision. No question is left open.

- Q1: What goes into "Upcoming and overdue"? → **A** (assumed - pending review): the timeline building block holds any kind of dated entry, and each kind says which of its entries are upcoming or overdue. This feature adds interactions: an interaction dated after the current time is upcoming, and an interaction is never overdue. Overdue entries come from later features that own a due date (commitments, F-021). Applied in FR-001, FR-003, FR-009, Story 8.
- Q2: How does this feature meet FS-INT-03 ("raise commitments, issues and risks from inside an interaction") when those records belong to F-021, F-022 and F-023? → **A** (assumed - pending review): the interaction page keeps three action places ("Add commitment", "Add issue", "Add risk") that those features fill, and hands each the interaction and its people with their roles so the new record opens pre-linked. A place no feature has filled is not shown. Applied in FR-025, Story 7.
- Q3: Does the timeline show system entries ("record created", "owner changed")? → **A** (assumed - pending review): the building block shows a system entry differently from an entry a person wrote, so a later feature can add them; this feature adds no system entries. Applied in FR-002, Story 8 scenario 5.
- Q4: Who may change a confirmed interaction, and can it go back to Draft? → **A** (assumed - pending review): a user whose update right in FS 2.2 covers the interaction may change it; it stays Confirmed; the confirmation rules of FR-021 still hold after each change; every change is audited; it never returns to Draft. Applied in FR-019, Story 4 scenario 6.
- Q5: Which interactions make up an organisation's timeline? → **A** (assumed - pending review): every interaction linked to a person of the organisation or of any unit below it, worked out over the hierarchy as F-014 FR-020 shows it to the user, each interaction once. This is the rule F-014 A-06 applies to an organisation's linked lists. Applied in FR-008, Story 2.
- Q6: What does FS 2.2's "Owned stakeholders" update right for SRIH Relationship Owner cover? → **A** (assumed - pending review): interactions linked to a stakeholder the Relationship Owner owns, as well as interactions they own themselves. The narrower reading (only interactions they own) is the other option. Applied in FR-014, Story 3 scenario 12.

Spec review pass 1 (`review/spec-feedback-1.md`) accepted Q1 to Q5 as written and decided the archive and soft delete requirement (FR-035, Story 11). A person decided that, so it is not an assumption.

## User Scenarios & Testing

Terms: an **interaction** is a meeting, email, call, briefing, workshop or informal talk held in the hub (FS-INT-01, FS 5.2 `srih_interaction`). A **link** joins one person to one artefact and carries the role the person played (FS 5.1, FS-DM-01). A **draft** is an interaction whose status is Draft; it becomes **confirmed** when its owner confirms it (FS-INT-06). The **owner** of an interaction is its responsible person (FS-DM-08). The **timeline** is the vertical list of dated entries about one record (FS 9.4 S7). A **timeline entry** is one item on it. An **entry kind** is the type of record an entry stands for (an interaction here; a commitment in F-021). The **timeline building block** is the shared part of the web app that shows a timeline and that later features reuse. A record a user **may open** is one the access model (F-006) returns to that user. **Stakeholder**, **unit**, **top organisation**, **internal person** and **external person** are as the F-014 spec defines them. **Hub user**, **seeded user** and **seeded test user** are as the F-004 spec defines them. An **archived** interaction (SRIH Data Steward) and a **soft-deleted** interaction (SRIH S&E Lead) are out of every view but kept, with their history, and can be restored by the same role (FR-035). **T** is the reference day of the synthetic pack: every pack date is an offset from T (SYN-TIM-01). (src: FS 5.1, FS 5.2, FS-INT-01, FS-INT-06, FS-DM-01, FS-DM-08, FS 9.4 S7 @ Functional Specification v1.5; SYN-TIM-01 @ Synthetic Data Specification v1.3)

### User Story 1 - See everything that has happened with a person on one timeline (Priority: P1)

An engager opens a government contact and sees, in one place, every meeting, email, call, briefing, workshop and informal talk the hub holds with that person: newest first, with who was there and in what role.

**Source**: FS-INT-04, FS-REG-09 ("timeline"), FS 9.4 S4, S7 @ Functional Specification v1.5; `features.yml` F-016 entry.

**Why this priority**: A chronological history of engagement is a business requirement (BR-09) and the record page's timeline section has been waiting for this feature since F-013 and F-014. **Source**: FS 12 (BR-09 covered by FS-INT-04) @ Functional Specification v1.5; F-014 FR-003.

**Independent Test**: **Proposal** — Sign in as each seeded test user of the answer key, open each person the answer key lists, and compare the timeline (groups, order, entries, people and role chips) with the answer key.

**Acceptance Scenarios**:

1. **Given** a person the user may open, with confirmed interactions, **When** the record page opens, **Then** the Summary tab's timeline column shows a "History" group listing every interaction linked to the person that the user may open, newest first, as the answer key records for that user. **Source**: FS-INT-04, FS 9.4 S7 @ Functional Specification v1.5; design reference §1.2, §1.3.
2. **Given** a timeline entry for an interaction, **When** it is shown, **Then** it has a type icon with the type in words, the date as "27 Nov 2026", the subject, a status pill with an icon and a word, and the people on the interaction that the user may open, each with a chip for every role they held in it. **Source**: FS 9.4 S7, FS 9.5 (role chip, status chip) @ Functional Specification v1.5; design reference §1.3.
3. **Given** a person linked to an interaction in two roles, **When** the entry is shown, **Then** the person appears once with two role chips. **Source**: FS-DM-03, FS 9.5 ("several per item allowed") @ Functional Specification v1.5; SYN 5.2 ("play two roles in the same meeting") @ Synthetic Data Specification v1.3.
4. **Given** an entry, **When** the user selects it, **Then** it expands in place to show the summary, if the user may see that field, and a link that opens the interaction page. **Source**: design reference §1.3 ("Entries expand in place").
5. **Given** a person with more interactions than one page holds, **When** the user asks for more, **Then** the next page follows with no entry repeated or skipped. **Source**: F-013 FR-008 (paging conventions); FS 9.8 ("Lists are paged") @ Functional Specification v1.5.
6. **Given** a person with no interactions the user may open, **When** the record page opens, **Then** the timeline shows one sentence and one action: "No interactions yet. Log one." **Source**: FS 9.5 (empty state) @ Functional Specification v1.5.
7. **Given** an interaction that was held before a unit was renamed, **When** its entry shows a person's organisation, **Then** it shows the name that applied on the interaction's date, while the person's record page shows the current name. **Source**: SYN 7.4 ("Hub history shows the name that applied on the day"), SYN-ORG-04 @ Synthetic Data Specification v1.3; F-014 FR-021.
8. **Given** a width under 768 CSS pixels, **When** the Summary tab is shown, **Then** the timeline sits below key details and above the assistant column. **Source**: FS 9.7 @ Functional Specification v1.5; design reference §3; F-013 FR-016.
9. **Given** a visible interaction that also links a person the user may not open, **When** its entry and its page are shown, **Then** only the other people appear, with no name, count, "+1" or gap for the hidden one. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-006 FR-029.
10. **Given** the records mock in each of its five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate), **When** the timeline is opened, **Then** the user sees a loading message, then either the right entries with none repeated, or a plain-English message that the hub is busy with a way to try again, and never a partial list shown as complete. **Source**: SIM-MCK-05, IT-121 @ Integration Simulation Specification v1.5; NFR-UX-10 @ Non-Functional Specification v1.5.
11. **Given** a timeline that would return a restricted interaction, **When** the access log cannot be written, **Then** the read is refused with a plain-English message and no entry is shown. **Source**: FS-ACC-08 @ Functional Specification v1.5; F-013 FR-032.

---

### User Story 2 - See an organisation's history, including its branches (Priority: P1)

An S&E lead opens a directorate and sees one timeline of every interaction with anyone in that directorate or in any branch, section or team below it.

**Source**: FS-INT-04 acceptance ("Timeline for an organisation includes interactions of its child branches"), FS 9.4 S5 @ Functional Specification v1.5.

**Why this priority**: Engagement with government is with organisations as much as with people; the acceptance test of FS-INT-04 is about organisations. **Source**: FS-INT-04 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — For each organisation of the answer key's hierarchy, open its record as each seeded test user and compare the timeline with the answer key.

**Acceptance Scenarios**:

1. **Given** an organisation with units and people in them, **When** the user opens it, **Then** its timeline lists every interaction the user may open that is linked to a person of the organisation or of any unit below it, each interaction once, newest first (Q5, assumed - pending review). **Source**: FS-INT-04 acceptance @ Functional Specification v1.5; F-014 A-06.
2. **Given** one interaction linked to two people of the same organisation, **When** the organisation's timeline is shown, **Then** the interaction appears once. **Source**: FS-INT-04 ("one timeline") @ Functional Specification v1.5.
3. **Given** a unit below an organisation the user may not open, **When** the user opens the nearest organisation above it that they may open, **Then** the unit's interactions are included, and nothing names, counts or hints at the hidden organisation. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-014 FR-020.
4. **Given** a branch that was moved under another organisation, **When** either organisation's timeline is shown, **Then** the branch's interactions appear under its current parent only. **Source**: FS-REG-07 ("moving a branch keeps its people") @ Functional Specification v1.5; F-014 FR-019. **Proposal**.

---

### User Story 3 - Record an interaction by hand (Priority: P1)

An engager logs a phone call with a government contact: type, date, subject, who took part and in what role, a summary, notes, decisions, outcomes, the stakeholder's views and topics.

**Source**: FS-INT-01, FS-INT-02, FS 9.4 S6, FS-DM-01, FS-DM-03, FS-DM-04 @ Functional Specification v1.5.

**Why this priority**: Without a way to record interactions there is no history to show. Capture (F-018) adds the automatic route later and depends on this feature. **Source**: FS-INT-01 @ Functional Specification v1.5; `features.yml` F-018 `depends_on`.

**Independent Test**: **Proposal** — As each seeded test user, log the answer key's form inputs and compare the saved interaction, its links and the refusals with the answer key.

**Acceptance Scenarios**:

1. **Given** a user whose role allows create, **When** they log an interaction of each of the six default types with a date and time, a subject and people with a role each, **Then** it is saved as a Draft with them as its owner, a scope they belong to and a sensitivity level they are cleared for. **Source**: FS-INT-01, FS-INT-06, FS-DM-08, FS 2.2 @ Functional Specification v1.5; DC-01 @ Data Classification and Privacy Standard v2.4.0.
2. **Given** the form, **When** the user fills notes, decisions, outcomes and stakeholder views, **Then** each is saved and shown as its own field, never merged into one. **Source**: FS-INT-02 @ Functional Specification v1.5.
3. **Given** the people grid, **When** the user adds an external person, **Then** only roles of the Stakeholder side are offered; **and when** they add an internal person, **Then** only roles of the Client side are offered. **Source**: FS-DM-01 @ Functional Specification v1.5.
4. **Given** one person, **When** the user gives them two roles in the same interaction, **Then** both are saved, as two links. **Source**: FS-DM-03, FS-DM-04 @ Functional Specification v1.5.
5. **Given** a user without create rights (SRIH Approver, SRIH Executive, SRIH Hub Administrator, SRIH Compliance Reviewer, SRIH Support Admin), **When** they try to log an interaction, **Then** the hub refuses with a plain-English message and saves nothing. **Source**: FS 2.2, FS-ACC-01, FS-ACC-02 @ Functional Specification v1.5; F-006 FR-004.
6. **Given** a save that reaches the hub twice (a retry), **When** both arrive, **Then** one interaction exists. **Source**: SIM-MCK-05 ("duplicate") @ Integration Simulation Specification v1.5; F-013 conventions (idempotent writes).
7. **Given** a person the user may not open, **When** they search for people to add, **Then** that person is not offered and cannot be linked by any route. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5.
8. **Given** a user without the column profile for notes and stakeholder views, **When** they open an interaction that has them, **Then** both fields show as masked, never as empty, and their values never reach the browser. **Source**: FS-ACC-05 @ Functional Specification v1.5; NFR-PRV-04 @ Non-Functional Specification v1.5; design reference §1.2.
9. **Given** two users who both opened the same interaction, **When** the second saves a change after the first has saved one, **Then** the second save is refused as a conflict with a plain-English message, and the first change is kept. **Source**: SIM-CON-04 ("conflict") @ Integration Simulation Specification v1.5. **Proposal**.
10. **Given** any user, **When** they look for a way to delete an interaction for good (hard delete), **Then** none is offered and a hard-delete request is refused. Soft delete and archive are separate actions for two roles (Story 11). **Source**: BRU-10 ("archived, not deleted"), FS 2.2 (SRIH S&E Lead: soft delete; SRIH Data Steward: archive) @ Functional Specification v1.5.
11. **Given** the form with type, date and time or subject left empty, or a type or topic not on its list, **When** the user saves, **Then** the hub refuses with a message naming the field. **Source**: NFR-DAT-06 @ Non-Functional Specification v1.5. **Proposal** for which fields are required.
12. **Given** an SRIH Relationship Owner who owns a stakeholder, **When** they update a confirmed interaction linked to that stakeholder that someone else owns, **Then** the change is saved; **and when** the interaction is linked only to stakeholders they do not own and they do not own it, **Then** the hub refuses with a plain-English message and changes nothing (Q6, assumed - pending review). **Source**: FS 2.2 ("Owned stakeholders") @ Functional Specification v1.5. **Proposal** for the reading.

---

### User Story 4 - Drafts stay private until the owner confirms them (Priority: P1)

A draft is work in progress. Only its owner sees it until they confirm it; then everyone who may open it sees it. The hub will not confirm an interaction whose people are incomplete.

**Source**: FS-INT-06, BRU-03, FS-DM-02, FS-ROL-02 @ Functional Specification v1.5.

**Why this priority**: Drafts that leak would show unchecked content to colleagues, reports and the assistant. **Source**: FS-INT-06, BRU-03 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — For each draft in the answer key, look for it as its owner and as every other seeded test user on every surface; then confirm the answer key's confirmation cases and compare the outcomes.

**Acceptance Scenarios**:

1. **Given** a draft, **When** any user other than its owner (including an SRIH S&E Lead in the same scope) looks at any timeline, list, search, total, "last contact" date, Roles seen or the draft's direct link, **Then** the draft does not appear, is not counted and opens nothing. **Source**: FS-INT-06 acceptance, BRU-03 @ Functional Specification v1.5; F-014 FR-016.
2. **Given** a draft, **When** its owner opens the timeline, **Then** the draft is shown with a "Draft" pill (icon and word). **Source**: FS-INT-06 @ Functional Specification v1.5; FS 9.5 (status chip). **Proposal** (no source says whether the owner sees their own draft on the timeline).
3. **Given** a draft whose links all have a role, with at least one internal person and at least one external person, **When** its owner confirms it in one action, **Then** it becomes Confirmed and appears to every user who may open it. **Source**: FS-INT-06, FS-DM-02, FS-ROL-02 @ Functional Specification v1.5.
4. **Given** a draft with a link that has no role, or with no internal person, or with no external person while its type is not "internal only", **When** the owner tries to confirm it, **Then** the hub refuses, says in plain English which rule is not met, and the interaction stays a Draft. **Source**: FS-DM-02, FS-ROL-02 acceptance ("cannot move from Draft to Confirmed with a role missing") @ Functional Specification v1.5.
5. **Given** a draft, **When** a user who is not its owner tries to confirm it, **Then** the hub refuses. **Source**: FS-INT-06 ("until its owner confirms it") @ Functional Specification v1.5.
6. **Given** a confirmed interaction, **When** a user whose update right covers it changes it, **Then** it stays Confirmed, the change history records who changed what and when, and a change that would break the rules of scenario 4 is refused; **and when** a user whose right does not cover it tries, **Then** the hub refuses (Q4, assumed - pending review). **Source**: FS 2.2 @ Functional Specification v1.5; NFR-SEC-D06, NFR-DAT-01 @ Non-Functional Specification v1.5.
7. **Given** a draft, **When** a user other than its owner (SRIH S&E Lead and SRIH Data Steward included) tries to read or update it, **Then** the hub refuses as if it did not exist and changes nothing. **Source**: FS-INT-06, BRU-03 @ Functional Specification v1.5.

---

### User Story 5 - Narrow the timeline to what matters (Priority: P2)

Before a meeting about pricing, an engager filters a directorate's timeline to the last six months, to meetings, to people seen as Regulator, and to the pricing topic.

**Source**: FS-INT-04 ("filters for date, type, role, topic and person") @ Functional Specification v1.5; design reference §1.3 ("Filters (time, type, owner) with the active filter stated in words", "A search box").

**Why this priority**: Long histories are only useful if the user can find the part they need. **Source**: SYN 12.2 (FS-INT row: "24 months; ... dense and sparse stakeholders") @ Synthetic Data Specification v1.3.

**Independent Test**: **Proposal** — Apply each of the answer key's filter combinations as each seeded test user and compare the entries.

**Acceptance Scenarios**:

1. **Given** a timeline, **When** the user filters by a date range, an interaction type, a role, a topic, a person, an owner or a keyword, alone or together, **Then** only the entries that meet every chosen filter are shown, as the answer key records. **Source**: FS-INT-04 @ Functional Specification v1.5; design reference §1.3.
2. **Given** a role filter "Regulator", **When** it is applied, **Then** the timeline shows only interactions with at least one link in that role. **Source**: FS-DM-05, FS-ROL-01 acceptance @ Functional Specification v1.5.
3. **Given** any active filter, **When** the timeline is shown, **Then** the filter is stated in words above the entries, and one action clears all filters. **Source**: design reference §1.3; FS-ROL-04 ("A user may clear the role filter") @ Functional Specification v1.5.
4. **Given** the filter choices, **When** they are offered, **Then** they come only from entries the user may open, and no value, count or person reveals a record the user may not open. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-006 FR-029.

---

### User Story 6 - Check the original (Priority: P2)

An interaction made from a saved email, a calendar event or a document keeps a link to that source. A user who may see the source can open it from the interaction to check what was said.

**Source**: FS-INT-05 @ Functional Specification v1.5.

**Why this priority**: Records must be checkable against their source (NFR-23 in the trace of FS-INT-05), and the assistant's and briefing's sources (F-028, F-030) rely on it. **Source**: FS-INT-05 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — For each source case in the answer key, open the source as each seeded test user named and compare the outcome.

**Acceptance Scenarios**:

1. **Given** an interaction whose source is an email or calendar event in the opening user's own mailbox or calendar, or a document they may open, **When** they choose "View source", **Then** the original opens. **Source**: FS-INT-05 acceptance @ Functional Specification v1.5; DC-07 @ Data Classification and Privacy Standard v2.4.0.
2. **Given** an interaction whose source the user may not see (another user's email or event, or a document outside their access), **When** they choose "View source", **Then** the hub says plainly that they can't open the original and who to ask (the interaction's owner), and shows nothing of the source. **Source**: FS-INT-05 ("for users who may see it"), FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; NFR-PRV-03 @ Non-Functional Specification v1.5.
3. **Given** an interaction whose source no longer exists, **When** the user chooses "View source", **Then** the hub says plainly that the original is no longer available. **Source**: NFR-UX-10 @ Non-Functional Specification v1.5. **Proposal**.
4. **Given** a timeline entry for an interaction with a source, **When** it is shown, **Then** it carries a source icon. **Source**: FS 9.5 (source link) @ Functional Specification v1.5.
5. **Given** the interaction form, **When** the user sets the source, **Then** they can choose a document they may open, or an email or calendar event of their own; a source they cannot open at that moment is refused with a plain-English message. **Source**: FS 9.4 S6 ("source link") @ Functional Specification v1.5; NFR-PRV-03 @ Non-Functional Specification v1.5. **Proposal**.
6. **Given** the mail, calendar or documents mock is down, **When** the user chooses "View source", **Then** the hub says the original can't be opened right now and to try again later, and nothing else on the page changes. **Source**: NFR-UX-10 @ Non-Functional Specification v1.5; SIM-MCK-05 @ Integration Simulation Specification v1.5.

---

### User Story 7 - Raise follow-up work from an interaction (Priority: P2)

After a meeting, the engager adds the commitment that was made, straight from the interaction, and it opens already linked to the meeting and the people in it.

**Source**: FS-INT-03 @ Functional Specification v1.5.

**Why this priority**: Commitments, issues and risks come out of interactions; re-entering the people is error-prone. **Source**: FS-INT-03 acceptance @ Functional Specification v1.5.

**Independent Test**: **Proposal** — Fill each action place with a test registration in the building block's own tests; check that the place is hidden when unfilled and that the hand-over carries the interaction and its people with their roles.

**Acceptance Scenarios**:

1. **Given** an interaction page, **When** no feature has filled the "Add commitment", "Add issue" or "Add risk" place, **Then** that action is not shown (Q2, assumed - pending review). **Source**: F-013 FR-016 ("A column no feature has filled MUST NOT be shown"; same rule for action places). **Proposal**.
2. **Given** a feature that has filled a place, **When** the user chooses it, **Then** that feature receives the interaction and each of its people with their roles, so its new record opens pre-linked. **Source**: FS-INT-03 acceptance ("New commitment opens pre-linked to the interaction and its people") @ Functional Specification v1.5.
3. **Given** a user whose role does not allow creating the record a place makes, **When** the page is shown, **Then** that action is not shown. **Source**: FS-ACC-01 ("shows only the menu items the user's roles allow") @ Functional Specification v1.5; design reference §1.2 ("Only actions the user's role allows are shown").

---

### User Story 8 - Later features reuse the timeline building block (Priority: P2)

Commitments (F-021), capture (F-018) and the activity feed (F-035) need a timeline of their own entries. They reuse one building block with the same groups, entry layout and access behaviour, instead of building their own.

**Source**: `features.yml` F-016 entry ("which ... later features reuse"); F-013 G2 condition 3 (timeline moved to F-016); design reference §4 ("Timeline content: F-016 Interaction history, F-021 Commitments").

**Why this priority**: One shared definition (constitution P3) and one access behaviour on every surface (DC-05). **Source**: constitution 1.4.0 P3; DC-05 @ Data Classification and Privacy Standard v2.4.0.

**Independent Test**: **Proposal** — In the building block's own tests, register a second entry kind made from the pack's overdue commitments and check grouping, order, layout and access behaviour. The records seed (`sys-006.json`) already holds 3 commitments with status "overdue" and the Local plan sets 20 commitments (**Observed**), so the test has what it needs; the expected order is in the answer key (FR-031 item 10).

**Acceptance Scenarios**:

1. **Given** entries of any kind, **When** the timeline is shown, **Then** "Upcoming and overdue" comes first and "History" second; a group with no entries is not shown. **Source**: `features.yml` F-016 entry; design reference §1.3.
2. **Given** an entry kind that marks some entries overdue and some upcoming, **When** the timeline is shown, **Then** overdue entries come first in "Upcoming and overdue", oldest due date first, then upcoming entries, soonest first; History is newest first. **Source**: design reference §1.3 ("grouped first, then history, newest first"). **Proposal** for the order inside the first group.
3. **Given** an interaction dated after the current time, **When** the timeline is shown, **Then** it is in "Upcoming and overdue"; once its date has passed it is in "History" (Q1, assumed - pending review). A draft dated after the current time is in "Upcoming and overdue" for its owner only; no other user sees it there or anywhere. **Source**: `features.yml` F-016 entry; FS-INT-04, FS-INT-06 @ Functional Specification v1.5.
4. **Given** an overdue entry, **When** it is shown, **Then** it carries the overdue icon and the word "Overdue", never colour alone. **Source**: FS 9.2 (`color.alert.overdue`: "Red, with icon"), FS 9.5 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5.
5. **Given** an entry kind marked as a system entry, **When** it is shown, **Then** it looks different from an entry a person wrote, in a way that does not rely on colour alone (Q3, assumed - pending review). **Source**: design reference §1.3 ("System entries ... look different").
6. **Given** a feature that adds an entry kind, **When** it does so, **Then** it adds no change to the building block, and its entries follow the same access rule, paging and messages. **Source**: `features.yml` F-013 entry ("each MVP feature adds content rather than plumbing"); DC-05 @ Data Classification and Privacy Standard v2.4.0.

---

### User Story 9 - Interaction types and topics are settings (Priority: P3)

The client's hub administrator adds an interaction type, such as "site visit", or a topic, and users can pick it at once. A retired type or topic cannot be picked but still shows on older interactions.

**Source**: FS-INT-01 ("Types are configurable"), FS-ADM-02, BRU-09, FS-DM-06 @ Functional Specification v1.5.

**Why this priority**: Client specifics are settings, not code (D9). **Source**: D9 @ Functional Specification v1.5; NFR-CAP-03 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — As the seeded hub administrator, add a type and retire another through the hub; as an engager, check what can be picked and what still shows.

**Acceptance Scenarios**:

1. **Given** the hub administrator adds an interaction type in settings, **When** a user next logs an interaction, **Then** the new type can be picked, with no code release. **Source**: FS-INT-01 acceptance @ Functional Specification v1.5.
2. **Given** a retired interaction type or topic, **When** a user logs or edits an interaction, **Then** it cannot be picked, and interactions that already hold it still show it and can be filtered by it. **Source**: FS-ADM-02 acceptance, BRU-09 @ Functional Specification v1.5.
3. **Given** a user who is not the hub administrator, **When** they try to add, change or retire a type or topic, **Then** the hub refuses. **Source**: F-006 FR-006; FS 2.2 @ Functional Specification v1.5.

---

### User Story 11 - Take an interaction out of view without destroying it (Priority: P2)

An S&E lead removes an interaction that was logged against the wrong stakeholder, and a data steward archives an old one. Neither is destroyed: both leave every view, both stay in the change history, and the same role can bring each back.

**Source**: FS 2.2 (SRIH S&E Lead: "Soft delete"; SRIH Data Steward: "Archive"), BRU-10 ("archived, not deleted") @ Functional Specification v1.5; spec review pass 1 decision.

**Why this priority**: The baseline grants both actions and forbids destruction; without them a wrong record can only stay on the timeline. **Source**: FS 2.2, BRU-10 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — As each seeded test user, archive and soft delete the answer key's interactions, look for them on every surface, restore them, and compare the outcomes and the change history with the answer key.

**Acceptance Scenarios**:

1. **Given** an SRIH S&E Lead and a confirmed interaction in their scope, **When** they soft delete it, **Then** it leaves every timeline, list, search, total and filter value for every user, and the change history records who did it and when. **Source**: FS 2.2, BRU-10 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5.
2. **Given** an SRIH Data Steward and a confirmed interaction in their scope, **When** they archive it, **Then** it leaves every timeline, list, search, total and filter value for every user, and the change history records who did it and when. **Source**: FS 2.2, BRU-10 @ Functional Specification v1.5.
3. **Given** an interaction the same role archived or soft deleted, **When** that role restores it, **Then** it returns to every timeline, list and search it belonged on, with its links, fields and history intact, and the restore is in the change history. **Source**: BRU-10 @ Functional Specification v1.5. **Proposal** (no source says how a restore is found; see FR-035).
4. **Given** an interaction archived by a Data Steward, **When** an S&E Lead tries to restore it (or the reverse), **Then** it is not offered and the hub refuses; only the role that took the action can reverse it. **Source**: spec review pass 1 decision.
5. **Given** an archived or soft-deleted interaction, **When** any user opens its direct link or searches for it, **Then** nothing opens, and it is not counted in any total, "last contact" date or Roles seen. **Source**: BRU-10, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5.
6. **Given** a draft, **When** anyone but its owner (an S&E Lead or Data Steward included) tries to archive or soft delete it, **Then** the hub refuses as if it did not exist. **Source**: FS-INT-06, BRU-03 @ Functional Specification v1.5; spec review pass 1 decision.
7. **Given** a draft whose owner is an S&E Lead or Data Steward, **When** the owner archives or soft deletes it, **Then** it leaves their own timeline too, and the action is in the change history. **Source**: spec review pass 1 decision.
8. **Given** a user of any other role (Engager, Relationship Owner, Approver, Executive, Hub Administrator, Compliance Reviewer, Support Admin), **When** they try to archive or soft delete, **Then** no action is offered and a request is refused with a plain-English message and no change. **Source**: FS 2.2, FS-ACC-01, FS-ACC-02 @ Functional Specification v1.5.
9. **Given** an interaction outside the user's scope, **When** an S&E Lead or Data Steward tries either action, **Then** the hub refuses and nothing about the interaction is revealed. **Source**: FS 2.2 ("in scope"), FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5.
10. **Given** any user, **When** they look for a hard delete of an interaction, **Then** none is offered and a hard-delete request is refused. **Source**: BRU-10 @ Functional Specification v1.5.

---

### User Story 10 - Every case can be tested from the synthetic data pack (Priority: P1)

Every scenario above runs on data the pack generator makes, with a known right answer, and the same data seeds the records, mail, calendar and documents mocks.

**Source**: F-016 brief; SYN-PRN-04, SYN-KEY-01, SYN-SEED-01 @ Synthetic Data Specification v1.3; SIM-DAT-10 @ Integration Simulation Specification v1.5.

**Why this priority**: No test data is written by hand; without the pack cases no other story can be tested. **Source**: F-016 brief; NFR-SEC-D07 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — Build the pack twice from the same configuration, compare, run the pack checks, and confirm every case in FR-031 has an answer-key entry.

**Acceptance Scenarios**:

1. **Given** the extended generator, **When** the pack is built, **Then** it holds every case listed in FR-031, each with an answer-key entry written before the item. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.
2. **Given** the records seed, **When** it is read, **Then** every confirmed interaction has links with a role each, at least one internal person and, unless its type is "internal only", at least one external person. **Source**: FS-DM-01, FS-DM-02 @ Functional Specification v1.5; SYN 8.4 ("Records (CON-08): ... interactions, links") @ Synthetic Data Specification v1.3.
3. **Given** two builds from the same configuration, **When** compared, **Then** they are identical, and the seeds match the pack's items and counts. **Source**: SYN-PRN-07, SYN-CHK-15, SYN-CHK-16 @ Synthetic Data Specification v1.3.
4. **Given** the extended pack, **When** the automated checks run, **Then** every person is invented, every email uses the two simulation domains, no barred identifier appears, every item is marked as simulated data, and the Local pack counts still reconcile within 5%. **Source**: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-CHK-02, SYN-CHK-08, SYN-CHK-11 @ Synthetic Data Specification v1.3.
5. **Given** the extended pack, **When** every earlier feature's tests run on it, **Then** they pass, with any answer-key entries that depend on the new links regenerated by the generator. **Source**: SYN-CHK-04 @ Synthetic Data Specification v1.3; F-016 brief.
6. **Given** the system started with the one start command in simulated mode, **When** the tests of this feature run, **Then** every route it adds is reached through that system, every route returning records is run by the access probe, and every operation it adds passes its contract tests. **Source**: constitution 1.4.0 P10; SIM-CON-08, IT-115 @ Integration Simulation Specification v1.5.

---

### Edge Cases

- A visible interaction links a person the user may not open: the entry and the interaction page show the other people only, with no count, "+1", gap or placeholder for the hidden one (FR-010).
- Two interactions on the same date and time: their order is the same every time (**Proposal**: then by subject, then by record identifier) so that paging never repeats or skips an entry.
- An interaction dated today but later than the current time is upcoming; once that time passes it moves to History the next time the timeline is shown (FR-009).
- A draft's owner leaves the client: the draft stays private to them; reassignment is F-031 (F-009 P-01). Nobody else sees it in this feature.
- A person's only links are on drafts of other users: their timeline is empty for everyone but those owners.
- A link holding a retired role: the role chip still shows (FS-ADM-02).
- An interaction type retired after interactions were logged with it: they keep it and can still be filtered by it (FR-026).
- The records mock is down, slow, throttled, returns bad data or a duplicate: the timeline says the hub is busy and offers to try again; a save in progress is not lost and is not reported as made (FR-028; IT-121).
- The mail, calendar or documents mock is down when "View source" is chosen: the hub says the original can't be opened right now; nothing else on the page changes (FR-023).
- The access log can't be written for a restricted or opinion-field read: the read is refused, as F-013 FR-032 requires (FR-011).
- An archived or soft-deleted interaction: gone from every view for every user, still in the change history, restorable only by the role that took the action (FR-035).
- A future-dated draft: in "Upcoming and overdue" for its owner only (FR-009).
- An organisation with thousands of interactions across its units: the timeline pages; load time is NFR-001's.

## Requirements

### Functional Requirements

**The timeline building block**

- **FR-001**: The web app MUST have one timeline building block that shows the dated entries about one record in two groups: "Upcoming and overdue" first, then "History". In "Upcoming and overdue", overdue entries MUST come first, oldest due date first, then upcoming entries, soonest first (**Proposal**). History MUST be newest first. A group with no entries MUST NOT be shown; when both are empty the block MUST show one sentence and one action, as FS 9.5 sets for an empty state. (src: FS 9.4 S7, FS 9.5 @ Functional Specification v1.5; design reference §1.3; `features.yml` F-016 entry)
- **FR-002**: Each timeline entry MUST show: a type icon with the type in words; the date, as "27 Nov 2026" in Canberra time, with the time where the entry kind has one; the subject; the people on it that the user may open, each with one role chip for each role they held in it; and a status pill with an icon and a word. An entry MUST expand in place to show a summary of at most two lines, only when the user may see the summary field, and MUST link to its record. An entry with a source MUST carry a source icon (FR-023). A system entry MUST look different from an entry a person wrote, never by colour alone (Q3, assumed - pending review). (src: FS 9.4 S7, FS 9.5, FS 9.6 @ Functional Specification v1.5; design reference §1.3; NFR-UX-04 @ Non-Functional Specification v1.5; F-013 G2 item "people and role chips on timeline entries")
- **FR-003**: A later feature MUST be able to add its own entry kind (for example commitments, F-021) to the timeline of a record type with no change to the building block. Each entry kind MUST say, for each of its entries, whether it is overdue, upcoming or history, and whether it is a system entry. Every entry kind MUST follow FR-011 (Q1, assumed - pending review). (src: `features.yml` F-016 and F-013 entries; constitution 1.4.0 P3; DC-05 @ Data Classification and Privacy Standard v2.4.0)
- **FR-004**: The timeline MUST be paged with the record-door conventions of F-013: 25 entries per page by default, at most 100, with a stated order that makes no entry repeat or go missing across pages. (src: F-013 FR-008 and its record-door conventions; FS 9.8 @ Functional Specification v1.5; NFR-PERF-10 @ Non-Functional Specification v1.5)
- **FR-005**: The person and organisation record pages MUST show the timeline in the Summary tab's timeline column that F-013 keeps for it. Under 768 CSS pixels the column MUST sit below key details and above the assistant column. (src: FS-REG-09, FS 9.4 S4, S5, FS 9.7 @ Functional Specification v1.5; design reference §1.2, §3; F-013 FR-016; F-014 FR-003)
- **FR-006**: While the timeline loads it MUST say so; if the record store is busy or unavailable it MUST say so in plain English and offer to try again, and MUST NOT show a partial list as complete. (src: NFR-UX-10 @ Non-Functional Specification v1.5; IT-121 @ Integration Simulation Specification v1.5; constitution 1.4.0 P11)

**Interactions on the timeline**

- **FR-007**: A person's timeline MUST list every interaction linked to the person that the user may open. Another user's draft MUST NOT be listed; the user's own drafts MUST be listed with a "Draft" pill (**Proposal** for showing the owner's own drafts). (src: FS-INT-04, FS-INT-06, BRU-03 @ Functional Specification v1.5)
- **FR-008**: An organisation's timeline MUST list every interaction the user may open that is linked to a person of the organisation or of any unit below it, each interaction once. Units and their place MUST be worked out over the hierarchy as F-014 FR-020 shows it to the user, so a unit below an organisation the user may not open counts under the nearest organisation above it that the user may open, and nothing reveals the hidden level (Q5, assumed - pending review). (src: FS-INT-04 and its acceptance, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-014 A-06, FR-020)
- **FR-009**: An interaction dated after the current time MUST be in "Upcoming and overdue" as upcoming; otherwise it MUST be in "History". An interaction MUST NOT be marked overdue (Q1, assumed - pending review). A draft dated after the current time MUST be shown there to its owner only (FR-020). (src: `features.yml` F-016 entry; FS-INT-04 @ Functional Specification v1.5)
- **FR-010**: On an entry and on the interaction page, only people the user may open, on links the user may open, MUST be shown. Nothing MUST reveal that another person is linked: no name, no count, no "+n", no gap. Each person's organisation, where shown on an entry, MUST be the name that applied on the interaction's date. (src: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-006 FR-029; SYN 7.4, SYN-ORG-04 @ Synthetic Data Specification v1.3; F-014 FR-021)
- **FR-011**: Every timeline, filter value, total, interaction page and "View source" MUST be worked out only over records the user may open, and MUST NOT return, name, count or link to any other record by any route, including a direct link. A read that returns a restricted record, a record of a ring-fenced scope or an opinion field MUST write one access-log entry per request, and MUST be refused if that entry cannot be written, as F-013 FR-032 requires. Every surface this feature adds MUST be added to the ring-fencing test pack and to the app canary sweep (the **canary sweep** is the automated search of every surface for the planted canary phrases of SYN 9.6; proposed glossary term). (src: FS section 4, FS-ACC-03, FS-ACC-04, FS-ACC-08 @ Functional Specification v1.5; NFR-RF-01, NFR-PRV-04 @ Non-Functional Specification v1.5; IT-30 @ Integration Simulation Specification v1.5; DC-05, DC-08 @ Data Classification and Privacy Standard v2.4.0; F-006 FR-029; F-013 FR-032)

**Filters**

- **FR-012**: The timeline MUST offer filters for date range, interaction type, role, topic, person and owner, and a keyword box that matches the subject and the summary, ignoring letter case. Filters MUST combine so that an entry is shown only when it meets every chosen filter. The role filter MUST use the rule of FS-DM-05 (an interaction "has role X" when any of its links has role X) and offer stakeholder and client roles. The active filters MUST be stated in words above the entries, and one action MUST clear them all. Filter choices MUST be drawn only from entries the user may open. Choosing filters MUST NOT change what the user may open (FS-ROL-04). (src: FS-INT-04, FS-DM-05, FS-ROL-01, FS-ROL-04 @ Functional Specification v1.5; design reference §1.3; F-006 FR-029)

**Recording interactions**

- **FR-013**: A user whose role allows it MUST be able to log an interaction with: type, date and time, subject, people (each with a role), summary, notes, decisions, outcomes, stakeholder views, topics and a source link. Type, date and time, and subject MUST be required (**Proposal**); a required field left empty, or a value outside its reference list, MUST be refused with a message naming the field. Every new interaction MUST be a Draft, MUST have the creating user as its owner, and MUST carry a scope the user belongs to and a sensitivity level they are cleared for from creation. (src: FS-INT-01, FS-INT-02, FS-INT-06, FS 9.4 S6, FS-DM-08, FS 5.2 (`srih_interaction`) @ Functional Specification v1.5; NFR-SEC-D03, NFR-DAT-06 @ Non-Functional Specification v1.5; DC-01 @ Data Classification and Privacy Standard v2.4.0)
- **FR-014**: Create and update MUST follow FS 2.2: SRIH Engager creates (owner: themselves) and updates own and shared; SRIH Relationship Owner, SRIH S&E Lead and SRIH Data Steward create in scope; SRIH S&E Lead and SRIH Data Steward update in scope; SRIH Relationship Owner updates interactions of the stakeholders they own and interactions they own (FS-DM-08); SRIH Approver, SRIH Executive, SRIH Hub Administrator, SRIH Compliance Reviewer and SRIH Support Admin MUST be refused, with a plain-English message and no change. "Owned stakeholders" (FS 2.2) MUST be read as interactions linked to a stakeholder the Relationship Owner owns, as well as interactions they own themselves (Q6, assumed - pending review; **Proposal**). Only a draft's owner MUST be able to read or update it; this holds for every role, SRIH S&E Lead included. SRIH S&E Lead may soft delete and SRIH Data Steward may archive, as FR-035 sets. No role MUST be able to hard delete an interaction. (src: FS 2.2, FS-ACC-01, FS-ACC-02, FS-INT-06, BRU-03, BRU-10 @ Functional Specification v1.5; F-006 FR-004)
- **FR-015**: Each link MUST carry exactly one role, of the Stakeholder side for an external person and of the Client side for an internal person. One person MAY hold several roles in one interaction, as several links. Only people the user may open MUST be offered or accepted; internal people are found through the hub-wide internal scope (F-014 FR-023). Each link MUST take its interaction's date as its link date and its interaction's scope and sensitivity (**Proposal**). A retired role MUST NOT be offered and MUST still show where it is held. (src: FS-DM-01, FS-DM-03, FS-DM-04, FS 5.2 (`srih_link`), FS-ADM-02, BRU-09 @ Functional Specification v1.5; F-014 FR-023)
- **FR-016**: Notes, decisions, outcomes and stakeholder views MUST be held and shown as four separate fields, each readable on its own. Notes and stakeholder views are opinion: they MUST be shown only to users with the column profile, masked (never empty) for others, never placed in a timeline entry, a summary, a filter, a message or a log, and their values MUST NOT reach the browser of a user without the profile. Summary, decisions and outcomes are sensitive and MUST be shown only within the user's scope and clearance. Next to notes and stakeholder views the form MUST remind the user to keep them professional and factual (**Proposal**, from BRU-14). (src: FS-INT-02, FS-ACC-05, BRU-14 @ Functional Specification v1.5; NFR-PRV-04 @ Non-Functional Specification v1.5; DC-08 @ Data Classification and Privacy Standard v2.4.0; F-005 `interaction.schema.json` (data classes))
- **FR-017**: A save the hub receives more than once (a retry) MUST create or change the interaction and its links once. A save based on an interaction that someone else has changed since it was read MUST be refused as a conflict with a plain-English message and MUST NOT overwrite the other change. Every create and change of an interaction or link MUST be in the change history with who and when. (src: SIM-MCK-05 ("duplicate"), SIM-CON-04 ("conflict") @ Integration Simulation Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5; F-013 record-door conventions)
- **FR-018**: Each interaction MUST have a record page, built on F-013's record page, showing its type, date, subject, status pill, owner, sensitivity badge on a restricted record, its people with their roles, its fields as FR-016 allows, its topics and its source (FR-023). Opening a timeline entry MUST open this page. (src: FS 9.3, FS 9.4 S6, FS 9.5 @ Functional Specification v1.5; F-013 FR-016)
- **FR-019**: A confirmed interaction MUST be changeable only by a user whose update right covers it (FR-014). It MUST stay Confirmed, MUST still meet FR-021 after the change (a change that breaks it MUST be refused), MUST be in the change history, and MUST NOT return to Draft (Q4, assumed - pending review). A draft MUST be updatable only by its owner, for every role, SRIH S&E Lead included. (src: FS 2.2, FS-INT-06 @ Functional Specification v1.5; NFR-SEC-D06, NFR-DAT-01 @ Non-Functional Specification v1.5)

**Drafts and confirmation**

- **FR-020**: A draft MUST be visible only to its owner, on every surface: timelines, lists, search, totals, filter values, "last contact", Roles seen, the interaction page and its direct link. No role, including SRIH S&E Lead, MUST see another user's draft. Only a draft's owner MUST be able to read or update it, and this holds for every role, SRIH S&E Lead included. A draft MUST NOT count towards anything another user sees. (src: FS-INT-06 and its acceptance, BRU-03 @ Functional Specification v1.5; F-014 FR-001, FR-016)
- **FR-021**: Only a draft's owner MUST be able to confirm it, in one action. The hub MUST refuse to confirm, and say in plain English which rule is not met, unless every link has a role, the interaction has at least one internal person link, and it has at least one external person link or its type is set as "internal only". (src: FS-INT-06, FS-DM-02, FS-ROL-02 and its acceptance @ Functional Specification v1.5)
- **FR-022**: Each interaction MUST carry its Draft or Confirmed status so that reports (F-027) and the assistant (F-028) can leave drafts out; in this feature no draft is counted or shown except to its owner (FR-020). (src: FS-INT-06 ("excluded from reports and AI"), BRU-06 @ Functional Specification v1.5)

**Archive and soft delete**

- **FR-035**: Two actions MUST be offered on an interaction in the user's scope: **soft delete** to SRIH S&E Lead and **archive** to SRIH Data Steward (FS 2.2). Each MUST be audited in the change history with who and when, and MUST be reversible by the same role that took it (restore), also audited. An archived or soft-deleted interaction MUST leave every timeline, list, search, filter, filter value, total, "last contact" and Roles seen for every user, and MUST NOT open by its direct link, but MUST stay in the change history. A draft MUST be archived or soft deleted by nobody but its owner, and only if the owner holds one of these two roles. No other role MUST be offered either action; a request from one MUST be refused with a plain-English message and no change. Hard delete MUST never be offered, and a hard-delete request MUST be refused. **Proposal**: to find an interaction to restore, a role MUST be able to list the interactions it archived or soft deleted in its scope; this list is the one exception to "leaves every list" and is shown to that role only. (src: FS 2.2, BRU-10 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5; spec review pass 1)

**Source**

- **FR-023**: An interaction MUST keep its source type (email, calendar event, document) and a link to the source. "View source" MUST open the original as the signed-in user: an email through CON-02 from the user's own mailbox, a calendar event through CON-03 from the user's own calendar, a document through CON-05. When the user may not see the source, the hub MUST say plainly that they can't open the original and that the interaction's owner can, and MUST show nothing of the source. When the source no longer exists, or its system is unavailable, the hub MUST say so plainly. The hub MUST NOT keep a copy of the source's content for this purpose. (src: FS-INT-05 and its acceptance, D12 @ Functional Specification v1.5; NFR-PRV-03, NFR-UX-10 @ Non-Functional Specification v1.5; DC-07 @ Data Classification and Privacy Standard v2.4.0; SYS-002, SYS-021, SYS-004 @ integration-catalogue.yaml)
- **FR-024**: On the form, a user MUST be able to set the source to a document they may open in the hub's document store, or to an email or calendar event in their own mailbox or calendar; the hub MUST accept only a source the user can open at that moment (**Proposal**: no source says how a source is chosen by hand). (src: FS 9.4 S6 ("source link"), FS-INT-05 @ Functional Specification v1.5; NFR-PRV-03 @ Non-Functional Specification v1.5)

**Raising follow-up work**

- **FR-025**: The interaction page MUST keep three action places, "Add commitment", "Add issue" and "Add risk", that F-021, F-022 and F-023 fill. A place no feature has filled, or whose record the user's role does not allow them to create, MUST NOT be shown. Choosing a filled place MUST hand that feature the interaction and each of its people with their roles, so the new record opens pre-linked (Q2, assumed - pending review). The timeline MUST offer "Log an interaction", pre-linked to the person whose page it is on, and MUST keep places for the quick actions of later features ("New commitment", F-021; "Save an email", F-018), each shown only when filled. (src: FS-INT-03 and its acceptance, FS-ACC-01 @ Functional Specification v1.5; design reference §1.2, §1.3; F-013 FR-016)

**Settings**

- **FR-026**: Interaction types MUST be a reference list held as settings, with the six defaults meeting, email, call, briefing, workshop and informal talk. Each type MUST say whether it is "internal only" (FS-DM-02). A type the hub administrator adds MUST be usable at once, with no code release; a retired type MUST NOT be offered for new choices and MUST still show, and be filterable, on interactions that hold it. Only the hub administrator MUST be able to add, change or retire a type. The administrator's screens are F-034 (FS-ADM-01). (src: FS-INT-01 and its acceptance, FS-DM-02, FS-DM-06, FS-ADM-02, BRU-09 @ Functional Specification v1.5; NFR-CAP-03 @ Non-Functional Specification v1.5; F-006 FR-006)
- **FR-027**: Topics MUST come from the topic reference list (FS 5.2 `srih_topic`). An interaction MAY hold several topics. The same add, retire and administrator rules as FR-026 MUST apply. (src: FS 5.2 (`srih_interaction` "topics"; `srih_topic`), FS-ADM-01, FS-ADM-02, BRU-09 @ Functional Specification v1.5)

**Messages, mocks and tests**

- **FR-028**: Every message this feature shows MUST say what happened and what to do next, in plain English. When a backend is busy or unavailable the user MUST be told so, and no change MUST be lost or reported as made. Dates MUST be shown as "27 Nov 2026" and times in Canberra time; the word "scope" MUST NOT be shown to users. (src: NFR-UX-09, NFR-UX-10 @ Non-Functional Specification v1.5; IT-121 @ Integration Simulation Specification v1.5; FS 9.5, FS 9.6 @ Functional Specification v1.5)
- **FR-029**: Every record-store, mail, calendar and document operation this feature adds MUST be offered by the matching mock with its copy of the access rules, MUST have contract tests and a test for each of the five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate), and MUST give the same contract-test result in simulated and sandbox mode. Every screen and route this feature adds MUST be served by the project's one start command in simulated mode and reached by at least one test through it; every route that returns records MUST also be run by the access probe (the automated run that calls a route as each seeded test user and compares what it returns with the answer key; proposed glossary term). The **one start command** is the project's single command that starts every screen and route in simulated mode (proposed glossary term). (src: SIM-MCK-05, SIM-MCK-15, SIM-MCK-16, SIM-CON-08, IT-109, IT-115 @ Integration Simulation Specification v1.5; constitution 1.4.0 P10)

**Synthetic data pack and answer key**

- **FR-030**: In the records seed, every confirmed interaction MUST have the links its pack item names, each with a role, and MUST meet FR-021. Links MUST be built by script from the pack's interaction items and cast. Items that earlier features' tests rely on MUST NOT be changed or removed; answer-key entries that earlier features derive from links (for example F-014's Roles seen and "last contact") MUST be regenerated by the same generator, and those features' tests MUST still pass. (src: FS-DM-01, FS-DM-02 @ Functional Specification v1.5; SYN 8.4 ("Records (CON-08): ... interactions, links"), SYN 9.1, SYN-CHK-04 @ Synthetic Data Specification v1.3; F-016 brief)
- **FR-031**: The pack generator MUST be extended so the pack holds at least one of each case below, generated by script, never by hand:
  1. interactions of all six default types, and one type set as "internal only" with a confirmed interaction that has internal people only;
  2. a person with more than 25 visible interactions (more than one page), a person with exactly one, and a person with none;
  3. interactions linked to people of an organisation and of its units at least two levels down, including one interaction linked to two people of the same organisation, a unit below an organisation the test user may not open, and a moved branch;
  4. interactions before and after the date of the renamed unit of F-014 FR-030 item 2;
  5. a person holding two roles in one interaction, and a link holding a retired role;
  6. interactions at each sensitivity level and in both scopes, one Retail-facing interaction carrying a canary phrase, and a visible interaction that links a person the test user may not open;
  7. drafts owned by one seeded test user and linked to a person every other seeded test user may open; and drafts that fail each rule of FR-021 (a link with no role, no internal person, no external person on a type that is not "internal only");
  8. interactions with notes, decisions, outcomes and stakeholder views filled, written in professional, factual language, and a seeded test user without the column profile;
  9. a topic reference list, interactions with one and with several topics, and a retired topic and a retired interaction type still held;
  10. interactions dated after T (upcoming), including one later on day T, and a draft dated after T owned by one seeded test user; the building block's second entry kind uses the pack's existing overdue commitments (3 with status "overdue", **Observed**), their expected order is in the answer key, and the generator adds any commitments needed to also cover upcoming ones;
  11. interactions whose source is an email in the saving user's mailbox seed, a calendar event in that user's calendar seed, a document in the documents seed that one test user may open and another may not, and a source that no longer exists;
  12. two interactions on the same date and time;
  13. the form inputs and expected outcomes for Stories 3, 4 and 9, including a retry and a conflicting save, and a Relationship Owner with an owned stakeholder (Story 3 sc. 12);
  14. for archive and soft delete (Story 11): a confirmed interaction an S&E Lead soft deletes and one a Data Steward archives, each then restored by the same role; one the other role tries to restore; a draft owned by a seeded S&E Lead and one owned by a seeded Data Steward, and a draft owned by another user that each tries to archive or soft delete; an interaction outside the actor's scope; and a request from each other role.

  (src: F-016 brief; SYN 5.2, SYN 7.4, SYN-ORG-04, SYN 9.3, SYN 9.6 (canaries), SYN 12.2 (FS-INT row: "24 months; six interaction types; dense and sparse stakeholders") @ Synthetic Data Specification v1.3; SIM-DAT-06, SIM-DAT-08 @ Integration Simulation Specification v1.5)
- **FR-032**: For each case of FR-031 and each seeded test user who tests it, the answer key MUST record, before the item is generated: the timeline of each person and organisation the case names, by group and in order, with the people and role chips shown; the entries for each planned filter combination; which drafts each user sees; each confirmation outcome; each archive, soft delete and restore outcome, with where the interaction does and does not appear afterwards; each "View source" outcome; the fields masked for that user; and the backends each item is seeded into (SYS-006; SYS-002, SYS-021 or SYS-004 for item 11) with the expected result of each connector test that uses it. The answer key MUST NOT be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3)
- **FR-033**: The seeds built from the extended pack MUST carry each item's scope, sensitivity, responsible person and who may see it, record the pack version, keep dates as offsets from T and match the pack's items and counts. Two builds from the same pack and configuration MUST be identical. The Local pack counts of SYN 9.1 (10 organisations, 40 people, 150 interactions) MUST still reconcile within 5%. (src: SYN-SEED-01 to SYN-SEED-04, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16, SYN-PRN-07, SYN-TIM-01, SYN 9.1 @ Synthetic Data Specification v1.3)
- **FR-034**: Every person in the extended pack MUST be invented and already in the cast; emails MUST use only the two simulation domains; no government, financial or health identifier MUST appear; every item MUST be marked as simulated data. Any text the coding agent writes into the generator's configuration (topic names, subjects, notes, stakeholder views) MUST be written under WVR-002, recorded in the writing audit and screened as decision 5 sets; a record that fails a check MUST be fixed by changing the generator or its configuration and regenerating, and each generation MUST be logged. (src: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06 @ Synthetic Data Specification v1.3; SIM-DAT-01 to SIM-DAT-03 @ Integration Simulation Specification v1.5; baseline manifest decisions 4 and 5; WVR-002 @ governance/decisions)

### Non-Functional Requirements

- **NFR-001**: A record page with its first page of timeline MUST load within 3 seconds for 95% of requests, and a keyword filter on the timeline MUST return within 5 seconds for 95% of queries. **Proposal** (measurement method; the baseline names "Load test and production monitoring" and "Load test"): in this feature both are measured by an automated test in the pipeline in simulated mode with the Local pack. The load test at 200 concurrent users and at year-3 volumes is F-036. (src: NFR-PERF-01, NFR-PERF-02, NFR-PERF-03, NFR-PERF-09 @ Non-Functional Specification v1.5)
- **NFR-002**: Every screen and building block this feature adds MUST meet WCAG 2.1 level AA, work by keyboard with a visible focus indicator (including expanding an entry and every filter), never use colour as the only signal, follow the responsive rules of FS 9.7, work in the browsers of NFR-UX-02 and use plain English at about a Year 8 reading level. (src: NFR-UX-01, NFR-UX-02, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-UX-09 @ Non-Functional Specification v1.5; FS 9.7 @ Functional Specification v1.5)
- **NFR-003**: All test data MUST be synthetic, and the simulated suite MUST pass with no tenant and no internet. Mock results MUST NOT be treated as proof that the real record store, mailbox, calendar or document store enforces the rules. (src: NFR-SEC-D07, NFR-INT-09, NFR-INT-10, NFR-INT-11 @ Non-Functional Specification v1.5)

### Key Entities

- **Interaction**: type, date and time, subject, summary, notes, decisions, outcomes, stakeholder views, topics, source type, source link, status (Draft, Confirmed), scope, sensitivity, responsible person. Existing table (F-005); the link to topics is not yet in the canonical model (A-03). **Source**: FS 5.2 @ Functional Specification v1.5.
- **Link**: person, artefact, link type, role, role source, link date. Existing (F-005). **Source**: FS 5.2 @ Functional Specification v1.5.
- **Interaction type**: name, "internal only", active. A reference list held as settings (A-04). **Source**: FS-INT-01, FS-DM-02 @ Functional Specification v1.5.
- **Topic**: name, parent, active. Existing table (F-005 `topic.schema.json`). **Source**: FS 5.2 (`srih_topic`) @ Functional Specification v1.5.
- **Timeline entry**: worked out, never stored: one dated item about a record, with its kind, group (upcoming, overdue, history), people and role chips. **Source**: FS 9.4 S7 @ Functional Specification v1.5.
- **Timeline answer-key entry**: the expected results of FR-032 for one case and one seeded test user. Test-only. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For 100% of the persons and organisations in the answer key, for every seeded test user, the timeline (groups, order, entries, people and role chips) equals the answer key; 0 entries, people, counts or filter values reveal a record the user may not open; the canary sweep finds 0 canaries outside their scope. (src: FR-001, FR-002, FR-007, FR-008, FR-010, FR-011; IT-30)
- **SC-002**: 0 drafts appear to, or are counted for, any user other than their owner on any surface; 100% of the owner's own drafts show with a "Draft" pill. (src: FR-007, FR-020)
- **SC-003**: 100% of the pack's confirmation cases give the answer key's outcome: 100% of valid drafts confirm; 0 drafts that break a rule of FR-021 confirm, and each refusal names the rule; 0 confirmations by a user other than the owner succeed. (src: FR-021)
- **SC-004**: 100% of the answer key's filter combinations give the expected entries for every seeded test user, and every active filter is stated in words. (src: FR-012)
- **SC-005**: 100% of the answer key's form inputs give the expected saved interaction and links or the expected refusal; a retried save creates exactly 1 interaction; 0 conflicting saves overwrite another change; 0 saves by roles without create rights succeed; 100% of creates and changes are in the change history. (src: FR-013 to FR-017, FR-019)
- **SC-006**: For a seeded test user without the column profile, notes and stakeholder views are masked on 100% of interactions that hold them, and appear in 0 timeline entries, filters, messages or logs. (src: FR-016)
- **SC-007**: 100% of "View source" cases give the answer key's outcome; 0 sources open for a user who may not see them, and 0 of those show any of the source's content. (src: FR-023, FR-024)
- **SC-008**: In the building block's tests, a second entry kind is shown with no change to the block, with overdue entries first and the overdue icon and word on 100% of them. (src: FR-001, FR-003; Story 8)
- **SC-009**: A type added by the hub administrator can be picked on the next interaction with 0 releases; 0 retired types or topics are offered for new choices; 100% of interactions holding a retired value still show it. (src: FR-026, FR-027)
- **SC-010**: In the pipeline test in simulated mode, at least 95% of record pages with their first timeline page load within 3 seconds, and at least 95% of keyword filters return within 5 seconds. (src: NFR-001)
- **SC-011**: 100% of the cases in FR-031 are in the pack, each with an answer-key entry; 100% of confirmed interactions in the records seed meet FR-021; two builds are identical; the Local pack counts reconcile within 5%; all pack safety checks pass; every earlier feature's tests still pass on the extended pack. (src: FR-030 to FR-034)
- **SC-013**: 100% of the answer key's archive, soft delete and restore cases give the expected outcome; 0 archived or soft-deleted interactions appear on any timeline, list, search, filter value or total, or open by direct link; 100% stay in the change history; 0 drafts are archived or soft deleted by anyone but their owner; 0 hard deletes are offered or succeed. (src: FR-035)
- **SC-012**: 100% of the operations this feature adds pass their contract tests and five fault tests in simulated mode, and every route it adds is reached through the one start command. (src: FR-029)

## Assumptions

- **A-01 — Existing parts reused (Observed)**: The interaction, link, topic and setting tables come from F-005 (`packages/canonical-model/schemas/interaction.schema.json`, `link.schema.json`, `topic.schema.json`); the access rules, totals over visible records and the access log from F-006; the record page and its timeline column, paging and write conventions and the one start command from F-013 (`apps/web/src/shared/records/record-page-slots.ts` has an empty `timeline` slot); person and organisation pages, the visible hierarchy and the renamed unit from F-014; the mail and calendar connectors and mocks from F-017; the documents connector and mock from F-007. (src: files read in this session)
- **A-02 — The records seed lacks what this feature needs (Observed)**: the records seed (`data/synthetic/seeds/sys-006.json`, pack 2.7.0) holds 171 interactions but 44 links, so most interactions have no people; no interaction is dated after T; 12 interactions hold notes, decisions and outcomes and none holds stakeholder views; no interaction holds a topic or a source link; there is no topic list and no "internal only" type. The Local generation plan asks for 500 links. FR-030 and FR-031 close these gaps. (src: `data/synthetic/seeds/sys-006.json`, `data/synthetic/config/local-generation-plan.json`, counted in this session)
- **A-03 — Topics on an interaction**: FS 5.2 lists "topics" on the interaction, but F-005's interaction schema has no topic field. Adding one is a schema change: the plan raises an ADR and a change request against F-005, as `AGENTS.md` requires. (src: FS 5.2 @ Functional Specification v1.5; `interaction.schema.json`, read in this session)
- **A-04 — Types as settings, screens elsewhere**: interaction types and topics are reference lists changed by the hub administrator; this feature builds the behaviour, and F-034 builds the administrator's screens (FS-ADM-01), as F-014 decided for groups, roles and classifications (F-014 Q3). (src: FS-INT-01, FS-ADM-01 @ Functional Specification v1.5; F-014 FR-026)
- **A-05 — The approved text of F-013 Story 5 (Observed)**: F-013's G2 handed this feature its Story 5 and FR-029 as approved at spec SHA-256 `169a5981ac32`. That version is not in this checkout's history (only two later revisions are). The timeline requirements here are therefore built from FS 9.4 S7, FS-INT-04, design reference §1.3, the F-016 brief and the F-013 review item "people and role chips on timeline entries". The reviewer can compare them with the approved text. (src: `specs/013-record-screens-framework/spec.md`, `plan.md` "Cross-feature dependencies", `reviews/spec-review.md`; `git log` in this session)
- **A-06 — Archive and soft delete (decided at spec review pass 1)**: FS 2.2 gives SRIH S&E Lead "Soft delete" and SRIH Data Steward "Archive", and BRU-10 says records are "archived, not deleted". This feature offers those two actions (FR-035, Story 11) and never a hard delete. The one **Proposal** is how a role finds an item to restore (FR-035). (src: FS 2.2, BRU-10 @ Functional Specification v1.5; `review/spec-feedback-1.md`)
- **A-07 — Not in this feature**: the composer, "add a note", mentions, threaded notes and "noted" (F-051 and F-035); a "new task" action (no task record in FS 5.2); sentiment, which this feature neither sets nor shows (F-020, F-025); capture from mail and calendar (F-018); the persistent role filter chip on list pages (F-015). (src: FS 5.2, FS 6.20 @ Functional Specification v1.5; `features.yml` F-015, F-018, F-020, F-025, F-035, F-051 entries)

## Dependencies

| Feature | What F-016 needs from it | State |
|---|---|---|
| F-004 Sign-in with Entra | Seeded users, hub groups, identity mock | Merged |
| F-005 Record store connector and data model | Interaction, link, topic and setting tables; CON-08; records mock and seed | Merged |
| F-006 Access model | Role and action rights; scope, sensitivity and column rules; totals over visible records; access log; ring-fencing test pack | Merged |
| F-007 Document store connector | CON-05 and the documents mock, for "View source" | Merged |
| F-010 Web app shell | Layout, tokens, empty and error states | Merged |
| F-013 Record screens framework | Record page and its timeline column; paging, error and idempotent-write conventions; the one start command | Merged |
| F-014 Stakeholder register | Person and organisation pages; visible hierarchy (FR-020); renamed unit; internal people | Merged (`features.yml` `depends_on`) |
| F-017 Outlook mail and calendar | CON-02, CON-03 and their mocks, for "View source" | Merged |
| F-048 Local data pack | The generator, cast and reconciliation this feature extends | Merged |

Features that build on this one: F-018 (capture creates interactions; "Save an email" place), F-021 (commitments entry kind; "Add commitment" place), F-022 and F-023 ("Add issue", "Add risk" places), F-024, F-025, F-027 (drafts left out of reports), F-028 (drafts left out of AI), F-033, F-035 (activity feed reuses the building block), F-051 (the feed family's look).

## Baseline decisions applied

| Decision | Where it applies in this spec |
|---|---|
| 1 — Auto mode for AI output is not built | Not applicable: no AI output |
| 2 — Pilot on mocks and synthetic data; no connector switched to live | FR-023, FR-029 (simulated in this build; sandbox run by a person) |
| 3 — Integration console | Not applicable |
| 4 — The coding agent writes invented content only under WVR-002 | FR-034 |
| 5 — Names screened against a test list only | FR-034: people come only from the cast; new invented text is screened |
| 6 — Pilot in a UST Azure environment in Australia | No new hosting; types and topics are settings (FR-026, FR-027) |

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row.

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope parts |
|---|---|---|---|---|
| FS-INT-01 | Functional Specification v1.5 | Covered | FR-013, FR-014, FR-026; Story 3 sc. 1, 5; Story 9 sc. 1 | Admin screens: F-034 (A-04); capture route: F-018 |
| FS-INT-02 | Functional Specification v1.5 | Covered in part | FR-016; Story 3 sc. 2, 8; SC-006 | "Each can be reported on": reports are F-027 |
| FS-INT-03 | Functional Specification v1.5 | Covered in part | FR-025 (Q2 assumed); Story 7 | The commitment, issue and risk records and their forms: F-021, F-022, F-023 |
| FS-INT-04 | Functional Specification v1.5 | Covered | FR-001 to FR-012 (Q1, Q5 assumed); Stories 1, 2, 5, 8; SC-001, SC-004, SC-008 | - |
| FS-INT-05 | Functional Specification v1.5 | Covered | FR-023, FR-024; Story 6 sc. 1 to 6; SC-007 | Setting the source on capture: F-018 |
| FS-INT-06 | Functional Specification v1.5 | Covered in part | FR-007, FR-020 to FR-022; Story 4; SC-002, SC-003 | Drafts left out of reports: F-027; of AI: F-028 |
| FS-REG-09 ("timeline") | Functional Specification v1.5 | Covered | FR-005; Story 1 sc. 1 | Other sections: F-014, F-025, F-030 |
| FS-REG-07 | Functional Specification v1.5 | Out of scope | Cited for Story 2 sc. 4 only | Hierarchy and moves: F-014 |
| FS-DM-01, FS-DM-03, FS-DM-04 | Functional Specification v1.5 | Covered | FR-015; Story 3 sc. 3, 4; Story 1 sc. 3 | Links on other artefacts: their features |
| FS-DM-02 | Functional Specification v1.5 | Covered | FR-021, FR-026, FR-030; Story 4 sc. 3, 4; Story 10 sc. 2 | - |
| FS-DM-05 | Functional Specification v1.5 | Covered in part | FR-012 (role filter on the timeline) | Role filters on other views: F-015 |
| FS-DM-06 | Functional Specification v1.5 | Covered in part | FR-026 (interaction types) | Groups and roles: F-014 |
| FS-DM-08 | Functional Specification v1.5 | Covered | FR-013 (owner is the creating user); FR-021 | - |
| FS-ROL-01, FS-ROL-04 | Functional Specification v1.5 | Covered in part | FR-012; Story 5 sc. 2, 3 | The persistent role filter on every list page: F-015 |
| FS-ROL-02 | Functional Specification v1.5 | Covered in part | FR-021 (interactions); Story 4 sc. 4 | Other artefacts: their features and F-015 |
| FS 2.2 | Functional Specification v1.5 | Covered | FR-014, FR-019, FR-035; Story 3 sc. 5, 12; Story 4 sc. 6, 7; Story 11 | Rights themselves: F-006 |
| FS section 4, FS-ACC-01 to FS-ACC-05, FS-ACC-08 | Functional Specification v1.5 | Covered in part | FR-010, FR-011, FR-016, FR-025; Story 2 sc. 3; Story 3 sc. 7, 8; Story 5 sc. 4; SC-001, SC-006 | The access model itself: F-006 |
| FS 5.1, FS 5.2 | Functional Specification v1.5 | Covered | Key Entities; FR-013, FR-015, FR-027 | Tables themselves: F-005 (topic field: A-03) |
| FS 9.2, 9.3, 9.5, 9.6, 9.7, 9.8 | Functional Specification v1.5 | Covered | FR-001, FR-002, FR-004, FR-005, FR-018, FR-028; NFR-002 | - |
| FS 9.4 S4, S5, S6, S7 | Functional Specification v1.5 | Covered in part | FR-001 to FR-005, FR-013, FR-018; Stories 1 to 3 | S4/S5 other sections: F-014, F-025, F-030 |
| FS 12 (BR-09 row) | Functional Specification v1.5 | Covered | Story 1 (cited for priority; met through FS-INT-04) | - |
| D9, D12 | Functional Specification v1.5 | Covered | FR-026, FR-027 (settings); FR-023 (no copy kept) | - |
| FS-ADM-01 | Functional Specification v1.5 | Out of scope | - | Admin screens: F-034 (A-04) |
| FS-ADM-02, BRU-09 | Functional Specification v1.5 | Covered | FR-015, FR-026, FR-027; Story 9 sc. 2 | - |
| BRU-03 | Functional Specification v1.5 | Covered | FR-020; Story 4 sc. 1, 7; Story 11 sc. 6 | - |
| BRU-06 | Functional Specification v1.5 | Out of scope | FR-022 carries the status | AI answers: F-028 |
| BRU-10 | Functional Specification v1.5 | Covered | FR-035 (archive and soft delete; no hard delete); FR-014; Story 3 sc. 10; Story 11; SC-013; A-06 | - |
| BRU-14 | Functional Specification v1.5 | Covered in part | FR-016 (reminder on notes and stakeholder views, a Proposal) | Assessment form: F-025 |
| NFR-PERF-02, NFR-PERF-03 | Non-Functional Specification v1.5 | Covered in part | NFR-001 (pipeline measurement is a Proposal); SC-010 | Load test and production monitoring: F-036 |
| NFR-PERF-01, NFR-PERF-09 | Non-Functional Specification v1.5 | Out of scope | - | Load at 200 users and year-3 volumes: F-036 |
| NFR-PERF-10 | Non-Functional Specification v1.5 | Covered in part | FR-004 (paging) | Request usage report: F-036 |
| NFR-UX-01, 02, 04, 05, 06, 09, 10 | Non-Functional Specification v1.5 | Covered | NFR-002, FR-002, FR-006, FR-028 | Independent audit: F-036 |
| NFR-SEC-D03, NFR-SEC-D07 | Non-Functional Specification v1.5 | Covered | FR-013, NFR-003 | - |
| NFR-SEC-D06 | Non-Functional Specification v1.5 | Covered | FR-019 (Q4 assumed); Story 4 sc. 6 | Tamper test by each role: F-036 |
| NFR-DAT-01, NFR-DAT-06 | Non-Functional Specification v1.5 | Covered in part | FR-013, FR-017, FR-019, FR-035 | Retention itself: F-006, F-008 |
| NFR-PRV-03, NFR-PRV-04 | Non-Functional Specification v1.5 | Covered | FR-016, FR-023, FR-024; SC-006, SC-007 | - |
| NFR-CAP-03 | Non-Functional Specification v1.5 | Covered | FR-026 | - |
| NFR-RF-01 | Non-Functional Specification v1.5 | Covered | FR-011; SC-001 | Re-run at every release: F-036 |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Non-Functional Specification v1.5 | Covered | NFR-003, FR-029 | - |
| SIM-CON-04, SIM-CON-08 | Integration Simulation Specification v1.5 | Covered | FR-017, FR-029 | - |
| SIM-MCK-05, SIM-MCK-15, SIM-MCK-16 | Integration Simulation Specification v1.5 | Covered | FR-017, FR-029 | - |
| SIM-DAT-01 to 03, SIM-DAT-06, SIM-DAT-08, SIM-DAT-10 | Integration Simulation Specification v1.5 | Covered | FR-031, FR-034; Story 10 | - |
| IT-30, IT-109, IT-115, IT-121 | Integration Simulation Specification v1.5 | Covered | FR-006, FR-011, FR-028, FR-029; SC-001, SC-012 | Sandbox runs: a person |
| SYN-PRN-04, SYN-PRN-07 | Synthetic Data Specification v1.3 | Covered | FR-032, FR-033 | - |
| SYN-TIM-01 | Synthetic Data Specification v1.3 | Covered | FR-031 item 10, FR-033 | - |
| SYN 5.2, SYN 7.4, SYN-ORG-04 | Synthetic Data Specification v1.3 | Covered | FR-010, FR-031 items 4, 5; Story 1 sc. 3, 7 | The real directorate restructure: F-014 P-02 |
| SYN 8.4, SYN 9.1, 9.3, 9.6 | Synthetic Data Specification v1.3 | Covered in part | FR-030, FR-031, FR-033 | Pilot pack volumes: not in this feature (Local pack only) |
| SYN 12.2 (FS-INT row) | Synthetic Data Specification v1.3 | Covered in part | FR-031 items 1, 2 | "24 months": the Local pack spans 24 months already (offsets to −722 days); Pilot density: not in this feature |
| SYN-KEY-01, 02, 04, 06 | Synthetic Data Specification v1.3 | Covered | FR-032 | - |
| SYN-SEED-01 to 04; SYN-CHK-02, 04, 08, 11, 15, 16 | Synthetic Data Specification v1.3 | Covered | FR-030, FR-033, FR-034 | - |
| SYN-SAF-01, 06, 09, 10; SYN-GEN-03, 06 | Synthetic Data Specification v1.3 | Covered | FR-034 | Client clearance of names: F-036 (decision 5) |
| Design reference §1.2, §1.3, §3, §4 | Design reference draft 30 Nov 2026 | Covered in part | FR-001, FR-002, FR-005, FR-012, FR-025 | Search and "add a note" box, composer: F-051, F-035 (A-07); "new task": no task record (A-07). The keyword filter of FR-012 meets "a search box" |
| BI-01 | Business intent 1.0 | Covered | Stories 1, 2 (one trusted record of engagement) | - |
| Constitution P3, P10, P11 | Constitution 1.4.0 | Covered | FR-003 (one shared timeline definition); FR-029, Story 10 sc. 6 (served when started); FR-006, Story 1 sc. 10 (clear failure) | Constitution Check with gate controls: plan (G3) |
| DC-01, DC-05, DC-07, DC-08 | Data Classification and Privacy Standard v2.4.0 | Covered | FR-011, FR-013, FR-016, FR-023; Story 3 sc. 1, 8; Story 6 sc. 1, 2 | Field classification with template D06 for topics: plan (A-03) |
| FS-INT-04 (F-013 handover: Story 5, FR-029, G2 item "people and role chips") | F-013 G2, 2026-12-04 | Covered | FR-001 to FR-005; Story 1 sc. 2, 3; Story 8 | Approved text not in this checkout (A-05) |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Engager (SRIH Engager) | Views timelines; logs interactions (owner: themselves); updates own and shared; confirms own drafts; opens sources they may see. **Source**: FS 2.1, FS 2.2; FR-014, FR-021 | Their scopes and clearance |
| Relationship owner (SRIH Relationship Owner) | Views; logs in scope; confirms own drafts. Updates interactions of stakeholders they own and interactions they own (Q6). **Source**: FS 2.2 ("Owned stakeholders"); FR-014 | Their scopes and clearance |
| S&E lead (SRIH S&E Lead) | Views all in scope (never another user's draft); logs and updates in scope; soft deletes in scope and restores what they soft deleted. **Source**: FS 2.2; FS-INT-06; FR-035 | All in scope |
| Data steward (SRIH Data Steward) | Logs and updates in scope; archives in scope and restores what they archived. **Source**: FS 2.2; FR-035 | Their scopes and clearance |
| Approver, Executive (SRIH Approver, SRIH Executive) | View only. **Source**: FS 2.2 | Their scopes and clearance |
| Hub administrator | Adds, changes and retires interaction types and topics (FR-026, FR-027); no business records by default. **Source**: FS 2.2; F-006 FR-006 | Configuration only |
| Compliance reviewer, UST support administrator | No business records in this feature. **Source**: FS 2.2; F-006 FR-006 | None |
| Later features (F-018, F-021 to F-023, F-035) | Add entry kinds and fill action places (FR-003, FR-025) | As their own specs set |
| Synthetic-data maintainer and tests | Rebuild the pack, seeds and answer key; play the cases. **Source**: SYN-SEED-01, SYN-KEY-06 | Synthetic data only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Interaction: subject, type, date and time, source type, source link, status | general (F-005 schema) | Existing | No |
| Interaction: summary, decisions, outcomes | sensitive (F-005 schema) | Existing | Can mention people |
| Interaction: notes, stakeholder views | opinion (F-005 schema); column-secured, reads logged | Existing; first shown here | Yes |
| Interaction: sentiment | opinion | Existing; not shown or set here (A-07) | Yes |
| Interaction: topics | general (topic, per the standard's examples) | New field on the interaction (A-03; class confirmed with template D06 at plan) | No |
| Link: person, artefact, link type, role, role source, link date | general (F-005 schema) | Existing | Yes (who took part, in what role) |
| Interaction type: name, internal only, active | general | New setting rows | No |
| Topic: name, parent, active | general | Existing table, first rows | No |
| Timeline entry (worked out, not stored) | As the fields it shows | New view | Yes |
| Access-log entries for restricted, ring-fenced and opinion reads | security | Existing log, new use | Hub users |
| Timeline answer-key entries | general; test-only | New | References invented people |

Every record carries scope and sensitivity from creation (DC-01). Opinion fields are never in a timeline entry, a filter, a message or a log (DC-08). Only work details are held (DC-06). (src: Data Classification and Privacy Standard v2.4.0; F-005 `interaction.schema.json`, `link.schema.json`; FS-ACC-05 @ Functional Specification v1.5)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | Hub to record store and back, as the signed-in user | Interactions, links, topics, interaction-type settings: list, read, create, update | general, general-personal, opinion, sensitive, restricted | Catalogue release F; simulated only in this build |
| SYS-002 Outlook mail | CON-02 | Mailbox to hub, read-only, as the signed-in user, own mailbox only | Open one saved source email ("View source"); choose a source on the form | general, general-personal, sensitive | Catalogue release MVP; simulated only in this build |
| SYS-021 Outlook calendar | CON-03 | Calendar to hub, read-only, as the signed-in user, own calendar only | Open one source event; choose a source on the form | general, general-personal | Catalogue release MVP; simulated only in this build |
| SYS-004 SharePoint Online | CON-05 | Document store to hub, read-only, as the signed-in user | Open one source document; choose a source on the form | general, sensitive, restricted | Catalogue release F; simulated only in this build |

**Source**: integration-catalogue.yaml v2.7.0 (SYS-002, SYS-021, SYS-004, SYS-006: `acts_as`, `data_classes`, `release`, `status: baseline`). No service identity is used by this feature.

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-PERF-02, NFR-PERF-03 | Page with timeline (3 s) and keyword filter (5 s) for 95% (NFR-001) |
| NFR-PERF-01, NFR-PERF-09 | Load at 200 users and year-3 volumes: F-036 |
| NFR-PERF-10 | Paged timeline (FR-004) |
| NFR-UX-01, 02, 04, 05, 06, 09, 10 | Accessible, plain-English timeline, form and messages |
| NFR-SEC-D03, NFR-SEC-D07 | Classification on every record; synthetic test data |
| NFR-SEC-D06 | Confirmed interactions protected from unauthorised change (FR-019) |
| NFR-DAT-01, NFR-DAT-06 | Change history; validation |
| NFR-PRV-03, NFR-PRV-04 | Own mailbox and calendar only; opinion fields column-secured and logged |
| NFR-CAP-03 | New types by setting |
| NFR-RF-01 | Ring fence on every new surface |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Mocks with no tenant; mock credentials; evidence from real services |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Person and organisation timelines, timeline filters and keyword box, the interaction page, the interaction form's people search, "View source". Ring-fencing and residency assessment (D14) before G3; each surface added to the ring-fencing test pack and canary sweep (FR-011) |
| Scores, ranks, profiles or records opinion about a person | Yes | No score or rank is added. Notes and stakeholder views record opinion about named people, and a timeline assembles one person's history. Privacy and automated-decision assessment (D12) before G3 (REG-003; REG-004 is To confirm) |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006/CON-08, SYS-002/CON-02, SYS-021/CON-03, SYS-004/CON-05. Connector and mock specifications (D11) updated for any operation this feature adds |
| Needs live use of a system the catalogue marks `not_approved` | No | All four are `baseline`; no live use (decision 2) |
| The web app would call a service directly, not through the backend-for-frontend | No | All calls, "View source" included, go through the backend-for-frontend |
| Sends anything to a person or system outside the organisation | No | Nothing is sent |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub or a mock. The coding agent writes the generator and its configuration, including invented subjects, notes, stakeholder views and topic names (FR-034, WVR-002). Assessment: an E09 check before G3 that the new pack content is within WVR-002 and logged |
| Adds a licence, service or usage charge | No | No new licence or service; all four backends are already in the build. The cost model (D13) states this as zero, with the reason |
| Touches a regulatory obligation | Yes | Potential rows: REG-001 (ring fence on new surfaces), REG-002 (residency of SYS-002 and SYS-021 is a placeholder in the catalogue), REG-003 (opinion fields), REG-004 (To confirm), REG-007 (confirmed interactions as evidence; To confirm). The compliance owner decides applicability; this spec decides none |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption (Observed) | Existing parts from F-004 to F-007, F-010, F-013, F-014, F-017 and F-048 are reused | Tech lead | G3 |
| A-02 | Assumption (Observed) | The records seed lacks links, upcoming items, stakeholder views, topics and sources | Tech lead | G3 |
| A-03 | Assumption | Topics on an interaction need a schema change (ADR and change request against F-005) | Architect | G3 |
| A-04 | Assumption | Types and topics: behaviour here, screens in F-034 | Product owner | G2 |
| A-05 | Assumption (Observed) | F-013 Story 5's approved text is not in this checkout; requirements rebuilt from the baseline | Product owner | G2 |
| A-06 | Decided at review pass 1 | Archive (Data Steward) and soft delete (S&E Lead), no hard delete; listing archived items to restore is a Proposal | Product owner | G2 |
| A-07 | Assumption | Composer, notes box, mentions, tasks and sentiment are not in this feature | Product owner | G2 |
| Proposals | Proposal | Marked **Proposal** inline: order inside "Upcoming and overdue" (FR-001); owner sees own drafts (FR-007); required fields (FR-013); link date, scope and sensitivity from the interaction (FR-015); BRU-14 reminder on opinion fields (FR-016); choosing a source by hand (FR-024); tie order; moved-branch rule (Story 2 sc. 4); "Owned stakeholders" reading (FR-014, Q6); listing archived items to restore (FR-035); pipeline measurement (NFR-001) | Product owner | G2 |
| Q1 to Q6 | Assumed defaults, pending review | See Clarifications and `clarifications-pending.md` | Product owner | G2 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Interaction, link, draft, confirmed, timeline, timeline entry, entry kind, timeline building block, access probe (FR-029), canary sweep (FR-011), one start command (FR-029), archive, soft delete (FR-035) | **Proposed for the glossary**; owner: glossary owner. The approved glossary holds placeholders only (`<Interaction>`, `interaction_status`); defined in this spec's Terms paragraph from FS 5.1, 5.2, FS-INT-01, FS-INT-06 and FS 9.4 S7 |
| Stakeholder, unit, top organisation, internal person, external person | Defined in the F-014 spec |
| Hub user, seeded user | Defined in the F-004 spec |
| Owner (responsible person), role, scope, sensitivity | Defined in FS-DM-08, FS 2.2, FS-ACC-03, FS-ACC-04 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-016 brief, 2026-12-06 | Not a file |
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
| `specs/013-record-screens-framework/spec.md` | F-013 spec (merged) | `46d06b2158a4` |
| `specs/013-record-screens-framework/plan.md` | F-013 plan, "Cross-feature dependencies" | `9b1632e95216` |
| `specs/013-record-screens-framework/reviews/spec-review.md` | F-013 spec review, pass 1 | `3725f96d67cf` |
| `specs/014-stakeholder-register-and-organisation/spec.md` | F-014 spec (merged) | `80f19385b670` |
| `packages/canonical-model/schemas/interaction.schema.json` | F-005 (read in this session) | `206c43ccd212` |
| `packages/canonical-model/schemas/link.schema.json` | F-005 (read in this session) | `dba4ef3861ef` |
| `apps/web/src/shared/records/record-page-slots.ts` | F-013 (read in this session) | `292465ce5559` |
| `data/synthetic/seeds/sys-006.json` | Pack 2.7.0 (counted in this session) | `1bd2d740f8d1` |
| `data/synthetic/config/local-generation-plan.json` | F-048 (read in this session) | `a49a13715dcd` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |

## Gate status

G2: not approved (filled only by the approval record)
