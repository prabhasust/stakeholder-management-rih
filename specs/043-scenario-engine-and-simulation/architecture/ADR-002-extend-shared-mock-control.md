# ADR-002: Extend the shared mock-control API to version 1.1.0

**Status**: Approved by the product owner (tech lead role) on 2026-12-01 at plan feedback 1; change request CR-F043-02 raised in `../change-requests.md`; in force when G3 is approved (public interface change, IA-14) | **Date**: 2026-12-01 | **Feature**: F-043 | **Decision ID in plan**: PD-12

## Context

The scenario engine must set simulated time on every mock in a run (FR-005, SIM-RT-08), deliver events to each target mock (FR-011), log one request identifier end to end (FR-012, SIM-MCK-12) and mark engine-played items where the hub cannot see the mark (FR-016). **Observed** in `mocks/shared/mock-control-server.ts` (F-002, contract 1.0.0): the control interface offers create, reset, fault, status and operation only; `recordRequest` always generates its own UUID; log entries have no origin. Spec assumption A-01 says F-043 builds no second mock framework, and Clarification Q2 says each target mock's feature adds its own intake.

## Decision

Add to the shared mock-control server, additively, as version 1.1.0 described in `specs/043-scenario-engine-and-simulation/contracts/mock-control-extensions.openapi.yaml`:

1. `PUT /v1/mock-runs/{runId}/clock` — simulated time and rate per run.
2. `POST /v1/mock-runs/{runId}/engine-events` — one intake endpoint; dispatches to the handler registered in `mocks/shared/engine-intake-registry.ts` for (system, event type); `501 not_supported` when none is registered.
3. `GET /v1/mock-runs/{runId}/engine-events` — control view of engine-played items, pack identifiers only.
4. Optional `x-request-id` header on every control operation, used as the logged request identifier.
5. `origin` (`scenario-engine`, `control`, `hub`) on every request-log entry.
6. Reset also clears the clock and calls each registered intake handler's reset.

Intake and clock ignore the run's fault mode: a fault affects the hub's calls, not control (FR-007). F-002's contract file is not edited; `contract-loader.ts` is extended to load the extension and check its version.

## Consequences

- Every later mock feature registers its intake in one known place and gets the clock for free.
- The 1.0.0 operations keep their request and response shapes; `MockRunStatus` gains two optional properties (`simulatedClock`, `origin` on log entries), which clients that validate strictly against 1.0.0 must accept. Today the only such client is F-002's own contract test, which F-043's tasks update.
- Rollback: revert the change; no stored data exists (runs are in memory).

## Alternatives considered

| Option | Why not chosen |
|---|---|
| A control endpoint designed by each mock feature | Many shapes for one job; the engine would need per-mock code |
| A separate "engine gateway" service in front of the mocks | A second framework (against A-01) and one more process |
| Fake the process clock | Two scenario runs could not hold different times (breaks FR-015) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml` | 1.0.0 | `1f87cc543ed0` |
| `mocks/shared/mock-control-server.ts` | As merged (F-002) | `b97b249ead10` |
| `mocks/shared/run-manager.ts` | As merged (F-002) | `25551696a7ad` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, amended at plan feedback 1 | `cd55dda472ea` |
