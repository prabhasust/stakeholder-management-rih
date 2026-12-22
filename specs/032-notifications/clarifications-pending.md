# Clarifications — F-032 Notifications

**Needs input.** Six questions had no answer in an approved source when the spec was written on 2026-12-08. On 2026-12-18 the coordinator, under DLG-001 (most restrictive option at every crossroads; security and data-handling choices recorded as open items for the product owner), ruled on Q1, Q2, Q3 (narrowed) and Q6 and on the review's other findings (`review/spec-feedback-1.md`). Rulings are a delegate's decisions, not the product owner's; a person confirms them at G2.

- **Ruled (by delegation, confirm at G2)**: Q1 option B (no email), Q2 (the listed SYS-006 read for reminders; capture summary in-hub only; event-driven entries raised in the causing user's request), Q6 (mock seed per SYN §8.4, the hub reads none of it). Q3 is narrowed by Ruling 2.
- **Assumed defaults, pending review**: Q3 (narrowed), Q4, Q5.
- **Open items for a person** (in `spec.md` under Assumptions and proposals): OI-F032-EMAIL, OI-F032-RESTRICTED, OI-F032-SVC-CAPTURE, OI-F032-SVC-TEAMS (the plan gate will not pass while it is open), OI-F032-SECALERT, OI-F032-R2CARRIERS, and OI-01, OI-02, OI-03, OI-05 from the first pass. No `[NEEDS CLARIFICATION]` marker is left in the spec.
- **Proposals for assumed defaults** (reviewer's "worth fixing" list): P-07 reminder timing, P-08 escalation contacts, P-09 seed content above `general`, and A-03 (consulted users: no longer a Proposal; see spec feedback 3 below).
- **Spec feedback 2 (2026-12-18)**: B10 "Teams allowed" ruled by the coordinator under DLG-001 (see Q2, event-driven notifications). Needs the approver's confirmation at G2.
- **Spec feedback 3 (2026-12-18)**: ruled by the coordinator under DLG-001. (1) A-03 follows the baseline FS-COM-02: consulted users are recipients of commitment notifications under the same rules as informed users (in-hub entry only for a record they may open; content-free Teams message only when "Teams allowed" is yes; muting per Q4); FS-COM-02 is now Covered. (2) F-032 wires the "set to no" step in the access model's change path (F-006), with a new ring-fencing test case in FR-041 (Story 5 scenario 13). (3) FR-002: for a reminder, the job sets "Teams allowed" from SYS-006 step 1 in the same run that sends it. No question is reopened.

## Q1: Does F-032 send notification email, and how?

**Why it matters**: FS 6.17 sends FS-NOT-01 (commitments) and FS-NOT-04 (risk escalation) by "Teams and email", and FS-RSK-03 says "Notification sent in Teams and email within 5 minutes". The F-032 brief names only the Teams connector CON-04. SIM v1.5 §3.2 says CON-02 "sends notification mail to hub users". F-017 built CON-02 read-only and F-017 Decision Q4 moved notification mail to F-032. There is no send permission in `graph-permission-register.yaml` (**Observed**), and an application mail-send permission normally reaches every mailbox, which `AGENTS.md` forbids.

| Option | Answer | Implications |
|---|---|---|
| A | Build email in F-032, in simulated mode only, with a send permission limited to one sender mailbox | FS 6.17 in full. Widens F-017's read-only promise; needs a register entry, an ADR, a SYS-002 correction, and requirements for the mail contract, mock, fault tests, class filter, limit, seed and answer key |
| B | No email in F-032. FS-NOT-01 and FS-NOT-04 go by Teams and the in-hub list only | Most restrictive; no new permission. FS-NOT-01, FS-NOT-04, FS-RSK-03, IT-12 and IT-14 are "covered in part (no email)" |
| C | Email sent as the signed-in user who caused the event | Works only with a user present; sends in a user's name. Not recommended |

**Ruled (Ruling 1, by delegation)**: **B**. FR-040 is "not built". Story 1 scenario 6 and Story 3 scenario 3 of the first draft are removed. CON-02 stays read-only and F-017's "sends nothing" tests stay as they are. This reverses F-017 Decision Q4 (made by delegation), so **OI-F032-EMAIL** records it: "Notification email to hub users (CON-02 as the service) needs a send permission limited to one sender mailbox, an ADR and security lead approval; decide whether and where to build it. Owner: product owner and security lead."
**If a person chooses A later**: the CON-02 requirements, scenarios, mail seed and answer-key entries are added by a change request, and the permission is limited to the one sender mailbox.

## Q2: Under which identity does a scheduled notification read what it needs, with no user present?

**Why it matters**: commitment reminders (FS 5.4, FS-COM-03) and the daily capture summary (FS-NOT-06) need commitment facts and capture items. D19 and NFR-SEC-A11 allow a listed service identity for "scheduled notifications to hub users"; SIM §3.2, MS-18 and F-012 FR-003 forbid a system-identity read of records unless the catalogue lists it. The first draft's option B (a schedule record) could not know the record's current scope, sensitivity or status, and stored record facts outside Dataverse.

**What changed in the base since the first draft**: the catalogue now lists, for SYS-006, "the commitment reminder read (F-021 FR-016, for F-032), read only, as a two-step read". Step 1 reads only commitment id, responsiblePerson, dueDate, dueDateSetOn, status, state, removal, scope and sensitivity, the informed relationship, the setting `commitment.reminders`, and the memberships of the users it names. Step 2 reads title, only for a commitment whose sensitivity is general.

| Option | Answer | Implications |
|---|---|---|
| A | A listed service read for reminders | Now available for commitments only |
| B | A schedule record written by the owning feature | Dropped (Ruling 3) |
| C | Shown only in the in-hub list when the user opens the hub | No identity question; no scheduled push |

**Ruled (Ruling 3, by delegation)**:
- **Commitment reminders**: use exactly the listed read, its fields and nothing more. Step 2's title is used only inside the in-hub list, never in a Teams message. (FR-002, Actors table.)
- **Daily capture summary (FS-NOT-06)**: no read is listed, so option C: it is shown in the in-hub list when the user opens the hub, worked out as that user, with no scheduled push. Covered in part. **OI-F032-SVC-CAPTURE**: "List a no-user read for the daily capture summary, or confirm it stays in-hub. Owners: Catalogue owner and security lead."
- **Event-driven notifications** (position, risk, owner change): raised inside the request of the user who caused the event, with that user's access. The hub stores a notification entry (record reference, recipient, kind, time, who caused it). The job that sends them reads only those entries, never the records. (FR-043.) **Spec feedback 2 (B10, ruled by the coordinator)**: the entry also holds "Teams allowed: yes or no", set by the raising request as the causing user under FR-010 (a restricted or ring-fenced record gets "no"). The request that later reclassifies the record or moves it into a ring-fenced scope sets every pending entry for it to "no", so a stored "yes" never outlives a change to the record. The job is record-blind and sends to Teams only an entry still at "yes"; the send-back check (FR-045, Story 7 scenario 12) uses the stored decision plus the hub-user list for event-driven items, and SYS-006 step 1 sensitivity and scope for reminders. Acceptance scenario: Story 5 scenario 12.
- **Sending to Teams with no user present** is a service use of SYS-003, whose `acts_as` lists only "signed-in user". **OI-F032-SVC-TEAMS**: "List the notification job's Teams send as a no-user service use of SYS-003, content per Ruling 2 only. Owners: Catalogue owner and security lead. Due before the plan gate." The plan gate will not pass while it is open.

## Q3: What may a notification say?

**Why it matters**: once a message is in Teams, the hub's access rules no longer apply to it. SYS-003 is approved for `general` data only; FS-SOC-05 and DC-08 forbid hidden and opinion fields; and the handling table in the classification standard does not send `restricted` records, or records in a ring-fenced scope, to a connector target.

| Option | Answer | Implications |
|---|---|---|
| A | A Teams message carries no record facts: the kind of notification in words, and a link to the recipient's in-hub notification list. The in-hub list shows the rest and re-decides access at every read | Fits SYS-003 and the handling table. Records that are restricted or ring-fenced get an in-hub entry only |
| B | Also the record title, date, badge and record link in Teams | Needs SYS-003 widened; reveals records to people who lost access |
| C | As A for ordinary records, with facts for others | Mixed rule; not safe |

**Applied (assumed - pending review; Ruling 2)**: A. No title, name, date, sensitivity badge or record link leaves the hub. The in-hub list and the unread count apply the access decision as the viewing user every time they are read (DC-05); an entry for a record the user can no longer open is neither shown nor counted. The access-removed scenario joins the ring-fencing test pack (FR-041). Records that are restricted or ring-fenced get an in-hub entry only, never a Teams message, even one without facts. FS-RSK-03 for a restricted risk is met through the in-hub list. **OI-F032-RESTRICTED**: "May a content-free Teams prompt be sent for restricted or ring-fenced records? Owner: compliance owner."
**If B or C is chosen**: FR-010 to FR-012 and FR-014, Story 3 scenario 4, Story 6, SC-004, SC-005 and the Data table change, and SYS-003 must be widened first.

## Q4: What does "Users may mute any channel except risk escalation" mean?

**Why it matters**: FS 6.17 allows muting but does not say per what. S20 offers "notification channels".

| Option | Answer | Implications |
|---|---|---|
| A | Each push channel on or off for each kind of notification. Risk escalation is fixed on. The in-hub list always receives everything | Fine control; nothing is ever lost from the hub |
| B | Each channel on or off for all kinds at once, except risk escalation | Simpler; less control |
| C | As A, and the in-hub list can be muted too | A user could miss a notification entirely |

**Applied (assumed - pending review)**: A. With no email (Q1) and no scheduled capture push (Q2), Teams is the only push channel, so a user chooses Teams on or off for each kind. **If B**: FR-015 and Story 6 scenario 4 change to one switch. **If C**: SC-006 and Story 6 scenario 6 are dropped.

## Q5: Recipient and timing details

**Why it matters**: the FS names recipients and channels but not what happens to a named recipient who may not open the record (only FS-SOC-03 says, for mentions: "otherwise the author is told"), or whether FS-NOT-07 covers secondary owners.

| Option | Answer | Implications |
|---|---|---|
| A | A recipient who may not open the record gets nothing on any channel. The person who caused the event, if any, is told in the hub the number not notified; otherwise the count goes to the run history. FS-NOT-07 goes to the old and new primary owner only | Follows FS-SOC-03 and DC-05 |
| B | As A, but the recipient gets a notification with no link | Reveals that a record exists to someone who may not see it. Not recommended |
| C | As A, but FS-NOT-07 also covers secondary owners | More notices; not named by FS-NOT-07 |

**Applied (assumed - pending review)**: A. The 7:00 am daily summary time of the first draft is dropped, because the summary is in-hub only (Q2). **If another option is chosen**: FR-005 and FR-010 and Story 3 scenario 4 and Story 4 scenario 1 change.

## Q6: What does the Teams seed hold, and does the Teams mock take scenario-engine steps?

**Why it matters**: SYN §8.4 seeds the Teams mock from content types 5 (Teams chat), 6 (meeting transcript, Release 2) and 28 (Teams notifications). F-043 Q2 (product owner, 2026-12-01) says each mock's own feature adds its scenario-engine intake; F-043 A-02 names F-032 for Teams; F-043 Story 3 scenario 4 expects a `teams.meeting` step to leave a meeting with its transcript in the Teams mock. **Observed**: `sys-003.json` (pack 2.31.0) holds one `sensitive` access plant naming a mock persona, one `sensitive` duplicate fault fixture, and one `general` malformed fault fixture.

| Option | Answer | Implications |
|---|---|---|
| A | Type 28 only | Contradicts SYN §8.4 and F-043; no `teams.meeting` intake |
| B | Types 5, 6 and 28 as SYN §8.4 lists, plus the `teams.meeting` intake and a sample scenario; the hub reads none of it | Follows the approved sources; the AI flag stays No; SYS-003's classes are not widened |

**Ruled (Ruling 5, by delegation)**: B. "Mock seed per SYN §8.4; the hub reads none of it." The connector offers send, health check and list of operations only. Pack items of types 5 and 6 above `general` are not seeded and are counted until F-043 open item S1 is settled (**Proposal** P-09). FR-033, FR-034, FR-044; Story 8 scenarios 6, 8, 19.

## Other rulings applied in `spec.md`

| Ruling | Applied as |
|---|---|
| 4 (F-008 security alert message) | Not delivered by F-032: class `security`, SYS-003 allows `general` only, and the handling table sends `security` only to the monitoring tool. Coverage row for SIM §5.2. OI-F032-SECALERT: "Name the carrier for the F-008 security alert message, or change its class and target. Owner: security lead." FR-019 and Story 7 scenario 2 stand |
| 6 (once only) | The job keeps a sent record per event, recipient and channel (FR-042). An unknown outcome is held aside as "outcome unknown", with no automatic resend. The mock removes no repeat |
| 7 (access-plant test) | Checked through the mock's request log (SIM-MCK-06): no message to any recipient holds a plant value or any record fact. The number of CON-04 plants is stated (1 today, **Observed**); the test fails if short. No read route is added to the connector |
| 8 (held aside) | F-012 FR-005 stated as it is: waits for a hub administrator, no automatic retry. On send-back the checks run again and a stale reminder is discarded with a logged reason. A risk escalation still reaches the user through the in-hub list |
| 9 (worth fixing) | P-07 timing, P-08 escalation contacts, wording check and audit, SC-001, SC-002, FR-007 for Teams down, seed facts (both `sensitive` items; FS-NOT-06 matches capture items; plant count), coverage rows (BRU-08, FS-CAP-06, FS-POS-04, FS-RSK-02, MS-02, NFR-RF-03, D12 fixed), carriers for SIM §5.16 (OI-F032-R2CARRIERS), NFR-UX-02 and NFR-UX-05 scenarios, DC-10, DC-11 and security-log refusals (FR-047), the hand-over (FR-046, F-014 wired now), A-03 as a Proposal, A-06 citing WVR-PERF-01 |
