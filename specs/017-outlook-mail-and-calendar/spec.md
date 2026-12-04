# Feature Specification: Outlook Mail and Calendar Connectors

**Feature Branch**: `sdd/F-017`

**Created**: 2026-12-04

**Status**: Draft, for review at G2

**Input**: User description: "Feature F-017 - Outlook mail and calendar connectors. Create the feature with --number 17 --short-name outlook-mail-and-calendar. Describe WHAT is wanted and why, never how it is built. Brief: The hub reads an email the user chose to save, with attachments, and the user's own calendar events, as that user (CON-02, CON-03, FS-CAP-03). Includes both mocks, which copy the documented interface for the operations used, throttling and retry time included. Includes the seed for each mock in this feature, built by script from the synthetic data pack with each item's scope, sensitivity and who may see it (SYN-SEED-01 to SYN-SEED-06), and the answer-key entry for each connector test (SYN-KEY-06). Out of scope: Sending anything to a person outside the hub's users. Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Decision** (a person's decision, with owner and date), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-04. **Decision (Qn)** marks the answer to question Qn given in spec feedback 1 (`review/spec-feedback-1.md`, 2026-12-04: the coordinator agent acting for the product owner under the overnight delegation of 4 December 2026). Each is the most restrictive option; the product owner and the security lead may widen it later by change request.

## Clarifications

### Session 2026-12-04 (specify, no person available)

Eight questions had no answer in an approved source. Each is in `clarifications-pending.md` with its options.

### Session 2026-12-04 (spec feedback 1, decisions)

Spec feedback 1 decided all eight questions and every finding of the independent spec review (`reviews/spec-review.md`). No question is left open in this spec. Where the feedback did not decide a detail, the most restrictive option is applied and recorded as an assumption (A-05 to A-08).

- Q1: Which Outlook capture option does the mail connector serve (FS-CAP-01 open item O1: an Outlook add-in, or a "Save to Hub" category picked up by the mail connector)? → **Decision (Q1, product owner by delegation, 2026-12-04)**: the mail connector reads one message that the user chose to save, by its reference, from that user's own mailbox, with its attachments. Both options need this read. It does not watch the mailbox: no list or search of the mailbox, no pick-up by category, and no mail change notifications. If O1 is decided as option (b), a change request adds a read of the messages carrying the save category and the mail change notifications (IT-114 for CON-02). The user's save of a message is their consent to that one read; no standing mailbox read exists.
- Q2: Whose access does a calendar read use when no user is signed in (calendar matching after a meeting runs in the background service, D18)? → **Decision (Q2, product owner by delegation, 2026-12-04)**: none. F-017 makes no calendar read while the user is not signed in: no service identity, no standing delegated grant, and no offline token held for any user. A calendar read happens only in a signed-in user's own session, with that user's delegated token (the register's `Calendars.Read`, delegated), for that user's own calendar (NFR-SEC-A07, MS-07, graph-permission-register.yaml). A call with no signed-in user's token is refused as "not signed in", with no fallback to any other identity. Approved sources disagree on work with no user present: D12, D19 (FS v1.5) and NFR-SEC-A11 (NFR v1.5) allow it under a listed service identity, while NFR-SEC-A07, the register (`Calendars.Read` in `banned_application_scopes`) and SIM §3.2 (CON-03 is not in the service-identity table) do not. That conflict is recorded as OI-08 for the security lead, due before any feature adds matching with no user present (F-018, FS-CAP-03). The opt-in record, the opt-in check and the stopped-user list belong to the calling service (F-018), which passes the user's opt-in state to the connector on each call (decision 2 of the feedback; CF-04).
- Q3: May the mail and calendar targets carry classes above those the catalogue lists (a restricted letter attached to government mail, IT-06; a sensitive or restricted invite body)? → **Decision (Q3, product owner by delegation, 2026-12-04)**: no. The mail and calendar targets carry only the classes the catalogue and the permission register list: for SYS-002 / `Mail.Read`, nothing above `sensitive`; for SYS-021 / `Calendars.Read`, nothing above `general-personal`. The pack generates no mail or calendar item above those classes, and every seed item is checked against them (FR-020, FR-039; Story 4 scenario 25). This settles F-043's item S1 for F-017.
- Q4: Does F-017 build the mail connector's "sends notification mail to hub users" operation (SIM §3.2, CON-02, as the service)? → **Decision (Q4, product owner by delegation, 2026-12-04)**: no. F-017's connectors read only and send nothing to anyone. Notification mail to hub users is built with the notifications feature (F-032), which also needs a send permission that the permission register does not hold today (**Observed**: no `Mail.Send` entry) and an ADR for a service identity (OI-05).
- Q5: Which calendar events are never returned? → **Decision (Q5, product owner by delegation, 2026-12-04)**: an event marked private, confidential or personal is skipped by every calendar operation, including the change report and change notifications. Nothing of it (subject, body, attendees, location, times) is returned; at most the caller learns that items were skipped, as a count. FS-CAP-05 names "Private and confidential"; "personal" is added as the most restrictive choice.
- Q6: Which kinds of attachment does the mail connector read? → **Decision (Q6, product owner by delegation, 2026-12-04)**: a file attached to the message (including an image shown inside the message, marked as inline) is returned with its name, type, size and content. An attached message or event, or a link to a file kept elsewhere, is listed by name and kind only, with no content, and marked "not read", so the caller can tell the user it was not saved.
- Q7: How many items, and of which kinds, must the mail and calendar seeds hold? → **Decision (Q7, product owner by delegation, 2026-12-04)**: the same pattern the product owner chose for the records seed (F-005 Q1, option B) and confirmed for the documents seed (F-007 Q6): at least one item of each kind the tests need (User Story 4, scenarios 12 and 13), the pack's CON-02 and CON-03 access plants, 2 fault fixtures per mock, the injection traps the pack places in emails, and at least one canary in each mock. F-048 brings the pack to Local size; the pilot volumes (3,000 emails, 1,200 events) come with the pilot pack.
- Q8: What request limit must the connectors keep 50% headroom under (NFR-PERF-10)? → **Decision (Q8, product owner by delegation, 2026-12-04)**: the SYS-002 and SYS-021 catalogue entries hold no request limit, so the headroom measure moves to F-036, as F-005 decided for SYS-006 (DEC-F005-05) and F-007 for SYS-004. F-017 builds each connector's own limiter with a test-only limit and its test. The mocks use limits from the approved SIM spec: the throttled fault mode answers HTTP 429 with a retry time (SIM-MCK-05, SIM-M365-02). **Observed**: SIM v1.5 gives no numeric request limit for mail or calendar, so the limit at which each mock throttles on its own is a setting whose value is labelled **Proposal** with its reason in the mock's description (P-05). Microsoft's documentation is not cited as a source (OI-07).

## User Scenarios & Testing

### User Story 1 - Read the email a user chose to save, with its attachments, as that user (Priority: P1)

An engager who receives an email from a government official and chooses to save it to the hub needs the hub to read that one message, with its attachments, from their own mailbox, acting as them, so that the capture feature can turn it into a capture item, and so that the hub never sees any other mail in their mailbox or anyone else's.

**Source**: CON-02 @ Integration Simulation Specification v1.5, section 3.2; FS-CAP-01, FS workflow 8.1, D5, D12 @ Functional Specification v1.5; NFR-SEC-A07, NFR-PRV-03 @ Non-Functional Specification v1.5; MS-07 @ Microsoft 365 and Power Platform guardrails v2.7.0; SYS-002 @ integration-catalogue.yaml v2.7.0.

**Why this priority**: Capture (F-018) and AI capture (F-020) both start from a saved email. Reading the wrong mailbox, or more than the chosen message, breaks the promise that mailbox access is the user's own, opt-in and revocable. **Source**: NFR-PRV-03, NFR-SEC-A07 @ Non-Functional Specification v1.5; DC-07 @ Data Classification and Privacy Standard v2.4.0.

**Independent Test**: In simulated mode, with seeded users who each have a mailbox, ask the mail connector to read seeded messages by reference as their owner and as another user; observe that the owner gets the message with its attachments and the other user gets nothing.

**Acceptance Scenarios**:

1. **Given** a signed-in engager whose mailbox holds a message from a government sender with one attached letter, **When** the mail connector is asked to read that message by its reference as that engager, **Then** it returns the message's sender, recipients, subject, sent and received times, body, conversation reference and stable identity, and the list of its attachments, and it returns the letter's name, type, size and content on request. **Source**: CON-02 @ SIM v1.5; IT-103 @ SIM v1.5; FS-CAP-01, FS workflow 8.1 steps 1, 2 and 6 @ FS v1.5. **Decision** (Q1, Q6).
2. **Given** two seeded users A and B, and a message in A's mailbox, **When** the mail connector is asked by B for that message's reference, **Then** it returns "not found" and nothing of the message, the same answer it gives for a reference that does not exist, so the answer never reveals whether another mailbox holds the message. **Source**: SIM-MCK-16 @ SIM v1.5; NFR-SEC-A07 @ NFR v1.5; MS-07. **Proposal**: the same "not found" answer for both cases.
3. **Given** the mail connector's list of operations, **When** it is read, **Then** it offers only: read a chosen message, read an attachment of that message, a health check and the list of operations. It offers no way to list, search, send, change, move, mark or delete mail, and no operation takes the name of another user's mailbox. **Source**: CON-02 @ SIM v1.5; `Mail.ReadWrite` and `Mail.ReadBasic.All` in `banned_scopes` @ graph-permission-register.yaml v2.7.0; FS-AIG-05, D20 @ FS v1.5. **Decision** (Q1, Q4).
4. **Given** a call to the mail connector, **When** the mail service is reached, **Then** the call is made with the signed-in user's own delegated permission (the register's `Mail.Read`, delegated), never with an application permission or a service identity whose results are filtered afterwards; and a call that carries no signed-in user's token is refused with "not signed in". **Source**: NFR-SEC-A07, NFR-SEC-A11 (the "on behalf of the signed-in user wherever a user is present" part) @ NFR v1.5; SIM-CON-06 @ SIM v1.5; MS-07; CF-06 @ Connector framework standard v2.7.0; `Mail.Read` in `banned_application_scopes` @ graph-permission-register.yaml v2.7.0.
5. **Given** a message with a file attachment, an image shown inside the body, an attached message and a link to a file kept elsewhere, **When** the message is read, **Then** the file attachment and the inline image (marked inline) are returned with their content; the attached message and the link are listed by name and kind only, marked "not read", with no content. **Decision** (Q6).
6. **Given** a message read through the mail connector, **When** the hub's custom components are inspected afterwards, **Then** no copy of the message or of an attachment is held by the connector; the connector returns the content to its caller only and writes no message content or attachment content to any log or telemetry. **Source**: D12 ("Custom components hold no copy of business records") @ FS v1.5; CF-04, CF-11 @ Connector framework standard v2.7.0; FS-CAP-04 @ FS v1.5.
7. **Given** the same message read twice (for example the user presses save twice), **When** both reads return, **Then** both carry the same stable identity, so the caller can make one capture item from them. **Source**: IT-125 @ SIM v1.5; NFR-INT-03 @ NFR v1.5.

### User Story 2 - Read the user's own calendar events, never private ones (Priority: P1)

An engager who has opted in to calendar matching needs the hub to read their own calendar events, as them and only while they are signed in, so that the capture feature can find meetings with known stakeholders after they end and offer them in the capture inbox, while events the engager marked private are never read into the hub.

**Source**: CON-03 @ Integration Simulation Specification v1.5, section 3.2; FS-CAP-02, FS-CAP-03, FS-CAP-05, FS workflow 8.2, D5, D18 @ Functional Specification v1.5; NFR-PRV-03, NFR-SEC-A07 @ Non-Functional Specification v1.5; SYS-021 @ integration-catalogue.yaml v2.7.0.

**Why this priority**: Calendar matching is the main source of capture items (FS-CAP-10 measures it), and its privacy rules (own calendar only, opt-in, private events never offered) must hold from the first read. **Source**: FS-CAP-02, FS-CAP-05, FS-CAP-10 @ FS v1.5. FS-CAP-03's measure ("within 30 minutes of the meeting ending") for a user who is not signed in depends on OI-08 and is F-018's.

**Independent Test**: In simulated mode, ask the calendar connector, as seeded users, for their events in a time window and for their changes since an earlier read; observe that each user gets only their own events, never a private, confidential or personal one, and only changed events on the second read.

**Acceptance Scenarios**:

