# F-043 Cost Model (D13)

**Cost owner**: Product owner. Agents do not decide accounting treatment (P14); finance confirms the classes.

## Summary

| | Pilot (MVP) | Year 1 | Year 3 | Three-year total |
|---|---|---|---|---|
| Build | Unpriced (pair development effort) | Unpriced | Unpriced | Unpriced |
| Run | 0 | 0 | 0 | 0 |
| Total | Unpriced build; run 0 | Unpriced build; run 0 | Unpriced build; run 0 | Unpriced build; run 0 |

**Why run is zero**: everything runs on developer machines and on the GitHub-hosted runner already used by `pipeline/proposed/ci.yml`. No Azure resource, licence, SaaS product, premium connector or AI usage is added. The shared Australian mock host is F-011's and is not used here.

**New licence types**: none. `js-yaml` is MIT-licensed open source and already installed (ADR-001).

## Cost lines

| # | Item | Register ID | Quantity | Unit cost | Monthly | Proposed class | Tag | Core or client |
|---|---|---|---|---|---|---|---|---|
| 1 | Build effort for engine, probe, proxy, pack step and tests | — | Not estimated at plan stage | Blank | Blank | Build (finance decides) | new capability | core |
| 2 | CI minutes for the proposed `simulate-mocks` job | — | Measured at implementation from the job's run time; no figure invented | Within the existing runner allowance; blank | Blank | Run (finance decides) | maintenance | core |
| 3 | `js-yaml` 4.3.2 | ADR-001 | 1 package | 0 (open source) | 0 | — | — | core |

No quantity or unit cost is invented. No line goes to `licence-consumption-register.yaml` because none is a licence or usage charge.

## Options compared

| Option | Three-year cost | Difference | Chosen? |
|---|---|---|---|
| Local test-only processes on existing machines and runner | Run 0 | No hosting | Yes |
| Host the engine with the shared mock hub (F-011) | Hosting cost of F-011's host | Not needed for the local environment; F-011 decides its own host | No |

## Rollback cost

Reverting the merge removes the parts and returns mock-control and the pack to their earlier versions; no data migration, no cloud clean-up.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, amended at plan feedback 1 | `cd55dda472ea` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `package-lock.json` | As on branch | `325c79d6dd71` |
