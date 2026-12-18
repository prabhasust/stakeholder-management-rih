# Connector specification (D11): CON-24 data warehouse connector

Copied to `connectors/data-warehouse/SPEC.md` at implement. **Status**: Proposal for G3.

## 1. Identity

| Field | Value |
|---|---|
| Connector name | Data warehouse connector (`connectors/data-warehouse/`) |
| Connector ID | `CON-24` |
| Target system | `SYS-016` Data warehouse (a generic stand-in; no product named, SIM A7, FS O19) |
| Wave | 3 |
| Mock service | `mocks/data-warehouse/` (`mock-specifications/warehouse-mock.md`) |
| Acts as | **The signed-in person who asks for the load** (FR-015, A-05, Q7). No service identity is added. The identity for work with **no user present** (for example a scheduled load) is **not yet decided: OI-03** (architect). SIM §3.2 lists "The service" for CON-21 to CON-26 ("Scheduled reads and approved loads"), and SIM-CON-06 and NFR-SEC-A11 conflict with it while a user is present |
| Owner | Tech lead (build); architect (catalogue entry) |
| Requirement IDs served | FR-001 to FR-004, FR-012 to FR-021; NFR-INT-03, 05, 07, 08 |
| Live in release | none (`release: "none"`, `status: "not_approved"`) |
| Approvals for the target (NFR-INT-02) | None. Live is out of scope |

## 2. Pattern and port

