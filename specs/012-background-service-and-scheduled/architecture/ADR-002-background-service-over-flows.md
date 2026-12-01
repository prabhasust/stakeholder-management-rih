# ADR-002 (F-012): Scheduled work runs in the background service; flows only where one exists or the client prefers

**Status**: Proposed (G3) | **Date**: 2026-12-01 | **Owner**: architect

## Context
BE-01: before proposing a service, state which platform feature was considered and why it does not fit. **Source**: D18 @ FS v1.5 places scheduled work in a background service that runs through connectors, with Power Automate used where a flow already exists or the client prefers one. D18 is tagged [Proposed; confirm] for the client at G7 (manifest).

## Decision
New scheduled work is a job in `services/background/`. A Power Automate flow is started, checked and ticked through CON-09 only where one already exists or the client prefers it (FR-009, US4 scenario 10). A feature that wants a new flow instead of a job says why in its plan.

## Platform feature considered
Power Automate scheduled (recurrence) flows. They do not fit as the default because: they cannot run against the mocks with no tenant (SIM-PRN-04, NFR-INT-09); a flow that calls a mock needs the Power Platform custom-connector route, which needs a tenant (SIM-MCK-03, raised at G2 as having no backlog feature); and the same package could not run unchanged in simulated, sandbox and live modes (FR-001).

## Consequences
Custom code is kept small (NFR-MNT-02) by one shared runner and the `Job` interface; business features add jobs, not services. Power Automate capacity is used only for existing or preferred flows.

## Sources used
| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/functional-spec.md` (D18) | v1.5 | `40af607252ed` |
| `governance/standards/backend-service-standard.md` (BE-01) | 2.7.0 | `b96caee32b67` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
