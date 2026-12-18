# Feature Specification: Notifications

**Feature Branch**: `sdd/F-032`

**Created**: 2026-12-08

**Status**: Draft, for review at G2

**Input**: User description: "Feature F-032 - Notifications. Create the feature with --number 32 --short-name notifications. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.17, with the Teams connector CON-04 and its mock. Notifications go to hub users only. Includes the seed for each mock in this feature, built by script from the synthetic data pack with each item's scope, sensitivity and who may see it (SYN-SEED-01 to SYN-SEED-06), and the answer-key entry for each connector test (SYN-KEY-06). Out of scope: nothing stated. Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-08. An answer marked **(assumed - pending review)** is the recommended default from `clarifications-pending.md`, applied so the spec can be read whole. It is not a person's decision; the approver confirms or changes it at G2.

## Clarifications

### Session 2026-12-08 (specify, no person available)

Six questions have no answer in an approved source. Each is in `clarifications-pending.md` with options and a recommended default.

- **Q1 — Email channel (open)**: FS 6.17 sends FS-NOT-01 and FS-NOT-04 by "Teams and email". The brief names only the Teams connector (CON-04). Sending email to hub users needs the mail connector (CON-02) to send as the service (SIM v1.5 §3.2). F-017 built CON-02 read-only and said notification mail would come with F-032 (F-017 Decision Q4, OI-05), and `docs/roadmap.md` still asks a person to "decide OI-05". Building it adds a send operation and a new application send permission that the permission register does not hold; leaving it out drops part of FS 6.17. No default is safe, so the question stays open (marker in FR-040). Recommended default for the approver: build it in simulated mode only, with the register entry, ADR and catalogue correction due before any sandbox use.
- **Q2 — Reading record facts with no user present (open; source conflict, A4 rule 4)**: commitment reminders and the daily capture summary run on a schedule with no user present (D18). D19 and NFR-SEC-A11 say such work uses a listed service identity, and D19 names "scheduled notifications to hub users". But the CON-08 records row of SIM v1.5 §3.2 acts only as the signed-in user and is not in the service-identity table, and MS-18 says a service that reads Dataverse never reads with a system identity. F-012 FR-003 refuses a service identity on a connector whose row allows only the signed-in user. This spec does not choose (marker in FR-002). F-012 raised the same shape of conflict for calendar matching as SC-01.
- **Q3 — What a notification may say**: only `general` content: what happened, the kind of record, the date that matters, the record's sensitivity badge and a link. No record title, no person's name and no field text **(assumed - pending review)**. FR-011.
- **Q4 — Muting**: a user may turn each push channel (Teams, email, daily Teams summary) on or off for each kind of notification, except risk escalation, which is on for every channel it uses and cannot be turned off. The in-hub notification list always receives every notification **(assumed - pending review)**. FR-015.
- **Q5 — Recipient and timing details**: a named recipient who is not a hub user, or who may not open the record, gets nothing on any channel. If a person caused the event, that person is told in the hub how many named recipients could not be notified. Otherwise the refusal is counted in the run history. FS-NOT-07 goes to the old and new primary owner only. The daily capture summary goes at 7:00 am local time by default, and only when at least one item is waiting **(assumed - pending review)**. FR-005, FR-006, FR-010.
- **Q6 — Teams seed content**: the Teams seed holds content type 28 (Teams notifications) only. Content types 5 (Teams chat) and 6 (meeting transcript, Release 2) are not seeded in this feature. No operation here reads them, and SYS-003 is approved for `general` data only **(assumed - pending review)**. FR-033, FR-034.

## User Scenarios & Testing

### User Story 1 - The owner hears when a commitment is due, and more people hear when it is overdue (Priority: P1)

A commitment owner needs to be reminded before a promise to a government stakeholder falls due. When it is overdue, the owner and the people recorded as informed need to know, so that no promise is quietly missed.

**Source**: FS-NOT-01, FS-COM-02, FS-COM-03, FS 5.4 ("Commitment reminder: 7 days before, 1 day before, on the day, then weekly while overdue"), FS workflow 8.4 @ Functional Specification v1.5; IT-12, IT-105 @ Integration Simulation Specification v1.5.

**Why this priority**: Reminders are the most frequent notification and the one the pilot success measure for commitments depends on (FS §11, "Commitments: 100% have an owner and a due date"). **Source**: FS-COM-03.

**Independent Test**: In simulated mode, with commitments from the synthetic pack at known offsets from T, advance the simulated clock across each reminder step; observe which hub users receive what, on which channel, and how many times.

**Acceptance Scenarios**:

1. **Given** an open commitment due in 7 days, **When** the reminder time for "7 days before" passes, **Then** its owner receives one "due in 7 days" notification in Teams and in their in-hub list, and nobody else does. The same holds at "1 day before" and "on the day". **Source**: FS-NOT-01, FS 5.4, IT-12.
2. **Given** a commitment past its due date and not Done or Cancelled, **When** the overdue reminder runs, **Then** the owner and every user recorded as informed on it receive one "overdue" notification, and they receive it again once a week while it stays overdue. Users recorded only as consulted receive nothing. **Source**: FS-NOT-01 ("Owner; informed users when overdue"), FS 5.4, FS workflow 8.4. **Assumption** (A-03) for consulted users.
3. **Given** a commitment marked Done or Cancelled, **When** a later reminder step would have fallen due, **Then** no reminder is sent for it. **Source**: FS workflow 8.4 ("A commitment past its due date and not Done shows Overdue and triggers reminders").
4. **Given** the reminder run is retried, restarted or run twice for the same step, **When** it finishes, **Then** each recipient has received that step's notification once on each channel. **Source**: IT-105 ("The notification is received once by the mock"), NFR-INT-03 @ NFR v1.5.
5. **Given** the reminder step's time, **When** the notification is delivered, **Then** it reaches the Teams mock within 5 minutes of that time, and the run history holds both times. **Source**: NFR-PERF-08 @ NFR v1.5; F-012 FR-004 (event time field).
6. **Given** an owner who has the email channel on, **When** a reminder is due, **Then** it is also sent by email, under the outcome of Q1 (FR-040). **Source**: FS-NOT-01 ("Teams and email").

### User Story 2 - The approver and the author hear about each step of a position approval (Priority: P1)

An approver needs to know when a position is waiting for them. The author and the owner need to know when it is approved or returned, so that approved messaging is not held up by people checking the hub for changes.

**Source**: FS-NOT-02, FS-NOT-03, FS-POS-04, FS workflow 8.3 steps 2 and 3 @ FS v1.5; IT-13 @ SIM v1.5.

**Why this priority**: Position approval is a core MVP workflow and IT-13 expects "Approver notified". **Source**: IT-13.

**Independent Test**: Raise the "submitted", "approved" and "returned" events for positions from the pack; observe the recipients and the channel.

**Acceptance Scenarios**:

1. **Given** an author submits a position for approval, **When** the event is raised, **Then** the named approver receives one "position waiting for your approval" notification in Teams and in their in-hub list, within 5 minutes. **Source**: FS-NOT-02, FS workflow 8.3 step 2, NFR-PERF-08.
2. **Given** the approver approves the position, or returns it with a comment, **When** the event is raised, **Then** the author and the position's owner each receive one "approved" or "returned" notification in Teams and in their in-hub list. The return comment is not in the notification; it is read on the record. **Source**: FS-NOT-03, FS workflow 8.3 step 3; FS-SOC-05. **Assumption** (Q3) for leaving out the comment.
3. **Given** the author and the owner are the same person, **When** the position is approved, **Then** that person receives one notification, not two. **Source**: IT-105 ("received once"). **Proposal**.

### User Story 3 - Escalation contacts hear about an escalated risk within 5 minutes, always (Priority: P1)

When a risk owner or the S&E lead escalates a risk to ELT or the Board, the named escalation contacts must hear within 5 minutes. They must not be able to switch this off, so that an escalation is never missed because a channel was muted.

**Source**: FS-NOT-04, FS-RSK-02, FS-RSK-03 ("Notification sent in Teams and email within 5 minutes"), FS workflow 8.5 step 2, FS 6.17 ("Users may mute any channel except risk escalation") @ FS v1.5; IT-14 @ SIM v1.5; NFR-PERF-08 @ NFR v1.5.

**Why this priority**: It is the one notification the FS says cannot be muted, and it carries a 5-minute target. **Source**: FS-RSK-03.

**Independent Test**: Escalate seeded risks; set every channel to muted for an escalation contact; observe what each contact receives and when.

**Acceptance Scenarios**:

1. **Given** a risk escalated to ELT with two named escalation contacts, **When** the flag is set, **Then** each contact receives one "risk escalated" notification in Teams, and in their in-hub list, within 5 minutes of the flag being set. **Source**: FS-RSK-03, FS-NOT-04, IT-14, NFR-PERF-08.
2. **Given** an escalation contact who has turned off every channel they are allowed to turn off, **When** a risk is escalated to them, **Then** they still receive it on every channel FS-NOT-04 names. **Source**: FS 6.17 mute rule. **Assumption** (Q4) for "every channel it uses".
3. **Given** the email channel, **When** a risk is escalated, **Then** email is sent under the outcome of Q1 (FR-040). **Source**: FS-RSK-03 ("Teams and email").
4. **Given** a named escalation contact who may not open the escalated risk (for example, the risk is Ministerial – restricted and the contact is not cleared), **When** it is escalated, **Then** that contact receives nothing on any channel, and the person who set the flag is told in the hub that 1 named contact could not be notified. **Source**: DC-05; FS-SOC-03 (the same rule for mentions). **Assumption** (Q5).

### User Story 4 - Owners hear about an owner change, and users hear each day what is waiting in capture (Priority: P2)

