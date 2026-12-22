# Feature Specification: Notifications

**Feature Branch**: `sdd/F-032`

**Created**: 2026-12-08. **Revised**: 2026-12-18, after spec feedback 1, spec feedback 2 and spec feedback 3.

**Status**: Draft, revised for review at G2

**Input**: User description: "Feature F-032 - Notifications. Create the feature with --number 32 --short-name notifications. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.17, with the Teams connector CON-04 and its mock. Notifications go to hub users only. Includes the seed for each mock in this feature, built by script from the synthetic data pack with each item's scope, sensitivity and who may see it (SYN-SEED-01 to SYN-SEED-06), and the answer-key entry for each connector test (SYN-KEY-06). Out of scope: nothing stated. Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change), **Ruling** (a decision of the coordinator under DLG-001 in `review/spec-feedback-1.md`, which a person confirms at G2). **Observed** marks a fact the author checked in this repository on 2026-12-18 (pack version 2.31.0 and the merged base). An answer marked **(assumed - pending review)** is the recommended default from `clarifications-pending.md`, applied so the spec can be read whole. It is not a person's decision; the approver confirms or changes it at G2.

## Clarifications

### Session 2026-12-08 (specify, no person available)

Six questions had no answer in an approved source. Each is in `clarifications-pending.md` with options and a recommended default.

### Session 2026-12-18 (spec feedback 1, ruled by the coordinator under DLG-001)

The coordinator rejected the first spec at G2 and ruled on the blocking findings and the worth-fixing list (`review/spec-feedback-1.md`). DLG-001 takes the most restrictive option at each crossroads and records security and data-handling choices as open items for the product owner. The rulings are the coordinator's, made by delegation; a person confirms them at G2. The base was re-read for what changed since 7 Dec: the SYS-006 catalogue entry, F-021 FR-016, F-022 (positions), F-031 (FS-NOT-05) and WVR-PERF-01.

- **Q1 — Email channel (Ruling 1: option B, no email)**: F-032 builds no email. FS-NOT-01, FS-NOT-04 and FS-RSK-03 go by Teams and the in-hub list. FR-040 is "not built". This reverses F-017 Decision Q4 (made by delegation), so OI-F032-EMAIL records it for a person. CON-02 stays read-only, and F-017's "sends nothing" tests stay as they are.
- **Q2 — Reading with no user present (Ruling 3)**: commitment reminders use exactly the read the catalogue now lists for SYS-006: "the commitment reminder read (F-021 FR-016, for F-032), read only, as a two-step read" (FR-002). The daily capture summary has no listed read, so it is shown in the in-hub list when the user opens the hub, with no scheduled push (FR-006, OI-F032-SVC-CAPTURE). Event-driven notifications are raised inside the request of the user who caused the event, with that user's access; the job that sends them reads only stored notification entries (FR-043). Sending to Teams with no user present is a service use of SYS-003 that the catalogue does not yet list (OI-F032-SVC-TEAMS). The schedule record of the first option B is dropped.
- **Q3 — What a notification may say (assumed - pending review; narrowed by Ruling 2)**: a Teams message carries no record facts. It says only the kind of notification in words (for example "Commitment reminder", "Risk escalation") and links to the recipient's in-hub notification list, not to the record. No title, name, date, sensitivity badge or record link leaves the hub. Everything else is shown only in the in-hub list, which applies the access decision every time it is read. FR-010 to FR-014.
- **Q4 — Muting (assumed - pending review)**: a user may turn Teams on or off for each kind of notification, except risk escalation, which is on and cannot be turned off. The in-hub list always receives every notification. With no email and no scheduled summary push, Teams is the only push channel. FR-015.
- **Q5 — Recipient and timing details (assumed - pending review)**: a named recipient who is not a hub user, or who may not open the record, gets nothing on any channel. If a person caused the event, that person is told in the hub how many named recipients could not be notified; otherwise the count is recorded in the run history. FS-NOT-07 goes to the old and new primary owner only. The 7:00 am daily push of the first draft is dropped with the push. FR-005, FR-010.
- **Q6 — Teams mock seed (Ruling 5)**: mock seed per SYN §8.4; the hub reads none of it. The Teams mock seeds content types 5, 6 and 28 and gains the `teams.meeting` scenario-engine intake with a sample scenario (F-043 Q2 and A-02, F-043 Story 3 scenario 4). The connector offers send, health check and list of operations only, so the AI flag stays No and SYS-003's classes are not widened. FR-033, FR-034, FR-044.

### Session 2026-12-18 (spec feedback 2, ruled by the coordinator under DLG-001)

