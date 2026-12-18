# Independent review: spec gate

Blocking findings: 1

Pass: 4. Followed `E01-spec-review.prompt.md` and the specify list in `prompts/author-self-check.md`. I relied on the G0 and G1 records as in earlier passes. I did not run the G2 check, since G2 is the gate under review. Verdict: **Not ready: 1 blocking, and the fix is mechanical** (regenerate the G2 pack). The spec itself is ready.

## Earlier findings (pass 3 and spec feedback 3)

| Item | Status | Where it is now |
|---|---|---|
| Pass 3: nobody named to wire "set to no" | Fixed | FR-046 and A-01 name F-032 and the access model's change path (F-006). FR-041 and Story 5 scenario 13 add the ring-fencing case |
| Pass 3: reminder "Teams allowed" timing | Fixed | FR-002: the job sets it from SYS-006 step 1 in the same run that sends the reminder. FR-010 and the Key Entities agree |
| Pass 3: race at send time | Correctly left to the plan (feedback 3 says so). Not a spec defect |
| Feedback 3 item 1 (consulted users are recipients) | Fixed | A-03, FR-001, FR-002, the Actors table, Story 1 scenarios 2, 9, 10 and the coverage row FS-COM-02 (now Covered) agree. Clarifications log updated |
| Feedback 3 items 2 and 3 | Fixed | As above |
| Earlier B1 to B10 | Still fixed | The text I compared is unchanged |

## Blocking

- `governance/packs/032-notifications/G2-pack.md`, sections 1, 2 and 5: the pack is stale for the spec as it now stands, and the approver signs from the pack. (a) Section 1 lists SHA-256 values that do not match the files. Spec: pack `2c716c87…`, file `fcc826141a25…`. Checklist: pack `b0bc63f3…`, file `3747aaa828e8…`. Clarifications: pack `7c282996…`, file `885e9a2bf9ba…`. Only `.specify/feature.json` matches (**Observed**, `sha256sum`). (b) The assumed-defaults row "A-03 Consulted users" says "They get nothing", which the spec now contradicts (consulted users are recipients, A-03 and FS-COM-02). An approver confirming that row would confirm the opposite of what the spec says. (c) The header says "revision 3, after spec feedback 2", and section 3 still lists FS-COM-02 as "Covered in part", though the spec says Covered. (d) The scenario count in section 2 ("91 acceptance scenarios") was not re-counted after the new scenarios (Story 1 scenarios 9 and 10, Story 5 scenario 13). Fix: regenerate the pack after the last edit, with the new hashes, the A-03 row replaced by the feedback 3 ruling ("consulted users are recipients under the same rules as informed users"), a feedback 3 entry for FR-046 and the "set to no" wiring, and re-counted totals.

## Worth fixing

- `spec.md` line 5 ("Revised ... after spec feedback 1 and spec feedback 2") and "Sources used" (lines 642 to 644): neither mentions spec feedback 3. Add it to both.
- `spec.md` coverage row "FS-ACC-01 to FS-ACC-05" cites Story 5 scenarios 2, 5, 8, 12 only. Add scenario 13. The row "FS-COM-02" is right.
- `spec.md` Story 1 scenario 9: "has Teams allowed for commitment reminders" mixes the stored decision "Teams allowed" with the user's mute choice. Say "has not muted Teams for commitment reminders, and the stored Teams allowed is yes".
- `spec.md` FR-046 changes F-006's change path, which is an already-built feature's behaviour. The plan must raise the G3 change request and ADR that AGENTS.md requires for a public-interface change. Add one sentence to FR-046 saying the plan lists it. Not blocking, since feedback 3 settles who does it.
- Plan items carried forward (not spec changes, per feedback 3): close the race between the stored-decision check and the Teams call with one decision point, or state the accepted window with a test. Add a test where a consulted user may not open the record.

## Assumed defaults for the approver

| Question | Default applied | Reviewer's note |
|---|---|---|
| Q3 | Teams message holds the kind in words and a link to the in-hub list only | Restrictive and consistent with SYS-003 (`general` only) |
| Q4 | Mute Teams per kind; risk escalation fixed on; in-hub list always | Sound |
| Q5 | Recipients who may not open the record get nothing; the actor is told a count; primary owner only | Sound |
| P-07, P-08 | 9:00 am; first overdue notice the day after the due date, then every 7 days; contacts per level as a setting | Reasonable |
| A-03 | Consulted users are recipients under the informed-user rules | Now follows FS-COM-02. Not a weakening; the pack must say so (see Blocking) |
| Spec feedback 2 and 3 rulings | A stored "yes" never outlives a change to the record; F-032 wires "set to no" in the F-006 change path | Most restrictive choice; DLG-001 decisions, not the product owner's, as the spec labels them |

## Open items a person must settle (not blocking G2)

OI-F032-SVC-TEAMS (the plan gate will not pass while it is open), OI-F032-EMAIL, OI-F032-RESTRICTED, OI-F032-SVC-CAPTURE, OI-F032-SECALERT, OI-F032-R2CARRIERS, OI-01, OI-02, OI-03 and OI-05, each with an owner and a due point.

## Checked and found sound

- No `[NEEDS CLARIFICATION]` marker in `spec.md` (count 0, **Observed**). The only matches in the two other files are text saying there are none.
- Consulted users are treated the same way in A-03, FR-001, FR-002, the Actors table, Story 1 scenarios 2, 9 and 10, and the coverage row. Consulted users get in-hub only for a record they may open, Teams only on a stored "yes", and muting per Q4.
- The "set to no" step has a named owner (FR-010, FR-043, FR-045, FR-046, A-01), and a test case (FR-041, Story 5 scenarios 12 and 13).
- Baseline numbers are restated: 5 minutes, 10-second delay, HTTP 429 with a retry time, 7/1/0 day steps, then weekly.
- Hub users only and nothing sent outside are required and tested. There is no technology choice beyond the baseline's own terms. Governance flags are answered, and the AI flag "No" is consistent with fixed wording.
- The spec has no credential-like values. Test values are named as obvious fakes (FR-037).
- Nothing brings in CRM, media or portal scope. CON-02 stays read-only and no email is built. The only files changed in the working tree are the spec, the checklist, the clarifications log and `review/impact.md`; no human-owned file changed.
