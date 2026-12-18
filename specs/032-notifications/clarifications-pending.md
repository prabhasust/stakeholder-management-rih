# Clarifications — F-032 Notifications

**Needs input.** Six questions had no answer in an approved source when the spec was written on 2026-12-08, with no person available.

- Q3 to Q6 are applied in `spec.md` with their recommended default, each marked "(assumed - pending review)". None of these is a person's decision; the approver confirms or changes each at G2.
- Q1 and Q2 are left open, each with one marker in `spec.md` (FR-040 and FR-002). They fall under the cases in `prompts/clarify-headless.md` step 3 where no default is safe. Q1: one option weakens a control another feature set and needs a new application permission, and the other drops part of the baseline. Q2: two approved sources conflict (A4 rule 4).

Each question below has a recommended option for the approver.

## Q1: Does F-032 send notification email, and how?

**Why it matters**: FS 6.17 sends FS-NOT-01 (commitments) and FS-NOT-04 (risk escalation) by "Teams and email", and FS-RSK-03 says "Notification sent in Teams and email within 5 minutes". The F-032 brief names only the Teams connector CON-04.

SIM v1.5 §3.2 says CON-02 "sends notification mail to hub users", acting as "the service for notifications". F-017 built CON-02 read-only: its FR-002 says "MUST NOT offer any way to … send". F-017 Decision Q4 moved notification mail to F-032, and its OI-05 asks for that to be added to F-032's brief at replanning. `docs/roadmap.md` still says "decide OI-05" (**Observed**).

There is no send permission in `graph-permission-register.yaml` (**Observed**). The register says application permissions need "ADR + security lead + client approval". SYS-002 says `acts_as: "signed-in user (delegated, own mailbox only)"`, which is lower in authority than SIM §3.2 and would need correcting.

| Option | Answer | Implications |
|---|---|---|
| A | Build email in F-032, in simulated mode only. Add one "send notification mail to a hub user" operation to CON-02 and the mail mock, acting as the service from one hub notification sender, with the same rules as Teams (hub users only, access check, once, `general` content, mute). The register entry, its ADR and the SYS-002 correction are due before any sandbox use | FS 6.17 is covered in full. F-017's read-only promise is widened by one send operation, and a new application send permission needs approval |
| B | No email in F-032. FS-NOT-01 and FS-NOT-04 go by Teams and the in-hub list only; email is added later by change request | Most restrictive; no new permission. FS-NOT-01, FS-NOT-04, FS-RSK-03, IT-12 and IT-14 stay Partial for email |
| C | Email sent as the signed-in user who caused the event | Works only for event-driven notifications with a user present. Reminders have no user present, and it would send in a user's name. Not recommended |

**Recommended**: A, because it is closest to the baseline (FS 6.17, SIM §3.2) and to F-017 Decision Q4. All approvals stay gated before sandbox use.
**Not applied in the spec** (open; marker in FR-040). If B is chosen, FR-040 becomes "not built", and Story 1 scenario 6 and Story 3 scenario 3 are removed. **Affects**: FR-001, FR-040; Story 1 scenario 6; Story 3 scenario 3; coverage rows FS-NOT-01, FS-NOT-04, FS-RSK-03, CON-02, IT-12, IT-14.

## Q2: Under which identity does a scheduled notification read the record facts it needs, with no user present?

**Why it matters**: commitment reminders (FS 5.4, FS-COM-03) and the daily capture summary (FS-NOT-06) run on a schedule in the background service (D18), with no user present. To know who to remind and when, they must read commitment due dates, status, owner and informed users, and the capture items waiting. Approved sources disagree:

- **Allow a service identity**:
  - D19 @ FS v1.5: "Work with no user present (directory sync, folder set-up, scheduled notifications to hub users, loads, feeds, audit and security events) uses a service identity with the least permission, listed with its reason in the connector inventory".
  - NFR-SEC-A11 @ NFR v1.5: the same rule.
  - D12 @ FS v1.5: "work with no user present uses a listed service identity (D19)".
- **Do not allow it for records**:
  - SIM v1.5 §3.2: CON-08 Dataverse "Acts as: The signed-in user", and CON-08 is not in the service-identity table.
  - MS-18 @ M365 guardrails v2.7.0: "A custom frontend or service that reads Dataverse does so as the signed-in user … It never reads with a system identity and filters afterwards".
  - F-012 FR-003 (approved): "a job MUST NOT call with a service identity a connector whose row allows only the signed-in user".

F-012 raised the same conflict for calendar matching as SC-01.

| Option | Answer | Implications |
|---|---|---|
| A | A baseline change lists a service-identity read on CON-08, for the notification job only, limited to the fields that decide recipients and timing (no notes, no hidden fields) | Reminders work as FS 5.4 says. It needs a SIM §3.2 change request, a register or role entry and the security lead's approval |
| B | When a person creates or changes a commitment (or a capture item is made), the owning feature records the reminder schedule and recipients at that moment, as that person. The job then reads only that schedule, never the records | No service read of records. A schedule record must be classified and kept in step with the commitment; an access change after scheduling is caught by the send-time access check (FR-010) |
| C | Reminders are shown only when the user next signs in (in-hub list); no scheduled push | No identity question, but FS 5.4 and NFR-PERF-08 are not met for reminders. Not recommended |

