# ADR-F035-02 — Activity entries: an append-only table written in the same change set as the change

- **Status:** proposed (accepted only by the architect at G3; the security lead is consulted on the writer, DEC-F035-05)
- **Requirements driving it:** FR-003, FR-004, FR-009, FR-010, FR-026, FR-028; spec A-02 and Key Entities ("Feed item":
  kept or worked out, for the plan); G2 note 3
- **Context:** the feed must say who changed what, naming fields, owners, statuses and organisations (FR-003). **Observed**
  (research R-01): the store history a user may read gives no field names or values; seeded rows have no history and the
  same `createdOn`/`modifiedOn`; no business table has `createdBy`. Only commitments have a field-level history
  (`commitment-history`, F-021).
- **Options considered:**
  1. **New table `activity`, one row per FR-003 change, written as the signed-in user in the change set of the change**
     (CR-F035-03), append-only (RS-25; F-006 refuses edit and delete). Commitment changes reuse `commitment-history`;
     "overdue" is worked out. Pros: all or nothing with the change; P6 (business records as the user); testable from
     the pack; one definition per change. Cons: a schema change; every writing door adds one write; a user with direct
     store access could create a forged entry (hub doors are the only writer the hub offers; the actor is set from the
     token, not the body).
  2. Same table, written by a **listed create-only service identity** after the change (P6's pattern for audit events).
     Pros: a user cannot create or suppress an entry even with direct store access. Cons: outside the change set (a lost
     entry after a saved change needs a hold-and-retry path like AM-14); a new right on a service identity.
  3. **Read the store audit** with the audit call context. Refused: P6 (business data read with broader access);
     unavailable outside simulated mode.
  4. **Work out changes from record fields** (`createdOn`, `modifiedOn`, `status`, `removal`). Cons: loses who and which
     fields and every earlier change; seeded dates are all the simulation start, so nothing is testable.
- **Decision:** option 1, with option 2 as the named fallback if the security lead requires a writer users cannot imitate
  (DEC-F035-05, before G4).
- **Consequences:** security — entries are scoped by `child-of` their record and read as the user; no value of a
  `sensitive` or `opinion` field is stored (data-model §1.1); data — a fourth new table in SYS-006 (DEC-F035-05 asks the
  product owner to confirm it under FS 6.20 with G2 note 3's reading); cost — Dataverse rows only, in the client's
  capacity; run — one extra write per change; lock-in — none.
- **Reversal:** remove the write from the five doors (CR-F035-03 reverted) and the read doors; the rows stay as inert
  history. Cost: low.
- **Sources:** research R-01 to R-03, R-12 to R-14; constitution 1.6.0 P6, P20; F-021 `data-model.md` (`cfce3d19a34b`).