When a stakeholder's primary relationship owner changes, the old and the new owner need to know, so that the handover is not missed. A user with capture items waiting needs one short daily nudge in Teams instead of a message per item.

**Source**: FS-NOT-06, FS-NOT-07, FS-REG-06, BRU-08, FS-CAP-06 @ FS v1.5.

**Why this priority**: Both are MVP notifications, but neither has a time target or a safety role. **Source**: FS 6.17.

**Independent Test**: Change a seeded stakeholder's primary owner; leave capture items waiting for seeded users; run the daily summary.

**Acceptance Scenarios**:

1. **Given** a stakeholder whose primary owner changes from user A to user B, **When** the change is saved, **Then** A and B each receive one "relationship owner changed" notification in Teams and in their in-hub list. A change to a secondary owner sends nothing. **Source**: FS-NOT-07, FS-REG-06, BRU-08. **Assumption** (Q5) for primary only.
2. **Given** a user with 3 capture items waiting, **When** the daily summary time passes, **Then** the user receives one Teams summary that says 3 items are waiting, with a link to the capture inbox, and nothing about the items' content. **Source**: FS-NOT-06 ("Daily Teams summary"). **Assumption** (Q3, Q5).
3. **Given** a user with no capture item waiting, **When** the daily summary time passes, **Then** nothing is sent to that user. **Assumption** (Q5).
4. **Given** the daily summary time setting, **When** it is read, **Then** it is 7:00 am local time by default, and a hub administrator can change it without a code release. **Source**: NFR-MNT-01. **Assumption** (Q5) for the value.

### User Story 5 - Only hub users who may open the record are notified, and the message shows nothing hidden (Priority: P1)

The compliance owner needs certainty that a notification never reaches anyone outside the hub's users, never reaches a hub user who may not open the record, and never carries hidden or sensitive text into Teams or email, where the hub's access rules do not apply.

**Source**: D20, BRU-12, FS-AIG-05, FS-SOC-05, FS-ACC-03 to FS-ACC-05 @ FS v1.5; NFR-INT-13, NFR-RF-01, NFR-RF-04 @ NFR v1.5; IT-127 @ SIM v1.5; DC-05, DC-08 @ Data Classification and Privacy Standard v2.4.0; MS-32 @ M365 guardrails v2.7.0; SYS-003 `data_classes: ["general"]` @ integration-catalogue.yaml v2.7.0.

**Why this priority**: The brief says "Notifications go to hub users only". A notification is a new surface where a record can be seen (DC-05). **Source**: F-032 brief; DC-05.

**Independent Test**: Raise each event with a recipient list that mixes hub users who may open the record, hub users who may not, and an outside address; read what each mock received.

**Acceptance Scenarios**:

1. **Given** a recipient list that holds a hub user and an address that is not a hub user, **When** the notification is sent, **Then** only the hub user receives it. The other is refused and recorded as a count and a reason category. No recipient and no part of the hub-user list appears in the run history or any log. **Source**: D20, NFR-INT-13, MS-32; F-012 FR-007.
2. **Given** a record in the Retail-facing scope and a recipient who has access only to the Network scope, **When** an event on that record names that recipient, **Then** the recipient receives nothing on any channel, including the in-hub list. **Source**: DC-05, FS-ACC-03, NFR-RF-01.
3. **Given** any notification on any channel, **When** its content is read, **Then** it holds only: what happened, the kind of record, the date that matters (if any), the record's sensitivity badge and a link to the record. It holds no record title, no person's name, no hidden field (notes, sentiment, stakeholder views, relationship comment), no opinion field and no comment text. **Source**: FS-SOC-05, FS-ACC-05, DC-08; SYS-003 `data_classes`. **Assumption** (Q3).
4. **Given** a recipient opens the link in a notification, **When** the record opens, **Then** the hub checks their access again at that moment and shows only what the record page allows; if they have lost access since, they see the hub's usual "no access" answer. **Source**: FS-ACC-01 to FS-ACC-05.
5. **Given** a full simulated run of this feature's tests, **When** the Teams mock (and, under Q1, the mail mock) is inspected, **Then** it holds no item addressed to anyone outside the hub's users. **Source**: IT-127, NFR-INT-13, FS-AIG-05.
6. **Given** the ring-fencing test pack after this feature, **When** it is run for seeded users in each placeholder scope, **Then** it includes the notification surfaces (Teams, the in-hub list and, under Q1, email), and it fails if any user is notified about a record they may not open. **Source**: DC-05, NFR-RF-01, NFR-RF-04.
7. **Given** the wording setting for a kind of notification, **When** a hub administrator changes it and the event is raised again, **Then** the new notification uses the new wording, filled only with the content of scenario 3; no other text appears in it. **Proposal** (P-06); **Source**: NFR-MNT-01.

### User Story 6 - Each user sees their notifications in the hub and chooses their channels (Priority: P2)

A hub user needs one place in the hub to see the notifications sent to them, and a way to choose where else they receive them. Then the hub is useful without flooding Teams, and nothing is lost when a channel is off.

**Source**: FS §9.3 (header "notifications"), FS §9.4 S20 Profile ("notification channels"), FS 6.17 mute rule, FS-ADM-01 ("notification defaults") @ FS v1.5; NFR-MNT-01, NFR-UX-01 to NFR-UX-04 @ NFR v1.5; F-010 FR-009 (the header keeps a place for notifications until F-032 builds it).

**Why this priority**: The rules of Stories 1 to 5 work without it, but users need control and a record. **Source**: FS 6.17.

**Independent Test**: Sign in as seeded users, open the header notifications and the profile page, change channels, raise events and observe the result.

**Acceptance Scenarios**:

1. **Given** a signed-in user with notifications, **When** they open the header notifications control, **Then** they see their own notifications, newest first, each with the content of Story 5 scenario 3, an unread mark and a link; the header shows the number of unread ones. **Source**: FS §9.3. **Proposal** (P-01) for unread mark and count.
2. **Given** a user opens a notification or marks all as read, **When** the list is shown again, **Then** those notifications are marked read and the unread number falls to match. **Proposal** (P-01).
3. **Given** user A, **When** A's notification list is requested, **Then** only notifications sent to A are returned; a request for another user's list is refused. **Source**: DC-05.
4. **Given** the profile page, **When** a user opens its notification section, **Then** they can turn Teams, email (under Q1) and the daily Teams summary on or off for each kind of notification, and the choices take effect for the next notification. **Source**: FS S20, FS 6.17, FS-DQ-05 ("users choose channel"). **Assumption** (Q4).
5. **Given** a user who tries to turn off risk escalation on any channel, **When** they save, **Then** the hub does not allow it and says why. **Source**: FS 6.17 ("except risk escalation").
6. **Given** a user who has turned Teams off for commitment reminders, **When** a reminder is due, **Then** nothing is sent to them in Teams, and the reminder still appears in their in-hub list. **Assumption** (Q4).
7. **Given** the channel defaults, **When** a hub administrator changes one in the settings, **Then** it applies to users who have not made their own choice, with no code release. **Source**: NFR-MNT-01, FS-ADM-01 (the admin screen is F-034).
8. **Given** the header notifications control and the profile section, **When** they are shown at 1440×900 and at 390×844 and checked, **Then** they use the design system's shared components and theme, meet WCAG 2.1 AA, have text contrast of at least 4.5:1 (3:1 for large text and interface parts), and never use colour as the only sign of unread or sensitivity. **Source**: NFR-UX-01, NFR-UX-03, NFR-UX-04; design reference (slim top bar with notifications). **Proposal** (P-02) for the two screen sizes.

### User Story 7 - The Teams connector delivers each notification once, as the service, and reports plainly when it cannot (Priority: P1)

The notification service needs a Teams connector that sends a notification to one hub user, acting as the hub's service identity for notifications because no user is present, exactly once. When Teams is busy, slow, down or returns bad data, it reports this plainly, so that no notification is lost or doubled without anyone knowing.

**Source**: CON-04 row and service-identity table @ SIM v1.5 §3.2; D18, D19 @ FS v1.5; NFR-SEC-A11, NFR-INT-03, NFR-AVL-11 @ NFR v1.5; SIM-CON-04, SIM-CON-05, SIM-CON-06, SIM-MCK-05, IT-105 @ SIM v1.5; MS-05, MS-08, MS-09, MS-32 @ M365 guardrails v2.7.0; CF-01, CF-08, CF-10 @ Connector framework standard v2.7.0.

**Why this priority**: Every Teams notification goes through it. **Source**: CON-04.

**Independent Test**: Call the connector against the Teams mock in each fault mode, and read what the mock received and what the caller got.

**Acceptance Scenarios**:

