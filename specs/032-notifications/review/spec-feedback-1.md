# spec gate feedback #1

F-032 spec gate: rejected by the coordinator under DLG-001 (most restrictive option at every crossroads; security and data-handling choices are recorded as open items for the product owner). The current base has been merged into this branch. Re-read what changed since 7 Dec before you edit: the SYS-006 catalogue entry, F-021 FR-016, F-022 (positions), F-031 (FS-NOT-05) and WVR-PERF-01. Then fix `spec.md` and `clarifications-pending.md` as ruled below and send them back. Do not edit any human-owned file. Do not start the plan.

RULING 1 (B1, Q1 email): option B. F-032 builds no email. FS-NOT-01, FS-NOT-04 and FS-RSK-03 go by Teams and the in-hub list. FR-040 becomes "not built". Remove Story 1 scenario 6 and Story 3 scenario 3. Mark FS-NOT-01, FS-NOT-04, FS-RSK-03, IT-12 and IT-14 "covered in part (no email)". This reverses F-017 Decision Q4 (made by delegation), so add OI-F032-EMAIL: "Notification email to hub users (CON-02 as the service) needs a send permission limited to one sender mailbox, an ADR and security lead approval; decide whether and where to build it. Owner: product owner and security lead." CON-02 stays read-only, and F-017's "sends nothing" tests stay as they are.

RULING 2 (B3, B4, Q3: what a Teams message may say): a Teams message carries no record facts. It says only the kind of notification in words (for example "Commitment reminder", "Risk escalation") and links to the recipient's in-hub notification list, not to the record. No title, name, date, sensitivity badge or record link leaves the hub. Everything else is shown only in the in-hub list.
- The in-hub list and the unread count apply the access decision every time they are read, as the viewing user (DC-05). An entry for a record the user can no longer open is not shown and not counted.
- Add a scenario to the ring-fencing test pack: access is removed, and the entry is gone from the list and the count.
- Records that are restricted or in a ring-fenced scope get an in-hub entry only, never a Teams message, even one with no facts. State how FS-RSK-03 is met for a restricted risk: through the in-hub list, plus OI-F032-RESTRICTED for the compliance owner ("may a content-free Teams prompt be sent for restricted or ring-fenced records?").
- Update FR-010, FR-011, FR-012, FR-014, Story 3 scenario 4, Story 6, SC-004, SC-005 and the Data table to match.

RULING 3 (B2, Q2: reading with no user present):
- Commitment reminders use exactly the service read the catalogue now lists for SYS-006: "the commitment reminder read (F-021 FR-016, for F-032), read only, as a two-step read". Use its fields and nothing more. Step 2's title is used only inside the in-hub list (Ruling 2), never in a Teams message. Cite the catalogue entry in FR-002 and the Actors table. Drop option B's schedule record.
- The daily capture summary (FS-NOT-06) has no listed read. Until one is listed, it is shown in the in-hub list when the user opens the hub, worked out as that user, with no scheduled push. Mark it "covered in part". Add OI-F032-SVC-CAPTURE: "List a no-user read for the daily capture summary, or confirm it stays in-hub. Owners: Catalogue owner and security lead."
- Event-driven notifications (position, risk, owner change) are raised inside the request of the user who caused the event, with that user's access. The hub stores a notification entry: record reference, recipient, kind, time and who caused it. The job that sends them reads only those entries, never the records.
- Sending to Teams with no user present is a service use of SYS-003, whose `acts_as` lists only "signed-in user". Add OI-F032-SVC-TEAMS: "List the notification job's Teams send as a no-user service use of SYS-003, content per Ruling 2 only. Owners: Catalogue owner and security lead. Due before the plan gate." The plan gate will not pass while it is open.

RULING 4 (B5, the F-008 security alert message): not delivered by F-032. Its class is `security`, SYS-003 allows `general` only, and the handling table sends `security` only to the monitoring tool. Add a coverage row for SIM §5.2 that says this, plus OI-F032-SECALERT: "Name the carrier for the F-008 security alert message, or change its class and target. Owner: security lead." FR-019 and Story 7 scenario 2 stay as they are.

