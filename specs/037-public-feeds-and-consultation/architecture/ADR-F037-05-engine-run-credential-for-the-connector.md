# ADR-F037-05: The scenario engine gives the connector's service identity a credential on the engine's own run

**Status**: Proposed (architect and security lead, G3). **Date**: 2026-12-08. **Feature**: F-037. **Decision**: DEC-F037-19. **Change request**: CR-F037-06 (additive change to F-043).

## Context

The engine creates its own mock runs, one per system and acting user, and state is per run (**Observed**, `run-controller.ts` `handleFor`). The connector reads with a credential of the start command's run, so it would never see what the engine plays (FR-021, US1-6, US2-4, US3-6).

## Decision (plan feedback 1, B2)

- When the engine makes a run for `SYS-013` or `SYS-023`, it also issues a credential for that system's service persona **on that run**, with `MockRunManager.issueFixedPersonaCredential`.
- `ScenarioRun.connectorAccess()` returns, in process, the list `{ systemId, runId, credential }` of those grants. A caller points the connector's `ServiceCredentialSource` at one of them. For SYS-023 there is one engine run per acting user, so there can be more than one entry.
- The credential is valid for that run only and expires as every mock credential does. It is never written to the run log, the report, an HTTP reply of the engine or any other log.
- No state is shared across runs, so F-043 FR-015 run isolation holds. A reset or end of the run affects only that run.

## Consequences

- Change to `mocks/scenario-engine/run-controller.ts` only; no mock-control operation, contract or route changes.
- A job in another process cannot reach the grant. No such job exists yet. How F-045's job is pointed at an engine run for the showcase is F-045's plan to decide (DEC-F037-20, `review/replanning-items.md`).

## Alternatives considered

1. Mock state shared by system across runs: breaks F-043 FR-015.
2. The engine posts into the start command's run: the engine's clock, faults and reset would then act on a run other callers use.
