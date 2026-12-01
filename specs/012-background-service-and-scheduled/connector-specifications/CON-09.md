# Connector specification (D11) — CON-09 Power Automate

Copied to `connectors/power-automate/SPEC.md` at implement. **Status**: Draft for G3. Not certified; not live.

## 1. Identity
| Field | Value |
|---|---|
| Connector name | Power Automate flow connector |
| Connector ID | `CON-09` |
| Target system | `SYS-007` Power Automate |
| Wave | 1 |
| Mock service | Flows mock, SIM 5.16 — `mock-specifications/flows-mock.md` (D15) |
| Acts as | The service (catalogue `acts_as: service`): flows are started and checked by the background service with no user present (SIM 3.2, D19) |
| Owner | Architect (connector); tech lead (code) |
| Requirement IDs served | FR-009 to FR-013; SIM-RT-04, NFR-INT-03, NFR-AVL-11, NFR-PERF-10, IT-77, IT-110 |
| Live in release | MVP (catalogue); simulated only in this build (manifest decision 2) |
| Approvals for the target | Microsoft 365 / Power Platform baseline (NFR-INT-01; catalogue `status: baseline`) |

## 2. Pattern and port
- Pattern: background service + connector. Matrix rows (IA-01): needs an application-only (service) identity; the target throttles and needs shared back-off.
- Port implemented: `FlowRunner` in `services/background/src/domain/ports/flow-runner.ts` (matched by shape; the connector does not import `services/`).
- Called by: the background service job runner only.

## 3. Operations
| Operation | Direction | Target endpoint (copied; DEC-F012-03) | Sync or async | Idempotent? |
|---|---|---|---|---|
| `startFlow(flowName, clientTrackingId)` | write | `POST …/flows/{flowName}/triggers/{manualTriggerName}/run` | async (202) | Yes, by `x-ms-client-tracking-id`: before re-sending, the connector looks for an existing run with that id |
| `sendTick(flowName)` | write | `POST …/flows/{flowName}/triggers/{recurrenceTriggerName}/run` | async (202) | Yes, as above |
| `getFlowRun(flowName, runName)` | read | `GET …/flows/{flowName}/runs/{runName}` | sync | Yes |
| `listFlowRuns(flowName, cursor)` | read | `GET …/flows/{flowName}/runs` (`nextLink`) | sync | Yes |
| `health()`, `capabilities()` | read | none (local state and circuit) | sync | Yes |

Base path `/providers/Microsoft.ProcessSimple/environments/{environmentName}`, `api-version=2016-11-01`.

**Paging rule**: `listFlowRuns` follows a `nextLink` only when its origin (scheme, host, port) equals the origin of `CON09_BASE_URL`. Any other origin is `bad_data`, no request is made to it, and the bearer credential is never sent to it (threat T-20, TS-22).

## 4. Authentication and permissions
| Identity used | Type | Permission or scope | Register entry |
|---|---|---|---|
| Background service managed identity (sandbox, live) | application | Least permission to run and read the named flows only, granted in the Power Platform environment. **[NEEDS CLARIFICATION: exact Power Platform permission name; architect, DEC-F012-03]** | Not a Microsoft Graph scope; no Graph permission register entry. Power Platform permission recorded here and in the environment set-up run book |
| `MOCK-BACKGROUND-SERVICE-PERSONA` mock token (simulated) | key from a local secret store standing in for the key vault (SIM-MCK-04, CF-05) | `flows:run`, `flows:read` | n/a (mock only) |

## 5. Data
| Canonical field | Data class | Sent to target? | Reason |
|---|---|---|---|
| `flowName`, `triggerName`, `runName` | general | Yes (path) | Identify the flow and run |
| `clientTrackingId` (item idempotency key) | general | Yes (header) | Duplicate protection |
| `requestIdentifier` | general | Yes (`x-ms-client-request-id`) | End-to-end correlation (IA-15, BE-19) |
| Any other field | - | No | Dropped by the data-class filter and logged by name (CF-09); `TriggerRunRequest` declares none |

- Data classes the target may receive (catalogue): `general`.
- Processing location: Australia geography (catalogue). A target recorded elsewhere cannot be built (CF-12).