1. **Given** a notification for a hub user, **When** the connector sends it, **Then** the Teams mock receives it once, addressed to that user, sent by the hub's service identity for notifications. **Source**: IT-105; SIM §3.2 ("the service for notifications").
2. **Given** the connector's list of operations, **When** it is read, **Then** it offers only: send a notification to a hub user, a health check, and the list of operations. It offers no way to read chats, channels, meetings or transcripts, to post to a channel, or to message a guest or outside person. **Source**: CON-04 row; MS-32; FS-R2-08 (transcripts are Release 2).
3. **Given** a recipient who is not on the hub-user list, **When** the connector is asked to send to them, **Then** it refuses with "not allowed" and the mock receives nothing. **Source**: MS-32, NFR-INT-13.
4. **Given** the Teams mock in throttled mode (HTTP 429 with a retry time), **When** a notification is sent, **Then** the connector waits at least the retry time before trying again. If a retry succeeds, the mock holds the notification once; if the retries run out, the caller gets "throttled" and is never told it was sent. **Source**: SIM-MCK-05, SIM-M365-02, SIM-CON-05, MS-09.
5. **Given** the Teams mock in slow mode (10-second delay), with the connector's time limit for one attempt shorter than 10 seconds, **When** a notification is sent, **Then** the caller gets "timed out". **Source**: SIM-MCK-05, SIM-CON-05.
6. **Given** the Teams mock in down mode, **When** calls keep failing for the set period, **Then** the connector stops calling it for a while and the caller gets "unavailable". The notification is not lost: the notification job holds it aside and retries it (F-012 FR-005). **Source**: SIM-CON-05, NFR-INT-03, NFR-AVL-11.
7. **Given** the Teams mock in bad-data mode, **When** it answers a send with a malformed reply, **Then** the caller gets "bad data" and the send is not reported as done. **Source**: SIM-MCK-05, SIM-CON-04.
8. **Given** the Teams mock in duplicate mode, or the same notification passed to the connector twice, **When** both reach the mock, **Then** the mock holds it once for that recipient. **Source**: IT-105, SIM-MCK-05, NFR-INT-03.
9. **Given** the connector's health check, **When** it is called with each fault mode on in turn, **Then** it reports the mock's state, and every failure reaches the caller as one of the shared errors (not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate). **Source**: SIM-CON-04, CF-01, CF-08.
10. **Given** a notification sent, **When** the connector's logs and telemetry are read, **Then** they hold the operation, outcome, duration and retry count, and no notification content and no recipient. **Source**: CF-11; DC-08.

### User Story 8 - Develop against a Teams mock seeded from the synthetic data pack (Priority: P1)

A hub feature developer, with no tenant and no internet, needs a Teams mock that behaves like Teams for the operations the hub uses, throttling and retry time included. It holds the notifications the pack says were already sent and applies a copy of the rule "a notification is seen only by its recipient". Then notifications can be built and tested in simulated mode.

**Source**: SIM v1.5 §5.16 Teams row; SIM-MCK-01, SIM-MCK-03 to SIM-MCK-18; SIM-M365-01 to SIM-M365-05; SYN-SEED-01 to SYN-SEED-05, SYN §8 content type 28, SYN §8.4 Teams row @ Synthetic Data Specification v1.3; NFR-INT-09, NFR-INT-10 @ NFR v1.5; CF-14, CF-15, CF-17 to CF-21.

**Why this priority**: The connector cannot be built or proved until the mock exists (CF-17). **Observed**: there is no Teams mock in `mocks/` and no Teams connector in `connectors/` today. `data/synthetic/seeds/sys-003.json` (pack 2.10.0) holds 3 items: one access plant (`PLANT-ACCESS-007`) of class `sensitive`, naming the mock persona `MOCK-TEST-PERSONA`, and two fault fixtures. It holds no Teams notification.

**Independent Test**: Start all mocks with one command and no network; read the Teams mock's seed version, held notifications and access fields; run the access plants; switch each fault mode on; reset and observe the seed state again.

**Acceptance Scenarios**:

1. **Given** a machine with no tenant and no internet access, **When** all mocks are started with one command, **Then** the Teams mock is ready within five minutes, holding the seeded notifications. **Source**: SIM-MCK-14, IT-101.
2. **Given** the Teams mock, **When** it is called for the operations it copies, **Then** it uses the same addresses, field names, paging and error format as the documented Microsoft Teams interface for those operations, so the connector needs no change between simulated and sandbox mode. **Source**: SIM-M365-01, CF-19.
3. **Given** the Teams mock set to throttle, or the calls in a period passing its request-limit setting, **When** the connector calls it, **Then** it answers HTTP 429 with a retry time. **Source**: SIM-M365-02, SIM-MCK-05. **Observed**: SIM v1.5 gives no numeric Teams request limit, so the setting's value is a **Proposal** (P-03), with its reason stated in the mock's description.
4. **Given** the Teams seed, **When** it is inspected, **Then** it was built by script from the synthetic data pack. It records the pack version it was built from and is marked as simulated data. Every item carries its scope, sensitivity, responsible person, who may see it (its recipient) and its recipient. **Source**: SYN-SEED-01, SYN-SEED-02, SYN-SEED-04.
5. **Given** a seed built from a different pack version, **When** the Teams mock starts, **Then** it refuses the seed. **Source**: SYN-SEED-04.
6. **Given** the seed and the pack, **When** they are compared, **Then** every seed item is a content type 28 item in the pack, except the two fault fixtures (one duplicate, one malformed). **Source**: SYN-SEED-05, SYN §9.6 fault fixtures. **Assumption** (Q6) for type 28 only.
7. **Given** seed dates held as offsets from T, **When** the mock starts, **Then** they are re-based to the simulation's current time. **Source**: SYN-SEED-03, SYN-TIM-01.
8. **Given** the Teams seed, **When** it is counted, **Then** it holds at least: one notification for each FS-NOT-01 step (7 days, 1 day, on the day, overdue); one each for FS-NOT-02, FS-NOT-03 approved, FS-NOT-03 returned, FS-NOT-04, FS-NOT-06 and FS-NOT-07; each one matching a commitment, position, risk or stakeholder in the pack; the pack's CON-04 access plants; and its 2 fault fixtures. A test compares these counts and fails if any is short. **Source**: SYN §8 content type 28 ("Reminders, approvals and digests, matching the commitments and positions in the pack"), SYN §9.6. **Assumption** (Q6) for the minimum counts.
9. **Given** the CON-04 access plants, **When** the seeded hub user who is a plant's recipient, and another seeded hub user, each ask the mock for it by every route the connector offers, **Then** the recipient gets it and the other user gets nothing of it. The plants name seeded hub users, not mock personas. **Source**: SYN §9.6 ("Access plants for mocks", 20 across the Microsoft mocks), SIM-MCK-16, CF-21.
10. **Given** every item in the Teams seed, **When** a check compares its data class with the classes SYS-003 may carry, **Then** no item is above `general`. Every item is checked, and the check fails on any exception. The recipient field is checked under OI-02. **Source**: SYS-003 `data_classes`, SIM-MCK-10, NFR-INT-08. **Observed**: `PLANT-ACCESS-007` is `sensitive` today; the generator change in this feature replaces it.
11. **Given** any Teams item in the pack, **When** its real-interface form and its seed form are compared, **Then** both hold the same content and the same expected result, and a test fails if either is missing or they differ; **and** building the Teams seed twice from the same pack configuration and fixed seed gives identical files. **Source**: SIM-DAT-04, SIM-DAT-10; SYN §8.
12. **Given** every notification text in the seed, **When** a check scans it, **Then** it uses only the simulation domains for any address, holds no government, financial or health identifier and no person's name, and carries the "SIMULATED DATA" marker. **Source**: SIM-DAT-01, SIM-DAT-02, SIM-DAT-03, SIM-DAT-09; SYN-SAF-01, SYN-SAF-06, SYN-SAF-09; NFR-SEC-D07.
13. **Given** the mock after changes in a run, **When** it is reset, **Then** it returns to its seed state. **Source**: SIM-MCK-06, CF-15.
14. **Given** the mock, **When** its description is read, **Then** it states its own version, the version of the real interface it copies, every rule it applies (a notification is seen only by its recipient; throttling), and everything the real service does that it leaves out, each with the feature that would add it. Left out: signal that a meeting ended, return a transcript (Release 2, FS-R2-08), give tab sign-in context (F-018, FS-CAP-08), and Teams chat (content type 5). **Source**: SIM-MCK-17, SIM-M365-05; SIM §5.16 Teams row.
15. **Given** a token issued by a real identity service, **When** it is presented to the Teams mock, **Then** the mock refuses it. **Source**: SIM-M365-04, SIM-MCK-18, IT-102, CF-20.
16. **Given** the build's deployment inventory for a client environment, **When** it is checked, **Then** the Teams mock is not in it, and mock code and connector code sit in separate folders. **Source**: SIM-MCK-18, SIM-CON-10, NFR-INT-10.
17. **Given** the Teams mock during a run, **When** its status view is opened, **Then** it shows what the mock has received, with no notification text and no recipient. **Source**: SIM-MCK-07. **Proposal** (P-04).
18. **Given** the pack generator extended by this feature, **When** the seeds are inspected after the change, **Then** the new pack version is the minor increase of the pack version on the base branch when the plan starts (worked example: a base of 2.10.0, as in this checkout, **Observed**, gives 2.11.0). The plan states the base version it started from. Every seed in `data/synthetic/seeds/` (25 files in this checkout, **Observed**) records the new version and was re-derived by script in the same change, and every existing mock's start-up test passes against its re-derived seed. **Source**: SYN-SEED-01, SYN-SEED-04; SIM-MCK-14; the pattern of F-017 Story 4 scenario 22.

### User Story 9 - Know the expected result of every Teams connector test (Priority: P2)

A test author and a reviewer need the answer key to say, for every item seeded into the Teams mock, which backend it is in, who may see it and what each connector test that uses it should observe. Then tests compare against ground truth.

**Source**: SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3.

**Why this priority**: Without the expected result, a send that reaches the wrong person could still pass. **Source**: SYN-KEY-06.

**Independent Test**: For every Teams seed item, look up its answer-key entry and compare it with what each named connector test observed.

**Acceptance Scenarios**:

