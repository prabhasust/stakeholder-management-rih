# ADR-F032-01 — Notification rows live in the record store, one row per event and recipient

- **Status:** proposed (accepted only by the architect at G3)
- **Requirements driving it:** FR-008, FR-010, FR-014, FR-042, FR-043, FR-047; D12; P20; NFR-ARC-12
- **Context:** the spec needs a stored notification entry (record reference, recipient, kind, time, who caused it,
  "Teams allowed") that the recipient reads in the hub, that the sending job reads without reading any record, and that
  survives a restart so nothing is sent twice. **Observed**: the only hub store is Dataverse (SYS-006, through CON-08);
  F-012's run history and work items are memory-only (DEC-F012-02); F-035 keeps mentions as party-only SYS-006 rows.
- **Options considered:**
  1. **One `srih_notification` table in SYS-006**, the row being both the in-hub entry and the Teams sent record, plus
     `srih_notificationchoice` for choices. Pros: one home for "Teams allowed" (needed by ADR-F032-03); store row security
     makes the list party-only; inside the store the DSAR procedure already covers; follows F-035. Cons: a listed
     service use of SYS-006 for the job (OI-F032-SVC-OUTBOX); two new tables (CR-F032-01). Cost: Dataverse capacity only.
  2. A store inside the background service. Pros: no SYS-006 service use. Cons: memory-only today; a second home for
     personal data outside the DSAR procedure; a new backend-to-background read path. Risk: notifications lost on restart.
  3. A separate sent-record table beside the entry. Cons: two rows to keep in step for one decision; the race of
     ADR-F032-03 gets two places to lose.
- **Decision:** option 1. The row holds references only (data-model §2); content is worked out from the record as the
  viewer at read time.
- **Consequences:** security: RS-45 to RS-49 in the store; the job identity reads only listed columns of rows it sends.
  Data: two general-personal tables (privacy assessment). Cost: rows = events × recipients, kept for the retention
  setting (LIC-003). Run and support: support sees counts only, through run history. Lock-in: none beyond Dataverse.
- **Reversal:** revert the feature merge with CR-F032-01 (simulated: the mock's tables go with the code; real store: a
  person removes the two tables, which no other table refers to).
- **Sources:** spec (G2, `38f05b030ac2`); constitution 1.6.0 P6, P20; F-035 plan; F-012 plan DEC-F012-02.
