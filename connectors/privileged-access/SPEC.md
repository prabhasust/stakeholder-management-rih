# Connector specification (D11) — CON-14 Privileged access

Copied from `specs/008-audit-labels-security-monitoring/connector-specifications.md` (CON-14) and brought in line with the code in this folder. Values marked **Proposal** are placeholders until the client names its product. The certification checklist (section 12) is empty on purpose: a person ticks it before any live setting.

## 1. Identity
| Field | Value |
|---|---|
| Connector name | Privileged access |
| Connector ID | `CON-14` |
| Target system | `SYS-012` Privileged access tool |
| Wave / release | 1 / F |
| Mock service | `mocks/sys-012-privileged-access` (see its `SPEC.md`) |
| Acts as | The service, with a key held in the key vault (simulated: a mock token) |
| Owner | Connector engineer |
| Requirement IDs | FR-001 to FR-008, FR-022 to FR-027 |
| Approvals for the target | The client names the product and confirms it reports the approver's groups (P-10) |

## 2. Pattern and port
- Pattern: service + connector (IA-01).
- Port: `PrivilegedAccessPort` in `packages/security-domain/src/ports/`: `createRequest`, `readRequest`, `listChangedAfter`, `endElevation`, `listRefusedApprovalAttempts`. Each connector method adds an optional last argument, the request identifier to send.
- Also offers `health()`, `capabilities()` and `diagnostics()`.
- The hub never approves or denies. A client approver acts in the tool; the hub reads the outcome.
- Called by: the submit and end-early functions in `packages/security-domain/src/elevation/` and the `reconcile-elevations` job (`services/background/src/jobs/reconcile-elevations.ts`).

## 3. Operations
| Operation | Direction | Target endpoint | Sync or async | Idempotent? |
|---|---|---|---|---|
| Create a request | write | `POST /pam/requests` (SIM 5.3) | sync | Yes: the hub's request id is the `Idempotency-Key`, so a repeat makes no second request |
| Read one request | read | `GET /pam/requests/{id}` | sync | Yes |
| List requests changed after a cursor | read | `GET /pam/requests`, query `cursor` and `pageToken` | async (reconcile job) | Yes: a repeated read returns the same items, taken once each |
| End an elevation | write | `POST /pam/requests/{id}/end` | sync | Yes: key `end-<id>` |
| List refused approval attempts (**Proposed**, P-16) | read | `GET /pam/approval-attempts`, query `cursor` and `pageToken` | async (reconcile job) | Yes |

## 4. Authentication and permissions
| Identity used | Type | Permission | Register entry |
|---|---|---|---|
| Hub service | key (a `MOCK-TOKEN-` value in simulated mode) | Create, read, list and end requests; list refused attempts | Not a Graph scope. The key is kept in the key vault (CF-05); this code reads it from its options and never logs it |

The hub has no operation to approve or deny.

## 5. Data
| Canonical field | Data class | Sent? | Reason |
|---|---|---|---|
| `user`, `role`, `reason`, `minutes` | `security` | Yes | SIM 5.3 interface (FR-002) |
| Any other field | none | No | `filterDataClasses` drops it and names it in the call's diagnostics (FR-027) |

- Classes the target may receive: `security` (`APPROVED_DATA_CLASSES`).
- The reason goes to the tool, which the approver must read. It is never returned by the tool to the hub and never sent to the monitoring tool.
- Processing location: recorded as "client to confirm". The connector refuses to be built until the setting says "Australia" (NFR-003), and a refused build makes no call.

## 6. Limits and behaviour (all **Proposal**, as CON-13, research R-16)
| Item | Value | Where |
|---|---|---|
| Time-out | 5 000 ms for each try | `limits.ts` |
| Retries | 3 inside one call, for time-out and unavailable only; base 500 ms, doubling, with jitter of up to 20 % (ASSUMPTION: the sources give no size) | `limits.ts`, `connectors/shared/retry.ts` |
| Throttled (429) | Not retried inside the call. The error carries the tool's `Retry-After` | `index.ts` |
| Circuit breaker | Stops calls for 30 000 ms after three failed calls in a row | `index.ts` |
| Rate limit | 10 requests per second | `limits.ts` |