1. **Given** any item in the Teams seed, **When** its answer-key entry is read, **Then** it names the backend (SYS-003, Teams mock), the recipient, and every connector test that uses it with that test's expected result. **Source**: SYN-KEY-06.
2. **Given** an access plant, **When** its entry is read, **Then** it names the seeded hub user who may see it, one who may not, and the expected outcome for each. **Source**: SYN-KEY-06, SYN §9.6.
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
7. **Given** the connector's written specification, **When** a reviewer reads it, **Then** it states the operations, the permission used (the service identity for notifications, least permission, approved in the permission register before use outside simulated mode), the data classes it may send, its limits, how each Teams error is handled, its modes, and what the simulation cannot prove (real access rules and limits on Teams). **Source**: SIM-CON-02, CF-16, MS-06.
8. **Given** the contract file, **When** the connector's contract tests and the mock run, **Then** both use the same file. A mapping test passes for every field the connector maps, with the mapping in one place, and no Teams data type reaches the connector's caller. **Source**: SIM-CON-03, SIM-CON-07, SIM-MCK-01, CF-02, CF-03.
9. **Given** the connector's own request limiter set to a test-only limit, **When** more calls are made in a period than it allows, **Then** the connector holds back the extra calls and loses none. The 50% headroom against Teams' real limit is measured at F-036. **Source**: NFR-PERF-10, CF-07. **Observed**: SYS-003 holds no request limit.
10. **Given** a connection to the Teams mock or to Teams, **When** it is offered with TLS lower than 1.2 or without encryption, **Then** it is refused. **Source**: NFR-SEC-D01 @ NFR v1.5; SIM-MCK-01.
11. **Given** the Teams target's recorded processing location, **When** the connector is enabled outside simulated mode, **Then** it is enabled only if the location is Australia. **Source**: NFR-ARC-01, NFR-ARC-02, MS-02; SYS-003 `residency`.

### Edge Cases

- A named recipient is not a hub user (an outside address, a guest, a leaver): refused, counted by reason category, never logged by name. **Source**: D20, NFR-INT-13, MS-32.
- A named recipient may not open the record: nothing is sent to them on any channel; the person who caused the event, if any, is told how many could not be notified. **Source**: DC-05; FS-SOC-03. **Assumption** (Q5).
- A recipient loses access after the notification is sent: the link checks access when opened. **Source**: FS-ACC-01 to FS-ACC-05.
- The same event is raised twice, a run is retried, or Teams replies twice: one notification per recipient per channel. **Source**: IT-105, NFR-INT-03.
- Teams is throttled, slow or down: the connector reports "throttled", "timed out" or "unavailable"; the job holds the notification aside and retries it; it is never reported as sent when it was not. **Source**: SIM-CON-05, F-012 FR-005.
- A commitment is closed between scheduling and sending a reminder: no reminder is sent. **Source**: FS workflow 8.4.
- A user mutes every channel: they still get risk escalations on every channel FS-NOT-04 uses, and every notification still reaches their in-hub list. **Source**: FS 6.17. **Assumption** (Q4).
- The author and the owner of a position are the same person: one notification. **Proposal**.
- A field above `general` is passed to the connector: dropped and logged; never reaches Teams. **Source**: NFR-INT-08, CF-09.
- Someone sets the connector to live in a simulation environment: refused. **Source**: IT-42.
- A seed from another pack version: the mock refuses it. **Source**: SYN-SEED-04.
- A Teams seed item lacks scope, sensitivity, responsible person or "who may see it": the seed is not accepted as complete. **Source**: SYN-SEED-02.
- A user has no capture item waiting: no daily summary. **Assumption** (Q5).

## Requirements

### Functional Requirements

**Notification rules (FS 6.17)**

- **FR-001**: **Source** — The hub MUST send these notifications, to these recipients, on these channels, and in every case also to each recipient's in-hub notification list: FS-NOT-01 commitment due soon (owner) or overdue (owner and informed users), Teams and email; FS-NOT-02 position submitted for approval (approver), Teams; FS-NOT-03 position approved or returned (author and owner), Teams; FS-NOT-04 risk escalated (escalation contacts), Teams and email; FS-NOT-06 new capture items waiting (the user), daily Teams summary; FS-NOT-07 relationship owner changed (old and new owner), Teams. FS-NOT-05 (review overdue, steward, weekly digest) is carried by the digest feature F-031. The email channel follows Q1 (FR-040). (src: FS 6.17, FS §9.3 @ Functional Specification v1.5)
- **FR-002**: **Source** — Commitment reminders MUST follow the schedule "7 days before, 1 day before, on the day, then weekly while overdue". Reminders before the due date go to the owner. Overdue reminders go to the owner and every user recorded as informed. No reminder goes for a commitment that is Done or Cancelled. Under which identity the scheduled reminder reads the commitment facts it needs, with no user present, is not settled: [NEEDS CLARIFICATION: Q2 — D19 and NFR-SEC-A11 allow a listed service identity for "scheduled notifications to hub users", but the CON-08 row of SIM v1.5 §3.2 acts only as the signed-in user, MS-18 forbids a system-identity read of Dataverse, and F-012 FR-003 enforces the CON-08 row. Which applies to reading commitments (and capture items, FR-006) for scheduled notifications?] (src: FS 5.4, FS-COM-02, FS-COM-03, FS-NOT-01, FS workflow 8.4 @ FS v1.5; IT-12 @ SIM v1.5; Assumption A-03 for consulted users)
- **FR-003**: **Source** — When a position is submitted, its approver MUST be notified. When it is approved or returned, its author and its owner MUST be notified. A return comment MUST NOT be in the notification. (src: FS-NOT-02, FS-NOT-03, FS-POS-04, FS workflow 8.3 steps 2 and 3 @ FS v1.5; IT-13 @ SIM v1.5; Assumption Q3)
- **FR-004**: **Source** — When a risk's escalation flag is set, each named escalation contact MUST be notified on every channel FS-NOT-04 names, within 5 minutes of the flag being set, whatever their channel choices. (src: FS-NOT-04, FS-RSK-03, FS 6.17 mute rule, FS workflow 8.5 step 2 @ FS v1.5; IT-14 @ SIM v1.5; NFR-PERF-08 @ NFR v1.5)
- **FR-005**: **Source**, with **Assumption** (Q5) for "primary only" — When a stakeholder's primary relationship owner changes, the old and the new primary owner MUST each be notified. A change to a secondary owner MUST send nothing. (src: FS-NOT-07, FS-REG-06, BRU-08 @ FS v1.5)
- **FR-006**: **Source**, with **Assumption** (Q5) for the time and the "only when waiting" rule — Once a day, at a time held as a setting (default 7:00 am local time), each user with at least one capture item waiting MUST receive one Teams summary giving the number waiting and a link to the capture inbox. A user with none waiting MUST receive nothing. Reading the waiting items with no user present follows Q2 (FR-002). (src: FS-NOT-06 @ FS v1.5; NFR-MNT-01 @ NFR v1.5)
- **FR-007**: **Source** — Every notification MUST be delivered within 5 minutes of its event. For a reminder or the daily summary, the event is its scheduled time. Each notification run MUST record the event time and the delivery time in the run history. (src: NFR-PERF-08 @ NFR v1.5; FS-RSK-03 @ FS v1.5; F-012 FR-004)
- **FR-008**: **Source** — Each recipient MUST receive each notification once on each channel, even when the event is raised twice, a run is retried or restarted, or Teams replies twice. A recipient named twice for one event (for example, author and owner) MUST receive one notification. (src: IT-105 @ SIM v1.5; NFR-INT-03, NFR-AVL-11 @ NFR v1.5; F-012 FR-006)

**Recipients and content**

- **FR-009**: **Source** — Notifications MUST go to hub users only, checked against the hub-user list. Any other recipient MUST be refused on every channel and recorded only as a count and a reason category. The hub-user list and a refused recipient MUST NOT enter the run history or any log. Nothing MUST be sent to a person or organisation outside the client. (src: D20, BRU-12, FS-AIG-05 @ FS v1.5; NFR-INT-13 @ NFR v1.5; MS-32; F-012 FR-007; F-032 brief)
- **FR-010**: **Source** — A recipient MUST be notified about a record only if, at the time of sending, they may open that record under the same access rule as every other surface (scope and sensitivity). Otherwise nothing MUST be sent to them on any channel, including the in-hub list. **Assumption** (Q5): if a person caused the event, that person is told in the hub how many named recipients could not be notified; otherwise the count is recorded in the run history. (src: DC-05; FS-ACC-03, FS-ACC-04, FS-SOC-03 @ FS v1.5; NFR-RF-01 @ NFR v1.5)
- **FR-011**: **Source** — A notification on any channel MUST carry only `general` content: what happened, the kind of record, the date that matters (if any), the record's sensitivity badge and a link to the record. It MUST NOT carry a hidden field (notes, sentiment, stakeholder views, relationship comment), an opinion field, a comment, a record title or a person's name. (src: FS-SOC-05, FS-ACC-05 @ FS v1.5; DC-08; SYS-003 `data_classes: ["general"]` @ integration-catalogue.yaml v2.7.0; Assumption Q3 for title and names)
- **FR-012**: **Source** — Opening a notification's link MUST check the user's access at that moment and show only what the record page allows. (src: FS-ACC-01 to FS-ACC-05 @ FS v1.5)
- **FR-013**: **Proposal** — Notification text MUST come from fixed wording held as settings, filled only with the content of FR-011. No AI writes or changes notification text, and the seed's notification text is produced by script from the same wording. (src: FS-SOC-05; manifest decision 1; Proposal P-06)

**In-hub list and channel choices**

