# ADR-F037-01: The feeds and portal mocks have their own loopback listeners and copy the SIM paths

**Status**: Proposed (architect, G3). **Date**: 2026-12-08 (revised after plan feedback 1, item B1 and B4). **Feature**: F-037. **Decision**: DEC-F037-01.

## Context

CON-15 and CON-16 need mocks of SIM v1.5 §5.4 and §5.5, with one contract file shared by mock and connector (SIM-MCK-01, SIM-CON-03), the common mock rules (FR-022) and the F-043 engine intake (FR-021).

The first proposal mounted them on F-002's mock-control router. That cannot work (**Observed**): the router accepts only a run's own credential (`mock-control-server.ts` `handleBackendRoute`, `run-manager.ts` `isCredentialAccepted`), so a seeded hub user, a test persona or any issued credential gets 401 before a handler runs. F-002's request log also keeps no persona, path or reply status, and only the latest 100 entries (`request-log.ts`).

## Decision (plan feedback 1, B1 and B4)

- Each mock listens on its own port on 127.0.0.1: feeds 3448, portal 3449 (settings `PUBLIC_FEEDS_MOCK_PORT`, `CONSULTATION_PORTAL_MOCK_PORT`). Paths are the SIM paths with no prefix.
- Each accepts only credentials issued on a run of its seed, found with `MockRunManager.findRunByCredential` as the records mock does, and passes the persona to the handler. The run comes from the token, so no run id is in a path or a setting.
- Each keeps its own per-run request log and status view, and implements the contract's fault behaviour itself.
- The mocks are made in `startSimulationEnvironment` (`mocks/scenario-engine/local-environment.ts`), which registers their state factories and engine intakes on the shared run manager. They listen when a start part or a test asks.
- The readiness-only start parts `mock-SYS-013` and `mock-SYS-023` are replaced by `public-feeds-mock` and `consultation-portal-mock`, which listen, create the run for the service persona (ADR-F037-02) and fail the start if the seed does not load.
- `mock-control-server.ts`, `backend-router.ts` and `request-log.ts` are not changed.

## Consequences

- Two more ports and start parts (CR-F037-04). Reset and fault setting stay on mock-control, per run.
- The listeners are plain HTTP on loopback, as mock-control and the flows mock are, so the connectors accept `http://127.0.0.1:` in simulated mode only (DEC-F037-09). A real source must be `https://`.
- F-008's mocks are untouched.

## Alternatives considered

1. Change the shared router to accept issued credentials: changes F-002 and the behaviour of F-008's three mocks. Not chosen (plan feedback 1).
2. F-002's generic operation route: cannot copy the SIM paths (SIM-MCK-01).
