# Mock service specification (D15) — privileged access mock (SYS-012)

Copied from `specs/008-audit-labels-security-monitoring/mock-specifications.md` (section 3) and brought in line with the code in this folder. Test code under `mocks/`, mounted on the F-002 loopback server through the backend router, never deployed to a client.

## 1. Identity
| Field | Value |
|---|---|
| Mock name | Privileged access mock |
| Stands in for (catalogue ID) | `SYS-012` |
| Serves connector | `CON-14` |
| Wave | 1 |
| Version of this mock | 1.0.0 (`mockVersion` on the status page) |
| Version or date of the real interface it copies | SIM 5.3, Integration Simulation Specification v1.5 (`copiesInterface` on the status page), with the Proposed additions P-10 (approver groups on each approval) and P-16 (the list of refused approval attempts) |

## 2. Operations offered
| Operation | Real address and method it copies | Notes |
|---|---|---|
| Create a request (user, role, reason, minutes) | `POST /pam/requests` | Needs an `Idempotency-Key`; a repeated key returns the first request and makes no second |
| Read one request | `GET /pam/requests/{id}` | The reason is held but never returned (data-model.md) |
| List requests changed after a cursor | `GET /pam/requests` | `cursor`, `pageSize`, `pageToken`. The cursor is the mock's own opaque string: it orders by what was recorded, not by time. A cursor or token this mock did not issue is 400 |
| List refused approval attempts (**Proposed**, P-16) | `GET /pam/approval-attempts` | Same paging rules |
| End an elevation | `POST /pam/requests/{id}/end` | 409 when the request is not approved and running |
| Approve, deny (the client approver's actions) | `POST /pam/requests/{id}/approve`, `.../deny` | Test controls: the hub never calls them. Each takes the approver's id; the mock reports the approver's groups and its own timestamp on each approval |
| Set group members | `PUT /pam/groups` | Names the approver group, the support group and their members (synthetic) |
| Set the mock's own fault mode | `PUT /pam/fault` | `approval_never_arrives`, `removal_fails`, `approval_check_off` (below) |
| Reset | `POST /pam/reset` | 204; the run goes back to empty and a new cursor generation starts, so cursors from before are refused |
| Status page | `GET /pam/status` | Mock, version, interface copied, fault mode, the support group's members now (FR-006), the approval attempts |
| Received fields | `GET /pam/received-fields` | Every field name received, its class, and whether SYS-012 may receive that class (SIM-MCK-10) |

Contract file (the same one `connectors/privileged-access` is tested against, and the one this mock loads at start): `specs/008-audit-labels-security-monitoring/contracts/privileged-access-mock.openapi.yaml`.

Behaviour copied: a request not approved within its minutes lapses (FR-004); an approval after the lapse is refused with `approval_after_lapse`; the tool's own check refuses an approver who is the requester, who is in the support group, or who is not in the approver group (FR-003); an approved request adds the requester to the support group and the end removes them (FR-006). The mock reads the clock from the run, or from the clock given when it is mounted, so a test can move time. It sends nothing to the monitoring mock (D-Q11).

## 3. State and seed
| What it holds | Seeded from | Reset returns it to |
|---|---|---|
| Requests, idempotency keys, approval attempts, group members, issued cursors, received fields | Nothing: no seed (Synthetic Data Specification 8.3). A run starts empty (seedless run, ADR-002) | Empty, with a new cursor generation |

The state is kept in memory for each run.

## 4. Access copy
| Rule copied | How |
|---|---|
| Only a run-bound mock token is accepted | The mock server refuses any other token with 401 in the contract's problem format, before a route is called. The token expires 60 minutes after it was issued, on the run's own clock |
| The approval rules of the tool | As above. This is a copy for early warning, not evidence for an access rule (NFR-INT-11): the hub makes its own check on every approval it reads |

## 5. Fault modes
The five common modes act on the operations the hub calls (create, read, list, list attempts, end) and never on the test controls, status, received fields or reset.

| Mode | Behaviour |
|---|---|
| Down | 503 |
| Slow | Waits 10 s, then does the work |
| Throttled | 429 with `Retry-After: 30` |
| Bad data | 502 with a problem reply of type `bad_data` |
| Duplicate | Lists return each item twice |

The mock's own three modes (set with `PUT /pam/fault`):

| Mode | Behaviour |
|---|---|
| `approval_never_arrives` | An approval is acknowledged but never takes effect, so the request lapses |
| `removal_fails` | An end, or the expiry, reports removal as failed and leaves the requester in the support group |
| `approval_check_off` | The tool's own approval check is off: every approval is taken, including a bad one. The hub must still refuse it (D-APR) |

## 6. What this mock leaves out
| Left out | Why it matters | Confirmed in sandbox by |
|---|---|---|
| The real tool's approval workflow, screens and notifications | The client's approver may act in other ways | Not possible: SYS-012 has no sandbox; the client confirms |
| The group change in the directory | The mock only records it; F-009 owns the effect | F-009 |
| Real removal timing | The mock removes at the end it computes | The client |
| Whether the real tool reports approver groups and lists refused attempts | The hub relies on both (P-10, P-16) | The client |
| How the real tool issues and refuses cursors | The mock's cursors are its own strings | The client |

## 7. Safety checks
- [ ] Holds synthetic data only (designed so; the tests use pack-style synthetic names)
- [ ] Accepts mock tokens only; refuses a real token (`tests/integration/mock-conformance.test.ts`)
- [ ] Lives under `mocks/`; no product code imports it; not in any deployable package (dependency-cruiser rule)
- [ ] Starts with the other mocks from one command, with no tenant and no internet (the mount function exists; `npm run start:local` does not mount it yet: T099)
- [ ] Carries the "SIMULATED DATA" marker on anything it returns for display

Ticks are for a person at G5; none is ticked here.

## 8. Tests
| Test | Result |
|---|---|
| The mock keeps to its contract | `tests/contract/privileged-access-mock-contract.test.ts`; result at G5 |
| Each fault mode behaves as specified | `tests/integration/connector-faults.test.ts` (privileged-access target); result at G5 |
| A real-looking token is refused | `tests/integration/mock-conformance.test.ts`; result at G5 |
| Every way an elevation can go, against this mock | `tests/integration/elevation-lifecycle.test.ts`, `elevation-approvals.test.ts`, `pam-attempts-cursors.test.ts`; result at G5 |
| Same contract tests give the same result in sandbox | Not applicable: no sandbox for SYS-012 |
