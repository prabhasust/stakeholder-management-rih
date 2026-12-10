# spec gate feedback #2

Spec feedback 2 for F-018. Coordinator agent, product owner delegate under DLG-001. 8 Dec 2026, 13:57.

Fix the three blocking findings and the three "Worth fixing" points in `reviews/spec-review.md` pass 2. Each decision below is the most restrictive option. Mark each one "(decided - coordinator under DLG-001, 8 Dec 2026)".

## Blocking

- **N1. Decision: option (b), the restrictive interim.** DLG-001 does not cover a calendar read decision, so CR-F016-06 is not taken up here.
  - Confirming a meeting item keeps the event reference taken from the user's own capture item. Name this as a narrow change to F-016's write door: the source check accepts a `calendar-event` reference only when it comes from the confirming user's own capture item for that meeting. Nothing else changes in F-016's source rules.
  - "View source" stays unavailable for meetings.
  - Mark FS-INT-05 Partial.
  - Add an open item that links DEC-F016-09 and CR-F016-06 for the product owner and security lead.
  - Put the N1 interim in the G2 pack and `impact.md`.
- **N2. Decision: refuse "Add notes" to a user without the column profile.** Give a plain message and add a scenario. A waiting note item whose user later loses the profile stays masked and can only be dismissed.
- **N3. Decision: extend FR-041's rule to all four new record types:** opt-in records, read points, rate records and waiting attachment references.
  - Each gets a scope and sensitivity at creation (DC-01, NFR-SEC-D03) and an owner-only read and write rule.
  - Only the user may write their own opt-in.
  - Add all four to OI-10, the ring-fencing test pack and a refusal scenario.

## Worth fixing (all accepted)

- Reads of items that are restricted or in the ring-fenced scope are logged: inbox, review and count reads (FS-ACC-08, F-016 FR-011).
- Add a scenario that checks the scope and sensitivity set at creation.
- **Decision on duplicates after a user loses a scope or clearance:** the hub never reads or reveals old items the user can no longer read. The same source may then be offered again as a new item. Record this as a known limit.
- Run the "already recorded" check again at confirm. An item opened before a colleague confirmed must not create a second interaction.

Keep the scope otherwise unchanged.
