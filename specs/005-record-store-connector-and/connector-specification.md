# Connector specification — CON-08 record store connector (D11)

**Status**: Ready for review (G3). After approval, `connectors/record-store/SPEC.md` points here; this file is the one copy. Values marked **Proposal** are this plan's; the architect confirms them at G3.

## 1. Identity

| Field | Value |
|---|---|
| Connector name | Record store connector |
| Connector ID | `CON-08` |
| Target system | `SYS-006` Dataverse |
| Wave | 1 |
| Mock service | Records mock, `mocks/record-store/` (mock-specification.md) |
| Acts as | The signed-in user, so the store's row and column security apply (MS-18, CF-06; catalogue `acts_as`). A service identity is refused |
| Owner | Architect (connector); data owner reviews `mapping.md` |
| Requirement IDs served | FR-001 to FR-012, FR-043; NFR-001 to NFR-003; catalogue SYS-006 `requirement_ids`: FS-ACC-03, FS-ACC-04, FS-ACC-05 |
| Live in release | Catalogue `release: F`. In this build: simulated, and sandbox by a person; never live |
| Approvals for the target | Microsoft 365 and Power Platform baseline (NFR-INT-01); catalogue `status: baseline` |

## 2. Pattern and port

- Pattern: BFF + connector. IA-01 rows: "hub access rules must be applied to the result" and "data is Sensitive or higher, or ring-fenced".
- Port: `RecordStorePort` (contracts/record-store-port.md).
- Called by: `services/bff/src/records/records-gateway.ts`. Later, background work without a user would need a listed service identity and a separate decision (P6); not in F-005.

## 3. Operations

| Operation | Direction | Target endpoint (contract `operationId`) | Sync or async | Idempotent? |
|---|---|---|---|---|
| `health` | read | `readRecord` on a fixed `srih_settings` row | sync | yes |
| `capabilities` | — | none | sync | yes |
| `createRecord` | write | `PATCH /{set}({id})` + `If-None-Match: *` (`writeRecord`) | sync | yes (connector-made id, R-06) |
| `readRecord` | read | `GET /{set}({id})` (`readRecord`) | sync | yes |
| `listRecords` | read | `GET /{set}` (`listRecords`) | sync | yes |
| `updateRecord` | write | `PATCH /{set}({id})` + `If-Match` (`writeRecord`) | sync | yes (version + read-back, R-06) |
| `archiveRecord` | write | `PATCH /{set}({id})` `statecode: 1` + `If-Match` | sync | yes |
| `associate` | write | `POST /{set}({id})/{nav}/$ref` (`associateRecords`) | sync | yes (associating twice leaves one association [Confirm]) |
| `searchRecords` | read | `POST /api/search/v2.0/query` (`searchRecords`) | sync | yes |
| `listChangesSince` | read | `GET /{set}` with `Prefer: odata.track-changes` | sync | yes |
| `readChangeHistory` | read | `GET /audits` (`readChangeHistory`) | sync | yes |
| (hard delete) | — | not offered, never called (**Decision** Q2) | — | — |

**What each operation covers**

