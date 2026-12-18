# Waiver WVR-F020-01 — AI suggestion log writer with one outcome update

- **Rule being waived:** constitution 1.6.0 P6, the words "with create-only rights", for one
  table only: `srih_aisuggestion` (the AI suggestion log), written by the listed service identity
  `ai-suggestion-log-writer` (F-020, ADR-F020-05 option 1, DEC-F020-02).
- **What is allowed:** the writer creates a log row when a proposal is shown, and updates that row
  exactly once, only while its outcome (`action`) is empty: it records the outcome, may set the
  target record, and on dismissal empties the suggested value and its source text. Nothing else.
- **Why the rule cannot be met now:** FR-015 needs a row with no outcome as soon as the proposal
  is shown; FR-016 needs that row to record exactly one outcome later; Q5 needs the value and
  source text removed at dismissal. A create-only writer cannot do this, and a writer acting as the
  user would let a user write a false outcome for their own row (FR-017).
- **Risk and who carries it:** faulty hub code could record a wrong outcome or empty a value. The
  product owner carries it, also holding the security lead role under waiver WVR-001.
- **Compensating controls:**
  - Records rule RS-28b: one update per row, only while `action` is empty; every other update is
    refused (409 `outcome_recorded`). Delete is refused to everyone (RS-28c).
  - The writer is refused to user tokens and to every other table (RS-28a); it never reads a
    business record.
  - Each outcome update is one change set per item, tested by T-LOG-04 to T-LOG-07.
  - The writer may set the target record only to a record created by the same confirm, with a
    test (independent E09 review, 10 Dec).
  - Every refused write by the writer raises a security event (F-008), so misuse is seen before
    F-034 gives the log a screen.
  - Before the writer is first used in sandbox (a precondition, not a reminder), a person runs
    T-SBX-03 and confirms in the real store a server-side control that enforces RS-28b (plug-in
    or column rule) and records it; a person lists the writer in the
    integration catalogue service uses of SYS-006 before G4.
- **Open with this waiver:** a row written once cannot be corrected, and "no delete for anyone"
  must be reconciled with the retention question PA-02 before sandbox.
- **Expiry and exit plan:** 31 March 2027 (with WVR-001), or earlier if the constitution or FS 5.2
  names the single outcome update, or if FR-016 and Q5 change so the log becomes create-only
  (ADR-F020-05 option 3).
- **Approved by:** Prabha Periasamy, product owner, also holding the security lead role under
  waiver WVR-001, 10 December 2026 (decided in chat, about 11:50; drafted by the coordinator agent).

Amended 11 Dec 2026 (product owner): the records rule is RS-28 (parts a to c), not RS-24. The base merge before the F-020 code gate renumbered it because F-025 holds RS-24 on the base. Meaning unchanged.
