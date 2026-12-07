# ADR-F017-02: Dedicated mail and calendar mocks replace the generic seeded mocks for `sys-002` and `sys-021`

**Status**: Proposed (G3). **Owner**: tech lead. **Date**: 2026-12-05. **Feature**: F-017.

## Context

**Observed** (`scripts/local-system/system-definition.ts`): the started system runs one generic `seededMock(seed)` part per `data/synthetic/seeds/sys-*.json`, including `sys-002` and `sys-021`. A generic seeded mock serves F-002's generic operation route; it cannot copy Graph addresses (SIM-M365-01), subscriptions (SIM-M365-03) or the own-mailbox rule per seeded user (SIM-MCK-16). The scenario engine's `mail.send`, `calendar.invite` and `calendar.end` events reach no intake today and are reported "target not present" (F-043 Q2, A-02). P10 counts a mock as built only when the one start command serves it.

## Decision

1. Two new mock parts: `mocks/outlook-mail/` (loopback 3445) and `mocks/outlook-calendar/` (loopback 3446), HTTPS, TLS 1.2 minimum, the shared `.local/tls` certificate, on the shared `MockRunManager`, started by `npm run start:local` after the documents mock.
2. The generic `seededMock` entries for `sys-002` and `sys-021` are removed, so one seed has one serving part (P3: one definition).
3. Each mock registers its scenario-engine intake on `manager.intakeRegistry` (SYS-002 `mail.send`; SYS-021 `calendar.invite`, `calendar.end`).
4. Both mocks use F-002's run manager, fault modes, request log, status view and seed loader (FR-029); nothing of these is rebuilt.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. Two dedicated mocks (chosen)** | Each can be faulted alone (IT-120 mail throttled, IT-126 calendar malformed); one contract each | Two more parts in the start |
| B. One combined Outlook mock | One part | Two seeds and two contracts in one process; one fault mode would hit both |
| C. Extend the generic seeded mock | No new part | Cannot copy Graph (SIM-M365-01) or subscriptions |

## Consequences

- The started system has two more parts; the five-minute ready budget (SIM-MCK-14) is checked by the start test.
- `tests/integration/mock-seed-loader.test.ts` still finds 24 mock seeds; the generic part list shrinks by two.
- The infra guard test pattern (`tests/security/documents-mock-security.test.ts`) is repeated so neither mock name or port appears in client infrastructure (FR-030).
