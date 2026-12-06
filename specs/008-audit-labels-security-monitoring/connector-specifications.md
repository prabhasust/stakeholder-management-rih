# Connector specifications (D11) — CON-12, CON-13, CON-14

**Status:** Ready for review (G3). Each section is copied to `connectors/<name>/SPEC.md` by the implementing task. Values marked **Proposal** are placeholders until the client names its products (SIM §16 Q6). Every Microsoft Graph path, version, permission and metering fact in CON-12 stays marked **Confirm** (ADR-003) until a person confirms it against Microsoft's documentation; that is a condition of G4 (OD-3). The certification checklist (§12) is ticked by a person before any live setting; it is empty here by design.

Common to all three (FR-022 to FR-027): implements its port from `packages/security-domain/src/ports/`; offers `health()`, `capabilities()` and the nine shared error categories; time-out, retry with jittered back-off, `Retry-After` and circuit breaker from `connectors/shared`; one `mapping.ts`; `filterDataClasses` with the catalogue classes for its target and its recorded location; `selectConnectorMode` refuses live outside a client environment; diagnostics carry target, operation, outcome, duration, retry count and request identifier only (CF-11). Tests: TS-CONN-01, FAULT, MODE, MAP, DC, RID, LOC.

---

## CON-12 — Audit and labels (`connectors/audit-labels/`)

### 1. Identity
| Field | Value |
|---|---|
| Connector name | Audit and labels |
| Connector ID | `CON-12` |
| Target system | `SYS-010` Microsoft 365 audit and Purview labels |
| Wave | 1 |
| Mock service | `mocks/sys-010-audit-labels` (`mock-specifications.md` §1) |
| Acts as | **The service for the audit read** (application permissions, because the forward job runs with no user); **the signed-in user for labels** (delegated, on behalf of the user through the backend-for-frontend). ADR-003 (accepted, OD-3 decisions 1 and 3) |
| Owner | Connector engineer (tech lead in this build) |
| Requirement IDs | FR-016 to FR-021, FR-022 to FR-027, FR-031; FS-ACC-07, FS-ACC-08 (supplies them) |
| Live in release | F (catalogue); live only at the client after certification |
| Approvals for the target | Microsoft 365 baseline (NFR-INT-01); the four register entries are approved (OD-2, 2026-12-03); client approval is still needed before live |

### 2. Pattern and port
- Pattern: BFF + connector (IA-01 rows 1 and 5: application permission for the audit read; delegated for labels; throttling).
- Port: `AuditLabelsPort` — `readAuditEvents(window)`, `listSensitivityLabels()`, `listRetentionLabels()`, `applyLabels(document, sensitivityLabelId, retentionLabelName)`, `readLabels(document)`. The two list operations return the **settings** (OD-3 decisions 2 and 6), not a Graph call. `applyLabels` takes the signed-in user's delegated token, counts each `assignSensitivityLabel` call against the monthly cap setting (decision 4) and refuses a retention label that is not on the configured list, which never holds a record-declaring label (decision 5).
- Called by: `forward-audit-events` job; `applyDocumentLabels` in the shared module (used by F-007, F-024).

### 3. Operations
| Operation | Direction | Target endpoint (confirmed, OD-3) | Sync or async | Idempotent? |
|---|---|---|---|---|
| Read audit events | read | `POST /v1.0/security/auditLog/queries`, `GET …/{id}`, `GET …/{id}/records` | async (query, then page) | Yes (cursor by window; dedupe by record id) |
| List sensitivity labels | read | **None: a setting** (the beta API is not used) | n/a | Yes |
| List retention labels | read | **None: a setting** (no application route exists) | n/a | Yes |
| Apply sensitivity label | write | `POST /v1.0/drives/{d}/items/{i}/assignSensitivityLabel` (**metered**, USD 0.00185 per call) | async (202) | Yes (same label) |
| Apply retention label | write | `PATCH /v1.0/drives/{d}/items/{i}/retentionLabel` (never a record-declaring label) | sync | Yes |
| Read labels | read | `POST …/extractSensitivityLabels`; `GET …/retentionLabel` | sync | Yes |