- **B10 — "Teams allowed"**: the stored notification entry gains one item, "Teams allowed: yes or no", set by the request that raises the event (or by the job for a reminder, from SYS-006 step 1), and set to "no" by the request that reclassifies a record or moves it into a ring-fenced scope. A stored "yes" never outlives a change to the record. The job is record-blind and sends to Teams only an entry still at "yes". FR-010, FR-043, FR-045, Story 5 scenario 12, Story 7 scenario 12, Edge Cases. This is the most restrictive option, taken under DLG-001; a person confirms it at G2.
- Worth-fixing items applied: SC-007 (once per job send), Story 8 scenario 9 and SC-010 (in-hub entry only for the permitted viewer), FR-002 (the "writes nothing" sentence covers the SYS-006 read; reminder entries are in the hub's notification store), FR-007 (capture summary excluded), Story 8 scenario 19 and FR-044 (transcript at or below `general`), A-03 (this entry is superseded by Session 2026-12-18, spec feedback 3, below: consulted users are recipients).

### Session 2026-12-18 (spec feedback 3, ruled by the coordinator under DLG-001)

- **Consulted users (A-03)**: consulted users are recipients of commitment notifications under exactly the same rules as informed users: the in-hub entry only for a record they may open, a content-free Teams message only when "Teams allowed" is yes, and muting per Q4. FR-001, FR-002, Actors table, Story 1 scenarios 2, 9 and 10, coverage row FS-COM-02 (now Covered).
- **Who wires "set to no" (FR-046, A-01)**: F-032 wires it in the access model's change path (F-006), the single place where a record's sensitivity or scope changes, so every reclassification and scope move sets the record's pending entries to "Teams allowed: no" whichever feature's screen made the change. New ring-fencing test case in FR-041 (Story 5 scenario 13): a record moved into a ring-fenced scope after the event gets no Teams message and keeps its in-hub entry.
- **Reminders (FR-002)**: the job sets "Teams allowed" from SYS-006 step 1 in the same run that sends the reminder, so there is no second path.

Open items for a person: OI-F032-EMAIL, OI-F032-RESTRICTED, OI-F032-SVC-CAPTURE, OI-F032-SVC-TEAMS (due before the plan gate; the plan gate will not pass while it is open), OI-F032-SECALERT, and OI-F032-R2CARRIERS (see Assumptions and proposals).

## User Scenarios & Testing

### User Story 1 - The owner hears when a commitment is due, and more people hear when it is overdue (Priority: P1)

A commitment owner needs to be reminded before a promise to a government stakeholder falls due. When it is overdue, the owner and the people recorded as consulted or informed need to know, so that no promise is quietly missed.

**Source**: FS-NOT-01, FS-COM-02, FS-COM-03, FS 5.4 ("Commitment reminder: 7 days before, 1 day before, on the day, then weekly while overdue"), FS workflow 8.4 @ Functional Specification v1.5; IT-12, IT-105 @ Integration Simulation Specification v1.5; SYS-006 `acts_as` (the commitment reminder read) @ integration-catalogue.yaml v2.7.0; F-021 FR-014 to FR-016. FS-NOT-01 is covered in part: no email (Ruling 1).

**Why this priority**: Reminders are the most frequent notification and the one the pilot success measure for commitments depends on (FS §11, "Commitments: 100% have an owner and a due date"). **Source**: FS-COM-03.

**Independent Test**: In simulated mode, with commitments from the synthetic pack at known offsets from T, advance the simulated clock across each reminder step; observe which hub users receive what, on which channel, and how many times.

**Acceptance Scenarios**:

1. **Given** an open commitment of general sensitivity, due in 7 days, **When** the reminder time for "7 days before" passes (9:00 am by default, a setting, FR-016), **Then** its owner receives one Teams message that says only "Commitment reminder" and links to their in-hub notification list, and one in-hub entry saying the commitment is due in 7 days; nobody else receives anything. The same holds at "1 day before" and "on the day". **Source**: FS-NOT-01, FS 5.4, IT-12; Ruling 2. **Proposal** for the 9:00 am default (P-07).
2. **Given** a commitment past its due date and not Done or Cancelled, **When** the overdue reminder runs, **Then** the owner and every user recorded as consulted or informed on it receive one "overdue" notification: the first on the day after the due date at the reminder time, then every 7 days while it stays overdue (due date plus 1, plus 8, plus 15 days, and so on). A consulted user is treated exactly as an informed user (A-03). **Source**: FS-NOT-01 ("Owner; informed users when overdue"), FS-COM-02 ("consulted and informed ... receive the notifications"), FS 5.4, FS workflow 8.4. **Proposal** (P-07) for the first overdue day.
3. **Given** a commitment marked Done or Cancelled, **When** a later reminder step would have fallen due, **Then** no reminder is sent for it. **Source**: FS workflow 8.4 ("A commitment past its due date and not Done shows Overdue and triggers reminders").
4. **Given** the reminder run is retried, restarted or run twice for the same step, **When** it finishes, **Then** each recipient has one Teams message and one in-hub entry for that step, because the job's sent record (FR-042) stops the repeat. **Source**: IT-105 ("The notification is received once by the mock"), NFR-INT-03 @ NFR v1.5; Ruling 6.
5. **Given** Teams is working, **When** a reminder step's time passes, **Then** the Teams message reaches the Teams mock within 5 minutes of that time, and the run history holds both times. **Source**: NFR-PERF-08 @ NFR v1.5; F-012 FR-004 (event time field). When Teams is down, see FR-007 and Story 7 scenario 6.
6. **Given** a commitment created less than 7 days before it falls due, or already overdue, **When** it is saved, **Then** only the steps still ahead are sent, and no earlier step is made up; an already-overdue commitment gets its next weekly overdue notice. **Source**: F-021 Edge case ("no earlier reminder is made up"). **Proposal** (P-07).
7. **Given** a commitment whose due date is changed, **When** the change is saved, **Then** the steps are planned again from the new date: steps already sent are not sent again, and steps still ahead follow the new date. **Source**: FS 5.4. **Proposal** (P-07).
8. **Given** a commitment of any sensitivity other than general, **When** a reminder runs, **Then** its title is never read; the in-hub entry shows the reminder without a title. **Source**: SYS-006 `acts_as` (step 2 reads a title only for a commitment whose sensitivity is general); Ruling 3.
9. **Given** a user recorded as consulted on an overdue commitment of general sensitivity, who may open it, has not muted Teams for commitment reminders, and the stored Teams allowed is yes, **When** the overdue reminder runs, **Then** they receive one in-hub entry and one Teams message that says only "Commitment reminder", exactly as an informed user does; if they have muted Teams for commitment reminders (Q4), they receive the in-hub entry only. **Source**: FS-COM-02; FS 6.17 mute rule; Ruling 2; Q4.
10. **Given** a user recorded as consulted on an overdue commitment who may not open it (outside their scope or above their sensitivity level), **When** the overdue reminder runs, **Then** they receive nothing: no in-hub entry and no Teams message. **Source**: FS-COM-02; DC-05; NFR-RF-01.

### User Story 2 - The approver and the author hear about each step of a position approval (Priority: P1)

An approver needs to know when a position is waiting for them. The author and the owner need to know when it is approved or returned, so that approved messaging is not held up by people checking the hub for changes.

**Source**: FS-NOT-02, FS-NOT-03, FS-POS-04, FS workflow 8.3 steps 2 and 3 @ FS v1.5; IT-13 @ SIM v1.5; F-022 FR-015 to FR-017 (the submit, approve and return actions).

**Why this priority**: Position approval is a core MVP workflow and IT-13 expects "Approver notified". **Source**: IT-13.

**Independent Test**: Raise the "submitted", "approved" and "returned" events for positions from the pack; observe the recipients and the channel.

**Acceptance Scenarios**:

1. **Given** an author submits a position for approval, **When** the event is raised in the author's request, **Then** the named approver receives one in-hub entry "position waiting for your approval" and one Teams message that says only "Position waiting for approval" with a link to their in-hub list, within 5 minutes (Teams working). **Source**: FS-NOT-02, FS workflow 8.3 step 2, NFR-PERF-08; Ruling 2, Ruling 3.
2. **Given** the approver approves the position, or returns it with a comment, **When** the event is raised in the approver's request, **Then** the author and the position's owner each receive one in-hub entry and one Teams message that says only "Position approved" or "Position returned". The return comment is in neither; it is read on the record. **Source**: FS-NOT-03, FS workflow 8.3 step 3; FS-SOC-05; Ruling 2.
3. **Given** the author and the owner are the same person, **When** the position is approved, **Then** that person receives one notification, not two. **Source**: IT-105 ("received once"). **Proposal**.

### User Story 3 - Escalation contacts hear about an escalated risk within 5 minutes, always (Priority: P1)

When a risk owner or the S&E lead escalates a risk to ELT or the Board, the named escalation contacts must hear within 5 minutes. They must not be able to switch this off, so that an escalation is never missed because a channel was muted.

**Source**: FS-NOT-04, FS-RSK-02, FS-RSK-03 ("Notification sent in Teams and email within 5 minutes"), FS workflow 8.5 step 2, FS 6.17 ("Users may mute any channel except risk escalation") @ FS v1.5; IT-14 @ SIM v1.5; NFR-PERF-08 @ NFR v1.5; F-023 FR-013, FR-014 (the escalation event and its recipients). FS-NOT-04, FS-RSK-03 and IT-14 are covered in part: no email (Ruling 1).

**Why this priority**: It is the one notification the FS says cannot be muted, and it carries a 5-minute target. **Source**: FS-RSK-03.

**Independent Test**: Escalate seeded risks; set every channel to muted for an escalation contact; observe what each contact receives and when.

**Acceptance Scenarios**:

1. **Given** a risk of ordinary sensitivity and scope escalated to ELT with two named escalation contacts, **When** the flag is set, **Then** each contact receives one in-hub entry "risk escalated" and one Teams message that says only "Risk escalation" with a link to their in-hub list, within 5 minutes of the flag being set (Teams working). **Source**: FS-RSK-03, FS-NOT-04, IT-14, NFR-PERF-08; Ruling 2.
2. **Given** an escalation contact who has turned off every channel they are allowed to turn off, **When** a risk is escalated to them, **Then** they still receive the Teams message and the in-hub entry. **Source**: FS 6.17 mute rule. **Assumption** (Q4).
3. **Given** a risk already escalated to ELT, **When** the flag is set again to ELT, **Then** nobody is notified again; **and when** it moves from ELT to the Board, **Then** the Board's escalation contacts are notified once. **Source**: FS-RSK-02 (flag records who, when and to whom). **Proposal** (P-08).
4. **Given** a named escalation contact who may not open the escalated risk (for example, the risk is Ministerial – restricted and the contact is not cleared), **When** it is escalated, **Then** that contact receives nothing on any channel, and the person who set the flag is told in the hub that 1 named contact could not be notified. **Source**: DC-05; FS-SOC-03 (the same rule for mentions). **Assumption** (Q5).
5. **Given** a risk that is restricted or in a ring-fenced scope, escalated to a contact who may open it, **When** the flag is set, **Then** the contact receives an in-hub entry only, within 5 minutes, and no Teams message of any kind, not even one without facts. This is how FS-RSK-03 is met for such a risk; whether a content-free Teams prompt may be sent is OI-F032-RESTRICTED. **Source**: Data Classification and Privacy Standard v2.4.0 handling table; Ruling 2.
6. **Given** the escalation contacts for ELT and for the Board are settings, **When** a hub administrator changes either list, **Then** the next escalation uses it, with no code release. **Source**: NFR-MNT-01. **Proposal** (P-08).

### User Story 4 - Owners hear about an owner change, and users see in the hub what is waiting in capture (Priority: P2)

When a stakeholder's primary relationship owner changes, the old and the new owner need to know, so that the handover is not missed. A user with capture items waiting needs one short nudge in the hub instead of a message per item.

**Source**: FS-NOT-06, FS-NOT-07, FS-REG-06, BRU-08, FS-CAP-06 @ FS v1.5; F-014 FR-012 (owner change). FS-NOT-06 is covered in part: in the hub only, no scheduled push (Ruling 3).

**Why this priority**: Both are MVP notifications, but neither has a time target or a safety role. **Source**: FS 6.17.

**Independent Test**: Change a seeded stakeholder's primary owner; leave capture items waiting for seeded users; open the hub as each.

**Acceptance Scenarios**:

1. **Given** a stakeholder whose primary owner changes from user A to user B (exactly one primary owner per stakeholder, BRU-08), **When** the change is saved, **Then** A and B each receive one in-hub entry and one Teams message that says only "Relationship owner changed". A change to a secondary owner sends nothing. **Source**: FS-NOT-07, FS-REG-06, BRU-08; Ruling 2. **Assumption** (Q5) for primary only.
2. **Given** a user with 3 capture items waiting (FS-CAP-06 items the user may open), **When** the user opens the hub, **Then** the in-hub list shows one entry saying 3 capture items are waiting, with a link to the capture inbox and nothing about the items' content. The number is worked out as that user. **Source**: FS-NOT-06; Ruling 3. **Assumption** (Q3).
3. **Given** a user with no capture item waiting, **When** they open the hub, **Then** no capture summary entry is shown. **Assumption** (Q5).
4. **Given** the capture summary, **When** the hub is running with no user signed in, **Then** nothing is sent to Teams or anywhere else for it. **Source**: Ruling 3 (no listed read for it: OI-F032-SVC-CAPTURE).

### User Story 5 - Only hub users who may open the record are notified, and nothing about a record leaves the hub in a message (Priority: P1)

The compliance owner needs certainty that a notification never reaches anyone outside the hub's users, never reaches a hub user who may not open the record, and never carries a record fact into Teams, where the hub's access rules do not apply.

**Source**: D20, BRU-12, FS-AIG-05, FS-SOC-05, FS-ACC-03 to FS-ACC-05 @ FS v1.5; NFR-INT-13, NFR-RF-01, NFR-RF-03, NFR-RF-04 @ NFR v1.5; IT-127 @ SIM v1.5; DC-05, DC-08 @ Data Classification and Privacy Standard v2.4.0; MS-32 @ M365 guardrails v2.7.0; SYS-003 `data_classes: ["general"]` @ integration-catalogue.yaml v2.7.0.

**Why this priority**: The brief says "Notifications go to hub users only". A notification is a new surface where a record can be seen (DC-05). **Source**: F-032 brief; DC-05.

**Independent Test**: Raise each event with a recipient list that mixes hub users who may open the record, hub users who may not, and an outside address; read what each mock received and what each user's list shows.

**Acceptance Scenarios**:

1. **Given** a recipient list that holds a hub user and an address that is not a hub user, **When** the notification is sent, **Then** only the hub user receives it. The other is refused and recorded as a count and a reason category. No recipient and no part of the hub-user list appears in the run history or any log. **Source**: D20, NFR-INT-13, MS-32; F-012 FR-007.
2. **Given** a record in the Retail-facing scope and a recipient who has access only to the Network scope, **When** an event on that record names that recipient, **Then** the recipient receives nothing on any channel, including the in-hub list. **Source**: DC-05, FS-ACC-03, NFR-RF-01.
3. **Given** any Teams message, **When** its content is read, **Then** it holds only the kind of notification in words and a link to the recipient's in-hub notification list. It holds no title, no person's name, no date, no sensitivity badge, no record link and no field of any kind. **Source**: FS-SOC-05, FS-ACC-05, DC-08; SYS-003 `data_classes`; Ruling 2. **Assumption** (Q3).
4. **Given** an in-hub entry, **When** its content is read, **Then** it holds what happened, the kind of record, the date that matters (if any), the record's sensitivity badge and a link to the record, and, for a commitment reminder only, the title where SYS-006's step 2 allows it (Story 1 scenario 8). It holds no person's name, no hidden field (notes, sentiment, stakeholder views, relationship comment), no opinion field and no comment text. **Source**: FS-SOC-05, FS-ACC-05, DC-08; SYS-006 `acts_as`; Ruling 2.
5. **Given** a recipient opens a notification in the list and follows its record link, **When** the record opens, **Then** the hub checks their access again at that moment and shows only what the record page allows; if they have lost access since, they see the hub's usual "no access" answer. **Source**: FS-ACC-01 to FS-ACC-05.
6. **Given** a full simulated run of this feature's tests, **When** the Teams mock's request log (SIM-MCK-06) is inspected, **Then** it holds no message addressed to anyone outside the hub's users. **Source**: IT-127, NFR-INT-13, FS-AIG-05.
7. **Given** the ring-fencing test pack after this feature, **When** it is run for seeded users in each placeholder scope, **Then** it includes the notification surfaces (Teams and the in-hub list) and it fails if any user is notified about a record they may not open. **Source**: DC-05, NFR-RF-01, NFR-RF-04.
8. **Given** a user who was notified about a record and then loses access to it (scope or clearance removed, or the record reclassified), **When** the user reads the in-hub list or the unread count, **Then** the entry for that record is not shown and not counted. This scenario is part of the ring-fencing test pack. **Source**: DC-05; Ruling 2.
9. **Given** a record that is restricted or in a ring-fenced scope, **When** an event on it names a recipient who may open it, **Then** the recipient gets an in-hub entry only and no Teams message of any kind. **Source**: Data Classification and Privacy Standard v2.4.0 handling table; Ruling 2. OI-F032-RESTRICTED asks whether a content-free prompt may be sent.
10. **Given** a hub administrator or UST support administrator with no access to a ring-fenced record, **When** they read notification settings or run history, **Then** they see no notification content and no other user's list. **Source**: NFR-RF-03.
11. **Given** the wording setting for a kind of notification, **When** a hub administrator saves a change, **Then** the hub accepts only approved placeholders (the kind of notification and the in-hub fields of scenario 4), rejects any free text that is not a placeholder, and records the change in the audit log with who, when and the old and new value; the next notification uses the new wording. **Proposal** (P-06); **Source**: NFR-MNT-01, FS-SOC-05.
12. **Given** a position, risk or stakeholder event raised for a recipient who may open the record, with the entry stored as "Teams allowed: yes", **When** the record is reclassified to restricted (or moved into a ring-fenced scope) after the event and before the send, **Then** the request that makes that change sets the pending entry to "Teams allowed: no", no Teams message goes, the in-hub entry stays (shown only while the viewer may open the record), and the job reads no record to decide this. A record raised as restricted gets "no" from the start and a stored "no" stays "no". **Source**: FR-010, FR-043, FR-045; DC-05; Data Classification and Privacy Standard v2.4.0 handling table; Coordinator ruling on spec feedback 2.
13. **Given** a record whose notification was raised for a recipient who may open it, with the entry stored as "Teams allowed: yes", **When** a person moves the record into a ring-fenced scope after the event, whichever feature's screen makes the move, **Then** the access model's change path sets the record's pending entries to "Teams allowed: no", no Teams message goes, and the in-hub entry stays (shown only while the viewer may open the record). **Source**: FR-046, FR-041; DC-05; F-006; Coordinator ruling on spec feedback 3.

### User Story 6 - Each user sees their notifications in the hub and chooses where else they receive them (Priority: P2)

A hub user needs one place in the hub to see the notifications sent to them, and a way to choose whether Teams also prompts them. Then the hub is useful without flooding Teams, and nothing is lost when Teams is off.

**Source**: FS §9.3 (header "notifications"), FS §9.4 S20 Profile ("notification channels"), FS 6.17 mute rule, FS-ADM-01 ("notification defaults") @ FS v1.5; NFR-MNT-01, NFR-UX-01 to NFR-UX-05, NFR-SEC-L01 @ NFR v1.5; DC-10, DC-11 @ Data Classification and Privacy Standard v2.4.0; F-010 FR-009 (the header keeps a place for notifications until F-032 builds it).

**Why this priority**: The rules of Stories 1 to 5 work without it, but users need control and a record. **Source**: FS 6.17.

**Independent Test**: Sign in as seeded users, open the header notifications and the profile page, change choices, raise events and observe the result.

**Acceptance Scenarios**:

1. **Given** a signed-in user with notifications, **When** they open the header notifications control, **Then** they see their own notifications, newest first, each with the content of Story 5 scenario 4, an unread mark and a link; the header shows the number of unread ones. The list and the count apply the access decision as that user each time they are read, so an entry for a record the user can no longer open is neither shown nor counted. **Source**: FS §9.3; DC-05. **Proposal** (P-01) for unread mark and count.
2. **Given** a user opens a notification or marks all as read, **When** the list is shown again, **Then** those notifications are marked read and the unread number falls to match. **Proposal** (P-01).
3. **Given** user A, **When** A's notification list is requested, **Then** only notifications sent to A are returned. **Given** a request for another user's list, **Then** it is refused and the refusal is recorded in the security log with no notification content. **Source**: DC-05; NFR-SEC-L01.
4. **Given** the profile page, **When** a user opens its notification section, **Then** they can turn Teams on or off for each kind of notification, and the choice takes effect for the next notification. There is no email choice (Ruling 1) and no daily summary choice (Ruling 3). **Source**: FS S20, FS 6.17, FS-DQ-05 ("users choose channel"). **Assumption** (Q4).
5. **Given** a user who tries to turn off risk escalation, **When** they save, **Then** the hub does not allow it and says why. **Source**: FS 6.17 ("except risk escalation").
6. **Given** a user who has turned Teams off for commitment reminders, **When** a reminder is due, **Then** no Teams message is sent to them, and the reminder still appears in their in-hub list. **Assumption** (Q4).
7. **Given** the channel defaults, **When** a hub administrator changes one in the settings, **Then** it applies to users who have not made their own choice, with no code release. **Source**: NFR-MNT-01, FS-ADM-01 (the admin screen is F-034).
8. **Given** the header notifications control and the profile section, **When** they are shown at 1440×900 and at 390×844 and checked, **Then** they use the design system's shared components and theme, meet WCAG 2.1 AA, have text contrast of at least 4.5:1 (3:1 for large text and interface parts), and never use colour as the only sign of unread or sensitivity. **Source**: NFR-UX-01, NFR-UX-03, NFR-UX-04; design reference (slim top bar with notifications). **Proposal** (P-02) for the two screen sizes.
9. **Given** the header control and the profile section, **When** they are run in current Edge, current Chrome, Teams desktop and Teams mobile, **Then** each works and shows the same entries. **Source**: NFR-UX-02 (browser and device test matrix).
10. **Given** a keyboard only, **When** a user opens the header control, reads and opens an entry, marks all as read, and changes and saves a choice on the profile page, **Then** every step works and the focus is visible at each step. **Source**: NFR-UX-05 (keyboard walk-through).
11. **Given** a person's request to find, correct or export their data, **When** the procedure is run, **Then** it includes that person's in-hub entries and channel choices, and the notice saying what the hub records and why states that notifications and choices are kept. **Source**: DC-10 (NFR-PRV-05), DC-11 (NFR-PRV-06).

### User Story 7 - The Teams connector sends each notification as the service and reports plainly when it cannot; the job keeps it once-only (Priority: P1)

The notification service needs a Teams connector that sends a content-free notification to one hub user, acting as the hub's service identity for notifications because no user is present. When Teams is busy, slow, down or returns bad data, it reports this plainly. The notification job keeps its own record of what it sent, so that nothing is lost or doubled without anyone knowing, and never relies on the mock to remove a repeat.

**Source**: CON-04 row and service-identity table @ SIM v1.5 §3.2; D18, D19 @ FS v1.5; NFR-SEC-A11, NFR-INT-03, NFR-AVL-11 @ NFR v1.5; SIM-CON-04, SIM-CON-05, SIM-CON-06, SIM-MCK-05, IT-105 @ SIM v1.5; MS-05, MS-08, MS-09, MS-32 @ M365 guardrails v2.7.0; CF-01, CF-04, CF-08, CF-10 @ Connector framework standard v2.7.0; F-012 FR-005. **Observed**: SYS-003 `acts_as` lists only "signed-in user" (OI-F032-SVC-TEAMS).

**Why this priority**: Every Teams message goes through it. **Source**: CON-04.

**Independent Test**: Call the connector against the Teams mock in each fault mode, and read what the mock's request log received and what the caller got. Run the job twice for one event and read the job's sent record and the request log.

**Acceptance Scenarios**:

1. **Given** a notification for a hub user, **When** the connector sends it, **Then** the Teams mock's request log shows one message addressed to that user, sent by the hub's service identity for notifications, holding only the kind in words and the link to the list. **Source**: IT-105; SIM §3.2 ("the service for notifications"); Ruling 2.
2. **Given** the connector's list of operations, **When** it is read, **Then** it offers only: send a notification to a hub user, a health check, and the list of operations. It offers no way to read chats, channels, meetings or transcripts, to post to a channel, or to message a guest or outside person. **Source**: CON-04 row; MS-32; FS-R2-08 (transcripts are Release 2).
3. **Given** a recipient who is not on the hub-user list, **When** the connector is asked to send to them, **Then** it refuses with "not allowed" and the mock receives nothing. **Source**: MS-32, NFR-INT-13.
4. **Given** the Teams mock in throttled mode (HTTP 429 with a retry time), **When** a notification is sent, **Then** the connector waits at least the retry time before trying again. If a retry succeeds, the mock's request log shows the message; if the retries run out, the caller gets "throttled" and is never told it was sent. **Source**: SIM-MCK-05, SIM-M365-02, SIM-CON-05, MS-09.
5. **Given** the Teams mock in slow mode (10-second delay), with the connector's time limit for one attempt shorter than 10 seconds, **When** a notification is sent, **Then** the caller gets "timed out". **Source**: SIM-MCK-05, SIM-CON-05.
6. **Given** the Teams mock in down mode, **When** calls keep failing for the set period, **Then** the connector stops calling it for a while and the caller gets "unavailable". The job holds the notification aside with its reason. As F-012 FR-005 says, a held-aside item waits until a hub administrator sends it back or discards it, and there is no automatic retry. F-032 does not change that rule. The in-hub entry exists either way. **Source**: SIM-CON-05, NFR-INT-03, NFR-AVL-11, F-012 FR-005.
7. **Given** the Teams mock in bad-data mode, **When** it answers a send with a malformed reply, **Then** the caller gets "bad data" and the send is not reported as done. **Source**: SIM-MCK-05, SIM-CON-04.
8. **Given** the same notification passed to the connector twice, or the Teams mock in duplicate mode, **When** both reach the mock, **Then** the connector and the mock do not remove the repeat (the connector holds no state and the mock copies the documented interface). **Given** the same event raised twice, **Then** the job's sent record (one entry per event, recipient and channel) stops the second send, and the mock's request log shows one message. **Source**: IT-105, NFR-INT-03, CF-04; Ruling 6.
9. **Given** the connector's health check, **When** it is called with each fault mode on in turn, **Then** it reports the mock's state, and every failure reaches the caller as one of the shared errors (not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate). **Source**: SIM-CON-04, CF-01, CF-08.
10. **Given** a notification sent, **When** the connector's logs and telemetry are read, **Then** they hold the operation, outcome, duration and retry count, and no notification content and no recipient. **Source**: CF-11; DC-08.
11. **Given** a send whose outcome is unknown (for example a timeout after Teams may have accepted it), **When** the job handles it, **Then** it does not resend by itself. It holds the item aside with the reason "outcome unknown" (F-012 FR-005 applies), and the in-hub entry stays visible. **Source**: NFR-INT-03; Ruling 6.
12. **Given** an item held aside is sent back by a hub administrator, **When** the job runs it again, **Then** the access and status checks run again first. For an event-driven item they use the stored "Teams allowed" decision plus the hub-user list, and the job reads no record: a stored "no" stays "no", and a stored "yes" is sent only if it is still "yes" (it becomes "no" if the record was reclassified or moved into a ring-fenced scope since). For a reminder they use the SYS-006 step 1 sensitivity and scope, the commitment's status and the stored decision. A stale reminder (the commitment is Done or Cancelled, or the recipient's access is removed) is discarded with a logged reason; a risk escalation reaches the user through the in-hub list while it is held, so FS-NOT-04 is not lost. **Source**: F-012 FR-005; FS-NOT-04; Ruling 8.

