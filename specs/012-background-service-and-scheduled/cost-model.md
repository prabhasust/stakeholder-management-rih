# Cost model (D13): Background Service and Scheduled Work (F-012)

**Status**: Draft. **Cost owner**: product owner (budget), with the architect for run quantities. Finance confirms the build-or-run class; the agent invents no price and decides no accounting treatment (P14).

## Build

| Line | Class (proposed) | Quantity basis | Price |
|---|---|---|---|
| Background service, CON-09, flows mock, seed extension, tests | Build: feature development | Pair effort for the tasks at G4 | Not priced by the agent |
| Architect time for DEC-F012-01 and DEC-F012-03 (vendor documentation) | Build: design | One review | Not priced |

## Run

| Line | Class (proposed) | F-012 amount | Later amount (who decides) |
|---|---|---|---|
| Cloud hosting of the background service | Run: platform | **0** — F-012 deploys nothing; it runs on developer machines and the existing CI runner | Compute size and region at F-011 |
| Durable adapters (DEC-F012-02; recommended Service Bus and Azure Monitor) | Run: platform | **0** — in-memory only in F-012 | Quantities at F-011 G3 |
| Power Automate request capacity (CON-09) | Run: licence reuse | **0** — simulated only | Client's existing Power Platform licence; usage capped at 50% of the limit (NFR-PERF-10). New licence type: none proposed |
| CI minutes | Run: delivery | Within the existing F-001 pipeline; the new tests add minutes, measured at G5 | Tech lead |
| AI usage | n/a | **0** — no AI behaviour | - |

## Three-year view

Three-year total for F-012 itself: **0 cloud or licence cost**, because nothing is deployed and no licence is added. Three-year hosting and capacity costs belong to F-011 (hosting) and to each feature that adds a business job; this model gives them the quantity bases above. Licence register (`governance/standards/licence-consumption-register.yaml`): no new entry.

## Rollback cost
Reverting the merge commit and rerunning `npm run generate`: no cloud or data cost.

## Sources used
| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/spec.md` | G2-approved | `c5c7fc6d6cfa` |
| `.specify/memory/constitution.md` (P14) | 1.1.0 | `9d434b4e4a81` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
