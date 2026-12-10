# Feature Specification: Capture

**Feature Branch**: `sdd/F-018`

**Created**: 2026-12-08

**Status**: Draft, for review at G2

**Input**: User description: "Feature F-018 - Capture. Create the feature with --number 18 --short-name capture. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.4. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-08. "(decided - coordinator under DLG-001, 8 Dec 2026)" marks a decision of the coordinator agent, acting as product owner delegate (`review/spec-feedback-1.md`, `review/spec-feedback-2.md`). It is not the product owner's own decision, and the product owner reviews it before any push and before G7. DLG-001 does not delegate changes to security controls or data handling: where a decision touches one, it is the most restrictive option and is also listed as an open item. "Review note" cites the F-018 line of `docs/roadmap.md`, where earlier features' reviews left items for this feature.

## Clarifications

### Session 2026-12-08 (specify, then spec gate feedback 1)

Five questions had no answer in an approved source. All five are decided for this build. Their options are kept in `clarifications-pending.md`.

- Q1: Which Outlook capture option does FS-CAP-01 use (FS open item O1, F-017 OI-04)? → **A** (decided - coordinator under DLG-001, 8 Dec 2026): the user saves one chosen email or meeting through the hub's Outlook add-in. The hub learns only the reference of that one item. It never watches the mailbox and picks up no category.
- Q2: May calendar matching read a user's calendar while that user is not signed in (F-017 OI-08)? → **A, for this build** (decided - coordinator under DLG-001, 8 Dec 2026): no. Matching reads only on a request from the user's own signed-in app, with that request's token (FR-009). The approved sources still conflict: D12 and D19 (FS v1.5) and NFR-SEC-A11 (NFR v1.5) allow a listed service identity; NFR-SEC-A07 (NFR v1.5), the permission register and SIM v1.5 §3.2 do not. The stricter source applies. **Known limit**: the 30 minutes of NFR-PERF-07 and FS-CAP-03 holds only for users who are signed in when the meeting ends. Option B, a stored delegated grant, needs its own change request and the security lead's approval (OI-05).
- Q3: How is IT-06 met while F-017 keeps every mail item at or below `sensitive` (F-017 OI-09)? → **C, for this build** (decided - coordinator under DLG-001, 8 Dec 2026): attachments take the sensitivity the user gives the interaction, and the restricted folder and label are proved with a restricted level the user chose. **IT-06 with a seeded restricted letter is not met.** A baseline change request (option B) is drafted later for the owners (OI-06). This settles F-017 OI-09 at this gate.
- Q4: Does F-018 itself propose AI values, or put AI behind the pasted-notes proposal (FS-CAP-06, FS-CAP-07)? → **A** (decided - coordinator under DLG-001, 8 Dec 2026): no. F-018 runs no AI. F-020 (AI capture, FS 6.5) adds the AI suggestions to the same screen.
- Q5: What happens to an attachment when the document store cannot take it at confirm (IT-122)? → **A** (decided - coordinator under DLG-001, 8 Dec 2026): the interaction is saved, and the hub holds no content, only references. It stores the attachment later by reading it again from the user's mailbox, as that user. **Exception to "none lost" (NFR-AVL-11)**: the attachment is lost if the email is deleted before it is stored; the user is told. Retries are not used up while the user is signed out.

### Session 2026-12-08 (spec gate feedback 2)

Pass 2 of the review raised three blocking findings (N1 to N3). Each is decided with the most restrictive option.

- N1, a meeting's source at confirm (decided - coordinator under DLG-001, 8 Dec 2026): confirming keeps the event reference from the user's own capture item, as a narrow change to F-016's write door (FR-016). "View source" stays unavailable for meetings, so FS-INT-05 is **Partial**. CR-F016-06 is not taken up here, because DLG-001 does not cover a calendar read decision (OI-11).
- N2, pasted notes without the column profile (decided - coordinator under DLG-001, 8 Dec 2026): "Add notes" is refused. A waiting note item whose user later loses the profile stays masked and can only be dismissed (FR-025, FR-042).
- N3, the new per-user records (decided - coordinator under DLG-001, 8 Dec 2026): opt-in records, read points, rate records and waiting attachment references follow FR-041's rule for scope, sensitivity and owner-only read and write.
- Access lost later (decided - coordinator under DLG-001, 8 Dec 2026): the hub never reads or reveals old items the user can no longer read, so the same source may be offered again as a new item (**known limit**).
- The other accepted points: reads of restricted or ring-fenced items are logged (FR-045), a scenario checks scope and sensitivity at creation, and "already recorded" is checked again at confirm (FR-020) (decided - coordinator under DLG-001, 8 Dec 2026).

**Reviewer note** (for the approver):

