# Connector specification (D11) — CON-13 Security monitoring

Copied from `specs/008-audit-labels-security-monitoring/connector-specifications.md` (CON-13) and brought in line with the code in this folder. Values marked **Proposal** are placeholders until the client names its product (SIM section 16 Q6). The certification checklist (section 12) is empty on purpose: a person ticks it before any live setting.

## 1. Identity
| Field | Value |
|---|---|
| Connector name | Security monitoring |
| Connector ID | `CON-13` |
| Target system | `SYS-011` Security monitoring tool |
| Wave / release | 1 / F |
| Mock service | `mocks/sys-011-security-monitoring` (see its `SPEC.md`) |
| Acts as | The service, with a key held in the key vault (simulated: a mock token) |
| Owner | Connector engineer |
| Requirement IDs | FR-009 to FR-012, FR-016, FR-022 to FR-027; NFR-SEC-L01, NFR-SEC-L02 |
| Approvals for the target | The client's cyber security team names the product and feed method (SIM Q6, NFR N5) |

## 2. Pattern and port
- Pattern: background job + connector (IA-01 rows 1 and 6).
- Port: `SecurityMonitoringPort.sendEvents(batch, idempotencyKey)`, in `packages/security-domain/src/ports/`. The connector adds an optional third argument, the request identifier to send.
- Also offers `health()`, `capabilities()` and `diagnostics()`.
- Called by: the `dispatch-security-events` job only (`services/background/src/jobs/dispatch-security-events.ts`).

## 3. Operations
| Operation | Direction | Target endpoint | Sync or async | Idempotent? |
|---|---|---|---|---|
| Send events (1 to 100) | write | `POST /siem/events` (SIM 5.2) until the product is named. The address setting is the base; the connector adds `/siem/events` | async from the outbox | Yes: one `Idempotency-Key` for each batch, the same on a retry (`idempotencyKeyForBatch`) |

## 4. Authentication and permissions
| Identity used | Type | Permission | Register entry |
|---|---|---|---|
| Hub service | key (a `MOCK-TOKEN-` value in simulated mode) | Write events only | Not a Graph scope. The key is kept in the key vault (CF-05); this code reads it from its options and never logs it |

## 5. Data
| Canonical field | Data class | Sent? | Reason |
|---|---|---|---|
| `time`, `source`, `type`, `user`, `scope`, `sensitivity`, `record.table`, `record.id`, `result`, `detail` | `security` | Yes | SIM 5.2 format (FR-010); `EVENT_FIELD_CLASSES` in `mapping.ts` |
| Any other field | none | No | `filterDataClasses` drops it and names it in the call's diagnostics (FR-027) |

- Classes the target may receive: `security` on this branch (`APPROVED_DATA_CLASSES`). No `general` field is sent.
- Processing location: recorded as "client to confirm". The connector refuses to be built until the setting says "Australia" (NFR-003), and a refused build makes no call.

## 6. Limits and behaviour (all **Proposal**, research R-16)
| Item | Value | Where |
|---|---|---|
| Time-out | 5 000 ms for each try | `limits.ts` |
| Retries | 3 inside one call, for time-out and unavailable only; base 500 ms, doubling, with jitter; ASSUMPTION: jitter of up to 20 % either way (the sources say "with jitter" and give no size) | `limits.ts`, `connectors/shared/retry.ts` |
| Throttled (429) | Not retried inside the call. The error carries the tool's `Retry-After`, and the outbox waits at least that long (ADR-004) | `index.ts` |
| Circuit breaker | Stops calls for 30 000 ms after three failed calls in a row (time-out or unavailable). A call stopped by the breaker or by the rate limit is not counted as a new failure | `index.ts` |
| Rate limit | 10 requests per second | `limits.ts` |
| Outbox | Retries with no cap beyond these (ADR-004) | `packages/security-domain/src/events/outbox.ts` |

## 7. Errors
| Vendor response | Taxonomy | What the hub does |
|---|---|---|
| 401 | unauthorised | Hold the batch, tell the run team |
| 403 | forbidden | Hold, tell the run team |
| 400 | bad_data | Hold the batch for a person |
| 409 | conflict | Hold |
| 429 + `Retry-After` | throttled | Wait at least that long, then send again |
| 5xx, connection refused | unavailable | Retry later |
| Time-out | timeout | Retry later |
| A reply that is not an acknowledgement covering every event | bad_data | Hold |
| An acknowledgement that counts an event twice | (not an error) | Mark delivered once |

A problem reply whose `type` is one of the nine shared categories gives that category; any other reply is mapped from its status.

## 8. Modes
| Mode | Address (setting) | Data | Available? |
|---|---|---|---|
| simulated | `securityMonitorAddress` → the mock run address | synthetic | Yes |
| sandbox | none (SIM 3.2) | | No: building the connector in sandbox mode is refused |
| live | the client's tool | real | Client environments only. `selectConnectorMode` refuses it in developer and simulation environments, and this build never sets it |

## 9. Tests
| Test | Simulated | Sandbox |
|---|---|---|
| Event mapping, key per batch, only `security` fields | `tests/unit/security-monitoring-mapping.test.ts` (TS-CONN-MAP) | none |
| Five fault modes, breaker, shared categories | `tests/integration/connector-faults.test.ts` (TS-CONN-FAULT) | none |
| Modes, data class filter, request identifier, location | `tests/integration/connector-modes-and-classes.test.ts` (TS-CONN-MODE, DC, RID, LOC) | none |
| Ten of ten event types, 30-minute outage, throttled wait, duplicate | `tests/integration/security-event-dispatch.test.ts` (TS-EVT-01, 05, 06) | none |

Results are recorded at G5. The registry is `tests/support/conformance-targets.ts`.

## 10. What the simulation cannot prove (SIM-PRN-09)
The real product's format, ingestion, idempotency support, alert rules and latency. Whether the client's tool also receives Microsoft 365 audit events directly (N5), which would duplicate the events the hub forwards. How the tool signals a duplicate or a partial acceptance. `health()` makes no call, because the real tool's check is not known; it only reports that the settings were accepted and the breaker is not open.

## 11. Operations
- Down: the outbox grows and nothing is lost. A batch that cannot be retried is held, and the run team gets a log line with the category and the count, never event content.
- Replay: a held batch is released by a person after the cause is fixed. The same batch goes out under the same key.

## 12. Certification checklist
- [ ] (D11 section 12, ticked by a person before live)