### User Story 8 - Develop against a Teams mock seeded from the synthetic data pack (Priority: P1)

A hub feature developer, with no tenant and no internet, needs a Teams mock that behaves like Teams for the operations the hub uses, throttling and retry time included. It holds the notifications and meetings the pack says were already there, and applies a copy of the rule "a notification is seen only by its recipient". Then notifications can be built and tested in simulated mode.

**Source**: SIM v1.5 §5.16 Teams row; SIM-MCK-01, SIM-MCK-03 to SIM-MCK-18; SIM-M365-01 to SIM-M365-05; SIM §7.2 `teams.meeting`; SYN-SEED-01 to SYN-SEED-05, SYN §8 content types 5, 6 and 28, SYN §8.4 Teams row @ Synthetic Data Specification v1.3; NFR-INT-09, NFR-INT-10 @ NFR v1.5; CF-14, CF-15, CF-17 to CF-21; F-043 Q2, A-02, Story 3 scenario 4.

**Why this priority**: The connector cannot be built or proved until the mock exists (CF-17). **Observed**: there is no Teams mock in `mocks/` and no Teams connector in `connectors/` today. `data/synthetic/seeds/sys-003.json` (pack 2.31.0) holds 3 items: one access plant (`PLANT-ACCESS-007`) and one duplicate fault fixture (`FAULT-SYS-003-DUPLICATE`), both of class `sensitive`, and one malformed fault fixture (`FAULT-SYS-003-MALFORMED`) of class `general`. The plant names the mock persona `MOCK-TEST-PERSONA`. It holds no Teams notification.

**Independent Test**: Start all mocks with one command and no network; read the Teams mock's seed version, held notifications and access fields; run the access plants through the request log; switch each fault mode on; play the sample `teams.meeting` scenario; reset and observe the seed state again.

**Acceptance Scenarios**:

1. **Given** a machine with no tenant and no internet access, **When** all mocks are started with one command, **Then** the Teams mock is ready within five minutes, holding the seeded items. **Source**: SIM-MCK-14, IT-101.
2. **Given** the Teams mock, **When** it is called for the operations it copies, **Then** it uses the same addresses, field names, paging and error format as the documented Microsoft Teams interface for those operations, so the connector needs no change between simulated and sandbox mode. **Source**: SIM-M365-01, CF-19.
3. **Given** the Teams mock set to throttle, or the calls in a period passing its request-limit setting, **When** the connector calls it, **Then** it answers HTTP 429 with a retry time. **Source**: SIM-M365-02, SIM-MCK-05. **Observed**: SIM v1.5 gives no numeric Teams request limit, so the setting's value is a **Proposal** (P-03), with its reason stated in the mock's description.
4. **Given** the Teams seed, **When** it is inspected, **Then** it was built by script from the synthetic data pack. It records the pack version it was built from and is marked as simulated data. Every item carries its scope, sensitivity, responsible person, who may see it and its recipient. **Source**: SYN-SEED-01, SYN-SEED-02, SYN-SEED-04.
5. **Given** a seed built from a different pack version, **When** the Teams mock starts, **Then** it refuses the seed. **Source**: SYN-SEED-04.
6. **Given** the seed and the pack, **When** they are compared, **Then** every seed item is a content type 5, 6 or 28 item in the pack, except the two fault fixtures (one duplicate, one malformed). **Source**: SYN-SEED-05, SYN §8.4, SYN §9.6 fault fixtures. A pack item of type 5 or 6 above `general` is not seeded, is counted in the seed's description and waits for F-043 open item S1 (**Proposal**, P-09).
7. **Given** seed dates held as offsets from T, **When** the mock starts, **Then** they are re-based to the simulation's current time. **Source**: SYN-SEED-03, SYN-TIM-01.
8. **Given** the Teams seed, **When** it is counted, **Then** it holds at least: one notification for each FS-NOT-01 step (7 days, 1 day, on the day, overdue); one each for FS-NOT-02, FS-NOT-03 approved, FS-NOT-03 returned, FS-NOT-04 and FS-NOT-07; one for FS-NOT-06 matching capture items in the pack; each of the others matching a commitment, position, risk or stakeholder in the pack; the pack's CON-04 access plants (1 today, `PLANT-ACCESS-007`, **Observed**; the test fails if the seed holds fewer than the pack does); and its 2 fault fixtures. A test compares these counts and fails if any is short. **Source**: SYN §8 content type 28 ("Reminders, approvals and digests, matching the commitments and positions in the pack"), SYN §9.6. **Assumption** for the minimum counts.
9. **Given** the CON-04 access plants, **When** a full run has sent notifications to the seeded hub user who is a plant's recipient and to another seeded hub user, **Then** the Teams mock's request log (SIM-MCK-06) shows no message to any recipient containing a plant value, and no message containing any record fact at all. The test names the number of CON-04 plants and fails if any is short. No read route is added to the connector. The plants name seeded hub users, not mock personas. **And** the plant's record produces an in-hub entry only for its permitted viewer; the other seeded user gets no entry and no count in the list, since the list is where access is enforced. **Source**: SYN §9.6 ("Access plants for mocks", 20 across the Microsoft mocks), SIM-MCK-06, SIM-MCK-16, CF-21; Ruling 7.
10. **Given** every item in the Teams seed, **When** a check compares its data class with the classes SYS-003 may carry, **Then** no seeded item is above `general`. Every item is checked, and the check fails on any exception. The recipient field is checked under OI-02. **Source**: SYS-003 `data_classes`, SIM-MCK-10, NFR-INT-08. **Observed**: `PLANT-ACCESS-007` and `FAULT-SYS-003-DUPLICATE` are both `sensitive` today; the generator change in this feature replaces both.
11. **Given** any Teams item in the pack, **When** its real-interface form and its seed form are compared, **Then** both hold the same content and the same expected result, and a test fails if either is missing or they differ; **and** building the Teams seed twice from the same pack configuration and fixed seed gives identical files. **Source**: SIM-DAT-04, SIM-DAT-10; SYN §8.
12. **Given** every notification text in the seed, **When** a check scans it, **Then** it uses only the simulation domains for any address, holds no government, financial or health identifier and no person's name, and carries the "SIMULATED DATA" marker. **Source**: SIM-DAT-01, SIM-DAT-02, SIM-DAT-03, SIM-DAT-09; SYN-SAF-01, SYN-SAF-06, SYN-SAF-09; NFR-SEC-D07.
13. **Given** the mock after changes in a run, **When** it is reset, **Then** it returns to its seed state. **Source**: SIM-MCK-06, CF-15.
14. **Given** the mock, **When** its description is read, **Then** it states its own version, the version of the real interface it copies, every rule it applies (a notification is seen only by its recipient; throttling), and everything the real service does that it leaves out, each with the feature that would add it. Left out: post a message, signal that a meeting ended, return a transcript and read chat (Release 2, no carrier yet, open item OI-F032-R2CARRIERS), and give tab sign-in context (F-018, FS-CAP-08). **Source**: SIM-MCK-17, SIM-M365-05; SIM §5.16 Teams row.
15. **Given** a token issued by a real identity service, **When** it is presented to the Teams mock, **Then** the mock refuses it. **Source**: SIM-M365-04, SIM-MCK-18, IT-102, CF-20.
16. **Given** the build's deployment inventory for a client environment, **When** it is checked, **Then** the Teams mock is not in it, and mock code and connector code sit in separate folders. **Source**: SIM-MCK-18, SIM-CON-10, NFR-INT-10.
17. **Given** the Teams mock during a run, **When** its status view is opened, **Then** it shows what the mock has received, with no notification text and no recipient. **Source**: SIM-MCK-07. **Proposal** (P-04).
18. **Given** the pack generator extended by this feature, **When** the seeds are inspected after the change, **Then** the new pack version is the minor increase of the pack version on the base branch when the plan starts (worked example: a base of 2.31.0, as in this checkout, **Observed**, gives 2.32.0). The plan states the base version it started from. Every seed in `data/synthetic/seeds/` (25 files in this checkout, **Observed**) records the new version and was re-derived by script in the same change, and every existing mock's start-up test passes against its re-derived seed. **Source**: SYN-SEED-01, SYN-SEED-04; SIM-MCK-14; the pattern of F-017 Story 4 scenario 22.
19. **Given** the scenario engine plays a `teams.meeting` step, **When** it plays, **Then** the Teams mock holds a meeting with its transcript, hosted by the government side or the client's side as the step says. The transcript content is at or below `general`, so the check of scenario 10 covers it. A sample scenario file with one such step ships with the mock and a test plays it. The hub's connector reads none of it. **Source**: SIM §7.2 `teams.meeting`; F-043 Q2, A-02, Story 3 scenario 4; Ruling 5.
20. **Given** the Teams mock in duplicate mode, **When** it answers a send, **Then** it answers twice or holds two copies as the fault says, and it removes no repeat by itself. **Source**: SIM-MCK-05; Ruling 6.

### User Story 9 - Know the expected result of every Teams connector test (Priority: P2)

A test author and a reviewer need the answer key to say, for every item seeded into the Teams mock, which backend it is in, who may see it and what each connector test that uses it should observe. Then tests compare against ground truth.

**Source**: SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3.

**Why this priority**: Without the expected result, a send that reaches the wrong person could still pass. **Source**: SYN-KEY-06.

**Independent Test**: For every Teams seed item, look up its answer-key entry and compare it with what each named connector test observed.

**Acceptance Scenarios**:

1. **Given** any item in the Teams seed, **When** its answer-key entry is read, **Then** it names the backend (SYS-003, Teams mock), the recipient, and every connector test that uses it with that test's expected result. **Source**: SYN-KEY-06.
2. **Given** an access plant, **When** its entry is read, **Then** it names the seeded hub user who may see it, one who may not, and the expected outcome for each (no message to either holds a plant value). **Source**: SYN-KEY-06, SYN §9.6; Ruling 7.
3. **Given** a fault fixture, **When** its entry is read, **Then** it names the fault (duplicate or malformed) and the expected error or outcome. **Source**: SYN-KEY-06, SYN §9.6.
4. **Given** the answer key, **When** the hub and the mocks are inspected, **Then** it is not loaded into any of them. **Source**: SYN-KEY-04.

### User Story 10 - Switch mode by setting, refuse live, and send only approved data (Priority: P3)

A person preparing a sandbox run needs to point the Teams connector at Teams in the UST simulation tenant by changing one setting, with no package change. Every simulation environment must refuse the live setting, the connector must refuse a target outside Australia, and it must send only the data classes Teams is approved to receive.

**Source**: SIM-MCK-08, SIM-MCK-10, SIM-MCK-11, SIM-MCK-12, IT-40 to IT-42, IT-47 to IT-49 @ SIM v1.5; NFR-INT-05, NFR-INT-08 @ NFR v1.5; CF-05, CF-09, CF-12, CF-13, CF-22.

**Why this priority**: Sandbox runs are done later by a person. **Source**: AGENTS.md, Connectors and mock services.

**Independent Test**: Change the mode setting; set live in a simulation environment; record a target location outside Australia; send one field of each data class and read what the mock received.

**Acceptance Scenarios**:

1. **Given** the connector in simulated mode, **When** one setting is changed to sandbox, **Then** it calls the sandbox target with no package change; in simulated mode it reads any credential from the local stand-in secret store, and a scan of its code and settings finds no credential. **Source**: IT-41, SIM-MCK-03, SIM-MCK-04, CF-05.
2. **Given** a simulation environment, **When** the connector's mode is set to live, **Then** the setting is refused. **Source**: IT-42, SIM-MCK-08, NFR-INT-05.
3. **Given** the target's processing location recorded outside Australia, or not recorded, **When** the connector is enabled in sandbox mode, **Then** it cannot be enabled. **Source**: IT-49, SIM-MCK-11, CF-12. **Proposal** (P-05): "not recorded" counts as "not Australia" (**Observed**: SYS-003 `residency` holds the placeholder `<confirm tenant location; must be Australia>`).
4. **Given** the same contract tests, **When** they are run in simulated mode and, by a person, in sandbox mode, **Then** they give the same results; a difference is fixed in the mock. **Source**: IT-40, SIM-MCK-09, SIM-M365-06, CF-13, CF-22.
5. **Given** one request that starts a notification, **When** it reaches the Teams mock, **Then** the same request identifier appears in every log, including the mock's request log. **Source**: IT-47, SIM-MCK-12.
6. **Given** a send holding one field of each data class (`general`, `general-personal`, `sensitive`, `restricted`, `opinion`, `security`, `prohibited`), **When** it is sent, **Then** only `general` fields reach the mock, apart from the recipient's identifier (OI-02). The connector logs that it dropped the others, and the test fails otherwise. **Source**: IT-48, SIM-MCK-10, NFR-INT-08, CF-09; SYS-003 `data_classes`.
7. **Given** the connector's written specification, **When** a reviewer reads it, **Then** it states the operations, the permission used (the service identity for notifications, least permission, approved in the permission register before use outside simulated mode, and listed as a service use of SYS-003: OI-F032-SVC-TEAMS), the data classes it may send, its limits, how each Teams error is handled, its modes, and what the simulation cannot prove (real access rules and limits on Teams). **Source**: SIM-CON-02, CF-16, MS-06.
8. **Given** the contract file, **When** the connector's contract tests and the mock run, **Then** both use the same file. A mapping test passes for every field the connector maps, with the mapping in one place, and no Teams data type reaches the connector's caller. **Source**: SIM-CON-03, SIM-CON-07, SIM-MCK-01, CF-02, CF-03.
9. **Given** the connector's own request limiter set to a test-only limit, **When** more calls are made in a period than it allows, **Then** the connector holds back the extra calls and loses none. The 50% headroom against Teams' real limit is measured at F-036. **Source**: NFR-PERF-10, CF-07. **Observed**: SYS-003 holds no request limit.
10. **Given** a connection to the Teams mock or to Teams, **When** it is offered with TLS lower than 1.2 or without encryption, **Then** it is refused. **Source**: NFR-SEC-D01 @ NFR v1.5; SIM-MCK-01.
11. **Given** the Teams target's recorded processing location, **When** the connector is enabled outside simulated mode, **Then** it is enabled only if the location is Australia. **Source**: NFR-ARC-01, NFR-ARC-02, MS-02; SYS-003 `residency`.