## 7. Errors
| Vendor response | Taxonomy | What the hub does |
|---|---|---|
| 401 | unauthorised | Tell the run team |
| 403 | forbidden | Tell the run team |
| 400 | bad_data | Hold for a person |
| 400 on a call that sent a stored cursor | (not bad data on the first time) | Clear that list's stored cursor and read again from the first page (D-CUR-400). A second 400 is held as bad data |
| 404 | not_found | On a read or end: report to the caller, or record `unmatched` |
| 409 on end | conflict | The elevation is not active; report to the caller |
| 429 + `Retry-After` | throttled | Wait at least that long |
| 5xx, connection refused | unavailable | Submission: refuse with `tool_unavailable`, no access. Reconcile: try again next pass |
| Time-out | timeout | As unavailable |
| A reply that does not match the contract | bad_data | Reject; nothing is used from it |
| A list that holds the same item twice | (not an error) | Taken once |

A problem reply whose `type` is one of the nine shared categories gives that category; any other reply is mapped from its status.

## 8. Modes
| Mode | Address (setting) | Data | Available? |
|---|---|---|---|
| simulated | `privilegedAccessAddress` → the mock run address; the connector adds `/pam/...` | synthetic | Yes |
| sandbox | none | | No: building the connector in sandbox mode is refused |
| live | the client's tool | real | Client environments only. `selectConnectorMode` refuses it in developer and simulation environments, and this build never sets it |

## 9. Tests
| Test | Simulated | Sandbox |
|---|---|---|
| Wire mapping, strict replies, duplicates taken once | `tests/unit/privileged-access-mapping.test.ts` | none |
| The mock keeps to its contract | `tests/contract/privileged-access-mock-contract.test.ts` | none |
| Five fault modes, breaker, shared categories, modes, data class filter, request identifier, location | `tests/integration/connector-faults.test.ts`, `connector-modes-and-classes.test.ts`, `mock-conformance.test.ts` (privileged-access target) | none |
| Every way an elevation can go; the hub's own approval check; unmatched requests, refused attempts and cursors | `tests/integration/elevation-lifecycle.test.ts`, `elevation-approvals.test.ts`, `pam-attempts-cursors.test.ts` | none |

Results are recorded at G5. The registry is `tests/support/conformance-targets.ts`.

## 10. What the simulation cannot prove (SIM-PRN-09)
The real tool's approval workflow; that it reports the approver's groups (P-10); the group change in the directory (F-009); removal timing and how removal failure is shown; its own event feed; whether it offers the list of refused attempts (P-16, Proposed: SIM 5.3 has no such operation); how it issues and refuses cursors. `health()` makes no call, because the real tool's check is not known.

## 11. Operations — and the rules the client must keep (D-Q11, D-APR)
- **The hub is the one sender of elevation events** to the monitoring tool. The client's privileged access tool MUST NOT also forward the same events to the monitoring tool, or the client must add a dedupe rule in that tool keyed on the elevation request.
- **Approval checks the hub makes on every approval it reads**, even one the tool let through: the approver is in the approver group named in the settings; the approver is not in the support group; the approver is not the requester; and the approval arrived at or after submission and before submission plus the requested minutes (D-LAPSE). The arrival time is the hub's own clock when it reads the approval (D-CLK); the tool's `decidedAt` is kept as evidence only. Any other approval gives no access and is recorded as `approval_refused_by_hub`.
- **Refused approval attempts (Proposed, P-16):** the hub lists the tool's refused attempts and sends each as an `access.denied` event for the approver. A product without the list is logged for the run team; elevations are unaffected.
- **The tool reports approver groups** (P-10). The client confirms that its product does before live.
- **Cursors:** the tool issues them and the hub keeps them as given, never reading them as time. The hub stores a cursor only after every page of that read is handled.
- Down: no new request can be submitted (503); active elevations still end on time by the hub's clock, whatever the tool does.

## 12. Certification checklist
- [ ] (D11 section 12, ticked by a person before live)