- **FR-014**: **Source** — The header MUST offer each signed-in user their own notifications, newest first, with the content of FR-011 and a link. A user MUST NOT be able to see another user's notifications. **Proposal** (P-01): each shows read or unread, the header shows the unread count, and the user can mark one or all as read. How long the list keeps a notification is a setting, whose value the plan proposes for the compliance owner. (src: FS §9.3 @ FS v1.5; DC-05; F-010 FR-009)
- **FR-015**: **Source**, with **Assumption** (Q4) for the choice per kind and the always-on in-hub list — On the profile page, a user MUST be able to turn each push channel (Teams, email under Q1, and the daily Teams summary) on or off for each kind of notification. They MUST NOT be able to turn off risk escalation on any channel it uses. Every notification MUST still reach the in-hub list. (src: FS 6.17 ("Users may mute any channel except risk escalation"), FS §9.4 S20, FS-DQ-05 ("users choose channel") @ FS v1.5)
- **FR-016**: **Source** — Channel defaults for each kind of notification, the daily summary time and the notification wording MUST be held as settings that a hub administrator can change without a code release. The defaults MUST equal the FS 6.17 table. The admin screen for them is F-034. (src: NFR-MNT-01 @ NFR v1.5; FS-ADM-01 @ FS v1.5)
- **FR-017**: **Source** — The header notifications control and the profile notification section MUST use the design system's shared components and theme, meet WCAG 2.1 AA, keep text contrast of at least 4.5:1 (3:1 for large text and interface parts), never use colour as the only sign of unread or sensitivity, and work in Edge, Chrome and Teams desktop and mobile. (src: NFR-UX-01 to NFR-UX-04 @ NFR v1.5; design reference (slim top bar) @ design-reference.md draft 30 Nov 2026; Proposal P-02 for the screen sizes checked)

**Teams connector (CON-04)**

- **FR-018**: **Source** — The Teams connector MUST send a notification to one hub user, acting as the hub's service identity for notifications, with the least permission. No user is present when notifications are sent, and that identity is listed for CON-04 notifications. It MUST NOT send as any user. The permission MUST be approved in the permission register before the connector is used outside simulated mode (OI-01). (src: CON-04 row and service-identity table @ SIM v1.5 §3.2; D19 @ FS v1.5; NFR-SEC-A11 @ NFR v1.5; SIM-CON-06; MS-05, MS-06, MS-08, MS-32)
- **FR-019**: **Source** — The Teams connector MUST offer: send a notification to a hub user, a health check, and the list of its operations. It MUST refuse a recipient not on the hub-user list with "not allowed". It MUST NOT offer any way to read chats, channels, meetings or transcripts, to post to a channel, or to message a guest or outside person. Tab support is F-018 (FS-CAP-08), and transcripts are Release 2 (FS-R2-08). (src: CON-04 row @ SIM v1.5; MS-32; IT-105)
- **FR-020**: **Source** — The connector MUST offer the shared interface and errors (not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate). It MUST set a time limit on each call, retry with growing waits, honour the retry time Teams gives, stop calling a Teams that keeps failing for a set period, and lose no notification. (src: SIM-CON-04, SIM-CON-05 @ SIM v1.5; NFR-INT-03, NFR-AVL-11 @ NFR v1.5; MS-09; CF-01, CF-08, CF-10)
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

- **FR-030**: **Source** — The Teams mock MUST accept a notification for a hub user and hold the notifications sent. It MUST apply a copy of the rule "a notification is seen only by its recipient", and offer the five fault modes: down; slow with a 10-second delay; throttled with HTTP 429 and a retry time; bad data; duplicate. It MUST also offer a request log and reset, a status view without notification text or recipient, a record of every field received, and a version stating which Teams interface version it copies. Its own request limit is a setting with a Proposal value (P-03). (src: SIM §5.16 Teams row; SIM-MCK-01, SIM-MCK-03 to SIM-MCK-07, SIM-MCK-10, SIM-MCK-12, SIM-MCK-15 to SIM-MCK-17 @ SIM v1.5; CF-14, CF-15, CF-21; Proposal P-04 for the status view)
- **FR-031**: **Source** — For the operations it copies, the mock MUST use the same addresses, field names, paging and error format as the documented Teams interface. A throttled reply MUST carry a retry time. It MUST accept only mock tokens. It MUST list what it leaves out (meeting ended, transcript, tab sign-in context, chat), each with the feature that would add it. (src: SIM-M365-01, SIM-M365-02, SIM-M365-04, SIM-M365-05 @ SIM v1.5; CF-19, CF-20)
- **FR-032**: **Source** — The mock MUST start with all other mocks from the one start command, with no tenant and no internet access, ready within five minutes. It MUST never be deployed to a client environment, and mock code MUST stay apart from connector code. (src: SIM-MCK-13, SIM-MCK-14, SIM-MCK-18, SIM-CON-10, IT-101, IT-102 @ SIM v1.5; NFR-INT-09, NFR-INT-10 @ NFR v1.5; CF-17, CF-18)

**Teams seed and answer key**

- **FR-033**: **Source** — The Teams seed MUST be built by script from the synthetic data pack, never by hand. Each item MUST carry its scope, sensitivity, responsible person, who may see it, and its recipient. Dates MUST be offsets from T, re-based when the mock starts. The seed MUST record the pack version, and the mock MUST refuse a seed from another version. The seed MUST hold no item absent from the pack except its two fault fixtures. **Assumption** (Q6): the seed holds content type 28 only. (src: SYN-SEED-01 to SYN-SEED-05, SYN-TIM-01, SYN §8.4 Teams row @ SYN v1.3)
- **FR-034**: **Assumption** (Q6) — The Teams seed MUST hold at least the items of Story 8 scenario 8. Each notification MUST match a commitment, position, risk or stakeholder in the pack. The pack's CON-04 access plants MUST name seeded hub users. A test compares the counts and fails if any is short. (src: SYN §8 content type 28, SYN §9.6 @ SYN v1.3)
- **FR-035**: **Source** — Every Teams seed item MUST be at or below `general`, every item checked; the check MUST fail on any exception. (src: SYS-003 `data_classes` @ integration-catalogue.yaml v2.7.0; SIM-MCK-10 @ SIM v1.5; NFR-INT-08 @ NFR v1.5)
- **FR-036**: **Source** — Each Teams item MUST hold the same content and expected result in its real-interface form and its seed form. The same pack configuration and fixed seed MUST rebuild an identical Teams seed. (src: SIM-DAT-04, SIM-DAT-10 @ SIM v1.5; SYN §8 @ SYN v1.3)
- **FR-037**: **Source** — Every Teams seed item MUST carry the "SIMULATED DATA" marker. It MUST use only the simulation domains for any address, and hold no government, financial or health identifier and no person's name. (src: SIM-DAT-01, SIM-DAT-02, SIM-DAT-03, SIM-DAT-09 @ SIM v1.5; SYN-SAF-01, SYN-SAF-06, SYN-SAF-09 @ SYN v1.3; NFR-SEC-D07 @ NFR v1.5)
- **FR-038**: **Source** — The pack version MUST be raised by one minor step from the base branch's version when the plan starts. Every seed in `data/synthetic/seeds/` MUST be re-derived by script in the same change and record the new version, and every existing mock MUST start from its re-derived seed. (src: SYN-SEED-01, SYN-SEED-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5)
- **FR-039**: **Source** — For each Teams seed item, the answer key MUST record the backend it is seeded into (SYS-003), its recipient, and the expected result of each connector test that uses it. For an access plant, it MUST record who may and who may not see it. For a fault fixture, it MUST record the expected error. The answer key MUST NOT be loaded into the hub or any mock. (src: SYN-KEY-04, SYN-KEY-06, SYN §9.6 @ SYN v1.3)

**Email channel (Q1)**

- **FR-040**: **Source** — Where FS 6.17 names email (FS-NOT-01, FS-NOT-04), the notification MUST also go by email to the hub user's work mailbox, under every rule of FR-008 to FR-011 and FR-015. How it is sent is open: [NEEDS CLARIFICATION: Q1 — Does F-032 add a "send notification mail to a hub user" operation to the mail connector CON-02 and the mail mock, acting as the service as SIM v1.5 §3.2 says (needing a new application send permission in the register, an ADR, and a correction of SYS-002 `acts_as`), or is the email channel left to a change request, with FS-NOT-01 and FS-NOT-04 sent by Teams and the in-hub list only?] (src: FS-NOT-01, FS-NOT-04, FS-RSK-03, D19 @ FS v1.5; CON-02 row and service-identity table @ SIM v1.5 §3.2; IT-12, IT-14 @ SIM v1.5; F-017 Decision Q4 and OI-05)

**Ring-fencing**

- **FR-041**: **Source** — The ring-fencing test pack MUST include the notification surfaces (Teams, the in-hub list and, under Q1, email) for seeded users in each placeholder scope, and MUST fail if any user is notified about a record they may not open. (src: DC-05; NFR-RF-01, NFR-RF-04 @ NFR v1.5)

### Non-Functional Requirements

- **NFR-001**: **Source** — Notifications MUST be delivered within 5 minutes of the event, shown by the background service run history. (src: NFR-PERF-08 @ Non-Functional Specification v1.5) In this feature it is measured with a few single deliveries per kind. Load and repeated-load runs belong to the end-to-end pass before F-036 under waiver WVR-PERF-01, where that waiver is in force (**Assumption** A-06).
- **NFR-002**: **Source** — Data MUST be encrypted in transit (TLS 1.2 or higher) between the custom services and Teams or its mock. (src: NFR-SEC-D01 @ NFR v1.5)
- **NFR-003**: **Source** — The feature's simulated test suite MUST build and pass with no tenant and no external system. (src: NFR-INT-09 @ NFR v1.5; MS-30)
- **NFR-004**: **Source** — Teams data MUST stay in the client's tenant in Australia; SYS-003's recorded location MUST be Australia before the connector is enabled outside simulated mode. (src: NFR-ARC-01, NFR-ARC-02 @ NFR v1.5; MS-02; SYS-003 `residency`)
- **NFR-005**: **Source** — The connector MUST stay within Teams' request limits with 50% headroom at peak, measured at F-036 (FR-028). (src: NFR-PERF-10 @ NFR v1.5)

