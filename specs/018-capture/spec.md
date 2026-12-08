# Feature Specification: Capture

**Feature Branch**: `sdd/F-018`

**Created**: 2026-12-08

**Status**: Draft, for review at G2

**Input**: User description: "Feature F-018 - Capture. Create the feature with --number 18 --short-name capture. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.4. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-08. "(decided - coordinator under DLG-001, 8 Dec 2026)" marks a decision of the coordinator agent, acting as product owner delegate (`review/spec-feedback-1.md`). It is not the product owner's own decision, and the product owner reviews it before any push and before G7. DLG-001 does not delegate changes to security controls or data handling: where a decision touches one, it is the most restrictive option and is also listed as an open item. "Review note" cites the F-018 line of `docs/roadmap.md`, where earlier features' reviews left items for this feature.

## Clarifications

### Session 2026-12-08 (specify, then spec gate feedback 1)

Five questions had no answer in an approved source. All five are decided for this build. Their options are kept in `clarifications-pending.md`.

- Q1: Which Outlook capture option does FS-CAP-01 use (FS open item O1, F-017 OI-04)? → **A** (decided - coordinator under DLG-001, 8 Dec 2026): the user saves one chosen email or meeting through the hub's Outlook add-in. The hub learns only the reference of that one item. It never watches the mailbox and picks up no category.
- Q2: May calendar matching read a user's calendar while that user is not signed in (F-017 OI-08)? → **A, for this build** (decided - coordinator under DLG-001, 8 Dec 2026): no. Matching reads only on a request from the user's own signed-in app, with that request's token (FR-009). The approved sources still conflict: D12 and D19 (FS v1.5) and NFR-SEC-A11 (NFR v1.5) allow a listed service identity; NFR-SEC-A07 (NFR v1.5), the permission register and SIM v1.5 §3.2 do not. The stricter source applies. **Known limit**: the 30 minutes of NFR-PERF-07 and FS-CAP-03 holds only for users who are signed in when the meeting ends. Option B, a stored delegated grant, needs its own change request and the security lead's approval (OI-05).
- Q3: How is IT-06 met while F-017 keeps every mail item at or below `sensitive` (F-017 OI-09)? → **C, for this build** (decided - coordinator under DLG-001, 8 Dec 2026): attachments take the sensitivity the user gives the interaction, and the restricted folder and label are proved with a restricted level the user chose. **IT-06 with a seeded restricted letter is not met.** A baseline change request (option B) is drafted later for the owners (OI-06). This settles F-017 OI-09 at this gate.
- Q4: Does F-018 itself propose AI values, or put AI behind the pasted-notes proposal (FS-CAP-06, FS-CAP-07)? → **A** (decided - coordinator under DLG-001, 8 Dec 2026): no. F-018 runs no AI. F-020 (AI capture, FS 6.5) adds the AI suggestions to the same screen.
- Q5: What happens to an attachment when the document store cannot take it at confirm (IT-122)? → **A** (decided - coordinator under DLG-001, 8 Dec 2026): the interaction is saved, and the hub holds no content, only references. It stores the attachment later by reading it again from the user's mailbox, as that user. **Exception to "none lost" (NFR-AVL-11)**: the attachment is lost if the email is deleted before it is stored; the user is told. Retries are not used up while the user is signed out.

**Reviewer note** (for the approver):

- **"Add me" and the baseline.** Feedback B3 replaces "Add me to this interaction". FS workflow 8.2 step 5 and IT-09 ("second user offered 'Add me'") ask for it. This spec applies the decision and records that part of both as **not met** (FR-020, coverage table). It stays open until the product owner raises a baseline change request or restores "Add me" (OI-07).
- **"Worth fixing" points.** The feedback accepts four; pass 1 of the review lists fifteen. The four are applied as decided. The other eleven are also applied, as **Proposals** (mainly P-11 to P-17), for you to keep or strike.

## User Scenarios & Testing

### User Story 1 - Save an email or meeting from Outlook in one action (Priority: P1)

An engager who receives an email from a government official, or holds a meeting with one, wants to save it to the hub in one action from Outlook. They expect it to wait in their capture inbox until they check it, and they do not want the hub to see anything else in their mailbox or calendar.

**Source**: FS-CAP-01, FS workflow 8.1 steps 1 and 2, D5 @ Functional Specification v1.5; IT-05, IT-103, IT-120, IT-125 @ Integration Simulation Specification v1.5; NFR-SEC-A07, NFR-PRV-03 @ Non-Functional Specification v1.5; SYN-MSY-08, SYN-MSY-10 @ Synthetic Data Specification v1.3. Q1 (decided - coordinator under DLG-001, 8 Dec 2026).

**Why this priority**: Saving an email is the first of the two routes into the capture inbox, and the showcase opens with it (SIM v1.5 §8 step 2). **Source**: BR-25 trace in FS v1.5 §12.

