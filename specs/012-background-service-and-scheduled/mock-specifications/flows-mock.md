# Mock service specification (D15) — Flows mock (SYS-007, SIM 5.16)

Copied to `mocks/flows/LIMITS.md` (the "left out" list) at implement. Test code; never deployed to a client (SIM-MCK-18, CF-17).

## Identity
| Field | Value |
|---|---|
| Stands in for | Power Automate (SYS-007), for CON-09 |
| Copies | Power Automate management interface, `api-version=2016-11-01` (`x-copies-real-interface`); confirmation DEC-F012-03 |
| Contract file | `contracts/power-automate/flows.openapi.yaml` (the same file CON-09 reads; SIM-MCK-01) |
| Seed | `data/synthetic/seeds/sys-007.json`, built by script (FR-017) |
| Address | `http://127.0.0.1:${FLOWS_MOCK_PORT}` (default 3007), loopback only |
| Started by | `npm run start:local` with all other mocks (SIM-MCK-14) |

## Behaviour
| Rule | How |
|---|---|
| State | Flow runs per mock run, kept in memory (F-002 `MockRunManager`); a start adds a run; a tick adds a run with the recurrence trigger name |
| Seed and pack version | Refuses to start a mock run from a seed whose `packVersion` differs from the generated pack (SYN-SEED-04) |
| Dates | Seed offsets re-based to the mock's current time when the mock run is created (SYN-SEED-03, SIM-MCK-15) |
| Access | Returns a run only to a persona listed in the item's `permittedViewers` (`mocks/flows/seed-access-check.ts`; SIM-MCK-16). Early warning only (NFR-INT-11) |
| Tokens | Accepts only F-002 run-bound `MOCK-TOKEN-` credentials; any other bearer → 401 in the copied error body (SIM-M365-04) |
| Key vault stand-in | The mock key the connector presents is read by CON-09 from the local secret store, so the credential path is exercised (SIM-MCK-04) |
| Fault modes | F-002 `getFaultBehavior`: down → 503; slow → 10 s delay; throttled → 429 with `Retry-After: 30`; bad data → the malformed fault fixture or a body that does not match the contract; duplicate → the start is applied twice internally, and the second application with the same `x-ms-client-tracking-id` returns the first run. Bodies use the copied error format |
| Request log | Records the caller's `x-ms-client-request-id`, every field name received, data classes and outcome; never values (SIM-MCK-10, SIM-MCK-12) |
| Undeclared fields | Refused with 400 in the copied error format; the field name is logged |
| Reset and status | Through the F-002 mock-control API for the run (SIM-MCK-06, SIM-MCK-07) |
| Change notifications | None: none of the copied operations sends them (SIM-M365-03; DEC-F012-03) |

## Left out (SIM-M365-05)
Flow definition management (create, update, delete, enable, disable); connection references; run actions and inputs/outputs; trigger history; cancel and resubmit; environment and solution management; real run timing; licence-based limits. CON-09 uses none of these.

## Sources used
| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