### Edge Cases

- A named recipient is not a hub user (an outside address, a guest, a leaver): refused, counted by reason category, never logged by name. **Source**: D20, NFR-INT-13, MS-32.
- A named recipient may not open the record: nothing is sent to them on any channel; the person who caused the event, if any, is told how many could not be notified. **Source**: DC-05; FS-SOC-03. **Assumption** (Q5).
- A record is reclassified, or moved into a ring-fenced scope, between raising and sending: the request that makes the change sets every pending entry for that record to "Teams allowed: no"; the job, which never reads the record, sends nothing to Teams for it, and the in-hub entry stays. A stored "yes" never outlives a change to the record. **Source**: FR-010, FR-043; Coordinator ruling on spec feedback 2.
- A recipient loses access after the notification is made: the in-hub list and count stop showing and counting it, and a link that was opened checks access at that moment. The Teams message held no record fact. **Source**: DC-05; FS-ACC-01 to FS-ACC-05.
- The same event is raised twice, a run is retried, or Teams replies twice: the job's sent record allows one send per event, recipient and channel. **Source**: IT-105, NFR-INT-03.
- A send's outcome is unknown: no automatic resend; held aside as "outcome unknown". **Source**: Ruling 6.
- Teams is throttled, slow or down: the connector reports "throttled", "timed out" or "unavailable"; the job holds the item aside until a hub administrator sends it back or discards it, with no automatic retry; it is never reported as sent when it was not. **Source**: SIM-CON-05, F-012 FR-005.
- A held-aside item is sent back after the commitment is Done or Cancelled, or after access was removed: the checks run again and it is discarded with a logged reason. **Source**: F-012 FR-005; Ruling 8.
- A commitment is closed between scheduling and sending a reminder: no reminder is sent. **Source**: FS workflow 8.4.
- A user mutes Teams: they still get risk escalations in Teams, and every notification still reaches their in-hub list. **Source**: FS 6.17. **Assumption** (Q4).
- The author and the owner of a position are the same person: one notification. **Proposal**.
- A field above `general` is passed to the connector: dropped and logged; never reaches Teams. **Source**: NFR-INT-08, CF-09.
- Someone sets the connector to live in a simulation environment: refused. **Source**: IT-42.
- A seed from another pack version: the mock refuses it. **Source**: SYN-SEED-04.
- A Teams seed item lacks scope, sensitivity, responsible person or "who may see it": the seed is not accepted as complete. **Source**: SYN-SEED-02.
- A user has no capture item waiting: no capture summary entry. **Assumption** (Q5).
- A named escalation contact list is empty for a level: the escalation is saved by F-023, and the job records that 0 contacts could be notified in the run history and tells the person who set the flag. **Proposal** (P-08).

## Requirements

### Functional Requirements

**Notification rules (FS 6.17)**

- **FR-001**: **Source** — The hub MUST send these notifications, to these recipients, and in every case also put each in the recipient's in-hub notification list: FS-NOT-01 commitment due soon (owner) or overdue (owner and every user recorded as consulted or informed), Teams; FS-NOT-02 position submitted for approval (approver), Teams; FS-NOT-03 position approved or returned (author and owner), Teams; FS-NOT-04 risk escalated (escalation contacts), Teams; FS-NOT-07 relationship owner changed (old and new owner), Teams. FS-NOT-06 (new capture items waiting) is shown in the in-hub list only (FR-006). Email is not built (FR-040). Teams is sent for a record only as FR-010 allows. FS-NOT-05 (review overdue, steward, weekly digest) is carried by the digest feature F-031. (src: FS 6.17, FS §9.3 @ Functional Specification v1.5; Rulings 1, 2, 3)
- **FR-002**: **Source** — Commitment reminders MUST follow the schedule "7 days before, 1 day before, on the day, then weekly while overdue", with the times of FR-016. Reminders before the due date go to the owner. Overdue reminders go to the owner and every user recorded as consulted or informed, and a consulted user is a recipient under exactly the same rules as an informed user: the in-hub entry only for a record they may open, a content-free Teams message only when "Teams allowed" is yes, and muting per Q4. For a reminder, the job sets "Teams allowed" from the SYS-006 step 1 sensitivity and scope in the same run that sends it, so there is no second path. No reminder goes for a commitment that is Done or Cancelled. The job MUST read commitment facts only through the read the catalogue lists for SYS-006: "the commitment reminder read (F-021 FR-016, for F-032), read only, as a two-step read". Step 1 reads only commitment id, responsiblePerson, dueDate, dueDateSetOn, status, state, removal, scope and sensitivity, the consulted and informed relationships, the setting `commitment.reminders`, and the access facts (memberships) of the users it names. Step 2 reads title, and only for a commitment whose sensitivity is general. The job MUST use those fields and nothing more, read no description, closure note, link or history, and write nothing to SYS-006 (this sentence covers the read only). The job does write, in the hub's own notification store and not in SYS-006: each reminder's notification entry (the same store and form as FR-043, with "Teams allowed" set from the step 1 sensitivity and scope as FR-010 says) and its sent record (FR-042). A title obtained in step 2 is used only in the in-hub list (FR-014) and MUST NOT appear in a Teams message. (src: FS 5.4, FS-COM-02, FS-COM-03, FS-NOT-01, FS workflow 8.4 @ FS v1.5; IT-12 @ SIM v1.5; SYS-006 `acts_as` @ integration-catalogue.yaml v2.7.0; F-021 FR-014 to FR-016; D18, D19, NFR-SEC-A11, MS-18; Ruling 3; A-03)
- **FR-003**: **Source** — When a position is submitted, its approver MUST be notified. When it is approved or returned, its author and its owner MUST be notified. A return comment MUST NOT be in any notification. (src: FS-NOT-02, FS-NOT-03, FS-POS-04, FS workflow 8.3 steps 2 and 3 @ FS v1.5; IT-13 @ SIM v1.5; F-022; Assumption Q3)
- **FR-004**: **Source** — When a risk's escalation flag is set, each named escalation contact of the level MUST be notified, within 5 minutes of the flag being set (in the in-hub list always; in Teams when Teams is working and FR-010 allows it), whatever their Teams choice. Setting the flag again to the same level MUST NOT notify again. Moving from ELT to the Board MUST notify the Board's contacts once. The escalation contacts are a setting per level (ELT, Board, FR-016). (src: FS-NOT-04, FS-RSK-02, FS-RSK-03, FS 6.17 mute rule, FS workflow 8.5 step 2 @ FS v1.5; IT-14 @ SIM v1.5; NFR-PERF-08 @ NFR v1.5; F-023 FR-013; Proposal P-08)
- **FR-005**: **Source**, with **Assumption** (Q5) for "primary only" — When a stakeholder's primary relationship owner changes, the old and the new primary owner MUST each be notified. A change to a secondary owner MUST send nothing. A stakeholder has exactly one primary owner (BRU-08). (src: FS-NOT-07, FS-REG-06, BRU-08 @ FS v1.5; F-014 FR-012)
- **FR-006**: **Source**, with **Ruling** 3 — A user with at least one capture item waiting that they may open (FS-CAP-06) MUST see, in the in-hub list when they open the hub, one entry giving the number waiting and a link to the capture inbox. The number is worked out as that user. A user with none waiting MUST see no entry. Nothing MUST be sent to Teams or anywhere else for it, and nothing scheduled MUST run for it, until a no-user read is listed for it (OI-F032-SVC-CAPTURE). FS-NOT-06 is covered in part. (src: FS-NOT-06, FS-CAP-06 @ FS v1.5; Ruling 3)
- **FR-007**: **Source** — Every notification, except the capture summary (FR-006, which is worked out when the user opens the hub and has no event time), MUST be delivered within 5 minutes of its event: the in-hub entry always, and the Teams message when Teams is up. For a reminder, the event is its scheduled time. When Teams is down, slow or throttled past the connector's retries, the 5-minute target for the Teams message is not met: the job reports the failure, holds the item aside (FR-045) and records it as not delivered in the run history; the in-hub entry is still made within 5 minutes. Each notification run MUST record the event time and the delivery time in the run history. (src: NFR-PERF-08 @ NFR v1.5; FS-RSK-03 @ FS v1.5; F-012 FR-004, FR-005)
- **FR-008**: **Source** — Each recipient MUST receive each notification once on each channel, even when the event is raised twice, a run is retried or restarted, or Teams replies twice. A recipient named twice for one event (for example, author and owner) MUST receive one notification. The mechanism is the job's sent record (FR-042), not the mock. (src: IT-105 @ SIM v1.5; NFR-INT-03, NFR-AVL-11 @ NFR v1.5; F-012 FR-006; Ruling 6)

**Recipients and content**

- **FR-009**: **Source** — Notifications MUST go to hub users only, checked against the hub-user list. Any other recipient MUST be refused on every channel and recorded only as a count and a reason category. The hub-user list and a refused recipient MUST NOT enter the run history or any log. Nothing MUST be sent to a person or organisation outside the client. (src: D20, BRU-12, FS-AIG-05 @ FS v1.5; NFR-INT-13 @ NFR v1.5; MS-32; F-012 FR-007; F-032 brief)
- **FR-010**: **Source** — A recipient MUST be notified about a record only if they may open that record under the same access rule as every other surface (scope and sensitivity). The in-hub list and the unread count MUST apply that access decision every time they are read, as the viewing user (DC-05); an entry for a record the user can no longer open MUST NOT be shown or counted. For an event-driven notification the same check is made when the entry is raised, in the request of the user who caused the event. A record that is restricted, or in a ring-fenced scope, MUST give an in-hub entry only and MUST NOT give a Teams message of any kind, even one without facts. **Teams allowed (ruling on spec feedback 2, B10)**: the request that raises an event-driven notification MUST set the entry's item "Teams allowed: yes or no", as the causing user, under this requirement; a restricted or ring-fenced record gets "no". For a reminder, the job sets it from the SYS-006 step 1 sensitivity and scope. The request that reclassifies a record, or moves it into a ring-fenced scope, MUST, as the user who makes that change, also set "Teams allowed: no" on every pending notification entry for that record (one not yet sent to Teams). A stored "yes" never outlives a change to the record. Otherwise nothing MUST be sent to a recipient who may not open the record, on any channel. **Assumption** (Q5): if a person caused the event, that person is told in the hub how many named recipients could not be notified; otherwise the count is recorded in the run history. (src: DC-05, handling table @ Data Classification and Privacy Standard v2.4.0; FS-ACC-03, FS-ACC-04, FS-SOC-03 @ FS v1.5; NFR-RF-01 @ NFR v1.5; Rulings 2, 3)
- **FR-011**: **Source** — A Teams message MUST say only the kind of notification in words (for example "Commitment reminder", "Risk escalation") and link to the recipient's in-hub notification list, not to the record. It MUST NOT carry any title, name, date, sensitivity badge, record link or other record fact. An in-hub entry MUST carry only: what happened, the kind of record, the date that matters (if any), the record's sensitivity badge and a link to the record, plus, for a commitment reminder, the title where FR-002 step 2 allows it. It MUST NOT carry a hidden field (notes, sentiment, stakeholder views, relationship comment), an opinion field, a comment or a person's name. (src: FS-SOC-05, FS-ACC-05 @ FS v1.5; DC-08; SYS-003 `data_classes: ["general"]` and SYS-006 `acts_as` @ integration-catalogue.yaml v2.7.0; Ruling 2; Assumption Q3)
- **FR-012**: **Source** — Opening a notification in the in-hub list and following its record link MUST check the user's access at that moment and show only what the record page allows. The Teams message's link MUST open only the user's own in-hub list, which applies FR-010. (src: FS-ACC-01 to FS-ACC-05 @ FS v1.5; Ruling 2)
- **FR-013**: **Proposal** — Notification wording MUST come from fixed text held as settings, built only from approved placeholders (the kind of notification and the in-hub fields of FR-011). The hub MUST check a wording change on save, reject any text that is not an approved placeholder, and record every change in the audit log with who, when and the old and new value. No AI writes or changes notification text, and the seed's notification text is produced by script from the same wording. (src: FS-SOC-05; NFR-MNT-01; manifest decision 1; Proposal P-06)

**In-hub list and channel choices**

- **FR-014**: **Source** — The header MUST offer each signed-in user their own notifications, newest first, with the content of FR-011 and a link, and the unread count, both under FR-010. A user MUST NOT be able to see another user's notifications; such a request MUST be refused and written to the security log without notification content. **Proposal** (P-01): each shows read or unread, and the user can mark one or all as read. How long the list keeps a notification is a setting, whose value the plan proposes for the compliance owner. (src: FS §9.3 @ FS v1.5; DC-05; NFR-SEC-L01 @ NFR v1.5; F-010 FR-009)
- **FR-015**: **Source**, with **Assumption** (Q4) — On the profile page, a user MUST be able to turn Teams on or off for each kind of notification. They MUST NOT be able to turn off risk escalation. Every notification MUST still reach the in-hub list. (src: FS 6.17 ("Users may mute any channel except risk escalation"), FS §9.4 S20, FS-DQ-05 ("users choose channel") @ FS v1.5)
- **FR-016**: **Source** — These MUST be held as settings that a hub administrator can change without a code release: the Teams default for each kind of notification (equal to the FS 6.17 table, less email); the reminder schedule, with a time of day for each step (7 days before, 1 day before, on the day, overdue) and a default of 9:00 am local time (**Proposal** P-07); the first overdue notice on the day after the due date and then every 7 days; the escalation contacts for each level (ELT, Board); and the wording (FR-013). A due date change plans the steps again, and a commitment created inside 7 days or already overdue gets only the steps still ahead (Story 1 scenarios 6, 7). The admin screen for them is F-034. (src: NFR-MNT-01 @ NFR v1.5; FS-ADM-01, FS 5.4 @ FS v1.5; F-021 FR-016; Proposals P-07, P-08)
- **FR-017**: **Source** — The header notifications control and the profile notification section MUST use the design system's shared components and theme, meet WCAG 2.1 AA, keep text contrast of at least 4.5:1 (3:1 for large text and interface parts), never use colour as the only sign of unread or sensitivity, work in current Edge, current Chrome and Teams desktop and mobile (Story 6 scenario 9), and work by keyboard alone with a visible focus indicator (Story 6 scenario 10). (src: NFR-UX-01 to NFR-UX-05 @ NFR v1.5; design reference (slim top bar) @ design-reference.md draft 30 Nov 2026; Proposal P-02 for the screen sizes checked)