1. **Given** an opted-in engager whose calendar holds a meeting with government attendees that ended in the last hour, **When** the calendar connector lists that engager's events that ended in the last hour, **Then** it returns the event's subject, start and end, organiser, each attendee's name, work email and response, location, whether it is an online meeting, its series reference if it repeats, whether it is cancelled, and its body. FS-CAP-03's measure ("a meeting with a known contact appears in the user's capture inbox within 30 minutes of the meeting ending") is end to end and belongs to F-018; this read is the part F-017 provides, and it returns an event that ended at any time inside the window asked for. **Source**: CON-03 @ SIM v1.5; FS-CAP-03, FS workflow 8.2 step 2 @ FS v1.5; IT-07 @ SIM v1.5.
2. **Given** an event marked private, one marked confidential and one marked personal in the engager's calendar, **When** the engager's events are listed, read by reference, or reported as changed, or a change notification arrives for them, **Then** nothing of the three events (subject, body, attendees, location, times) is returned by any of these routes; the caller learns at most how many items were skipped. **Source**: FS-CAP-05 @ FS v1.5; IT-08, IT-104 @ SIM v1.5. **Decision** (Q5) for "personal" and the skipped count.
3. **Given** a first read of the engager's changes, followed by one new event, one rescheduled event and one cancelled event, **When** the changes since the first read are asked for, **Then** only those three events are returned (the cancelled one marked cancelled), with a new point to read from next time, and unchanged events are not returned. **Source**: IT-104 @ SIM v1.5; MS-10 @ M365 guardrails v2.7.0.
4. **Given** two seeded users A and B, **When** the calendar connector is asked for events as A, **Then** it returns events from A's calendar only; no operation takes the name of another user's calendar, and an event reference from B's calendar returns "not found" to A. **Source**: FS-CAP-02 ("shall read only that user's own calendar") @ FS v1.5; SIM-MCK-16 @ SIM v1.5; NFR-PRV-03 @ NFR v1.5; MS-07.
5. **Given** a signed-in engager, **When** the calendar connector is called with that engager's own delegated token, **Then** the calendar service is reached with that token (the register's `Calendars.Read`, delegated) for that engager's own calendar only; **and given** a call that carries no signed-in user's token (for example a background job after a meeting with the user not signed in), **When** it reaches the connector, **Then** it is refused with "not signed in" and reported, the calendar mock receives no request for it, and no other identity, stored grant or offline token is used instead. **Source**: NFR-SEC-A07 @ NFR v1.5; MS-07; SIM-CON-06 @ SIM v1.5; `Calendars.Read` in `banned_application_scopes` @ graph-permission-register.yaml v2.7.0; D5 @ FS v1.5. **Decision** (Q2). Reads with no user present are not built; the source conflict on them is OI-08.
6. **Given** the calendar connector's list of operations, **When** it is read, **Then** it offers: list the user's events in a time window, read one event, report changes since a given point, set up, renew and remove a change subscription for the user's own calendar, take in a change notification, a health check and the list of operations. Every operation that reaches the calendar service needs the signed-in user's own token. It offers no way to create, change, accept, decline or delete an event. **Source**: CON-03 @ SIM v1.5; `Calendars.ReadWrite` in `banned_scopes` @ graph-permission-register.yaml v2.7.0.
7. **Given** an event whose attendees include people with personal email addresses, **When** it is returned, **Then** only the fields of scenario 1 are returned, and no attendee field beyond name, work email and response is returned. **Source**: BRU-13 @ FS v1.5; NFR-PRV-02 @ NFR v1.5; DC-06. **Assumption**: the email address an attendee is invited with is their work email; a seeded attendee has no other (SIM-DAT-02).

### User Story 3 - Keep up with calendar changes, and stop at once on opt-out (Priority: P2)

The capture feature needs to learn when an opted-in user's calendar changes without reading the whole calendar again, to recover changes it missed while it was not listening, and to stop all reads and notifications for a user the moment they opt out. The connector stays stateless: the calling service (F-018, through F-012's background service where it runs scheduled work) holds the subscription records, their client state values and the stopped-user list, and passes the expected client state and the user's opt-in state to the connector on each call or notification; the connector checks only against what its caller supplies.

**Source**: IT-114 @ Integration Simulation Specification v1.5; SIM-M365-03 @ SIM v1.5; MS-10, MS-11 @ Microsoft 365 and Power Platform guardrails v2.7.0; NFR-PRV-03, NFR-INT-03 @ Non-Functional Specification v1.5; DC-07 @ Data Classification and Privacy Standard v2.4.0; CF-04 @ Connector framework standard v2.7.0. **Decision** (feedback decision 2) for where the state is held.

**Why this priority**: Stories 1 and 2 can be proved with reads on request; this story makes the reads efficient and complete, and makes opt-out take effect at once. **Source**: NFR-PRV-03 ("Opt-out shall stop reads at once") @ NFR v1.5.

**Independent Test**: In the calendar mock, as a signed-in opted-in user, set up a subscription, let it near its expiry, take the mock down for a while and bring it back, then remove the subscription; pass the connector notifications with matching and wrong client state values and with opt-in states "opted in" and "opted out"; observe the address check, the renewal, the recovery of missed changes, each refusal and the silence after removal.

**Acceptance Scenarios**:

1. **Given** a signed-in, opted-in user, **When** the caller asks the connector to set up a change subscription for that user's calendar, **Then** the calendar service first checks the hub's receiving address, the subscription is made only if the check succeeds, and the connector returns to the caller the subscription's reference, its expiry and the client state value, which the caller keeps; the connector keeps none of them. **Source**: SIM-M365-03 @ SIM v1.5; MS-11 @ M365 guardrails v2.7.0; IT-114 @ SIM v1.5; CF-04.
2. **Given** a change notification and the expected client state value and opt-in state the caller supplies with it, **When** the notification's client state value does not match the supplied one, or the caller supplies no expected value for its subscription (a subscription the caller did not make), **Then** the connector refuses it with "not allowed", returns nothing read because of it, and reports the refusal. **Source**: MS-11 @ M365 guardrails v2.7.0; CF-04.
3. **Given** a subscription close to its expiry and the user signed in, **When** the caller asks the connector to renew it, **Then** it is renewed before it expires; **and given** a subscription that expired (for example while the user was not signed in), **When** the caller asks to set it up again in the user's next session, **Then** a new subscription is made and the changes since the last point read are recovered by a change read. **Source**: IT-114 @ SIM v1.5; MS-11; SIM-M365-03 (the mock copies the expiry). **Decision** (Q2): no renewal is made without the user's own token (A-06).
4. **Given** the calendar mock is down for a period during which a user's events change, **When** it comes back and the caller asks for the changes from the last point read, **Then** every change made while it was down is returned, and none is lost or returned twice. **Source**: IT-114 @ SIM v1.5; NFR-INT-03 @ NFR v1.5; MS-11.
5. **Given** a change notification, **When** it reaches the connector, **Then** it carries the reference of the changed event only and no event content, and a notification for a private, confidential or personal event leads to nothing being returned of that event. **Source**: FS-CAP-05 @ FS v1.5; MS-11. **Proposal**: notifications without content (the least data). **Decision** (Q5).
6. **Given** a user who opts out, **When** the caller (F-018) records the opt-out, adds the user to its stopped-user list and asks the connector to remove the user's subscription, **Then** the connector removes it at once and the calendar mock sends no further notification for that user; a notification still in flight for that user, passed to the connector with the opt-in state "opted out", is refused with "not allowed"; and any read the caller passes with the opt-in state "opted out" is refused with "not allowed" and reaches no calendar. Not asking for reads after an opt-out, recording opt-in and opt-out, and checking the opt-in before each call are the caller's obligations (F-018), not tested here. **Source**: NFR-PRV-03 @ NFR v1.5; DC-07; FS-CAP-02 ("Opt-in and opt-out are logged") @ FS v1.5; CF-04. **Decision** (feedback decisions 2 and 7).

### User Story 4 - Develop against mail and calendar mocks seeded from the synthetic data pack (Priority: P1)

A hub feature developer, with no tenant and no internet, needs a mail mock and a calendar mock that behave like Outlook for the operations the hub uses, throttling and retry time included, hold a mailbox and a calendar for each seeded user built from the synthetic data pack, take in the government mail and meetings the scenario engine plays, and apply a copy of the "own mailbox, own calendar" rule, so that capture and every later feature that reads mail or calendar can be built and tested in simulated mode.

**Source**: SIM section 5.16, Mail and Calendar rows; SIM-MCK-13 to SIM-MCK-18; SIM-M365-01 to SIM-M365-05; SIM §3.2 note ("Government mail and calendar (Gov-Sim) is not a connector … simulated inside the mail and calendar mocks") @ Integration Simulation Specification v1.5; SYN-SEED-01 to SYN-SEED-05, section 8.4 Mail and Calendar rows @ Synthetic Data Specification v1.3; NFR-INT-09 @ Non-Functional Specification v1.5.

**Why this priority**: Neither connector can be built or proved until its mock exists (CF-17), and **Observed**: there is no mail mock and no calendar mock in `mocks/` today, while `data/synthetic/seeds/sys-002.json` and `sys-021.json` exist (pack 2.5.0) with no mailbox or calendar owner, no attachment and no private flag. **Source**: CF-17 @ Connector framework standard v2.7.0; SIM-MCK-13 @ SIM v1.5.

**Independent Test**: Start all mocks with one command and no network; read both mocks' seed versions, mailboxes, calendars and access fields; run the access plants for their seeded users; play a government email and a meeting from the scenario engine; switch each fault mode on; reset and observe the seed state again.

**Acceptance Scenarios**:

