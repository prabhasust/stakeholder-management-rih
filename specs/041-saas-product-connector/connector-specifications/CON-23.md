# Connector specification (D11): CON-23 SaaS product (generic)

**Status**: Proposal for G3. **Target**: SYS-017 "SaaS product (generic)" (catalogue 2.7.0: `pattern: "bff + connector"`, `acts_as: "service"`, `data_classes: []`, `residency: "<must be Australia>"`, `status: not_approved`, `release: none`). **Code**: `connectors/saas-product/`. **Contract**: `specs/041-saas-product-connector/contracts/saas-product.openapi.yaml` 1.0.0 (read by the mock too). **Source**: FR-001 to FR-017; SIM-CON-02, SIM-CON-06; CF-16; SAAS-02, SAAS-07.

| Item | Value |
|---|---|
| Operations | `sendRecord`, `readChangedRecords` (cursor paging, ≤ 20 pages), `health`, `capabilities`. No delete or other write |
| Identity | The hub's **service identity**: no user is present for scheduled reads and approved loads (SIM §3.2, CON-21 to CON-26). Every send still traces to a named user's recorded request (FR-012) |
| Credential | API key in `X-Api-Key`; simulated: made up at start-up, mock-only; sandbox/live: key vault (AZ-06), none exists (no product). Rotation: **every 90 days, or the vendor's schedule if shorter** (DEC-F041-12, decided) |
| Data classes it may send | Those SYS-017's catalogue entry lists: **none**. Every send refused `no_class_approved`. Never `prohibited`, `restricted`, `opinion`, `security`; never `linkedStakeholderRef` (OI-01). A field's class may be raised by the record's field-to-class map, never lowered (data-model §3) |
| Location | Simulated: Australia (mock hub). Sandbox/live: catalogue value; placeholder = not Australia → disabled |
| Limits (simulated, test-only) | 2,000 ms per attempt; 9,000 ms per call; 2 retries; 200 ms back-off with jitter; `throttled` when `Retry-After` does not fit the budget; breaker 5 / 30,000 ms; 10 per second; page 50 (DEC-F041-11). Real values when a product is named (SAAS-02) |
| Health | One probe read, no retry: `available`, `unavailable` or `unknown`; a disabled connector reports `disabled` and `unknown` (`contracts/saas-ports.md`) |
| Errors | 400, 413 → `bad_data`; 401 → `unauthorised`; 403 → `forbidden`; 404 → `not_found`; 409 → `conflict`; 429 → retry, then `throttled`; 502, 503, 504 or a refused connection → retry, then `unavailable`; any other 5xx → one call, `unavailable`, not retried by the call or by a job; breaker open → `unavailable` with no call; 408 or no reply in time → `timeout`; reply failing the contract → `bad_data` `reply_not_contract` |
| Modes | `simulated` (mock); `sandbox`: **no vendor test system exists for the generic product (SIM Q11)**, refused while the location is a placeholder; proof moves to the client's Test environment once a product is named (SIM-SBX-03); `live`: refused in every simulation environment; needs NFR-INT-02 approvals and NFR-INT-12 certification. Settings come from the `CON23_*` variables; outside simulated mode there are no default values, and a refused mode, location or missing setting gives a **disabled connector** that makes no call |
| Webhook signature rule | `SRIH-Signature: t=…,v1=HMAC-SHA256(secret, t.body)`; 300 s window; per-environment secret in the key vault (simulated: made up). A named product's own scheme replaces it here |
| Request id | `X-Request-Id` on every call (IA-15) |
| Telemetry | One span and the metrics `saas.calls`, `saas.call.duration`, `saas.call.retries` per call: target, operation, outcome, duration, retry count; no payload (FR-017, CF-11) |
| What the simulation cannot prove | A real product's interface, limits, speed, signature scheme, error bodies and processing location; access-rule evidence (NFR-INT-11) |
| Certification | Not started: live is out of scope (SIM-CON-09) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/saas-integration-standard.md` | 2.4.0 | `15442c41b388` |
