# ADR-F035-03 — Follows, mentions and noted marks as party-only rows with deterministic ids

- **Status:** proposed (accepted only by the architect at G3; security lead consulted)
- **Requirements driving it:** FR-012 to FR-020, FR-026, FR-031; Q5; SIM-MCK-05 (duplicate)
- **Context:** a follow is private to its follower; a mention to its author and recipient; a noted mark to its noter and
  the item's author (Q5: "every other user sees only their own mark"). Retries and two tabs must give one row (Story 2
  sc. 3, Story 3 sc. 7). F-006 already hides another user's row on owner-only tables (`x-owner-column`, decision step 2;
  mock `columns.ts:137`, **Observed**).
- **Options considered:**
  1. **Party-only rows**: the owner-only rule generalised to `x-party-columns` (the hub-user columns whose holders may
     see a row; scope and clearance still apply), in F-006 and the mock (CR-F035-02 A; RS-26). Ids are UUID v5 of the
     natural key, passed as `callerId` (`port.ts:372-373`). Pros: one rule where every row rule lives; no door can leak
     a mark; idempotent across tabs and restarts. Cons: a change to a merged shared rule (CR).
  2. Owner-only rows, with "Noted by" read by a service identity. Refused: P6.
  3. Rows readable by everyone in scope, filtered by the doors. Cons: any other surface (F-013 generic doors, F-027
     reports, F-028 AI) would see other users' marks unless each remembers to filter (P7).
- **Decision:** option 1. Rows are never deleted: `following` and `noted` are booleans the party updates (the port has
  no delete; `restoreRecord` exists only for interactions and commitments, **Observed**).
- **Consequences:** security — party-only enforced by F-006 and the mock (sandbox: OI-F035-02); data — personal data
  about staff behaviour (D12, `privacy-assessment.md`); cost — none; lock-in — none.
- **Reversal:** keep `x-owner-column` as before (it stays as the one-column case), drop `x-party-columns` and the tables.
- **Sources:** research R-04 to R-06, R-10; constitution 1.6.0 P3, P6, P7.
