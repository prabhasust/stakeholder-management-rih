# ADR-F032-03 — One decision point for "Teams allowed": the store's conditional claim, with the scope change setting "no" in its own transaction

- **Status:** proposed (accepted only by the architect at G3; answers G2 condition 3)
- **Requirements driving it:** FR-010, FR-043, FR-045, FR-046; Story 5 scenarios 12 and 13; DC-05
- **Context:** a record may be reclassified or moved into a ring-fenced scope after a notification is raised and before
  Teams is called. The job is record-blind. The G2 approval asks for a single decision point, or an accepted window
  stated with a test.
- **Options considered:**
  1. **Store-side.** RS-50 sets `teamsAllowed = no` inside the scope-change store action (the only writer of scope and
     sensitivity, RS-13, **Observed**). RS-49 lets the job claim `pending → sending` only while `teamsAllowed` is `yes`,
     by a conditional update. Pros: no gap between the change and the "no"; one decision point; no record read. Cons: a
     change after the claim cannot stop that one call (at most one call, ≤ 30,000 ms, content-free).
  2. Backend-side: the change path writes "no" in a second call after the change. Cons: a gap between two calls; a
     failure between them leaves "yes". The most restrictive option rejects it.
  3. The job re-reads the record before each call. Cons: breaks FR-043 and MS-18.
- **Decision:** option 1. The accepted window is stated in `research.md` R-03 and tested by T-RACE-01.
- **Consequences:** CR-F032-01 (store rules and the scope-change action) and CR-F032-02 (F-006 change path and rights);
  the real store needs the same rules (sandbox hand-off). The security lead accepts the residual window (OI-F032-RACE).
- **Reversal:** revert CR-F032-01 and CR-F032-02 with the feature.
- **Sources:** G2 approval record 2026-12-18; records mock RS-13 (`mocks/record-store/description.ts`).
