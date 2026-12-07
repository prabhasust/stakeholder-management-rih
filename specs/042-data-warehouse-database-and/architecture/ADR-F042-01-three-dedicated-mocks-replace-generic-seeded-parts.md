# ADR-F042-01: Three dedicated mocks replace the generic seeded parts for `sys-016`, `sys-025` and `sys-026`

**Status**: Proposed (G3). **Owner**: tech lead. **Date**: 2026-12-08. **Feature**: F-042.

## Context

**Observed** (`scripts/local-system/system-definition.ts`): the started system runs one generic, readiness-only `mock-SYS-0xx` part for each seed without its own part, and `sys-016`, `sys-025` and `sys-026` are among them. A generic part serves F-002's `/operation` route. It cannot offer SIM 5.10 to 5.12: a load with a status and checksum, cursor paging, named queries, or a dataset push with a report status. P10 counts a mock as built only when the one start command serves it.

## Decision

1. Add three new HTTPS loopback mock parts on F-002's `MockRunManager`, using the shared `.local/tls` certificate and TLS 1.2 minimum. Each is started by `npm run start:local` after `outlook-calendar`:
   - `mocks/data-warehouse/` on port 3448;
   - `mocks/reference-database/` on port 3449;
   - `mocks/reporting-tool/` on port 3450.
2. Add the three seed names to `SEEDS_WITH_THEIR_OWN_PART`, so the generic parts for them are removed. One seed then has one serving part (P3).
3. Each mock reads its contract file (`contracts/data-warehouse.openapi.yaml`, `reference-database.openapi.yaml`, `reporting-tool.openapi.yaml`). The connector's contract tests read the same file (SIM-MCK-01, API-03).
4. Each mock reuses F-002's fault modes, request log, run reset, seed loader with the pack-version check, and `rebaseSeedDates`. It uses F-019's `verifyMockToken` for the person's token. None of these is rebuilt.
5. Each mock has `/_srih/status`, which shows what it received in the run with the "SIMULATED DATA" marker, and `/_srih/description`, which gives its version, the interface it copies, its rules and what it leaves out (SIM-MCK-07, SIM-MCK-17).

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Three dedicated mocks (chosen)** | Each can be faulted alone (IT-81 to IT-83 are one per target), with one contract each | Three more parts in the start |
| B. One "wider backends" mock with three route prefixes | One part | One fault mode would hit all three targets, and three seeds would share one process |
| C. Extend F-002's generic `/operation` route | No new part | Cannot copy the SIM interfaces; a load and a push are writes the generic route does not take |

## Consequences

- The started system has three more parts. The five-minute ready budget (SIM-MCK-14) is checked by the start test (T-STR-01).
- The generic part list shrinks by three. `tests/integration/mock-seed-loader.test.ts` still finds every mock seed.
- The infrastructure guard pattern of F-007 (`tests/security/documents-mock-security.test.ts`) is repeated, so no new mock name or port appears in client infrastructure (US4-18).
