# Connector specification (D11): CON-26 reporting tool connector

Copied to `connectors/reporting-tool/SPEC.md` at implement. **Status**: Proposal for G3.

## 1. Identity

| Field | Value |
|---|---|
| Connector name | Reporting tool connector (`connectors/reporting-tool/`) |
| Connector ID | `CON-26` |
| Target system | `SYS-026` Reporting tool other than Power BI (a generic stand-in; SIM A10) |
| Wave | 3 |
| Mock service | `mocks/reporting-tool/` (`mock-specifications/reporting-mock.md`) |
| Acts as | **The signed-in person who asks for the push** (FR-015, A-05). No service identity is added. The identity with no user present is **not yet decided: OI-03** (SIM §3.2 "The service" conflicts with SIM-CON-06) |
| Owner | Tech lead (build); architect (catalogue entry) |
| Requirement IDs served | FR-009 to FR-021 |
| Live in release | none |
| Approvals for the target | None. Live is out of scope |

## 2. Pattern and port

- **Pattern**: connector, called by the backend's report-push gateway, which applies the audience and requester rules first. IA-01 rows: "reporting tool" and "hub access rules applied".
- **Port**: `ReportingPort` (`contracts/wider-backend-ports.md` §4). The port has **no access rule** and no audience parameter (CF-04, FR-009).
- **Called by**: `services/bff/src/exports/report-push-gateway.ts`.

## 3. Operations

| Operation | Direction | Target endpoint | Sync or async | Idempotent? |
|---|---|---|---|---|
| `pushRows` | write | `POST /reporting/datasets/{datasetId}/rows` | sync (≤ 5,000 rows) | Yes: the push replaces the dataset (DEC-F042-17) |
| `readReportStatus` | read | `GET /reporting/reports/{reportId}` | sync | Yes |
| `health`, `capabilities` | n/a | **No request**: from readiness and the breaker | sync | Yes |

Every push is a **full snapshot**; there is no change point.

## 4. Authentication and permissions

| Identity used | Type | Permission or scope | Register entry |
|---|---|---|---|
| Signed-in person | Delegated (simulated: identity-mock JWT with audience `urn:srih:mock:reporting`; the hub sign-in token is refused) | Named when a product is named | Not applicable |

In the hub, the person must be able to see the whole audience and hold the export right (ports §5).

## 5. Data

As CON-24 §5 for the `commitment` and `risk` fields (data-model §3.2) and the same whole-record rules (restricted, ring-fenced, opinion; plus any other table is left out): `opinion`, `restricted` and `prohibited` are never sent. The catalogue approves no class, so the connector is `blocked`/`OI-01`. The location is not recorded.

## 6. Limits and behaviour

As CON-24 §6, except the batch: 0 to 5,000 rows. **An empty snapshot is sent and empties the dataset.** The gateway makes no call only when it refuses the person (US3-7). More than 5,000 is refused.

## 7. Errors

| Vendor response | Taxonomy | What the hub does |
|---|---|---|
| 400 | `bad_data` | Not done; reported |
| 401 | `unauthorised` | Not done |
| 403 | `forbidden` | Not done |
| 404 | `not_found` | Unknown report or dataset |
| 429 | `throttled` | Wait and retry |
| 503 | `unavailable` | Retry; breaker; `flow.failed` |
| Timeout | `timeout` | Retry; never reported as done |
| Malformed reply (bad-data mode) | `bad_data` | Nothing passed on; `flow.failed` (`flowId=report-push`); the hub carries on (FR-011) |

## 8. Modes

| Mode | Address | Data | Available? |
|---|---|---|---|
| simulated | `CON26_ADDRESS` = `https://127.0.0.1:3457` | synthetic | Yes (blocked by OI-01 except in tests) |
| sandbox | `CON26_ADDRESS`, enabled only while `CON26_SANDBOX_SYSTEM` names a vendor test system | synthetic | Not yet: no system is named (OI-02, SIM Q11). A person runs it |
| live | `CON26_ADDRESS` | real | Refused |

## 9. Tests

| Test | Simulated | Sandbox |
|---|---|---|
| Contract (parity) | T-CTR-01 | T-PAR-01, run by a person when a vendor test system exists |
| Fault: down / slow / throttled / bad data / duplicate | T-FLT-01 to 05, T-RP-04 | Person |
| Classification filter | T-RP-02, T-DCF-01 | Person |
| No item lost on failure | T-FLT-02 (a repeated push leaves one row per report row) | Person |
| One request identifier reaches the target's log | T-RID-01 | Person |

## 10. What the simulation cannot prove

A real reporting tool's dataset interface, its refresh behaviour and status values, and its row limits and speed are not proven. Nor is whether its own sharing and row-level security honour the audience (FS-RPT-04 evidence comes from the real tool; CF-21 and NFR-INT-11), or its processing location.

## 11. Operations

- **Down**: breaker and `flow.failed`; the report keeps its last rows.
- **Replay**: run the push again, which replaces the dataset's rows.
- **Malformed replies**: `bad_data` and `flow.failed`.

## 12. Certification checklist

As CON-24 §12. In addition: the report's audience in `report-audiences.json` is checked against the tool's own sharing.

Certified by: ____  Date: ____
