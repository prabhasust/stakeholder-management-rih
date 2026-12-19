# ADR-F032-05 — A dedicated Teams mock replaces the generic seeded readiness part

- **Status:** proposed (accepted only by the tech lead at G3)
- **Requirements driving it:** FR-030 to FR-032, FR-044; SIM-MCK-01 to SIM-MCK-18; CF-14 to CF-21
- **Context:** **Observed**: `mock-SYS-003` is a generic `seededMock(seed)` part that only checks the seed loads
  (`scripts/local-system/system-definition.ts:593-604`). The connector cannot be built or proved until a mock exists
  (CF-17).
- **Options considered:**
  1. **`mocks/teams/` on 127.0.0.1:3458**, on F-002's mock framework, reading the same contract file as CON-04, with
     rules TM-01 to TM-07 and the `teams.meeting` intake. Pros: one serving part per seed; the F-017 pattern.
  2. Extend the generic seeded mock. Cons: no Graph shapes, no throttling, no recipient rule; fails SIM-M365-01.
- **Decision:** option 1. The generic part is removed so one seed has one serving part (the F-017 precedent,
  ADR-F017-02).
- **Consequences:** CR-F032-08 changes F-013's system definition. Port 3458 is added (**Observed** free on the base and on every open feature branch, 19 Dec 2026). It was first 3455; F-042's warehouse mock took 3455 first, so the Teams mock moved (CR-F032-10). Never deployed.
- **Reversal:** revert; the generic part returns with the revert.
- **Sources:** F-017 ADR-F017-02; SIM v1.5 §5.16.
