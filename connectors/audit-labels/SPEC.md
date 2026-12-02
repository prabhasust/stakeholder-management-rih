# Connector specification (D11) — CON-12 Audit and labels

Copied from `specs/008-audit-labels-security-monitoring/connector-specifications.md` and brought in line with the code in this folder and with the product owner's decisions at OD-3 (convergence feedback 1, decisions 1 to 6, 2026-12-03), which replace the earlier permission and label text. Tested against `mocks/sys-010-audit-labels` in simulated mode; sandbox is run by a person against the simulation tenant.

## 1. Identity
| Field | Value |
|---|---|
| Connector name | Audit and labels |
| Connector ID | `CON-12` |
| Target system | `SYS-010` Microsoft 365 audit and Purview labels |
| Wave | 1 |
| Mock service | `mocks/sys-010-audit-labels` |
| Acts as | Two ways. The audit read acts as the service (application permission). Every label call acts for the signed-in user, delegated, through the backend-for-frontend |
| Owner | Connector engineer (tech lead in this build) |
| Requirement IDs | FR-016 to FR-021, FR-022 to FR-027, FR-031; FS-ACC-04 |
| Live in release | F (catalogue); live only at the client after certification. This build refuses live on every path |
| Approvals for the target | Microsoft 365 baseline (NFR-INT-01); the four permissions below are in the Graph permission register (OD-2, CR-F008-02) |

## 2. Pattern and port
- Pattern: BFF + connector (IA-01 rows 1 and 5: application permission for the audit read, delegated permission for labels; throttling).
- Port: `AuditLabelsPort` — `readAuditEvents(window)`, `listSensitivityLabels()`, `listRetentionLabels()`, `applyLabels(document, change, caller)`, `readLabels(document, caller)`. `caller` holds the signed-in user's token, which the backend-for-frontend hands over with each label call; the connector never keeps it.
- Called by: the `forward-audit-events` job (audit read); `applyDocumentLabels` in the shared module, through the backend-for-frontend (labels; used by F-007 and F-024).
- Settings it reads: `auditLabelsAddress`, the mode, the label settings file (the sensitivity label list, the retention label list, the label-to-level mapping and `monthlyLabelCallCap`).

## 3. Operations
| Operation | Direction | Target endpoint (Microsoft Graph v1.0, checked at OD-3 on 2026-12-03) | Sync or async | Idempotent? |
|---|---|---|---|---|
| Read audit events | read | `POST /security/auditLog/queries`, `GET …/{id}`, `GET …/{id}/records` | async (query, then page) | Yes (window; a record id seen twice is taken once) |
| List sensitivity labels | read | None: the sensitivity label list is a setting held next to the label-to-level mapping, filled by a person from Purview. The Graph read is beta only, so it is not used | n/a | Yes |
| List retention labels | read | None: the retention label list is a setting too | n/a | Yes |
| Apply sensitivity label | write | `POST /drives/{d}/items/{i}/assignSensitivityLabel` | async (202) | Yes (same label) |
| Apply retention label | write | `PATCH /drives/{d}/items/{i}/retentionLabel` | sync | Yes |
| Read labels | read | `POST …/extractSensitivityLabels`; `GET …/retentionLabel` | sync | Yes |

## 4. Authentication and permissions
| Identity used | Type | Permission | Register entry |
|---|---|---|---|
| Hub service identity (managed identity in sandbox and live; mock token in simulated) | application | `AuditLogsQuery-SharePoint.Read.All` and `AuditLogsQuery-Entra.Read.All` for the audit read only; never `AuditLogsQuery.Read.All` | Approved (OD-2) |
| The signed-in user, through the backend-for-frontend | delegated | `Files.ReadWrite.All` to apply labels; `Files.Read.All` to read them | Approved (OD-2) |

There is no application file permission: an application `Files.ReadWrite.All` would reach every file in the tenant. A delegated call reaches only what the user may already see, which is the rule FR-019 sets for labels. A label call with no user token is refused before any call (`LabelRefused`, reason `no_user_context`).

In the simulation a mock token cannot carry its own kind, so each call states it in the mock-only header `x-mock-token-kind` (`application` on audit routes, `delegated` on label routes). The mock refuses the wrong kind with 403. A real call never sends the header.

## 5. Data
| Canonical field | Data class | Sent to target? | Reason |
|---|---|---|---|
| Audit window start and end | `security` | Yes | Query |
| Drive and item identifiers | `general` | Yes (path) | Identify the file |
| Sensitivity label id, retention label name, the justification for lowering a label | `general` | Yes | FR-019 |
| Anything else | — | No | The filter drops it and names it |
- Classes the target may receive: `general` and `security` (catalogue).
- The justification is text a person typed. It is sent, never logged and never kept in a diagnostic.
- A label call sends the user's token as its key. It is never logged.
- Processing location: "client to confirm; must be Australia". The connector refuses to start until the limits record `Australia`.