- **Keyword search** (CHK018, **Decision** option A): searches the name, title and subject column of each of the seven tables and free text whose class is `general` or `sensitive` (interaction summary, decisions and outcomes; issue state of play and description; commitment description and closure note; risk description and actions; the body of a position's versions, which returns the position). It never searches an `opinion` column or `restricted` free text, and never returns an archived record. The store ranks the results; a call returns at most 100, and the caller pages with the cursor (`skip`). The search `Count` counts only records the user may see.
- **Changes since a point** (CHK022): the point is the store's change token. Because no record leaves a scope (RS-13), the only records that appear as changed through a loss of visibility are archived ones, in the store's order.
- **Archive** (CHK023, **Decision** option A): no restore, no cascade to children or links; an archived row is listed only with `includeArchived` and is not searched.
- **Change of scope or sensitivity** (CHK020, **Decision** option B): `updateRecord` refuses `scope` or `sensitivity` in `changes` before any call, with `bad_data` naming the field and `ruleId` RS-13; the store refuses it from any other writer. F-006 designs who may change them.
- **Several records** (CHK042, **Decision** option A): every operation takes one record. Several links for one meeting are several calls with a result each; there is no all-or-none batch. The caller repeats the calls that failed. F-013 is told of this limit.

## 4. Authentication and permissions

| Identity used | Type | Permission or scope | Register entry |
|---|---|---|---|
| Signed-in hub user | Delegated | Dataverse `user_impersonation` for the environment; the user's own security roles, owning-team memberships and column profiles decide the result | Not a Graph scope, so not in `graph-permission-register.yaml`. Recorded here for the security lead. The token exchange (on-behalf-of) is F-004 |
| Simulated mode | Run-bound mock token (`MOCK-TOKEN-…`) from the F-002 framework | Seeded user's scopes, clearance and column profile | — |

No secret is held by this connector. CF-05 (key vault) applies to the BFF's own credential for the token exchange, which is F-004 and F-011.

## 5. Data

| Canonical field | Data class | Sent to target? | Reason |
|---|---|---|---|
| Every field in data-model.md §4 | its class | Yes | SYS-006 is approved for `public`, `general`, `general-personal`, `opinion`, `sensitive`, `restricted`, `security` (**Decision** Q4, compliance owner, 2026-12-01) |
| A field with no class, or class `prohibited` | — | No; dropped and its name logged (CF-09) | IA-16 |
| The nine former OI-02 fields | sensitive (interaction summary, decisions, outcomes; issue description; commitment description, closure note; risk actions; briefing pack body), restricted (capture item proposed summary and fields; migration row data), general (knowledge session transcript link), the class of the target field (AI suggestion suggested value) | Yes | **Decision** DEC-F005-03 (compliance owner, 2026-12-01); the class is looked up per target field in the canonical model |
| The standard Contact table's prohibited-data columns | `prohibited` | No: not mapped, cannot be read or written through the connector | **Decision** DEC-F005-04 (2026-12-01); securing them in the real store is the Dataverse solution feature (DEC-F005-02) |

- Data classes the target may receive: the seven above. **Observed**: the catalogue lists all seven, including `public` (commit `bdacbb6`). A person has merged the base branch into the feature branch (**Observed**: `bdacbb6` is an ancestor of HEAD; DEC-F005-14), and T001 re-checks it. A test compares `settings.ts` with the catalogue so any drift fails.
- Processing location: Australia geography (catalogue SYS-006 `residency`). `settings.ts` records `"Australia"`; anything else stops the factory (FR-011, CF-12).

## 6. Limits and behaviour

| Item | Value | Source |
|---|---|---|
| Rate limit | **No product value**: the SYS-006 catalogue entry has no limit, so Story 6 scenario 10 and P-RATE-01 move to F-036 (**Decision** DEC-F005-05). The limiter is built and unit-tested with a test-only limit; it enforces 50% of the configured limit per user token | NFR-PERF-10, CF-07; Microsoft Learn service-protection limits [Confirm] |
| Time limit | 8,000 ms per attempt (this is the limit FR-006 means, **Decision** CHK017 option A); 30,000 ms per call across attempts | **Proposal** (R-07); shorter than the 10 s slow mode (FR-006) |
| Retries and back-off | At most 2 retries; 500 ms doubling with jitter; never sooner than `Retry-After`; if `Retry-After` exceeds the remaining budget, return `throttled` at once. **A write whose attempt times out is not retried inside the call** (its outcome is unknown; a later repeat of the same call completes once under R-06); reads and throttled calls retry within the budget | IA-09; **Proposal** values; CHK017 |
| Same change, exactly once (CHK015, **Decision** option A) | The unit is one call and its own retries: the connector makes the record id once per call and a retry carries the same id; update and archive carry the same `If-Match` version. **Limit**: two separate calls are two changes, so a user who presses save twice makes two records. F-013 must prevent a double submit (disable the control while a save is in flight) | R-06; FR-005, SC-004 (never reported saved unless saved, never saved twice) |
| Circuit breaker | Opens after 5 consecutive `unavailable` or `timeout`; open 30,000 ms | IA-10; **Proposal** values |
| Page size | 1 to 100 records (`Prefer: odata.maxpagesize`) | API-05 input limit; **Proposal** |
| Search | keyword 1 to 100 characters; `top` 1 to 100 | contract |
| Freshness | No cache; every read goes to the store (IA-12) | QP-18 |
| Prerequisites on the store | Change tracking on each table; Dataverse search on; auditing on | R-09, R-10, FR-028 |

## 7. Errors

| Vendor response | Taxonomy | What the hub does |
|---|---|---|
| 400 with `SRIH:<rule>:<column>` (RS-01 to RS-08, RS-13) | `bad_data` + `fieldName`, `ruleId` | Caller shows which field (F-013) |
| 400 other; body failing the contract | `bad_data` | Content not passed on |
| 401 | `unauthorised` | Caller signs the user in again (F-004) |
| 403 | `forbidden` | Not retried |
| 404 | `not_found` | Same for missing and hidden, for read by id and for change history (never an empty list) |
| 412 on create | success if the id is now readable, else `conflict` | R-06 |
| 412 on update or archive | success if the record already holds the values sent, else `conflict` | FR-043 |
| 429 + `Retry-After` | `throttled` (after retries) | Wait at least `Retry-After` |
| 503 / connection refused / circuit open | `unavailable` | No queue, no copy (D12) |
| No reply within the attempt limit | `timeout` | Never reported saved |
| Same row twice in one page | — | Returned once |

## 8. Modes

| Mode | Address (setting name) | Data | Available? |
|---|---|---|---|
| simulated | `CON08_SIMULATED_URL` (default `https://127.0.0.1:3443`), `CON08_SIMULATED_CA_PATH` | synthetic | Yes; agents and CI |
| sandbox | `CON08_SANDBOX_URL` (set by a person; no default) | synthetic | By a person in the UST simulation tenant |
| live | `CON08_LIVE_URL` (never set in this repository) | real | Client environments only; refused in developer, simulation and sandbox environments (F-002 `selectConnectorMode`) |

The mode is `CON08_MODE`, one setting per environment (SIM-PRN-04); the package is the same in every mode (IT-41). An `http://` address is refused in every mode (NFR-002).

## 9. Tests

| Test | Simulated | Sandbox |
|---|---|---|
| Contract (parity) | T-CTR-01, T-OPS-* | Same tests, run by a person (T-PAR-01) |
| Fault: down / slow / throttled / bad data / duplicate | T-FLT-01 to T-FLT-05 | Throttling only, where the tenant allows (person) |
| Classification filter | T-DCF-01 | T-DCF-01 (person) |
| No item lost on failure | T-FLT-01 to T-FLT-03 | — |
| One request identifier reaches the target's log | T-RID-01 (mock log) | Person checks the store's trace [Confirm header] |

## 10. What the simulation cannot prove (SIM-PRN-09, SIM §13)

- That the real store enforces row, column and team access as the mock's copy does (SIM §13 row "Access rules on real Microsoft services"; NFR-INT-11).
- That the real store enforces RS-01 to RS-05 and RS-07 (until DEC-F005-02 places them; ADR-001).
- Real service-protection limits, timing and headroom (NFR-PERF-10).
- Search relevance, and whether real search ever matches a secured column for a user without the profile.
- Seven-year audit retention and that no hub role can change audit (NFR-DAT-02).
- Whether a hidden record's read by id returns 404 or 403 on the real service.
- Real ring-fencing rules: the scopes are placeholders (A-02).

## 11. Operations

- **How to tell it is down**: `health()` returns `unavailable`; diagnostics show `unavailable` or `timeout` outcomes and the circuit opening.
- **What the hub does meanwhile**: refuses to save, says so, and keeps nothing; the screen keeps the input (F-013).
- **How to replay failed items**: nothing is queued, so there is nothing to replay; the user saves again, and a repeat of the same call completes once. A second press of save is a second call (see "Same change, exactly once" in §6), which F-013 prevents.

## 11a. Facts still to confirm (DEC-F005-15, **Decision** tasks gate feedback #1)

A person confirms each against the vendor's documentation before the first sandbox run, not before G4 (this replaces CHK050 option A). The records mock is built to the shapes this specification states. Until then each stays marked **[Confirm]** and none is treated as confirmed. **Observed**: Microsoft Learn was not reachable from the agent session.

| Fact | Where it is used | Status |
|---|---|---|
| Web API version v9.2 and search v2.0 | Contract header, mock specification §1 | [Confirm] |
| Search request and response shape | Contract `/query` | [Confirm] |
| Audit action codes for create, change, archive | Contract `AuditEntry` | [Confirm] |
| Header the service records as the request identifier | Contract `ClientRequestId`, T-RID-01 | [Confirm] |
| 404 (not 403) for a read by id of a record the user may not see; and for the audit of one | §7, §10 | [Confirm] |
| Service-protection limits per user | §6, Q6 | [Confirm] |
| Associating twice leaves one association | §3 | [Confirm] |

## 12. Certification checklist (ticked by a person; not by this plan)

- [ ] Catalogue entry complete, with owner, data classes and residency
- [ ] Approvals for the target system recorded
- [ ] Contract approved and lint clean
- [ ] Mapping spec reviewed by the data owner
- [ ] Parity tests pass in simulated and sandbox
- [ ] All five fault modes tested; no item lost
- [ ] Permissions least privilege and in the register
- [ ] Classification filter tested
- [ ] Telemetry visible end to end with the correlation ID
- [ ] Rate-limit headroom shown
- [ ] Threat model updated; security lead has reviewed
- [ ] Run book complete

Certified by: ____  Date: ____

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/D11-connector-specification.md` | 2.7.0 | `8723d607710c` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 (this checkout) | `54fc883f1800` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `specs/005-record-store-connector-and/spec.md` | G2-approved, changed by plan gate feedback #1 | `00f0192541f6` |
