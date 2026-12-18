# Independent review: spec gate

Blocking findings: 9

Pass: 1. Followed `E01-spec-review.prompt.md` and the specify list in `prompts/author-self-check.md`. Verdict: **Not ready**.

## Blocking

- **B1. `spec.md` FR-040 and `clarifications-pending.md` Q1 (email) are undecided.**
  - The marker is still open.
  - F-017 Decision Q4 (product owner by delegation) already says notification mail "is built with the notifications feature (F-032)". Option B would reverse that decision, and the pack does not say so plainly.
  - The recommended option A has no requirements behind it. There is nothing for the CON-02 send operation, its contract, mock send, fault tests, class filter, request limit, mail seed, answer-key entries or the changes to F-017's "offers only" and "sends nothing" tests. One sentence in FR-040 is all a planner would get.
  - An application mail-send permission normally reaches every mailbox. `AGENTS.md` forbids application-wide mailbox access.
  - Fix: a person decides Q1. If A, add the CON-02 requirements and scenarios, and require the permission to be limited to the one sender mailbox.

- **B2. `spec.md` FR-002 and Q2 (identity for reads with no user present) are undecided, and the recommended option B does not work as described.**
  - `clarifications-pending.md` says that under B the job reads "only that schedule, never the records", and that a later access change "is caught by the send-time access check (FR-010)".
  - A job that never reads the record cannot know its current scope or sensitivity, or whether the commitment is now Done or Cancelled. So it cannot meet FR-010, Story 1 scenario 3 or the "closed between scheduling and sending" edge case, unless every later change rewrites the schedule.
  - B also stores record facts outside Dataverse (D12) and puts duties on F-014, F-018 and F-021 that no requirement states.
  - The same question applies to event-driven sends (positions, risk, owner change) if the background service sends them. Q2 covers only reminders and the daily summary.
  - Fix: a person decides Q2. Before that, correct B's implications, say which of the facts the job checks at send time and how, and cover event-driven sends.

- **B3. `spec.md` FR-010, FR-011, Story 3 scenario 4 and the Data table: notifications about restricted or ring-fenced records are not reconciled with the classification standard.**
  - The handling table in `data-classification-privacy-standard.md` says `restricted` (Ministerial – restricted, "or in a ring-fenced scope", "any record") is **not** sent to a connector target.
  - The spec sends cleared users a Teams or email message giving the record kind, date, sensitivity badge and link for such records. It calls all of this `general`.
  - Fix: the compliance owner decides, as a new question. Either these records notify in the in-hub list only (the restrictive default), or the owner records that this metadata is `general` and may leave. State how FS-RSK-03 is met for a restricted risk either way.

- **B4. `spec.md` FR-010, FR-012, FR-014, Story 6 and SC-004: the in-hub list checks access only when sending.**
  - A mover or a person who loses clearance, or a record that is later reclassified, leaves entries showing the record's kind, date, badge and link. Only opening the link is re-checked.
  - The list is a surface of the hub, and DC-05 applies one access rule to every surface.
  - Fix: require the access decision each time the list and the unread count are read, with a scenario (access removed, entry gone) in the ring-fencing test pack.

- **B5. `spec.md` omits the security alert message that F-008 handed to this feature.**
  - F-008 FR-014 and its decision D-Q3 say "F-032 delivers it to the Teams mock": the message to the simulated security channel (SIM §5.2 output). The F-008 plan says the same.
  - The spec never mentions it. FR-019 and Story 7 scenario 2 forbid posting to a channel.
  - F-008 classes the message `security`. SYS-003 allows `general` only, and the handling table sends `security` to the monitoring tool only.
  - Fix: a person decides, as an open question: deliver it (with its class, recipient and mock-only limits), or move it to a named carrier. Add the coverage row for SIM §5.2.

- **B6. `spec.md` FR-031, Story 8 scenario 14 and Q6: the Teams mock leaves out things already assigned to it.**
  - F-043 Q2 (decided by the product owner, 2026-12-01) says each mock's own feature adds its scenario-engine intake. F-043 A-02 names F-032 for Teams, and F-043 Story 3 scenario 4 expects a `teams.meeting` step to leave a meeting with a transcript in the Teams mock.
  - The spec has no intake and leaves meetings and transcripts out, so those scenarios stay "target not present" and no run containing them can pass.
  - The Q6 default also contradicts SYN §8.4, which seeds Teams from content types 5, 6 **and** 28.
  - Fix: add the `teams.meeting` intake with a sample scenario and the seed it needs, or have a person explicitly move both to a named feature. "Release 2" does not by itself undo the F-043 decision.

- **B7. `spec.md` Story 7 scenario 8, FR-008, FR-021 and SC-007: "once" depends on behaviour only the mock has.**
  - The connector holds no state (FR-021, CF-04), yet the same notification passed to it twice must be held once "by the mock".
  - The spec gives no source showing that real Teams removes a repeated send. If it does not, this is a mock-only behaviour (CF-13, SIM-MCK-09), and the test passes while users get duplicates. The risk includes a retry after a timeout that Teams had in fact accepted.
  - Fix: put the once-only duty in the notification job (a record of what was sent per event, recipient and channel). Say what happens when the outcome of a send is unknown. Do not let the mock de-duplicate unless the documented interface does.

