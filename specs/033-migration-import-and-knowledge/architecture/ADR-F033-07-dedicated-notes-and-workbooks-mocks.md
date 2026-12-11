# ADR-F033-07 — Dedicated notes and workbooks mocks copy the Graph slices and replace the generic parts

**Status**: Proposed (architect decides at G3). **Source**: FR-044 to FR-049; SIM §5.16 rows Notes, Workbooks;
SIM-MCK-01 to SIM-MCK-18, SIM-M365-01 to SIM-M365-06; CF-17 to CF-22; ADR-F017-01 and ADR-F017-02 (precedent).

## Context
`sys-005` and `sys-022` are today served by generic readiness-only parts (`scripts/local-system/system-definition.ts`,
**Observed**). The connectors need Graph-shaped mocks applying the access rules from the seed.

## Options considered
1. **Extend the generic seeded mock** — no Graph addresses, paging or errors (SIM-M365-01 fails).
2. **Two dedicated mocks reading the same contract files as the connectors (chosen)**: `mocks/onenote-notes/` (port
   3449) and `mocks/excel-workbooks/` (port 3450), on F-002's `MockRunManager`, fault modes, request log, status view
   and `loadMockSeed`; the generic parts for `sys-005` and `sys-022` are removed so one seed has one serving part.

## Decision
Option 2. Rules ON-01 to ON-06 (notes) and XW-01 to XW-07 (workbooks) are in `mock-specifications/`.

## Consequences
One start command still starts everything (SIM-MCK-14); both contracts are listed in `EXCLUDED_CONTRACTS`.

## Reversal
Restore the generic parts in `system-definition.ts`.
