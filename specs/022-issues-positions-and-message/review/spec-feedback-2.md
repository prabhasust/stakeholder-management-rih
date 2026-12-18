# spec gate feedback #2

Spec gate decision for F-022, pass 2 review, coordinator agent under DLG-001, 8 Dec 2026, 01:45. **Not approved yet.** Apply the items below, then return to this gate.

## Blocking
- **B5, stuck first version.** When the named approver is no longer eligible (role, scope or clearance), the position **owner** may **return the In review version to Draft**, with an audited reason. This is the least destructive way out: no text is lost and the owner already sees it. Then the owner names an eligible approver and submits again. No discard of an In review version. Add a scenario and an answer-key case for a never-approved position, and fix the first Edge Case, Q6 and Q7 to match.

## Worth fixing (all accepted, the more restrictive reading)
- FR-033, FR-020, Story 4 sc. 5: while a version is open (Draft or In review), a user who may not see it may **not** change the position's scope, sensitivity, review date or links; they get the "change in progress" message. If the owner raises the sensitivity during review and the approver becomes ineligible, the B5 return applies; say that this is intended.
- Terms and A-04: use "content" in both (title, type, issue and wording).
- A never-approved position whose only version is Discarded: its card shows **Discarded**, and only its owner and authors find it, under a "Discarded" status filter.
- FR-017 return comment: shown to the owner and authors only, matching Story 3 sc. 6. Remove the approver from that list.
