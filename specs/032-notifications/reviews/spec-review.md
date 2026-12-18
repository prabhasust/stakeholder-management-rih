# Independent review: spec gate

Blocking findings: 0

Pass: 3. Followed `E01-spec-review.prompt.md` and the specify list in `prompts/author-self-check.md`. Verdict: **Ready for human decision**. I relied on the G0 and G1 records as in earlier passes. I did not run the G2 check, since G2 is the gate under review.

## Earlier findings

| Finding | Status | Where it is now |
|---|---|---|
| B10 (job cannot apply the "no Teams message" rule to event-driven items) | Fixed | The entry holds "Teams allowed: yes or no", set by the raising request under FR-010 (FR-010, FR-043, Key Entities, Data table, D12 row). A reclassification or ring-fence move sets pending entries to "no". The job is record-blind and sends only on a stored "yes". FR-045 and Story 7 scenario 12 use the stored decision plus the hub-user list on send-back. New scenario: Story 5 scenario 12. Edge Cases updated. |
| SC-007 vs duplicate mode | Fixed | SC-007 says "once per job send", with two logged copies allowed in duplicate mode |
| Story 8 scenario 9 and SC-010 weak | Fixed | Both now require an in-hub entry only for the permitted viewer, and no entry or count for the other seeded user |
| FR-002 "writes nothing" | Fixed | The sentence covers the SYS-006 read only. Reminder entries and the sent record are named as hub store writes |
| FR-007 "every notification" | Fixed | The capture summary is excluded |
| Story 8 scenario 19 and FR-044 transcript class | Fixed | Transcript content is at or below `general`, covered by the FR-035 check |
| A-03 consulted users | Fixed | Stays a Proposal against FS-COM-02, and is named in the G2 pack table (line 66) |

Pass 1 and pass 2 findings B1 to B9 were not changed by this round, as far as I can see, and stay fixed.

## Blocking

None.

## Worth fixing

- **`spec.md` FR-010 and FR-046: nobody is named to wire the "set to no" step.** FR-010 requires the request that reclassifies a record, or moves it into a ring-fenced scope, to set pending entries to "Teams allowed: no". FR-046 lists the hand-over only for raising events (F-014, F-018, F-021, F-022, F-023). The reclassify and scope-move actions belong to other features. If no feature is named, the control is easy to lose in the plan. Fix: add this hook to FR-046 and A-01 (the owning feature, or "wired by F-032 in the access model's change path"), and give the ring-fencing test pack (FR-041) a case that reclassifies a record after the event.
- **Reminder "Teams allowed" timing.** FR-002 sets it from SYS-006 step 1 when the job writes the entry, and FR-010 applies the reclassification rule to "every pending entry". For a reminder, the entry and the send happen in one run, so the window is small. Say so in one sentence, or the plan may build a second path.
- **Race at send time.** FR-043 says the job sends only a stored "yes" "at send time". The check and the Teams call are not one step, so a reclassification can land between them. This is a plan matter (a single decision point, or an accepted window); the plan should state which.

## Assumed defaults for the approver

| Question | Default applied | Reviewer's note |
|---|---|---|
| Q3 | Teams message holds the kind in words and a link to the in-hub list only | Restrictive, and consistent with SYS-003 (`general` only) |
| Q4 | Mute Teams per kind; risk escalation fixed on; in-hub list always | Sound |
| Q5 | Recipients who may not open the record get nothing; the actor is told a count; primary owner only | Sound |
| P-07, P-08 | 9:00 am; first overdue notice the day after the due date, then every 7 days; contacts per level as a setting | Reasonable |
| A-03 | Consulted users get nothing | Proposal against FS-COM-02; confirm knowingly |
| Spec feedback 2 ruling | A stored "yes" never outlives a change to the record; stale items go in-hub only | Most restrictive choice; does not weaken a control |

Rulings (Q1, Q2, Q6, rulings 4 to 8 and the spec feedback 2 ruling) are DLG-001 decisions by the coordinator, not the product owner's. The spec labels them that way.

## Open items a person must settle (not blocking G2)

OI-F032-SVC-TEAMS (the plan gate will not pass while it is open), OI-F032-EMAIL, OI-F032-RESTRICTED, OI-F032-SVC-CAPTURE, OI-F032-SECALERT, OI-F032-R2CARRIERS, OI-01, OI-02, OI-03 and OI-05 each have an owner and a due point.

## Checked and found sound

- No `[NEEDS CLARIFICATION]` marker is left (count 0, **Observed**).
- The SHA-256 values in the G2 pack for `spec.md`, `checklists/requirements.md`, `clarifications-pending.md` and `.specify/feature.json` match the files as they stand (**Observed**, `sha256sum`).
- "Teams allowed" is used the same way in FR-010, FR-043, FR-045, Key Entities, the Data table, the D12 row, Edge Cases, Story 5 scenario 12 and Story 7 scenario 12. The reminder and event-driven paths are each stated, and the job reads no record for event-driven items (MS-18, MS-32).
- The data class of the entry is stated (general-personal), and "Teams allowed" is called a decision, not a record fact.
- Baseline numbers are restated: 5 minutes, 10-second delay, HTTP 429 with a retry time, 7/1/0 day steps, then weekly.
- Hub users only, and nothing sent outside, is required and tested (FR-009, Story 5).
- No technology choice beyond the baseline's own terms. Governance flags are answered; the AI flag "No" is consistent with fixed wording.
- Nothing brings in CRM, media or portal scope; CON-02 stays read-only; no email is built. I found no human-owned file changed by the run in the files I read.
