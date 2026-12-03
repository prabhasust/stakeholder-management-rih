# Mock service specification (D15) — audit and labels mock (SYS-010)

Copied from `specs/008-audit-labels-security-monitoring/mock-specifications.md` (section 1) and brought in line with the code in this folder and with the product owner's decisions at OD-3 (convergence feedback 1, decisions 1 to 7). Test code under `mocks/`, mounted on the F-002 loopback server through the backend router at `/m365`, never deployed to a client.

## 1. Identity
| Field | Value |
|---|---|
| Mock name | Audit and labels mock |
| Stands in for (catalogue ID) | `SYS-010` |
| Serves connector | `CON-12` |
| Wave | 1 |
| Version of this mock | 1.1.0 (`mockVersion` on the status page) |
| Version or date of the real interface it copies | Microsoft Graph v1.0 operations checked at OD-3 on 2026-12-03 (`copiesInterface` on the status page) |

## 2. Operations offered
| Operation | Real address and method it copies | Notes |
|---|---|---|
| Start an audit query | `POST /v1.0/security/auditLog/queries` | Application token only. The query is complete at once (`status` `succeeded`). A body with an undeclared field, or a window that ends before it starts, is 400 |
| Read a query | `GET /v1.0/security/auditLog/queries/{id}` | Application token only |
| Read a query's records | `GET /v1.0/security/auditLog/queries/{id}/records` | Application token only. `$top` 1 to 100; `@odata.nextLink` is an absolute address on this mock; a `$skiptoken` the mock did not issue is 400. Oldest first. Only records inside the window and visible to the run's persona |
| Apply a sensitivity label | `POST /v1.0/drives/{d}/items/{i}/assignSensitivityLabel` | Delegated token only. Answers 202 and applies the label at once. Metered: every call past the token check is counted (`labelAssignCalls` on the status page). `justificationText` is required to lower a label (400 without); a label id not on the configured list is 400 |
| Read a document's sensitivity label | `POST …/extractSensitivityLabels` | Delegated token only |
| Read or apply a retention label | `GET` and `PATCH …/retentionLabel` | Delegated token only. A name on the configured list is applied. The record-declaring label of the simulated tenant is 403 and changes nothing (decision 5). Any other name is 400 |
| Configured label lists | `GET /settings/labels` (mock-only, copies nothing) | The sensitivity label list and the retention label list are settings, not a Graph read (decisions 2 and 6); the mock serves the same configured lists |
| Status page | `GET /status` (mock-only) | Mock, version, interface copied, pack version of the seed, audit record count, label changes, `labelAssignCalls` (the metered count) and `monthlyLabelCallCap` (the setting; the connector enforces it, the mock reports it) |
| Received fields | `GET /received-fields` (mock-only) | Every field name received, its class, and whether SYS-010 may receive that class (SIM-MCK-10) |

The token kind is the mock-only header `x-mock-token-kind`: `application` on the audit routes and `delegated` on the label routes. The wrong kind, or none, is 403 in the Graph error body. A real token carries its own kind; a mock token cannot, so the call states it. There is no Graph operation that lists labels: the beta Graph route is not used.

Contract file (the one `connectors/audit-labels` is tested against, and the one this mock loads at start): `specs/008-audit-labels-security-monitoring/contracts/audit-labels-mock.openapi.yaml`.

## 3. State and seed
| What it holds | Seeded from | Reset returns it to |
|---|---|---|
| Audit records | The `audit-event` items of `data/synthetic/seeds/sys-010.json`, the routed seed (no fixed count: it follows the pack's documents) | The seed |
| Labels on each document | The `document-labels` items of the same seed | The seed |
| The configured label lists and the monthly cap | `infra/profiles/proposed/label-settings.simulation.json` (placeholders; a person fills the real lists) | The same file |
| The metered call count | Starts at zero | Zero |
| 2 fault fixtures | `FAULT-SYS-010-DUPLICATE` and `FAULT-SYS-010-MALFORMED` | Served only in duplicate and bad-data modes |

The seed's pack version must equal the current pack version or the run refuses to start (SYN-SEED-04). Dates are whole-minute offsets from T and are re-based when the run's first request arrives (SYN-SEED-03). The state is kept in memory for each run. The mock sends nothing to any other mock, the monitoring mock included.

## 4. Access copy
| Rule copied | How |
|---|---|
| Only a run-bound mock token is accepted | The mock server refuses any other token with 401, answered in the Graph error body, before a route is called |
| An audit record goes only to a persona named in its `permittedViewers` | Other records are left out of the page (SIM-MCK-16). The access plant is seen by the one mock persona it names |
| A document's labels are read and changed only by a persona named in its `permittedViewers` | Any other persona gets 404, the same as for a document the mock does not hold (D-LBL). The run's persona stands for the signed-in user on a label call |
| Application and delegated tokens are not interchangeable | 403 for the wrong kind on any Graph route |

This is a copy for early warning, not evidence for an access rule (NFR-INT-11).

## 5. Fault modes
| Mode | Behaviour |
|---|---|
| Down | Every Graph route answers 503 in the Graph error body |
| Slow | Every Graph route waits 10 s, then does the work, so a caller that timed out cannot tell whether a label was applied |
| Throttled | Every Graph route answers 429 with `Retry-After: 30` in the Graph error body |
| Bad data | The records route holds one malformed record (the malformed fixture); the other routes answer as normal |
| Duplicate | The records route repeats one record (the duplicate fixture is the same record) |

Faults never act on the status page, the received fields, the configured lists or a reset.

## 6. What this mock leaves out
Leaves out (SIM-M365-05):

| Left out | Why it matters | Confirmed in sandbox by |
|---|---|---|
| Real audit latency, completeness and the daily and concurrent query limits | A real query runs in the background and may lag | The person who runs TS-SBX-01 |
| The asynchronous finish of `assignSensitivityLabel` | The mock applies the label at once; Microsoft finishes it later | The same person |
| Metering and billing | The mock only counts the calls; it charges nothing and checks no Azure subscription link | The same person, with the cost owner |
| Microsoft's validation of this protected API, and labels that cannot be set by an application | The mock applies any listed label | The same person |
| Encryption or protection by a label | The label is a text value here | The same person |
| User principal names, real tenant residency, change notifications | The records name a directory identifier only | The same person |
| The real token: its kind and the user it carries | A mock token cannot hold them; the persona of the run stands for the user | The same person |
| Record management: a real label that declares a record needs a permission the hub never holds | The mock has one such label and answers 403 | Records staff, in Purview |

## 7. Safety checks
- [ ] Holds synthetic data only (the seed and the settings are placeholders)
- [ ] Accepts mock tokens only; refuses a real token (`tests/integration/mock-conformance.test.ts`, `tests/security/f008-security.test.ts`)
- [ ] Lives under `mocks/`; no product code imports it (dependency-cruiser rule)
- [ ] Starts with the other mocks from one command, with no tenant and no internet (`tests/integration/local-start-f008.test.ts`)
- [ ] Carries the "SIMULATED DATA" marker on anything it returns for display (the seed items carry it)

Ticks are for a person at G5; none is ticked here.

## 8. Tests
| Test | Result |
|---|---|
| Connector contract tests pass against the mock | `tests/contract/audit-labels-mock-contract.test.ts`, `tests/integration/audit-labels.test.ts`; result at G5 |
| Each fault mode behaves as specified | `tests/integration/connector-faults.test.ts`; result at G5 |
| A real-looking token is refused | `tests/integration/mock-conformance.test.ts`; result at G5 |
| Same contract tests give the same result in sandbox | Run by a person (TS-SBX-01); result at G6 |