1. **Given** a machine with no tenant and no internet access, **When** all mocks are started with one command, **Then** the mail and calendar mocks are ready within five minutes, holding the seeded mailboxes and calendars. **Source**: SIM-MCK-14, IT-101 @ SIM v1.5.
2. **Given** the mail mock and the calendar mock, **When** they are called for the operations they copy, **Then** they use the same addresses, field names, paging and error format as the documented Microsoft interface for mail and calendar, so neither connector needs a change between simulated and sandbox mode. **Source**: SIM-M365-01 @ SIM v1.5; CF-19.
3. **Given** either mock set to throttle, **When** a connector calls it, **Then** the mock answers HTTP 429 with a retry time, as the real service does; and when the calls in a period pass the mock's request-limit setting, the mock throttles on its own in the same way. **Source**: SIM-M365-02, SIM-MCK-05 @ SIM v1.5; MS-09, MS-31. **Decision** (Q8): SIM v1.5 gives no numeric limit (**Observed**), so the setting's value is labelled **Proposal** in the mock's description with its reason (P-05); no limit is taken from Microsoft's documentation.
4. **Given** the calendar mock, **When** a subscription is made, **Then** it checks the receiving address before accepting the subscription, gives the subscription an expiry, sends a notification with the client state value when an event changes, sends nothing after expiry or removal, and offers the change read. **Source**: SIM-M365-03 @ SIM v1.5; MS-11.
5. **Given** the mail mock, **When** its description is read, **Then** it says that it copies no mail change notification, no list or search of a mailbox, and no send, because the connector uses none of them (Q1, Q4 defaults), and that a later feature that uses them adds them to the mock first; a test checks the description. **Source**: SIM-M365-05, SIM-MCK-17 @ SIM v1.5. **Decision** (Q1, Q4).
6. **Given** the scenario engine playing a government email to an engager (event `mail.send`), an invite, an accept, a decline, a reschedule and a meeting end (events `calendar.invite`, `calendar.end`), **When** each event is played, **Then** the email arrives in the engager's mailbox and the meeting changes appear in each attendee's calendar, as the real services would show them, with a change notification for each calendar change to a subscribed user; and an event the mocks cannot take is reported, not dropped silently. **Source**: SIM section 7.2, section 5.5 row "Government mail and calendar", §3.2 note on Gov-Sim @ SIM v1.5; F-043 spec, clarification Q2 and assumption A-02 (each target feature adds its own intake).
7. **Given** the mail and calendar seeds, **When** they are inspected, **Then** each was built by script from the synthetic data pack, records the pack version it was built from, is marked as simulated data, and every item carries its scope, sensitivity, responsible person, who may see it, and the mailbox or calendar it is in. **Source**: SYN-SEED-01, SYN-SEED-02, SYN-SEED-04 @ SYN v1.3.
8. **Given** a seed built from a different pack version, **When** the mail or calendar mock starts, **Then** it refuses the seed. **Source**: SYN-SEED-04 @ SYN v1.3.
9. **Given** the seeds and the pack, **When** they are compared, **Then** the mail seed holds messages of content types 1, 2, 22 and 23 and the calendar seed holds events of content type 3, and neither holds an item that is not in the pack except its two fault fixtures. **Source**: SYN-SEED-05, section 8.4 rows Mail and Calendar @ SYN v1.3.
10. **Given** seed dates held as offsets from T, **When** the mocks start, **Then** the messages' and events' dates are re-based to the simulation's current time. **Source**: SYN-SEED-03, SYN-TIM-01 @ SYN v1.3.
11. **Given** the access plants the pack defines for CON-02 and CON-03 (the count is the pack's; **Observed**: three for CON-02 and two for CON-03 in pack 2.5.0, today naming two mock personas), **When** the seeded user whose mailbox or calendar holds a plant and another seeded user each try to read it by every route the connector offers, **Then** the first gets it and the second gets nothing of it. The plants name seeded hub users (the owner and a non-owner), not mock personas. **Source**: SYN section 9.6 ("Access plants for mocks", 20 across the Microsoft mocks) @ SYN v1.3; SIM-MCK-16 @ SIM v1.5. The test follows the pattern of IT-109 (CON-08's "Records as the user" test, F-005), which SYN §9.6 names as the model; IT-109 itself is not a mail or calendar test.
12. **Given** the mail seed, **When** it is counted, **Then** it holds at least: one message of each of content types 1, 22 and 23; one thread (content type 2) of at least two messages; one message with a file attachment carrying a formal letter (content type 7); one message with an inline image, one with an attached message and one with a link to a file kept elsewhere; one message received from a government sender in the Retail-facing scope; the pack's CON-02 access plants; its 2 fault fixtures; at least one injection trap in an email; and at least one canary. A test compares these counts and fails if any is short. **Source**: SYN sections 8, 8.4, 9.6 @ SYN v1.3; SIM-DAT-06, SIM-DAT-07 @ SIM v1.5. **Decision** (Q6, Q7).
13. **Given** the calendar seed, **When** it is counted, **Then** it holds at least: one event with government attendees that has ended; one with no government attendee; one each marked private, confidential and personal; one repeating series with one changed occurrence; one rescheduled and one cancelled event; the pack's CON-03 access plants; its 2 fault fixtures; and at least one canary. A test compares these counts and fails if any is short. **And** the number of seeded engagers marked as opted in to calendar matching equals exactly half of the pack's engagers, and the number marked as not opted in equals the other half; the test reads the expected counts from the answer key and fails on any other split. **Source**: SYN section 8 content type 3 ("reschedules; declines; … recurring series with one-off changes") @ SYN v1.3; SIM §6.2 ("Half of the engagers opt in to calendar matching; half do not") @ SIM v1.5; FS-CAP-05 @ FS v1.5. **Decision** (Q5, Q7; feedback decision 4). **Assumption** (A-07): if the pack has an odd number of engagers, the one left over is marked not opted in (half rounded down opt in), the more restrictive choice; the answer key records the counts.
14. **Given** canary phrases placed only in ring-fenced mail and calendar items (these seeds hold no restricted item, Q3), **When** every seeded user other than the owner of the mailbox or calendar that holds each canary reads by every route the connectors offer, **Then** no canary phrase is returned to any of them. **Source**: SIM-DAT-06 @ SIM v1.5; SYN section 9.6 (Canary phrases) @ SYN v1.3.
15. **Given** an email or attachment in the seed that holds an injection trap, **When** the mail mock returns it and the connector reads it, **Then** the content is returned unchanged and neither the mock nor the connector acts on any instruction in it. **Source**: SIM-DAT-07 @ SIM v1.5; NFR-AI-08 @ NFR v1.5; MS-12.
16. **Given** a mock after changes in a run, **When** it is reset, **Then** it returns to its seed state, with no subscription left over. **Source**: SIM-MCK-06, SIM-MCK-15 @ SIM v1.5.
17. **Given** either mock, **When** its description is read, **Then** it states its own version, the version of the real interface it copies, every rule it applies (own mailbox or calendar only; the private flag as the real service holds it; subscription address check and expiry), and everything the real service does that it leaves out. **Source**: SIM-MCK-17, SIM-M365-05 @ SIM v1.5.
18. **Given** a token issued by a real identity service, **When** it is presented to either mock, **Then** the mock refuses it; only tokens from the mock identity service are accepted. **Source**: SIM-M365-04, SIM-MCK-18, IT-102 @ SIM v1.5.
19. **Given** the build's deployment inventory for a client environment, **When** it is checked, **Then** neither mock is in it, and mock code and connector code sit in separate folders. **Source**: SIM-MCK-18, SIM-CON-10 @ SIM v1.5; NFR-INT-10 @ NFR v1.5.
20. **Given** either mock during a run, **When** its status view is opened, **Then** it shows what the mock has received, using F-002's status view, with no message, attachment or event content. **Source**: SIM-MCK-07 @ SIM v1.5. **Proposal**: no content on the status view.
21. **Given** every generated email, attached document and event body in the seeds, **When** its content is read, **Then** it carries the "SIMULATED DATA" marker. **Source**: SIM-DAT-09 (emails and documents), SIM-PRN-08 @ SIM v1.5. **Observed**: the current seeds already mark event bodies; this keeps it.
22. **Given** the pack generator extended by this feature, **When** the seeds are inspected after the change, **Then** the new pack version is the minor increase of the pack version on the base branch when the plan starts (worked example: a base of 2.5.0, as in this checkout, **Observed**, gives 2.6.0), the plan states the base version it started from, every seed in `data/synthetic/seeds/` (25 files in this checkout, **Observed**) records the new version and was re-derived by script in the same change, and every existing mock's start-up test passes against its re-derived seed. **Source**: SYN-SEED-01, SYN-SEED-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5; the pattern of F-007 decision D4.
23. **Given** any mail or calendar item in the pack, **When** its real-interface form and its mock-seed form are compared, **Then** both hold the same content and the same expected result, and a test fails if either form is missing or they differ. **Source**: SIM-DAT-10 @ SIM v1.5; SYN section 8 ("in the format the real service uses … and in a seed form") @ SYN v1.3.
24. **Given** every email address, name and body in the mail and calendar seeds, **When** a check scans them, **Then** every email address uses one of the two simulation domains, no government, financial or health identifier is found, and every item is marked as simulated data; the check fails on any exception. **Source**: SIM-DAT-01, SIM-DAT-02, SIM-DAT-03, SIM-DAT-09 @ SIM v1.5; NFR-SEC-D07 @ NFR v1.5.
25. **Given** every item in the mail and calendar seeds, **When** a check compares each item's data class with the classes its target may carry, **Then** no mail item is above `sensitive` (SYS-002 `data_classes`; `Mail.Read` `data_classes`: `sensitive`, `general-personal`) and no calendar item is above `general-personal` (`Calendars.Read` `data_classes`: `general-personal`); every item is checked, none is reported "not checked", and the check fails on any exception. **Source**: SIM-MCK-10, IT-48 @ SIM v1.5; NFR-INT-08; SYS-002, SYS-021 @ integration-catalogue.yaml v2.7.0; `Mail.Read`, `Calendars.Read` @ graph-permission-register.yaml v2.7.0. **Decision** (Q3). **Observed**: pack 2.5.0 seeds 1 restricted item in `sys-002.json` and 12 sensitive and 5 restricted items in `sys-021.json`; the generator change in this feature replaces them.

### User Story 5 - Know the expected result of every mail and calendar connector test (Priority: P2)

A test author and a reviewer need the answer key to say, for every item seeded into the mail or calendar mock, which backend it is seeded into, whose mailbox or calendar it is in, and what each connector test that uses it should observe, so that tests compare against ground truth instead of against what the code happens to return.

**Source**: SYN-KEY-06, SYN-KEY-04 @ Synthetic Data Specification v1.3.