### 4. Authentication and permissions
| Identity used | Type | Permission | Register entry |
|---|---|---|---|
| Hub service identity (managed identity in sandbox and live; mock token in simulated), audit read only | application | `AuditLogsQuery-SharePoint.Read.All`; `AuditLogsQuery-Entra.Read.All` | Approved 2026-12-03 (CR-F008-02, OD-2) |
| The signed-in user, through the backend-for-frontend (on-behalf-of), labels only | delegated | `Files.ReadWrite.All` (apply); `Files.Read.All` (read) | Approved 2026-12-03 (CR-F008-02, OD-2) |

### 5. Data
| Canonical field | Data class | Sent to target? | Reason |
|---|---|---|---|
| Audit window start and end | `security` | Yes | Query |
| Drive and item identifiers | `general` | Yes (path) | Identify the file |
| Sensitivity label id, retention label name | `general` | Yes | FR-019 (D-OI3) |
| Anything else | — | No | Filter drops it |
- Classes the target may receive: `security` (this branch); `general` and `security` on the base branch after OI-3 (OD-5).
- Processing location: "confirm tenant location; must be Australia" — sandbox and live blocked until recorded.

### 6. Limits and behaviour
| Item | Value | Source |
|---|---|---|
| Rate limit | 10 requests per second per connector (simulation Proposal); real Graph limits from Microsoft documentation (the audit query has tenant-level daily submission and concurrent-query limits) | R-16; OD-3 |
| Metered call cap | `monthlyLabelCallCap` (a setting; a call over it is refused before it is made); cost USD 0.00185 per `assignSensitivityLabel` call in sandbox and live, 0 in simulated mode | OD-3 decision 4; cost-model line 7 |
| Time-out | 5 000 ms per call | R-16 |
| Retries and back-off | 3 in one call; base 500 ms, doubling, jitter; ≥ `Retry-After` | IA-09; CHK033 |
| Circuit breaker | open 30 000 ms after repeated failure | IA-10 |
| Freshness | Audit forwarded each interval; Microsoft audit itself may lag (not provable in simulation) | QP-18 |

### 7. Errors
| Vendor response | Taxonomy | What the hub does |
|---|---|---|
| 401 | unauthorised | Stop the job; report |
| 403 | forbidden | Stop; report (permission missing) |
| 404 | not_found | Return not found to the caller (labels) |
| 409 | conflict | Report; no retry |
| 429 + `Retry-After` | throttled | Wait, retry |
| 5xx, connection refused | unavailable | Back off, retry; cursor not advanced |
| Time-out | timeout | Retry later |
| Malformed body or record | bad_data | Reject, report; cursor not advanced past it |
| Same record id twice | duplicate | Take once |

### 8. Modes
| Mode | Address (setting) | Data | Available? |
|---|---|---|---|
| simulated | `auditLabelsAddress` → mock run `/m365` | synthetic | Yes |
| sandbox | `auditLabelsAddress` → Graph for the simulation tenant | synthetic | Run by a person |
| live | Graph for the client tenant | real | Client environments only |

### 9. Tests
| Test | Simulated | Sandbox |
|---|---|---|
| Contract (parity) | TS-AUD-01, TS-LBL-01 to 04, TS-MOCK-03 | TS-SBX-01 (person) |
| Fault: five modes | TS-CONN-FAULT, TS-AUD-03 | person |
| Classification filter | TS-CONN-DC | person |
| No item lost | TS-AUD-03 | person |
| Request identifier in target log | TS-CONN-RID (`client-request-id`) | person |

### 10. What the simulation cannot prove
Real audit latency and completeness; real Graph throttling limits; whether label application is metered or asynchronous in practice; that a label really protects a file; scope derivation from site address; tenant residency (NFR-INT-11, SIM §13).

### 11. Operations
Down: the forward job logs `unavailable` and retries; label calls return `unavailable` to the calling feature. Replay: the forward job re-reads from its last cursor; duplicates are ignored by `audit:<id>`.

