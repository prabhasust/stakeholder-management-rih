# ADR-F032-04 — Event-driven notifications are written by the causing request, in the same all-or-nothing change as the event

- **Status:** proposed (accepted only by the architect at G3)
- **Requirements driving it:** FR-003 to FR-005, FR-008 to FR-010, FR-043, FR-046
- **Context:** **Observed**: F-023 writes an escalation event row in the escalating user's change set
  (`services/bff/src/risks/escalation.ts`); F-022 records position steps only as access-log entries made by the store
  action `changePositionState`; F-014 writes activity entries in the owner-change change set
  (`services/bff/src/api/register-owner-doors.ts`). FR-043 forbids the job from reading records.
- **Options considered:**
  1. **Each owning door (or store action) adds the rows built by `notificationRowsFor` to its own change**, as the
     signed-in user. Pros: never an event without its rows; access decided as the causing user (FR-010); the job reads
     rows only. Cons: three change requests on merged features (CR-F032-04 to CR-F032-06).
  2. A job reads F-023 event rows and F-022 access-log entries with a service identity. Cons: breaks FR-043 and MS-18;
     needs F-023's T-22 check; reads business records.
  3. Write the rows in a second call after the change. Cons: a failure between the calls loses a notification
     (NFR-INT-03).
- **Decision:** option 1. The section "What F-032 must do" of F-023's escalation-event contract is answered by this
  design, recorded in CR-F032-05.
- **Consequences:** each owning change carries one more row per recipient (≤ 50 for an escalation, F-023's limit). A
  user who could call the store directly could make an event without rows: the same posture as F-023's T-22, recorded in
  the threat model.
- **Reversal:** revert the feature; the owning doors return to their merged behaviour.
- **Sources:** F-023 `contracts/escalation-event.md`; F-022 `data-model.md` §1.7; the code paths above (Observed).