- **Pattern**: connector, called in process by the backend's warehouse-load gateway. IA-01 rows: "warehouse, database or reporting tool" and "hub access rules applied" (BFF + connector). The catalogue says `pattern: "connector"`, and the BFF gateway is the hub side of it. There is no direct call.
- **Port**: `WarehousePort` (`contracts/wider-backend-ports.md` §2).
- **Called by**: `services/bff/src/exports/warehouse-load-gateway.ts` (a test, F-047's sample call, or a later feature).

## 3. Operations

| Operation | Direction | Target endpoint | Sync or async | Idempotent? |
|---|---|---|---|---|
| `load` | write | `POST /warehouse/loads` | sync (≤ 5,000 rows) | Yes: the same `loadId` replaces (Q5) |
| `readLoadStatus` | read | `GET /warehouse/loads/{loadId}` | sync | Yes |
| `health`, `capabilities` | n/a | **No request**: from readiness and the breaker | sync | Yes |

There is no read-back of rows (FR-004). `load` and `readLoadStatus` take optional `CallLimits` that can only tighten the limits of §6.

## 4. Authentication and permissions

| Identity used | Type | Permission or scope | Register entry |
|---|---|---|---|
| Signed-in person | Delegated (simulated: identity-mock JWT with audience `urn:srih:mock:warehouse`; the hub sign-in token is refused) | None in Microsoft Graph. A real product's permission is named when a product is named | Not applicable (no Graph scope) |

In the hub, the person also needs the **export** right on each record (FS-ACC-02), and the export is logged before anything is sent (the gateway's job; ports §5).

## 5. Data

**Records never sent, whole** (data-model §3.3, in order): no scope or level; `restricted`; in a ring-fenced scope; any other scope than `network` or `retail-facing`; opinion columns hidden from the requester; any opinion value held.

| Canonical field | Data class | Sent to target? | Reason |
|---|---|---|---|
| Envelope: `sourceRecordId`, `sourceTable`, `scope`, `sensitivity`, `loadTime` | general | Only if `general` is approved | DS-12, DS-15 |
| General fields (data-model §3.2) | general | Only if approved | IA-16 |
| `responsiblePerson`, `escalatedTo` | general-personal | Only if approved | IA-16 |
| `summary`, `decisions`, `outcomes`, `description`, `closureNote`, `actions` | sensitive | Only if approved | IA-16 |
| `notes`, `stakeholderViews`, `sentiment` | opinion | **Never**, and a record holding one is not sent | P-06; plan-gate decision |
| A `restricted` record or field; a `prohibited` field | restricted, prohibited | **Never** | Handling table, DS-13 |

- **Data classes the target may receive (catalogue)**: none (`data_classes: []`). The connector is therefore `blocked`/`OI-01` and sends nothing. Tests use the test-only list `["general"]` (A-04).
- **Processing location**: not recorded (`"<must be Australia>"`), so it is treated as not Australia (P-01). Tests use a test-only `Australia`.

## 6. Limits and behaviour

| Item | Value | Source |
|---|---|---|
| Rate limit | Simulated: 1,000 a second (500 a user). T-RATE-01 uses 4 a minute. Outside simulated mode a limit must be given | P-03; no product named |
| Time-out | 8,000 ms an attempt; 30,000 ms a call | DEC-F042-08 |
| Retries and back-off | 2 retries; 500 ms doubling with jitter; Retry-After honoured; only for timeout, unavailable or throttled | IA-09 |
| Circuit breaker | 5 failed calls in a row, open for 30,000 ms; `BREAKER-OPENED` on the call that opens it | IA-10 |
| Batch size | 1 to 5,000 rows; none: no request; more: refused `LOAD-SIZE` | DEC-F042-06 |
| Freshness | Not applicable (no read-back) | — |

## 7. Errors

| Vendor response | Taxonomy | What the hub does |
|---|---|---|
| 400 | `bad_data` | Load not done; gateway reports it |
| 401 | `unauthorised` | Not done; no retry |
| 403 | `forbidden` | Not done |
| 404 on status | `not_found` | Reconciliation fails; `flow.failed` |
| 429 + Retry-After | `throttled` | Wait at least Retry-After, then retry; `throttled` when retries run out |
| 503 / refused | `unavailable` | Retry; breaker; `flow.failed` when it opens |
| No reply in 8,000 ms | `timeout` | Retry; the caller is never told the load completed |
| Reply breaks the contract | `bad_data` | Nothing passed on |

## 8. Modes

| Mode | Address (setting name) | Data | Available? |
|---|---|---|---|
| simulated | `CON24_ADDRESS` = `https://127.0.0.1:3448` | synthetic | Yes (blocked by OI-01 except in tests) |
| sandbox | — | — | **No sandbox exists** (SIM §3.2); refused |
| live | `CON24_ADDRESS` | real | Refused in every environment of this build (F-002 `selectConnectorMode`) |

## 9. Tests

| Test | Simulated | Sandbox |
|---|---|---|
| Contract (parity) | T-CTR-01 | None exists |
| Fault: down / slow / throttled / bad data / duplicate | T-FLT-01 to 05 | — |
| Classification filter and row rules | T-WH-03, T-WH-10, T-DCF-01 | — |
| No item lost on failure | T-WH-06, T-FLT-02 | — |
| One request identifier reaches the target's log | T-RID-01 | — |

## 10. What the simulation cannot prove

A real warehouse's load interface, batch and rate limits, its checksum method and its speed are not proven. Nor is its processing location, or whether it applies scope and sensitivity row-level security to the loaded rows. Real permission errors and whether a vendor has a sandbox are also unproven. Each must be shown against the named product (NFR-INT-11, CF-16, SYN-EXT-05).

## 11. Operations

- **Down**: the breaker opens, `flow.failed` is sent (`flowId=warehouse-load`), and the gateway returns `unavailable`. Nothing is queued or kept.
- **Replay**: the caller runs the same `loadId` again, which replaces the earlier rows.
- **Reconciliation mismatch**: `reconciliation_failed`, plus the `warehouse.load.reconciliation` line and `flow.failed`.
- **Recall**: none. A record later archived or restricted stays in earlier loads (RF-F042-04).

## 12. Certification checklist (ticked by a person before live; not in this build)

- [ ] Catalogue entry complete, with owner, data classes and residency (OI-01)
- [ ] Approvals for the target system recorded (NFR-INT-02)
- [ ] Contract approved and lint clean
- [ ] Mapping spec reviewed by the data owner
- [ ] Parity tests pass in simulated and sandbox
- [ ] All five fault modes tested; no item lost
- [ ] Permissions least privilege and in the register; identity for work with no user present decided (OI-03)
- [ ] Classification filter tested
- [ ] Telemetry visible end to end with the correlation ID
- [ ] Rate-limit headroom shown
- [ ] Threat model updated; security lead has reviewed
- [ ] Run book complete

Certified by: ____  Date: ____