### 12. Certification checklist
- [ ] (all items in D11 §12; ticked by a person before live)

---

## CON-13 — Security monitoring (`connectors/security-monitoring/`)

### 1. Identity
| Field | Value |
|---|---|
| Connector ID / target | `CON-13` / `SYS-011` Security monitoring tool |
| Wave / release | 1 / F |
| Mock | `mocks/sys-011-security-monitoring` |
| Acts as | The service, with a key held in the key vault (sandbox none; live at the client) |
| Owner | Connector engineer |
| Requirement IDs | FR-009 to FR-012, FR-016, FR-022 to FR-027; NFR-SEC-L01, L02 |
| Approvals | Client's cyber security team names the product and feed method (SIM Q6, NFR N5) |

### 2. Pattern and port
- Pattern: background job + connector (IA-01 rows 1 and 6).
- Port: `SecurityMonitoringPort.sendEvents(batch, idempotencyKey)`.
- Called by: `dispatch-security-events` job only.

### 3. Operations
| Operation | Direction | Target endpoint | Sync or async | Idempotent? |
|---|---|---|---|---|
| Send events (1 to 100) | write | `POST /siem/events` (SIM 5.2) until the product is named | async from the outbox | Yes, `Idempotency-Key` per batch |

### 4. Authentication and permissions
| Identity used | Type | Permission | Register entry |
|---|---|---|---|
| Hub service | key (mock token in simulated) | Write events only | Not a Graph scope; key in key vault (CF-05) |

### 5. Data
| Canonical field | Data class | Sent? | Reason |
|---|---|---|---|
| `time`, `source`, `type`, `user`, `scope`, `sensitivity`, `record.table`, `record.id`, `result`, `detail` | `security` | Yes | SIM 5.2 format (FR-010) |
| Any other field | — | No | Filter and builder refuse it (FR-011) |
- Classes the target may receive: `security` (this branch); `general`, `security` on the base branch. No `general` field is sent.
- Processing location: "client to confirm"; cannot be enabled until recorded as Australia.

### 6. Limits and behaviour
Time-out 5 000 ms; 3 retries in a call, base 500 ms with jitter; breaker 30 000 ms; 10 requests per second (all **Proposal**, R-16). The outbox retries with no cap beyond these (ADR-004).

### 7. Errors
401 unauthorised (hold, report); 403 forbidden (hold, report); 400 bad_data (hold batch for a person); 409 conflict (hold); 429 throttled (wait ≥ `Retry-After`); 5xx unavailable (retry later); time-out (retry later); duplicate acknowledgement (mark delivered once).

### 8. Modes
simulated: `securityMonitorAddress` → mock run `/siem`. sandbox: **none** (SIM 3.2). live: the client's tool. Simulated only in this build.

### 9. Tests
TS-EVT-01 to 06, TS-CONN-FAULT, DC, RID, LOC, MODE. No sandbox.

### 10. What the simulation cannot prove
The real product's format, ingestion, idempotency support, alert rules and latency; whether the client's tool also receives Microsoft 365 audit directly (N5), which would duplicate forwarded events.

### 11. Operations
Down: outbox grows; nothing is lost; a `held` batch logs an error for the run team. Replay: `held` batches are released by a person after the cause is fixed.

### 12. Certification checklist
- [ ] (D11 §12, by a person before live)

---

## CON-14 — Privileged access (`connectors/privileged-access/`)

### 1. Identity
| Field | Value |
|---|---|
| Connector ID / target | `CON-14` / `SYS-012` Privileged access tool |
| Wave / release | 1 / F |
| Mock | `mocks/sys-012-privileged-access` |
| Acts as | The service, with a key in the key vault |
| Owner | Connector engineer |
| Requirement IDs | FR-001 to FR-007, FR-022 to FR-027; NFR-SEC-A05; FS-ACC-10 |
| Approvals | Client's cyber security team names the product (SIM Q6, NFR N24) |