## 6. Limits and behaviour
| Item | Value | Source |
|---|---|---|
| Rate limit | A setting (target limits). No approved source gives it, so none is invented (DEC-F012-01, decided 2026-12-01). The connector keeps to 50% of it (NFR-PERF-10) by holding back, never by dropping. The real value stays open with the catalogue owner until sandbox mode | Catalogue owner, from current Microsoft documentation |
| Time-out | A setting (target limits); must be below the mock's 10-second slow delay (A-07). Tests use the test-only fixture. The real value stays open with the catalogue owner until sandbox mode | A-07, DEC-F012-01 |
| Retries and back-off | Retry `timeout`, `unavailable`, `throttled` only; exponential back-off with the larger of back-off and `Retry-After`; attempt cap from target limits | IA-09, F-002 `retry.ts` |
| Circuit breaker | Opens on repeated `unavailable`/`timeout`; open period from target limits; items wait | IA-10, F-002 `circuit-breaker.ts` |
| Freshness | Run status is read live; nothing cached | IA-12 |

Simulated tests use `tests/fixtures/con-09-test-limits.json` (test only; never deployed). Without real values the sandbox and live factories refuse to build.

## 7. Errors
| Vendor response | Taxonomy | What the hub does |
|---|---|---|
| 401 | `unauthorised` | No retry; item held aside; alert |
| 403 | `forbidden` | No retry; item held aside; alert |
| 404 | `not_found` | No retry; caller told |
| 409 | `conflict` | No retry; caller told |
| 429 with `Retry-After` | `throttled` | Wait at least the retry time, then retry |
| 408, client time limit | `timeout` | Retry; then held aside |
| 500, 502, 503, 504 with a well-formed error body | `unavailable` | Retry; circuit breaker |
| Any reply whose body does not match the contract, or a `nextLink` whose origin is not `CON09_BASE_URL` | `bad_data` | No retry; item held aside |
| A second run with the same `clientTrackingId` | `duplicate` | Return the existing run; no new run |

## 8. Modes
| Mode | Address (setting) | Data | Available? |
|---|---|---|---|
| simulated | `CON09_BASE_URL=http://127.0.0.1:3007` (flows mock) | synthetic | Yes |
| sandbox | `CON09_BASE_URL` for Evo-Sim; `CON09_ENVIRONMENT_NAME` | synthetic | Run by a person only |
| live | `CON09_BASE_URL` for the client tenant | real | Client environments only, after certification; refused in every simulation environment |

`CON09_MODE` selects the mode; no code outside `connectors/power-automate/index.ts` branches on it.

## 9. Tests
| Test | Simulated | Sandbox |
|---|---|---|
| Contract (parity) | TS-20, TS-21, TS-27, TS-29 | Same files, `CON09_MODE=sandbox`, by a person (TS-26) |
| Fault: down / slow / throttled / bad data / duplicate | TS-22 | Throttling and errors observed where Evo-Sim allows |
| Classification filter | TS-18 | Same |
| No item lost on failure | TS-08, TS-12 | IT-77 sandbox leg |
| One request identifier reaches the target's log | TS-05 | Checked in flow run history by a person |

## 10. What the simulation cannot prove (SIM-PRN-09, CF-16)
Real Power Automate request limits and throttling behaviour; real permission enforcement for the managed identity; whether the real service returns the client tracking identifier on every run; real run timing; real flows' own failures. These are checked in sandbox and before live.

**Interface status**: the copied interface is accepted as the mock's proposed shape for simulated mode (DEC-F012-03, decided 2026-12-01). A person confirms it against the vendor's documentation before sandbox mode (open item OI-02, carried to F-036).

## 11. Operations (run book)
- **Down**: readiness shows `circuit-open` for CON-09; run history `partial` with `itemsWaiting`.
- **Meanwhile**: items wait; nothing is dropped; other jobs run.
- **Replay**: items wait and run in the recovery run; held-aside items are sent back by a hub administrator through `POST /v1/held-aside-items/{itemRef}/send-back`.
- **Discard**: choose a reason category. Optional free text goes to the audit record only; do not put names or business content in it.

## 12. Certification checklist
Ticked by a person before live (NFR-INT-12). All unticked in F-012.

Certified by: ____  Date: ____

## Sources used
| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/D11-connector-specification.md` | 2.7.0 | template |
| `governance/semantics/integration-catalogue.yaml` (SYS-007) | 2.7.0 | `54fc883f1800` |
| `governance/baseline/integration-simulation-spec.md` (3.2, 5.16) | v1.5 | `8c40d051c99b` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