**Teams connector (CON-04)**

- **FR-018**: **Source** — The Teams connector MUST send a notification to one hub user, acting as the hub's service identity for notifications, with the least permission. No user is present when notifications are sent. It MUST NOT send as any user. The permission MUST be approved in the permission register before the connector is used outside simulated mode (OI-01). Because SYS-003's `acts_as` lists only "signed-in user", this is a service use that the catalogue must list (OI-F032-SVC-TEAMS), with content as FR-011 allows for a Teams message only. (src: CON-04 row and service-identity table @ SIM v1.5 §3.2; D19 @ FS v1.5; NFR-SEC-A11 @ NFR v1.5; SIM-CON-06; MS-05, MS-06, MS-08, MS-32; Ruling 3)
- **FR-019**: **Source** — The Teams connector MUST offer: send a notification to a hub user, a health check, and the list of its operations. It MUST refuse a recipient not on the hub-user list with "not allowed". It MUST NOT offer any way to read chats, channels, meetings or transcripts, to post to a channel, or to message a guest or outside person. Tab support is F-018 (FS-CAP-08), and transcripts are Release 2 (FS-R2-08). The F-008 security alert message is not delivered by this connector (coverage row SIM §5.2). (src: CON-04 row @ SIM v1.5; MS-32; IT-105; Ruling 4)
- **FR-020**: **Source** — The connector MUST offer the shared interface and errors (not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate). It MUST set a time limit on each call, retry with growing waits, honour the retry time Teams gives, stop calling a Teams that keeps failing for a set period, and report every failure to its caller so that no notification is lost silently. (src: SIM-CON-04, SIM-CON-05 @ SIM v1.5; NFR-INT-03, NFR-AVL-11 @ NFR v1.5; MS-09; CF-01, CF-08, CF-10)
- **FR-021**: **Source** — The connector MUST hold no state between calls other than tokens and paging cursors, and MUST put no notification content or recipient in a log or telemetry record. (src: CF-04, CF-11; DC-08; D12 @ FS v1.5)
- **FR-022**: **Source** — The connector MUST have a written specification. It states the operations, the permission used, the data classes it may send, its limits, how each Teams error is handled, its modes, and what the simulation cannot prove, including real access rules and limits on Teams. (src: SIM-CON-02, §13 @ SIM v1.5; CF-16)
- **FR-023**: **Source** — The connector MUST have a contract file for the part of the Teams interface it uses, which the mock reads too. Its field mapping MUST sit in one place, with a test. Its caller MUST receive only the hub's own form. (src: SIM-CON-03, SIM-CON-07, SIM-MCK-01 @ SIM v1.5; CF-02, CF-03)
- **FR-024**: **Source** — The connector MUST run in simulated mode by default and switch to sandbox by one setting with no package change. Live MUST be refused in every simulation environment. In simulated mode it reads any credential from the local stand-in secret store. (src: IT-41, IT-42, SIM-MCK-03, SIM-MCK-04, SIM-MCK-08 @ SIM v1.5; NFR-INT-05 @ NFR v1.5; CF-05)
- **FR-025**: **Source** — Before sending, the connector MUST drop any field whose class SYS-003 is not approved to receive, and log that it did. Today SYS-003 is approved for `general` only. The recipient's identifier is the subject of OI-02. (src: IT-48, SIM-MCK-10 @ SIM v1.5; NFR-INT-08 @ NFR v1.5; CF-09; SYS-003 `data_classes`)
- **FR-026**: **Source** — The connector MUST NOT be enabled when its target's processing location is recorded outside Australia. **Proposal** (P-05): it is also not enabled when the location is not recorded. (src: IT-49, SIM-MCK-11 @ SIM v1.5; NFR-INT-08, NFR-ARC-02 @ NFR v1.5; CF-12)
- **FR-027**: **Source** — The same request identifier MUST appear in every log from the request that starts a notification to the mock's request log. (src: IT-47, SIM-MCK-12 @ SIM v1.5)
- **FR-028**: **Source** — The connector MUST enforce its own request limit, holding back extra calls without losing any. It is built with a test-only limit, because SYS-003 holds no limit (**Observed**). The 50% headroom is measured at F-036. (src: NFR-PERF-10 @ NFR v1.5; CF-07)
- **FR-029**: **Source** — The connector MUST have contract tests in simulated mode, ready for a person to run unchanged in sandbox mode; a test for each of the five fault types; a data-class filter test; and a request-identifier test. (src: SIM-CON-08, IT-40, SIM-MCK-09 @ SIM v1.5; CF-13, CF-22)

**Teams mock**

- **FR-030**: **Source** — The Teams mock MUST accept a notification for a hub user and hold the messages sent. It MUST apply a copy of the rule "a notification is seen only by its recipient", and offer the five fault modes: down; slow with a 10-second delay; throttled with HTTP 429 and a retry time; bad data; duplicate. In duplicate mode it MUST NOT remove the repeat: the once-only duty is the job's (FR-042). It MUST also offer a request log (SIM-MCK-06) and reset, a status view without notification text or recipient, a record of every field received, and a version stating which Teams interface version it copies. Its own request limit is a setting with a Proposal value (P-03). It MUST NOT de-duplicate unless the documented Teams interface does. (src: SIM §5.16 Teams row; SIM-MCK-01, SIM-MCK-03 to SIM-MCK-07, SIM-MCK-10, SIM-MCK-12, SIM-MCK-15 to SIM-MCK-17 @ SIM v1.5; CF-14, CF-15, CF-21; Proposal P-04 for the status view; Ruling 6)
- **FR-031**: **Source** — For the operations it copies, the mock MUST use the same addresses, field names, paging and error format as the documented Teams interface. A throttled reply MUST carry a retry time. It MUST accept only mock tokens. It MUST list what it leaves out (post a message, signal that a meeting ended, return a transcript, read chat: Release 2, no carrier yet, OI-F032-R2CARRIERS; and give tab sign-in context: F-018). (src: SIM-M365-01, SIM-M365-02, SIM-M365-04, SIM-M365-05 @ SIM v1.5; CF-19, CF-20)
- **FR-032**: **Source** — The mock MUST start with all other mocks from the one start command, with no tenant and no internet access, ready within five minutes. It MUST never be deployed to a client environment, and mock code MUST stay apart from connector code. (src: SIM-MCK-13, SIM-MCK-14, SIM-MCK-18, SIM-CON-10, IT-101, IT-102 @ SIM v1.5; NFR-INT-09, NFR-INT-10 @ NFR v1.5; CF-17, CF-18)

**Teams seed and answer key**

- **FR-033**: **Source** — The Teams seed MUST be built by script from the synthetic data pack, never by hand. Each item MUST carry its scope, sensitivity, responsible person, who may see it, and its recipient. Dates MUST be offsets from T, re-based when the mock starts. The seed MUST record the pack version, and the mock MUST refuse a seed from another version. The seed MUST hold no item absent from the pack except its two fault fixtures. The seed is built from content types 5, 6 and 28; the hub reads none of it. A pack item of type 5 or 6 above `general` is not seeded and is counted (Proposal P-09). (src: SYN-SEED-01 to SYN-SEED-05, SYN-TIM-01, SYN §8.4 Teams row @ SYN v1.3; Ruling 5)
- **FR-034**: **Source** — The Teams seed MUST hold at least the items of Story 8 scenario 8. Each notification MUST match a commitment, position, risk or stakeholder in the pack, except the FS-NOT-06 notification, which MUST match capture items in the pack. The pack's CON-04 access plants (1 today, **Observed**) MUST name seeded hub users. A test compares the counts, including the number of plants, and fails if any is short. (src: SYN §8 content type 28, SYN §9.6 @ SYN v1.3)
- **FR-035**: **Source** — Every seeded Teams item MUST be at or below `general`, every item checked; the check MUST fail on any exception. The generator change replaces `PLANT-ACCESS-007` and `FAULT-SYS-003-DUPLICATE`, both `sensitive` today (**Observed**), and lists both in `sys-003.json` at `general`. (src: SYS-003 `data_classes` @ integration-catalogue.yaml v2.7.0; SIM-MCK-10 @ SIM v1.5; NFR-INT-08 @ NFR v1.5)
- **FR-036**: **Source** — Each Teams item MUST hold the same content and expected result in its real-interface form and its seed form. The same pack configuration and fixed seed MUST rebuild an identical Teams seed. (src: SIM-DAT-04, SIM-DAT-10 @ SIM v1.5; SYN §8 @ SYN v1.3)
- **FR-037**: **Source** — Every Teams seed item MUST carry the "SIMULATED DATA" marker. It MUST use only the simulation domains for any address, and hold no government, financial or health identifier and no person's name. No credential-like value appears anywhere in the spec, fixtures or tests; tests use obvious fakes such as "test-token-not-a-secret". (src: SIM-DAT-01, SIM-DAT-02, SIM-DAT-03, SIM-DAT-09 @ SIM v1.5; SYN-SAF-01, SYN-SAF-06, SYN-SAF-09 @ SYN v1.3; NFR-SEC-D07 @ NFR v1.5)
- **FR-038**: **Source** — The pack version MUST be raised by one minor step from the base branch's version when the plan starts. Every seed in `data/synthetic/seeds/` MUST be re-derived by script in the same change and record the new version, and every existing mock MUST start from its re-derived seed. (src: SYN-SEED-01, SYN-SEED-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5)
- **FR-039**: **Source** — For each Teams seed item, the answer key MUST record the backend it is seeded into (SYS-003), its recipient, and the expected result of each connector test that uses it. For an access plant, it MUST record who may and who may not see it. For a fault fixture, it MUST record the expected error. The answer key MUST NOT be loaded into the hub or any mock. (src: SYN-KEY-04, SYN-KEY-06, SYN §9.6 @ SYN v1.3)

**Email channel (Q1, Ruling 1)**

- **FR-040**: **Source** — Not built. F-032 builds no email: no send operation on CON-02, no change to the mail mock, no application send permission. FS-NOT-01, FS-NOT-04 and FS-RSK-03 go by Teams and the in-hub list. CON-02 stays read-only and F-017's "sends nothing" tests stay as they are. The decision whether and where to build notification email is OI-F032-EMAIL. (src: FS-NOT-01, FS-NOT-04, FS-RSK-03 @ FS v1.5; CON-02 row @ SIM v1.5 §3.2; F-017 FR-002; AGENTS.md (no application-wide mailbox access); Ruling 1)

**Ring-fencing**

- **FR-041**: **Source** — The ring-fencing test pack MUST include the notification surfaces (Teams and the in-hub list) for seeded users in each placeholder scope, MUST fail if any user is notified about a record they may not open, and MUST include the scenario "access is removed, and the entry is gone from the list and the count" (Story 5 scenario 8), and MUST include the case "a record moved into a ring-fenced scope after the event: no Teams message, and the in-hub entry stays" (Story 5 scenario 13). (src: DC-05; NFR-RF-01, NFR-RF-04 @ NFR v1.5; Ruling 2)

**Delivery, once-only and hand-over**

- **FR-042**: **Source** — The notification job MUST keep a sent record with one entry per event, recipient and channel, holding no notification content and no recipient name in any log, and MUST check it before every send. It MUST never rely on the mock or the connector to remove a repeat. When a send's outcome is unknown (for example a timeout after Teams may have accepted it), the job MUST NOT resend by itself; it holds the item aside with the reason "outcome unknown". The in-hub entry exists either way. (src: NFR-INT-03, NFR-AVL-11 @ NFR v1.5; IT-105 @ SIM v1.5; CF-04; F-012 FR-005, FR-006; Ruling 6)
- **FR-043**: **Source** — Event-driven notifications (position submitted, approved or returned; risk escalated; primary owner changed) MUST be raised inside the request of the user who caused the event, with that user's access. The hub MUST store one notification entry holding only: the record reference, the recipient, the kind, the time, who caused it, and "Teams allowed: yes or no". "Teams allowed" is a decision, not a record fact. It is set by the request that raises the event, as the causing user, under FR-010 (a restricted or ring-fenced record gets "no"), and set to "no" by the request that later reclassifies the record or moves it into a ring-fenced scope (FR-010). The job that sends them reads only those entries and the hub-user list, never the records: it is record-blind. It sends to Teams only an entry whose stored decision is still "yes" at send time; an entry with "no" gets the in-hub entry only. (src: D12, D18, D19 @ FS v1.5; NFR-SEC-A11, NFR-ARC-12 @ NFR v1.5; MS-18; Ruling 3; Coordinator ruling on spec feedback 2, B10)
- **FR-044**: **Source** — The Teams mock MUST accept the `teams.meeting` step of the scenario engine and hold a meeting with its transcript, hosted by the government side or the client's side as the step says. The transcript content in the meeting MUST be at or below `general`, so that the item check of FR-035 covers it. A sample scenario file with one such step MUST ship with the mock and be played by a test. The hub reads none of the content. (src: SIM §7.2 `teams.meeting`, SIM §5.16 Teams row @ SIM v1.5; F-043 Q2, A-02, Story 3 scenario 4; SYN §8.4; Ruling 5)
- **FR-045**: **Source** — A Teams send that fails past the connector's retry limit MUST be held aside as F-012 FR-005 says: kept until a hub administrator sends it back for another try or discards it with a recorded reason, with no automatic retry. F-032 MUST NOT change that rule. On send-back, the access and status checks MUST run again. For an event-driven item (position, risk, owner change) the check uses the stored "Teams allowed" decision (FR-043) plus the hub-user list, and the job still reads no record; a stored "no" stays "no" and a stored "yes" is sent only if it is still "yes" at that moment (FR-010 sets it to "no" on any later reclassification or ring-fence move). For a reminder the check uses the SYS-006 step 1 sensitivity and scope and the commitment's status, together with the stored decision; a stale reminder (commitment Done or Cancelled, or access removed) MUST be discarded with a logged reason. A risk escalation still reaches the user through the in-hub list while it is held. (src: F-012 FR-005; FS-NOT-04 @ FS v1.5; NFR-AVL-11 @ NFR v1.5; Ruling 8; Coordinator ruling on spec feedback 2, B10)
- **FR-046**: **Proposal** — When a feature raises a notification event, it MUST hand over: the record reference, the named recipients, who caused the event, and the event time. F-014 (primary owner change, FR-012), F-018 (capture items waiting), F-021 (commitment reminders, through the SYS-006 read), F-022 (position submitted, approved, returned) and F-023 (risk escalated, FR-013) hand over these. F-032 wires F-014's owner change in this feature; the others are wired when they are built, and F-032's tests raise their events from the pack and the scenario engine until then (A-01). F-032 also wires the "set to no" step (FR-010, FR-043): it sets "Teams allowed: no" on a record's pending entries in the access model's change path (F-006), the single place where a record's sensitivity or scope changes, so every reclassification and scope move does it whichever feature's screen made the change. Changing F-006's change path alters an existing feature's behaviour, so the plan lists the G3 change request and the ADR for it. (src: FS 6.17; F-006, F-014, F-021, F-022, F-023 specs; A-01)
- **FR-047**: **Source** — The in-hub list and channel choices (general-personal, tied to one user) MUST be added to the find, correct and export procedure, and the notice saying what the hub records MUST say that notifications and choices are kept. Requests refused by the notification endpoints MUST be written to the security log, without notification content. (src: DC-10, DC-11 @ Data Classification and Privacy Standard v2.4.0; NFR-PRV-05, NFR-PRV-06, NFR-SEC-L01 @ NFR v1.5)

