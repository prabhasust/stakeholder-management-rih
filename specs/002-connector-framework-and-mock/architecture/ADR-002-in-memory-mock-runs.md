# ADR-002 — Isolated In-Memory Mock Runs

- **Status:** Proposed
- **Requirements:** FR-008, FR-011, FR-012
- **Context:** Mocks need repeatable state and reset without persistent storage or real data.
- **Options:**
  - **A — In-memory isolated runs:** Pros: synthetic-only, no persistent residency store, simple reset. Cons: state lost after process end.
  - **B — Repository or platform persistence:** Pros: state survives runs. Cons: introduces storage, residency and lifecycle obligations outside F-002.
- **Decision:** Use option A, as required by D-02 and D-04.
- **Consequences:** Test runners must re-create state when a process restarts.
- **Reversal:** Requires a human-approved scope and residency decision plus a baseline change.
- **Sources:** D-02, D-04, `SIM-PRN-01`, `SIM-MCK-15`.