### Key Entities

Names follow the baseline because the glossary holds placeholders only (see Terms used).

- **Notification event**: something that happened to a record (commitment step due or overdue, position submitted, approved or returned, risk escalated, primary owner changed, capture items waiting) with its kind, the record's reference, scope and sensitivity, the time it happened and the person who caused it, if any. **Source**: FS 6.17.
- **Notification**: what one recipient receives for one event: the `general` content of FR-011, the channels used, the time sent and read or unread. **Source**: FS 6.17, FS §9.3; **Assumption** Q3.
- **Channel choice**: a user's on or off choice for each push channel per kind of notification, with risk escalation fixed on. **Source**: FS 6.17, S20; **Assumption** Q4.
- **Notification settings**: channel defaults, the daily summary time, the reminder schedule and the wording. **Source**: FS 5.4, NFR-MNT-01.
- **Hub-user list**: the list recipients are checked against (from F-012 and F-004). **Source**: D20; F-012.
- **Teams seed**: the pack-derived notifications held by the Teams mock, with pack version and access fields. **Source**: SYN-SEED-01 to SYN-SEED-05.
- **Answer-key entry for a connector test**: for a Teams seed item, the backend, the recipient and the expected result of each connector test. **Source**: SYN-KEY-06.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For each FS-NOT event this feature sends (01, 02, 03, 04, 06, 07), 100% of entitled recipients receive exactly 1 notification per channel, and 0 others receive anything. (src: FS 6.17; IT-12, IT-13, IT-14, IT-105)
- **SC-002**: For a commitment from the pack, reminders arrive at exactly the 4 steps of FS 5.4 (7 days, 1 day, on the day, then weekly while overdue), and 0 arrive after it is Done or Cancelled. (src: FS 5.4; IT-12)
- **SC-003**: In single measured deliveries of each kind, 100% are delivered within 5 minutes of the event, read from the run history. (src: NFR-PERF-08; FS-RSK-03)
- **SC-004**: 0 notifications reach anyone who is not a hub user, and 0 reach a hub user who may not open the record, across the ring-fencing test pack and every seeded user. (src: D20; NFR-INT-13; DC-05; IT-127)
- **SC-005**: 0 notifications on any channel or in any log hold a hidden field, an opinion field, a comment, a record title or a person's name. (src: FS-SOC-05; DC-08; Q3)
- **SC-006**: 100% of attempts to turn off risk escalation on any channel are refused; 100% of muted notifications still appear in the in-hub list. (src: FS 6.17; Q4)
- **SC-007**: In throttled, slow, down, bad-data and duplicate modes, 100% of sends either reach the Teams mock once or return the shared error, and 0 are reported as sent when they were not. (src: SIM-CON-05; IT-105; NFR-INT-03)
- **SC-008**: 100% of Teams seed items carry scope, sensitivity, responsible person, who may see it and recipient, name the pack version, and are at or below `general`. The seed holds at least the Story 8 scenario 8 counts. (src: SYN-SEED-02, SYN-SEED-04, SYN-SEED-05; SYS-003)
- **SC-009**: 100% of Teams seed items have an answer-key entry naming the backend, the recipient and the expected result of each connector test. (src: SYN-KEY-06)
- **SC-010**: For 100% of the pack's CON-04 access plants, the recipient reads the plant and the other named seeded user receives nothing of it. (src: SYN §9.6; SIM-MCK-16)
- **SC-011**: All mocks, including the Teams mock, start with one command, with no tenant and no internet, ready within five minutes. After the change, 100% of seeds record the new pack version. (src: SIM-MCK-14; IT-101; SYN-SEED-04)
- **SC-012**: In a simulation environment, 100% of attempts to set the connector to live are refused; 100% of attempts to enable it with a target outside Australia or not recorded are refused; in the data-class filter test, 0 fields above `general` reach the mock (the recipient identifier under OI-02). (src: IT-42; IT-48; IT-49)

## Assumptions

- **A-01 — Reuse of earlier features**: The background service, run history, held-aside items and hub-user list check come from F-012. The connector and mock frameworks, mock tokens and seed loader come from F-002. The pack generator and answer key come from F-003, the service sign-in from F-004, the access model from F-006, the web shell's header place from F-010, and the stakeholder owner change from F-014. The events for commitments (F-021), positions (F-022), risks (F-023) and capture items (F-018) are raised by those features when they are built. Until then, F-032's tests raise them from the synthetic pack and the scenario engine (F-043). **Assumption** (no source decides how F-032 meets features not yet built).
- **A-02 — Local time**: "Local time" for reminders and the daily summary is the hub's configured time zone setting. **Assumption**.
- **A-03 — Consulted users**: FS-COM-02 says consulted and informed users "receive the notifications set in 6.16". 6.16 is the data quality section, and the 6.17 table names only informed users (FS-NOT-01). Consulted users therefore receive no commitment notification. **Assumption** (most restrictive reading; the reference is read as 6.17).
- **A-04 — Scopes in the seed**: Until compliance supplies the ring-fencing rules (FS O3), items carry the placeholder scopes (Network 85%, Retail-facing 15%, SYN §9.3). **Assumption**.
- **A-05 — Teams is not ring-fenced by the hub**: once a notification is in Teams, the hub's access rules no longer apply to it; that is why its content is `general` only (FR-011). **Assumption**.
- **A-06 — Speed checks**: The 5-minute target is checked with a few single deliveries per kind in this feature. Long-running speed and load runs belong to the end-to-end pass before F-036 (WVR-PERF-01, drafted for the product owner). **Assumption**; if that waiver is not recorded, the plan says how NFR-PERF-08 is measured in full.