RULING 5 (B6, Q6, the Teams mock): follow the approved sources. The Teams mock seeds content types 5, 6 and 28 (SYN §8.4) and gains the `teams.meeting` scenario-engine intake, with a sample scenario (F-043 Q2 and A-02, F-043 Story 3 scenario 4). The hub reads none of that content in F-032: the connector offers send, health check and list of operations only, so the AI flag stays No and SYS-003's classes are not widened. Q6 becomes "mock seed per SYN §8.4; the hub reads none of it".

RULING 6 (B7, once only): the once-only duty sits in the notification job. It keeps a sent record per event, recipient and channel, and never relies on the mock to remove a repeat. When a send's outcome is unknown (for example a timeout after Teams may have accepted it), the job does not resend by itself. It holds the item aside with the reason "outcome unknown". The in-hub entry exists either way, so the user can still see the notification. Remove de-duplication from the mock unless the documented Teams interface does it, and test the job's sent record instead.

RULING 7 (B8, the access-plant test): check plants through the Teams mock's request log (SIM-MCK-06): no message sent to any recipient may contain a plant value, and (with Ruling 2) no message may contain any record fact at all. State the number of CON-04 plants and fail the test if any is short. Do not add a read route to the connector.

RULING 8 (B9, held aside): state F-012 FR-005 as it is: a held-aside item waits until a hub administrator sends it back or discards it, with no automatic retry. F-032 does not change F-012's rule. On send-back, the access and status checks run again, and a stale reminder (commitment Done or Cancelled, or access removed) is discarded with a logged reason. A risk escalation still reaches the user through the in-hub list, so FS-NOT-04 is not lost while an item is held.

RULING 9 (worth fixing; fix all of them, as assumed defaults where a value is missing):
- Reminder timing: a time of day for each step (Proposal 9:00 am, as a setting); the first overdue notice the day after the due date; a changed due date re-plans the steps; a commitment created inside 7 days, or already overdue, gets only the steps still ahead. Add the schedule to FR-016 as a setting.
- Escalation contacts: a setting per level (ELT, Board). Setting the flag again does not notify again; moving from ELT to Board notifies the Board contacts once.
- Wording setting: approved placeholders only, checked on save, with every change audited.
- SC-001: allow for muting. SC-002: describe the weekly step as repeating. FR-007's 5 minutes applies when Teams is up; when it is down, say what happens.
- Seed facts: list both sensitive items in `sys-003.json`; FR-034 must also match capture items; state the number of plants.
- Add coverage rows for BRU-08, FS-CAP-06, FS-POS-04, FS-RSK-02, MS-02 and NFR-RF-03, and fix the D12 row.
- Name a carrier, or say "Release 2, no carrier yet, open item", for SIM §5.16 "post a message", "meeting ended" and chat.
- Screens: scenarios for NFR-UX-02 (Edge, Chrome, Teams desktop and mobile) and NFR-UX-05 (keyboard and visible focus).
- Personal data: DC-10 and DC-11 for the in-hub list and the channel choices, and security-log refused requests (NFR-SEC-L01, Story 6 scenario 3).
- Hand-over: state what F-014, F-018 and F-021 to F-023 pass when they raise an event (record reference, named recipients, who caused it, event time), and wire F-014's owner change now.
- A-03: consulted users get nothing. Mark it as a Proposal against FS-COM-02 for the approver to confirm.
- A-06: cite WVR-PERF-01 (`governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md`). It is now recorded.

Q3, Q4 and Q5 defaults stand, with Q3 narrowed by Ruling 2. Keep everything the review listed as checked and sound.

Test values: no credential-like values anywhere in the spec, fixtures or tests. Use obvious fakes such as "test-token-not-a-secret".