**Recommended**: B as the interim for this build, because it is the most restrictive option that still meets FS 5.4, with A to be decided by the product owner and the security lead together with SC-01. A4 rule 4 means the agent does not choose.
**Not applied in the spec** (open; marker in FR-002). **Affects**: FR-002, FR-006; Story 1; Story 4 scenarios 2 and 3; coverage rows FS-NOT-01, FS-NOT-06, D18, D19, NFR-SEC-A11, MS-18.

## Q3: What may a notification say?

**Why it matters**: once a notification is in Teams or a mailbox, the hub's access rules no longer apply to it. SYS-003 is approved for `general` data only, and FS-SOC-05 and DC-08 forbid hidden and opinion fields in notifications. A record title or a person's name can carry `general-personal` or `sensitive` content.

| Option | Answer | Implications |
|---|---|---|
| A | `general` only: what happened, the kind of record, the date that matters, the sensitivity badge and a link. No title, names, comments or field text | Fits SYS-003 as it stands. The user opens the hub to see detail |
| B | Also the record title | More useful at a glance; needs SYS-003 (and SYS-002 under Q1) to carry higher classes, a catalogue change |
| C | The title only for records of General sensitivity | Mixed rule; a title can still name a person |

**Recommended and applied (assumed - pending review)**: A. **If B or C is chosen**: FR-011 and SC-005 change, SYS-003's classes must be widened first, and the privacy assessment covers titles.

## Q4: What does "Users may mute any channel except risk escalation" mean?

**Why it matters**: FS 6.17 allows muting but does not say per what. S20 offers "notification channels".

| Option | Answer | Implications |
|---|---|---|
| A | Each push channel (Teams, email, daily Teams summary) on or off for each kind of notification. Risk escalation is fixed on for every channel it uses. The in-hub list always receives everything | Fine control; nothing is ever lost from the hub |
| B | Each channel on or off for all kinds at once, except risk escalation | Simpler; less control |
| C | As A, and the in-hub list can be muted too | A user could miss a notification entirely |

**Recommended and applied (assumed - pending review)**: A. **If B**: FR-015 and Story 6 scenario 4 change to one switch per channel. **If C**: SC-006 and Story 6 scenario 6 are dropped.

## Q5: Recipient and timing details

**Why it matters**: the FS names recipients and channels but not these details:

- what happens to a named recipient who may not open the record (only FS-SOC-03 says, for mentions: "otherwise the author is told");
- whether FS-NOT-07 covers secondary owners;
- when the "daily Teams summary" is sent.

| Option | Answer | Implications |
|---|---|---|
| A | A recipient who may not open the record gets nothing on any channel. The person who caused the event, if any, is told in the hub the number not notified; otherwise the count goes to the run history. FS-NOT-07 goes to the old and new primary owner only. The daily summary goes at 7:00 am local time (a setting), only when at least one item is waiting | Follows FS-SOC-03 and DC-05. 7:00 am matches the digest default in FS-DQ-05 |
| B | As A, but the recipient gets a notification with no link | Reveals that a record exists to someone who may not see it. Not recommended |
| C | As A, but FS-NOT-07 also covers secondary owners | More notices; not named by FS-NOT-07 |

**Recommended and applied (assumed - pending review)**: A. **If another option is chosen**: FR-005, FR-006 and FR-010 and Story 3 scenario 4, Story 4 scenarios 1 to 4 change.

## Q6: What does the Teams seed hold?

**Why it matters**: SYN §8.4 seeds the Teams mock from content types 5 (Teams chat), 6 (meeting transcript, Release 2) and 28 (Teams notifications). No operation in this feature reads chats or transcripts. Transcripts are Release 2 (FS-R2-08) and not brought forward by manifest decision 2. SYS-003 is approved for `general` only, while chats and transcripts carry personal content. **Observed**: `sys-003.json` (pack 2.10.0) holds one `sensitive` access plant naming a mock persona, and two fault fixtures.

| Option | Answer | Implications |
|---|---|---|
| A | Content type 28 only, at least: one notification per FS-NOT-01 step (7 days, 1 day, on the day, overdue); one each for FS-NOT-02, FS-NOT-03 approved, FS-NOT-03 returned, FS-NOT-04, FS-NOT-06 and FS-NOT-07; the pack's CON-04 access plants (at `general`, naming seeded hub users); and 2 fault fixtures | Seeds what the tests need, at the class SYS-003 allows. Types 5 and 6 come with the feature that reads them (OI-04) |
| B | Types 5, 6 and 28, as SYN §8.4 lists | Matches §8.4 in full. It needs SYS-003 widened and build-time writing of chats and transcripts that nothing reads yet |
| C | Type 28 at the pilot volume (derived from the events played, SYN §9.2) | Larger seed; the Local pack keeps the minimum (F-048) |

**Recommended and applied (assumed - pending review)**: A. **If B**: FR-033 to FR-035 change, the catalogue must be widened first, and the AI flag becomes Yes (WVR-002 writing).
