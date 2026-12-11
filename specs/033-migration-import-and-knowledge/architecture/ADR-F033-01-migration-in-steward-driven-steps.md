# ADR-F033-01 — Migration runs in steward-driven steps, as the steward

**Status**: Proposed (architect decides at G3). **Source**: FR-001 to FR-016; FS workflow 8.7; NFR-INT-03; IA-07,
IA-08; constitution P6, P11.

## Context
An import stages, checks and loads hundreds to thousands of rows. Writing people, organisations and interactions
are business-record writes, which P6 requires to be made as the signed-in user. The records service may fail part
way (edge case "half loaded").

## Options considered
1. **Background job (F-012)**: no user present, so a service identity with create rights on business tables — a P6
   breach and a new privileged identity. Rejected.
2. **One long request per stage**: a pilot extract runs past request time limits; a failure leaves no resumable
   point. Rejected.
3. **Bounded steps the web app repeats, as the steward (chosen)**: stage one file per request (≤ 1,000 CSV rows or ≤ 2,000 workbook rows, DEC-F033-06); check
   ≤ 50 rows and load ≤ 25 rows per call; state on each row.

## Decision
Option 3. Doors `startMigrationBatch`, `checkMigrationBatch`, `loadMigrationBatch` (contract). Each row is one
change set as the steward. A repeated or interrupted step does only what is not done.

## Consequences
- No service identity; every write is the steward's and in their scopes (FR-008, FR-010).
- The steward keeps the page open while steps run (progress shown); closing it pauses, re-opening resumes.
- Step sizes are Proposals (DEC-F033-06), tuned at F-036 with pilot volumes.

## Reversal
Steps are idempotent by row state; moving to another runner later changes only the caller.
