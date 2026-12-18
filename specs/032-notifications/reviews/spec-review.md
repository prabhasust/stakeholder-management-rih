# Independent review: spec gate

Blocking findings: 1

Pass: 2. Followed `E01-spec-review.prompt.md`. Verdict: **Not ready** until B10 is fixed (one short change). I relied on `check_gate.py` passing for G0 and G1 as recorded in pass 1. I did not run the G2 check, since G2 is the gate under review.

## Earlier findings (pass 1)

| Finding | Status | Where it is now |
|---|---|---|
| B1 email | Fixed | FR-040 "not built"; OI-F032-EMAIL; coverage rows "covered in part (no email)" for FS-NOT-01, FS-NOT-04, FS-RSK-03, IT-12 and IT-14; Story 1 scenario 6 and Story 3 scenario 3 removed |
| B2 identity | Fixed, with one gap (see B10) | FR-002 quotes the SYS-006 catalogue entry, which matches `integration-catalogue.yaml` line 142 word for word; FR-006; FR-043; OI-F032-SVC-TEAMS and OI-F032-SVC-CAPTURE |
| B3 restricted records | Fixed | FR-010, FR-011, Story 3 scenario 5, Story 5 scenarios 3 and 9, OI-F032-RESTRICTED, A-07 |
| B4 in-hub list access | Fixed | FR-010, FR-014, Story 5 scenario 8, Story 6 scenario 1, FR-041, SC-004 |
| B5 security alert | Fixed | SIM §5.2 coverage row; FR-019; OI-F032-SECALERT |
| B6 Teams mock | Fixed | FR-044, Story 8 scenario 19, FR-033, types 5, 6 and 28, P-09 |
| B7 once only | Fixed | FR-042, FR-008, Story 7 scenarios 8 and 11, Story 8 scenario 20 |
| B8 plant test | Fixed | Story 8 scenario 9 uses the request log, and no read route is added |
| B9 held aside | Fixed | FR-045, Story 7 scenarios 6 and 12, Edge Cases; matches F-012 FR-005 as read in `specs/012-…/spec.md` |
| All "worth fixing" items | Fixed | Reminder timing (P-07), escalation contacts (P-08), wording check and audit (FR-013), SC-001 and SC-002, seed facts (`sys-003.json` has two `sensitive` items and one plant, as stated), coverage rows (BRU-08, FS-CAP-06, FS-POS-04, FS-RSK-02, MS-02, NFR-RF-03, D12), carriers (OI-F032-R2CARRIERS), NFR-UX-02 and NFR-UX-05 scenarios, DC-10, DC-11 and the security log (FR-047), hand-over (FR-046), A-03 as a Proposal, A-06 citing WVR-PERF-01 |

## Blocking

- **B10. `spec.md` FR-043, FR-010 and FR-045 (new, from the fix for B2): the job cannot apply the "no Teams message" rule to event-driven notifications.**
  - FR-043 says the stored notification entry holds only the record reference, recipient, kind, time and who caused it, and that the job "reads only those entries, never the records".
  - FR-010 says a restricted or ring-fenced record gets an in-hub entry only and never a Teams message. FR-045 and Story 7 scenario 12 say the access and status checks run again on send-back.
  - For reminders the job has sensitivity and scope from SYS-006 step 1, so it can decide. For position, risk and owner-change events it has neither. As written, it either sends a Teams ping for a restricted risk escalation (breaking FR-010 and the handling table), or reads the record (breaking FR-043 and MS-18). Reclassification between raising and sending has the same problem.
  - Fix: have the request that raises the event store one more item in the entry, "Teams allowed: yes or no". This is a decision, not a record fact. Make it from the causing user's request under FR-010, and say what the send-back check uses for event-driven items (the stored decision, plus the hub-user list). Update the Notification entry row in Key Entities and the Data table to match.

## Worth fixing

- **SC-007 contradicts Story 8 scenario 20.** SC-007 says 100% of sends "appear once in the Teams mock's request log or return the shared error". In duplicate mode the mock holds two copies by design, so the test can't pass. Say "once per job send; in duplicate mode the mock may log two, and the job's sent record shows one send."
- **Story 8 scenario 9 and SC-010 are weak.** Under Ruling 2 no message holds any record fact, so "no plant value in any message" passes whatever the access rules are. Add that the plant's record produces an in-hub entry only for its permitted viewer, and none for the other seeded user, since the list is where access is enforced.
- **FR-002 says the job "writes nothing", but it writes in-hub entries and the sent record.** Say the sentence covers the SYS-006 read only, and name where reminder entries are stored.
- **FR-007 says "every notification" within 5 minutes.** The capture summary (FR-006) is worked out when the user opens the hub and has no event time. Exclude it.
- **Story 8 scenario 19 and FR-044.** Say the transcript content in the meeting is at or below `general`, so that scenario 10's check covers it.
- **Consulted users (A-03).** The spec marks it a Proposal for the approver. Pack and sign-off should list it knowingly: FS-COM-02 says consulted users receive notifications.

## Assumed defaults for the approver

| Question | Default applied | Reviewer's note |
|---|---|---|
| Q3 | Teams message holds the kind in words and a link to the in-hub list; nothing else | Restrictive and consistent with SYS-003 (`general` only). Records that are restricted or ring-fenced get in-hub only (OI-F032-RESTRICTED) |
| Q4 | Mute Teams per kind; risk escalation fixed on; in-hub list always | Sound |
| Q5 | Recipients who may not open the record get nothing; the actor is told a count; primary owner only | Sound |
| P-07, P-08 | 9:00 am, first overdue notice the day after the due date, then every 7 days; contacts per level as a setting | Reasonable. The person confirms by approving |
| A-03 | Consulted users get nothing | Proposal against FS-COM-02; confirm knowingly |

Coordinator rulings (Q1, Q2, Q6, and rulings 4 to 8) are DLG-001 decisions, not the product owner's. The spec labels them that way.

## Open items a person must settle (not blocking G2)

OI-F032-SVC-TEAMS (the plan gate will not pass while it is open), OI-F032-EMAIL, OI-F032-RESTRICTED, OI-F032-SVC-CAPTURE, OI-F032-SECALERT, OI-F032-R2CARRIERS, OI-01, OI-02, OI-03 and OI-05 each have an owner and a due point.

## Checked and found sound

- No `[NEEDS CLARIFICATION]` marker is left (count 0).
- The G2 pack hashes for `spec.md`, `checklists/requirements.md`, `clarifications-pending.md` and `.specify/feature.json` match the files as they stand (**Observed**).
- The SYS-006 quote in FR-002 and the Actors table matches the catalogue. The `sys-003.json` facts (3 items, two `sensitive`, one plant naming `MOCK-TEST-PERSONA`, pack 2.31.0) match the file.
- The numbers from the baseline are restated: 5 minutes, 10-second delay, HTTP 429 with a retry time, 7/1/0 day steps, then weekly.
- Hub users only, and nothing sent outside, is required and tested (FR-009, Story 5).
- No technology choice beyond the baseline's own terms. Governance flags are answered. The AI flag "No" is consistent with fixed wording and a mock the hub never reads.
- Nothing brings in CRM, media or portal scope. CON-02 stays read-only. I found no human-owned file changed by the run in the files I read.
