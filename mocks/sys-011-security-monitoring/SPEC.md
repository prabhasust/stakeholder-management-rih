# Mock service specification (D15) — security monitoring mock (SYS-011)

Copied from `specs/008-audit-labels-security-monitoring/mock-specifications.md` (section 2) and brought in line with the code in this folder. Test code under `mocks/`, mounted on the F-002 loopback server through the backend router, never deployed to a client.

## 1. Identity
| Field | Value |
|---|---|
| Mock name | Security monitoring mock |
| Stands in for (catalogue ID) | `SYS-011` |
| Serves connector | `CON-13` |
| Wave | 1 |
| Version of this mock | 1.0.0 (`mockVersion` on the status page) |
| Version or date of the real interface it copies | SIM 5.2, Integration Simulation Specification v1.5 (`copiesInterface` on the status page). Until the client names its product (SIM Q6) |

## 2. Operations offered
| Operation | Real address and method it copies | Notes |
|---|---|---|
| Receive one event or a batch of 1 to 100 | `POST /siem/events` | Each event is checked against the contract's `SecurityEvent` (exactly the nine fields; the `detail` grammar of `data-model.md` section 3; a detail carrying `reason=` is refused; an `access.denied` event carries `door` and `requestId` together or neither). One refused event refuses the whole call with 400 and nothing is stored. `Idempotency-Key`: a repeated key is accepted and stores nothing new |
| List received events | `GET /siem/events` | Filters `type`, `user`, `from`, `to` (both ends included); `pageSize`; `pageToken`; oldest first. A parameter the contract does not declare is 400 |
| List alerts | `GET /siem/alerts` | Each alert names its rule, the positions of the events that raised it, and its channel message |
| Reset | `POST /siem/reset` | 204; removes events, alerts, keys and received fields |
| Status page | `GET /siem/status` | Mock, version, interface copied, event count, fault mode, latest 50 alerts with channel messages, latest 50 elevations with start and end |
| Received fields | `GET /siem/received-fields` | Every field name received, its class, and whether SYS-011 may receive that class (SIM-MCK-10) |

Contract file (the same one `connectors/security-monitoring` is tested against, and the one this mock loads at start): `specs/008-audit-labels-security-monitoring/contracts/security-monitoring-mock.openapi.yaml`.

Alert rules, one file each in `rules/` (`data-model.md` section 4): `mass_export` (rows above `exportAlertThresholdRows`, default 500, passed to `mountSecurityMonitoringMock`), `repeated_denials` (five denials for one person within ten minutes counted from the first of the five, once per window), `privilege_elevation` (start step only), `admin_restricted_read`, `ai_permission_test_failure`, `flow_failure`, and `access_repair` (added by F-006: an `admin.action` whose detail holds `action=repair_restore` or `action=repair_map_group`, one alert per event). The channel message holds the rule name, the user identifier and the event positions only.

## 3. State and seed
| What it holds | Seeded from | Reset returns it to |
|---|---|---|
| Received events, idempotency keys, alerts, received fields, elevations seen | Nothing: no seed (Synthetic Data Specification 8.3). A run starts empty (seedless run, ADR-002) | Empty |

The state is kept in memory for each run. Fault fixtures `FAULT-SYS-011-DUP` and `FAULT-SYS-011-BAD` are in the pack for the fault tests. The mock sends nothing to any other mock.

## 4. Access copy
| Rule copied | How |
|---|---|
| Only a run-bound mock token is accepted | The mock server refuses any other token with 401 in the contract's problem format, before a route is called |
| Only the hub service persona may send events | `MOCK-TEST-PERSONA` may send; other personas get 403. Any persona may read. This is a copy for early warning, not evidence for an access rule (NFR-INT-11) |

## 5. Fault modes
| Mode | Behaviour |
|---|---|
| Down | Receiving answers 503 |
| Slow | Receiving waits 10 s, then does the work. A caller that timed out cannot tell whether it was stored, so the idempotency key is what makes the retry safe |
| Throttled | Receiving, list events and list alerts answer 429 with `Retry-After: 30` |
| Bad data | Receiving answers 502 with a problem reply of type `bad_data`; nothing is stored |
| Duplicate | The acknowledgement counts each event twice (`accepted` is twice the events sent); each is stored once |

Faults do not act on the list routes in down, slow, bad-data and duplicate modes, and never on status, received fields or reset. Reason: the dispatch test (T046) reads the mock while it is down, to prove nothing arrived. The contract also declares 503 for the list routes; this mock never sends it. **Open question for the person who reviews G5.**

## 6. What this mock leaves out
| Left out | Why it matters | Confirmed in sandbox by |
|---|---|---|
| The real product's event format and alert rules | The client's tool may differ from SIM 5.2 | Not possible: SYS-011 has no sandbox; the client confirms |
| Delivery of the channel message to Teams (F-032, D-Q3) | The message is only text on the alert and the status page | The client |
| Real-time figures, latency, retention | Real ingestion is not instant | The client |
| Whether the real tool supports `Idempotency-Key` | The hub relies on it to avoid a stored duplicate | The client |

## 7. Safety checks
- [ ] Holds synthetic data only (designed so; the tests send only pack-style synthetic events)
- [ ] Accepts mock tokens only; refuses a real token (`tests/integration/mock-conformance.test.ts`)
- [ ] Lives under `mocks/`; no product code imports it; not in any deployable package (dependency-cruiser rule)
- [ ] Starts with the other mocks from one command, with no tenant and no internet (the mount function exists; `npm run start:local` does not mount it yet: T099)
- [ ] Carries the "SIMULATED DATA" marker on anything it returns for display (channel messages begin with it)

Ticks are for a person at G5; none is ticked here.

## 8. Tests
| Test | Result |
|---|---|
| Connector contract tests pass against the mock | `tests/contract/security-monitoring-mock-contract.test.ts`, `tests/contract/security-monitoring-mock-paging.test.ts`; result at G5 |
| Each fault mode behaves as specified | `tests/integration/connector-faults.test.ts`; result at G5 |
| A real-looking token is refused | `tests/integration/mock-conformance.test.ts`; result at G5 |
| Same contract tests give the same result in sandbox | Not applicable: no sandbox for SYS-011 |