## Scope coverage (governed-sdd)

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope or partial items |
|---|---|---|---|---|
| FS-NOT-01 | FS v1.5 | Partial | FR-001, FR-002, FR-007, FR-008; Story 1 scenarios 1 to 5 | Teams and in-hub covered; email channel open (Q1, FR-040; Story 1 scenario 6); record read with no user present open (Q2) |
| FS-NOT-02 | FS v1.5 | Covered | FR-001, FR-003; Story 2 scenario 1 | The submit action is F-022 |
| FS-NOT-03 | FS v1.5 | Covered | FR-001, FR-003; Story 2 scenarios 2, 3 | The approve and return actions are F-022 |
| FS-NOT-04 | FS v1.5 | Partial | FR-001, FR-004; Story 3 scenarios 1, 2, 4 | Email channel open (Q1, FR-040; Story 3 scenario 3) |
| FS-NOT-05 | FS v1.5 | Out of scope | - | Weekly digest content and sending: F-031 (FS-DQ-05) |
| FS-NOT-06 | FS v1.5 | Partial | FR-001, FR-006; Story 4 scenarios 2 to 4 | Capture items are F-018; reading them with no user present open (Q2) |
| FS-NOT-07 | FS v1.5 | Covered | FR-001, FR-005; Story 4 scenario 1 | Primary owner only (Q5) |
| FS 6.17 mute rule ("Users may mute any channel except risk escalation") | FS v1.5 | Covered | FR-004, FR-015; Story 3 scenario 2; Story 6 scenarios 4 to 6 | Q4 |
| FS 5.4 row "Commitment reminder" | FS v1.5 | Covered | FR-002, FR-016; Story 1 scenarios 1 to 3 | Q2 open for the read identity |
| FS-COM-02 (notifications to consulted and informed) | FS v1.5 | Partial | FR-002; Story 1 scenario 2 | Informed covered; consulted receive none (A-03); recording RACI is F-021 |
| FS-COM-03 (reminders) | FS v1.5 | Partial | FR-002; Story 1 | Sending covered; "overdue items show red in all views" is F-021 |
| FS workflow 8.3 steps 2, 3 (notification part) | FS v1.5 | Covered | FR-003; Story 2 | Status and versions are F-022 |
| FS workflow 8.4 (reminders part) | FS v1.5 | Covered | FR-002; Story 1 scenario 3 | Lifecycle is F-021 |
| FS workflow 8.5 step 2 | FS v1.5 | Covered | FR-004; Story 3 scenario 1 | Flag and dashboard are F-023 and F-027 |
| FS-RSK-03 | FS v1.5 | Partial | FR-004, FR-007; Story 3 scenario 1 | Email part open (Q1) |
| FS-REG-06 (owner change notice) | FS v1.5 | Covered | FR-005; Story 4 scenario 1 | Owner assignment built by F-014 |
| FS-SOC-03 | FS v1.5 | Out of scope | FR-010 uses its rule by analogy | Mentions are F-035 |
| FS-SOC-05 (notification text) | FS v1.5 | Covered | FR-011; Story 5 scenario 3 | Feed and mention parts are F-035 |
| FS-ACC-01 to FS-ACC-05 | FS v1.5 | Covered (notification surface) | FR-010, FR-012; Story 5 scenarios 2, 4 | Built by F-006; applied here |
| FS §9.3 header "notifications" | FS v1.5 | Covered | FR-014; Story 6 scenarios 1 to 3 | F-010 kept its place |
| FS §9.4 S20 "notification channels" | FS v1.5 | Covered | FR-015; Story 6 scenarios 4 to 6 | Digest day is F-031; calendar opt-in is F-018 |
| FS-DQ-05 ("users choose channel") | FS v1.5 | Partial | FR-015; Story 6 scenario 4 | Channel choice covered; the digest is F-031 |
| FS-ADM-01 (notification defaults) | FS v1.5 | Partial | FR-016; Story 6 scenario 7 | Held as settings here; the admin screen is F-034 |
| D18 | FS v1.5 | Partial | FR-002, FR-006, FR-007; Story 1 scenario 5; Story 4 scenario 2 | Reminders and notifications run in the background service; the read identity is open (Q2) |
| D19 | FS v1.5 | Partial | FR-018; Story 7 scenario 1 | Service identity for Teams notifications covered; for record reads open (Q2); for email open (Q1) |
| D20, BRU-12, FS-AIG-05 | FS v1.5 | Covered | FR-009; Story 5 scenarios 1, 5 | - |
| D12 | FS v1.5 | Covered | FR-011, FR-021; Story 5 scenario 3; Story 7 scenario 10 | The in-hub list holds the event kind, a reference and dates, not record content (A-05) |
| CON-04 (sends notifications to hub users) | SIM v1.5 §3.2 | Covered | FR-018 to FR-029; Story 7; Story 10 | - |
| CON-04 (supports the hub as a Teams tab) | SIM v1.5 §3.2 | Out of scope | - | F-018 (FS-CAP-08; Teams single sign-on named in its brief) |
| CON-04 (reads meeting transcripts in Release 2) | SIM v1.5 §3.2 | Out of scope | - | Release 2 (FS-R2-08); not brought forward by manifest decision 2 |
| CON-02 (sends notification mail to hub users) | SIM v1.5 §3.2 | Open | FR-040 | Q1 |
| SIM §3.2 service-identity row "CON-02 Outlook mail, CON-04 Teams (notifications only)" | SIM v1.5 | Partial | FR-018; Story 7 scenario 1 | CON-04 covered; CON-02 open (Q1) |
| SYS-003 | integration-catalogue v2.7.0 | Partial | FR-018, FR-025, FR-026, FR-035; Story 7 scenario 1; Story 8 scenario 10; Story 10 scenarios 3, 6 | `acts_as` lacks the service for notifications, the recipient identifier class, and the `residency` placeholder (OI-02, OI-03) |
| SIM §5.16 Teams row | SIM v1.5 | Partial | FR-030, FR-031; Story 8 scenario 14 | "Accept a notification" covered; post message, meeting ended, transcript and tab context left out with carriers |
| SIM-CON-01 to SIM-CON-08, SIM-CON-10 | SIM v1.5 | Covered | FR-018 to FR-029, FR-032; Story 7; Story 10 | Frameworks from F-002 |
| SIM-CON-09 | SIM v1.5 | Out of scope | - | Certification at a client (NFR-INT-12) |
| SIM-MCK-01, SIM-MCK-03 to SIM-MCK-18 | SIM v1.5 | Covered | FR-030 to FR-032; Story 8; Story 10 | - |
| SIM-MCK-02 | SIM v1.5 | Out of scope | - | Shared mock host is F-011 |
| SIM-M365-01, 02, 04, 05 | SIM v1.5 | Covered | FR-031; Story 8 scenarios 2, 3, 14, 15 | - |
| SIM-M365-03 | SIM v1.5 | Not applicable | - | The connector uses no Teams change notification |
| SIM-M365-06 | SIM v1.5 | Covered | FR-029; Story 10 scenario 4 | Sandbox run by a person |
| SIM-DAT-01, 02, 03, 04, 09, 10 | SIM v1.5 | Covered | FR-036, FR-037; Story 8 scenarios 11, 12 | - |
| SIM-DAT-06, SIM-DAT-07 | SIM v1.5 | Not applicable | - | Teams notifications carry fixed wording only (FR-013), so no canary or injection trap is placed in them |
| IT-12 | SIM v1.5 | Partial | FR-002; Story 1 | Teams and in-hub; mail part open (Q1); commitments are F-021 |
| IT-13 | SIM v1.5 | Partial | FR-003; Story 2 scenario 1 | "Approver notified" here; version lock and "author cannot approve" are F-022 |
| IT-14 | SIM v1.5 | Partial | FR-004; Story 3 | Teams within 5 minutes here; mail open (Q1); dashboard is F-023 and F-027 |
| IT-20 | SIM v1.5 | Out of scope | - | Weekly digest: F-031 |
| IT-54, IT-55 | SIM v1.5 | Out of scope | - | Release 2 (FS-R2-08) |
| IT-105 | SIM v1.5 | Covered | FR-008, FR-018; Story 7 scenarios 1, 8 | - |
| IT-127 | SIM v1.5 | Partial | FR-009; Story 5 scenario 5 | For this feature's tests; the full run is F-036 |
| IT-40 to IT-42, IT-47 to IT-49 | SIM v1.5 | Covered | FR-024 to FR-027, FR-029; Story 10 | - |
| IT-43 to IT-46 | SIM v1.5 | Out of scope | - | No direct call from the web app to Teams |
| IT-101, IT-102 | SIM v1.5 | Covered | FR-032; Story 8 scenarios 1, 15 | - |
| SYN-SEED-01 to SYN-SEED-05 | SYN v1.3 | Covered | FR-033 to FR-035, FR-038; Story 8 scenarios 4 to 10, 18 | - |
| SYN-SEED-06 | SYN v1.3 | Out of scope | - | The assistant mock's seed is F-019 |
| SYN §8 content type 28; §8.4 Teams row (type 28) | SYN v1.3 | Covered | FR-033, FR-034; Story 8 scenarios 6, 8 | - |
| SYN §8.4 Teams row (types 5 and 6) | SYN v1.3 | Out of scope | - | Q6: no operation here reads them and SYS-003 carries `general` only. Type 6 is Release 2 (FS-R2-08). Type 5 has no reading requirement today; OI-04 asks the product owner to name its carrier |
| SYN §9.6 (access plants, fault fixtures) | SYN v1.3 | Covered | FR-034; Story 8 scenarios 8, 9 | Canaries and traps: not applicable (fixed wording) |
| SYN-TIM-01 | SYN v1.3 | Covered | FR-033; Story 8 scenario 7 | - |
| SYN-KEY-04, SYN-KEY-06 | SYN v1.3 | Covered | FR-039; Story 9 | - |
| SYN-SAF-01, 06, 09 | SYN v1.3 | Covered | FR-037; Story 8 scenario 12 | No names in Teams items |
| NFR-PERF-08 | NFR v1.5 | Covered | FR-007, NFR-001; Story 1 scenario 5; Story 3 scenario 1 | Load runs at the end-to-end pass (A-06) |
| NFR-INT-13 | NFR v1.5 | Covered | FR-009; Story 5 scenarios 1, 5 | - |
| NFR-SEC-A11 | NFR v1.5 | Partial | FR-018; Story 7 scenario 1 | Teams covered; record reads open (Q2) |
| NFR-INT-03, NFR-AVL-11 | NFR v1.5 | Covered | FR-008, FR-020; Story 7 scenarios 4 to 8 | Hold-aside from F-012 |
| NFR-INT-05, 08, 09, 10, 11 | NFR v1.5 | Covered | FR-024 to FR-026, FR-032; NFR-003; Story 10 | - |
| NFR-INT-12 | NFR v1.5 | Out of scope | - | Certification at a client |
| NFR-PERF-10 | NFR v1.5 | Partial | FR-028, NFR-005; Story 10 scenario 9 | Headroom at F-036 |
| NFR-SEC-D01, NFR-SEC-D07, NFR-ARC-01, NFR-ARC-02 | NFR v1.5 | Covered | NFR-002, NFR-004, FR-037; Story 10 scenarios 10, 11; Story 8 scenario 12 | Residency placeholder (OI-03) |
| NFR-RF-01, NFR-RF-04 | NFR v1.5 | Covered (notification surfaces) | FR-041; Story 5 scenario 6 | - |
| NFR-MNT-01 | NFR v1.5 | Partial | FR-013, FR-016; Story 4 scenario 4; Story 5 scenario 7; Story 6 scenario 7 | Notification defaults here; other settings in their features |
| NFR-UX-01 to NFR-UX-04 | NFR v1.5 | Covered (these screens) | FR-017; Story 6 scenario 8 | - |
| MS-05, MS-06, MS-08, MS-32 | M365 guardrails v2.7.0 | Covered | FR-009, FR-018, FR-019; Story 7 scenarios 1 to 3 | MS-06 approval is OI-01 |
| MS-09, MS-31 | M365 guardrails v2.7.0 | Covered | FR-020, FR-030; Story 7 scenario 4 | - |
| MS-18 | M365 guardrails v2.7.0 | Open | FR-002 | Q2 |
| MS-30 | M365 guardrails v2.7.0 | Covered | NFR-003; Story 8 scenario 1 | - |
| CF-01, CF-08, CF-10 | Connector framework v2.7.0 | Covered | FR-020; Story 7 scenarios 4 to 9 | - |
| CF-02, CF-03 | Connector framework v2.7.0 | Covered | FR-023; Story 10 scenario 8 | - |
| CF-04, CF-11 | Connector framework v2.7.0 | Covered | FR-021; Story 7 scenario 10 | - |
| CF-05 | Connector framework v2.7.0 | Covered | FR-024; Story 10 scenario 1 | - |
| CF-06 | Connector framework v2.7.0 | Not applicable | - | No user-driven call; notifications are sent by the service (SIM §3.2) |
| CF-07 | Connector framework v2.7.0 | Partial | FR-028; Story 10 scenario 9 | Headroom at F-036 |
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
| Commitment owner; informed user | Receive commitment reminders. **Source**: FS-NOT-01. | Only commitments they may open. |
| Position approver, author and owner | Receive approval steps. **Source**: FS-NOT-02, FS-NOT-03. | Only positions they may open. |
| Escalation contact | Receives risk escalations, cannot mute them. **Source**: FS-NOT-04. | Only risks they may open (Q5). |
| Old and new relationship owner | Receive owner-change notices. **Source**: FS-NOT-07. | Only stakeholders they may open. |
| Hub user | Reads their own in-hub list; chooses channels. **Source**: FS §9.3, S20. | Their own notifications only. |
| Hub administrator | Changes notification defaults (screen in F-034). **Source**: FS-ADM-01, NFR-MNT-01. | Settings only; no access to others' notifications. |
| Notification job (background service, service identity for notifications) | Applies the rules and sends through CON-04 (and CON-02 under Q1). **Source**: D18, D19, SIM §3.2. | Least permission; reading record facts with no user present is open (Q2). |
| Hub feature developer; test author; reviewer | Build against the mock; use the answer key. **Source**: CF-17, SYN-KEY-04. | Synthetic data only. |
| Person running the sandbox suite | Switches the connector to sandbox. **Source**: IT-40, IT-41. | Sandbox credentials only. |
| UST support administrator | None: no standing access to notifications. **Source**: NFR-RF-03. | None. |