### Non-Functional Requirements

- **NFR-001**: **Source** — Notifications MUST be delivered within 5 minutes of the event, shown by the background service run history. (src: NFR-PERF-08 @ Non-Functional Specification v1.5) In this feature it is measured with a few single deliveries per kind. Load and repeated-load runs belong to the end-to-end pass before F-036 under waiver WVR-PERF-01 (`governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md`, approved by the product owner on 9 Dec 2026, **Observed**; A-06).
- **NFR-002**: **Source** — Data MUST be encrypted in transit (TLS 1.2 or higher) between the custom services and Teams or its mock. (src: NFR-SEC-D01 @ NFR v1.5)
- **NFR-003**: **Source** — The feature's simulated test suite MUST build and pass with no tenant and no external system. (src: NFR-INT-09 @ NFR v1.5; MS-30)
- **NFR-004**: **Source** — Teams data MUST stay in the client's tenant in Australia; SYS-003's recorded location MUST be Australia before the connector is enabled outside simulated mode. (src: NFR-ARC-01, NFR-ARC-02 @ NFR v1.5; MS-02; SYS-003 `residency`)
- **NFR-005**: **Source** — The connector MUST stay within Teams' request limits with 50% headroom at peak, measured at F-036 (FR-028). (src: NFR-PERF-10 @ NFR v1.5)

### Key Entities

Names follow the baseline because the glossary holds placeholders only (see Terms used).

- **Notification event**: something that happened to a record (commitment step due or overdue, position submitted, approved or returned, risk escalated, primary owner changed) with its kind, the record's reference, the time it happened, who caused it, and the named recipients. **Source**: FS 6.17.
- **Notification entry**: what the hub stores for one recipient and one event: record reference, recipient, kind, time, who caused it and "Teams allowed: yes or no", with read or unread. Reminder entries and event-driven entries are held in the same hub store. "Teams allowed" is set when the entry is raised (FR-010) and set to "no" when the record is reclassified or moved into a ring-fenced scope; the job reads only this stored decision. The in-hub content of FR-011 is worked out from the record as the viewing user each time the list is read; whether a title from FR-002 step 2 is kept or re-read is a plan decision under D12 and NFR-ARC-12. **Source**: FS 6.17, FS §9.3; Ruling 3; **Assumption** Q3.
- **Sent record**: the job's entry per event, recipient and channel, with the outcome (sent, held aside, outcome unknown, discarded) and times; no content. **Source**: NFR-INT-03; Ruling 6.
- **Channel choice**: a user's on or off choice for Teams per kind of notification, with risk escalation fixed on. **Source**: FS 6.17, S20; **Assumption** Q4.
- **Notification settings**: Teams defaults, the reminder schedule, the escalation contacts per level and the wording. **Source**: FS 5.4, NFR-MNT-01.
- **Hub-user list**: the list recipients are checked against (from F-012 and F-004). **Source**: D20; F-012.
- **Teams seed**: the pack-derived items held by the Teams mock, with pack version and access fields. **Source**: SYN-SEED-01 to SYN-SEED-05.
- **Answer-key entry for a connector test**: for a Teams seed item, the backend, the recipient and the expected result of each connector test. **Source**: SYN-KEY-06.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For each FS-NOT event this feature sends (01, 02, 03, 04, 07), 100% of entitled recipients receive exactly 1 in-hub entry, and exactly 1 Teams message unless they have muted Teams for that kind, the record is restricted or ring-fenced, or the event is a risk escalation (not mutable); 0 others receive anything. (src: FS 6.17; IT-12, IT-13, IT-14, IT-105; Q4)
- **SC-002**: For a commitment from the pack, reminders arrive at the 3 steps before the due date (7 days, 1 day, on the day) and then repeat weekly from the day after the due date while it is overdue, and 0 arrive after it is Done or Cancelled. (src: FS 5.4; IT-12)
- **SC-003**: In single measured deliveries of each kind, 100% of in-hub entries, and of Teams messages when Teams is up, are delivered within 5 minutes of the event, read from the run history. (src: NFR-PERF-08; FS-RSK-03)
- **SC-004**: 0 notifications reach anyone who is not a hub user; 0 reach a hub user who may not open the record; and 0 entries are shown or counted in the in-hub list for a record the viewing user can no longer open, across the ring-fencing test pack (including the access-removed scenario) and every seeded user. (src: D20; NFR-INT-13; DC-05; IT-127)
- **SC-005**: 0 Teams messages hold anything beyond the kind in words and the link to the list: no title, name, date, badge, record link or other record fact. 0 in-hub entries or logs hold a hidden field, an opinion field, a comment or a person's name. In the Teams mock's request log, 0 messages contain a value of any CON-04 access plant. (src: FS-SOC-05; DC-08; Q3; Ruling 2; Ruling 7)
- **SC-006**: 100% of attempts to turn off risk escalation are refused; 100% of muted notifications still appear in the in-hub list. (src: FS 6.17; Q4)
- **SC-007**: In throttled, slow, down, bad-data and duplicate modes, 100% of sends either happen once per job send or return the shared error (in duplicate mode the mock may log two copies, and the job's sent record shows one send), 0 are reported as sent when they were not, and 0 repeats are removed by the mock or connector (the job's sent record allows exactly 1 send per event, recipient and channel). 100% of unknown outcomes are held aside as "outcome unknown", and 0 are resent by themselves. (src: SIM-CON-05; IT-105; NFR-INT-03; Ruling 6)
- **SC-008**: 100% of Teams seed items carry scope, sensitivity, responsible person, who may see it and recipient, name the pack version, and are at or below `general`. The seed holds at least the Story 8 scenario 8 counts. (src: SYN-SEED-02, SYN-SEED-04, SYN-SEED-05; SYS-003)
- **SC-009**: 100% of Teams seed items have an answer-key entry naming the backend, the recipient and the expected result of each connector test. (src: SYN-KEY-06)
- **SC-010**: For 100% of the pack's CON-04 access plants (1 today), the Teams mock's request log shows no message to any recipient containing the plant's value, and the plant's record produces an in-hub entry only for its permitted viewer, with no entry and no count for the other seeded user. The test fails if the seed holds fewer plants than the pack. (src: SYN §9.6; SIM-MCK-06; SIM-MCK-16; DC-05)
- **SC-011**: All mocks, including the Teams mock, start with one command, with no tenant and no internet, ready within five minutes. After the change, 100% of seeds record the new pack version. (src: SIM-MCK-14; IT-101; SYN-SEED-04)
- **SC-012**: In a simulation environment, 100% of attempts to set the connector to live are refused; 100% of attempts to enable it with a target outside Australia or not recorded are refused; in the data-class filter test, 0 fields above `general` reach the mock (the recipient identifier under OI-02). (src: IT-42; IT-48; IT-49)

## Assumptions

- **A-01 — Reuse of earlier features**: The background service, run history, held-aside items and hub-user list check come from F-012. The connector and mock frameworks, mock tokens and seed loader come from F-002. The pack generator and answer key come from F-003, the service sign-in from F-004, the access model from F-006, the web shell's header place from F-010, and the stakeholder owner change from F-014. The events for commitments (F-021), positions (F-022), risks (F-023) and capture items (F-018) are raised by those features when they are built, handing over what FR-046 lists. F-032 wires the "set to no" step in the access model's change path (F-006), the one place a record's sensitivity or scope changes, so it holds for every feature's screen (FR-046). Until then, F-032's tests raise them from the synthetic pack and the scenario engine (F-043). **Assumption** (no source decides how F-032 meets features not yet built).
- **A-02 — Local time**: "Local time" for reminders is the hub's configured time zone setting. **Assumption**.
- **A-03 — Consulted users**: FS-COM-02 says consulted and informed users "receive the notifications set in 6.16". 6.16 is the data quality section, and the 6.17 table names only informed users (FS-NOT-01). The reference is read as 6.17. The baseline is followed: consulted users are recipients of commitment notifications under exactly the same rules as informed users: the in-hub entry only for a record they may open, a content-free Teams message only when "Teams allowed" is yes, and muting per Q4. An earlier draft gave them nothing; the coordinator ruled against that in spec feedback 3. **Source** (FS-COM-02; coordinator ruling under DLG-001).
- **A-04 — Scopes in the seed**: Until compliance supplies the ring-fencing rules (FS O3), items carry the placeholder scopes (Network 85%, Retail-facing 15%, SYN §9.3). **Assumption**.
- **A-05 — Teams is not ring-fenced by the hub**: once a message is in Teams, the hub's access rules no longer apply to it; that is why a Teams message carries no record fact (FR-011). **Assumption**.
- **A-06 — Speed checks**: The 5-minute target is checked with a few single deliveries per kind in this feature. Long-running speed and load runs belong to the end-to-end pass before F-036 under WVR-PERF-01 (`governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md`, approved 9 Dec 2026, expires at F-036 G4 or 31 Mar 2027, **Observed**).
- **A-07 — "Ring-fenced scope"**: FR-010 sends only an in-hub entry for a record that is restricted or in a ring-fenced scope. Which placeholder scopes count as ring-fenced is for the compliance owner (FS O3, A-04, OI-F032-RESTRICTED). Until then the tests mark one restricted record and one ring-fenced-scope record in the pack as the cases. **Assumption**.