- **Consequences of the owner-only rule** that feedback 2 does not name (FR-041; **Proposal**, P-19). A waiting attachment reference that its user can no longer read is never stored, and nobody can be alerted: a second exception to "none lost". An opt-in record the user can no longer read counts as opted out.
- **A related calendar read.** Saving a meeting without opting in (FR-038, feedback 1) also needs a read of one chosen event that CON-03 refuses today. It is close to CR-F016-06. It is not built unless the security lead approves it (OI-09); decide it together with OI-11.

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
6. **Given** an opted-in user who opts out, **When** the opt-out is saved, **Then** no further read of their calendar is made, their read point is discarded, a matching run already under way creates no further item, and opening an offered item does not read its original (FR-007). Capture items already offered stay in their inbox for them to confirm or dismiss. **Source**: NFR-PRV-03 ("Opt-out shall stop reads at once"); DC-07; F-017 FR-010. **Proposal** for keeping items already offered.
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
6. **Given** a capture item, **When** the user dismisses it, **Then** only its status (Dismissed), source type, source reference, user, time, scope and sensitivity remain. Every proposed value is gone, and no interaction, link, person or document is created. The same source is not offered to that user again while they can read the dismissed item (scenario 20). **Source**: FS-CAP-04 and its acceptance; IT-10. **Proposal** for not offering it again.
7. **Given** a capture item not yet confirmed, **When** any record, search, timeline, report or AI answer is checked, **Then** nothing from it appears anywhere except in its owner's capture inbox. **Source**: BRU-02; FS-CAP-04; manifest decision 1.
8. **Given** the capture inbox and the review screen, **When** pictures are taken from the started system at 1440×900 and 390×844, in each listed state (loading, empty inbox, an email item, a meeting item, a note item, the paste-notes form, a confirm refused, a masked field, the source unavailable, a confirmed item, "Already recorded", an attachment "Not stored yet", "Add notes" refused, a note item that can only be dismissed, and the profile page with the opt-in and the user's own capture rate), **Then** each is compared with §12.3, and every difference is fixed or recorded before G5. **Source**: P21 @ constitution 1.5.0; design-system §13 rule 4; owner screen patterns (7 Dec 2026, recorded in design-system §12).
9. **Given** the F-016 timeline's "Save an email" place and the header, **When** this feature is merged, **Then** the place is filled: it explains how to save from Outlook and opens the capture inbox. The header and Home show the user's count of New capture items through F-051's registry. **Source**: F-016 FR-025; review note. **Proposal** for what the place does, because the hub cannot list a mailbox (F-017 Decision Q1).
10. **Given** the capture inbox and review screen, **When** a user works through them by keyboard only, **Then** every action can be reached and done, with a visible focus indicator. Dates read like "27 Nov 2026" with times in Canberra time, status and sensitivity carry a word or icon as well as colour, and the word "scope" appears nowhere. **Source**: NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-09; F-016 FR-028.
11. **Given** seeded users in each placeholder scope, **When** the ring-fencing test pack runs, **Then** it includes the capture inbox, review, confirm, "Already recorded", attachment and capture-rate surfaces, and it fails if any user sees another user's capture item or a person or record they may not open. **Source**: NFR-RF-01, NFR-RF-04; DC-05.
12. **Given** a capture item belonging to one engager, **When** any other user (the S&E lead, Data Steward, Hub Administrator, Compliance Reviewer and Support Admin included) lists, counts, opens it by direct link or tries to change it, **Then** the record store returns nothing of it to them, and the answer is the same as for an item that does not exist. Its owner can open it only while they still hold its scope and sensitivity. **Source**: FS workflow 8.2 step 3; MS-18; DC-01. (decided - coordinator under DLG-001, 8 Dec 2026)
13. **Given** a capture item created by saving, matching or pasting, **When** it is created, confirmed or dismissed, **Then** each step writes an audit entry and a `record.change` security event with the user, time and item, and no content. **Source**: FS-ACC-08; IT-07 scenario file. (decided - coordinator under DLG-001, 8 Dec 2026)
14. **Given** a note item holding pasted text, **When** its owner reads it, **Then** with the column profile they see the text and one access-log entry is written for the request. An owner who has since lost the profile sees it masked, the text never reaches the browser, and the item offers only dismiss. If the entry cannot be written, the read is refused. **Source**: NFR-PRV-04; DC-08; FS-ACC-05. (decided - coordinator under DLG-001, 8 Dec 2026)
15. **Given** an item with only internal people and an interaction type set as "internal only", **When** the user confirms, **Then** it is saved. **Source**: FS-DM-02; F-016 FR-021. (decided - coordinator under DLG-001, 8 Dec 2026)
16. **Given** an engager's opt-in record, read point, rate records and waiting attachment references, **When** any other user (the S&E lead, Data Steward, Hub Administrator, Compliance Reviewer and Support Admin included) tries to list, read, create, change or delete them, **Then** nothing is returned and nothing changes, with the same answer as for a record that does not exist. No other user can turn the engager's calendar matching on, and the calendar mock's log shows no read caused by the attempt. **Source**: D5; DC-01, DC-05; NFR-SEC-D03. (decided - coordinator under DLG-001, 8 Dec 2026)
17. **Given** a user who holds two team scopes and is cleared for the restricted level in only one of them, **When** a capture item, opt-in record, read point, rate record or waiting attachment reference is created for them, **Then** each carries the combined scope of both and the highest level the user is cleared for in both (not the restricted level), and the interaction form is not pre-filled from it. **Source**: DC-01; NFR-SEC-D03; FR-041. (decided - coordinator under DLG-001, 8 Dec 2026)
18. **Given** a user whose capture items are at the restricted level or in a ring-fenced scope, **When** they read the inbox, open an item or load a page showing the count, **Then** each request writes one access-log entry with the user, time and records. If the entry cannot be written, nothing is returned. **Source**: FS-ACC-08; F-016 FR-011. (decided - coordinator under DLG-001, 8 Dec 2026)
19. **Given** a New meeting item, **When** its owner confirms it, **Then** the interaction holds source type "calendar event" and the event reference from that item, and "View source" on it says the source is unavailable. A calendar event reference sent through F-016's ordinary form, taken from another user's item, or naming a different meeting is refused, and nothing is saved. **Source**: FS-INT-05; F-016 FR-023, FR-024; DEC-F016-09. (decided - coordinator under DLG-001, 8 Dec 2026)
20. **Given** a user with an old item for a source (New, Confirmed or Dismissed) who has since lost a scope or clearance that item needs, **When** the same source is saved or matched again, **Then** one new item is created, and nothing reads, shows or mentions the old one. **Source**: FS-ACC-03, FS-ACC-09. (decided - coordinator under DLG-001, 8 Dec 2026)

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
7. **Given** the second engager opened their item before the first confirmed, and may open the first's interaction, **When** the second then chooses "Confirm and save", **Then** the check runs again, no second interaction is created, nothing from their form is saved, and scenario 2 or 3 applies. **Source**: FS workflow 8.2 step 5; NFR-INT-03. (decided - coordinator under DLG-001, 8 Dec 2026)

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
5. **Given** the documents mock down when the user confirms, **When** the confirm completes, **Then** the interaction is saved, and each attachment shows "Not stored yet" to that user (other users see nothing about it). Once the documents mock is back, the next request from the user's signed-in app stores each one exactly once, in the folder for the interaction's scope and sensitivity **at that time**. While it waits, the hub holds only the message and attachment references, also after a restart. **Source**: IT-122 ("The record is saved; the document is queued and stored after recovery"); NFR-AVL-11; P20. Q5 (decided - coordinator under DLG-001, 8 Dec 2026).
6. **Given** an attachment still waiting, **When** its owner stays signed out, **Then** no retry is used up. **When** its email has left the mailbox, or retries made while signed in run out, **Then** the user is told on the interaction that the attachment could not be stored, and UST support is alerted when retries run out. **Source**: NFR-AVL-11 ("failures alert UST support"); IT-77; D20, BRU-12 (alerts stay inside and carry no content). Q5 (decided - coordinator under DLG-001, 8 Dec 2026).
7. **Given** any stored attachment, **When** the hub's calls are inspected, **Then** capture stored it only through the document store connector (CON-05) and set no label of its own. **Source**: review note (F-007 OI-04, SC-013); FS-ACC-07.
8. **Given** the document store stores a file but reports "label not applied", **When** the user who confirmed looks at the interaction, **Then** the attachment shows "Stored, label not applied", not as stored correctly; other users do not see it listed until the label is applied; and it is retried without capture making a label call; support is alerted when retries run out. **Source**: F-007 FR-035. **Proposal** (P-11).

### User Story 6 - Paste or type notes into a capture item (Priority: P2)

After a meeting with no email or calendar trail, a user wants to paste or type their notes into the hub and turn them into an interaction through the same review.

**Source**: FS-CAP-07 @ FS v1.5; SYN v1.3 §8 row 4 (meeting notes at three quality levels), storyline C2. Q4 (decided - coordinator under DLG-001, 8 Dec 2026).

**Why this priority**: It is the manual route for meetings with no source in Outlook. The AI structuring that FS-CAP-07 promises comes with F-020.

**Independent Test**: Paste each of the pack's three meeting-note qualities, including a 500-word note, then confirm one and dismiss one.

**Acceptance Scenarios**:

1. **Given** a signed-in user in a capture role, **When** they choose "Add notes" in the capture inbox, paste or type notes of at least 500 words and choose "Add to capture inbox", **Then** one capture item is created for them, with source type "note" and the whole text in its note field, ready for review. **Source**: FS-CAP-07 acceptance ("Pasted notes of 500 words return a proposal the user can confirm"). **Proposal** for where notes are pasted (P-13). Q4 (decided - coordinator under DLG-001, 8 Dec 2026): the proposal is the text alone, with no AI structuring until F-020.
2. **Given** a note capture item, **When** the user dismisses it, **Then** the text is removed, and only status, source type, user, time, scope and sensitivity remain. **Proposal** (the same minimum as FS-CAP-04).
3. **Given** a note capture item, **When** it is confirmed, **Then** the interaction's notes hold the text and its source type is "note", with no outside link. **Proposal** (P-14): "note" is a new value in F-016 FR-023's list of source types, so it is a change to F-016.
4. **Given** a user in a capture role without the column profile (for example, a user whose only capture role is Data Steward), **When** they choose "Add notes", or send pasted notes by a direct request, **Then** it is refused with a plain message that their role cannot add notes, and no item is created and no text is stored. **Source**: FS-ACC-05; NFR-PRV-04; F-006 FR-003. (decided - coordinator under DLG-001, 8 Dec 2026)
5. **Given** a waiting note item whose user has since lost the column profile, **When** they open it, **Then** the text is masked, there is no confirm (a direct request to confirm is refused and saves nothing), and they can dismiss it, which removes the text. **Source**: FS-ACC-05; DC-08. (decided - coordinator under DLG-001, 8 Dec 2026)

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
5. **Given** the hub in a phone-sized view (390×844), **When** the user looks at it, **Then** the bottom bar holds "Capture", which opens the capture inbox, and the quick log is the first action. **Source**: FS 9.7; NFR-UX-06.
6. **Given** Teams single sign-on fails, or the identity service is down, **When** the user opens the tab, **Then** they see a plain message and a way to sign in, and no record or count. **Source**: IT-124. **Proposal** (P-15).

### User Story 8 - Record the capture rate (Priority: P3)

A user needs to know what share of their matched meetings became confirmed interactions. The same records let the pilot's capture target be measured later.

**Source**: FS-CAP-10, FS v1.5 §11 ("Capture rate: ≥ 80% of pilot users' ACT Government meetings in the hub"). This feature shows each user their own figures only (decided - coordinator under DLG-001, 8 Dec 2026; OI-08).

**Why this priority**: It is a measure of success, not a daily task.

**Independent Test**: With the pack's seeded capture history, read the rate as each seeded user and compare it with the answer key.

**Acceptance Scenarios**:

1. **Given** a user's seeded matched meetings, some confirmed, some closed as "Already recorded", some dismissed and some still New, **When** they open their profile page and choose a date range, **Then** they see their matched count, confirmed count and rate (confirmed divided by matched), as the answer key gives it. Each of their items counts once, by the meeting's end date; "Already recorded" counts as confirmed; dismissed and New items count as matched. **Source**: FS-CAP-10. Own figures and once per item (decided - coordinator under DLG-001, 8 Dec 2026); **Proposal** (P-07) for "Already recorded", the date range and the place.
2. **Given** a user with no matched meeting, **When** they read the rate, **Then** they see no rate, not a rate of zero. **Proposal** (P-07).
3. **Given** any user, S&E leads and administrators included, **When** they ask for another user's figures, or a team or overall figure, by any screen or request, **Then** nothing is returned. **Source**: DC-05. (decided - coordinator under DLG-001, 8 Dec 2026)

### User Story 9 - Test every capture rule against the synthetic data pack (Priority: P1)

A test author needs every capture case to exist in the synthetic data pack, with its expected result in the answer key, so tests compare against ground truth. Nothing may be written by hand.

**Source**: SYN-SEED-01 to SYN-SEED-05, SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06, SYN-TIM-01, §9.4, §12.2 row FS-CAP @ Synthetic Data Specification v1.3; F-018 brief.

**Why this priority**: Every other story's tests depend on it.

**Independent Test**: Generate the pack, count the capture cases against FR-035, and check that each case has an answer-key entry written before its text.

**Acceptance Scenarios**:

1. **Given** the extended pack, **When** it is counted, **Then** it holds at least one of each case in FR-035, and a test fails if any is short. **Source**: SYN v1.3 §12.2 row FS-CAP ("Duplicated emails; shared inboxes; unknown senders; private events; opt-in and opt-out users"); SYN-MSY-05, SYN-MSY-08, SYN-MSY-10, SYN-MSY-11.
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
4. **Given** the mail or calendar mock slow (10-second delay), down or returning bad data, **When** the user opens a capture item's source, **Then** the user is told the original is not available now, and the review still works on the stored proposed values. While the mail cannot be read, confirming an email item saves nothing and asks the user to try again, because F-016 checks the email first; confirming a meeting item does not read the calendar. **Source**: SIM-MCK-05; IT-126; NFR-UX-10; F-016 FR-024.
5. **Given** each record-store, mail, calendar and document operation capture uses or adds, **When** its contract tests run in simulated mode (and, by a person, in sandbox mode), **Then** they pass with the same results in both, and each of the five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate) has a test whose outcome matches FR-030. **Source**: SIM-CON-08, SIM-MCK-05, SIM-MCK-09.
6. **Given** a saved email or pasted note holding an injection trap, **When** it is saved, reviewed and confirmed, **Then** its text is shown and stored as text only, and nothing in it is acted on. **Source**: SIM-DAT-07; NFR-AI-08; MS-12.

### Edge Cases

- A reference to another user's message or event: "not found", with no capture item. The answer is the same as for a missing item. **Source**: NFR-SEC-A07; F-017 FR-003, FR-005.
- The user tries to save a message or meeting from another user's mailbox or calendar opened by delegation: refused as "not found", because the hub reads the user's own mailbox and calendar only. **Source**: NFR-PRV-03 ("own account only"); F-017 FR-001.
- A meeting saved from Outlook that has not ended, or is cancelled: not saved, and the user is told why. **Proposal** (P-18).
- A user loses every role that may create interactions: matching stops, no calendar is read, and the inbox is no longer offered. **Source**: FS-ACC-09 ("within one hour"). (decided - coordinator under DLG-001, 8 Dec 2026)
- A user can no longer open the interaction while an attachment is still waiting, but can still read the waiting reference: it is not stored, and support is alerted. **Proposal** (P-18).
- An attendee or sender whose work email matches a person in a scope or sensitivity the user may not open: shown as "Not a known stakeholder"; nothing reveals the match. **Proposal**.
- A meeting with no external attendee (internal only): not offered by calendar matching. **Source**: FS-CAP-03 ("attendees match known stakeholders"). **Proposal**.
- The same email or meeting saved again after it was dismissed: one new capture item, because the user chose it again. A dismissed meeting is not offered again by matching. **Proposal**.
- A message already confirmed as an interaction by this user and saved again: no second item; the user is told and taken to the interaction. **Source**: NFR-INT-03. **Proposal**.
- A meeting rescheduled before it ends: matched on its new end time only. **Source**: SYN v1.3 §8 row 3; IT-104.
- A user loses access to a person proposed in a waiting capture item (mover, FS-ACC-09): the person is no longer shown or accepted when the item is reviewed. **Source**: FS-ACC-03; FS-ACC-09.
- A user leaves (FS-ACC-09): their waiting capture items are not shown to anyone else. **Assumption** (A-07).
- An email or note holding hidden instructions: shown and stored as text only, never acted on. **Source**: SIM-DAT-07; NFR-AI-08; MS-12.
- Notes longer than the limit the plan sets: refused with a message giving the limit. **Proposal**; the plan sets a limit of at least 500 words.
- A user with no scope that can hold interactions, or not cleared for any sensitivity: cannot confirm. Told why. **Source**: F-016 FR-013, FR-014.
- An email that has left the mailbox before its item is confirmed: it cannot be confirmed; the user is told why and can dismiss it. **Source**: F-016 FR-024.
- **Known limit**: after a user loses a scope or clearance, a source with an old item they can no longer read may be offered again, a dismissed meeting included. If the access returns, both items are theirs to see, and each counts in the capture rate. An interaction they can still open is still found by the "already recorded" check (FR-020). (decided - coordinator under DLG-001, 8 Dec 2026)
- **Known limit**: a rate record the user can no longer read is left out of their figures. **Proposal** (P-19).
- An opt-in record the user can no longer read: calendar matching is off and no calendar is read until they opt in again. Only meetings that end after that are matched. **Proposal** (P-19).
- **Known limit**: a waiting attachment reference the user can no longer read is never stored. The hub does not read it, so neither the user nor support is told. **Proposal** (P-19).

## Requirements

### Functional Requirements

**Saving an email or meeting, and who may use capture (FS-CAP-01)**

