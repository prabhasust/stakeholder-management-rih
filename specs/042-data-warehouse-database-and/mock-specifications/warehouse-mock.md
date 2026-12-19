# Mock service specification (D15): warehouse mock

Copied to `mocks/data-warehouse/SPEC.md` at implement. **Status**: Proposal for G3.

## 1. Identity

| Field | Value |
|---|---|
| Mock name | Warehouse mock (`mocks/data-warehouse/`, HTTPS 127.0.0.1:3455) |
| Stands in for | `SYS-016` Data warehouse: the client's enterprise data warehouse (SIM A8), a generic stand-in (A7) |
| Serves connector | `CON-24` |
| Wave | 3 |
| Version of this mock | 1.0.0 |
| Interface it copies | SIM v1.5 §5.10 (a typical warehouse batch-load interface; no product named) |

## 2. Operations offered

| Operation | Address and method it copies | Notes |
|---|---|---|
| `submitLoad` | `POST /warehouse/loads` | Holds rows per `loadId`. The same `loadId` replaces (WM-05) |
| `readLoadStatus` | `GET /warehouse/loads/{loadId}` | Status, `rowCount`, `checksum` (`loadChecksum`) |
| Status | `GET /_srih/status` | Received loads and marks, "SIMULATED DATA" |
| Description | `GET /_srih/description` | Version, A7, rules, what is left out |

Contract file: `specs/042-data-warehouse-database-and/contracts/data-warehouse.openapi.yaml` (moves to `contracts/` at merge, API-01). The connector reads the same file.

## 3. State and seed

| What it holds | Seeded from | Reset returns it to |
|---|---|---|
| Loads received in the run (rows per `loadId`) | None at start (R-03) | Empty |
| The rows it may be sent, with `mustExclude` marks | `sys-016` (SYN 8.3 Data warehouse row; FR-026) | Seed |
| Run settings: `approvedDataClasses` (default `[]`), `failAfterRows` (default none), `reconciliationFault` (`extra_row` or `changed_value`; default none) | Test only | Defaults |

## 4. Access copy

| Rule copied | How |
|---|---|
| WM-01: only the signed-in person's identity-mock token for this mock | `verifyMockToken`, `aud` = `urn:srih:mock:warehouse`, and the `oid` in `seeded-hub-users.json`; otherwise 401. The hub sign-in token is refused. A seeded user with no hub role: 403 |
| WM-02: record every received field and class, before validation | Request log `fieldNames`, `dataClasses` and row ids |
| WM-03: never-receive marks | A row is marked when its seed item is `mustExclude`, its sensitivity is `restricted`, its scope is ring-fenced (seeded `access.ringFencedScopes`), or it carries an opinion field |
| WM-04: class not approved | A field whose class is outside the run's `approvedDataClasses` is marked |

The warehouse applies no per-user row filter. A real warehouse applies its own row-level security to *readers* (DS-12), which this mock does not copy.

## 5. Fault modes

| Mode | Behaviour |
|---|---|
| Down | 503 |
| Slow | 10,000 ms delay, then the normal reply |
| Throttled | 429, Retry-After 30 |
| Bad data | 502 with a malformed body |
| Duplicate | The last row of the batch is **delivered twice**; one row per `(loadId, sourceRecordId)` is kept, so the load reconciles (US6-5) |
| (Run setting) `failAfterRows: n` | Keeps the first n rows of the batch, then 503 (IT-81) |
| (Run setting) `reconciliationFault: "extra_row"` | Holds one extra row under a new id, so the count and checksum differ (T-WH-04) |
| (Run setting) `reconciliationFault: "changed_value"` | Alters one value of one held row, so only the checksum differs (DS-14) |

## 6. What this mock leaves out

| Left out | Why it matters | Confirmed in sandbox by |
|---|---|---|
| A real product's batch limits, staging and asynchronous completion | A load may be asynchronous and need polling | A person, when a product is named (no sandbox exists) |
| Row-level security for warehouse readers | DS-12 depends on it | The client's data team |
| The real checksum or reconciliation method | DS-14 | Product evidence |
| Real authentication and permissions | Identity for work with no user present (OI-03) | Architect |
| Processing location | NFR-ARC-02 | Catalogue entry (OI-01) |

## 7. Safety checks

- [ ] Holds synthetic data only
- [ ] Accepts mock tokens only; refuses a real token (T-ID-02)
- [ ] Lives under `mocks/`; no product code imports it; not in any deployable package (T-SEC-01)
- [ ] Starts with the other mocks from one command, with no tenant and no internet (T-STR-01)
- [ ] Carries the "SIMULATED DATA" marker on anything it returns for display (T-MCK-04)

## 8. Tests

| Test | Result |
|---|---|
| Connector contract tests pass against the mock | T-CTR-01 (at implement) |
| Each fault mode behaves as specified | T-MCK-02, T-FLT-* |
| A real-looking token is refused | T-ID-02 |
| Same contract tests give the same result in sandbox | Not applicable: no sandbox exists |
