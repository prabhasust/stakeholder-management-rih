# Independent review: spec gate

Blocking findings: 0

Pass: 5. Followed `E01-spec-review.prompt.md` and the specify list in `prompts/author-self-check.md`. I relied on the G0 and G1 records as in earlier passes. I did not run the G2 check, since G2 is the gate under review. Verdict: **Ready for human decision.** The one blocking finding of pass 4 (stale G2 pack) is fixed.

## Earlier findings (pass 4 and spec feedback 4)

| Item | Status | Evidence |
|---|---|---|
| Pass 4 blocking (a): pack hashes | Fixed | **Observed** with `sha256sum`: spec `38f05b03…`, checklist `3747aaa8…`, clarifications `885e9a2b…`, `feature.json` `34020a00…`. All four match section 1 of `G2-pack.md` |
| (b): A-03 row said "They get nothing" | Fixed | Pack section 5 now says consulted users are recipients under the informed-user rules (FS-COM-02), with in-hub only for a record they may open, Teams only on a stored "yes", muting per Q4 |
| (c): header revision, FS-COM-02 "Covered in part" | Fixed | Header says revision 4 after spec feedback 3 and the pass 4 review. FS-COM-02 is in the Covered row of section 3 |
| (d): scenario count | Fixed | **Observed**: 94 acceptance scenarios in `spec.md` (grep count), 47 FRs, 5 NFRs, 12 SCs. Pack section 2 says 94, 47, 5, 12 |
| Spec feedback 3 entry in pack | Fixed | Pack section 6 lists the four points (A-03 and FS-COM-02, FR-046, FR-041 and Story 5 scenario 13, FR-002 timing) |
| Worth fixing: spec line 5 and Sources used | Fixed | Line 5 names spec feedback 3. The Sources used table lists `spec-feedback-3.md` (line 644) |
| Worth fixing: FS-ACC row | Fixed | Line 441 cites Story 5 scenarios 2, 5, 8, 12, 13 |
| Worth fixing: Story 1 scenario 9 wording | Fixed | Now "has not muted Teams for commitment reminders, and the stored Teams allowed is yes" |
| Worth fixing: FR-046 change request and ADR | Fixed | FR-046 says the plan lists the G3 change request and the ADR for the F-006 change |
| Earlier B1 to B10 and pass 3 items | Still fixed | The text I compared is unchanged |

## Blocking
None.

## Worth fixing
- `G2-pack.md` section 6 and the header do not mention spec feedback 4 (this mechanical round). Add one line so the approver sees the history is complete. Not blocking: the content the approver signs is correct.
- `G2-pack.md` section 4 says the traceability script and `check_gate.py` were not run in this revision. Run `uv run tools/sdd.py` trace before approval if a person wants script evidence. The coverage claim is **Inferred** only.
- Plan items carried forward from pass 4 (not spec changes): close the race between the stored-decision check and the Teams call with one decision point, or state the accepted window with a test. Add a test where a consulted user may not open the record.

## Assumed defaults for the approver

| Question | Default applied | Reviewer's note |
|---|---|---|
| Q3 | Teams message holds the kind in words and a link to the in-hub list only | Restrictive and consistent with SYS-003 (`general` only) |
| Q4 | Mute Teams per kind; risk escalation fixed on; in-hub list always | Sound |
| Q5 | Recipients who may not open the record get nothing; the actor is told a count; primary owner only | Sound |
| P-07, P-08 | 9:00 am; first overdue notice the day after the due date, then every 7 days; contacts per level as a setting | Reasonable |
| A-03 | Consulted users are recipients under the informed-user rules | Follows FS-COM-02. The pack now says so |
| Spec feedback 2 and 3 rulings | A stored "yes" never outlives a change to the record; F-032 wires "set to no" in the F-006 change path | Most restrictive choice; DLG-001 decisions, not a person's |

## Open items a person must settle (not blocking G2)
OI-F032-SVC-TEAMS (the plan gate will not pass while it is open), OI-F032-EMAIL, OI-F032-RESTRICTED, OI-F032-SVC-CAPTURE, OI-F032-SECALERT, OI-F032-R2CARRIERS, OI-01, OI-02, OI-03 and OI-05, each with an owner and a due point.

## Checked and found sound
- No `[NEEDS CLARIFICATION]` marker in `spec.md` (count 0, **Observed**).
- Consulted users are treated the same way in A-03, FR-001, FR-002, the Actors table, Story 1 scenarios 2, 9 and 10, and the coverage row.
- The "set to no" step has a named owner (FR-010, FR-043, FR-045, FR-046, A-01) and tests (FR-041, Story 5 scenarios 12 and 13).
- Baseline numbers are restated: 5 minutes, 10-second delay, HTTP 429 with a retry time, 7/1/0 day steps, then weekly.
- Hub users only and nothing sent outside are required and tested. No technology choice beyond the baseline's own terms. Governance flags are answered, and the AI flag "No" is consistent with fixed wording.
- No credential-like values in the spec (FR-037). Nothing brings in CRM, media or portal scope. CON-02 stays read-only and no email is built.
- The working tree changes are the G2 pack, the spec and `review/spec-feedback-4.md`. No human-owned file changed.