- **FR-001**: A user MUST be able to save one email they chose, from their own mailbox, to the hub in one action from Outlook, and that action MUST create exactly one capture item for that user. The item holds source type "email", the message reference, status New and the user. The hub MUST learn only the reference of a message the user chose. It MUST NOT watch, list or search the mailbox, or pick up mail by category (Q1, decided - coordinator under DLG-001, 8 Dec 2026). (src: FS-CAP-01 and its acceptance, FS workflow 8.1 steps 1 and 2, FS 5.2 `srih_captureitem` @ Functional Specification v1.5; IT-05, IT-103 @ Integration Simulation Specification v1.5; F-017 Decision Q1, FR-002)
- **FR-002**: The hub MUST read a saved message only for the signed-in user who saved it, identified by their validated sign-in, and only from that user's own mailbox. No request MUST be able to name or reach another user's mailbox. A reference that is not in the user's mailbox, or does not exist, MUST create no capture item and MUST get the same plain-English "not found" answer. (src: NFR-SEC-A07, NFR-PRV-03 @ Non-Functional Specification v1.5; D5 @ FS v1.5; F-017 FR-001, FR-003; review note: reference taken only from the validated sign-in, with a route test that refuses another user's reference)
- **FR-003**: A message or meeting saved more than once by the same user, returned twice by Outlook, or saved through a retry after throttling MUST result in **one New or Confirmed item** for that user (decided - coordinator under DLG-001, 8 Dec 2026). This is judged only over items the user can read now (FR-041). If that user has already confirmed it as an interaction, the user MUST be told so and taken to the interaction. The user MUST never be told something was saved when it was not. (src: IT-120, IT-125 @ SIM v1.5; NFR-INT-03 @ NFR v1.5; F-017 FR-012, FR-013)
- **FR-004**: The proposal for an email MUST be pre-filled only with: the subject as title; type "email"; the received date and time; each sender and recipient whose work email matches a person in the register that the user may open, with that person's organisation as on the email's date; and the list of attachments, showing which can be stored (FR-023). Every other address MUST be listed as "Not a known stakeholder", with nothing that reveals a hidden match. No record MUST be created for an unknown address. Matches MUST be worked out again each time the item is opened. Summary, topics, roles and the remaining fields MUST start empty (Q4, decided - coordinator under DLG-001, 8 Dec 2026). (src: FS-CAP-06, FS workflow 8.1 step 3 (AI part: F-020), FS-ACC-03, FS-ACC-04, BRU-13 @ FS v1.5; F-016 FR-010)
- **FR-005**: A saved automatic reply, or a saved email with no sender or recipient matching a known stakeholder the user may open, MUST be marked "Automatic reply" or "No known stakeholder" and offered for dismissal. It MUST NOT be confirmed unless it then meets FR-016 (**Proposal**). (src: SYN v1.3 §8 rows 22 and 23; F-016 FR-021)
- **FR-038**: A user MUST be able to save one meeting they chose, from their own calendar, through the same Outlook add-in, with one action. The hub MUST read only that event, as the signed-in user, and create one capture item with source type "calendar event" and the event reference, pre-filled as FR-011 sets. No matching opt-in is needed. A meeting marked private, confidential or personal MUST never be saved, and the user MUST be told that private meetings are never saved. The connector answers a private event as "not found", so every meeting that cannot be read gets one message: it could not be saved from your calendar, and private meetings are never saved. A meeting that has not ended, or is cancelled, MUST NOT be saved, and the user MUST be told why (**Proposal**, P-18). Where an item for that meeting is already New or Confirmed, there MUST be one item, not two. A meeting with no known stakeholder is marked as in FR-005. Another user's reference follows FR-002. CON-03 1.0.0 refuses to read an event for a user who is not opted in (**Observed**), so saving it, and reading its original again at review, need a change to CON-03 (OI-09). (decided - coordinator under DLG-001, 8 Dec 2026) (src: FS-CAP-01, FS-CAP-05 @ FS v1.5; NFR-SEC-A07 @ NFR v1.5; F-017 FR-005, FR-010)
- **FR-039**: The build MUST produce the Outlook add-in package: a manifest and the save action for one open email or meeting. Its sign-in MUST be delegated, through the hub's own sign-in, and it MUST send the item's reference only to the backend-for-frontend. It MUST hold no secret, key or application-only permission, MUST ask Outlook for no more than the open item (**Proposal**, P-18), and MUST NOT be deployed or installed by this feature. A person checks it in the sandbox. (decided - coordinator under DLG-001, 8 Dec 2026) (src: FS-CAP-01, FS section 3, D14 @ FS v1.5; NFR-SEC-A07, NFR-INT-06 @ NFR v1.5; AGENTS.md, Never)
- **FR-040**: Only a user with a role that may create interactions (SRIH Engager, SRIH Relationship Owner, SRIH S&E Lead, SRIH Data Steward) MUST be able to save to the hub, paste notes, opt in to calendar matching, or see the capture inbox and its count. For any other user the hub MUST refuse each of these and MUST read no mailbox or calendar for capture (decided - coordinator under DLG-001, 8 Dec 2026). A user who holds no team scope MUST be refused in the same way (**Proposal**, P-18; FR-041). Pasting notes also needs the column profile (FR-025). (src: FS 2.2, D5, FS-ACC-01, FS-ACC-02 @ FS v1.5; F-016 FR-014)
- **FR-044**: A sender or recipient address that is a unit's shared address (no one person's work email, or held by more than one person) MUST NOT be matched to a person. The user MAY pick a person they may open; nothing MUST be linked automatically. An unknown sender MUST show as "Not a known stakeholder", nothing MUST be created automatically, and a user whose role allows adding a person MUST be able to do so through F-014's existing form and its rules. (decided - coordinator under DLG-001, 8 Dec 2026) (src: SYN-MSY-08, SYN-MSY-10 @ SYN v1.3; BRU-13 @ FS v1.5; F-014)

**Calendar matching (FS-CAP-02, FS-CAP-03, FS-CAP-05)**