- **B8. `spec.md` Story 8 scenario 9 and SC-010: the access-plant test cannot be run.**
  - It asks each user to fetch the plant "by every route the connector offers". The connector offers send, health check and list of operations only (FR-019). There is no read route.
  - The test would therefore pass without checking anything, or the recipient half could never pass.
  - Fix: name the read route on the mock (a recipient-scoped read with the user's mock token, marked as mock-only or copied from the documented interface) and test that.

- **B9. `spec.md` Story 7 scenario 6, Edge Cases and FR-020: F-012's held-aside rule is misstated.**
  - The spec says the job "holds it aside and retries it (F-012 FR-005)".
  - F-012 FR-005 says a held-aside item is kept **until a hub administrator sends it back** or discards it. There is no automatic retry after the limit.
  - As written, an unmutable risk escalation can stay undelivered indefinitely, and a stale reminder can be sent back after the commitment is Done or access has been removed.
  - Fix: state the real behaviour. Decide whether notifications need their own automatic retry (a change to F-012's rule, especially for FS-NOT-04). Require the access and status checks to run again on send-back.

## Worth fixing

- **Reminder timing** (Story 1, FR-002, FR-016). These are not stated, so the tests cannot be exact:
  - the time of day for each step (only the daily summary has one);
  - when the first overdue notice goes (the next day, or a week after the due date);
  - what happens when the due date changes, or a commitment is created inside 7 days or already overdue.

  Add assumed defaults. Key Entities lists the reminder schedule as a setting; FR-016 does not.
- **Escalation contacts** (FR-004, Story 3). The spec does not say where the "named escalation contacts" come from (a setting for ELT and Board, or chosen on the risk), or whether setting the flag again, or moving from ELT to Board, notifies again.
- **Wording setting** (FR-013, FR-016, Story 5 scenario 7). Free-text wording lets an administrator type a name or title, which breaks FR-011 and SC-005. Limit it to approved placeholders with a check on save, and require the change to be audited.
- **Success criteria** (SC-001, SC-002). SC-001 says every entitled recipient gets one notification on each channel, which muting contradicts. SC-002 says "exactly the 4 steps", but the weekly step repeats. FR-007's "every notification within 5 minutes" needs to say how it applies when Teams is down.
- **Seed facts** (Story 8, FR-034, FR-035):
  - `FAULT-SYS-003-DUPLICATE` in `sys-003.json` is also `sensitive`, not only `PLANT-ACCESS-007`.
  - FR-034 says every notification matches a commitment, position, risk or stakeholder. The FS-NOT-06 summary relates to capture items and matches none of these.
  - The number of CON-04 access plants is not stated, so "fails if any is short" has no target for them.
- **Coverage table.** The G2 pack says every cited baseline ID has a row. BRU-08, FS-CAP-06, FS-POS-04, FS-RSK-02, MS-02 and NFR-RF-03 have none. The D12 row cites A-05, which is about Teams, not what the in-hub list holds.
- **SIM §5.16 "post a message"** is said in the coverage table to be left out "with carriers". Story 8 scenario 14 and FR-031 do not list it, and no carrier is named for it, "meeting ended" or chat.
- **Screens** (FR-017, Story 6 scenario 8). NFR-UX-02 (Edge, Chrome, Teams desktop and mobile) is claimed covered with no scenario. NFR-UX-05 (keyboard and visible focus) is missing.
- **New personal data** (in-hub list, channel choices). Add DC-10 (find, correct and export procedure) and DC-11 (capture notice), or say why they do not apply. NFR-SEC-L01 also asks for refused requests to be security-logged (Story 6 scenario 3).
- **Hand-over from later features** (A-01). No requirement says what F-014, F-018 and F-021 to F-023 must hand over when they raise an event (record reference, named recipients, who caused it, event time). F-014 already exists, so say whether this feature wires its owner change to the event.

## Assumed defaults for the approver

| Question | Default applied | Reviewer's note |
|---|---|---|
| Q3 | `general` content only; no titles, names or comments | Restrictive and sound for ordinary records. Does not settle restricted or ring-fenced records (B3) |
| Q4 | Mute per channel and kind; escalation always on; in-hub list always | Sound |
| Q5 | Nothing to users without access; actor told a count; primary owner only; summary at 7:00 am when items wait | Sound |
| Q6 | Teams seed holds content type 28 only | Contradicts SYN §8.4 (B6) |
| A-03 | Consulted users get nothing | Reasonable. FS-COM-02 says consulted users receive notifications, so confirm it knowingly |
| A-06 | Load runs deferred under WVR-PERF-01 | The spec calls the waiver drafted; no entry was found in `governance/decisions/DECISIONS.md` |

## Checked and found sound

- `check_gate.py --baseline` and `--gate G1` pass (waiver WVR-001 noted).
- The four hashes in the G2 pack match the files.
- The FS 6.17 table (events, recipients, channels), the mute rule and the FS 5.4 schedule are restated correctly. FS-NOT-05 is given to F-031.
- The 5-minute, 10-second, HTTP 429, 50% and five-minute start numbers are restated.
- Hub users only, and nothing sent outside, is required and tested (FR-009, Story 5, IT-127).
- Connector modes, refusal of live, the Australia-only check and the missing Teams permission are handled; OI-01 to OI-03 match what the catalogue and register hold.
- No technology choice beyond the baseline's own terms. Business terms are listed with their glossary status.
- Governance flags are each answered. The AI flag "No" is consistent with FR-013. Nothing brings in CRM, media or portal scope.