## Scope coverage (governed-sdd)

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope or partial items |
|---|---|---|---|---|
| FS-NOT-01 | FS v1.5 | Covered in part (no email) | FR-001, FR-002, FR-007, FR-008, FR-042; Story 1 scenarios 1 to 8 | Teams (kind only) and in-hub covered; email not built (FR-040, OI-F032-EMAIL) |
| FS-NOT-02 | FS v1.5 | Covered | FR-001, FR-003, FR-043; Story 2 scenario 1 | The submit action is F-022 |
| FS-NOT-03 | FS v1.5 | Covered | FR-001, FR-003, FR-043; Story 2 scenarios 2, 3 | The approve and return actions are F-022 |
| FS-NOT-04 | FS v1.5 | Covered in part (no email) | FR-001, FR-004, FR-045; Story 3 scenarios 1 to 6; Story 7 scenario 12 | Email not built (OI-F032-EMAIL); a restricted or ring-fenced risk is in-hub only (OI-F032-RESTRICTED) |
| FS-NOT-05 | FS v1.5 | Out of scope | - | Weekly digest content and sending: F-031 (FS-DQ-05) |
| FS-NOT-06 | FS v1.5 | Covered in part | FR-001, FR-006; Story 4 scenarios 2 to 4 | In the in-hub list when the user opens the hub, with no scheduled push; a no-user read is not listed (OI-F032-SVC-CAPTURE). Capture items are F-018 |
| FS-NOT-07 | FS v1.5 | Covered | FR-001, FR-005, FR-046; Story 4 scenario 1 | Primary owner only (Q5); owner change built by F-014, wired here |
| FS 6.17 mute rule ("Users may mute any channel except risk escalation") | FS v1.5 | Covered | FR-004, FR-015; Story 3 scenario 2; Story 6 scenarios 4 to 6 | Q4; Teams is the only push channel |
| FS 5.4 row "Commitment reminder" | FS v1.5 | Covered | FR-002, FR-016; Story 1 scenarios 1 to 3, 6, 7 | Read through the SYS-006 commitment reminder read |
| FS-COM-02 (notifications to consulted and informed) | FS v1.5 | Covered | FR-001, FR-002; Story 1 scenarios 2, 9, 10 | Consulted and informed users receive the same notifications under the same rules (A-03); recording RACI is F-021 |
| FS-COM-03 (reminders) | FS v1.5 | Covered in part | FR-002; Story 1 | Sending covered; "overdue items show red in all views" is F-021 |
| FS-POS-04 (position states; approver) | FS v1.5 | Covered in part | FR-003; Story 2 scenarios 1 to 3 | Notifications here; states, one named approver and "author cannot approve" are F-022 |
| FS workflow 8.3 steps 2, 3 (notification part) | FS v1.5 | Covered | FR-003; Story 2 | Status and versions are F-022 |
| FS workflow 8.4 (reminders part) | FS v1.5 | Covered | FR-002; Story 1 scenario 3 | Lifecycle is F-021 |
| FS-RSK-02 (flag a risk for escalation) | FS v1.5 | Covered in part | FR-004; Story 3 scenarios 1, 3, 6 | Notification on the flag here; the flag, its record and the dashboard are F-023 and F-027 |
| FS workflow 8.5 step 2 | FS v1.5 | Covered | FR-004; Story 3 scenario 1 | Flag and dashboard are F-023 and F-027 |
| FS-RSK-03 | FS v1.5 | Covered in part (no email) | FR-004, FR-007; Story 3 scenarios 1, 5 | Email not built (OI-F032-EMAIL); a restricted risk is met through the in-hub list (OI-F032-RESTRICTED) |
| FS-REG-06 (owner change notice) | FS v1.5 | Covered | FR-005; Story 4 scenario 1 | Owner assignment built by F-014 |
| BRU-08 (exactly one primary relationship owner) | FS v1.5 | Covered (the notice only) | FR-005; Story 4 scenario 1 | The rule itself is F-014; here the notice goes to the old and new primary owner |
| FS-CAP-06 (capture inbox items) | FS v1.5 | Covered in part | FR-006; Story 4 scenarios 2, 3 | Only the count of items waiting is used here; the inbox and its actions are F-018 |
| FS-SOC-03 | FS v1.5 | Out of scope | FR-010 uses its rule by analogy | Mentions are F-035 |
| FS-SOC-05 (notification text) | FS v1.5 | Covered | FR-011; Story 5 scenarios 3, 4 | Feed and mention parts are F-035 |
| FS-ACC-01 to FS-ACC-05 | FS v1.5 | Covered (notification surface) | FR-010, FR-012; Story 5 scenarios 2, 5, 8, 12, 13 | Built by F-006; applied here |
| FS §9.3 header "notifications" | FS v1.5 | Covered | FR-014; Story 6 scenarios 1 to 3 | F-010 kept its place |
| FS §9.4 S20 "notification channels" | FS v1.5 | Covered | FR-015; Story 6 scenarios 4 to 6 | Digest day is F-031; calendar opt-in is F-018 |
| FS-DQ-05 ("users choose channel") | FS v1.5 | Covered in part | FR-015; Story 6 scenario 4 | Channel choice covered; the digest is F-031 |
| FS-ADM-01 (notification defaults) | FS v1.5 | Covered in part | FR-016; Story 6 scenario 7 | Held as settings here; the admin screen is F-034 |
| D12 | FS v1.5 | Covered | FR-021, FR-043; Story 5 scenarios 3, 4; Story 7 scenario 10 | The hub stores a notification entry (reference, recipient, kind, time, who caused it, Teams allowed yes or no) and a sent record, not record content; the in-hub list reads the record as the viewing user (Key Entities) |
| D18 | FS v1.5 | Covered | FR-002, FR-007, FR-043; Story 1 scenario 5 | Reminders and sends run in the background service; the capture summary has no scheduled run (Ruling 3) |
| D19 | FS v1.5 | Covered in part | FR-002, FR-018; Story 1; Story 7 scenario 1 | The reminder read is listed (SYS-006); the Teams send is a service use not yet listed (OI-F032-SVC-TEAMS); the capture read is not listed (OI-F032-SVC-CAPTURE); no email service use (Ruling 1) |
| D20, BRU-12, FS-AIG-05 | FS v1.5 | Covered | FR-009; Story 5 scenarios 1, 6 | - |
| CON-04 (sends notifications to hub users) | SIM v1.5 §3.2 | Covered | FR-018 to FR-029, FR-042; Story 7; Story 10 | - |
| CON-04 (supports the hub as a Teams tab) | SIM v1.5 §3.2 | Out of scope | - | F-018 (FS-CAP-08; Teams single sign-on named in its brief) |
| CON-04 (reads meeting transcripts in Release 2) | SIM v1.5 §3.2 | Out of scope | - | Release 2 (FS-R2-08); not brought forward by manifest decision 2. The mock holds the content (FR-044); the hub reads none |
| CON-02 (sends notification mail to hub users) | SIM v1.5 §3.2 | Out of scope (not built) | FR-040 | Ruling 1; OI-F032-EMAIL. CON-02 stays read-only (F-017) |
| SIM §3.2 service-identity row "CON-02 Outlook mail, CON-04 Teams (notifications only)" | SIM v1.5 | Covered in part | FR-018; Story 7 scenario 1 | CON-04 covered; CON-02 not built (OI-F032-EMAIL); catalogue listing OI-F032-SVC-TEAMS |
| SYS-003 | integration-catalogue v2.7.0 | Covered in part | FR-018, FR-025, FR-026, FR-035; Story 7 scenario 1; Story 8 scenario 10; Story 10 scenarios 3, 6 | `acts_as` lacks the service for notifications, the recipient identifier class, and the `residency` placeholder (OI-02, OI-03, OI-F032-SVC-TEAMS) |
| SYS-006 (the commitment reminder read) | integration-catalogue v2.7.0 | Covered | FR-002; Story 1 scenarios 1, 2, 8 | Used exactly as listed: two steps, read only |
| SIM §5.2 (security monitoring mock: alert record and a Teams message to the simulated security channel) | SIM v1.5 | Out of scope | - | The F-008 security alert message is not delivered by F-032: its class is `security`, SYS-003 allows `general` only, and the handling table sends `security` only to the monitoring tool. FR-019 and Story 7 scenario 2 stand. OI-F032-SECALERT |
| SIM §5.16 Teams row | SIM v1.5 | Covered in part | FR-030, FR-031, FR-044; Story 8 scenarios 14, 19 | "Accept a notification" covered. "Post a message", "signal that a meeting ended", "return a transcript" and chat: Release 2, no carrier yet, open item OI-F032-R2CARRIERS. Tab sign-in context: F-018 |
| SIM §7.2 `teams.meeting` | SIM v1.5 | Covered | FR-044; Story 8 scenario 19 | F-043 Q2, A-02 |
| SIM-CON-01 to SIM-CON-08, SIM-CON-10 | SIM v1.5 | Covered | FR-018 to FR-029, FR-032; Story 7; Story 10 | Frameworks from F-002 |
| SIM-CON-09 | SIM v1.5 | Out of scope | - | Certification at a client (NFR-INT-12) |
| SIM-MCK-01, SIM-MCK-03 to SIM-MCK-18 | SIM v1.5 | Covered | FR-030 to FR-032, FR-044; Story 8; Story 10 | - |
| SIM-MCK-02 | SIM v1.5 | Out of scope | - | Shared mock host is F-011 |
| SIM-M365-01, 02, 04, 05 | SIM v1.5 | Covered | FR-031; Story 8 scenarios 2, 3, 14, 15 | - |
| SIM-M365-03 | SIM v1.5 | Not applicable | - | The connector uses no Teams change notification |
| SIM-M365-06 | SIM v1.5 | Covered | FR-029; Story 10 scenario 4 | Sandbox run by a person |
| SIM-DAT-01, 02, 03, 04, 09, 10 | SIM v1.5 | Covered | FR-036, FR-037; Story 8 scenarios 11, 12 | - |
| SIM-DAT-06, SIM-DAT-07 | SIM v1.5 | Not applicable | - | Teams messages carry a kind in words and a link only (FR-011, FR-013), so no canary or injection trap is placed in them |
| IT-12 | SIM v1.5 | Covered in part (no email) | FR-002; Story 1 | Teams and in-hub; mail not built (OI-F032-EMAIL); commitments are F-021 |
| IT-13 | SIM v1.5 | Covered in part | FR-003; Story 2 scenario 1 | "Approver notified" here; version lock and "author cannot approve" are F-022 |
| IT-14 | SIM v1.5 | Covered in part (no email) | FR-004; Story 3 | Teams within 5 minutes here; mail not built (OI-F032-EMAIL); dashboard is F-023 and F-027 |
| IT-20 | SIM v1.5 | Out of scope | - | Weekly digest: F-031 |
| IT-54, IT-55 | SIM v1.5 | Out of scope | - | Release 2 (FS-R2-08) |
| IT-105 | SIM v1.5 | Covered | FR-008, FR-018, FR-042; Story 7 scenarios 1, 8 | - |
| IT-127 | SIM v1.5 | Covered in part | FR-009; Story 5 scenario 6 | For this feature's tests; the full run is F-036 |
| IT-40 to IT-42, IT-47 to IT-49 | SIM v1.5 | Covered | FR-024 to FR-027, FR-029; Story 10 | - |
| IT-43 to IT-46 | SIM v1.5 | Out of scope | - | No direct call from the web app to Teams |
| IT-101, IT-102 | SIM v1.5 | Covered | FR-032; Story 8 scenarios 1, 15 | - |
| SYN-SEED-01 to SYN-SEED-05 | SYN v1.3 | Covered | FR-033 to FR-035, FR-038; Story 8 scenarios 4 to 10, 18 | - |
| SYN-SEED-06 | SYN v1.3 | Out of scope | - | The assistant mock's seed is F-019 |
| SYN §8 content type 28; §8.4 Teams row (types 5, 6 and 28) | SYN v1.3 | Covered | FR-033, FR-034, FR-044; Story 8 scenarios 6, 8, 19 | Types 5 and 6 are seeded at or below `general`; the hub reads none (Ruling 5; P-09; OI-04 asked for a carrier of type 5 and is closed by this ruling) |
| SYN §9.6 (access plants, fault fixtures) | SYN v1.3 | Covered | FR-034, FR-035; Story 8 scenarios 8, 9, 10 | Checked through the request log (Ruling 7); canaries and traps: not applicable |
| SYN-TIM-01 | SYN v1.3 | Covered | FR-033; Story 8 scenario 7 | - |
| SYN-KEY-04, SYN-KEY-06 | SYN v1.3 | Covered | FR-039; Story 9 | - |
| SYN-SAF-01, 06, 09 | SYN v1.3 | Covered | FR-037; Story 8 scenario 12 | No names in Teams items |
| NFR-PERF-08 | NFR v1.5 | Covered | FR-007, NFR-001; Story 1 scenario 5; Story 3 scenario 1 | Load runs at the end-to-end pass (A-06, WVR-PERF-01) |
| NFR-INT-13 | NFR v1.5 | Covered | FR-009; Story 5 scenarios 1, 6 | - |
| NFR-SEC-A11 | NFR v1.5 | Covered in part | FR-002, FR-018, FR-043; Story 1; Story 7 scenario 1 | Reminder read listed; Teams send not yet listed (OI-F032-SVC-TEAMS) |
| NFR-SEC-L01 | NFR v1.5 | Covered (refused requests) | FR-014, FR-047; Story 6 scenario 3 | Refused requests to the notification endpoints are security-logged |
| NFR-INT-03, NFR-AVL-11 | NFR v1.5 | Covered | FR-008, FR-020, FR-042, FR-045; Story 7 scenarios 4 to 8, 11, 12 | Hold-aside from F-012 FR-005 |
| NFR-INT-05, 08, 09, 10, 11 | NFR v1.5 | Covered | FR-024 to FR-026, FR-032; NFR-003; Story 10 | - |
| NFR-INT-12 | NFR v1.5 | Out of scope | - | Certification at a client |
| NFR-PERF-10 | NFR v1.5 | Covered in part | FR-028, NFR-005; Story 10 scenario 9 | Headroom at F-036 |
| NFR-SEC-D01, NFR-SEC-D07, NFR-ARC-01, NFR-ARC-02 | NFR v1.5 | Covered | NFR-002, NFR-004, FR-037; Story 10 scenarios 10, 11; Story 8 scenario 12 | Residency placeholder (OI-03) |
| MS-02 (data stays in the client's Australian tenant) | M365 guardrails v2.7.0 | Covered | NFR-004, FR-026; Story 10 scenarios 3, 11 | OI-03 |
| NFR-RF-01, NFR-RF-04 | NFR v1.5 | Covered (notification surfaces) | FR-041; Story 5 scenarios 7, 8 | - |
| NFR-RF-03 (no standing access for administrators) | NFR v1.5 | Covered | FR-010, FR-014; Story 5 scenario 10 | Administrators see settings only, no notification content |
| NFR-MNT-01 | NFR v1.5 | Covered in part | FR-013, FR-016; Story 5 scenario 11; Story 6 scenario 7 | Notification defaults here; other settings in their features |
| NFR-UX-01, NFR-UX-03, NFR-UX-04 | NFR v1.5 | Covered (these screens) | FR-017; Story 6 scenario 8 | - |
| NFR-UX-02 | NFR v1.5 | Covered (these screens) | FR-017; Story 6 scenario 9 | Edge, Chrome, Teams desktop and mobile |
| NFR-UX-05 | NFR v1.5 | Covered (these screens) | FR-017; Story 6 scenario 10 | Keyboard and visible focus |
| DC-10, DC-11 | Data classification v2.4.0 | Covered | FR-047; Story 6 scenario 11 | In-hub list and channel choices join the procedure and the notice |
| MS-05, MS-06, MS-08, MS-32 | M365 guardrails v2.7.0 | Covered | FR-009, FR-018, FR-019; Story 7 scenarios 1 to 3 | MS-06 approval is OI-01 |
| MS-09, MS-31 | M365 guardrails v2.7.0 | Covered | FR-020, FR-030; Story 7 scenario 4 | - |
| MS-18 | M365 guardrails v2.7.0 | Covered | FR-002, FR-043; Story 1 scenario 8; Story 5 scenario 12 | No system-identity read of Dataverse beyond the listed reminder read; event-driven sends read no record |
| MS-30 | M365 guardrails v2.7.0 | Covered | NFR-003; Story 8 scenario 1 | - |
| CF-01, CF-08, CF-10 | Connector framework v2.7.0 | Covered | FR-020; Story 7 scenarios 4 to 9 | - |
| CF-02, CF-03 | Connector framework v2.7.0 | Covered | FR-023; Story 10 scenario 8 | - |
| CF-04, CF-11 | Connector framework v2.7.0 | Covered | FR-021, FR-042; Story 7 scenarios 8, 10 | - |
| CF-05 | Connector framework v2.7.0 | Covered | FR-024; Story 10 scenario 1 | - |
| CF-06 | Connector framework v2.7.0 | Not applicable | - | No user-driven call; notifications are sent by the service (SIM §3.2) |
| CF-07 | Connector framework v2.7.0 | Covered in part | FR-028; Story 10 scenario 9 | Headroom at F-036 |
| CF-09, CF-12 | Connector framework v2.7.0 | Covered | FR-025, FR-026; Story 10 scenarios 3, 6 | - |
| CF-13, CF-22 | Connector framework v2.7.0 | Covered | FR-029; Story 10 scenario 4 | - |
| CF-14, CF-15, CF-21 | Connector framework v2.7.0 | Covered | FR-030; Story 8 scenarios 9, 13 | - |
| CF-16 | Connector framework v2.7.0 | Covered | FR-022; Story 10 scenario 7 | - |
| CF-17 to CF-20 | Connector framework v2.7.0 | Covered | FR-031, FR-032; Story 8 scenarios 1, 2, 15 | - |
| DC-05, DC-08 | Data classification v2.4.0 | Covered | FR-010, FR-011, FR-041; Story 5 | - |
| "Notifications go to hub users only" | F-032 brief | Covered | FR-009; Story 5 scenario 1 | - |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Commitment owner; consulted user; informed user | Receive commitment reminders (consulted and informed users under the same rules, A-03). **Source**: FS-NOT-01. | Only commitments they may open. |
| Position approver, author and owner | Receive approval steps. **Source**: FS-NOT-02, FS-NOT-03. | Only positions they may open. |
| Escalation contact | Receives risk escalations, cannot mute them. **Source**: FS-NOT-04. | Only risks they may open (Q5); in-hub only for a restricted or ring-fenced risk. |
| Old and new relationship owner | Receive owner-change notices. **Source**: FS-NOT-07. | Only stakeholders they may open. |
| Hub user | Reads their own in-hub list (access decided at each read); chooses Teams on or off per kind. **Source**: FS §9.3, S20. | Their own notifications only. |
| Hub administrator | Changes notification settings (screen in F-034); sends back or discards held-aside items. **Source**: FS-ADM-01, NFR-MNT-01, F-012 FR-005. | Settings only; no access to others' notifications or to record content. |
| Notification job (background service, service identity for notifications) | Applies the rules and sends through CON-04. Reads commitments only through SYS-006's "commitment reminder read (F-021 FR-016, for F-032), read only, as a two-step read". Reads event-driven notifications only from stored entries. **Source**: D18, D19, SIM §3.2, SYS-006 `acts_as`. | Least permission; the Teams send as a no-user service use is not yet listed (OI-F032-SVC-TEAMS). |
| Hub feature developer; test author; reviewer | Build against the mock; use the answer key. **Source**: CF-17, SYN-KEY-04. | Synthetic data only. |
| Person running the sandbox suite | Switches the connector to sandbox. **Source**: IT-40, IT-41. | Sandbox credentials only. |
| UST support administrator | None: no standing access to notifications. **Source**: NFR-RF-03. | None. |

## Data and classification

| Entity or field (FS name) | Data class | Basis | New or existing | About a person? |
|---|---|---|---|---|
| Teams message: the kind in words and a link to the in-hub list | general | SYS-003 `data_classes`; FS-SOC-05; Q3 | New | No |
| Notification recipient (hub user identifier) | general-personal | DC; F-012 (hub-user list is `general-personal`) | New | Yes; hub users only. SYS-003 lists `general` only: OI-02 |
| Notification entry (record reference, recipient, kind, time, who caused it, Teams allowed yes or no, read or unread) | general-personal as it is tied to one user and names who caused the event | DC; Ruling 3 | New | Yes; the user's own. Included in the find, correct and export procedure (DC-10) and the notice (DC-11) |
| In-hub entry content shown (event kind, record kind, date, sensitivity badge, record link; for a general-sensitivity commitment reminder, its title) | As the record holds it; shown only to a user who may open the record, re-decided at each read | DC-05; SYS-006 `acts_as`; Ruling 2 | Not stored beyond the entry (Key Entities) | Not about a person |
| Sent record (event, recipient, channel, outcome, times) | general-personal | NFR-INT-03; Ruling 6 | New | Yes; no content, never in a log |
| Channel choices per user | general-personal | DC; DC-10 | New | Yes |
| Notification settings (Teams defaults, reminder schedule, escalation contacts per level, wording) | general; escalation contacts are general-personal | NFR-MNT-01 | New | Contacts only |
| Refused recipients | general-personal; counted only, never stored or logged | F-012 FR-007 | Not stored | Yes |
| Teams seed items (types 5, 6, 28) and answer-key entries | general (seeded content, checked item by item); seed access fields general-personal | SYN-SEED-02; SYS-003; P-09 | New | Seeded users only |
| Hidden fields, opinion fields, comments, names, and any record title other than the commitment case above | never in a notification | FS-SOC-05; DC-08; Q3 | - | - |
| (none) | prohibited: government or financial identifiers, health data, personal contact details | DC | Never generated | Never stored |

Each new field is classified and approved before it is added to a contract or mapping (DC-02). (src: DC-01 to DC-11 @ Data Classification and Privacy Standard v2.4.0; SYS-003, SYS-006 @ integration-catalogue.yaml v2.7.0)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-003 Microsoft Teams | CON-04 | Send, as the service for notifications | One content-free message (kind in words, link to the in-hub list) to one hub user | general; the recipient identifier (OI-02) | MVP (catalogue `release: MVP`); in this build simulated only, sandbox by a person, never live. Service use not yet listed (OI-F032-SVC-TEAMS) |
| SYS-003 Teams mock | CON-04 | Pack to seed; connector to mock; scenario engine to mock | Seeded items (types 5, 6, 28) with access fields; sends; `teams.meeting` steps | general; synthetic only | Simulated only; never deployed to a client |
| SYS-001 identity (hub-user list) | CON-01 (built by F-004) | Read by the job | The hub-user list used to check recipients | general-personal | Used, not changed |
| SYS-006 records | CON-08 (built by F-005) | Read, as the listed "commitment reminder read (F-021 FR-016, for F-032), read only, as a two-step read"; and as the viewing user when the list is read | Step 1: commitment id, responsiblePerson, dueDate, dueDateSetOn, status, state, removal, scope, sensitivity, informed relationship, setting `commitment.reminders`, memberships of the users named. Step 2: title, general-sensitivity commitments only | As the records hold them; only the title of a general-sensitivity commitment goes into an in-hub entry, and nothing goes into Teams | Used, not changed |
| SYS-002 Outlook mail | CON-02 | None | Nothing: no email is built (Ruling 1) | - | Not used for notifications (OI-F032-EMAIL) |

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-PERF-08 | Delivery within 5 minutes of the event |
| NFR-INT-13 | Hub users only; nothing sent outside |
| NFR-SEC-A11 | Service identity for work with no user present |
| NFR-INT-03, NFR-AVL-11 | Never lose or double a notification |
| NFR-INT-05, NFR-INT-08 to NFR-INT-11 | Modes; data class and location filter; mocks for the simulated suite |
| NFR-PERF-10 | 50% headroom (measured at F-036) |
| NFR-SEC-D01, NFR-SEC-D07 | Encryption in transit; synthetic data |
| NFR-SEC-L01 | Refused requests are security-logged |
| NFR-ARC-01, NFR-ARC-02 | Data stays in Australia |
| NFR-RF-01, NFR-RF-03, NFR-RF-04 | Notifications join the ring-fencing test pack; administrators have no standing access |
| NFR-MNT-01 | Notification defaults, schedule, contacts and wording as settings |
| NFR-UX-01 to NFR-UX-05 | Accessible header control and profile section; browsers; keyboard |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Notifications in Teams (kind in words only) and in the in-hub list are new surfaces (DC-05). Ring-fencing and residency assessment (D14) before G3; the surfaces join the ring-fencing test pack (FR-041). |
| Scores, ranks, profiles or records opinion about a person | No | No field is scored or ranked, and no opinion is shown; opinion fields never enter a notification (FR-011, DC-08). The compliance owner confirms at G2. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-003 / CON-04 built here: a connector specification (D11), with its mock built first (CF-17). SYS-001 and SYS-006 used, not built. SYS-002 not used (Ruling 1). |
| Needs live use of a system the catalogue marks `not_approved` | No | SYS-003 is `status: baseline`; nothing is set to live. |
| The web app would call a service directly, not through the backend-for-frontend | No | The header list and the profile section go through the backend-for-frontend. |
| Sends anything to a person or system outside the organisation | No | Notifications go to hub users only (FR-009); anything else is refused. |
| Adds an AI behaviour, source or agent | No | No AI writes notification text or seed content: both come from fixed wording by script (FR-013). The Teams mock seeds content types 5, 6 and 28, but the connector reads none of it and the hub offers no read of it (Ruling 5). If the plan uses build-time AI writing (WVR-002), this flag becomes Yes and review E09 applies. |
| Adds a licence, service or usage charge | No | No new licence in simulated mode; the sandbox uses the existing UST simulation tenant with Teams (SIM §4.2). |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing), `REG-002` (Australia only), `REG-003` (privacy by design: notifications about people's records; DC-10, DC-11), `REG-009` (prohibited data never enters). This spec does not decide whether or how they apply; the compliance owner does. |

## Assumptions and proposals

| ID | Type | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| Q1 | Ruling (coordinator, DLG-001) | No email in F-032 (option B). Reverses F-017 Decision Q4. See OI-F032-EMAIL | Product owner; security lead | G2 |
| Q2 | Ruling (coordinator, DLG-001) | Reminders use the listed SYS-006 commitment reminder read; capture summary in-hub only; event-driven entries raised in the causing user's request; the job reads only stored entries | Product owner; security lead | G2 |
| Q3 | Assumption (assumed - pending review), narrowed by Ruling 2 | A Teams message carries no record fact: the kind in words and a link to the in-hub list. The in-hub list applies access at every read | Compliance owner | G2 |
| Q4 | Assumption (assumed - pending review) | Mute Teams per kind; risk escalation fixed on; in-hub list always | Product owner | G2 |
| Q5 | Assumption (assumed - pending review) | Recipients who may not open the record get nothing, and the actor is told a count; primary owner only | Product owner | G2 |
| Q6 | Ruling (coordinator, DLG-001) | Mock seed per SYN §8.4 (types 5, 6, 28); the hub reads none of it; `teams.meeting` intake with a sample scenario | Product owner; test lead | G2 |
| A-01 to A-07 | Assumption | As listed in Assumptions. A-03 follows FS-COM-02 (consulted users are recipients) | Tech lead; product owner; compliance owner | G3 |
| P-01 | Proposal | Read or unread mark, unread count and "mark all read" in the in-hub list; list retention a setting | Product owner | G3 |
| P-02 | Proposal | Screens checked at 1440×900 and 390×844 before G5 | Product owner | G5 |
| P-03 | Proposal | The Teams mock's own request limit is a setting; SIM v1.5 gives no value (**Observed**), so the plan proposes one with its reason | Tech lead | G3 |
| P-04 | Proposal | No notification text or recipient on the mock's status view | Tech lead | G3 |
| P-05 | Proposal | A target location not recorded counts as outside Australia | Architect | G3 |
| P-06 | Proposal | Notification wording is fixed text from approved placeholders, checked on save and audited; no AI writes it | Product owner | G3 |
| P-07 | Proposal (assumed default) | Reminder times: 9:00 am local time for each step, as a setting; first overdue notice the day after the due date, then every 7 days; a changed due date re-plans the steps; a commitment created inside 7 days or already overdue gets only the steps still ahead | Product owner | G2 |
| P-08 | Proposal (assumed default) | Escalation contacts are a setting per level (ELT, Board); setting the flag again to the same level does not notify again; ELT to Board notifies the Board's contacts once; an empty list is recorded and the person who set the flag is told | Product owner; risk owner | G2 |
| P-09 | Proposal | Pack items of types 5 and 6 above `general` are not seeded and are counted, until F-043 open item S1 is settled | Architect (catalogue owner) | G3 |
| OI-01 | Open item for a person | No Teams permission is in the permission register (**Observed**). The security lead adds and approves the least permission for the notification service identity (MS-06, MS-08 resource-specific consent preferred), with its ADR, before the connector is used outside simulated mode. The register is human-owned. | Security lead | Before G3 |
| OI-02 | Open item for a person | SYS-003 says `acts_as: "signed-in user"` and `data_classes: ["general"]`. SIM v1.5 §3.2 (higher authority, A4 rule 1) says CON-04 acts as the service for notifications, and sending needs the recipient's identifier (`general-personal`). The catalogue owner corrects SYS-003. | Architect (catalogue owner) | Before G3 |
| OI-03 | Open item for a person | SYS-003 `residency` holds a placeholder | Architect (catalogue owner) | Before sandbox use |
| OI-04 | Closed by Ruling 5 | SYN §8.4 seeds Teams from content type 5; the mock now seeds it and the hub reads none of it | - | - |
| OI-05 | Open item for a person | Roadmap proposals that name F-032 but are not in its brief: X4 audience preview, access change receipt for movers (F-009 P-03), support-access transparency. Not built here; a person adds them to the brief if wanted | Product owner | Replanning |
| OI-F032-EMAIL | Open item for a person | Notification email to hub users (CON-02 as the service) needs a send permission limited to one sender mailbox, an ADR and security lead approval; decide whether and where to build it. This reverses F-017 Decision Q4 (made by delegation). CON-02 stays read-only and F-017's "sends nothing" tests stay as they are. | Product owner and security lead | Replanning |
| OI-F032-RESTRICTED | Open item for a person | May a content-free Teams prompt be sent for restricted or ring-fenced records? Until decided, they get an in-hub entry only (FR-010; FS-RSK-03 for a restricted risk is met through the in-hub list). Also: which scopes count as ring-fenced (A-07). | Compliance owner | Before G3 |
| OI-F032-SVC-CAPTURE | Open item for a person | List a no-user read for the daily capture summary, or confirm it stays in-hub. | Catalogue owner and security lead | Before G3 |
| OI-F032-SVC-TEAMS | Open item for a person | List the notification job's Teams send as a no-user service use of SYS-003, content per Ruling 2 only. SYS-003 `acts_as` lists only "signed-in user". **The plan gate will not pass while it is open.** | Catalogue owner and security lead | Before the plan gate |
| OI-F032-SECALERT | Open item for a person | Name the carrier for the F-008 security alert message, or change its class and target. Its class is `security`, SYS-003 allows `general` only, and the handling table sends `security` only to the monitoring tool. F-032 does not deliver it. | Security lead | Before F-008's delivery is built |
| OI-F032-R2CARRIERS | Open item for a person | "Post a message", "signal that a meeting ended", "return a transcript" and Teams chat (SIM §5.16): Release 2, no carrier yet. Name one when Release 2 is planned. | Product owner | Replanning |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Commitment, Position, Risk, Stakeholder, Scope, Sensitivity, Responsible person | Glossary holds placeholders only; names taken from FS v1.5 |
| Notification, Channel, Mute, Weekly digest, Escalation contact | Not listed; names taken from FS 6.17, FS-RSK-03, FS §9.3, S20 |
| Hub-user list, Run history, Held-aside item | Not listed; names taken from F-012 |
| Teams mock, Seed, Access plant, Fault fixture, Answer key | Not listed; names taken from SIM v1.5 and SYN v1.3 |
| Notification entry, Sent record | Not listed; named in this spec (Key Entities) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-032 brief, 2026-12-08 | Not a file |
| `specs/032-notifications/review/spec-feedback-1.md` | Spec gate feedback 1 | Not hashed (coordinator ruling) |
| `specs/032-notifications/review/spec-feedback-2.md` | Spec gate feedback 2 | Not hashed (coordinator ruling) |
| `specs/032-notifications/review/spec-feedback-3.md` | Spec gate feedback 3 | Not hashed (coordinator ruling) |
| `specs/032-notifications/reviews/spec-review.md` | Spec review pass 2 (B10) | Not hashed (review) |
| `features.yml` (F-032 entry) | Draft backlog | `3b3e0837f49a` |
| `AGENTS.md` | Unversioned | `477b983e4ed1` |
| `.specify/memory/constitution.md` | 1.4.0 | `b181f3125d7d` |
| `governance/prompts/A1-system-baseline.md` | A1 | `0fd0fc2549fb` |
| `governance/prompts/A4-context-and-source-handling.md` | A4 | `5c45237a61a4` |
| `governance/prompts/A6-output-and-evidence-conventions.md` | A6 | `864787499c68` |
| `governance/harness/guardrails.md` | Unversioned | `f113299caf37` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/design-reference.md` | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 (SYS-003, SYS-006) | `14193be7f1d5` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | Approved 9 Dec 2026 | `c9a8d9e1eefe` |
| `specs/012-background-service-and-scheduled/spec.md` (FR-003 to FR-007 observed only) | F-012 spec | `c5c7fc6d6cfa` |
| `specs/017-outlook-mail-and-calendar/spec.md` (Decision Q4, OI-05 observed only) | F-017 spec | `75e5dc642c22` |
| `specs/010-web-app-shell/spec.md` (FR-009 observed only) | F-010 spec | `f8d8e959c8ae` |
| `specs/014-stakeholder-register-and-organisation/spec.md` (FR-012, FS-NOT-07 carrier observed only) | F-014 spec | `80f19385b670` |
| `specs/021-commitments-and-obligations/spec.md` (FR-014 to FR-016 observed only) | F-021 spec | `d393e45d836a` |
| `specs/023-risk-and-escalation-register/spec.md` (FR-013, FR-014 observed only) | F-023 spec | `48f3da5ac64c` |
| `specs/043-scenario-engine-and-simulation/spec.md` (Q2, A-02, Story 3 observed only) | F-043 spec | `cd55dda472ea` |
| `data/synthetic/seeds/sys-003.json` (observed only) | Pack 2.31.0 | `dc77c7817bd5` |
| `docs/roadmap.md` (F-032 review notes observed only) | Unversioned | `589197dc8912` |
| `prompts/apply-feedback.md` | Unversioned | `9f8c6b47dc2b` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