## Data and classification

| Entity or field (FS name) | Data class | Basis | New or existing | About a person? |
|---|---|---|---|---|
| Notification content: event kind, record kind, date, sensitivity badge, link | general | SYS-003 `data_classes`; FS-SOC-05; Q3 | New | No |
| Notification recipient (hub user identifier) | general-personal | DC; F-012 (hub-user list is `general-personal`) | New | Yes; hub users only. SYS-003 lists `general` only: OI-02 |
| In-hub notification list entry (content above, read or unread, times) | general content; general-personal as it is tied to one user | DC; Proposal | New | Yes; the user's own |
| Channel choices per user | general-personal | DC; Proposal | New | Yes |
| Notification settings (defaults, summary time, wording, reminder schedule) | general | NFR-MNT-01 | New | No |
| Refused recipients | general-personal; counted only, never stored or logged | F-012 FR-007 | Not stored | Yes |
| Teams seed items and answer-key entries | general (content); seed access fields general-personal | SYN-SEED-02; SYS-003 | New | Seeded users only |
| Hidden fields, opinion fields, record titles, names | never in a notification | FS-SOC-05; DC-08; Q3 | - | - |
| (none) | prohibited: government or financial identifiers, health data, personal contact details | DC | Never generated | Never stored |

Each new field is classified and approved before it is added to a contract or mapping (DC-02). (src: DC-01 to DC-08 @ Data Classification and Privacy Standard v2.4.0; SYS-003 @ integration-catalogue.yaml v2.7.0)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-003 Microsoft Teams | CON-04 | Send, as the service for notifications | One notification to one hub user | general; the recipient identifier (OI-02) | MVP (catalogue `release: MVP`); in this build simulated only, sandbox by a person, never live |
| SYS-003 Teams mock | CON-04 | Pack to seed; connector to mock | Seeded notifications with access fields; sends | general; synthetic only | Simulated only; never deployed to a client |
| SYS-002 Outlook mail (and mail mock) | CON-02 | Send, as the service, under Q1 only | One notification email to one hub user | general; recipient address (Q1) | Open (Q1) |
| SYS-001 identity (hub-user list) | CON-01 (built by F-004) | Read by the job | The hub-user list used to check recipients | general-personal | Used, not changed |
| SYS-006 records | CON-08 (built by F-005) | Read | Commitment, position, risk, stakeholder and capture facts needed to decide recipients | As the records hold them; only `general` content leaves in a notification | Used; identity for scheduled reads open (Q2) |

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
| NFR-ARC-01, NFR-ARC-02 | Data stays in Australia |
| NFR-RF-01, NFR-RF-04 | Notifications join the ring-fencing test pack |
| NFR-MNT-01 | Notification defaults as settings |
| NFR-UX-01 to NFR-UX-04 | Accessible header control and profile section |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Notifications in Teams, in the in-hub list and (under Q1) by email are new surfaces (DC-05). Ring-fencing and residency assessment (D14) before G3; the surfaces join the ring-fencing test pack (FR-041). |
| Scores, ranks, profiles or records opinion about a person | No | No field is scored or ranked, and no opinion is shown; opinion fields never enter a notification (FR-011, DC-08). The compliance owner confirms at G2. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-003 / CON-04 built here: a connector specification (D11), with its mock built first (CF-17). SYS-002 / CON-02 send under Q1. SYS-001 and SYS-006 used, not built. |
| Needs live use of a system the catalogue marks `not_approved` | No | SYS-003 is `status: baseline`; nothing is set to live. |
| The web app would call a service directly, not through the backend-for-frontend | No | The header list and the profile section go through the backend-for-frontend. |
| Sends anything to a person or system outside the organisation | No | Notifications go to hub users only (FR-009); anything else is refused. |
| Adds an AI behaviour, source or agent | No | No AI writes notification text or seed content: both come from fixed wording by script (FR-013). If the plan uses build-time AI writing (WVR-002), this flag becomes Yes and review E09 applies. |
| Adds a licence, service or usage charge | No | No new licence in simulated mode; the sandbox uses the existing UST simulation tenant with Teams (SIM §4.2). |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing), `REG-002` (Australia only), `REG-003` (privacy by design: notifications about people's records), `REG-009` (prohibited data never enters). This spec does not decide whether or how they apply; the compliance owner does. |

## Assumptions and proposals

| ID | Type | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| Q1 | Open question | Email channel: build CON-02 send (simulated only), or leave email to a change request. Recommended: build in simulated mode | Product owner; security lead | G2 |
| Q2 | Open question (source conflict) | Identity for reading record facts with no user present for scheduled notifications | Product owner; security lead | G2 |
| Q3 | Assumption (assumed - pending review) | Notification content is `general` only: no titles, names, comments or hidden fields | Compliance owner | G2 |
| Q4 | Assumption (assumed - pending review) | Mute per push channel per kind; risk escalation fixed on; in-hub list always | Product owner | G2 |
| Q5 | Assumption (assumed - pending review) | Recipients who may not open the record get nothing, and the actor is told a count; primary owner only; daily summary at 7:00 am when items wait | Product owner | G2 |
| Q6 | Assumption (assumed - pending review) | Teams seed holds content type 28 only, with the minimum counts of Story 8 scenario 8 | Product owner; test lead | G2 |
| A-01 to A-06 | Assumption | As listed in Assumptions | Tech lead; product owner; compliance owner | G3 |
| P-01 | Proposal | Read or unread mark, unread count and "mark all read" in the in-hub list; list retention a setting | Product owner | G3 |
| P-02 | Proposal | Screens checked at 1440×900 and 390×844 before G5 | Product owner | G5 |
| P-03 | Proposal | The Teams mock's own request limit is a setting; SIM v1.5 gives no value (**Observed**), so the plan proposes one with its reason | Tech lead | G3 |
| P-04 | Proposal | No notification text or recipient on the mock's status view | Tech lead | G3 |
| P-05 | Proposal | A target location not recorded counts as outside Australia | Architect | G3 |
| P-06 | Proposal | Notification wording is fixed and held as settings; no AI writes it | Product owner | G3 |
| OI-01 | Open item for a person | No Teams permission is in the permission register (**Observed**). The security lead adds and approves the least permission for the notification service identity (MS-06, MS-08 resource-specific consent preferred), with its ADR, before the connector is used outside simulated mode. The register is human-owned. | Security lead | Before G3 |
| OI-02 | Open item for a person | SYS-003 says `acts_as: "signed-in user"` and `data_classes: ["general"]`. SIM v1.5 §3.2 (higher authority, A4 rule 1) says CON-04 acts as the service for notifications, and sending needs the recipient's identifier (`general-personal`). The catalogue owner corrects SYS-003. | Architect (catalogue owner) | Before G3 |
| OI-03 | Open item for a person | SYS-003 `residency` holds a placeholder | Architect (catalogue owner) | Before sandbox use |
| OI-04 | Open item for a person | SYN §8.4 seeds Teams from content type 5 (Teams chat), but no requirement reads Teams chat. Name the carrier, or confirm it is not needed | Product owner | Replanning |
| OI-05 | Open item for a person | Roadmap proposals that name F-032 but are not in its brief: X4 audience preview, access change receipt for movers (F-009 P-03), support-access transparency. Not built here; a person adds them to the brief if wanted | Product owner | Replanning |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Commitment, Position, Risk, Stakeholder, Scope, Sensitivity, Responsible person | Glossary holds placeholders only; names taken from FS v1.5 |
| Notification, Channel, Mute, Weekly digest, Daily Teams summary, Escalation contact | Not listed; names taken from FS 6.17, FS-RSK-03, FS §9.3, S20 |
| Hub-user list, Run history, Held-aside item | Not listed; names taken from F-012 |
| Teams mock, Seed, Access plant, Fault fixture, Answer key | Not listed; names taken from SIM v1.5 and SYN v1.3 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-032 brief, 2026-12-08 | Not a file |
| `features.yml` (F-032 entry) | Draft backlog | `11669a7267aa` |
| `AGENTS.md` | Unversioned | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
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
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `specs/012-background-service-and-scheduled/spec.md` (FR-003 to FR-007, SC-01 observed only) | F-012 spec | `c5c7fc6d6cfa` |
| `specs/017-outlook-mail-and-calendar/spec.md` (Decision Q4, OI-05, pattern of Story 4 observed only) | F-017 spec | `75e5dc642c22` |
| `specs/010-web-app-shell/spec.md` (FR-009 observed only) | F-010 spec | `f8d8e959c8ae` |
| `specs/014-stakeholder-register-and-organisation/spec.md` (FS-NOT-07 carrier observed only) | F-014 spec | `80f19385b670` |
| `data/synthetic/seeds/sys-003.json` (observed only) | Pack 2.10.0 | `ebae6d572e5b` |
| `docs/roadmap.md` (F-032 review notes observed only) | Unversioned | `16748d34976d` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