### 2. Pattern and port
- Pattern: BFF + connector (submit, end) and background job (read, list) (IA-01 rows 1 and 2).
- Port: `PrivilegedAccessPort` — `createRequest`, `readRequest`, `listChangedAfter(cursor)`, `endElevation`, `listRefusedApprovalAttempts` (**Proposed**, P-16).
- Called by: `submitRequest` and `endEarly` (BFF), `reconcileElevations` (background).

### 3. Operations
| Operation | Direction | Target endpoint | Sync or async | Idempotent? |
|---|---|---|---|---|
| Create request | write | `POST /pam/requests` | sync | Yes, `Idempotency-Key` = hub `requestId` |
| Read request | read | `GET /pam/requests/{id}` | sync | Yes |
| List changed after a cursor | read | `GET /pam/requests?cursor=` (**Proposal** P-F008-04); the tool issues an opaque `cursor`, the hub stores the last one (`srih_readcursor`) and passes it back; no clock is compared (D-CUR) | sync | Yes |
| End early | write | `POST /pam/requests/{id}/end` (**Proposal** P-F008-04) | sync | Yes |
| List refused approval attempts | read | `GET /pam/approval-attempts?cursor=` (**Proposed**, P-16; not in SIM 5.3; needs CR-F008-04); same cursor rule as the row above (D-CUR) | sync | Yes |
The hub has no approve or deny operation (FR-003).

### 4. Authentication and permissions
| Identity used | Type | Permission | Register entry |
|---|---|---|---|
| Hub service | key | create, read, list, end requests; never approve | Not a Graph scope |

### 5. Data
| Canonical field | Data class | Sent? | Reason |
|---|---|---|---|
| `user`, `role`, `reason`, `minutes` | `security` | Yes | SIM 5.3 interface |
| Anything else | — | No | Filter |
- Classes the target may receive: `security`. Processing location: "client to confirm"; same enable rule.

### 6. Limits and behaviour
As CON-13 (**Proposal**, R-16).

### 7. Errors
As CON-13, plus 404 not_found on read or end (the hub records `unmatched` or reports to the caller), 409 conflict on end (not active). **400 on a stored cursor (D-CUR-400, plan feedback 3):** on either list (`/pam/requests`, `/pam/approval-attempts`) a 400 to a stored cursor is not held as bad_data; the hub clears that feed's stored cursor and re-reads from the first page, and a duplicate is ignored by `eventKey` and by the step rows. A 400 on a read that sent no cursor is held as bad_data as above.

### 8. Modes
simulated: `privilegedAccessAddress` → mock run `/pam`. sandbox: **none**. live: the client's tool. Simulated only in this build.

### 9. Tests
TS-ELEV-*, TS-APPR-*, TS-PAM-02 to 04, TS-CONN-FAULT, DC, RID, LOC, MODE. No sandbox.

### 10. What the simulation cannot prove
The real tool's approval workflow, group change in the directory (F-009), removal timing, and its own event feed.

### 11. Operations — and the rules the client must keep (D-Q11, D-APR)
- **The hub is the one sender of elevation events** to the monitoring tool. The client's privileged access tool must not also forward the same events to the monitoring tool, or the client must add a dedupe rule in that tool keyed on the elevation request.
- **Approval checks the hub makes on every approval it reads:** the approver is in the approver group named in the settings; the approver is not in the support group; the approver is not the requester; the approval arrived at or after submission and before submission plus the requested minutes (D-LAPSE), where the arrival time is **the hub's own clock when it reads the approval** (D-CLK); the tool's `decidedAt` is kept as evidence only. Any other approval gives no access and is recorded as `approval_refused_by_hub`.
- **Refused approval attempts (Proposed, P-16):** the hub lists the tool's refused attempts and sends each as an `access.denied` event for the approver. SIM 5.3 has no such operation; it stays Proposed until the baseline is changed (CR-F008-04). A product without it is handled as in S-7 (logged for the run team; elevations unaffected).
- **The tool reports approver groups** (P-10). The client confirms that its product does before live.
- Down: no new request can be submitted (503); active elevations still end on time by the hub's clock.

### 12. Certification checklist
- [ ] (D11 §12, by a person before live)
