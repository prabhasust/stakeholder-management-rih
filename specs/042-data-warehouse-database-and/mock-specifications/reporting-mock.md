# Mock service specification (D15): reporting mock

Copied to `mocks/reporting-tool/SPEC.md` at implement. **Status**: Proposal for G3.

## 1. Identity

| Field | Value |
|---|---|
| Mock name | Reporting mock (`mocks/reporting-tool/`, HTTPS 127.0.0.1:3450) |
| Stands in for | `SYS-026` Reporting tool other than Power BI (SIM A10), a generic stand-in (A7) |
| Serves connector | `CON-26` |
| Wave | 3 |
| Version of this mock | 1.0.0 |
| Interface it copies | SIM v1.5 §5.12 (a typical dataset-push and report-status API) |

## 2. Operations offered

| Operation | Address and method it copies | Notes |
|---|---|---|
| `pushDatasetRows` | `POST /reporting/datasets/{datasetId}/rows` | Replaces the dataset's rows, one per `rowId`; an empty push empties it and the status becomes `no_data` (WM-06) |
| `readReportStatus` | `GET /reporting/reports/{reportId}` | `no_data`, `ready`, `refreshing` or `failed`, with a loopback link |
| Status, Description | `/_srih/status`, `/_srih/description` | "SIMULATED DATA" |

Contract file: `contracts/reporting-tool.openapi.yaml`.

## 3. State and seed

| What it holds | Seeded from | Reset returns it to |
|---|---|---|
| Report `RPT-EXEC-001` and dataset `DS-EXEC-001` | `sys-026` | Status `no_data`, dataset empty |
| The executive report's candidate rows from both scopes, with `mustExclude` marks on those never to be received | `sys-026` (SYN 8.3 Reporting tool row: "Rows from both scopes") | Seed |
| Run settings: `approvedDataClasses` | Test only | `[]` |

## 4. Access copy

| Rule copied | How |
|---|---|
| WM-01 | Signed-in person's identity-mock token with `aud` = `urn:srih:mock:reporting` only (401); no hub role: 403 |
| WM-02, WM-03, WM-04 | As the warehouse mock (ring-fenced, restricted, opinion and `mustExclude` marks). A received row outside the report's audience (Network, General) is also marked `outside-audience`, which gives early warning of a hub-side audience bug |

## 5. Fault modes

| Mode | Behaviour |
|---|---|
| Down | 503 |
| Slow | 10,000 ms delay |
| Throttled | 429, Retry-After 30 |
| Bad data | 502 with a malformed body, on both operations (IT-83) |
| Duplicate | A row is delivered twice. One row per `rowId` is kept |

## 6. What this mock leaves out

| Left out | Why it matters | Confirmed in sandbox by |
|---|---|---|
| The real tool's own sharing and row-level security for report viewers | FS-RPT-04 evidence must come from the real tool (CF-21) | A person, with a vendor test system (OI-02) |
| Refresh timing and asynchronous status | Status may lag a push | A person in sandbox |
| Real limits, latency and processing location | NFR-PERF-10, NFR-ARC-02 | A person; OI-01 |

## 7. Safety checks

- [ ] Holds synthetic data only
- [ ] Accepts mock tokens only; refuses a real token
- [ ] Lives under `mocks/`; not deployable
- [ ] Starts with the other mocks from one command, offline
- [ ] "SIMULATED DATA" marker on status and on the report link page

## 8. Tests

| Test | Result |
|---|---|
| Connector contract tests pass against the mock | T-CTR-01 |
| Each fault mode behaves as specified | T-MCK-02, T-FLT-*, T-RP-04 |
| A real-looking token is refused | T-ID-02 |
| Same contract tests give the same result in sandbox | T-PAR-01, run by a person once a vendor test system is named |