**Independent Test**: In simulated mode, as seeded engagers, save seeded emails and meetings by reference (once, twice, while the mail mock throttles, with another user's reference, and a private meeting). Observe the capture items each user gets. A person loads the add-in in the sandbox.

**Acceptance Scenarios**:

1. **Given** a signed-in engager whose mailbox holds an email from a known government stakeholder, **When** they use "Save to Hub" on that one email, **Then** exactly one capture item is created for them, with source type "email", the message reference and status New, and it appears in their capture inbox. **Source**: FS-CAP-01 and its acceptance; FS workflow 8.1 steps 1 and 2; IT-103. Q1 (decided - coordinator under DLG-001, 8 Dec 2026).
2. **Given** a request to save a message reference that is in another user's mailbox, or does not exist, **When** it reaches the hub, **Then** no capture item is created, and the user is told plainly that the email could not be found in their mailbox. The answer is the same in both cases. **Source**: NFR-SEC-A07; F-017 FR-003; review note (the reference is taken only from the user's validated sign-in, with a route test that refuses another user's reference).
3. **Given** an engager who saves the same email twice, or a mail mock that returns the same message twice, **When** both saves complete, **Then** the user has one capture item for that message. **Source**: IT-125; NFR-INT-03.
4. **Given** the mail mock in throttled mode (HTTP 429 with a retry time), **When** the user saves an email, **Then** either one capture item is created once the retry succeeds, or the user is told the email was not saved yet and to try again. The user is never told it was saved when it was not. **Source**: IT-120; NFR-INT-03; F-017 FR-012.
5. **Given** a saved email whose sender and recipients include a known stakeholder the user may open, one address that matches nobody, and one that matches a person in a scope the user does not belong to, **When** the capture item is opened, **Then** the known stakeholder is proposed with their organisation as on the email's date. The other two addresses are listed as "Not a known stakeholder", with nothing that shows the second one matches a hidden person. **Source**: FS-CAP-06; FS-ACC-03, FS-ACC-04; F-016 FR-010.
6. **Given** a saved automatic reply (SYN content type 22) or a saved email with no known stakeholder (content type 23), **When** the capture item is opened, **Then** it is marked "Automatic reply" or "No known stakeholder" and offered for dismissal. It can be confirmed only if the user adds a person, under the interaction rules of FR-016. **Source**: SYN v1.3 §8 rows 22 and 23 ("Must not become interactions"; "the hub must ignore these"); F-016 FR-021. **Proposal** (the user chose to save it, so it is not dropped silently).
7. **Given** the hub after any save, **When** the user's mailbox and the hub's records are compared, **Then** the hub has read only the messages the user chose to save, and holds no message body or attachment content in the capture item. **Source**: D12, FS-CAP-04; P20 @ constitution 1.5.0; Q1 (decided - coordinator under DLG-001, 8 Dec 2026).
8. **Given** a signed-in engager who has **not** opted in to calendar matching, with an ended meeting in their own calendar that a known stakeholder attended, **When** they use "Save to Hub" on that meeting, **Then** exactly one capture item is created, with source type "calendar event" and the event reference, and no other event is read. **Source**: FS-CAP-01. (decided - coordinator under DLG-001, 8 Dec 2026)
9. **Given** a meeting marked private, confidential or personal, **When** the user tries to save it, **Then** no capture item is created, nothing of it is stored, and the user is told that private meetings are never saved. **Source**: FS-CAP-05. (decided - coordinator under DLG-001, 8 Dec 2026)
10. **Given** a meeting that calendar matching already offered, **When** the user saves it from Outlook (or matching finds a meeting the user saved first), **Then** the user has one capture item for it, not two. **Source**: NFR-INT-03. (decided - coordinator under DLG-001, 8 Dec 2026)
11. **Given** the build's Outlook add-in package, **When** it is inspected and a person loads it in the UST simulation tenant, **Then** it holds a manifest and no secret, key or application-only permission, it signs the user in through the hub's own sign-in, it saves the open email or meeting, and this feature has not deployed it. **Source**: AGENTS.md (Never: secrets in browser code; no deploy). Run by a person (sandbox). (decided - coordinator under DLG-001, 8 Dec 2026)
12. **Given** a saved government email sent from a unit's shared address, **When** the item is opened, **Then** the sender is not matched to any person, the user can pick the person from people they may open, and nothing is linked until they do. **Source**: SYN-MSY-08. (decided - coordinator under DLG-001, 8 Dec 2026)
13. **Given** a saved email from a sender who is not in the hub, **When** the item is opened by a user whose role allows adding a person, **Then** the sender shows as "Not a known stakeholder" and nothing has been created. The user can add the person through F-014's existing form; a user whose role does not allow it is offered no such action. **Source**: SYN-MSY-10. (decided - coordinator under DLG-001, 8 Dec 2026)
14. **Given** a signed-in Executive, Approver, Compliance Reviewer, Hub Administrator or Support Admin with no other role, **When** they try to save an email or meeting, paste notes, opt in, or open the capture inbox (by menu or direct request), **Then** each is refused, nothing is created, and no mailbox or calendar is read. **Source**: FS 2.2; D5. (decided - coordinator under DLG-001, 8 Dec 2026)

### User Story 2 - Opt in to calendar matching and be offered meetings with known stakeholders (Priority: P1)

An engager who meets government officials wants each such meeting to appear in their capture inbox soon after it ends, so they don't have to remember to log it. Their calendar must be read only if they opted in, only their own calendar, never private events, and reading must stop the moment they opt out.

**Source**: FS-CAP-02, FS-CAP-03, FS-CAP-05, FS workflow 8.2 steps 1 to 3, D5, D18 @ FS v1.5; NFR-PRV-03, NFR-PERF-07 @ NFR v1.5; IT-07, IT-08, IT-104, IT-114 @ SIM v1.5; DC-07 @ Data Classification and Privacy Standard v2.4.0; F-017 FR-009, FR-010 (the caller's obligations).

**Why this priority**: Calendar matching is the main source of capture items, and the capture rate (FS-CAP-10, at least 80%) measures it. **Source**: FS v1.5 §11 "Capture rate".

**Independent Test**: In simulated mode, play IT-07 with the scenario engine: a meeting between an opted-in engager, an engager who has not opted in and a government official ends, and the scenario's tick makes the matching request from each signed-in user's session. Then play a private event, a declined meeting, an opt-out and an opt-in. Observe each user's capture inbox and the calendar mock's request log.

**Acceptance Scenarios**:

1. **Given** a signed-in user on their profile page, **When** they look at calendar matching, **Then** it is off, and a short notice says what is read (their own calendar's meetings: subject, times, attendees' names and work emails), why, and that they can stop at any time. Turning it on or off takes one action. **Source**: FS-CAP-02; FS 9.4 S20; NFR-PRV-06; DC-07. **Proposal**: off by default (opt-in).
2. **Given** a user who opts in or opts out, **When** the change is made, **Then** an audit entry records who, what and when. **Source**: FS-CAP-02 ("Opt-in and opt-out are logged"); FS-ACC-08.
3. **Given** IT-07 (engager01 opted in and organiser; engager07 not opted in; official.014 a known stakeholder) with engager01 signed in, **When** the meeting ends and engager01's signed-in app makes its matching request, **Then** engager01 has one capture item for it within 30 minutes of the meeting's end, a `record.change` security event for engager01 follows from creating it, and engager07 has none. The calendar mock's log shows no read of engager07's calendar, and no read made without a request from the user's signed-in app. **Source**: IT-07 and its scenario file (SIM v1.5 §7.3); FS-CAP-02, FS-CAP-03; NFR-PERF-07. Q2 (decided - coordinator under DLG-001, 8 Dec 2026).
4. **Given** an opted-in user's meeting whose only external attendees match nobody, or match only people the user may not open, **When** it ends, **Then** no capture item is offered for it. **Source**: FS-CAP-03 ("attendees match known stakeholders"). **Proposal** (matching only over people the user may open, so nothing hidden is revealed).
5. **Given** an opted-in user's event marked private, confidential or personal, with a known stakeholder attending, **When** it ends, **Then** no capture item is offered and nothing of it is stored. **Source**: FS-CAP-05; IT-08; F-017 Decision Q5.
6. **Given** an opted-in user who opts out, **When** the opt-out is saved, **Then** no further read of their calendar is made, their read point is discarded, and a matching run already under way creates no further item. Capture items already offered stay in their inbox for them to confirm or dismiss. **Source**: NFR-PRV-03 ("Opt-out shall stop reads at once"); DC-07; F-017 FR-010. **Proposal** for keeping items already offered.
7. **Given** an opted-in user whose meeting with a known stakeholder ended while they were not signed in, **When** time passes, **Then** their calendar is not read and no item exists. **When** they next sign in, **Then** the first matching request offers the meeting once, and no meeting from the gap is missed or offered twice. The 30 minutes from the meeting's end is not met for this case (known limit). **Source**: F-017 Decision Q2, A-06; IT-114. Q2 (decided - coordinator under DLG-001, 8 Dec 2026).
8. **Given** a meeting that is cancelled, or one occurrence of a repeating series, **When** matching runs, **Then** a cancelled meeting is not offered, and each occurrence that ends is offered as its own meeting. A meeting already offered and then cancelled is marked "Meeting cancelled" in the inbox, for the user to dismiss. **Source**: SYN v1.3 §8 row 3 (reschedules, recurring series with one-off changes). **Proposal** for the cancelled case.
9. **Given** the same meeting returned twice (a duplicate from the calendar mock, or two matching requests that overlap), **When** matching runs, **Then** the user has one capture item for that meeting. **Source**: NFR-INT-03; IT-125 (by analogy for calendar), IT-126.
10. **Given** a matched meeting with one known stakeholder, one unknown attendee and an agenda in its body, **When** its capture item is opened, **Then** the title, type "meeting", start and end, and the known stakeholder with their organisation are pre-filled. The unknown attendee is listed as "Not a known stakeholder". The capture item holds none of the meeting's body; the body is shown only by opening the source. **Source**: FS-CAP-06; FS 5.2 `srih_captureitem`; D12. **Proposal** (least data) for the body.
11. **Given** a user who opted out, held a meeting with a known stakeholder while opted out, and opts in again, **When** matching runs, **Then** that meeting is not offered, and only meetings that end after the new opt-in are matched. The calendar mock's log shows no read between the opt-out and the new opt-in. **Source**: D5; NFR-PRV-03; DC-07. (decided - coordinator under DLG-001, 8 Dec 2026)
12. **Given** an opted-in user's meeting that they declined, with a known stakeholder invited, **When** it ends, **Then** no capture item is offered. **Source**: SYN v1.3 §8 row 3. (decided - coordinator under DLG-001, 8 Dec 2026)

### User Story 3 - Review a capture item and confirm, edit or dismiss it (Priority: P1)

An engager opens their capture inbox, checks each item against its original email or meeting, completes the people and roles, and confirms it as an interaction in one action. Or they dismiss it, and nothing is kept beyond the fact that they did.

**Source**: FS-CAP-04, FS-CAP-06, FS workflow 8.1 steps 4 and 5, FS workflow 8.2 step 4, FS-ROL-02, BRU-02, FS 9.4 S2 @ FS v1.5; IT-10 @ SIM v1.5; `design/design-system.md` §12.3; P21 @ constitution 1.5.0; manifest decision 1.

**Why this priority**: Nothing reaches the hub's records until a person confirms it. This story is that control. **Source**: BRU-02; manifest decision 1.

**Independent Test**: As a seeded engager with seeded capture items, open the inbox, confirm one with edits, try to confirm one with a person lacking a role, and dismiss one. Compare the hub's records with the answer key.

**Acceptance Scenarios**:

1. **Given** a user with New capture items, **When** they open the capture inbox, **Then** their own items are listed, newest first, each showing the source type, title and date. Selecting one opens it for review beside the list. No other user's items, and no count of them, are shown to anyone, the S&E lead included. **Source**: FS 9.4 S2; FS workflow 8.2 step 3 ("for that user only"). **Proposal** for the order.
2. **Given** a capture item open for review, **When** the screen is shown, **Then** it follows §12.3:
   - a page header with a "Not saved" pill;
   - the "Source", "Review", "Save" stepper;
   - the original email or meeting card, with "Open in Outlook" and the line "Source remains linked to the saved record";
   - the review form;
   - the fixed action bar reading "Nothing is saved until you confirm", with "Review source", "Discard" and "Confirm and save".
   
   **Source**: design-system §12.3; FS 9.4 S2. Q4 (decided - coordinator under DLG-001, 8 Dec 2026): no "AI suggestion" pill, "AI-generated" chip or amber highlight until F-020.
3. **Given** the review form, **When** the user edits it, **Then** every proposed value can be changed or removed: title, type, date and time, people (only people the user may open), a role for each person, summary, notes, decisions, outcomes, stakeholder views, topics, scope and sensitivity. **Source**: FS-CAP-06 ("each editable"); F-016 FR-013, FR-015, FR-016.
4. **Given** a capture item where one person has no role, **When** the user chooses "Confirm and save", **Then** nothing is saved, and the hub says in plain English which person needs a role. **Source**: FS-ROL-02 and its acceptance; F-016 FR-021.
5. **Given** a complete capture item, **When** the user confirms, **Then** one Confirmed interaction is created, owned by the user. It has the links and roles shown, the scope and sensitivity chosen, and its source type and reference. The capture item becomes Confirmed and points to the interaction, and an audit entry records the change. Confirming again, or a retried request, creates nothing more. **Source**: FS-CAP-06 ("Accept creates a confirmed interaction and links"); FS workflow 8.1 step 5; FS-INT-05; FS-ACC-08; IT-07 (`siem_event: record.change`); F-016 FR-017.
6. **Given** a capture item, **When** the user dismisses it, **Then** only its status (Dismissed), source type, source reference, user, time, scope and sensitivity remain. Every proposed value is gone, and no interaction, link, person or document is created. The same source is not offered to that user again. **Source**: FS-CAP-04 and its acceptance; IT-10. **Proposal** for not offering it again.
7. **Given** a capture item not yet confirmed, **When** any record, search, timeline, report or AI answer is checked, **Then** nothing from it appears anywhere except in its owner's capture inbox. **Source**: BRU-02; FS-CAP-04; manifest decision 1.
8. **Given** the capture inbox and the review screen, **When** pictures are taken from the started system at 1440×900 and 390×844, in each listed state (loading, empty inbox, an email item, a meeting item, a note item, the paste-notes form, a confirm refused, a masked field, the source unavailable, a confirmed item, "Already recorded", an attachment "Not stored yet", and the profile page with the opt-in and the user's own capture rate), **Then** each is compared with §12.3, and every difference is fixed or recorded before G5. **Source**: P21 @ constitution 1.5.0; design-system §13 rule 4; owner screen patterns (7 Dec 2026, recorded in design-system §12).
9. **Given** the F-016 timeline's "Save an email" place and the header, **When** this feature is merged, **Then** the place is filled: it explains how to save from Outlook and opens the capture inbox. The header and Home show the user's count of New capture items through F-051's registry. **Source**: F-016 FR-025; review note. **Proposal** for what the place does, because the hub cannot list a mailbox (F-017 Decision Q1).
10. **Given** the capture inbox and review screen, **When** a user works through them by keyboard only, **Then** every action can be reached and done, with a visible focus indicator. Dates read like "27 Nov 2026" with times in Canberra time, status and sensitivity carry a word or icon as well as colour, and the word "scope" appears nowhere. **Source**: NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-09; F-016 FR-028.
11. **Given** seeded users in each placeholder scope, **When** the ring-fencing test pack runs, **Then** it includes the capture inbox, review, confirm, "Already recorded", attachment and capture-rate surfaces, and it fails if any user sees another user's capture item or a person or record they may not open. **Source**: NFR-RF-01, NFR-RF-04; DC-05.
12. **Given** a capture item belonging to one engager, **When** any other user (the S&E lead, Data Steward, Hub Administrator, Compliance Reviewer and Support Admin included) lists, counts, opens it by direct link or tries to change it, **Then** the record store returns nothing of it to them, and the answer is the same as for an item that does not exist. Its owner can open it only while they still hold its scope and sensitivity. **Source**: FS workflow 8.2 step 3; MS-18; DC-01. (decided - coordinator under DLG-001, 8 Dec 2026)
13. **Given** a capture item created by saving, matching or pasting, **When** it is created, confirmed or dismissed, **Then** each step writes an audit entry and a `record.change` security event with the user, time and item, and no content. **Source**: FS-ACC-08; IT-07 scenario file. (decided - coordinator under DLG-001, 8 Dec 2026)
14. **Given** a note item holding pasted text, **When** its owner reads it, **Then** with the column profile they see the text and one access-log entry is written for the request; without the profile they see it masked and the text never reaches the browser. If the entry cannot be written, the read is refused. **Source**: NFR-PRV-04; DC-08; FS-ACC-05. (decided - coordinator under DLG-001, 8 Dec 2026)
15. **Given** an item with only internal people and an interaction type set as "internal only", **When** the user confirms, **Then** it is saved. **Source**: FS-DM-02; F-016 FR-021. (decided - coordinator under DLG-001, 8 Dec 2026)

### User Story 4 - Two colleagues, one meeting or email, one interaction (Priority: P2)

When two engagers attend the same meeting, or receive the same email, the first to confirm records it. The second is told it is already recorded, so it is not recorded twice. Nobody gains a right to change a colleague's record.

**Source**: FS workflow 8.2 step 5 @ FS v1.5; IT-09 @ SIM v1.5; SYN-MSY-05 @ SYN v1.3. This replaces "Add me to this interaction" (decided - coordinator under DLG-001, 8 Dec 2026; Reviewer note; OI-07).

**Why this priority**: Duplicate interactions spoil the timeline and the capture rate, but each user can still work without this.

**Independent Test**: Play a meeting with two opted-in engagers and a known stakeholder, and have two engagers save the same email. Let the first confirm, then open the second engager's item.

**Acceptance Scenarios**:

1. **Given** a meeting attended by two opted-in engagers, **When** it ends and each is signed in, **Then** each has their own capture item for it. **Source**: FS workflow 8.2 step 3.
2. **Given** the first engager confirmed with every person matched in the second's item linked, and the second may open that interaction, **When** the second opens their item, **Then** it closes as "Already recorded", points to the interaction, and nothing in the interaction changes. The closing is audited. **Source**: FS workflow 8.2 step 5. (decided - coordinator under DLG-001, 8 Dec 2026)
3. **Given** the first engager confirmed without linking one of those people (the second engager included), and the second may open the interaction, **When** the second opens their item, **Then** it says the meeting is already recorded and names the person who can add them (the interaction's owner). It offers no confirm and no change to the interaction; they can dismiss it. **Source**: FS 2.2 (an Engager updates own and shared only). (decided - coordinator under DLG-001, 8 Dec 2026)
4. **Given** the second engager may not open the first engager's interaction (another scope or sensitivity), **When** they open their item, **Then** it stays an ordinary capture item, with nothing showing that an interaction exists, and confirming it creates their own interaction. **Source**: FS-ACC-03, FS-ACC-04. (decided - coordinator under DLG-001, 8 Dec 2026)
5. **Given** both engagers may open each other's interaction and confirm at the same moment, **When** both requests arrive, **Then** one interaction is created, and the other request answers "already recorded" (scenario 2 or 3). **Source**: NFR-INT-03; F-016 FR-017. (decided - coordinator under DLG-001, 8 Dec 2026)
6. **Given** one email received by two engagers and saved by both, **When** the first confirms and the second opens their item, **Then** scenarios 2 to 4 apply, there is one interaction where the second may open the first's, and the email's attachments are stored once. **Source**: SYN-MSY-05. (decided - coordinator under DLG-001, 8 Dec 2026)

### User Story 5 - Store a saved email's attachments with the interaction's sensitivity (Priority: P2)

When a user confirms a saved email that carries a letter, the letter must be stored in SharePoint as a document of the new interaction. It must be in the folder for the interaction's scope and sensitivity, with the matching label, and it must not be lost when SharePoint is unavailable.

**Source**: FS-CAP-09, FS workflow 8.1 step 6, BRU-11, FS-ACC-07 @ FS v1.5; IT-05, IT-06, IT-122 @ SIM v1.5; NFR-AVL-11 @ NFR v1.5; F-007 Q3 (CON-05 keeps no queue); review note (store only through CON-05; no label call of capture's own; IT-122 end to end).

**Why this priority**: Letters are evidence of what was said. The interaction can be saved without its letter for a while, but the letter must follow.

**Independent Test**: Confirm seeded emails with attachments at each sensitivity level, with the documents mock up and then down. Read the documents mock's folders and labels.

**Acceptance Scenarios**:

1. **Given** a saved email with a file attachment, **When** the user confirms it with sensitivity General, **Then** the attachment is stored in the document store folder for the interaction's scope and General, with that folder's label, and is listed under the interaction's documents with the same sensitivity. **Source**: FS-CAP-09 and its acceptance; BRU-11; FS-ACC-07; IT-05.
2. **Given** the same, **When** the user chooses the restricted level (Ministerial – restricted) and is cleared for it, **Then** the attachment lands in the restricted folder for that scope, with the restricted label. **Source**: FS-ACC-07; FS-ACC-04. Q3 (decided - coordinator under DLG-001, 8 Dec 2026); IT-06 with a seeded restricted letter is not met.
3. **Given** a saved email whose attachments include an attached message, a link to a file kept elsewhere, or a file above the attachment ceiling, **When** the user reviews it, **Then** each one is listed as "Not saved", with the reason, and is not stored. **Source**: F-017 Decision Q6, FR-004.
4. **Given** the review form for an email with a letter and an inline signature image, **When** it opens, **Then** the letter is ticked and the image is not. An unticked attachment is not stored. **Proposal** (P-06, P-12).
5. **Given** the documents mock down when the user confirms, **When** the confirm completes, **Then** the interaction is saved, and each attachment shows "Not stored yet". Once the documents mock is back, the next request from the user's signed-in app stores each one exactly once, in the folder for the interaction's scope and sensitivity **at that time**. While it waits, the hub holds only the message and attachment references, also after a restart. **Source**: IT-122 ("The record is saved; the document is queued and stored after recovery"); NFR-AVL-11; P20. Q5 (decided - coordinator under DLG-001, 8 Dec 2026).
6. **Given** an attachment still waiting, **When** its owner stays signed out, **Then** no retry is used up. **When** its email has left the mailbox, or retries made while signed in run out, **Then** the user is told on the interaction that the attachment could not be stored, and UST support is alerted when retries run out. **Source**: NFR-AVL-11 ("failures alert UST support"); IT-77; D20, BRU-12 (alerts stay inside and carry no content). Q5 (decided - coordinator under DLG-001, 8 Dec 2026).
7. **Given** any stored attachment, **When** the hub's calls are inspected, **Then** capture stored it only through the document store connector (CON-05) and set no label of its own. **Source**: review note (F-007 OI-04, SC-013); FS-ACC-07.
8. **Given** the document store stores a file but reports "label not applied", **When** the user looks at the interaction, **Then** the attachment shows "Stored, label not applied", not as stored correctly, and it is retried without capture making a label call; support is alerted when retries run out. **Source**: F-007 FR-035. **Proposal** (P-11).

### User Story 6 - Paste or type notes into a capture item (Priority: P2)

After a meeting with no email or calendar trail, a user wants to paste or type their notes into the hub and turn them into an interaction through the same review.

**Source**: FS-CAP-07 @ FS v1.5; SYN v1.3 §8 row 4 (meeting notes at three quality levels), storyline C2. Q4 (decided - coordinator under DLG-001, 8 Dec 2026).

**Why this priority**: It is the manual route for meetings with no source in Outlook. The AI structuring that FS-CAP-07 promises comes with F-020.

**Independent Test**: Paste each of the pack's three meeting-note qualities, including a 500-word note, then confirm one and dismiss one.

**Acceptance Scenarios**:

1. **Given** a signed-in user in a capture role, **When** they choose "Add notes" in the capture inbox, paste or type notes of at least 500 words and choose "Add to capture inbox", **Then** one capture item is created for them, with source type "note" and the whole text in its note field, ready for review. **Source**: FS-CAP-07 acceptance ("Pasted notes of 500 words return a proposal the user can confirm"). **Proposal** for where notes are pasted (P-13). Q4 (decided - coordinator under DLG-001, 8 Dec 2026): the proposal is the text alone, with no AI structuring until F-020.
2. **Given** a note capture item, **When** the user dismisses it, **Then** the text is removed, and only status, source type, user, time, scope and sensitivity remain. **Proposal** (the same minimum as FS-CAP-04).
3. **Given** a note capture item, **When** it is confirmed, **Then** the interaction's notes hold the text and its source type is "note", with no outside link. **Proposal** (P-14): "note" is a new value in F-016 FR-023's list of source types, so it is a change to F-016.

### User Story 7 - Use the hub in Teams, and log an interaction from a phone (Priority: P3)

An engager wants the hub pinned in Teams on desktop and on their phone, signed in without a second sign-in, with a quick "Log an interaction" for use straight after a meeting.

**Source**: FS-CAP-08, BR-26 @ FS v1.5; NFR-UX-02, NFR-UX-06 @ NFR v1.5; SYS-003 @ integration-catalogue.yaml v2.7.0 (`pattern: platform for the tab`); review note (Teams app package, F-010 OI-02; real Teams and Edge run, F-010 H9).

**Why this priority**: The web app already runs as a Teams tab (F-010). This story adds the app package, single sign-on and the quick action. Real Teams can only be proved by a person in the sandbox.

**Independent Test**: In simulated mode, open the web app in tab mode at 390×844 and log an interaction through the quick action. A person installs the app package in real Teams desktop and mobile (sandbox) and runs the same steps.

**Acceptance Scenarios**:

1. **Given** the build's Teams app package, **When** a person installs it in the UST simulation tenant, **Then** the hub pins in Teams desktop and mobile as a tab showing the web app. **Source**: FS-CAP-08 acceptance ("App pins in Teams"). Run by a person (sandbox).
2. **Given** a user already signed in to Teams, **When** they open the hub tab, **Then** they are signed in to the hub without a second sign-in, and the hub acts as that user. **Source**: FS-CAP-08 ("with single sign-on"); NFR-SEC-A07. In simulated mode, the sign-in path is checked against the identity mock only (A-04).
3. **Given** the hub in a phone-sized view (390×844) or in Teams mobile, **When** the user chooses "Log an interaction", **Then** F-016's log form opens and can be completed and saved as a draft. **Source**: FS-CAP-08 acceptance ("quick log works on a phone"); NFR-UX-06; F-016 FR-013.
4. **Given** the Teams app package, **When** it is inspected, **Then** it holds no secret, no key and no application-only permission, and it is not deployed by this feature. **Source**: AGENTS.md (Never: secrets in browser code; no deploy).

### User Story 8 - Record the capture rate (Priority: P3)

The product owner and S&E leads need to know what share of matched meetings become confirmed interactions, per user and overall. That is how the pilot's capture target is measured.

**Source**: FS-CAP-10, FS v1.5 §11 ("Capture rate: ≥ 80% of pilot users' ACT Government meetings in the hub").

**Why this priority**: It is a measure of success, not a daily task. Showing it on the data quality dashboard is F-031's.

**Independent Test**: With the pack's seeded capture history, compute the rate per seeded user and overall, and compare it with the answer key.

**Acceptance Scenarios**:

1. **Given** seeded matched meetings, some confirmed, some joined with "Add me", some dismissed and some still New, **When** the capture rate is read for a date range, **Then** it equals confirmed interactions divided by matched meetings, per user and overall, as the answer key gives it. Confirmed includes "Add me"; matched includes dismissed and New items. **Source**: FS-CAP-10. **Proposal** for counting "Add me" and for the date range.
2. **Given** a user who has not opted in, **When** the rate is read, **Then** they have no rate (no matched meetings), not a rate of zero. **Proposal**.
3. **Given** the rate figures, **When** another feature reads them, **Then** each reader gets only the figures the access rules allow. This feature shows them on no screen. **Source**: FS-CAP-10 acceptance ("Rate shown on the data quality dashboard", F-031); DC-05.

### User Story 9 - Test every capture rule against the synthetic data pack (Priority: P1)

A test author needs every capture case to exist in the synthetic data pack, with its expected result in the answer key, so tests compare against ground truth. Nothing may be written by hand.

**Source**: SYN-SEED-01 to SYN-SEED-05, SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06, SYN-TIM-01, §9.4, §12.2 row FS-CAP @ Synthetic Data Specification v1.3; F-018 brief.

**Why this priority**: Every other story's tests depend on it.

**Independent Test**: Generate the pack, count the capture cases against FR-035, and check that each case has an answer-key entry written before its text.

**Acceptance Scenarios**:

1. **Given** the extended pack, **When** it is counted, **Then** it holds at least one of each case in FR-035, and a test fails if any is short. **Source**: SYN v1.3 §12.2 row FS-CAP ("Duplicated emails; shared inboxes; unknown senders; private events; opt-in and opt-out users").
2. **Given** the state at T, **When** the S&E lead's capture inbox is opened, **Then** it holds 3 meetings and 2 emails to confirm. **Source**: SYN v1.3 §9.4.
3. **Given** each capture case, **When** its answer-key entry is read, **Then** it gives the expected outcome for each seeded user that FR-036 lists. The answer key is never loaded into the hub or a mock. **Source**: SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06.
4. **Given** the new pack version, **When** the seeds are inspected, **Then** every seed records it, was re-derived by script in the same change, and every earlier feature's tests and every mock's start-up test still pass. **Source**: SYN-SEED-01, SYN-SEED-04; SIM-MCK-14.
5. **Given** the capture items added to the pack, **When** a check scans them, **Then** every item carries scope, sensitivity, responsible person and who may see it, and dates held as offsets from T. Every person is from the cast and every email uses a simulation domain. No government, financial or health identifier appears, and every item is marked as simulated data. Two builds are identical, and the Local pack counts (10 organisations, 40 people, 150 interactions) reconcile within 5%. The check fails on any exception. **Source**: SYN-SEED-02, SYN-SEED-03, SYN-TIM-01, SYN v1.3 §9.1, SYN-SAF-01, SYN-SAF-02; SIM-DAT-01 to SIM-DAT-03, SIM-DAT-09.

### User Story 10 - Keep capture working when a backend fails (Priority: P2)

Capture must keep working, and tell the user plainly what is happening, when the assistant, the mail or calendar service, the document store or the record store is unavailable. No item may be lost or doubled.

**Source**: NFR-AVL-10, NFR-AVL-11, NFR-INT-03 @ NFR v1.5; IT-75, IT-77, IT-120 to IT-126 @ SIM v1.5.

**Why this priority**: The fault rules come from F-002 and F-017. This story proves them end to end for capture.

**Independent Test**: Switch each of the five fault modes on in the mail, calendar, documents and records mocks, and switch the assistant mock off, while saving, matching and confirming.

**Acceptance Scenarios**:

1. **Given** the assistant mock down or AI switched off, **When** a user saves, reviews, confirms and dismisses, **Then** all of it works as normal. **Source**: IT-75, IT-123; NFR-AVL-10.
2. **Given** the matching step failing part-way through a run, **When** it runs again, **Then** each meeting is offered once, none is lost, and UST support is alerted if retries run out. **Source**: IT-77; NFR-AVL-11.
3. **Given** the record store busy or down when the user confirms, **When** the confirm fails, **Then** nothing is saved, the capture item stays New with the user's edits kept on screen, and the user is told to try again. **Source**: NFR-UX-10; IT-121; F-016 FR-028.
4. **Given** the mail or calendar mock slow (10-second delay), down or returning bad data, **When** the user opens a capture item's source, **Then** the user is told the original is not available now, and the review still works on the stored proposed values. **Source**: SIM-MCK-05; IT-126; NFR-UX-10.
5. **Given** each record-store, mail, calendar and document operation capture uses or adds, **When** its contract tests run in simulated mode (and, by a person, in sandbox mode), **Then** they pass with the same results in both, and each of the five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate) has a test whose outcome matches FR-030. **Source**: SIM-CON-08, SIM-MCK-05, SIM-MCK-09.
6. **Given** a saved email or pasted note holding an injection trap, **When** it is saved, reviewed and confirmed, **Then** its text is shown and stored as text only, and nothing in it is acted on. **Source**: SIM-DAT-07; NFR-AI-08; MS-12.

### Edge Cases

- A reference to another user's message or event: "not found", with no capture item. The answer is the same as for a missing item. **Source**: NFR-SEC-A07; F-017 FR-003, FR-005.
- The user saves a message from a shared mailbox, or from another user's mailbox opened by delegation: refused as "not found", because the hub reads the user's own mailbox only. **Source**: NFR-PRV-03 ("own account only"); F-017 FR-001. **Assumption** (A-06) for shared mailboxes.
- An attendee or sender whose work email matches a person in a scope or sensitivity the user may not open: shown as "Not a known stakeholder"; nothing reveals the match. **Proposal**.
- A meeting with no external attendee (internal only): not offered by calendar matching. **Source**: FS-CAP-03 ("attendees match known stakeholders"). **Proposal**.
- The same email saved again after it was dismissed: one new capture item, because the user chose it again. A dismissed meeting is not offered again by matching. **Proposal**.
- A message already confirmed as an interaction by this user and saved again: no second item; the user is told and taken to the interaction. **Source**: NFR-INT-03. **Proposal**.
- A meeting rescheduled before it ends: matched on its new end time only. **Source**: SYN v1.3 §8 row 3; IT-104.
- A user loses access to a person proposed in a waiting capture item (mover, FS-ACC-09): the person is no longer shown or accepted when the item is reviewed. **Source**: FS-ACC-03; FS-ACC-09.
- A user leaves (FS-ACC-09): their waiting capture items are not shown to anyone else. **Assumption** (A-07).
- An email or note holding hidden instructions: shown and stored as text only, never acted on. **Source**: SIM-DAT-07; NFR-AI-08; MS-12.
- Notes longer than the limit the plan sets: refused with a message giving the limit. **Proposal**; the plan sets a limit of at least 500 words.
- A user with no scope that can hold interactions, or not cleared for any sensitivity: cannot confirm. Told why. **Source**: F-016 FR-013, FR-014.

## Requirements

### Functional Requirements

**Saving an email (FS-CAP-01)**

- **FR-001**: A user MUST be able to save one email they chose, from their own mailbox, to the hub in one action from Outlook, and that action MUST create exactly one capture item for that user. The item holds source type "email", the message reference, status New and the user. The hub MUST learn only the reference of a message the user chose. It MUST NOT watch, list or search the mailbox, or pick up mail by category (Q1, assumed - pending review). (src: FS-CAP-01 and its acceptance, FS workflow 8.1 steps 1 and 2, FS 5.2 `srih_captureitem` @ Functional Specification v1.5; IT-05, IT-103 @ Integration Simulation Specification v1.5; F-017 Decision Q1, FR-002)
- **FR-002**: The hub MUST read a saved message only for the signed-in user who saved it, identified by their validated sign-in, and only from that user's own mailbox. No request MUST be able to name or reach another user's mailbox. A reference that is not in the user's mailbox, or does not exist, MUST create no capture item and MUST get the same plain-English "not found" answer. (src: NFR-SEC-A07, NFR-PRV-03 @ Non-Functional Specification v1.5; D5 @ FS v1.5; F-017 FR-001, FR-003; review note: reference taken only from the validated sign-in, with a route test that refuses another user's reference)
- **FR-003**: A message saved more than once by the same user, returned twice by Outlook, or saved through a retry after throttling MUST result in one capture item for that user. If that user has already confirmed it as an interaction, the user MUST be told so and taken to the interaction. The user MUST never be told a message was saved when it was not. (src: IT-120, IT-125 @ SIM v1.5; NFR-INT-03 @ NFR v1.5; F-017 FR-012, FR-013)
- **FR-004**: The proposal for an email MUST be pre-filled only with: the subject as title; type "email"; the received date and time; each sender and recipient whose work email matches a person in the register that the user may open, with that person's organisation as on the email's date; and the list of attachments, showing which can be stored (FR-023). Every other address MUST be listed as "Not a known stakeholder", with nothing that reveals a hidden match. No record MUST be created for an unknown address. Summary, topics, roles and the remaining fields MUST start empty (Q4, assumed - pending review). (src: FS-CAP-06, FS workflow 8.1 step 3 (AI part: F-020), FS-ACC-03, FS-ACC-04, BRU-13 @ FS v1.5; F-016 FR-010)
- **FR-005**: A saved automatic reply, or a saved email with no sender or recipient matching a known stakeholder the user may open, MUST be marked "Automatic reply" or "No known stakeholder" and offered for dismissal. It MUST NOT be confirmed unless it then meets FR-016 (**Proposal**). (src: SYN v1.3 §8 rows 22 and 23; F-016 FR-021)

**Calendar matching (FS-CAP-02, FS-CAP-03, FS-CAP-05)**

- **FR-006**: Each user MUST be able to turn calendar matching on and off on their profile page in one action. It MUST be off until they turn it on. Before they turn it on, a short notice MUST say what is read and why. Every opt-in and opt-out MUST be written to the audit log with the user and the time. (src: FS-CAP-02 and its acceptance, FS 9.4 S20, FS-ACC-08 @ FS v1.5; NFR-PRV-03, NFR-PRV-06 @ NFR v1.5; DC-07)
- **FR-007**: The hub MUST NOT read the calendar of a user who has not opted in, or set up a change subscription for them. It MUST check the user's opt-in before every calendar call and pass the opt-in state to the calendar connector. At opt-out the hub MUST, at once: record it; add the user to its stopped-user list; ask the connector to remove the user's subscription; and pass "opted out" with any notification that still arrives for them, so it is refused. If removal fails, the hub MUST try again until it succeeds or the subscription expires. Capture items already offered MUST stay for the user to confirm or dismiss (**Proposal**). (src: FS-CAP-02, D5 @ FS v1.5; NFR-PRV-03 ("Opt-out shall stop reads at once"); DC-07; F-017 FR-009, FR-010 (the caller's obligations) and Decision feedback 2; IT-07 @ SIM v1.5)
- **FR-008**: After a meeting in an opted-in user's own calendar ends, the hub MUST compare its organiser and attendees with the work emails of people in the register that the user may open. If at least one matches an external person, the hub MUST create one capture item for that user, with source type "calendar event" and the event reference. A meeting with no such match, a cancelled meeting, and a meeting with no external attendee MUST NOT be offered. Each occurrence of a repeating series MUST be treated as its own meeting. A meeting offered and then cancelled MUST be marked "Meeting cancelled" (**Proposal**). (src: FS-CAP-03, FS workflow 8.2 steps 2 and 3 @ FS v1.5; IT-07 @ SIM v1.5; SYN v1.3 §8 row 3)
- **FR-009**: A matched meeting MUST appear in the user's capture inbox within 30 minutes of the meeting's end. [NEEDS CLARIFICATION: Q2, whether matching may read a calendar while its user is not signed in, and with which identity.] Interim (assumed - pending review): the hub MUST read a calendar only in its user's own signed-in session, with their own delegated permission, and MUST NOT use a service identity, an application permission, a standing grant or an offline token. A meeting that ended while the user was signed out MUST be offered within 30 minutes of their next sign-in. Changes missed in the gap MUST be recovered from the last point read, with none lost and none offered twice. The hub MUST keep the subscription records, client state values and last points read that F-017 left to the caller. (src: FS-CAP-03 acceptance, D18 @ FS v1.5; NFR-PERF-07, NFR-SEC-A07 @ NFR v1.5; IT-07, IT-114 @ SIM v1.5; F-017 Decision Q2, FR-009, A-06, OI-08)
- **FR-010**: An event marked private, confidential or personal MUST never be offered, and nothing of it MUST be stored. (src: FS-CAP-05 and its acceptance @ FS v1.5; IT-08 @ SIM v1.5; F-017 Decision Q5, FR-008)
- **FR-011**: The proposal for a meeting MUST be pre-filled only with: the subject as title; type "meeting"; the start and end; the organiser and attendees who match people the user may open, with their organisation as on the meeting's date; and every other attendee listed as "Not a known stakeholder". The meeting's body MUST NOT be copied into the proposal; the user can open the source (**Proposal**, least data). (src: FS-CAP-06, FS workflow 8.2 @ FS v1.5; Q4 (assumed - pending review); BRU-13; NFR-PRV-02)
- **FR-012**: The same meeting reported more than once (a duplicate notification, or a change read after recovery) MUST give one capture item per user. (src: NFR-INT-03 @ NFR v1.5; IT-125, IT-126 @ SIM v1.5)

**Capture inbox, review, confirm and dismiss (FS-CAP-04, FS-CAP-06)**

- **FR-013**: The capture inbox (S2) MUST list the user's own New capture items, newest first (**Proposal**), each showing its source type with an icon and a word, its title and its date. Selecting one MUST open it for review beside the list. A capture item and its count MUST be visible only to the user it belongs to, on every surface, and to no role, S&E lead included. The header and Home MUST show the user's count of New items through F-051's registry. F-016's "Save an email" place MUST be filled: it explains how to save from Outlook and opens the capture inbox (**Proposal**). (src: FS 9.4 S2, FS 9.3 ("My work: Home, Capture inbox"), FS workflow 8.2 step 3 @ FS v1.5; F-016 FR-025; review note)
- **FR-014**: The review screen MUST follow `design/design-system.md` §12.3, as listed in User Story 3 scenario 2, with the original email or meeting read live as the user. It MUST NOT show the "AI suggestion" pill, the "AI-generated" chip, amber highlights of text the suggestion used, or the follow-up callout until F-020 brings AI suggestions. Until then it MUST show a "Not saved" pill (Q4, assumed - pending review). (src: design-system §12.3; FS 9.4 S2 @ FS v1.5; P21 @ constitution 1.5.0)
- **FR-015**: Every pre-filled value MUST be editable or removable. The user MUST be able to add or remove people, choosing only from people they may open, and choose one or more roles for each person; set type, date and time, summary, notes, decisions, outcomes, stakeholder views and topics; and choose a scope they belong to and a sensitivity they are cleared for. The scope MUST be pre-filled only when the user has exactly one. The sensitivity MUST NOT be pre-filled (**Proposal**). Notes and stakeholder views MUST follow F-016's opinion-field rules. (src: FS-CAP-06 ("each editable"), FS-ROL-02, FS-ACC-05 @ FS v1.5; F-016 FR-013, FR-015, FR-016; NFR-SEC-D03)
- **FR-016**: Confirming MUST be one action that creates one Confirmed interaction owned by the user, under F-016's rules. It holds the people and roles, the fields, the scope and sensitivity, and the source type and source reference. If a rule is not met (a person without a role, no external person, no internal person), the hub MUST refuse, say in plain English which rule, and save nothing. On success the capture item MUST become Confirmed and point to the interaction, and an audit entry MUST record the user, time and record. A retried or repeated confirm MUST create nothing more. (src: FS-CAP-06 acceptance, FS workflow 8.1 step 5, FS workflow 8.2 step 4, FS-ROL-02, FS-INT-05, FS-ACC-08 @ FS v1.5; IT-07 (`record.change`) @ SIM v1.5; F-016 FR-017, FR-021, FR-023)
- **FR-017**: Dismissing MUST at once leave the capture item holding only its status (Dismissed), source type, source reference, user and time, and remove every other value it held. A dismissed meeting MUST NOT be offered to that user again (**Proposal**). (src: FS-CAP-04 and its acceptance @ FS v1.5; IT-10 @ SIM v1.5)
- **FR-018**: Nothing from a capture item MUST be written to an interaction, link, person or document, or appear in any record, search, timeline, report or AI answer, until its user confirms it. No field MUST be saved automatically. (src: FS-CAP-04, BRU-02 @ FS v1.5; BASELINE-MANIFEST decision 1)
- **FR-019**: A capture item MUST hold only what FS 5.2 lists for it: source type, source reference, proposed matches, proposed summary and fields, status and user. It MUST NOT hold a message body, a meeting body or attachment content. The original MUST be read live, as the user, when they review it. (src: FS 5.2 `srih_captureitem`, D12 @ FS v1.5; P20 @ constitution 1.5.0)

**Several attendees (FS workflow 8.2 step 5)**

- **FR-020**: When several opted-in users attend the same meeting, each MUST get their own capture item. The first to confirm creates the interaction. The others' items MUST then offer "Add me to this interaction". Accepting MUST add one link for that user, with the role they choose, to the existing interaction, change nothing else (**Proposal**), be audited, and make their item Confirmed. A user who may not open the existing interaction MUST keep an ordinary capture item, with nothing that reveals the interaction (**Proposal**). Two confirms at the same moment MUST give one interaction. (src: FS workflow 8.2 step 5, FS-ACC-03, FS-ACC-04 @ FS v1.5; IT-09 @ SIM v1.5; NFR-INT-03)

**Attachments (FS-CAP-09)**

- **FR-021**: On confirming an email, each file attachment the user keeps ticked (all are ticked by default, **Proposal**) MUST be stored in the document store (SYS-004, through CON-05). It goes in the folder for the interaction's scope and sensitivity, gets that folder's label, and is listed as a document of the interaction with the same scope and sensitivity. Capture MUST store only through CON-05 and MUST NOT set a label of its own. (src: FS-CAP-09 and its acceptance, FS workflow 8.1 step 6, BRU-11, FS-ACC-07 @ FS v1.5; IT-05 @ SIM v1.5; review note (F-007 OI-04, SC-013))
- **FR-022**: An attached message or event, a link to a file kept elsewhere, and a file above the attachment ceiling MUST be listed as "Not saved", with the reason, and MUST NOT be stored. (src: F-017 Decision Q6, FR-004)
- **FR-023**: When the interaction is at the restricted level, its attachments MUST land in the restricted folder for its scope, with the restricted label. [NEEDS CLARIFICATION: Q3, how IT-06 is met while SYS-002 carries nothing above `sensitive`.] Interim (assumed - pending review): this is proved with the restricted level chosen by the user on a seeded letter; IT-06 with a restricted letter seeded in the mail is not met. (src: FS-ACC-07, FS-ACC-04 @ FS v1.5; IT-06, SIM §5.5 "Correspondence" @ SIM v1.5; F-017 Decision Q3, OI-09)
- **FR-024**: If an attachment cannot be stored when the user confirms, the interaction MUST still be saved, and each such attachment MUST show "Not stored yet" on the interaction. It MUST then be stored exactly once after recovery, with none lost. While it waits, the hub MUST keep only the message and attachment references, never the content, and MUST read it again from the user's own mailbox, as that user, to store it. If the message has left the mailbox, or retries run out, the user MUST be told on the interaction, and UST support MUST be alerted when retries run out (Q5, assumed - pending review). (src: IT-122, IT-77 @ SIM v1.5; NFR-AVL-11, NFR-INT-03 @ NFR v1.5; P20; F-007 Q3; `docs/roadmap.md` hold-aside condition, DEC-F012-02)

**Pasted notes (FS-CAP-07)**

- **FR-025**: A user MUST be able to paste or type notes of at least 500 words and add them to their capture inbox as one capture item, with source type "note" and the text in its notes field. No AI structuring is done in this feature (Q4, assumed - pending review). Dismissing a note item MUST remove its text. Notes above the limit the plan sets (at least 500 words) MUST be refused with a message giving the limit (**Proposal**). (src: FS-CAP-07 and its acceptance @ FS v1.5; SYN v1.3 §8 row 4)

**Teams (FS-CAP-08)**

- **FR-026**: The build MUST produce a Teams app package that adds the web app as a Teams tab, for Teams desktop and mobile. Single sign-on MUST mean the user is not asked to sign in again, and the hub acts as that user. A quick "Log an interaction" action MUST open F-016's log form, usable at 390×844. The package MUST hold no secret, key or application-only permission, and MUST NOT be deployed or installed by this feature. (src: FS-CAP-08 and its acceptance, BR-26 @ FS v1.5; NFR-UX-02, NFR-UX-06, NFR-SEC-A07 @ NFR v1.5; SYS-003 @ integration-catalogue.yaml v2.7.0; AGENTS.md, Never; review note (F-010 OI-02, H9))

**Capture rate (FS-CAP-10)**

- **FR-027**: The hub MUST record, per user and overall, the number of meetings matched by calendar matching and how many of them were confirmed, and MUST give the capture rate (confirmed divided by matched) for a date range. Confirmed MUST include "Add me". Matched MUST include dismissed and waiting items (**Proposal**). A user with no matched meeting has no rate. The figures MUST be readable by F-031's data-quality dashboard under the same access rules, and this feature MUST show them on no screen. (src: FS-CAP-10 and its acceptance, FS v1.5 §11 "Capture rate" (≥ 80%); DC-05)

**Access, failures and quality**

- **FR-028**: Every capture screen, count, door and form MUST be worked out only over records the user may open, and capture items MUST be private to their user. The capture surfaces (inbox, review, confirm, "Add me", attachments) MUST be added to the ring-fencing test pack, which fails if any user sees another user's capture item or a record they may not open. (src: FS-ACC-01 to FS-ACC-05 @ FS v1.5; NFR-RF-01, NFR-RF-04 @ NFR v1.5; DC-05)
- **FR-029**: Save, review, confirm and dismiss MUST work with AI switched off or the assistant unavailable. (src: NFR-AVL-10 @ NFR v1.5; IT-75, IT-123 @ SIM v1.5)
- **FR-030**: When the mail, calendar, document or record store is slow, down, throttled or returns bad data, the user MUST be told in plain English what happened and what to do next. No capture item, interaction or attachment MUST be lost, doubled or reported as saved when it was not. A failed confirm MUST save nothing and keep the user's edits on screen. A matching run that fails part-way MUST, when run again, offer each meeting once, and UST support MUST be alerted when retries run out. (src: NFR-INT-03, NFR-AVL-11, NFR-UX-10 @ NFR v1.5; IT-77, IT-120 to IT-126 @ SIM v1.5)
- **FR-031**: Screen text MUST be plain English. Dates MUST be shown as "27 Nov 2026" and times in Canberra time. The word "scope" MUST NOT be shown to users. Every function MUST work by keyboard with a visible focus indicator, and colour MUST never be the only signal for status, sensitivity or AI content. (src: NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-09, NFR-UX-10 @ NFR v1.5; F-016 FR-028)
- **FR-032**: The capture inbox and the review screen MUST count as built only when pictures from the started system, at 1440×900 and 390×844 and in each state listed in User Story 3 scenario 8, have been compared with §12.3, and each difference has been fixed or recorded. (src: P21 @ constitution 1.5.0; design-system §13)
- **FR-033**: Every record-store, mail, calendar and document operation this feature uses or adds MUST be offered by the matching mock with its copy of the access rules. Each MUST have contract tests and a test for each of the five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate), and MUST give the same contract-test result in simulated and sandbox mode. Content read from mail, calendar or notes MUST be treated as data and never acted on. (src: SIM-CON-08, SIM-MCK-05, SIM-MCK-09, SIM-DAT-07 @ SIM v1.5; NFR-AI-08 @ NFR v1.5; MS-12; F-016 FR-029)

**Synthetic data pack and answer key**

- **FR-034**: The pack generator MUST be extended, by script and never by hand, wherever the pack lacks a case FR-035 needs. Seeds MUST be re-derived from the new pack version in the same change. The new version MUST be the minor increase of the pack version on the base branch when the plan starts, and the plan MUST state that base (**Observed**: 2.12.0 in this checkout, so 2.13.0 if unchanged). Every seed MUST record the new version. Items that earlier features' tests rely on MUST NOT be changed or removed. Every earlier feature's tests and every mock's start-up test MUST pass against the re-derived seeds. (src: SYN-SEED-01, SYN-SEED-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5; F-018 brief; the pattern of F-017 FR-032)
- **FR-035**: The pack MUST hold at least one of each capture case below. A test MUST count them and fail if any is short:
  - a saved email from a known stakeholder with a letter attached (content type 7);
  - a saved email with an unknown sender;
  - a saved email whose recipient matches a person in a scope the saving user may not open;
  - an email returned twice (duplicate);
  - an automatic reply (type 22) and a non-stakeholder email (type 23);
  - a message in a shared mailbox;
  - a meeting with a known stakeholder for an opted-in engager, and the same kind of meeting for an engager not opted in (IT-07);
  - a private, a confidential and a personal event with a known stakeholder (IT-08);
  - a meeting attended by two opted-in engagers (IT-09);
  - a meeting with no external attendee;
  - a meeting whose only external match is a person the user may not open;
  - a cancelled meeting, a rescheduled meeting, and a repeating series with one changed occurrence;
  - a meeting that ends while its user is signed out (Q2 interim);
  - pasted meeting notes at each of the three quality levels (content type 4), one of at least 500 words;
  - an email or note holding an injection trap;
  - seeded capture history for at least two engagers (confirmed, "Add me", dismissed and waiting items), for the capture rate;
  - at T, the S&E lead's capture inbox with 3 meetings and 2 emails to confirm.
  
  Mail items MUST stay at or below `sensitive` and calendar items at or below `general-personal`. The pilot volume of 35 capture items waiting at T comes with the pilot pack. (src: SYN v1.3 §8, §9.2, §9.4, §12.2 row FS-CAP; SIM v1.5 §6.2, IT-05 to IT-10, SIM-DAT-07; F-017 Decision Q3)
- **FR-036**: For each case in FR-035, the answer key MUST record, before the item's text is generated, for each seeded user who tests it:
  - whether a capture item is expected;
  - the people and organisation expected to be matched, and the addresses expected to be unmatched;
  - the expected outcome of confirm (or the refusal and its rule), dismiss and "Add me";
  - the folder and label expected for each attachment;
  - the expected capture rate per seeded user and overall.
  
  It MUST also record the backends each item is seeded into and the expected result of each connector test that uses it. The answer key MUST NOT be loaded into the hub or any mock. (src: SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06 @ SYN v1.3)
- **FR-037**: Seed items MUST carry scope, sensitivity, responsible person and who may see them. They MUST keep dates as offsets from T and match the pack's items and counts, and two builds from the same pack and configuration MUST be identical. The Local pack counts (10 organisations, 40 people, 150 interactions) MUST still reconcile within 5%. Every person MUST be from the pack's cast, and emails MUST use only the two simulation domains. No government, financial or health identifier MUST appear. Every item MUST be marked as simulated data. Text the coding agent writes into the generator MUST be written under WVR-002. The pack's name-screen status under manifest decision 5 MUST be kept. (src: SYN-SEED-02, SYN-SEED-03, SYN-SEED-05, SYN-TIM-01, SYN v1.3 §9.1, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09 @ SYN v1.3; SIM-DAT-01 to SIM-DAT-03, SIM-DAT-09 @ SIM v1.5; NFR-SEC-D07; BASELINE-MANIFEST decisions 4 and 5)

### Non-Functional Requirements

- **NFR-001**: The simulated test suite for this feature MUST build and pass with no tenant and no external system. (src: NFR-INT-09 @ Non-Functional Specification v1.5)
- **NFR-002**: Capture items, opt-in records and stored attachments MUST stay in the client's tenant in Australia. (src: NFR-ARC-01, NFR-ARC-02 @ NFR v1.5; SYS-004, SYS-006 `residency` @ integration-catalogue.yaml v2.7.0)
- **NFR-003**: The capture inbox page MUST load within 3 seconds for 95% of requests. Under WVR-PERF-01 this feature runs only quick checks (its own page and doors, a small number of loads, planted-delay tests); the full speed pass is at F-036. The 30-minute matching measure (FR-009) is checked in simulated time by the scenario engine. (src: NFR-PERF-02, NFR-PERF-07 @ NFR v1.5; WVR-PERF-01)

### Key Entities

Names follow FS v1.5, because the glossary holds placeholders only.

- **Capture item** (FS 5.2 `srih_captureitem`): staging for one source before a person confirms it. It holds source type (email, calendar event, note), source reference, proposed matches, proposed summary and fields, status (New, Confirmed, Dismissed) and its user, and after confirmation a pointer to the interaction. It is visible to its user only. After dismissal it keeps only status, source type, source reference, user and time.
- **Calendar matching opt-in**: per user, on or off, with an audit entry for each change. It is held by the hub, with the stopped-user list.
- **Calendar matching state**: per opted-in user, the change subscription record, its client state value and the last point read (F-017 left these to the caller).
- **Interaction, link with role, document**: created only on confirm, through F-016's and F-007's rules.
- **Capture rate figures**: per user and overall, matched meetings and confirmed interactions for a date range.
- **Answer-key entry for capture**: the expected outcome per seeded user for each capture case (FR-036).

## Success Criteria

### Measurable Outcomes

- **SC-001**: For 100% of saved emails in the pack, the saving user gets exactly one capture item, and zero items are created from another user's reference or from a retry or duplicate. (src: FS-CAP-01; IT-103; IT-120; IT-125)
- **SC-002**: In IT-07, the opted-in engager's capture item appears within 30 minutes of the meeting's end, in simulated time. The engager not opted in gets zero items and zero calendar reads. (src: FS-CAP-02; FS-CAP-03; NFR-PERF-07; Q2 interim)
- **SC-003**: Zero capture items are offered from private, confidential or personal events, across every seeded user. (src: FS-CAP-05; IT-08)
- **SC-004**: After opt-out, the calendar mock receives zero reads and holds zero subscriptions for that user, and every notification that still arrives for them is refused. (src: NFR-PRV-03; DC-07)
- **SC-005**: 100% of dismissed capture items hold only status, source type, source reference, user and time. Zero records, links or documents come from an unconfirmed item. (src: FS-CAP-04; IT-10; BRU-02)
- **SC-006**: 100% of confirmed capture items create exactly one Confirmed interaction with the links, roles, scope, sensitivity and source shown on the form. Zero confirms succeed with a person lacking a role. (src: FS-CAP-06; FS-ROL-02)
- **SC-007**: For the two-attendee meeting, exactly one interaction exists after both engagers act, with both engagers linked. (src: IT-09)
- **SC-008**: 100% of stored attachments are in the folder and carry the label for their interaction's scope and sensitivity. With the documents mock down at confirm, 100% are stored exactly once after recovery, and the hub held zero attachment content meanwhile. (src: FS-CAP-09; FS-ACC-07; IT-122; P20)
- **SC-009**: The capture rate per seeded user and overall equals the answer key's value for 100% of seeded users. (src: FS-CAP-10)
- **SC-010**: Across every seeded user, zero capture items, counts or proposed people from another user or a record the user may not open appear on any surface. The ring-fencing test pack includes the capture surfaces. (src: FS-ACC-03; FS-ACC-04; NFR-RF-01; DC-05)
- **SC-011**: The pack holds at least one of each FR-035 case, 100% have answer-key entries written before their text, the S&E lead's inbox at T holds 3 meetings and 2 emails, and 100% of seeds record the new pack version. (src: SYN v1.3 §9.4, §12.2; SYN-KEY-01; SYN-SEED-04)
- **SC-012**: Pictures of the capture inbox and review screen exist at 1440×900 and 390×844 for every listed state, with every difference from §12.3 fixed or recorded. (src: P21)
- **SC-013**: With the assistant down, 100% of save, confirm and dismiss steps succeed. (src: NFR-AVL-10; IT-75; IT-123)

## Assumptions

- **A-01 — Reuse of earlier features**: Capture reuses:
  - F-017's mail and calendar connectors and mocks;
  - F-016's interaction rules, form, timeline and "Save an email" place;
  - F-007's document store connector and folder layout;
  - F-005's record store;
  - F-006's access rule;
  - F-008's audit;
  - F-012's background service for matching;
  - F-043's scenario engine;
  - F-010's Teams-tab support;
  - F-051's shared components and Home registry;
  - F-003's pack generator and answer key.
  
  No second framework is built. **Assumption**.
- **A-02 — Capture items in the record store**: capture items and opt-in records are hub records in the record store (FS 5.2 lists `srih_captureitem`), so they follow D12 and P20. A new table or field needs F-005's schema change, an ADR and a change request at G3. **Assumption**.
- **A-03 — No retention rule for waiting items**: no approved source says how long a New capture item may wait. This feature sets no expiry; the compliance owner may set one. **Assumption** (OI-04).
- **A-04 — Teams proof**: Teams single sign-on and pinning can only be proved in a real Teams client. In simulated mode, the sign-in path is checked against the identity mock and the tab view at 390×844. A person runs the real Teams desktop, Teams mobile and Edge checks (F-010 H9). **Source**: AGENTS.md; NFR-INT-11.
- **A-05 — Sentiment and deadlines**: FS-CAP-06 lists sentiment and deadlines. Sentiment is AI, gated by FS-AIC-05 and D6, and a proposed deadline becomes a draft commitment (FS-AIC-04, F-021), so both come with F-020. **Assumption**, following Q4.
- **A-06 — Shared mailboxes**: SYN §12.2 lists "shared inboxes" as capture data. Because mailbox access is own account only (NFR-PRV-03), a message in a shared mailbox cannot be saved in this build. The pack's shared-mailbox case tests that refusal. **Assumption**.
- **A-07 — Leavers' waiting items**: a leaver's waiting capture items are not shown to anyone. Their fate follows the leaver process (FS-ACC-09, F-009). **Assumption**.

## Scope coverage (governed-sdd)

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope or partial items |
|---|---|---|---|---|
| FS-CAP-01 | FS v1.5 | Covered | FR-001 to FR-003; Story 1 sc. 1 to 4 | Option O1 applied as Q1 default (assumed - pending review); the Outlook button itself is checked by a person in the sandbox |
| FS-CAP-02 | FS v1.5 | Covered | FR-006, FR-007; Story 2 sc. 1, 2, 3, 6 | - |
| FS-CAP-03 | FS v1.5 | Partial | FR-008, FR-009; Story 2 sc. 3, 4, 7 | Matching with no user present waits on open question Q2 (OI-08); interim: signed-in session only |
| FS-CAP-04 | FS v1.5 | Covered | FR-017 to FR-019; Story 3 sc. 6, 7 | - |
| FS-CAP-05 | FS v1.5 | Covered | FR-010; Story 2 sc. 5 | - |
| FS-CAP-06 | FS v1.5 | Partial | FR-004, FR-011, FR-013 to FR-016; Story 3 sc. 1 to 5 | Proposed summary, sentiment, topics, roles and deadlines by AI are F-020 (Q4 default; A-05) |
| FS-CAP-07 | FS v1.5 | Partial | FR-025; Story 6 | Pasting notes into a capture item is here; the AI structured proposal is F-020 (FS-AIC-01 covers "pasted note sources") |
| FS-CAP-08 | FS v1.5 | Covered | FR-026; Story 7 | Real Teams runs by a person (A-04) |
| FS-CAP-09 | FS v1.5 | Covered | FR-021, FR-022, FR-024; Story 5 sc. 1, 3 to 7 | - |
| FS-CAP-10 | FS v1.5 | Partial | FR-027; Story 8 | Recorded here; shown on the data quality dashboard by F-031 |
| FS workflow 8.1 | FS v1.5 | Partial | FR-001, FR-004, FR-016, FR-021; Story 1, 3, 5 | Step 3 (AI proposal) and step 7 (AI Suggestion log) are F-020 |
| FS workflow 8.2 | FS v1.5 | Covered | FR-006 to FR-012, FR-020; Story 2, Story 4 | Background step with no user present: Q2 |
| FS 5.2 `srih_captureitem` | FS v1.5 | Covered | FR-001, FR-019; Key Entities | - |
| FS 9.4 S2 (Capture inbox) | FS v1.5 | Covered | FR-013, FR-014; Story 3 sc. 1, 2 | AI labels on fields: F-020 |
| FS 9.4 S20 (Profile, opt-in part) | FS v1.5 | Partial | FR-006; Story 2 sc. 1 | Notification channels and digest day: F-032 and F-031 |
| FS 9.3 (My work: Capture inbox) | FS v1.5 | Covered | FR-013; Story 3 sc. 9 | - |
| FS-ROL-02 | FS v1.5 | Covered | FR-015, FR-016; Story 3 sc. 4 | - |
| FS-ROL-03 | FS v1.5 | Out of scope | - | AI role suggestion: F-020 |
| FS-AIC-01 to FS-AIC-05 | FS v1.5 | Out of scope | - | F-020 |
| FS-INT-05 | FS v1.5 | Covered | FR-016; Story 3 sc. 5 | Shown through F-016's "View source" |
| FS-ACC-01 to FS-ACC-05 | FS v1.5 | Covered | FR-002, FR-004, FR-028; Story 1 sc. 2, 5; Story 4 sc. 3; SC-010 | Rule from F-006 |
| FS-ACC-07, BRU-11 | FS v1.5 | Covered | FR-021, FR-023; Story 5 sc. 1, 2 | - |
| FS-ACC-08 | FS v1.5 | Covered | FR-006, FR-016, FR-020; Story 2 sc. 2; Story 3 sc. 5 | Audit from F-008 |
| FS-ACC-09 | FS v1.5 | Partial | Edge cases; A-07 | Leaver process is F-009 |
| BRU-02, manifest decision 1 | FS v1.5; BASELINE-MANIFEST | Covered | FR-018; Story 3 sc. 7 | - |
| BRU-13 | FS v1.5 | Covered | FR-004, FR-011 | - |
| D5 | FS v1.5 | Covered | FR-002, FR-007, FR-009 | - |
| D12 | FS v1.5 | Partial | FR-019, FR-024 | "Work with no user present uses a listed service identity" waits on Q2 (OI-08) |
| D18 | FS v1.5 | Partial | FR-008, FR-009 | Background matching with no user present: Q2 |
| D19, NFR-SEC-A11 | FS v1.5; NFR v1.5 | Open (source conflict) | FR-009 | Open question Q2, OI-08 (security lead) |
| FS v1.5 §11 "Capture rate" | FS v1.5 | Partial | FR-027; Story 8 | Measured against the 80% target in the pilot (F-036) |
| NFR-PRV-01 | NFR v1.5 | Out of scope (as a behaviour) | - | Privacy review of calendar matching and capture, signed before pilot go-live; assessment drafted before G3 (Governance flags) |
| NFR-PRV-02, NFR-PRV-03 | NFR v1.5 | Covered | FR-002, FR-007, FR-011; Story 2 sc. 6 | - |
| NFR-PRV-06 | NFR v1.5 | Partial | FR-006; Story 2 sc. 1 | Capture part of the notice; the footer notice is F-010's |
| NFR-SEC-A07 | NFR v1.5 | Covered | FR-002, FR-009, FR-026 | - |
| NFR-SEC-D03, NFR-SEC-D07 | NFR v1.5 | Covered | FR-015, FR-037 | - |
| NFR-PERF-02 | NFR v1.5 | Partial | NFR-003 | Quick check here; full pass at F-036 (WVR-PERF-01) |
| NFR-PERF-07 | NFR v1.5 | Partial | FR-009, NFR-003; Story 2 sc. 3; SC-002 | Met for signed-in users under the Q2 interim |
| NFR-UX-01, 04, 05, 06, 09, 10 | NFR v1.5 | Covered | FR-030, FR-031; Story 7 sc. 3 | Independent accessibility audit at F-036 |
| NFR-UX-02 | NFR v1.5 | Partial | FR-026; Story 7 | Real Teams and Edge by a person (A-04) |
| NFR-UX-08 | NFR v1.5 | Out of scope | - | Usability test with five pilot users (under 30 seconds to confirm) at F-036 |
| NFR-AVL-10, NFR-AVL-11, NFR-INT-03 | NFR v1.5 | Covered | FR-024, FR-029, FR-030; Story 10; Story 5 sc. 5, 6 | - |
| NFR-INT-09 | NFR v1.5 | Covered | NFR-001 | - |
| NFR-RF-01, NFR-RF-04 | NFR v1.5 | Covered | FR-028; SC-010 | Capture surfaces |
| NFR-ARC-01, NFR-ARC-02 | NFR v1.5 | Covered | NFR-002 | - |
| NFR-AI-08 | NFR v1.5 | Covered | FR-033 | - |
| IT-05 | SIM v1.5 | Covered | FR-001, FR-016, FR-021; Story 1 sc. 1; Story 5 sc. 1 | - |
| IT-06 | SIM v1.5 | Open | FR-023; Story 5 sc. 2 | Open question Q3 (OI-09); interim covers the restricted folder with a user-chosen level |
| SIM v1.5 §5.5 "Correspondence", restricted part | SIM v1.5 | Open | FR-023 | Q3 (OI-09) |
| IT-07 | SIM v1.5 | Covered | FR-007 to FR-009; Story 2 sc. 3 | Signed-in user under the Q2 interim |
| IT-08 | SIM v1.5 | Covered | FR-010; Story 2 sc. 5 | - |
| IT-09 | SIM v1.5 | Covered | FR-020; Story 4 | - |
| IT-10 | SIM v1.5 | Covered | FR-017; Story 3 sc. 6 | - |
| IT-11 | SIM v1.5 | Out of scope | - | AI Suggestion log: F-020 |
| IT-75, IT-123 | SIM v1.5 | Covered | FR-029; Story 10 sc. 1 | - |
| IT-77 | SIM v1.5 | Covered | FR-024, FR-030; Story 10 sc. 2 | - |
| IT-103, IT-114, IT-120, IT-125, IT-126 | SIM v1.5 | Covered | FR-001 to FR-003, FR-009, FR-012, FR-030; Story 1 sc. 3, 4; Story 2 sc. 7, 9 | End-to-end parts of F-017's connector tests |
| IT-121 | SIM v1.5 | Covered | FR-030; Story 10 sc. 3 | - |
| IT-122 | SIM v1.5 | Covered | FR-024; Story 5 sc. 5 | Q5 default (assumed - pending review) |
| SIM v1.5 §7.3 (IT-07 scenario file) | SIM v1.5 | Covered | Story 2 sc. 3 | - |
| SIM v1.5 §8 steps 2 and 4 | SIM v1.5 | Covered | Story 1, Story 2 | Step 3 (AI proposal): F-020 |
| SIM-CON-08, SIM-MCK-05, SIM-MCK-09, SIM-MCK-14, SIM-DAT-01 to 03, 07, 09 | SIM v1.5 | Covered | FR-033, FR-034, FR-037 | - |
| SYN-SEED-01 to SYN-SEED-05, SYN-TIM-01 | SYN v1.3 | Covered | FR-034, FR-037; Story 9 sc. 4 | - |
| SYN-KEY-01, 02, 04, 06 | SYN v1.3 | Covered | FR-036; Story 9 sc. 3 | - |
| SYN v1.3 §8 rows 3, 4, 7, 22, 23 | SYN v1.3 | Covered | FR-005, FR-008, FR-025, FR-035 | - |
| SYN v1.3 §9.4 (S&E lead inbox at T) | SYN v1.3 | Covered | FR-035; Story 9 sc. 2 | - |
| SYN v1.3 §9.2 ("Capture items waiting at T: 35") | SYN v1.3 | Out of scope | - | Pilot volume; comes with the pilot pack |
| SYN v1.3 §10.3 ("Non-stakeholder mail ignored ≥ 98%" and the other AI scores) | SYN v1.3 | Out of scope | - | AI capture scoring: F-020 |
| SYN v1.3 §12.2 row FS-CAP | SYN v1.3 | Covered | FR-035; Story 9 sc. 1 | - |
| SYN-SAF-01, 02, 06, 09; manifest decisions 4 and 5 | SYN v1.3; BASELINE-MANIFEST | Covered | FR-037 | - |
| FS-NOT-06 (daily Teams summary of new capture items) | FS v1.5 | Out of scope | - | F-032 (notifications) |
| P21; design-system §12.3, §13 | Constitution 1.5.0; design-system | Covered | FR-014, FR-032; Story 3 sc. 2, 8 | - |
| DC-05, DC-07 | Data classification v2.4.0 | Covered | FR-007, FR-028 | - |
| MS-12 | M365 guardrails v2.7.0 | Covered | FR-033 | - |
| F-018 brief ("extend the pack generator and the answer key") | features.yml | Covered | FR-034 to FR-037; Story 9 | - |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| SRIH Engager | Saves emails, opts in to matching, reviews, confirms, dismisses, pastes notes, uses "Add me". **Source**: FS §2.1, §2.2; FS-CAP-01 to 07. | Their own mailbox, calendar and capture items only. Confirms only into a scope they belong to and a sensitivity they are cleared for. |
| SRIH Relationship Owner, SRIH S&E Lead, SRIH Data Steward | As an engager, for their own capture items. They see no other user's capture items. **Source**: FS 2.2 (create rights). | As above. |
| SRIH Approver, SRIH Executive, SRIH Compliance Reviewer | No create right (FS 2.2), so they cannot confirm a capture item into an interaction. Whether they may opt in is open: **Proposal**: the capture inbox is offered only to roles with a create right. | None beyond their role. |
| SRIH Hub Administrator, SRIH Support Admin (UST) | No access to anyone's capture items. Support receives failure alerts only (NFR-AVL-11), with no content. | None. |
| Hub background service (F-012) | Holds opt-in states, the stopped-user list and subscription state. Runs matching only in the user's signed-in session under the Q2 interim. | No identity of its own towards Outlook (Q2 open). |
| Person running the sandbox | Installs the Teams package and runs the Outlook save and real Teams checks in the UST simulation tenant. | Synthetic data only. |
| Test author and reviewer | Use the answer key. | Answer key; never loaded into the hub. |

## Data and classification

| Entity or field (FS name) | Data class | New or existing | About a person? |
|---|---|---|---|
| Capture item: source type, source reference, status, user, times | general (**Proposal**) | New | Yes (whose item) |
| Capture item: proposed title, people, organisation, date | general-personal (work details only, BRU-13) | New | Yes |
| Capture item: notes text (pasted) and proposed stakeholder views | opinion (column-secured; F-016 FR-016) | New | Yes |
| Calendar matching opt-in and its audit entries | general-personal | New | Yes |
| Subscription record, client state value, last point read | general (technical); client state value treated as a secret-like value, never logged (**Proposal**) | New | No |
| Capture rate figures per user | general-personal; may profile a person (Governance flags) | New | Yes |
| Interaction, links, documents created on confirm | As F-016 and F-007 classify them | Existing | Yes |
| Message body, meeting body, attachment content | Not stored by capture (FR-019); the attachment is stored as a document at the interaction's sensitivity | Read only | May be |
| (none) | prohibited: government or financial identifiers, health records, personal contact details | Never generated or stored | - |

Each new field is classified and approved before it is added to a model, contract or screen (DC-02). (src: DC-01 to DC-09 @ Data Classification and Privacy Standard v2.4.0)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-002 Outlook mail | CON-02 | Read, as the signed-in user, own mailbox | One saved message and its attachments, by reference; read again for "View source" and for storing a waiting attachment | general, general-personal, sensitive | MVP; simulated here, sandbox by a person, never live |
| SYS-021 Outlook calendar | CON-03 | Read, as the signed-in user in their session, own calendar; change notifications in | Ended meetings, changes since a point, subscription set-up, renewal and removal, with opt-in state and client state supplied | general, general-personal | MVP; simulated only here |
| SYS-004 SharePoint Online | CON-05 | Write, as the signed-in user | Attachments stored as documents in the folder for scope and sensitivity | general, sensitive, restricted | F; simulated only here |
| SYS-006 Dataverse | CON-08 | Read and write, as the signed-in user | Capture items, opt-in records, interactions, links, people matching | general, general-personal, opinion | F; simulated only here |
| SYS-003 Microsoft Teams | none (platform for the tab) | The Teams client hosts the web app tab | Single sign-on into the tab; no data sent to Teams by this feature | general | MVP; package checked by a person |
| SYS-001 Entra ID | CON-01 (sign-in, F-004) | Sign-in, including Teams single sign-on | The signed-in user's identity | general-personal | F |

No direct call from the web app to a service is added; everything goes through the backend-for-frontend (D14, NFR-INT-06). (src: integration-catalogue.yaml v2.7.0)

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-SEC-A07, NFR-SEC-A11 | Delegated, own mailbox and calendar only; the "no user present" conflict is Q2 |
| NFR-PRV-01, NFR-PRV-02, NFR-PRV-03, NFR-PRV-06 | Privacy review of calendar matching and capture; work details only; opt-in, revocable, stop at once; notice |
| NFR-PERF-02, NFR-PERF-07 | Capture inbox page; 30 minutes from meeting end |
| NFR-AVL-10, NFR-AVL-11, NFR-INT-03 | AI off still works; none lost or doubled; support alerted |
| NFR-UX-01, 02, 04, 05, 06, 08, 09, 10 | Accessibility, Teams desktop and mobile, plain English, error text; NFR-UX-08 at F-036 |
| NFR-RF-01, NFR-RF-04 | Capture surfaces join the ring-fencing test pack |
| NFR-INT-09 | Simulated suite with no tenant |
| NFR-ARC-01, NFR-ARC-02 | Australia only |
| NFR-SEC-D03, NFR-SEC-D07 | Classification on every record; synthetic test data |
| NFR-AI-08 | Hidden instructions in mail and notes never acted on |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Capture inbox, review screen, header count, Home item, "Add me", attachments on the interaction, the Teams tab. Ring-fencing and residency assessment (D14) before G3; the capture surfaces join the ring-fencing test pack (FR-028). |
| Scores, ranks, profiles or records opinion about a person | Yes | The capture rate per user is a measure of a named staff member's work, and pasted notes and stakeholder views hold opinion. Privacy and automated-decision assessment (D12) before G3, covering calendar matching and capture (NFR-PRV-01). The compliance owner decides whether REG-004 applies. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-002/CON-02, SYS-021/CON-03, SYS-004/CON-05, SYS-006/CON-08, SYS-003 (tab), SYS-001/CON-01. Connector specification updates (D11) for each operation added; every mock exists already (F-005, F-007, F-017). |
| Needs live use of a system the catalogue marks `not_approved` | No | All are `status: baseline`; nothing is set to live. |
| The web app would call a service directly, not through the backend-for-frontend | No | All through the backend-for-frontend. |
| Sends anything to a person or system outside the organisation | No | Nothing is sent outside; support alerts go to UST support inside the managed service (D20, BRU-12). |
| Adds an AI behaviour, source or agent | Yes | No AI runs in this feature (Q4). Two AI touchpoints: (1) the coding agent writes the new invented emails, notes and events into the pack generator at build time under WVR-002 (manifest decision 4); (2) capture items and pasted notes become the input to AI capture (F-020), and the pack carries injection traps for it. Review E09 before G3. No new AI service, so NFR-AI-11 and NFR-AI-12 are not triggered. |
| Adds a licence, service or usage charge | No | No new licence or service. A Teams app package and an Outlook save action use the existing Microsoft 365 licences (SIM v1.5 §4.2). Cost model (D13) records zero, with the reason. |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing), `REG-002` (Australia only), `REG-003` (privacy by design: mailbox and calendar), `REG-004` (automated-decision transparency: per-user capture rate), `REG-009` (prohibited data never enters). This spec does not decide whether or how they apply; the compliance owner does. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 to A-07 | Assumption | As in Assumptions above | Tech lead (A-01, A-02, A-04); compliance owner (A-03, A-06, A-07); product owner (A-05) | G3 |
| Q1, Q4, Q5 | Assumed default | Applied and marked "(assumed - pending review)"; see `clarifications-pending.md` | Product owner; UST architecture (Q1) | G2 |
| Q2 | Open (source conflict) | Calendar matching with no user present (F-017 OI-08). Interim: signed-in session only | Security lead | G2, before the plan |
| Q3 | Open (human-owned files) | IT-06 and the restricted Correspondence row (F-017 OI-09). Interim: user-chosen restricted level | Catalogue owner; product owner | G2 |
| P-01 | Proposal | Matching and proposed people only over people the user may open; others shown as "Not a known stakeholder" (FR-004, FR-008, FR-011) | Security lead | G3 |
| P-02 | Proposal | Calendar matching off by default; items already offered stay after opt-out (FR-006, FR-007) | Compliance owner | G3 |
| P-03 | Proposal | Meeting body not copied into the proposal (FR-011) | Compliance owner | G3 |
| P-04 | Proposal | Dismissed meetings not offered again; a re-saved email is a new item (FR-017, Edge cases) | Product owner | G3 |
| P-05 | Proposal | "Add me" adds only the user's own link; a user who may not open the interaction keeps an ordinary item (FR-020) | Security lead | G3 |
| P-06 | Proposal | All file attachments ticked by default (FR-021) | Product owner | G3 |
| P-07 | Proposal | Capture rate counts "Add me" as confirmed and dismissed items as matched; no rate without a matched meeting (FR-027) | Product owner | G3 |
| P-08 | Proposal | Scope pre-filled only when the user has one; sensitivity never pre-filled (FR-015) | Compliance owner | G3 |
| P-09 | Proposal | Capture inbox offered only to roles with a create right (Actors and access) | Product owner | G3 |
| P-10 | Proposal | Automatic replies and no-stakeholder emails are flagged and offered for dismissal, not dropped (FR-005) | Product owner | G3 |
| OI-01 | Open item for a person | `Mail.Read` and `Calendars.Read` (delegated) are still `proposed` in the permission register (**Observed**). The security lead approves them before use outside simulated mode (MS-06). | Security lead | Before sandbox use |
| OI-02 | Open item for a person | Teams single sign-on changes the hub's Entra app registration (Teams client apps allowed to request a token for the hub). It adds no Microsoft Graph scope (**Proposal**). The security lead reviews the change (graph-m365-integration skill). | Security lead | G3 |
| OI-03 | Open item for a person | `features.yml` does not list F-007 in F-018's `depends_on`, though capture stores attachments through CON-05 (review note; F-007 OI-05). The roadmap is human-owned. | Product owner | Replanning |
| OI-04 | Open item for a person | Retention for waiting capture items (A-03) | Compliance owner | Before G7 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Capture item, Capture inbox, Interaction, Link, Role, Scope, Sensitivity | Glossary holds placeholders only (**Observed**); names taken from FS v1.5 (§5.2, §6.4, §9.4) |
| Calendar matching, Opt-in, Capture rate | Not listed; names taken from FS v1.5 (FS-CAP-02, 03, 10) |
| Change subscription, Change point, Stopped-user list | Not listed; names taken from F-017 spec and SIM v1.5 (IT-114) |
| Access plant, Canary, Injection trap, Answer key | Not listed; names taken from SIM v1.5 and SYN v1.3 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-018 brief, 2026-12-08 | Not a file |
| `features.yml` (F-018 entry) | Draft backlog | `11669a7267aa` |
| `AGENTS.md` | Unversioned | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `governance/harness/guardrails.md` | Unversioned | `f113299caf37` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
| `governance/standards/graph-permission-register.yaml` | v2.7.0 | `d3ee08d550c9` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `design/design-system.md` (§12.3, §13) | Unversioned | `36081df7bf72` |
| `docs/roadmap.md` (F-018 review notes; hold-aside condition) | Unversioned | `b5eb7492aa84` |
| `specs/017-outlook-mail-and-calendar/spec.md` (Q1 to Q8, FR-009, FR-010, OI-04, OI-08, OI-09) | F-017 spec | `75e5dc642c22` |
| `specs/016-interaction-history/spec.md` (FR-010 to FR-029) | F-016 spec | `5e899892bce6` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | Draft waiver | `a67fcde47a33` |
| `data/synthetic/generate-pack.ts` (pack 2.12.0; observed only) | Pack 2.12.0 | `47b564d91965` |
| `data/synthetic/seeded-users.ts` (calendar opt-in mark; observed only) | Pack 2.12.0 | `82026b86b3b1` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
