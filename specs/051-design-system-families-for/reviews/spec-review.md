# Independent review: spec gate

Pass: 1

Blocking findings: 0

Relied on: `check_gate.py --baseline` and the G1 check both passed in this session. G2 was not checked (it is the gate under review). The `spec.md` and `clarifications-pending.md` hashes match the G2 pack.

## Blocking
None.

## Worth fixing
- `spec.md` FR-004 and Story 1 sc. 7: "Move to…" and pointer moves are offered across the columns Open, In progress, Overdue and Done, but FS line 527 makes Overdue a display state (past due and not Done), not a status. A move into Overdue, or out of Done, has no meaning the spec defines. Fix: say which columns are valid move targets, or leave the target set to F-021 and test only that the control is offered or hidden by edit right.
- `spec.md` FR-004 and FR-007: the commitment lifecycle in FS line 527 includes Cancelled, but no board column holds it, and FR-007 counts "status is not Done" as overdue, so a cancelled past-due commitment would be pinned as Overdue. Fix: state where Cancelled sits (or that the pack has none) and whether it can be overdue.
- `spec.md` FR-006 and Story 1 sc. 10: "key facts" in the quick-view drawer is undefined, so only the answer key says what to check. Fix: name the facts per record type (for example the FR-001 highlights) or state that the answer key defines them.
- `spec.md` FR-013 and Story 2 sc. 12: it tests "notification text built from" a feed card, but notifications are F-032's. Fix: say what F-051 builds that produces that text (for example a shared text builder), or limit the scenario to card and preview.
- `spec.md` FR-019 and Story 3 sc. 6: FR-019 includes "a board move" in reduced motion; the scenario lists only the Ask pane, drawer and "Show more". Fix: add the board move to sc. 6.
- `spec.md` FR-015: "Go to record" sits in the "This record" group, but record search is F-028's and out of scope. Fix: say what it does in this build, or remove it.
- `spec.md` FR-009 and Q4: BRU-14 (FS line 701) covers assessments and sentiment. The default shows the reminder on every note and interaction, which is wider than the baseline. It is presentation only, but the approver should read it as scope.
- `spec.md` FR-021: "in the F-013 framework" names an implementation location. ADVISORY: acceptable as a dependency reference; the plan could carry it.
- G2 pack section 4 says 13 lines are marked "assumed - pending review". I did not recount it; check it when the pack is next touched.

## Checked and found sound
- Every cited baseline ID has a coverage row with status, FR and scenario; parts left out name the carrying feature.
- Header facts for commitment, issue and risk match design reference "Header facts by record type", in order. Position facts are Q1, assumed.
- Sentiment scale (Positive, Neutral, Negative), board columns, the 7-day reminder and FS-SOC-01 to 06 agree with the functional spec.
- Thresholds (7 and 8 days, 3 s at 95%, 2.5 s, 200 ms, 0.1, 4.5:1, 3:1, 768 and 1200 px) are stated in the requirements that use them.
- Five questions carry defaults marked assumed, with options in `clarifications-pending.md`; 0 `[NEEDS CLARIFICATION]` markers. None contradicts an approved source or weakens a control.
- Integration touchpoint named (SYS-006, CON-08). Governance flags are answered and each yes names its assessment. Nothing is sent outside the organisation, and no role gains a right.
- F-051 ids map to F-050 ids; nothing is added beyond C4, C5, BRU-14 and the test cases.

## Assumed defaults for the approver
| Item | Default |
|---|---|
| Q1 | Position facts: Status, Owner, Issue it belongs to, Next review date |
| Q2 | "Rating" allowed only on a risk |
| Q3 | Notes one level deep |
| Q4 | BRU-14 reminder in the composer, every time |
| Q5 | Board overflow: first page plus "Show all <n> in the table" |
| P-01 | Under 768 px a board or matrix opens as its table twin |