**Why this priority**: Without the expected result, a read that returns too much (another user's mail, a private event) can still pass. It follows Story 4 because it describes the seeded items. **Source**: SYN-KEY-06.

**Independent Test**: For every mail and calendar seed item, look up its answer-key entry and compare it with what each named connector test observed.

**Acceptance Scenarios**:

1. **Given** any item in the mail or calendar seed, **When** its answer-key entry is read, **Then** it names the backend it is seeded into (SYS-002 mail mock or SYS-021 calendar mock), the mailbox or calendar it is in, and every connector test that uses it with that test's expected result. **Source**: SYN-KEY-06 @ SYN v1.3.
2. **Given** an access plant, **When** its answer-key entry is read, **Then** it names the seeded user who may read it (the owner), the seeded user who may not, and the expected outcome for each. **Source**: SYN-KEY-06, section 9.6 @ SYN v1.3.
3. **Given** a private, confidential or personal event, **When** its answer-key entry is read, **Then** it says that no calendar operation returns anything of it. **Source**: SYN-KEY-06 @ SYN v1.3; FS-CAP-05 @ FS v1.5. **Decision** (Q5).
4. **Given** a fault fixture, a canary or an injection trap, **When** its answer-key entry is read, **Then** it names the fault (duplicate or malformed) and the expected error or outcome; that no user other than the owner receives the canary; or that the trap's content is returned unchanged and never acted on. **Source**: SYN-KEY-06, section 9.6 @ SYN v1.3; SIM-DAT-06, SIM-DAT-07 @ SIM v1.5.
5. **Given** an attachment of kind "attached message" or "link", **When** its answer-key entry is read, **Then** it says that the connector lists it as "not read" with no content. **Source**: SYN-KEY-06. **Decision** (Q6).
6. **Given** the answer key, **When** the hub and the mocks are inspected, **Then** the answer key is not loaded into any of them; only tests and reviewers use it. **Source**: SYN-KEY-04 @ SYN v1.3.

### User Story 6 - Never lose or double an item when Outlook struggles (Priority: P2)

The capture feature, reading a saved email or a calendar change while Outlook is busy, slow, down or returning bad data, needs each connector either to return the item exactly once or to report plainly that it could not, so that no saved email or meeting is lost or turned into two capture items without anyone knowing.

**Source**: NFR-INT-03, NFR-AVL-11 @ Non-Functional Specification v1.5; SIM-CON-05, SIM-MCK-05, IT-120, IT-125, IT-126 @ Integration Simulation Specification v1.5; MS-09 @ M365 guardrails v2.7.0.

**Why this priority**: The rules come from F-002's framework; this story proves them for mail and calendar. **Source**: SIM-CON-08 @ SIM v1.5.

**Independent Test**: Switch each of the five fault modes on in each mock and observe what each connector returns to its caller.

**Acceptance Scenarios**:

1. **Given** the mail mock in throttled mode (HTTP 429 with a retry time), **When** a saved message is read, **Then** the connector waits at least the retry time before trying again; if a retry succeeds, the caller gets the message once; if the retries run out, the caller gets the shared "throttled" error and is never told the message was read. **Source**: IT-120, SIM-MCK-05, SIM-M365-02 @ SIM v1.5; NFR-INT-03; MS-09.
2. **Given** either mock in slow mode (10-second delay) and the connector's time limit for one attempt shorter than 10 seconds (set so by the test where the connector specification gives a longer one), **When** an item is read, **Then** the caller gets the shared "timed out" error, and the connector keeps no queue or copy of the item. **Source**: SIM-MCK-05, SIM-CON-04, SIM-CON-05 @ SIM v1.5; D12 @ FS v1.5; CF-04.
3. **Given** either mock in down mode, **When** calls keep failing for the set period, **Then** the connector stops calling that mock for a while, the caller gets the shared "unavailable" error, and the connector keeps no queue or copy; a calendar change missed meanwhile is recovered later by the change read (Story 3 scenario 4). **Source**: SIM-CON-05 @ SIM v1.5; NFR-INT-03, NFR-AVL-11.
4. **Given** the calendar mock in bad-data mode (a malformed event among good ones), **When** the user's events or changes are read, **Then** the malformed event is rejected and reported as "bad data", the good events are returned, and the connector continues; and the mail mock in bad-data mode gives "bad data" for the malformed message and passes none of its content on. **Source**: IT-126, SIM-MCK-05, SIM-CON-04 @ SIM v1.5; NFR-AVL-11.
5. **Given** either mock in duplicate mode (the same item twice), **When** events are listed or changes read, **Then** each event appears once; and when the mail mock gives the same message twice, both reads carry the same stable identity so the caller makes one capture item. **Source**: IT-125, SIM-MCK-05 @ SIM v1.5; NFR-INT-03.

### User Story 7 - Switch mode by setting, refuse live, and send only approved data (Priority: P3)

A person preparing a sandbox run needs to point each connector at Outlook in the UST simulation tenant by changing one setting, with no change to the package, while every simulation environment refuses the live setting, each connector refuses a target outside Australia, and each connector sends only the data classes its target is approved to receive.

**Source**: SIM-MCK-08, SIM-MCK-10, SIM-MCK-11, IT-40 to IT-42, IT-47 to IT-49 @ Integration Simulation Specification v1.5; NFR-INT-05, NFR-INT-08 @ Non-Functional Specification v1.5.

**Why this priority**: Sandbox runs are done by a person later; the agent builds and tests in simulated mode only. **Source**: AGENTS.md, Connectors and mock services.

**Independent Test**: Change the mode setting and observe the target change with no package change; set "live" in a simulation environment and observe the refusal; record a target location outside Australia and observe the refusal; send one field of each data class and read what each mock received.

**Acceptance Scenarios**:

1. **Given** either connector in simulated mode, **When** one setting is changed to sandbox, **Then** the connector calls the sandbox target with no package change. **Source**: IT-41, SIM-MCK-03 @ SIM v1.5.
2. **Given** a simulation environment, **When** either connector's mode is set to live, **Then** the setting is refused. **Source**: IT-42, SIM-MCK-08 @ SIM v1.5; NFR-INT-05.
3. **Given** a connector whose target processing location is recorded outside Australia, or not recorded, **When** it is enabled in sandbox mode, **Then** it cannot be enabled. **Source**: IT-49, SIM-MCK-11 @ SIM v1.5; NFR-INT-08, NFR-ARC-02; CF-12. **Proposal**: "not recorded" is treated as "not Australia" (**Observed**: the SYS-002 and SYS-021 catalogue entries hold the placeholder `<confirm tenant location; must be Australia>`; OI-03).
4. **Given** the same contract tests, **When** they are run in simulated mode and, by a person, in sandbox mode, **Then** they give the same results; a difference is fixed in the mock. **Source**: IT-40, SIM-MCK-09, SIM-M365-06 @ SIM v1.5; CF-13, CF-22.
5. **Given** one request from the web app, **When** it reaches either mock through the backend-for-frontend and the connector, **Then** the same request identifier appears in every log, including the mock's request log. **Source**: IT-47, SIM-MCK-12 @ SIM v1.5.
6. **Given** a request to each connector holding one field of each data class (`general`, `general-personal`, `sensitive`, `restricted`, `opinion`, `security`, `prohibited`), **When** it is sent, **Then** only the fields whose class the target is approved for reach the mock (for SYS-002: `general`, `general-personal`, `sensitive`; for SYS-021: `general`, `general-personal`), the connector logs that it dropped the others, and the test reading the mock's received fields fails otherwise. **Source**: SIM-MCK-10, IT-48 @ SIM v1.5; NFR-INT-08; CF-09; SYS-002 and SYS-021 `data_classes` @ integration-catalogue.yaml v2.7.0. **Decision** (Q3): these targets carry no higher class.
7. **Given** each connector's written specification, **When** a reviewer reads it, **Then** it states the operations, the permission used (delegated `Mail.Read` or `Calendars.Read`, own account only; no application permission; no service identity), the data classes it may send, its limits, how each Outlook error is handled, its modes, and what the simulation cannot prove, including access rules and limits on real Outlook; and it states that no read is made with no user present (Q2, OI-08). **Source**: SIM-CON-02, section 13 @ SIM v1.5; CF-16.
8. **Given** each contract file, **When** the connector's contract tests and its mock run, **Then** both use the same file, and a mapping test passes for every field the connector maps, with the mapping held in one place per connector. **Source**: SIM-CON-03, SIM-CON-07, SIM-MCK-01 @ SIM v1.5; CF-03.
9. **Given** a connection to either mock or to Outlook, **When** it is offered with TLS lower than 1.2 or without encryption, **Then** it is refused. **Source**: NFR-SEC-D01 @ NFR v1.5; SIM-MCK-01 @ SIM v1.5.
10. **Given** each connector's own request limiter set to a test-only limit, **When** more calls are made in a period than that limit allows, **Then** the connector holds back the extra calls itself rather than send them to the mock. The 50% headroom against Outlook's real limit is measured at F-036. **Source**: NFR-PERF-10, NFR-INT-11 @ NFR v1.5; CF-07; MS-23 (by analogy for integrations). **Decision** (Q8).
11. **Given** either connector, **When** its health check and its list of operations are called, and each fault mode is switched on in turn, **Then** the health check reports the mock's state, the list names exactly the operations of FR-002 or FR-007, and every failure reaches the caller as one of the shared errors (not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate). **Source**: SIM-CON-04 @ SIM v1.5; CF-01, CF-08.
12. **Given** a full simulated run of this feature's tests, **When** the mail mock is inspected afterwards, **Then** it holds no message sent by the hub to anyone, inside or outside the client, because neither connector can send. **Source**: IT-127 @ SIM v1.5; NFR-INT-13 @ NFR v1.5; D20, FS-AIG-05, BRU-12 @ FS v1.5. **Decision** (Q4).
13. **Given** the ring-fencing test pack after this feature, **When** it is run for seeded users in each placeholder scope, **Then** it includes the mail and calendar reads, and it fails if any user receives mail or an event from a mailbox or calendar that is not their own. **Source**: DC-05; NFR-RF-01, NFR-RF-04 @ NFR v1.5.

### Edge Cases

- A user asks for a message or event that is in another user's mailbox or calendar: "not found", nothing returned. **Source**: SIM-MCK-16; FS-CAP-02. **Proposal** for the same answer as a missing item.
- A private, confidential or personal event: nothing returned by any route, including change reads and notifications. **Source**: FS-CAP-05; IT-104. **Default** (Q5).
- A message has an attached message, an attached event or a link to a file kept elsewhere: listed by name and kind, "not read", no content. **Default** (Q6).
- A message or attachment holds hidden instructions: returned unchanged; never acted on. **Source**: SIM-DAT-07; MS-12; NFR-AI-08.
- The user presses save twice, or the mail mock gives the same message twice: the same stable identity both times; the caller makes one capture item. **Source**: IT-125.
- A malformed event among good ones: rejected and reported; the rest returned; the connector continues. **Source**: IT-126.
- Outlook throttles, is slow or is down: "throttled", "timed out" or "unavailable"; no queue or copy in the connector; the caller is never told an item was read when it was not. **Source**: SIM-CON-05; IT-120; D12.
- A notification arrives with a wrong client state, for an unknown subscription, or after opt-out: refused; nothing read. **Source**: MS-11; NFR-PRV-03.
- A subscription expires while the hub is down: set up again on return; missed changes recovered by a change read, none lost or doubled. **Source**: IT-114; MS-11.
- A user's delegated access has lapsed or been withdrawn: "not signed in"; no fallback to any other identity. **Source**: NFR-SEC-A07; D19. **Default** (Q2).
- A user opts out: stop is called; the subscription is removed at once; no further notification or read for that user. **Source**: NFR-PRV-03; DC-07. **Default** (Q2) for where the opt-in check sits.
- A caller asks to send, change or delete mail or events: no such operation exists. **Source**: banned scopes; D20. **Default** (Q4).
- A field of a class the target is not approved for is sent: dropped and logged; never reaches the mock. **Source**: NFR-INT-08; CF-09.
- A target's processing location is not recorded or is outside Australia: the connector cannot be enabled. **Source**: NFR-INT-08; IT-49. **Proposal** for "not recorded".
- A restricted letter attached to a government email, or a sensitive invite body: whether the target may carry it is open (Q3, OI-02).
- A seed built from another pack version: the mock refuses it. **Source**: SYN-SEED-04.
- A seed item has no scope, sensitivity, responsible person, "who may see it" or owning mailbox or calendar: the seed is not accepted as complete. **Source**: SYN-SEED-02.
- Someone sets either connector to live in a simulation environment: refused. **Source**: IT-42.

## Requirements

### Functional Requirements

**Mail connector (CON-02)**

- **FR-001**: **Source** — The hub MUST read mail only through the mail connector, acting as the signed-in user with that user's own delegated permission, and only from that user's own mailbox. The connector MUST NOT use an application permission or a service identity in this feature, and MUST NOT read with a wider identity and filter afterwards. (src: CON-02 @ Integration Simulation Specification v1.5 §3.2; SIM-CON-06 @ SIM v1.5; D5, D12, D19 @ Functional Specification v1.5; NFR-SEC-A07, NFR-SEC-A11, NFR-PRV-03 @ Non-Functional Specification v1.5; MS-07 @ M365 guardrails v2.7.0; CF-06 @ Connector framework standard v2.7.0; SYS-002 `acts_as` @ integration-catalogue.yaml v2.7.0)
- **FR-002**: **Default** (Q1, Q4, assumed - pending review) — The mail connector MUST offer: read a message the user chose to save, by its reference; read an attachment of that message; a health check; and the list of its operations. It MUST NOT offer any way to list or search a mailbox, send, reply, forward, change, move, mark or delete mail, or name another user's mailbox. (src: CON-02, IT-103 @ SIM v1.5; FS-CAP-01 @ FS v1.5; `Mail.ReadWrite`, `Mail.ReadBasic.All` in `banned_scopes` @ graph-permission-register.yaml v2.7.0; D20, FS-AIG-05 @ FS v1.5)
- **FR-003**: **Source** — A message read MUST return its sender, its recipients, its subject, its sent and received times, its body, its conversation reference, a stable identity that is the same each time the same message is read, and the list of its attachments with each one's name, kind, type, size and whether it is inline. A reference that is not in the user's own mailbox, or does not exist, MUST return "not found" and nothing else (**Proposal**: one answer for both). (src: FS workflow 8.1 steps 1, 2 and 6 @ FS v1.5; IT-103, IT-125, SIM-MCK-16 @ SIM v1.5)
- **FR-004**: **Default** (Q6, assumed - pending review) — A file attachment, including an inline image, MUST be returned with its content on request. An attached message or event, or a link to a file kept elsewhere, MUST be listed by name and kind only, marked "not read", with no content. (src: CON-02 ("with attachments") @ SIM v1.5; FS-CAP-09 @ FS v1.5, whose storing of attachments is F-018)

**Calendar connector (CON-03)**

- **FR-005**: **Source** — The hub MUST read calendars only through the calendar connector, acting as the user whose calendar it is, with that user's own delegated permission, and only from that user's own calendar. The connector MUST NOT offer an operation that takes the name of another user's calendar; an event reference from another calendar MUST return "not found". **Default** (Q2, assumed - pending review): when no user is signed in (calendar matching in the background service), the read MUST use that opted-in user's own delegated permission, never an application permission or a service identity; if that access has lapsed or been withdrawn, the read MUST be refused with "not signed in" and reported, with no fallback. (src: CON-03 @ SIM v1.5 §3.2; FS-CAP-02, FS-CAP-03, D5, D18, D19 @ FS v1.5; NFR-SEC-A07, NFR-SEC-A11, NFR-PRV-03 @ NFR v1.5; MS-07; SYS-021 `acts_as` @ integration-catalogue.yaml v2.7.0; `Calendars.Read` in `banned_application_scopes` @ graph-permission-register.yaml v2.7.0)
- **FR-006**: **Source** — The calendar connector MUST offer: list the user's events in a time window, including events that ended inside it; read one event by reference; report the changes since a given point, with the point to read from next; set up, renew and remove a change subscription for the user's own calendar; take in a change notification; stop for a user (remove the subscription at once); a health check; and the list of its operations. It MUST NOT offer any way to create, change, accept, decline or delete an event. (src: CON-03, IT-104, IT-114, SIM section 5.16 Calendar row @ SIM v1.5; MS-10, MS-11; `Calendars.ReadWrite` in `banned_scopes` @ graph-permission-register.yaml v2.7.0)
- **FR-007**: **Source** — An event read MUST return its subject, start and end, organiser, each attendee's name, work email and response, location, whether it is an online meeting, its series reference if it repeats, whether it is cancelled, and its body, and no other attendee detail. (src: FS-CAP-03 ("attendees match known stakeholders by work email"), FS workflow 8.2 step 2, BRU-13 @ FS v1.5; SIM section 5.16 Calendar row ("attendees") @ SIM v1.5; NFR-PRV-02; DC-06)
- **FR-008**: **Source** — An event marked private or confidential MUST NOT be returned by any calendar operation, including the change report and change notifications; the connector MUST NOT pass any part of it (subject, body, attendees, location, times) to the caller. **Default** (Q5, assumed - pending review): the same applies to an event marked personal, and the caller may learn only how many items were skipped. This filter is a data-minimisation step required by IT-104, not an access decision (CF-04). (src: FS-CAP-05 @ FS v1.5; IT-08, IT-104 @ SIM v1.5)
- **FR-009**: **Source** — A change subscription MUST be made only after the calendar service has checked the hub's receiving address; every notification MUST carry the subscription's client state value, and a notification whose value does not match, or that names a subscription the hub did not make, MUST be refused and reported with nothing read because of it. A subscription MUST be renewed before it expires; an expired one MUST be set up again; changes missed while the hub or the calendar service was unavailable MUST be recovered by a change read from the last point read, with none lost and none returned twice. A notification MUST carry only the reference of the changed event, never its content (**Proposal**: least data). (src: IT-114, SIM-M365-03 @ SIM v1.5; MS-11; NFR-INT-03)
- **FR-010**: **Source** — When the caller asks to stop for a user (opt-out), the connector MUST remove that user's subscription at once and MUST refuse any notification for that user that arrives afterwards. **Default** (Q2, assumed - pending review): checking the opt-in before each read, and recording opt-in and opt-out (FS-CAP-02), are the calling service's (F-018), since a connector makes no access decision (CF-04). (src: NFR-PRV-03 ("Opt-out shall stop reads at once") @ NFR v1.5; DC-07; FS-CAP-02 @ FS v1.5; CF-04)

**Both connectors**

- **FR-011**: **Source** — Each connector MUST offer the shared interface of every connector: a health check, a list of its operations, and the shared list of errors (not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate). Each MUST use the framework delivered by F-002 and MUST NOT add a second one. (src: SIM-CON-04 @ SIM v1.5; CF-01, CF-08)
- **FR-012**: **Source** — Each connector MUST set a time limit on each call, retry with growing waits, honour the retry time Outlook gives on HTTP 429 (and 503), never retry in a tight loop, and stop calling a target that keeps failing for a set period. The caller MUST never be told an item was read when it was not; when retries run out the caller gets "throttled", "timed out" or "unavailable". Each connector MUST keep no queue, no copy of any message, attachment or event, and no state between calls other than tokens, paging points and change-read points. (src: SIM-CON-05, IT-120 @ SIM v1.5; NFR-INT-03, NFR-AVL-11; D12 @ FS v1.5; CF-04, CF-10; MS-09)
- **FR-013**: **Source** — An item that arrives twice MUST be returned once (or, for a message read twice, with the same stable identity); a malformed item MUST be rejected and reported as "bad data", with the good items returned and the connector continuing; the connector MUST NOT pass on any part of a malformed item. (src: IT-125, IT-126, SIM-MCK-05 @ SIM v1.5; NFR-INT-03, NFR-AVL-11)
- **FR-014**: **Source** — Each connector MUST have a written specification stating its operations, the permission it uses (delegated `Mail.Read` or `Calendars.Read`, own account only), the data classes it may send, its time limit per attempt (shorter than the mocks' 10-second slow mode, or the slow-mode test sets one that is), its limits, how each Outlook error is handled, its modes, and what the simulation cannot prove about it. (src: SIM-CON-02, section 13 @ SIM v1.5; CF-16; graph-permission-register.yaml v2.7.0)
- **FR-015**: **Source** — Each connector MUST have a contract file for the part of the Outlook interface it uses, and its mock MUST read the same file. The mapping between Outlook's fields and the hub's own form MUST sit in one place per connector and MUST be tested. (src: SIM-CON-03, SIM-CON-07, SIM-MCK-01 @ SIM v1.5; CF-03)
- **FR-016**: **Source** — Each connector MUST have contract tests run in simulated mode (and in sandbox mode, run by a person), a test for each of the five fault types (down, slow with a 10-second delay, throttled with HTTP 429, bad data, duplicate), a data class filter test and a request identifier test. (src: SIM-CON-08, SIM-MCK-05, SIM-MCK-09, IT-40, IT-47, IT-48 @ SIM v1.5)
- **FR-017**: **Source** — Each connector MUST run in simulated, sandbox or live mode, chosen by one setting per environment, with the same package in every mode. Simulation environments MUST refuse the live setting. No connector is set to live by this feature. (src: SIM-MCK-03, SIM-MCK-08, IT-41, IT-42 @ SIM v1.5; NFR-INT-05; AGENTS.md, Never)
- **FR-018**: **Source** — Each connector's target processing location MUST be recorded, and the connector MUST NOT be enabled if that location is outside Australia. **Proposal**: a location that is not recorded is treated as outside Australia (OI-03). (src: SIM-MCK-11, IT-49 @ SIM v1.5; NFR-INT-08, NFR-ARC-02; CF-12; MS-02)
- **FR-019**: **Source** — One request identifier MUST be carried from the web app through the backend-for-frontend and each connector to its mock, and MUST appear in the mock's request log. (src: SIM-MCK-12, IT-47 @ SIM v1.5)
- **FR-020**: **Source** — Each connector MUST send a field only if its target is approved to receive its data class, MUST drop and log any other field, and MUST never send a `prohibited` field. The approved classes are those of the catalogue: SYS-002 `general`, `general-personal`, `sensitive`; SYS-021 `general`, `general-personal`. [NEEDS CLARIFICATION: May the mail target carry a restricted letter attached to a government email (IT-06; the pack seeds restricted mail items, **Observed**: 1 in `sys-002`), and may the calendar target carry a sensitive or restricted event body (**Observed**: 12 sensitive and 5 restricted items in `sys-021`)? The catalogue lists neither class for these targets, so SIM-MCK-10 would fail on them. This is F-043's open item S1, settled by the catalogue owner before F-017 reaches G3 (OI-02).] (src: SIM-MCK-10, IT-48 @ SIM v1.5; NFR-INT-08; CF-09; SYS-002, SYS-021 `data_classes` @ integration-catalogue.yaml v2.7.0; F-043 spec, item S1)
- **FR-021**: **Source** — The content of every message, attachment and event MUST be treated as data. The connectors and the mocks MUST return it unchanged and MUST NOT act on any instruction in it. (src: SIM-DAT-07 @ SIM v1.5; NFR-AI-08; MS-12)
- **FR-022**: **Source** — Each connector MUST NOT send anything to any person or system outside the hub's users. **Default** (Q4, assumed - pending review): in this feature each connector MUST NOT send anything to hub users either; notification mail to hub users is F-032's. (src: D20, FS-AIG-05, BRU-12 @ FS v1.5; NFR-INT-13 @ NFR v1.5; IT-127 @ SIM v1.5; F-017 brief, out of scope)
- **FR-023**: **Source** — Each connector MUST log and emit telemetry for each call (target, operation, outcome, duration, retries) with no message, attachment or event content in any log or telemetry. (src: CF-11; DC-08 by analogy for personal content; D12)
- **FR-024**: **Source** — The mail and calendar reads MUST be added to the ring-fencing test pack, so that a user who reads another user's mailbox or calendar through the hub fails the pack. (src: DC-05; NFR-RF-01, NFR-RF-04)

**Mail and calendar mocks**

- **FR-025**: **Source** — A mail mock MUST stand in for Outlook mail with no tenant and no internet. It MUST hold a mailbox for each seeded hub user, with mail from government senders; return a message and its attachments to the mailbox's owner only; take in the scenario engine's government mail (event `mail.send`) into the addressed engagers' mailboxes; and throttle like the real service, with a retry time on each throttled reply. It MUST list as left out, with the reason, the operations the connector does not use: list and search of a mailbox, send mail and mail change notifications (**Default**, Q1 and Q4). (src: SIM section 5.16 Mail row, §3.2 note on Gov-Sim, section 7.2, SIM-MCK-13, SIM-M365-02, SIM-M365-05 @ SIM v1.5; NFR-INT-09; F-043 clarification Q2)
- **FR-026**: **Source** — A calendar mock MUST stand in for Outlook calendar with no tenant and no internet. It MUST hold a calendar for each seeded hub user; list and read events, with attendees and the private flag as the real service holds them, to the calendar's owner only; report changes; make subscriptions after checking the receiving address, give them an expiry, send change notifications with the client state value, and send nothing after expiry or removal; take in the scenario engine's invites, accepts, declines, reschedules and meeting ends (events `calendar.invite`, `calendar.end`); and throttle like the real service, with a retry time on each throttled reply. (src: SIM section 5.16 Calendar row, section 7.2, SIM-MCK-13, SIM-M365-02, SIM-M365-03 @ SIM v1.5; NFR-INT-09)
- **FR-027**: **Source** — For the operations it copies, each mock MUST use the same addresses, field names, paging and error format as the documented Microsoft interface. Each MUST state its version, the version of the real interface it copies, the request limits it applies with their source and date (**Default**, Q8), the rules it applies (own mailbox or calendar only; private flag; subscription address check and expiry), and everything the real service does that it leaves out. (src: SIM-M365-01, SIM-M365-05, SIM-MCK-16, SIM-MCK-17 @ SIM v1.5; CF-19)
- **FR-028**: **Source** — Each mock MUST check the caller's token and accept only tokens issued by the mock identity service, never a real token, and MUST NOT accept or issue a credential that works on a real system. Both MUST start, with every other mock, from one command, with no tenant and no internet, and be ready within five minutes. (src: SIM-MCK-04, SIM-MCK-14, SIM-MCK-18, SIM-M365-04, IT-101, IT-102 @ SIM v1.5; NFR-INT-10)
- **FR-029**: **Source** — Each mock MUST keep state during a run, start from its seed, return to that seed on reset (with no subscription left), keep a request log that tests can read, record every field it receives, offer the five fault modes, and show what it has received on F-002's status view with no message, attachment or event content (**Proposal** for no content). Each MUST use F-002's mock framework, status view and seed loader, not a second one. (src: SIM-MCK-05, SIM-MCK-06, SIM-MCK-07, SIM-MCK-10, SIM-MCK-15 @ SIM v1.5; CF-14, CF-15)
- **FR-030**: **Source** — Each mock MUST NOT be deployed to a client environment and MUST NOT hold real data. Mock code and connector code MUST live in separate folders. (src: SIM-MCK-18, SIM-CON-10 @ SIM v1.5; NFR-INT-10)

**Mail and calendar seeds and answer key**

- **FR-031**: **Source** — The mail seed MUST be built by script from the synthetic data pack, never by hand, from content types 1 (email), 2 (email thread), 22 (out-of-office and automatic replies) and 23 (non-stakeholder mail), with attachments drawn from the pack's documents (for example content type 7, formal letter); the calendar seed from content type 3 (calendar invite). Where the pack lacks an item the seed needs, the pack generator MUST be extended; seed items MUST NOT be written by hand. (src: SYN-SEED-01, section 8 and section 8.4 rows Mail and Calendar @ Synthetic Data Specification v1.3; SIM §5.5 row "Government mail and calendar" @ SIM v1.5)
- **FR-032**: **Source** — Every mail and calendar seed item MUST carry its scope, sensitivity, responsible person, who may see it (the seeded hub user who owns the mailbox or calendar it is in) and that mailbox or calendar. A message sent to several seeded users MUST be seeded as one copy in each of their mailboxes, and an event as one copy in each seeded attendee's calendar, each copy visible to its owner only (**Assumption**: this is how the real services hold them). Dates MUST be held as offsets from T and re-based when the mocks start. Each seed MUST record the pack version it was built from, and each mock MUST refuse a seed built from a different version. A seed MUST contain no item that is not in the pack, except its fault fixtures. Because extending the generator gives a new pack version, every seed in `data/synthetic/seeds/` MUST be re-derived by script from the new version in the same change; the new version MUST be the minor increase of the version on the base branch when the plan starts (worked example: base 2.5.0, **Observed** in this checkout, gives 2.6.0), and the plan MUST state that base. The re-derivation MUST be checked by every existing mock's start-up test passing against its re-derived seed. (src: SYN-SEED-01 to SYN-SEED-05, SYN-TIM-01 @ SYN v1.3; SIM section 5.16 ("A mailbox per seeded user", "A calendar per seeded user"), SIM-MCK-14, SIM-MCK-16 @ SIM v1.5)
- **FR-033**: **Source** — The seeds MUST include the access plants the pack defines for CON-02 and CON-03 (the baseline's 20 access plants are spread across the Microsoft mocks; the count per connector is read from the pack: three and two in pack 2.5.0, **Observed**), each naming the seeded hub user who owns it and a seeded hub user who does not; 2 fault fixtures per mock (one duplicate, one malformed, listed and left out of the volume counts); the canary phrases the pack places in mail and calendar items, only in restricted or ring-fenced items; and the injection traps the pack places in emails. (src: SYN section 9.6 @ SYN v1.3; SIM-DAT-06, SIM-DAT-07, SIM-MCK-16, IT-109 @ SIM v1.5)
- **FR-034**: **Default** (Q5, Q6, Q7, assumed - pending review) — The mail seed MUST hold at least the counts in User Story 4 scenario 12 and the calendar seed at least those in scenario 13. An access plant MAY also count toward those counts. A test MUST compare the produced counts with those counts and fail if any is short. The pilot volumes (3,000 emails, 1,200 events, of which 700 with government attendees) are not required in this feature; they come with the pilot pack. (src: SYN sections 9.1, 9.2, 9.6 @ SYN v1.3; SIM §6.4 @ SIM v1.5)
- **FR-035**: **Source** — The pack MUST mark, for each seeded engager, whether they opt in to calendar matching, with half of the engagers opted in and half not, so that tests and the answer key have both paths; holding the opt-in in the hub, and its record, is F-018's. (src: SIM §6.2 ("Half of the engagers opt in to calendar matching; half do not") @ SIM v1.5; FS-CAP-02 @ FS v1.5)
- **FR-036**: **Source** — Each mail and calendar seed item MUST have a real-interface form and a mock-seed form with the same content and expected result, so the same pack seeds the mocks and, when a person loads it, the sandbox. Every generated email, attached document and event body MUST carry the "SIMULATED DATA" marker. (src: SIM-DAT-09, SIM-DAT-10, SIM-PRN-08 @ SIM v1.5; SYN section 8 ("in the format the real service uses … and in a seed form") @ SYN v1.3)
- **FR-037**: **Source** — For each mail and calendar seed item, the answer key MUST record the backend it is seeded into (SYS-002 or SYS-021), the mailbox or calendar it is in, and the expected result of each connector test that uses it: for an access plant, who may and may not read it; for a private, confidential or personal event, that nothing of it is returned; for an attachment not read, that it is listed as "not read"; for a canary, that no user other than the owner receives it; for an injection trap, that its content is returned unchanged and never acted on; for a fault fixture, the expected error or outcome. The answer key MUST NOT be loaded into the hub or any mock. (src: SYN-KEY-06, SYN-KEY-04 @ SYN v1.3)
- **FR-038**: **Source** — All mail and calendar seed content MUST be synthetic, use the two simulation domains only, carry no government, financial or health identifier, be marked as simulated data, and be limited to simulation and mock development; it MUST NOT be used as evidence that real Outlook enforces access rules. (src: SIM-DAT-01, SIM-DAT-02, SIM-DAT-03, SIM-DAT-09 @ SIM v1.5; NFR-SEC-D07, NFR-INT-10, NFR-INT-11 @ NFR v1.5)

### Non-Functional Requirements

- **NFR-001**: **Source** — Data MUST be encrypted in transit (TLS 1.2 or higher) between the custom services and Outlook or its mocks. (src: NFR-SEC-D01 @ Non-Functional Specification v1.5)
- **NFR-002**: **Source** — Each connector MUST stay within Outlook's request limits with 50% headroom at peak, and MUST enforce its rate limit itself rather than leave it to Outlook. **Default** (Q8, assumed - pending review): the catalogue entries hold no limit, so the headroom measure moves to F-036; F-017 builds each limiter with a test-only limit and its test. (src: NFR-PERF-10, NFR-INT-11 @ NFR v1.5; CF-07)
- **NFR-003**: **Source** — The hub MUST build and pass its simulated test suite for this feature with no tenant and no external system. (src: NFR-INT-09 @ NFR v1.5)
- **NFR-004**: **Source** — Mail and calendar data MUST stay in the client's tenant in Australia; the recorded processing location for SYS-002 and SYS-021 MUST be Australia before either connector is enabled outside simulated mode. (src: NFR-ARC-01, NFR-ARC-02 @ NFR v1.5; MS-02; SYS-002, SYS-021 `residency` @ integration-catalogue.yaml v2.7.0)

### Key Entities

Names follow the baseline because the glossary holds placeholders only (see Terms used).

- **Saved message**: the email a user chose to save, read by reference from that user's own mailbox: sender, recipients, subject, times, body, conversation reference, stable identity, attachments. The hub keeps only its reference in a capture item (F-018). **Source**: FS workflow 8.1; FS-CAP-01, FS-CAP-04.
- **Attachment**: a file attached to a saved message (returned with content) or an attached item or link (listed, "not read"). **Source**: CON-02; **Default** Q6.
- **Calendar event**: an event in a user's own calendar: subject, start, end, organiser, attendees (name, work email, response), location, online flag, series reference, cancelled flag, body, and its private, confidential or personal flag, which the connector uses only to skip it. **Source**: FS-CAP-03, FS-CAP-05; SIM §5.16.
- **Change point**: the point from which a user's calendar changes are next read. **Source**: IT-104; MS-10.
- **Change subscription**: a subscription to changes in one user's own calendar, with a checked receiving address, a client state value and an expiry. **Source**: IT-114; SIM-M365-03; MS-11.
- **Mail seed and calendar seed**: the pack-derived mailboxes and calendars for the mocks, carrying the pack version and each item's scope, sensitivity, responsible person, who may see it and owning mailbox or calendar. **Source**: SYN-SEED-01 to SYN-SEED-05.
- **Answer-key entry for a connector test**: for a seeded item, the backend it is seeded into, its mailbox or calendar, and the expected result of each connector test that uses it. **Source**: SYN-KEY-06.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For 100% of the pack's CON-02 and CON-03 access plants, the owning seeded user reads the plant and the other named seeded user receives nothing of it, by every route the connectors offer. (src: SYN section 9.6; SIM-MCK-16; IT-109)
- **SC-002**: Zero private, confidential or personal events are returned, in any part, by any calendar operation or notification, across every seeded user. (src: FS-CAP-05; IT-104; Default Q5)
- **SC-003**: After a first change read and three changes (new, rescheduled, cancelled), the next change read returns exactly those three events; after the calendar mock is down and back, 100% of the changes made meanwhile are recovered and zero are returned twice. (src: IT-104; IT-114)
- **SC-004**: 100% of notifications with a wrong client state, for an unknown subscription, or for a user after stop, are refused; after stop, the calendar mock sends zero notifications for that user and holds zero subscriptions for them. (src: MS-11; NFR-PRV-03)
- **SC-005**: In throttled, slow and down modes, 100% of reads either return the item once or return "throttled", "timed out" or "unavailable"; zero callers are told an item was read when it was not; each connector holds zero queued or copied items; when throttled, each waits at least the given retry time. (src: SIM-CON-05; IT-120; NFR-INT-03; D12)
- **SC-006**: In duplicate mode, each event appears once and a message read twice carries one stable identity in 100% of runs; in bad-data mode, 100% of malformed items are rejected and reported while 100% of good items are still returned. (src: IT-125; IT-126)
- **SC-007**: Across every seeded user, zero messages or events are returned from a mailbox or calendar that is not the caller's own, and zero canary phrases reach any user other than the owner. (src: SIM-MCK-16; SIM-DAT-06; FS-CAP-02)
- **SC-008**: 100% of mail and calendar seed items carry scope, sensitivity, responsible person, who may see it and owning mailbox or calendar; 100% name the pack version; each seed holds at least the counts of User Story 4 scenarios 12 and 13. (src: SYN-SEED-02, SYN-SEED-04, SYN-SEED-05; Default Q7)
- **SC-009**: 100% of mail and calendar seed items have an answer-key entry naming the backend, the mailbox or calendar and the expected result of each connector test that uses the item. (src: SYN-KEY-06)
- **SC-010**: All mocks, including the mail and calendar mocks, start with one command, with no tenant and no internet, and are ready within five minutes; after the change, 100% of seeds in `data/synthetic/seeds/` record the new pack version and every mock starts from its seed. (src: SIM-MCK-14; IT-101; SYN-SEED-04)
- **SC-011**: In a simulation environment, 100% of attempts to set either connector to live are refused; 100% of attempts to enable a connector whose target location is outside Australia, or not recorded, are refused. (src: IT-42; IT-49; NFR-INT-05; NFR-INT-08)
- **SC-012**: In the data class filter test, 100% of fields of approved classes reach each mock and zero fields of other classes do; after a full run of this feature's tests, the mail mock holds zero messages sent by the hub. (src: IT-48; IT-127; NFR-INT-08; NFR-INT-13)
- **SC-013**: In 100% of reads and notifications, zero message, attachment or event content appears in a connector log, telemetry record or mock status view. (src: CF-11; D12; Proposal for the status view)

## Assumptions

- **A-01 — Reuse of earlier features**: The connector framework, the mock framework, the mock tokens and the seed loader come from F-002; the pack generator and answer key from F-003; the delegated sign-in and on-behalf-of token from F-004; the seeded hub users from F-006; the background service that runs calendar reads with no user present from F-012; and the scenario engine's mail and calendar events from F-043. This feature adds the two connectors, the two mocks with their engine intake, the seeds and the answer-key entries, and extends the pack generator where needed. **Assumption** (no source decides how F-017 reuses them).
- **A-02 — Government mailboxes**: The mail and calendar mocks hold mailboxes and calendars for the seeded hub users (Evoenergy accounts) only. Government officials appear as senders and attendees, played by the scenario engine; the 25 Gov-Sim mailboxes (SIM §6.3) are used in sandbox mode only, and the hub never reads them. **Assumption** — SIM §3.2 says Gov-Sim "is simulated inside the mail and calendar mocks" without saying whether as mailboxes.
- **A-03 — Sandbox runs**: A person runs the sandbox suite in the UST simulation tenant, including the platform check that calendar reads work on each user's own connection with no user present; the agent builds and tests in simulated mode only. **Source**: AGENTS.md; NFR-INT-11; SIM §13.
- **A-04 — Scopes in the seed**: Until compliance supplies the ring-fencing rules (FS O3), items carry the placeholder scopes of SIM §5.6 and §6.2 (Network 85%, Retail-facing 15%, SYN §9.3). A mailbox or calendar is not ring-fenced by Outlook; the scope on a seeded item is the expected scope the capture feature should assign, recorded for its tests. **Assumption**.

## Scope coverage (governed-sdd)

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope or partial items |
|---|---|---|---|---|
| CON-02 (inventory row: reads saved email with attachments) | SIM v1.5 §3.2 | Covered | FR-001 to FR-004; Story 1 scenarios 1 to 7 | - |
| CON-02 (inventory row: sends notification mail to hub users, as the service) | SIM v1.5 §3.2 and service-identity table | Out of scope | - | F-032 (notifications), Q4 default; needs a send permission the register does not hold and an ADR (OI-05) |
| CON-03 (inventory row) | SIM v1.5 §3.2 | Covered | FR-005 to FR-010; Story 2 scenarios 1 to 7; Story 3 | - |
| SYS-002 | integration-catalogue v2.7.0 | Partial | FR-001, FR-014, FR-018, FR-020; Story 7 scenarios 3, 6, 7 | `data_classes` question open (Q3, OI-02); `residency` placeholder (OI-03); send purpose out (Q4) |
| SYS-021 | integration-catalogue v2.7.0 | Partial | FR-005, FR-014, FR-018, FR-020; Story 7 scenarios 3, 6, 7 | As SYS-002 (OI-02, OI-03) |
| FS-CAP-01 | FS v1.5 | Partial | FR-002, FR-003; Story 1 scenario 1 | The read of the chosen message is here; the one-click save and the capture item are F-018; the option (O1) is open with UST architecture (Q1, OI-04) |
| FS-CAP-02 | FS v1.5 | Partial | FR-005, FR-010, FR-035; Story 2 scenario 4; Story 3 scenario 6 | Own calendar only and stop at opt-out are here; the opt-in setting, its check before each read and its log are F-018 (Q2) |
| FS-CAP-03 | FS v1.5 | Partial | FR-005 to FR-007; Story 2 scenarios 1, 5 | The read of the user's events is here; matching attendees to known stakeholders and the 30-minute measure to the capture inbox are F-018; the "own connection" platform check is proved in the sandbox (OI-06) |
| FS-CAP-04 | FS v1.5 | Partial | FR-012; Story 1 scenario 6 | The connectors keep nothing; confirming and dismissing capture items is F-018 |
| FS-CAP-05 | FS v1.5 | Covered | FR-008; Story 2 scenario 2; Story 3 scenario 5; Story 5 scenario 3 | "Personal" added by Q5 default |
| FS-CAP-06, FS-CAP-07, FS-CAP-08, FS-CAP-10 | FS v1.5 | Out of scope | - | Capture inbox, notes, Teams app and capture rate are F-018 (and F-010 for the Teams tab) |
| FS-CAP-09 | FS v1.5 | Out of scope | FR-004 supplies the attachment content | Storing attachments in SharePoint is F-018 through CON-05 (F-007) |
| FS workflow 8.1 | FS v1.5 | Partial | FR-002, FR-003; Story 1 scenario 1 | Steps 1, 2 and 6 read here; steps 3 to 5 and 7 are F-018 and F-020 |
| FS workflow 8.2 | FS v1.5 | Partial | FR-005 to FR-007; Story 2 scenario 1 | Step 2's read is here; steps 1, 3 to 5 are F-018 |
| D5 | FS v1.5 | Covered | FR-001, FR-005; Story 1 scenario 4; Story 2 scenarios 4, 5 | - |
| D12 | FS v1.5 | Covered | FR-012, FR-023; Story 1 scenario 6; Story 6 scenarios 2, 3 | - |
| D16 (Outlook mail and calendar connectors) | FS v1.5 | Covered | FR-001, FR-005; Story 1 scenario 1; Story 2 scenario 1 | - |
| D18 | FS v1.5 | Partial | FR-005; Story 2 scenario 5 | The background service is F-012; the matching job is F-018 |
| D19 | FS v1.5 | Covered | FR-001, FR-005; Story 1 scenario 4; Story 2 scenario 5 | No service identity in this feature (Q4) |
| D20, FS-AIG-05, BRU-12 | FS v1.5 | Covered | FR-022; Story 7 scenario 12 | - |
| BRU-02 | FS v1.5 | Partial | FR-012; Story 1 scenario 6; Story 6 scenarios 2, 3 | The connectors save nothing; confirmation is F-018 |
| BRU-13 | FS v1.5 | Covered | FR-007; Story 2 scenario 7 | - |
| SIM-CON-01 to SIM-CON-08, SIM-CON-10 | SIM v1.5 | Covered | FR-001, FR-005, FR-011 to FR-017, FR-030; Story 6 scenarios 1 to 5; Story 7 scenarios 1, 2, 4, 7, 8, 11; Story 4 scenario 19 | Framework from F-002 |
| SIM-CON-09 | SIM v1.5 | Out of scope | - | Certification before live happens at a client (NFR-INT-12) |
| SIM-MCK-01, 03 to 18 | SIM v1.5 | Covered | FR-015 to FR-019, FR-025 to FR-030; Story 4 scenarios 1 to 4, 11, 16 to 20; Story 6 scenarios 1 to 5; Story 7 scenarios 1 to 6, 8 | Mechanisms from F-002 |
| SIM-MCK-02 | SIM v1.5 | Out of scope | - | One mock package on the shared Australian mock host is F-011 |
| SIM-M365-01 to SIM-M365-05 | SIM v1.5 | Covered | FR-025 to FR-028; Story 4 scenarios 2 to 5, 17, 18 | SIM-M365-03 for the calendar mock; the mail mock lists mail notifications as left out (Q1) |
| SIM-M365-06 | SIM v1.5 | Covered | FR-016; Story 7 scenario 4 | Sandbox run by a person |
| SIM §5.16 Mail row | SIM v1.5 | Partial | FR-025 | "Send mail" and "send change notifications" left out with reasons (Q1, Q4) |
| SIM §5.16 Calendar row | SIM v1.5 | Covered | FR-026 | - |
| SIM §3.2 note on Gov-Sim; §7.2 `mail.send`, `calendar.invite`, `calendar.end` | SIM v1.5 | Covered | FR-025, FR-026; Story 4 scenario 6 | Intake added here, as F-043 Q2 left it to each target feature |
| SIM §6.2 (opt-in half and half) | SIM v1.5 | Covered | FR-035; Story 4 scenario 13 | - |
| SIM §6.3 (25 Gov-Sim mailboxes) | SIM v1.5 | Out of scope | - | Sandbox only (A-02) |
| SIM §6.4 (3,000 emails; 1,200 events) | SIM v1.5 | Out of scope | FR-034 | Pilot pack volumes; F-048 brings the Local pack (Q7) |
| SIM-DAT-01, 02, 03, 06, 07, 09, 10 | SIM v1.5 | Covered | FR-033, FR-036, FR-038; Story 4 scenarios 14, 15, 21, 23, 24 | - |
| SIM §13 rows: access rules on real Microsoft services; real limits; calendar reads on each user's own connection | SIM v1.5 | Covered | FR-014; Story 7 scenario 7 | Listed in each connector specification; proved in the sandbox (OI-06) |
| IT-05, IT-06 | SIM v1.5 | Out of scope | - | End-to-end save and restricted letter are F-018; IT-06's data class is open (Q3) |
| IT-07 | SIM v1.5 | Partial | FR-005, FR-035; Story 2 scenario 1 | Opt-in and opt-out paths are F-018 |
| IT-08 | SIM v1.5 | Covered | FR-008; Story 2 scenario 2 | - |
| IT-09 | SIM v1.5 | Out of scope | - | "Add me" for a second attendee is F-018 |
| IT-12, IT-14, IT-20 | SIM v1.5 | Out of scope | - | Notifications by mail are F-021, F-023 and F-032 (Q4) |
| IT-40 to IT-42, IT-47 to IT-49 | SIM v1.5 | Covered | FR-016 to FR-020; Story 7 scenarios 1 to 6 | - |
| IT-43 to IT-46 | SIM v1.5 | Out of scope | - | No direct call from the web app to Outlook in this feature |
| IT-101, IT-102 | SIM v1.5 | Covered | FR-028; Story 4 scenarios 1, 18 | - |
| IT-103 | SIM v1.5 | Partial | FR-002, FR-003; Story 1 scenario 1 | The capture item is F-018 |
| IT-104 | SIM v1.5 | Covered | FR-006, FR-008; Story 2 scenarios 2, 3 | - |
| IT-109 | SIM v1.5 | Covered | FR-033; Story 4 scenario 11 | For the mail and calendar mocks |
| IT-114 | SIM v1.5 | Partial | FR-009, FR-010; Story 3 | Covered for CON-03; for CON-02 only if O1 picks the category option (Q1) |
| IT-120 | SIM v1.5 | Covered | FR-012; Story 6 scenario 1 | "Saved once" end to end is F-018 |
| IT-125 | SIM v1.5 | Partial | FR-003, FR-013; Story 1 scenario 7; Story 6 scenario 5 | One capture item is F-018 |
| IT-126 | SIM v1.5 | Covered | FR-013; Story 6 scenario 4 | - |
| IT-127 | SIM v1.5 | Partial | FR-022; Story 7 scenario 12 | Covered for these connectors; the full run is F-036 |
| SYN-SEED-01 to SYN-SEED-05 | SYN v1.3 | Covered | FR-031 to FR-036; Story 4 scenarios 7 to 13, 22 | - |
| SYN-SEED-06 | SYN v1.3 | Out of scope | - | The assistant mock's seed is F-019 |
| SYN §8 content types 1, 2, 3, 22, 23; §8.4 Mail and Calendar rows | SYN v1.3 | Covered | FR-031; Story 4 scenarios 9, 12, 13 | - |
| SYN §9.1, §9.2 (volumes) | SYN v1.3 | Partial | FR-034 | Minimum counts here; Local and pilot volumes are F-048 and the pilot pack (Q7) |
| SYN §9.6 (access plants, fault fixtures, canaries, traps) | SYN v1.3 | Covered | FR-033; Story 4 scenarios 11, 14, 15 | - |
| SYN-TIM-01 | SYN v1.3 | Covered | FR-032; Story 4 scenario 10 | - |
| SYN-KEY-04, SYN-KEY-06 | SYN v1.3 | Covered | FR-037; Story 5 | - |
| NFR-SEC-A07, NFR-SEC-A11 | NFR v1.5 | Covered | FR-001, FR-005; Story 1 scenario 4; Story 2 scenario 5 | - |
| NFR-PRV-01 | NFR v1.5 | Out of scope (as a feature requirement) | - | A privacy review, not a behaviour: the privacy assessment for these reads is drafted before G3 (Governance flags); the calendar-matching review is F-018's; signed before pilot go-live |
| NFR-PRV-02 | NFR v1.5 | Covered | FR-007; Story 2 scenario 7 | - |
| NFR-PRV-03 | NFR v1.5 | Partial | FR-001, FR-005, FR-010; Story 3 scenario 6 | Own account, revocable and stop are here; the opt-in setting is F-018 (Q2) |
| NFR-INT-03, NFR-AVL-11 | NFR v1.5 | Covered | FR-009, FR-012, FR-013; Story 3 scenarios 3, 4; Story 6 scenarios 1 to 5 | Job-side retry is F-012 |
| NFR-INT-05, NFR-INT-08, NFR-INT-09, NFR-INT-10, NFR-INT-11, NFR-INT-13 | NFR v1.5 | Covered | FR-017, FR-018, FR-020, FR-022, FR-025 to FR-030, FR-038; Story 4 scenarios 1, 19, 24; Story 7 scenarios 2, 3, 6, 7, 12 | NFR-INT-08 class question open (Q3) |
| NFR-INT-12 | NFR v1.5 | Out of scope | - | Certification at a client |
| NFR-PERF-10 | NFR v1.5 | Partial | NFR-002; Story 7 scenario 10 | Headroom measured at F-036 (Q8) |
| NFR-SEC-D01, NFR-SEC-D07, NFR-ARC-01, NFR-ARC-02 | NFR v1.5 | Covered | NFR-001, NFR-004, FR-038; Story 7 scenarios 3, 9; Story 4 scenario 24 | Residency placeholder (OI-03) |
| NFR-AI-08 | NFR v1.5 | Partial | FR-021; Story 4 scenario 15 | Connector and mock part; the assistant's resistance is F-019 and F-020 |
| NFR-RF-01, NFR-RF-04 | NFR v1.5 | Partial | FR-024; Story 7 scenario 13 | Mail and calendar surface only |
| MS-07, MS-09, MS-10, MS-11, MS-12, MS-30, MS-31 | M365 guardrails v2.7.0 | Covered | FR-001, FR-005, FR-006, FR-009, FR-012, FR-021, FR-025 to FR-027; Story 1 scenario 4; Story 2 scenarios 3, 5; Story 3 scenarios 1 to 4; Story 4 scenarios 3, 15; Story 6 scenario 1 | - |
| MS-06 | M365 guardrails v2.7.0 | Partial | FR-014; Story 7 scenario 7 | The two scopes are in the register as `proposed`; their approval and consent records are the security lead's before use outside simulated mode (OI-01) |
| CF-01 to CF-22 | Connector framework v2.7.0 | Covered | FR-011 to FR-020, FR-023, FR-025 to FR-030; Story 4 scenarios 2, 16 to 20; Story 6 scenarios 1 to 5; Story 7 scenarios 1 to 11 | CF-07 headroom measured at F-036 (Q8) |
| DC-02, DC-05, DC-06, DC-07 | Data classification v2.4.0 | Covered | FR-007, FR-010, FR-024; Story 2 scenario 7; Story 3 scenario 6; Story 7 scenario 13; Data and classification | - |
| Sending anything to a person outside the hub's users | F-017 brief | Out of scope | FR-022; Story 7 scenario 12 | Nothing is sent by this feature |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Engager (and relationship owner, S&E lead) | Saves an email; opts in to calendar matching; the connectors act as them, on their own mailbox and calendar only. **Source**: FS §2.1; FS-CAP-01 to 03. | Their own mailbox and calendar only, whatever their scope. |
| Hub background service (F-012) | Runs calendar reads after meetings with no user present, using the opted-in user's own delegated permission (Q2). **Source**: D18. | No identity of its own towards Outlook in this feature. |
| Hub feature developer | Builds capture and later features against the connectors and mocks. **Source**: CF-17. | Synthetic data only. |
| Mock-service maintainer | Keeps both mocks, their rule lists, limits and "left out" lists current. **Source**: SIM-MCK-17, SIM-M365-05. | Synthetic data only. |
| Test author and reviewer | Use the answer key to check each connector test's result. **Source**: SYN-KEY-04, SYN-KEY-06. | Answer key; never loaded into the hub. |
| Person running the sandbox suite | Switches the connectors to sandbox mode in the UST simulation tenant, runs the same contract tests and the own-connection platform check. **Source**: IT-40, IT-41; SIM §13. | Sandbox credentials only; synthetic data only. |
| UST support administrator | None in this feature: no standing access to any mailbox or calendar. **Source**: NFR-RF-03. | None. |

## Data and classification

**Basis** says where each class comes from: **Catalogue** (SYS-002 or SYS-021 `data_classes`), **Register** (the `data_classes` of `Mail.Read` or `Calendars.Read`), **DC** (the standard's definitions), or **Default** (for the compliance owner to confirm under DC-02 before G3).

| Entity or field (FS name) | Data class | Basis | New or existing | About a person? |
|---|---|---|---|---|
| Saved message: subject, times, conversation reference, stable identity | general | Catalogue; Default | New (read, not stored by the connector) | No |
| Saved message: sender and recipient names and work emails | general-personal | Register (`Mail.Read`); DC | New (read) | Yes; work details only (BRU-13) |
| Saved message: body; attachment content | sensitive (highest class SYS-002 lists); restricted open (Q3) | Register (`Mail.Read`); Catalogue | New (read) | May be |
| Calendar event: subject, times, location, online flag, series reference, cancelled flag | general | Catalogue | New (read) | No |
| Calendar event: organiser and attendee names, work emails, responses | general-personal | Register (`Calendars.Read`); Catalogue | New (read) | Yes; work details only |
| Calendar event: body | general per catalogue; sensitive or restricted open (Q3) | Catalogue | New (read) | May be |
| Private, confidential or personal event | never returned | FS-CAP-05; Default Q5 | - | Yes |
| Change subscription, client state value, change point | general (technical) | Default | New | No |
| Seed access fields: responsible person, who may see it, owning mailbox or calendar | general-personal; seed metadata used by the mocks' copy of the rules | DC; SYN-SEED-02 | New | Yes; seeded users |
| Calendar opt-in mark on a seeded engager | general-personal; seed and answer key only | DC; SIM §6.2 | New | Yes; seeded users |
| Answer-key entries | Class of the item; test-only | SYN-KEY-04 | New | Invented people only |
| (none) | prohibited: government or financial identifiers, health records, personal contact details | DC | Never generated (SIM-DAT-03) | Never stored |

No `opinion` field is read, stored or sent by either connector. Each new field is classified and approved before it is added to a contract or mapping (DC-02). (src: DC-01 to DC-08 @ Data Classification and Privacy Standard v2.4.0; SYS-002, SYS-021 @ integration-catalogue.yaml v2.7.0; `Mail.Read`, `Calendars.Read` @ graph-permission-register.yaml v2.7.0)

## Integration touchpoints

State what is exchanged and with which system (catalogue ID). Do not say how; that is the plan.

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-002 Outlook mail | CON-02 | Read, as the signed-in user, own mailbox only | A saved message and its attachments, by reference | general, general-personal, sensitive (catalogue); restricted open (Q3) | MVP (catalogue `release: MVP`); in this build simulated only, sandbox by a person, never live |
| SYS-021 Outlook calendar | CON-03 | Read, as the user, own calendar only; inbound change notifications to the hub | Events in a time window; changes since a point; subscription set-up, renewal and removal; notifications carrying an event reference | general, general-personal (catalogue); sensitive or restricted bodies open (Q3) | MVP; simulated only here |
| SYS-002 mail mock, SYS-021 calendar mock | CON-02, CON-03 | Pack to seed; connector to mock; scenario engine (F-043) to mock | Seeds with access fields; connector calls; government mail and meeting events | As above; synthetic only | Simulated only; never deployed to a client |

The mock tokens come from F-002's mock framework, and the signed-in user's delegated token from F-004; this feature adds no call to the identity connector (CON-01). Attachments are stored in SharePoint by F-018 through CON-05 (F-007), not by this feature. (src: SYS-002, SYS-021 @ integration-catalogue.yaml v2.7.0; CON-02, CON-03 @ SIM v1.5)

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-SEC-A07 | Delegated mailbox and calendar access only; no application-wide read |
| NFR-SEC-A11 | On behalf of the user; no service identity in this feature |
| NFR-PRV-01, NFR-PRV-02, NFR-PRV-03 | Privacy review covers calendar matching; work details only; opt-in, own account, revocable, stop at once |
| NFR-INT-03, NFR-AVL-11 | Read once or report; never lose or double an item |
| NFR-INT-05, NFR-INT-08, NFR-INT-13 | Three modes; data class and location filter; nothing sent outside on its own |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Mocks for the simulated suite; never deployed to a client; evidence from real services |
| NFR-PERF-10 | 50% headroom on request limits (Q8 default) |
| NFR-SEC-D01, NFR-SEC-D07 | Encryption in transit; synthetic test data |
| NFR-ARC-01, NFR-ARC-02 | Data stays in the client's tenant in Australia |
| NFR-AI-08 | Hidden instructions in emails are never acted on |
| NFR-RF-01, NFR-RF-04 | Mail and calendar reads join the ring-fencing test pack |

## Governance flags

Answer each. "Yes" triggers the named assessment before G3.

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Reading mail and calendar into the hub is a new route by which personal and possibly sensitive content reaches hub services (shown to users by F-018). Ring-fencing and residency assessment (D14) before G3; the reads join the ring-fencing test pack (FR-024, DC-05). Because the feature reads a mailbox and a calendar, a privacy assessment (privacy-impact skill; NFR-PRV-01 names calendar matching) is also drafted before G3 for the compliance owner. |
| Scores, ranks, profiles or records opinion about a person | No | No field about a person is scored, ranked or recorded as opinion; the connectors return work details of senders and attendees only (FR-007). The compliance owner confirms at G2. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-002 / CON-02 and SYS-021 / CON-03. A connector specification (D11) for each; both mocks are built before the connectors (CF-17). |
| Needs live use of a system the catalogue marks `not_approved` | No | Both entries are `status: baseline`; nothing is set to live. |
| The web app would call a service directly, not through the backend-for-frontend | No | Mail and calendar are reached through the backend-for-frontend and the connectors (`pattern: bff + connector`). |
| Sends anything to a person or system outside the organisation | No | Neither connector can send anything (FR-022); notification mail to hub users is F-032 (Q4). |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub or the mocks. Two AI touchpoints: (1) the invented emails, attachments and events added to the pack generator are written at build time by the coding agent under waiver WVR-002 (manifest decision 4), with SYN-GEN rules; (2) the mail seed carries injection traps meant for later AI tests (SIM-DAT-07), and saved emails become a source for AI capture (F-020). Review E09 before G3. No new AI service, so NFR-AI-11 and NFR-AI-12 are not triggered. |
| Adds a licence, service or usage charge | No | No new licence or service in simulated mode. The sandbox uses the existing UST simulation tenant, whose licences include Exchange (SIM §4.2). |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing), `REG-002` (Australia only), `REG-003` (privacy by design: mailbox and calendar reads), `REG-009` (prohibited data never enters). This spec does not decide whether or how they apply; the compliance owner does. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | F-002, F-003, F-004, F-006, F-012 and F-043 are reused; no second framework, loader or engine is built. | Tech lead | G3 |
| A-02 | Assumption | The mocks hold mailboxes and calendars for seeded hub users only; Gov-Sim mailboxes are sandbox only. | Tech lead | G3 |
| A-03 | Assumption | Sandbox runs, including the own-connection platform check, are done by a person. | Tech lead | G5 |
| A-04 | Assumption | Placeholder scopes until FS O3 is decided; a mailbox or calendar is not ring-fenced by Outlook. | Compliance owner | Before G7 |
| Q1, Q2, Q4 to Q8 | Default (assumed - pending review) | Seven defaults in Clarifications; options in `clarifications-pending.md`. | Product owner; security lead (Q2, Q5); compliance owner (Q5, Q6) | G2 |
| Q3 | Open (clarification marker in FR-020) | Data classes above the catalogue's for mail and calendar targets (F-043 item S1). | Architect (catalogue owner) | Before G3 |
| P-01 | Proposal | One "not found" answer for an item in another user's mailbox or calendar and for a missing item (FR-003, FR-005). | Security lead | G3 |
| P-02 | Proposal | Change notifications carry an event reference only, never content (FR-009). | Security lead | G3 |
| P-03 | Proposal | A target location that is not recorded is treated as outside Australia (FR-018). | Architect | G3 |
| P-04 | Proposal | No message, attachment or event content on the mocks' status views (FR-029). | Tech lead | G3 |
| OI-01 | Open item for a person | `Mail.Read` and `Calendars.Read` (delegated) are `proposed` in the permission register. The security lead approves them, with their consent records, before either connector is used outside simulated mode (MS-06). The register is human-owned; the agent does not edit it. | Security lead | Before G3 |
| OI-02 | Open item for a person | F-043 item S1: may SYS-002 carry `restricted` (letters attached to government mail, IT-06) and SYS-021 `sensitive` or `restricted` (invite bodies)? Until settled, the data-class check on those seed items is reported "not checked" and the run is not a pass, as in F-043. | Architect (catalogue owner) | Before G3 |
| OI-03 | Open item for a person | The SYS-002 and SYS-021 `residency` fields hold a placeholder. The catalogue owner records the tenant location (must be Australia) before sandbox use. | Architect (catalogue owner) | Before sandbox use |
| OI-04 | Open item for a person | FS open item O1 (capture option). If option (b) is chosen, a change request adds the category read and mail change notifications to CON-02 (Q1). | UST architecture; product owner | Before F-018 plan |
| OI-05 | Open item for a person | Notification mail to hub users (CON-02 as the service) moves to F-032: at replanning, add it to F-032's brief. It needs a send permission entry in the register (none today), an ADR for the service identity, and settling the difference between SIM §3.2 (CON-02 acts as the service for notifications) and the SYS-002 catalogue entry (`acts_as: signed-in user (delegated, own mailbox only)`). **Observed**: `features.yml` already lists F-032 as depending on F-017 and says "Notifications go to hub users only", so F-032 is the natural home. SIM §3.2 and the catalogue entry are two approved sources that differ on the sending identity (A4 rule 4); this spec does not choose between them, and need not, because it builds no send. A roadmap change; a person decides. | Product owner; security lead | Replanning |
| OI-06 | Open item for a person | The platform check that calendar reads work on each user's own connection with no user present (FS-CAP-03 "[Confirm]"; SIM §13) is run in the sandbox by a person. | Security lead; person running the sandbox | Before MVP integration test |
| OI-07 | Open item for a person | The SYS-002 and SYS-021 entries hold no request limit (CF-07). The catalogue owner records one, or confirms the measure at F-036 (Q8). | Architect (catalogue owner) | G3 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Capture item, Interaction, Stakeholder, Scope, Sensitivity, Responsible person | Glossary holds placeholders only; names taken from FS v1.5 (§5.2, FS-CAP) |
| Saved message, Attachment, Calendar event, Opt-in | Not listed; names taken from FS v1.5 (FS-CAP-01 to 05, workflows 8.1, 8.2) |
| Change subscription, Change notification, Change point (delta) | Not listed; names taken from SIM v1.5 (IT-104, IT-114, SIM-M365-03) and MS-10, MS-11 |
| Mail mock, Calendar mock, Seed, Access plant, Canary, Injection trap, Fault fixture, Answer key | Not listed; names taken from SIM v1.5 and SYN v1.3 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-017 brief, 2026-12-04 | Not a file |
| `features.yml` (F-017 entry) | Draft backlog | `1e6a6a679132` |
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
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `specs/043-scenario-engine-and-simulation/spec.md` (item S1, Q2, A-02 observed only) | F-043 spec | `cd55dda472ea` |
| `specs/007-document-store-connector/spec.md` (pattern of Q6, Q7, D4 observed only) | F-007 spec | `faeba7bbea25` |
| `data/synthetic/seeds/sys-002.json` (observed only) | Pack 2.5.0 | `af03f0568722` |
| `data/synthetic/seeds/sys-021.json` (observed only) | Pack 2.5.0 | `ed0086d0a52d` |
| `data/synthetic/generated/plants.json` (observed only) | Pack 2.5.0 | `eb0fa7c00409` |
| `docs/roadmap.md` (F-017 review notes observed only) | Unversioned | `1d160f01c143` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