- **FR-006**: Each user in a capture role (FR-040) MUST be able to turn calendar matching on and off on their profile page (S20, which this feature builds for this setting and the user's own capture rate) in one action. It MUST be off until they turn it on. Only the user MUST be able to create or change their own opt-in (FR-041). An opt-in the user cannot read MUST count as off (**Proposal**, P-19). Before they turn it on, a short notice MUST say what is read and why. Every opt-in and opt-out MUST be written to the audit log with the user and the time. (src: FS-CAP-02 and its acceptance, FS 9.4 S20, FS-ACC-08 @ FS v1.5; NFR-PRV-03, NFR-PRV-06 @ NFR v1.5; DC-07)
- **FR-007**: Calendar matching MUST NOT read the calendar of a user who has not opted in. The hub MUST check the opt-in before every matching call and pass the opt-in state to the calendar connector. At opt-out the hub MUST, at once: record it; discard the user's read point; make no further matching call; and create no item from a run already under way. While the user is opted out, the original of a **matched** item MUST NOT be read: its review shows the stored values and says why. A meeting the user saved by hand may be read, because they chose it (**Proposal**, P-18). After opting in again, only meetings that end after the **current** opt-in MUST be matched. The discard and the current-opt-in rule: (decided - coordinator under DLG-001, 8 Dec 2026). Capture items already offered MUST stay for the user to confirm or dismiss (**Proposal**, P-02). (src: FS-CAP-02, D5 @ FS v1.5; NFR-PRV-03 ("Opt-out shall stop reads at once"); DC-07; F-017 FR-010; IT-07 @ SIM v1.5)
- **FR-008**: After a meeting in an opted-in user's own calendar ends, the next matching request (FR-009) MUST compare its organiser and attendees with the work emails of people in the register that the user may open. If at least one matches an external person, the hub MUST create one capture item for that user, with source type "calendar event" and the event reference. A meeting with no such match, a cancelled meeting, a meeting with no external attendee and a meeting that ended before the current opt-in MUST NOT be offered. A meeting the user declined MUST never be matched (decided - coordinator under DLG-001, 8 Dec 2026). A person who declined MUST NOT count as a match (**Proposal**, P-18). Each occurrence of a repeating series MUST be treated as its own meeting. A meeting offered and then cancelled MUST be marked "Meeting cancelled" (**Proposal**). (src: FS-CAP-03, FS workflow 8.2 steps 2 and 3 @ FS v1.5; IT-07 @ SIM v1.5; SYN v1.3 §8 row 3)
- **FR-009**: Calendar matching MUST run only on a request from the user's own signed-in app, using that request's token on the user's behalf. The hub MUST NOT store a token, use a service identity, an application permission, a standing grant or an offline token, or use change notifications or subscriptions in this build. The background service MAY schedule or prompt a request, and MUST NEVER read a calendar. The signed-in app MUST make the request when the user signs in and then often enough, while it stays open, that a meeting ending in that time appears **within 30 minutes of its end** (the plan sets the interval). A meeting that ended while the user was signed out MUST be offered by the first request after sign-in. Each request MUST cover everything since the later of the current opt-in and the last point read, in windows of at most 31 days, with none missed and none offered twice. **Known limit**: for a user who is signed out when the meeting ends, the 30 minutes is not met. Q2 (decided - coordinator under DLG-001, 8 Dec 2026). The opt-in and the read point MUST survive a restart (**Proposal**, P-16). (src: FS-CAP-03 acceptance, D18 @ FS v1.5; NFR-PERF-07, NFR-SEC-A07 @ NFR v1.5; IT-07, IT-114 @ SIM v1.5; F-017 Decision Q2, A-06, OI-08)
- **FR-010**: An event marked private, confidential or personal MUST never be offered, and nothing of it MUST be stored. (src: FS-CAP-05 and its acceptance @ FS v1.5; IT-08 @ SIM v1.5; F-017 Decision Q5, FR-008)
- **FR-011**: The proposal for a meeting MUST be pre-filled only with: the subject as title; type "meeting"; the start and end; the organiser and attendees who match people the user may open (as FR-044 sets), with their organisation as on the meeting's date; and every other attendee listed as "Not a known stakeholder". The meeting's body MUST NOT be copied into the proposal; the user can open the source (**Proposal**, least data). (src: FS-CAP-06, FS workflow 8.2 @ FS v1.5; Q4 (decided - coordinator under DLG-001, 8 Dec 2026); BRU-13; NFR-PRV-02)
- **FR-012**: The same meeting returned more than once (a duplicate from the calendar service, or overlapping or repeated matching requests) MUST give one capture item per user. (src: NFR-INT-03 @ NFR v1.5; IT-125, IT-126 @ SIM v1.5)

**Capture inbox, review, confirm and dismiss (FS-CAP-04, FS-CAP-06)**

- **FR-013**: The capture inbox (S2) MUST list the user's own New capture items, newest first (**Proposal**), each showing its source type with an icon and a word, its title and its date. Selecting one MUST open it for review beside the list. A capture item and its count MUST be visible only to the user it belongs to, on every surface, and to no role, S&E lead included (FR-041). The header and Home MUST show the user's count of New items through F-051's registry. F-016's "Save an email" place MUST be filled: it explains how to save from Outlook and opens the capture inbox (**Proposal**). (src: FS 9.4 S2, FS 9.3 ("My work: Home, Capture inbox"), FS workflow 8.2 step 3 @ FS v1.5; F-016 FR-025; review note)
- **FR-014**: The review screen MUST follow `design/design-system.md` §12.3, as listed in User Story 3 scenario 2, with the original email or meeting read live as the user. It MUST NOT show the "AI suggestion" pill, the "AI-generated" chip, amber highlights of text the suggestion used, or the follow-up callout until F-020 brings AI suggestions. Until then it MUST show a "Not saved" pill (Q4, decided - coordinator under DLG-001, 8 Dec 2026). (src: design-system §12.3; FS 9.4 S2 @ FS v1.5; P21 @ constitution 1.5.0)
- **FR-015**: Every pre-filled value MUST be editable or removable. The user MUST be able to add or remove people, choosing only from people they may open, and choose one or more roles for each person; set type, date and time, summary, notes, decisions, outcomes, stakeholder views and topics; and choose a scope they belong to and a sensitivity they are cleared for. The scope MUST be pre-filled only when the user has exactly one. The sensitivity MUST NOT be pre-filled (**Proposal**). Notes and stakeholder views MUST follow F-016's opinion-field rules: without the column profile they are masked, cannot be set, and confirming sends neither. Edits on the review form MUST NOT be saved to the capture item; they are saved only by confirming (**Proposal**, P-18). (src: FS-CAP-06 ("each editable"), FS-ROL-02, FS-ACC-05 @ FS v1.5; F-016 FR-013, FR-015, FR-016; NFR-SEC-D03)
- **FR-016**: Confirming MUST be one action that creates one Confirmed interaction owned by the user, under F-016's rules. It holds the people and roles, the fields, the scope and sensitivity, and the source type and source reference. If a rule is not met (a person without a role; no internal person; or no external person, unless the interaction type is set as "internal only", decided - coordinator under DLG-001, 8 Dec 2026), the hub MUST refuse, say in plain English which rule, and save nothing. On success the capture item MUST become Confirmed and point to the interaction, and an audit entry MUST record the user, time and record. A retried or repeated confirm MUST create nothing more. An email source is checked as F-016 checks it: an email that cannot be opened is not confirmed. **A meeting's source** needs a narrow change to F-016's write door: its source check MUST accept a "calendar event" reference only when it comes from the confirming user's own capture item for that meeting, and MUST then keep that reference without reading the calendar. A reference from anywhere else is refused as today. Apart from this and the "note" source type (P-14), F-016's source rules do not change, and "View source" stays unavailable for meetings (decided - coordinator under DLG-001, 8 Dec 2026). Outside simulated mode, capture's confirm is refused wherever F-016's confirm is (DEC-F016-CR09). (src: FS-CAP-06 acceptance, FS workflow 8.1 step 5, FS workflow 8.2 step 4, FS-ROL-02, FS-DM-02, FS-INT-05, FS-ACC-08 @ FS v1.5; IT-07 (`record.change`) @ SIM v1.5; F-016 FR-017, FR-021, FR-023, FR-024; DEC-F016-09; DEC-F016-CR09)
- **FR-017**: Dismissing MUST at once leave the capture item holding only its status (Dismissed), source type, source reference, user, time, and the scope and sensitivity every record must carry, and remove every other value it held, the shared identity of FR-020 included (decided - coordinator under DLG-001, 8 Dec 2026). A dismissed meeting MUST NOT be offered to that user again while they can read the dismissed item (**Proposal**; FR-041). (src: FS-CAP-04 and its acceptance @ FS v1.5; IT-10 @ SIM v1.5)
- **FR-018**: Nothing from a capture item MUST be written to an interaction, link, person or document, or appear in any record, search, timeline, report or AI answer, until its user confirms it. No field MUST be saved automatically. (src: FS-CAP-04, BRU-02 @ FS v1.5; BASELINE-MANIFEST decision 1)
- **FR-019**: A capture item MUST be built on the existing `srih_captureitem` table (F-005) and keep its approved data classes: proposed summary and fields are `restricted` (DEC-F005-03). Beyond what FS 5.2 lists (source type, source reference, proposed matches, proposed summary and fields, status, user) it holds only the columns every record has, a pointer to the interaction, the shared identity of FR-020 and the note text of FR-042. Each addition is a schema change, classified under DC-02 and raised with an ADR at G3. It MUST NOT hold a message body, a meeting body or attachment content. The original MUST be read live, as the user, when they review it. (decided - coordinator under DLG-001, 8 Dec 2026) (src: FS 5.2 `srih_captureitem`, D12 @ FS v1.5; P20 @ constitution 1.5.0; DC-01, DC-02; DEC-F005-03)
- **FR-041**: **One rule for an item's scope and sensitivity, set at creation**: its scope is all the team scopes its user holds, taken together (two scopes give the combined scope, which needs both), and its sensitivity is the highest level the user is cleared for in every one of them. On top of that rule, an item MUST be readable and changeable only by the user it belongs to. This MUST be an explicit change to the access rule (F-006) and the record store mock, like CR-F016-02. It only narrows access: it grants nobody anything. Every read MUST ask only for the user's own items; the hub MUST NEVER read wider and filter afterwards. The item's scope and sensitivity MUST NOT be pre-filled onto the interaction. The hub MUST NEVER read or reveal an item its user can no longer read, to detect a duplicate or for any other purpose; saving or matching that source again creates a new item. **The same rule MUST apply to the four other per-user records**: calendar matching opt-in records, read points, rate records and waiting attachment references. Each gets its scope and sensitivity at creation by the rule above, and only its user MUST be able to read, create, change or delete it; no other user, role or service identity may. (decided - coordinator under DLG-001, 8 Dec 2026; the access-rule change is for the security lead, OI-10) (src: D5, FS-ACC-03, FS-ACC-04 @ FS v1.5; NFR-SEC-D03 @ NFR v1.5; DC-01, DC-05; MS-18)
- **FR-042**: Opinion text in an item (pasted notes) MUST be held in its own column-secured field, classed `opinion`, and kept out of the other proposed fields. It MUST be shown only with the column profile, masked otherwise, with the value never sent to a browser without the profile, and never placed in a list, count, message, security event or log. Every request that returns it MUST write one access-log entry and MUST be refused if the entry cannot be written. Confirming carries it into the interaction's notes. A user without the column profile MUST NOT be able to add notes (FR-025). A waiting note item whose user has lost the profile MUST stay masked, MUST NOT be confirmed and can only be dismissed. By default the profile is held by SRIH Engager, SRIH Relationship Owner and SRIH S&E Lead (a setting). (decided - coordinator under DLG-001, 8 Dec 2026) (src: FS-ACC-05, FS-ACC-08 @ FS v1.5; NFR-PRV-04 @ NFR v1.5; DC-08; F-016 FR-011, FR-016)
- **FR-043**: Creating (by saving, matching or pasting), confirming, closing and dismissing a capture item MUST each write an audit entry and a `record.change` security event with the user, time and item, and no content. (decided - coordinator under DLG-001, 8 Dec 2026) (src: FS-ACC-08 @ FS v1.5; IT-07 scenario file @ SIM v1.5)
- **FR-045**: A request that returns a capture item, or one of the four per-user records of FR-041, that is at the restricted level or in a ring-fenced scope (inbox, review, count, matching, capture rate and attachment status included) MUST write one access-log entry for the request, with the user, time and records and no content, and MUST be refused if the entry cannot be written. (decided - coordinator under DLG-001, 8 Dec 2026) (src: FS-ACC-08 @ FS v1.5; F-016 FR-011)

**One interaction for one meeting or email (FS workflow 8.2 step 5, SYN-MSY-05)**

- **FR-020**: Each user who attends one meeting, or saves one email, MUST get their own capture item. The first to confirm creates the interaction, which keeps the **shared identity** of its source: for an email, CON-02's `stableIdentity`; for a meeting, an identity that is the same in every attendee's calendar. CON-03 1.0.0 returns none (**Observed**), so this is a change to CON-03 (F-017), raised as a change request in the plan (OI-09). When a user who may open that interaction opens their item, **and again when they confirm it**:
  - if it already links every person matched in their item, the item MUST close as "Already recorded": status Confirmed, pointing to the interaction, proposed values removed (**Proposal**, P-05, for the status);
  - otherwise the item MUST say it is already recorded and name the person who can add them (the interaction's owner), and MUST offer no confirm. They can dismiss it.

  Capture MUST NOT change a colleague's interaction or grant any right to it; there is no "Add me". **No reveal**: a user who may not open the interaction MUST be told nothing about it, and their item stays ordinary; confirming it then creates their own interaction. Two confirms at the same moment by users who may open each other's interaction MUST give one interaction. The check at confirm MUST create nothing when it finds the interaction, and MUST save nothing if it cannot be made. (decided - coordinator under DLG-001, 8 Dec 2026) (src: FS workflow 8.2 step 5, FS 2.2, FS-ACC-03, FS-ACC-04 @ FS v1.5; IT-09 @ SIM v1.5; SYN-MSY-05 @ SYN v1.3; NFR-INT-03; F-016 FR-014, FR-019)

**Attachments (FS-CAP-09)**

- **FR-021**: On confirming an email, each file attachment the user keeps ticked (all are ticked by default except inline images, **Proposal**, P-06 and P-12) MUST be stored in the document store (SYS-004, through CON-05). It goes in the folder for the interaction's scope and sensitivity, gets that folder's label, and is listed as a document of the interaction with the same scope and sensitivity. Capture MUST store only through CON-05 and MUST NOT set a label of its own. A file reported "label not applied" MUST be shown as "Stored, label not applied", never as stored correctly, and retried without a label call by capture; UST support is alerted when retries run out (**Proposal**, P-11; if CON-05 offers no operation for the retry, the plan raises the change). Until the label is applied, the document MUST be shown only to the user who confirmed, from their waiting attachment reference (FR-041; **Proposal**, P-19). (src: FS-CAP-09 and its acceptance, FS workflow 8.1 step 6, BRU-11, FS-ACC-07 @ FS v1.5; IT-05 @ SIM v1.5; review note (F-007 OI-04, SC-013))
- **FR-022**: An attached message or event, a link to a file kept elsewhere, and a file above the attachment ceiling MUST be listed as "Not saved", with the reason, and MUST NOT be stored. (src: F-017 Decision Q6, FR-004)
- **FR-023**: When the interaction is at the restricted level, its attachments MUST land in the restricted folder for its scope, with the restricted label. This is proved with a restricted level the user chose on a seeded letter. IT-06 with a restricted letter seeded in the mail is **not met** in this build. Q3 (decided - coordinator under DLG-001, 8 Dec 2026). (src: FS-ACC-07, FS-ACC-04 @ FS v1.5; IT-06, SIM §5.5 "Correspondence" @ SIM v1.5; F-017 Decision Q3, OI-09)
- **FR-024**: If an attachment cannot be stored when the user confirms, the interaction MUST still be saved, and each such attachment MUST show "Not stored yet" on the interaction, to the user who confirmed only (FR-041). It MUST then be stored exactly once, on a request from the user's signed-in app, in the folder for the interaction's scope and sensitivity **at the time of storing**. While it waits, the hub MUST keep only the message and attachment references, never the content, and MUST read it again from the user's own mailbox, as that user. Time signed out MUST NOT use up retries. **Exceptions to "none lost"**: (1) if the email is deleted before the attachment is stored, the attachment is lost; (2) if the user can no longer read the waiting reference (FR-041), it is never stored and no one can be told (**Proposal**, P-19). In the first case, or when retries run out, the user MUST be told on the interaction, and UST support MUST be alerted when retries run out. Q5 (decided - coordinator under DLG-001, 8 Dec 2026). The waiting references MUST survive a restart (**Proposal**, P-16). (src: IT-122, IT-77 @ SIM v1.5; NFR-AVL-11, NFR-INT-03 @ NFR v1.5; P20; F-007 Q3; `docs/roadmap.md` hold-aside condition, DEC-F012-02)

**Pasted notes (FS-CAP-07)**

- **FR-025**: A user in a capture role who holds the column profile MUST be able to paste or type notes of at least 500 words, from "Add notes" in the capture inbox (**Proposal**, P-13), and add them as one capture item with source type "note" and the text in its note field (FR-042). The existing proposed-fields column holds 4,000 characters, so the note field is a schema change that MUST hold the whole of any accepted note. No AI structuring is done in this feature (Q4, decided - coordinator under DLG-001, 8 Dec 2026). A user without the profile MUST be refused, with a plain message, and nothing stored (decided - coordinator under DLG-001, 8 Dec 2026). Dismissing a note item MUST remove its text. Notes above the limit the plan sets (at least 500 words) MUST be refused with a message giving the limit (**Proposal**). (src: FS-CAP-07 and its acceptance, FS-ACC-05 @ FS v1.5; SYN v1.3 §8 row 4; F-006 FR-003)

**Teams (FS-CAP-08)**

- **FR-026**: The build MUST produce a Teams app package that adds the web app as a Teams tab, for Teams desktop and mobile. Single sign-on MUST mean the user is not asked to sign in again, and the hub acts as that user. A quick "Log an interaction" action MUST open F-016's log form, usable at 390×844; on a phone it MUST be the first action, and the bottom bar MUST hold "Capture" (FS 9.7). If single sign-on fails, no data MUST be shown and the user MUST get a plain message and a way to sign in (**Proposal**, P-15). The package MUST hold no secret, key or application-only permission, and MUST NOT be deployed or installed by this feature. (src: FS-CAP-08 and its acceptance, BR-26 @ FS v1.5; NFR-UX-02, NFR-UX-06, NFR-SEC-A07 @ NFR v1.5; SYS-003 @ integration-catalogue.yaml v2.7.0; AGENTS.md, Never; review note (F-010 OI-02, H9))

**Capture rate (FS-CAP-10)**

- **FR-027**: The hub MUST keep a **rate record** for each matched meeting of each user: the user, its capture item, the counted date (the meeting's end date) and whether it was confirmed, and nothing about the meeting or its people. A meeting saved by hand counts only if matching also finds it. The counted date lives in the rate record, not in a dismissed item. Each user item counts once. Rate records follow FR-041. A user MUST be able to see their own matched count, confirmed count and capture rate (confirmed divided by matched) for a date range. Nobody else MUST be able to read them, and no team or overall figure MUST be computed or shown; those, and per-user figures for S&E leads, wait for the D12 assessment and F-031 (OI-08). (decided - coordinator under DLG-001, 8 Dec 2026) The figures are on the profile page; "Already recorded" counts as confirmed; dismissed and waiting items count as matched; a user with no matched meeting has no rate (**Proposal**, P-07). (src: FS-CAP-10 and its acceptance, FS v1.5 §11 "Capture rate" (≥ 80%); DC-05)

**Access, failures and quality**

- **FR-028**: Every capture screen, count, door and form MUST be worked out only over records the user may open, and capture items MUST be private to their user. The capture surfaces (inbox, review, confirm, "Already recorded", attachments, capture rate) MUST be added to the ring-fencing test pack, which fails if any user sees another user's capture item or a record they may not open, or can read or write another user's opt-in record, read point, rate record or waiting attachment reference (decided - coordinator under DLG-001, 8 Dec 2026). They MUST also join the app canary sweep, with a planted capture item (access plant) belonging to another user (**Proposal**, P-17). (src: FS-ACC-01 to FS-ACC-05 @ FS v1.5; NFR-RF-01, NFR-RF-04 @ NFR v1.5; DC-05)
- **FR-029**: Save, review, confirm and dismiss MUST work with AI switched off or the assistant unavailable. (src: FS-AIG-06 @ FS v1.5; NFR-AVL-10 @ NFR v1.5; IT-75, IT-123 @ SIM v1.5)
- **FR-030**: When the mail, calendar, document or record store is slow, down, throttled or returns bad data, the user MUST be told in plain English what happened and what to do next. No capture item, interaction or attachment MUST be lost (the only exceptions are the two in FR-024), doubled or reported as saved when it was not. A failed confirm MUST save nothing and keep the user's edits on screen. A matching run that fails part-way MUST, when run again, offer each meeting once, and UST support MUST be alerted when retries run out. (src: NFR-INT-03, NFR-AVL-11, NFR-UX-10 @ NFR v1.5; IT-77, IT-120 to IT-126 @ SIM v1.5)
- **FR-031**: Screen text MUST be plain English. Dates MUST be shown as "27 Nov 2026" and times in Canberra time. The word "scope" MUST NOT be shown to users. Every function MUST work by keyboard with a visible focus indicator, and colour MUST never be the only signal for status, sensitivity or AI content. (src: NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-09, NFR-UX-10 @ NFR v1.5; F-016 FR-028)
- **FR-032**: The capture inbox and the review screen MUST count as built only when pictures from the started system, at 1440×900 and 390×844 and in each state listed in User Story 3 scenario 8, have been compared with §12.3, and each difference has been fixed or recorded. (src: P21 @ constitution 1.5.0; design-system §13)
- **FR-033**: Every record-store, mail, calendar and document operation this feature uses or adds MUST be offered by the matching mock with its copy of the access rules. Each MUST have contract tests and a test for each of the five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate), and MUST give the same contract-test result in simulated and sandbox mode. Every screen and route this feature adds MUST be served by the project's one start command in simulated mode and reached by a test through it, and every route that returns records MUST be run by the access probe (**Proposal**, P-17). Content read from mail, calendar or notes MUST be treated as data and never acted on. (src: SIM-CON-08, SIM-MCK-05, SIM-MCK-09, SIM-DAT-07 @ SIM v1.5; NFR-AI-08 @ NFR v1.5; MS-12; F-016 FR-029)

**Synthetic data pack and answer key**

- **FR-034**: The pack generator MUST be extended, by script and never by hand, wherever the pack lacks a case FR-035 needs. Seeds MUST be re-derived from the new pack version in the same change. The new version MUST be the minor increase of the pack version on the base branch when the plan starts, and the plan MUST state that base (**Observed**: 2.12.0 in this checkout, so 2.13.0 if unchanged). Every seed MUST record the new version. Items that earlier features' tests rely on MUST NOT be changed or removed. Every earlier feature's tests and every mock's start-up test MUST pass against the re-derived seeds. (src: SYN-SEED-01, SYN-SEED-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5; F-018 brief; the pattern of F-017 FR-032)
- **FR-035**: The pack MUST hold at least one of each capture case below. A test MUST count them and fail if any is short:
  - a saved email from a known stakeholder with a letter attached (content type 7);
  - a saved email with an unknown sender (SYN-MSY-10);
  - a saved email whose recipient matches a person in a scope the saving user may not open;
  - an email returned twice (duplicate);
  - an automatic reply (type 22) and a non-stakeholder email (type 23);
  - a stakeholder writing from a unit's shared address (SYN-MSY-08);
  - one email received and saved by two engagers (SYN-MSY-05), and one where the second may not open the first's interaction;
  - a saved email with an inline image beside a file attachment;
  - an ended meeting saved by a user who has not opted in, and a private meeting offered for saving;
  - a user with no role that may create interactions;
  - a meeting with a known stakeholder for an opted-in engager, and the same kind of meeting for an engager not opted in (IT-07);
  - a private, a confidential and a personal event with a known stakeholder (IT-08);
  - a meeting attended by two opted-in engagers (IT-09), one case where the first links everyone and one where they do not;
  - a declined meeting, and a meeting held between an opt-out and a new opt-in;
  - a meeting with no external attendee;
  - a meeting whose only external match is a person the user may not open;
  - a cancelled meeting, a rescheduled meeting, and a repeating series with one changed occurrence;
  - a meeting that ends while its user is signed out (Q2);
  - pasted meeting notes at each of the three quality levels (content type 4), one of at least 500 words;
  - an email or note holding an injection trap;
  - a user whose only capture role has no column profile (Data Steward), and a waiting note item of a user who has since lost the profile;
  - a user with two team scopes cleared to different levels, and a user whose capture items are restricted or in a ring-fenced scope;
  - a user who has lost a scope or clearance since an item was made for a source that comes again;
  - a saved email that leaves the mailbox before it is confirmed;
  - seeded capture history for at least two engagers (confirmed, "Already recorded", dismissed and waiting items), for the capture rate;
  - at T, the S&E lead's capture inbox with 3 meetings and 2 emails to confirm.
  
  Mail items MUST stay at or below `sensitive` and calendar items at or below `general-personal`. The pilot volume of 35 capture items waiting at T comes with the pilot pack. (src: SYN v1.3 §8, §9.2, §9.4, §12.2 row FS-CAP; SIM v1.5 §6.2, IT-05 to IT-10, SIM-DAT-07; F-017 Decision Q3)
- **FR-036**: For each case in FR-035, the answer key MUST record, before the item's text is generated, for each seeded user who tests it:
  - whether a capture item is expected;
  - the people and organisation expected to be matched, and the addresses expected to be unmatched;
  - the expected outcome of save, confirm (or the refusal and its rule), dismiss and "Already recorded";
  - the role per person, interaction type, topics, sentiment, decisions, commitments with owner and date, issues or risks raised, sensitivity and scope (SYN-KEY-02), as ground truth although F-018 extracts none of them by AI;
  - the folder and label expected for each attachment;
  - the expected capture rate per seeded user.
  
  It MUST also record the backends each item is seeded into and the expected result of each connector test that uses it. The answer key MUST NOT be loaded into the hub or any mock. (src: SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06 @ SYN v1.3)
- **FR-037**: Seed items MUST carry scope, sensitivity, responsible person and who may see them. They MUST keep dates as offsets from T and match the pack's items and counts, and two builds from the same pack and configuration MUST be identical. The Local pack counts (10 organisations, 40 people, 150 interactions) MUST still reconcile within 5%. Every person MUST be from the pack's cast, and emails MUST use only the two simulation domains. No government, financial or health identifier MUST appear. Every item MUST be marked as simulated data. Text the coding agent writes into the generator MUST be written under WVR-002. The pack's name-screen status under manifest decision 5 MUST be kept. (src: SYN-SEED-02, SYN-SEED-03, SYN-SEED-05, SYN-TIM-01, SYN v1.3 §9.1, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09 @ SYN v1.3; SIM-DAT-01 to SIM-DAT-03, SIM-DAT-09 @ SIM v1.5; NFR-SEC-D07; BASELINE-MANIFEST decisions 4 and 5)

### Non-Functional Requirements

- **NFR-001**: The simulated test suite for this feature MUST build and pass with no tenant and no external system. (src: NFR-INT-09 @ Non-Functional Specification v1.5)
- **NFR-002**: Capture items, opt-in and rate records and stored attachments MUST stay in the client's tenant in Australia. (src: NFR-ARC-01, NFR-ARC-02 @ NFR v1.5; SYS-004, SYS-006 `residency` @ integration-catalogue.yaml v2.7.0)
- **NFR-003**: The capture inbox page MUST load within 3 seconds for 95% of requests. Under WVR-PERF-01 this feature runs only quick checks (its own page and doors, a small number of loads, planted-delay tests); the full speed pass is at F-036. The 30-minute matching measure (FR-009) is checked in simulated time by the scenario engine, for signed-in users. (src: NFR-PERF-02, NFR-PERF-07 @ NFR v1.5; WVR-PERF-01)

### Key Entities

Names follow FS v1.5, because the glossary holds placeholders only.

- **Capture item** (FS 5.2 `srih_captureitem`, F-005): staging for one source before a person confirms it. It holds source type (email, calendar event, note), source reference, proposed matches, proposed summary and fields, status (New, Confirmed, Dismissed), its user, scope and sensitivity (FR-041), the shared identity, note text (FR-042) and, once confirmed or closed, a pointer to the interaction. It is visible to its user only. The opt-in record, read point, rate record and waiting attachment reference below also carry a scope and sensitivity and are read and written by their user only (FR-041). After dismissal it keeps only status, source type, source reference, user, time, scope and sensitivity.
- **Calendar matching opt-in**: per user, on or off, with the time of the current opt-in and an audit entry for each change.
- **Calendar matching state**: per opted-in user, the last point read, discarded at opt-out. No subscription or client state is held.
- **Interaction, link with role, document**: created only on confirm, through F-016's and F-007's rules. The interaction gains the shared identity of its source (FR-020), a schema change.
- **Rate record**: per user and matched meeting, its capture item, the counted date and whether it was confirmed. Read only by that user.
- **Waiting attachment reference**: per user and attachment not yet stored with its label: the message and attachment references, the interaction and the retry state. No content.
- **Answer-key entry for capture**: the expected outcome per seeded user for each capture case (FR-036).

## Success Criteria

### Measurable Outcomes

- **SC-001**: For 100% of saved emails and meetings in the pack, the saving user gets exactly one New or Confirmed item among those they can read, and zero items are created from another user's reference, a private meeting, a retry or a duplicate. (src: FS-CAP-01; IT-103; IT-120; IT-125)
- **SC-002**: In IT-07, with the opted-in engager signed in, their capture item appears within 30 minutes of the meeting's end, in simulated time, with its `record.change` event. The engager not opted in gets zero items and zero calendar reads. Zero matching reads are made without a request from the user's signed-in app. (src: FS-CAP-02; FS-CAP-03; NFR-PERF-07; Q2)
- **SC-003**: Zero capture items are offered from private, confidential or personal events, across every seeded user. (src: FS-CAP-05; IT-08)
- **SC-004**: After opt-out, the calendar mock receives zero matching reads for that user. After a new opt-in, zero items come from meetings that ended before it. Zero subscriptions are ever created. (src: NFR-PRV-03; DC-07)
- **SC-005**: 100% of dismissed capture items hold only status, source type, source reference, user, time, scope and sensitivity. Zero records, links or documents come from an unconfirmed item. (src: FS-CAP-04; IT-10; BRU-02)
- **SC-006**: 100% of confirmed capture items create exactly one Confirmed interaction with the links, roles, scope, sensitivity and source shown on the form. Zero confirms succeed with a person lacking a role. (src: FS-CAP-06; FS-ROL-02)
- **SC-007**: For the two-attendee meeting and the email saved by two engagers, where the second may open the first's interaction, exactly one interaction exists after both act, and capture has changed nothing in it after creation. (src: IT-09; SYN-MSY-05)
- **SC-008**: 100% of stored attachments are in the folder and carry the label for their interaction's scope and sensitivity. With the documents mock down at confirm, 100% of those whose email still exists and whose reference the user can still read are stored exactly once after recovery, and the hub held zero attachment content meanwhile. (src: FS-CAP-09; FS-ACC-07; IT-122; P20)
- **SC-009**: The capture rate each seeded user sees equals the answer key's value, and zero requests return another user's, a team or an overall figure. (src: FS-CAP-10; DC-05)
- **SC-010**: Across every seeded user, zero capture items, counts or proposed people from another user or a record the user may not open appear on any surface, and zero reads or writes of another user's four per-user records succeed. 100% of requests returning restricted or ring-fenced capture records have an access-log entry. The ring-fencing test pack includes the capture surfaces. (src: FS-ACC-03; FS-ACC-04; NFR-RF-01; DC-05)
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
  - F-012's background service, only to schedule or prompt (it never reads a calendar);
  - F-014's add-person form;
  - F-043's scenario engine;
  - F-010's Teams-tab support;
  - F-051's shared components and Home registry;
  - F-003's pack generator and answer key.
  
  No second framework is built. **Assumption**.
- **A-02 — Records in the record store**: opt-in records, read points, rate records and waiting attachment references are hub records in the record store, like capture items (their access rule is FR-041), so they follow D12 and P20 and survive a restart while DEC-F012-02 (durable stores) is open. A new table or field needs F-005's schema change, an ADR and a change request at G3. **Assumption**.
- **A-03 — No retention rule for waiting items**: no approved source says how long a New capture item may wait. This feature sets no expiry; the compliance owner may set one. **Assumption** (OI-04).
- **A-04 — Teams proof**: Teams single sign-on and pinning can only be proved in a real Teams client. In simulated mode, the sign-in path is checked against the identity mock and the tab view at 390×844. A person runs the real Teams desktop, Teams mobile and Edge checks (F-010 H9). **Source**: AGENTS.md; NFR-INT-11.
- **A-05 — Sentiment and deadlines**: FS-CAP-06 lists sentiment and deadlines. Sentiment is AI, gated by FS-AIC-05 and D6, and a proposed deadline becomes a draft commitment (FS-AIC-04, F-021), so both come with F-020. **Assumption**, following Q4.
- **A-06**: withdrawn at spec gate feedback 1. "Shared inboxes" in SYN §12.2 is SYN-MSY-08, a stakeholder writing from a unit address (FR-044).
- **A-07 — Leavers' waiting items**: a leaver's waiting capture items are not shown to anyone. Their fate follows the leaver process (FS-ACC-09, F-009). **Assumption**.

## Scope coverage (governed-sdd)

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope or partial items |
|---|---|---|---|---|
| FS-CAP-01 | FS v1.5 | Covered | FR-001 to FR-003, FR-038, FR-039; Story 1 sc. 1 to 4, 8 to 11 | Option O1: add-in (Q1), checked by a person in the sandbox; meeting save needs the CON-03 change (OI-09) |
| FS-CAP-02 | FS v1.5 | Covered | FR-006, FR-007; Story 2 sc. 1, 2, 3, 6, 11 | - |
| FS-CAP-03 | FS v1.5 | Partial | FR-008, FR-009; Story 2 sc. 3, 4, 7 | 30 minutes only for users signed in at the meeting's end (Q2; OI-05) |
| FS-CAP-04 | FS v1.5 | Covered | FR-017 to FR-019; Story 3 sc. 6, 7 | - |
| FS-CAP-05 | FS v1.5 | Covered | FR-010; Story 2 sc. 5 | - |
| FS-CAP-06 | FS v1.5 | Partial | FR-004, FR-011, FR-013 to FR-016; Story 3 sc. 1 to 5 | Proposed summary, sentiment, topics, roles and deadlines by AI are F-020 (Q4; A-05) |
| FS-CAP-07 | FS v1.5 | Partial | FR-025, FR-042; Story 6 | Pasting notes into a capture item is here; the AI structured proposal is F-020 (FS-AIC-01 covers "pasted note sources") |
| FS-CAP-08 | FS v1.5 | Covered | FR-026; Story 7 | Real Teams runs by a person (A-04) |
| FS-CAP-09 | FS v1.5 | Covered | FR-021, FR-022, FR-024; Story 5 sc. 1, 3 to 8 | Exceptions: a deleted email (Q5), or a reference the user can no longer read (FR-024) |
| FS-CAP-10 | FS v1.5 | Partial | FR-027; Story 8 | Recorded per user and shown to that user; overall figure and dashboard: F-031 after the D12 assessment (OI-08) |
| FS workflow 8.1 | FS v1.5 | Partial | FR-001, FR-004, FR-016, FR-021; Story 1, 3, 5 | Step 3 (AI proposal) and step 7 (AI Suggestion log) are F-020 |
| FS workflow 8.2 | FS v1.5 | Partial | FR-006 to FR-012, FR-020; Story 2, Story 4 | Step 2: no background read (Q2). Step 5: "Add me" is **not met**, replaced by "Already recorded" (OI-07) |
| FS 5.2 `srih_captureitem` | FS v1.5 | Covered | FR-019, FR-041; Story 3 sc. 6, 12 | - |
| FS 9.4 S2 (Capture inbox) | FS v1.5 | Covered | FR-013, FR-014; Story 3 sc. 1, 2 | AI labels on fields: F-020 |
| FS 9.4 S20 (Profile, opt-in part) | FS v1.5 | Partial | FR-006, FR-027; Story 2 sc. 1; Story 8 sc. 1 | Notification channels and digest day: F-032 and F-031 |
| FS 9.3 (My work: Capture inbox) | FS v1.5 | Covered | FR-013; Story 3 sc. 9 | - |
| FS-ROL-02 | FS v1.5 | Covered | FR-015, FR-016; Story 3 sc. 4 | - |
| FS-ROL-03 | FS v1.5 | Out of scope | - | AI role suggestion: F-020 |
| FS-AIC-01 to FS-AIC-05 | FS v1.5 | Out of scope | - | F-020 |
| FS-INT-05 | FS v1.5 | Partial | FR-016; Story 3 sc. 5, 19 | The link to the source is kept. A meeting's source cannot be opened until CR-F016-06 is decided (DEC-F016-09; OI-11) |
| FS-ACC-01 to FS-ACC-05 | FS v1.5 | Covered | FR-002, FR-004, FR-028, FR-040 to FR-042; Story 1 sc. 2, 5, 14; Story 3 sc. 12, 14, 16, 20; Story 4 sc. 4; Story 6 sc. 4, 5; SC-010 | Rule from F-006, narrowed by FR-041 |
| FS-ACC-07, BRU-11 | FS v1.5 | Covered | FR-021, FR-023; Story 5 sc. 1, 2 | - |
| FS-ACC-08 | FS v1.5 | Covered | FR-006, FR-016, FR-042, FR-043, FR-045; Story 2 sc. 2; Story 3 sc. 5, 13, 14, 18 | Audit from F-008 |
| FS-ACC-09 | FS v1.5 | Partial | FR-040; Edge cases; A-07 | Leaver process is F-009 |
| BRU-02, manifest decision 1 | FS v1.5; BASELINE-MANIFEST | Covered | FR-018; Story 3 sc. 7 | - |
| BRU-13 | FS v1.5 | Covered | FR-004, FR-011, FR-044; Story 1 sc. 5; Story 2 sc. 10 | - |
| D5 | FS v1.5 | Covered | FR-002, FR-007, FR-009, FR-040, FR-041; Story 2 sc. 11; Story 3 sc. 16 | - |
| D12 | FS v1.5 | Partial | FR-019, FR-024; Story 1 sc. 7 | No work with no user present in this build (Q2) |
| D18 | FS v1.5 | Partial | FR-008, FR-009; Story 2 sc. 3 | The background service may prompt but never reads a calendar (Q2; OI-05) |
| D19, NFR-SEC-A11 | FS v1.5; NFR v1.5 | Out of scope | - | Source conflict; the stricter source applies, so no service identity is used (Q2; OI-05) |
| FS v1.5 §11 "Capture rate" | FS v1.5 | Partial | FR-027; Story 8 | Measured against the 80% target in the pilot (F-036) |
| NFR-PRV-01 | NFR v1.5 | Out of scope (as a behaviour) | - | Privacy review of calendar matching and capture, signed before pilot go-live; assessment drafted before G3 (Governance flags) |
| NFR-PRV-02, NFR-PRV-03 | NFR v1.5 | Covered | FR-002, FR-007, FR-011; Story 2 sc. 6 | - |
| NFR-PRV-06 | NFR v1.5 | Partial | FR-006; Story 2 sc. 1 | Capture part of the notice; the footer notice is F-010's |
| NFR-SEC-A07 | NFR v1.5 | Covered | FR-002, FR-009, FR-026, FR-038, FR-039; Story 1 sc. 2, 11 | - |
| NFR-SEC-D03, NFR-SEC-D07 | NFR v1.5 | Covered | FR-015, FR-037, FR-041; Story 3 sc. 12, 16, 17; Story 9 sc. 5 | - |
| NFR-PERF-02 | NFR v1.5 | Partial | NFR-003 | Quick check here; full pass at F-036 (WVR-PERF-01) |
| NFR-PERF-07 | NFR v1.5 | Partial | FR-009, NFR-003; Story 2 sc. 3; SC-002 | Met only for users signed in at the meeting's end (known limit, Q2) |
| NFR-UX-01, 04, 05, 06, 09, 10 | NFR v1.5 | Covered | FR-026, FR-030, FR-031; Story 3 sc. 10; Story 7 sc. 3, 5 | Independent accessibility audit at F-036 |
| NFR-UX-02 | NFR v1.5 | Partial | FR-026; Story 7 | Real Teams and Edge by a person (A-04) |
| NFR-UX-08 | NFR v1.5 | Out of scope | - | Usability test with five pilot users (under 30 seconds to confirm) at F-036 |
| NFR-AVL-10, NFR-AVL-11, NFR-INT-03 | NFR v1.5 | Partial | FR-024, FR-029, FR-030; Story 10; Story 5 sc. 5, 6 | NFR-AVL-11 "none lost" has two exceptions: a deleted email (Q5) and a waiting reference the user can no longer read (FR-024) |
| NFR-INT-09 | NFR v1.5 | Covered | NFR-001 | - |
| NFR-RF-01, NFR-RF-04 | NFR v1.5 | Covered | FR-028; SC-010 | Capture surfaces |
| NFR-ARC-01, NFR-ARC-02 | NFR v1.5 | Covered | NFR-002 | - |
| NFR-AI-08 | NFR v1.5 | Covered | FR-033 | - |
| IT-05 | SIM v1.5 | Covered | FR-001, FR-016, FR-021; Story 1 sc. 1; Story 5 sc. 1 | - |
| IT-06 | SIM v1.5 | Out of scope (not met) | - | The restricted folder and label are proved with a user-chosen level (FR-023; Story 5 sc. 2); the seeded restricted letter waits on a baseline change request (Q3; OI-06) |
| SIM v1.5 §5.5 "Correspondence", restricted part | SIM v1.5 | Out of scope (not met) | - | Q3; OI-06 |
| IT-07 | SIM v1.5 | Covered | FR-007 to FR-009, FR-043; Story 2 sc. 3 | The scenario's tick drives a request from the signed-in session, not a background read (Q2) |
| IT-08 | SIM v1.5 | Covered | FR-010; Story 2 sc. 5 | - |
| IT-09 | SIM v1.5 | Partial | FR-020; Story 4 | "One interaction" is met; "second user offered 'Add me'" is **not met** (OI-07) |
| IT-10 | SIM v1.5 | Covered | FR-017; Story 3 sc. 6 | - |
| IT-11 | SIM v1.5 | Out of scope | - | AI Suggestion log: F-020 |
| IT-75, IT-123 | SIM v1.5 | Covered | FR-029; Story 10 sc. 1 | - |
| IT-77 | SIM v1.5 | Covered | FR-024, FR-030; Story 10 sc. 2 | - |
| IT-103, IT-120, IT-125, IT-126 | SIM v1.5 | Covered | FR-001 to FR-003, FR-012, FR-030; Story 1 sc. 1, 3, 4; Story 2 sc. 9; Story 10 sc. 5 | End-to-end parts of F-017's connector tests |
| IT-104 | SIM v1.5 | Covered | FR-008 to FR-010; Story 2 sc. 5, 7 | - |
| IT-114 | SIM v1.5 | Partial | FR-009; Story 2 sc. 7 | Missed meetings are recovered from the read point; capture sets up no subscription (Q2), so set-up and renewal stay proved by F-017's connector tests only |
| IT-124 | SIM v1.5 | Covered | FR-026; Story 7 sc. 6 | - |
| IT-121 | SIM v1.5 | Covered | FR-030; Story 10 sc. 3 | - |
| IT-122 | SIM v1.5 | Covered | FR-024; Story 5 sc. 5 | Q5 (decided - coordinator under DLG-001, 8 Dec 2026): references only; the deleted-email exception |
| SIM v1.5 §7.3 (IT-07 scenario file) | SIM v1.5 | Covered | Story 2 sc. 3 | - |
| SIM v1.5 §8 steps 2 and 4 | SIM v1.5 | Covered | Story 1, Story 2 | Step 3 (AI proposal): F-020 |
| SIM-CON-08, SIM-MCK-05, SIM-MCK-09, SIM-MCK-14, SIM-DAT-01 to 03, 07, 09 | SIM v1.5 | Covered | FR-033, FR-034, FR-037 | - |
| SYN-SEED-01 to SYN-SEED-05, SYN-TIM-01 | SYN v1.3 | Covered | FR-034, FR-037; Story 9 sc. 4 | - |
| SYN-KEY-01, 02, 04, 06 | SYN v1.3 | Covered | FR-036; Story 9 sc. 3 | - |
| SYN-MSY-05 | SYN v1.3 | Covered | FR-020, FR-035; Story 4 sc. 6 | The 25% share comes with the pilot pack; this pack holds the cases |
| SYN-MSY-08 | SYN v1.3 | Covered | FR-044, FR-035; Story 1 sc. 12 | The 8% share: pilot pack |
| SYN-MSY-10 | SYN v1.3 | Covered | FR-044, FR-035; Story 1 sc. 13 | The 6% share: pilot pack |
| SYN-MSY-11 | SYN v1.3 | Covered | FR-010, FR-038, FR-035; Story 2 sc. 5; Story 1 sc. 9 | The 5% share: pilot pack |
| SYN v1.3 §8 rows 3, 4, 7, 22, 23 | SYN v1.3 | Covered | FR-005, FR-008, FR-025, FR-035 | - |
| SYN v1.3 §9.4 (S&E lead inbox at T) | SYN v1.3 | Covered | FR-035; Story 9 sc. 2 | - |
| SYN v1.3 §9.2 ("Capture items waiting at T: 35") | SYN v1.3 | Out of scope | - | Pilot volume; comes with the pilot pack |
| SYN v1.3 §10.3 ("Non-stakeholder mail ignored ≥ 98%" and the other AI scores) | SYN v1.3 | Out of scope | - | AI capture scoring: F-020 |
| SYN v1.3 §12.2 row FS-CAP | SYN v1.3 | Covered | FR-035; Story 9 sc. 1 | - |
| SYN-SAF-01, 02, 06, 09; manifest decisions 4 and 5 | SYN v1.3; BASELINE-MANIFEST | Covered | FR-037 | - |
| FS-NOT-06 (daily Teams summary of new capture items) | FS v1.5 | Out of scope | - | F-032 (notifications) |
| P21; design-system §12.3, §13 | Constitution 1.5.0; design-system | Covered | FR-014, FR-032; Story 3 sc. 2, 8 | - |
| DC-05, DC-07 | Data classification v2.4.0 | Covered | FR-007, FR-028; Story 2 sc. 6, 11; Story 3 sc. 11 | - |
| DC-01, DC-02, DC-08 | Data classification v2.4.0 | Covered | FR-019, FR-041, FR-042; Story 3 sc. 12, 14, 16, 17 | New fields are classified before use (G3) |
| NFR-PRV-04 | NFR v1.5 | Covered | FR-025, FR-042; Story 3 sc. 14; Story 6 sc. 4, 5 | - |
| MS-18 | M365 guardrails v2.7.0 | Covered | FR-041; Story 3 sc. 12 | - |
| MS-06 | M365 guardrails v2.7.0 | Out of scope | - | The security lead approves the delegated scopes before sandbox use (OI-01) |
| FS section 3 (Outlook capture) | FS v1.5 | Covered | FR-039; Story 1 sc. 11 | - |
| FS 2.2 (roles and create rights) | FS v1.5 | Covered | FR-040; Story 1 sc. 14 | - |
| FS 9.7 (phone layout) | FS v1.5 | Partial | FR-026; Story 7 sc. 5 | "Ask" and "Search" in the bottom bar: their own features |
| FS-DM-02 | FS v1.5 | Covered | FR-016; Story 3 sc. 15 | - |
| BR-25, BR-26 | FS v1.5 | Partial | FR-001, FR-026, FR-038; Story 1, Story 7 | FS-R2-08 (Release 2 part of BR-26) is out of scope |
| FS-AIG-06 | FS v1.5 | Partial | FR-029; Story 10 sc. 1 | Capture works with AI off; the switch is F-019's |
| D14, NFR-INT-06 | FS v1.5; NFR v1.5 | Covered | FR-039; Story 1 sc. 11 | - |
| D20, BRU-12 | FS v1.5 | Covered | FR-024; Story 5 sc. 6 | Support alerts carry no content and stay inside the managed service |
| NFR-INT-11 | NFR v1.5 | Out of scope | - | Evidence from real services: person-run sandbox and client Test (F-036) |
| NFR-AI-11, NFR-AI-12 | NFR v1.5 | Out of scope | - | No AI service or feature is added (Q4); F-020 |
| MS-12 | M365 guardrails v2.7.0 | Covered | FR-033 | - |
| F-018 brief ("extend the pack generator and the answer key") | features.yml | Covered | FR-034 to FR-037; Story 9 | - |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| SRIH Engager | Saves emails and meetings, opts in to matching, reviews, confirms, dismisses, pastes notes, sees their own capture rate. **Source**: FS §2.1, §2.2; FS-CAP-01 to 07, 10. | Their own mailbox, calendar and capture items only. Confirms only into a scope they belong to and a sensitivity they are cleared for. |
| SRIH Relationship Owner, SRIH S&E Lead, SRIH Data Steward | As an engager, for their own capture items. They see no other user's capture items. **Source**: FS 2.2 (create rights). | As above. A Data Steward with no column profile cannot add notes (FR-025). |
| SRIH Approver, SRIH Executive, SRIH Compliance Reviewer | No create right (FS 2.2): they cannot save, opt in or see the capture inbox, and no calendar is read for them (FR-040; decided - coordinator under DLG-001, 8 Dec 2026). | None for capture. |
| SRIH Hub Administrator, SRIH Support Admin (UST) | No capture use (FR-040) and no access to anyone's capture items. Support receives failure alerts only (NFR-AVL-11), with no content. | None. |
| Hub background service (F-012) | May schedule or prompt a request from a signed-in app. It never reads a calendar or mailbox. | No identity of its own towards Outlook. |
| Person running the sandbox | Loads the Outlook add-in and Teams packages and runs the Outlook save and real Teams checks in the UST simulation tenant. | Synthetic data only. |
| Test author and reviewer | Use the answer key. | Answer key; never loaded into the hub. |

## Data and classification

| Entity or field (FS name) | Data class | New or existing | About a person? |
|---|---|---|---|
| Capture item: source type, source reference, status | general (approved, F-005) | Existing | Yes (whose item) |
| Capture item: user | general-personal (approved, F-005) | Existing | Yes |
| Capture item: proposed matches | general-personal (approved, F-005) | Existing | Yes |
| Capture item: proposed summary and fields | restricted (approved, DEC-F005-03) | Existing | May be |
| Capture item: note text (pasted) | opinion, column-secured (FR-042) (**Proposal**) | New | Yes |
| Capture item and interaction: shared identity of the source; item: pointer to the interaction | general (**Proposal**) | New | No |
| Calendar matching opt-in (with its time) and its audit entries | general-personal (**Proposal**) | New | Yes |
| Last point read; waiting attachment references | general (**Proposal**) | New | No |
| Rate record | general-personal; may profile a person (Governance flags) (**Proposal**) | New | Yes |
| Interaction, links, documents created on confirm | As F-016 and F-007 classify them | Existing | Yes |
| Message body, meeting body, attachment content | Not stored by capture (FR-019); the attachment is stored as a document at the interaction's sensitivity | Read only | May be |
| (none) | prohibited: government or financial identifiers, health records, personal contact details | Never generated or stored | - |

Capture items and the four per-user records carry a scope and sensitivity and are owner-only (FR-041). Each new field is classified and approved before it is added to a model, contract or screen (DC-02). (src: DC-01 to DC-09 @ Data Classification and Privacy Standard v2.4.0)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-002 Outlook mail | CON-02 | Read, as the signed-in user, own mailbox | One saved message and its attachments, by reference; read again for "View source" and for storing a waiting attachment; the Outlook add-in sends only the reference | general, general-personal, sensitive | MVP; simulated here, sandbox by a person, never live |
| SYS-021 Outlook calendar | CON-03 (changes: OI-09) | Read only on a request from the user's signed-in app, own calendar; no change notifications | One chosen meeting; ended meetings for an opted-in user, with opt-in state; a shared meeting identity | general, general-personal | MVP; simulated only here |
| SYS-004 SharePoint Online | CON-05 | Write, as the signed-in user | Attachments stored as documents in the folder for scope and sensitivity | general, sensitive, restricted | F; simulated only here |
| SYS-006 Dataverse | CON-08 | Read and write, as the signed-in user | Capture items, opt-in and rate records, interactions, links, people matching | general, general-personal, opinion, restricted | F; simulated only here |
| SYS-003 Microsoft Teams | none (platform for the tab) | The Teams client hosts the web app tab | Single sign-on into the tab; no data sent to Teams by this feature | general | MVP; package checked by a person |
| SYS-001 Entra ID | CON-01 (sign-in, F-004) | Sign-in, including Teams single sign-on and the Outlook add-in's delegated sign-in | The signed-in user's identity | general-personal | F |

No direct call from the web app to a service is added; everything goes through the backend-for-frontend (D14, NFR-INT-06). (src: integration-catalogue.yaml v2.7.0)

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-SEC-A07, NFR-SEC-A11 | Delegated, own mailbox and calendar only; no work with no user present (Q2) |
| NFR-PRV-04 | Pasted note text is column-secured and its reads logged |
| NFR-INT-06 | No direct call from the web app or add-in to a Microsoft service for hub data |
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
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Capture inbox, review screen, header count, Home item, "Already recorded", the capture rate, attachments on the interaction, the Teams tab, the Outlook add-in. Ring-fencing and residency assessment (D14) before G3; the capture surfaces join the ring-fencing test pack (FR-028). |
| Scores, ranks, profiles or records opinion about a person | Yes | The capture rate per user (shown only to that user) is a measure of a named staff member's work, and pasted notes and stakeholder views hold opinion. Privacy and automated-decision assessment (D12) before G3, covering calendar matching and capture (NFR-PRV-01). The compliance owner decides whether REG-004 applies. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-002/CON-02, SYS-021/CON-03, SYS-004/CON-05, SYS-006/CON-08, SYS-003 (tab), SYS-001/CON-01. Connector specification updates (D11) for each operation added or changed (CON-03: OI-09); every mock exists already (F-005, F-007, F-017). |
| Needs live use of a system the catalogue marks `not_approved` | No | All are `status: baseline`; nothing is set to live. |
| The web app would call a service directly, not through the backend-for-frontend | No | All through the backend-for-frontend. |
| Sends anything to a person or system outside the organisation | No | Nothing is sent outside; support alerts go to UST support inside the managed service (D20, BRU-12). |
| Adds an AI behaviour, source or agent | Yes | No AI runs in this feature (Q4). Two AI touchpoints: (1) the coding agent writes the new invented emails, notes and events into the pack generator at build time under WVR-002 (manifest decision 4); (2) capture items and pasted notes become the input to AI capture (F-020), and the pack carries injection traps for it. Review E09 before G3. No new AI service, so NFR-AI-11 and NFR-AI-12 are not triggered. |
| Adds a licence, service or usage charge | No | No new licence or service. A Teams app package and an Outlook add-in use the existing Microsoft 365 licences (SIM v1.5 §4.2). Cost model (D13) records zero, with the reason. |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing), `REG-002` (Australia only), `REG-003` (privacy by design: mailbox and calendar), `REG-004` (automated-decision transparency: per-user capture rate), `REG-009` (prohibited data never enters). This spec does not decide whether or how they apply; the compliance owner does. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 to A-05, A-07 | Assumption | As in Assumptions above | Tech lead (A-01, A-02, A-04); compliance owner (A-03, A-07); product owner (A-05) | G3 |
| Q1 to Q5, feedback B1 to B10 and N1 to N3 | Decided for this build | Marked "(decided - coordinator under DLG-001, 8 Dec 2026)"; see Clarifications, `review/spec-feedback-1.md` and `review/spec-feedback-2.md` | Product owner reviews | Before push and G7 |
| P-01 | Proposal | Matching and proposed people only over people the user may open; others shown as "Not a known stakeholder" (FR-004, FR-008, FR-011) | Security lead | G3 |
| P-02 | Proposal | Calendar matching off by default; items already offered stay after opt-out (FR-006, FR-007) | Compliance owner | G3 |
| P-03 | Proposal | Meeting body not copied into the proposal (FR-011) | Compliance owner | G3 |
| P-04 | Proposal | Dismissed meetings not offered again by matching; a re-saved email or meeting is a new item (FR-017, Edge cases) | Product owner | G3 |
| P-05 | Proposal | An item closed as "Already recorded" takes status Confirmed, the only existing status that can point to an interaction (FR-020) | Product owner | G3 |
| P-06 | Proposal | File attachments ticked by default (FR-021) | Product owner | G3 |
| P-07 | Proposal | Own capture rate on the profile page for a date range; "Already recorded" counts as confirmed, dismissed items as matched; no rate without a matched meeting (FR-027) | Product owner | G3 |
| P-08 | Proposal | Scope pre-filled only when the user has one; sensitivity never pre-filled (FR-015) | Compliance owner | G3 |
| P-09 | Decided | Capture only for roles with a create right (FR-040), decided - coordinator under DLG-001, 8 Dec 2026 | Product owner reviews | Before G7 |
| P-10 | Proposal | Automatic replies and no-stakeholder emails are flagged and offered for dismissal, not dropped (FR-005) | Product owner | G3 |
| P-11 | Proposal | "Label not applied" is shown and retried (FR-021) | Product owner | G3 |
| P-12 | Proposal | Inline images start unticked (FR-021) | Product owner | G3 |
| P-13 | Proposal | Notes are pasted from "Add notes" in the capture inbox (FR-025) | Product owner | G3 |
| P-14 | Proposal | "note" becomes a source type in F-016's list (Story 6) | Tech lead | G3 |
| P-15 | Proposal | Failed Teams single sign-on shows no data (FR-026) | Security lead | G3 |
| P-16 | Proposal | Opt-in, read point and waiting references survive a restart (FR-009, FR-024) | Tech lead | G3 |
| P-17 | Proposal | Canary sweep, access plant, one start command and access probe, as F-016 (FR-028, FR-033) | Tech lead | G3 |
| P-18 | Proposal | Smaller restrictive rules: review edits stay off the item; unfinished or cancelled meetings are not saved; a person who declined is no match; no team scope means no capture; a waiting attachment is dropped if its interaction is closed to the user; the add-in asks only for the open item; a matched item's original is not read while its user is opted out | Product owner; security lead | G3 |
| P-19 | Proposal | What follows from the owner-only rule: an unreadable opt-in is off; unreadable rate records are not counted; an unreadable waiting reference is never stored; a document without its label is shown only to the user who confirmed (FR-006, FR-021, FR-024) | Product owner; security lead | G3 |
| OI-01 | Open item for a person | `Mail.Read` and `Calendars.Read` (delegated) are still `proposed` in the permission register (**Observed**). The security lead approves them before use outside simulated mode (MS-06). | Security lead | Before sandbox use |
| OI-02 | Open item for a person | Teams single sign-on and the Outlook add-in change the hub's Entra app registration (the client apps allowed to request a token for the hub). It adds no Microsoft Graph scope (**Proposal**). The security lead reviews the change (graph-m365-integration skill). | Security lead | G3 |
| OI-03 | Open item for a person | `features.yml` does not list F-007 in F-018's `depends_on`, though capture stores attachments through CON-05 (review note; F-007 OI-05). The roadmap is human-owned. | Product owner | Replanning |
| OI-04 | Open item for a person | Retention for waiting capture items (A-03) | Compliance owner | Before G7 |
| OI-05 | Open item for a person | Q2 option B, a stored delegated grant so matching meets 30 minutes for signed-out users: needs its own change request and the security lead's approval. Does not block this gate. | Security lead; product owner | Later |
| OI-06 | Open item for a person | Q3 option B: baseline change request for IT-06 and the restricted "Correspondence" row, drafted later | Product owner; catalogue owner | Before G7 |
| OI-07 | Open item for a person | "Add me" (FS workflow 8.2 step 5, IT-09) is replaced by "Already recorded" (FR-020). A baseline change request is needed, or "Add me" must be restored. | Product owner; security lead | Before G7 |
| OI-08 | Open item for a person | Per-user capture figures for S&E leads, and team and overall figures: after the D12 assessment, in F-031 | Compliance owner; product owner | F-031 |
| OI-09 | Open item for a person | Change request to CON-03 (F-017), raised in the plan: a shared meeting identity (FR-020), and reading one chosen event, to save it and to review it, for a user who is not opted in (FR-038), with the privacy skip unchanged | Tech lead; security lead | G3 |
| OI-10 | Open item for a person | Access-rule and record-store-mock change that makes capture items, opt-in records, read points, rate records and waiting attachment references owner-only (FR-041), like CR-F016-02 | Security lead | G3 |
| OI-11 | Open item for a person | A meeting's "View source" stays unavailable until DEC-F016-09 decides CR-F016-06 (F-016: a calendar read of one event the user opened, without opt-in), so FS-INT-05 is Partial. CR-F016-06 names the privacy and compliance owner as decider, with the security lead consulted; the roadmap lists it for the product owner. Decide it together with the second part of OI-09. | Product owner; security lead; privacy and compliance owner | Before G7 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Capture item, Capture inbox, Interaction, Link, Role, Scope, Sensitivity | Glossary holds placeholders only (**Observed**); names taken from FS v1.5 (§5.2, §6.4, §9.4) |
| Calendar matching, Opt-in, Capture rate | Not listed; names taken from FS v1.5 (FS-CAP-02, 03, 10) |
| Read point, Shared identity, Rate record, Waiting attachment reference | Not listed; proposed here, from F-017's change point and CON-02's `stableIdentity` |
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
| `prompts/apply-feedback.md` | Unversioned | `9f8c6b47dc2b` |
| `specs/018-capture/review/spec-feedback-1.md` | Feedback 1 | `8f9d7296db4d` |
| `specs/018-capture/reviews/spec-review.md` | Pass 1 | `8a52bd65e487` |
| `specs/018-capture/review/spec-feedback-2.md` | Feedback 2 | `51342f45d872` |
| `specs/018-capture/reviews/spec-review.md` | Pass 2 | `5400b4dd3ef3` |
| `specs/006-access-model/spec.md` (FR-003) | F-006 spec | `96fd3dc3aafd` |
| `specs/007-document-store-connector/spec.md` (FR-035) | F-007 spec | `faeba7bbea25` |
| `specs/016-interaction-history/architecture/CR-F016-06-calendar-read-of-one-event-opened-by-the-user.md` | Proposed | `112151a22615` |
| `governance/decisions/DECISIONS.md` (DEC-F016-CR09) | Unversioned | `aaf29e64789e` |
| `services/bff/src/interactions/source-view.ts` (observed) | F-016 | `19a2945980b4` |
| `services/bff/src/api/interaction-write-doors.ts` (observed) | F-016 | `7354efe50404` |
| `data/synthetic/access-settings-seed.ts` (column profile roles; observed) | Pack 2.12.0 | `b5861b749646` |
| `governance/decisions/agent-delegation.yaml` (DLG-001) | Unversioned | `052be2fbc829` |
| `packages/canonical-model/schemas/capture-item.schema.json` (observed) | F-005 | `1be08e8f42bd` |
| `connectors/outlook-calendar/port.ts` (observed) | CalendarPort 1.0.0 | `9f73c7b74493` |
| `connectors/outlook-mail/port.ts` (observed) | F-017 | `ea0574dd86a6` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
