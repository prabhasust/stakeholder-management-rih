# ADR-F037-01: The feeds and portal mocks mount on the mock-control router and copy the SIM paths

**Status**: Proposed (architect, G3). **Date**: 2026-12-08. **Feature**: F-037. **Decision**: DEC-F037-01.

## Context

CON-15 and CON-16 need mocks of SIM v1.5 §5.4 (`GET /directory/people`, `GET /policy/items`, `GET /policy/consultations`) and §5.5 (`POST /gov/submissions`, `GET /gov/submissions/{id}`), with one contract file shared by mock and connector (SIM-MCK-01, SIM-CON-03), the F-002 common mock rules (FR-022) and the F-043 engine intake (FR-021). F-002's mock-control server already offers a `BackendRouter` on which F-008 mounted three mocks (`/m365`, `/siem`, `/pam`; **Observed** `mocks/scenario-engine/local-environment.ts`). F-007, F-017 and F-019 built their own servers on ports 3444 to 3447 because they copy Microsoft Graph or Copilot Studio addresses and error bodies.

## Decision

- The feeds mock (`mocks/sys-013-public-feeds/`) registers the router prefixes `/directory` and `/policy`. The portal mock (`mocks/sys-023-consultation-portal/`) registers `/gov`. Paths inside a run are then the SIM paths unchanged.
- Both mount in `startLocalEnvironment` (`mocks/scenario-engine/local-environment.ts`), beside F-008's mocks, on the one run manager; state is per run and rebuilt from the seed after a reset.
- The readiness-only start parts `mock-SYS-013` and `mock-SYS-023` are replaced by `public-feeds-mock` and `consultation-portal-mock`, which create the run for the service persona (ADR-F037-02) and fail the start if the seed does not load (the F-019 pattern, `SEEDS_WITH_THEIR_OWN_PART`).
- The connector's `baseAddress` setting is `http://127.0.0.1:3000/v1/mock-runs/{runId}`.

## Consequences

- No new port, certificate, process or package. The F-002 token check, request log, reset, fault modes and status view apply without new code.
- The mock-control server is plain HTTP on loopback (**Observed**, `sim-local.json`), so the connectors accept `http://127.0.0.1:` in simulated mode only (DEC-F037-09). A real source must be `https://`.
- Three router prefixes are taken. A later mock that wants `/gov` or `/policy` must use another segment.

## Alternatives considered

1. Own loopback ports (the F-007 / F-017 way): more parts and settings with no requirement behind them.
2. F-002's generic operation route: cannot copy the SIM paths (SIM-MCK-01).