## 6. Limits and behaviour
| Item | Value | Source |
|---|---|---|
| Rate limit | 10 requests per second per connector (Proposal); real Graph limits are confirmed in sandbox | R-16 |
| Time-out | 5 000 ms per request | R-16 |
| Retries and back-off | 3 per request on time-out or unavailable; base 500 ms, doubling, jitter. A throttled reply is not retried inside the call: the caller waits the `Retry-After` | IA-09 |
| Circuit breaker | opens 30 000 ms after three failed calls in a row | IA-10 |
| Metered call | `assignSensitivityLabel` costs USD 0.00185 a call (`ASSIGN_COST_PER_CALL_USD`), paid by the client in sandbox and live; the cost is zero in simulated mode | OD-3 decision 4 |
| Monthly cap | `monthlyLabelCallCap` (setting; default 1 000, a Proposal). When the month's count reaches it the connector refuses further assign calls before calling (`LabelRefused`, reason `call_cap_reached`) and the count is read with `labelCallsThisMonth()`. Every try that is sent counts, including a retry | OD-3 decision 4 |
| Justification | Microsoft requires `justificationText` to lower a label. The connector passes it through; the tool refuses a lowered label without one | OD-3 decision 4 |

The count is kept in memory by the connector, by calendar month. A restart starts it again, so the Dataverse store behind F-005 is where it must be kept for the cap to survive one.

## 7. Errors
| Vendor response | Taxonomy | What the hub does |
|---|---|---|
| 401 | unauthorised | Stop the job; report |
| 403 | forbidden | Stop; report (permission missing) |
| 404 | not_found | Return not found to the caller (labels): a user who may not see a file gets the same answer as for a file the hub does not hold |
| 409 | conflict | Report; no retry |
| 429 + `Retry-After` | throttled | The caller waits at least that long, then retries |
| 5xx, connection refused | unavailable | Back off, retry; the audit window does not move |
| Time-out | timeout | Retry later |
| Malformed body or record, or a refused request body | bad_data | Reject the whole read, report; the window does not move |
| Same record id twice | duplicate | Take once |

Refused by the hub before any call, not a vendor response (`LabelRefused`): a sensitivity label not on the configured list (`unmapped_sensitivity_label`); a retention label not on the configured list (`retention_label_not_on_list`); a change that names nothing; no user token; the monthly cap. The hub never applies a retention label that declares a record: such a label is not on the list, and the settings file is refused at start if it marks one as declaring a record.

## 8. Modes
| Mode | Address (setting) | Data | Available? |
|---|---|---|---|
| simulated | `auditLabelsAddress` → mock run `/m365` | synthetic | Yes |
| sandbox | `auditLabelsAddress` → Graph for the simulation tenant | synthetic | Run by a person |
| live | Graph for the client tenant | real | Refused on every path in this build; client environments only after certification |

## 9. Tests
| Test | Simulated | Sandbox |
|---|---|---|
| Contract (parity) | `tests/contract/audit-labels-mock-contract.test.ts`; `tests/integration/audit-labels.test.ts` | TS-SBX-01 (person) |
| Mapping round trip | `tests/unit/audit-labels-mapping.test.ts` | person |
| Label rules and settings | `tests/unit/label-mapping.test.ts` | person |
| Fault: five modes, breaker | `tests/integration/connector-faults.test.ts` | person |
| Classification filter, modes, request identifier, location | `tests/integration/connector-modes-and-classes.test.ts` | person |
| Live refused on every path | `tests/security/f008-security.test.ts` | person |

## 10. What the simulation cannot prove
Real audit latency and completeness (a real query runs in the background; the mock finishes it at once); real Graph throttling limits and the tenant's daily and concurrent query limits; that Microsoft's metering charge matches USD 0.00185 and that the Azure subscription link works; that a label really protects a file; that Microsoft's own validation of this protected API passes; whether the delegated permission is enough for the files in the client's sites; the access rule itself (the mock copies it, and a copy is early warning, never proof); that a user's token reaches the connector through the backend-for-frontend (the mock treats the run's persona as the user); scope derivation from a site address; tenant residency (NFR-INT-11).

## 11. Operations
Down: the forward job logs `unavailable` and retries; label calls report `unavailable` to the calling feature. Replay: the forward job re-reads from its last window; duplicates are ignored by `audit:<id>`. Cost: read `labelCallsThisMonth()` and `labelCostThisMonthUsd()`. A person raises `monthlyLabelCallCap` in the settings file when the cap is reached for a good reason.

## 12. Certification checklist
- [ ] (all items in D11 section 12; ticked by a person before live)
