# ADR-F045-04: Engine-run grants reach the watch read and the receipt reader in process (closes DEC-F037-20)

**Status**: Proposed (architect and security lead, G3). **Date**: 2026-12-18. **Feature**: F-045. **Decision**:
DEC-F045-11. **Change requests**: CR-F045-06 (F-043), CR-F045-08 (F-012).

## Context

F-037 left open how a job in F-045 reads an engine run for the showcase (DEC-F037-20). ADR-F037-05: the engine issues
the connector's persona a credential on its own run and `ScenarioRun.connectorAccess()` returns the grants, in process
only. **Observed**: the engine, the job triggers (`registerHubJobs(sharedJobTriggers, …)`), the background service and
the BFF are started in one process by `scripts/local-system/system-definition.ts`. A `tick` step calls
`jobs.trigger(job, simulatedTime)`; there is no subscription to `policy.publish`.

## Decision

- CR-F045-06: a `tick` step passes the run's `connectorAccess()` grants with the simulated time to the trigger
  callback (`(simulatedTime?, grants?) => void`; additive). CR-F045-08: F-012's runner `start(jobId, trigger?)` carries
  them to `JobRunContext.trigger` (additive, optional).
- `FeedsRunSelector` (`contracts/policy-watch-ports.md` §3) gives the job the engine run's SYS-013 credential for that
  run only; scheduled and hand runs use the started system's run.
- In the started system the receipt reader uses one credential (the started system's portal run): one CON-16 call per
  receipt. Only in a showcase run, while an engine run is active, does it try that credential and then each SYS-023
  grant of the active engine runs, stopping at the first that holds the receipt. These extra tries are counted in their
  own budget (at most 1 + k calls per receipt, k = active engine runs; T-SPEED-04), and the list cap of 10 CON-16 calls
  per request counts every try.
- The showcase scenario for step 14 is a new F-045 scenario file under `tests/scenarios/f045/` (not under `samples/`,
  whose count F-043's `samples.test.ts` fixes): `policy.publish` → `tick policy-watch-read` → user actions.
- Grants are never logged, replied, stored or sent over HTTP.

## Consequences

- Run isolation (F-043 FR-015) holds: each credential reads its own run only.
- Watch items from an engine run are stored in the started system's records store, as any read would be.

## Alternatives considered

1. A mock-control door that hands out grants: a credential over HTTP.
2. Showcase by hand only: FR-017 requires the engine.
