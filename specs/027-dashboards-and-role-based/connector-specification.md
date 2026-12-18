# Connector specification (D11) — CON-10 Power BI (reports)

**Ready for review (G3).** Source: FR-013, FR-029 to FR-037; SIM-CON-01 to SIM-CON-10; SIM §5.16 Reports row, §13 Power
BI row; SYS-008 @ catalogue 2.7.0. Labels as `plan.md`. Identifiers as `data-model.md`.

## 1. Identity

| Item | Value |
|---|---|
| Connector | CON-10 "Power BI" (SIM v1.5 §3.2: "Gets the details needed to show a report to a viewer; reads refresh status"; acts as "The signed-in user") |
| Target | SYS-008 Power BI (catalogue 2.7.0, `kind: reporting`, `status: baseline`, `data_classes: ["general", "sensitive"]`) |
| Folder | `connectors/reports/` (production code); mock `mocks/reports/` (test-only, `mock-specification.md`) |
| Version | 1.0.0; copies the interface in `contracts/reports-powerbi.openapi.yaml` 1.0.0 **[Confirm]** |
| Owner | Tech lead |

## 2. Pattern and port

BFF + connector (IA-01 rows "hub access rules must apply", "Sensitive or higher, or ring-fenced", "reporting tool",
"target throttles"). Port `ReportsPort` 1.0.0 (`contracts/reports-port.md`). The web app never calls the reporting service
and no report is embedded (ADR-F027-01, NFR-INT-06): the hub draws every view from the rows this connector returns.

## 3. Operations

| Operation | What it does | Vendor call |
|---|---|---|
| `getReportDetails` | The report's id, name and dataset id, as the viewer | `getReportInGroup` |
| `getViewerRows` | The rows of one dataset table the viewer gets under the service's row-level security; one fixed query `EVALUATE '<Table>'` (ADR-F027-02); vendor keys mapped to hub columns; duplicate rows removed | `executeQueries` |
| `getRefreshStatus` | The last refresh's end time and whether it failed | `getRefreshHistory` (`$top=1`) |
| `health` | Reachability; asks for no report and no row (SIM-CON-04) | mock `GET /_srih/health`; sandbox: TLS and an unauthenticated call answered 401 **[Confirm]** |
| `capabilities` | `["getReportDetails", "getViewerRows", "getRefreshStatus", "health", "capabilities"]` | none |

No operation creates, changes or deletes anything in the reporting service, exports a file through it, sends anything to
a person, or reaches any other system (FR-029, FR-035). Exports are written by the hub (ADR-F027-03), so SYS-008's
`purpose` stays true.

## 4. Authentication and permissions

- Every call carries the signed-in viewer's delegated token: in simulated mode a mock JWT from the identity mock (F-004)
  carrying the viewer's scopes and clearances; in sandbox the token the BFF obtains on behalf of the viewer for the Power BI
  service audience. The port refuses a `service` identity (`forbidden`) and makes no call without a user; there is no
  fallback to any other identity (FR-013, SIM-CON-06, MS-24).
- Delegated permissions: Power BI service `Report.Read.All` and `Dataset.Read.All` **[Confirm names]**. Not in the
  register (**Observed** `graph-permission-register.yaml` 2.7.0 has no Power BI entry; OI-01, DEC-F027-07).
  `CON10_PERMISSION_APPROVED` stays unset until a person approves them; sandbox and live are refused until then (FR-037).
- The connector holds no secret, key or application permission, and never logs a token. **The on-behalf-of exchange is
  not the connector's**: in sandbox the BFF exchanges the viewer's hub token for a Power BI token with its existing
  confidential-client credential (the F-019 S7 pattern). Its controls (one audience, token kept in memory only until
  `exp`, credential used only for the exchange) are threat S-03 in `threat-model.md`, checked by a person before the
  first sandbox run (T-OBO-01).

## 5. Data

| Direction | Fields | Classes |
|---|---|---|
| Out | group, report and dataset ids; the fixed query `EVALUATE '<Table>'`; `serializerSettings.includeNulls`; `$top=1`; request id (`x-ms-client-request-id`); the mock run header when the settings hold it | all `general`. No filter value, name or record content is ever sent (ADR-F027-02) |
| In | report id, name, dataset id; rows of the eight `x-dataset` tables; refresh `status`, `endTime`; error `code` | every column `general` (`data-model.md` §3); error `message` classed `restricted` and never logged or shown (DEC-F027-11) |

**Where the classes come from (API-09).** Every field, parameter, header and dataset column of
`contracts/reports-powerbi.openapi.yaml` carries `x-data-class`. `connectors/reports/mapping.ts` builds the data-class map
from those values when it loads the contract, as F-005's `connectors/record-store/mapping.ts` does; no class is written a
second time in code, and a field without `x-data-class` fails the load (T-DCF-01).

F-002's `filterDataClasses` (exact match, **Observed** `connectors/shared/data-class-filter.ts:17`) runs before every send
with SYS-008's approved classes (`general`, `sensitive`). **Location passed to the filter**: in simulated mode `index.ts`
passes `"Australia"` (the mock is on loopback on the same machine, as F-019 and F-005 do); in sandbox it passes
`CON10_PROCESSING_LOCATION`, and anything other than `Australia` makes the filter refuse every send (the factory refuses
sandbox first, §8). **On receipt**, `mapping.ts` reads each row with the `x-dataset` schema of the table the query named:
a key the schema does not list, a value outside its type, or a column whose class is not `general` gives `bad_data`
(FR-012). No `public`, `general-personal`, `opinion` or `restricted` column exists in the dataset (DEC-F027-05).

## 6. Limits and behaviour (all **Proposal**, DEC-F027-06)

| Item | Value |
|---|---|
| Attempt time limit | 4,000 ms (setting `CON10_ATTEMPT_TIMEOUT_MS`, 1,000 to 4,000) |
| View budget | 9,000 ms for all CON-10 calls of one view (given by the BFF; the eight table reads, the details and refresh reads run in parallel) |
| Retries | 1, only while the budget leaves at least one attempt. Retried: a time-out of the attempt, 429, 502, 503, 504. **Not retried**: 400, 401, 403, 404, 500, a malformed reply, connection refused or reset (IA-09; connection refused is an **Assumption**, most restrictive, as F-019). F-002's retry loop decides on the category alone, so the call handed to it throws only the retryable failures and returns the others as a failure result (`reports-port.md` "Retry rule") |
| Back-off | 250 ms doubling, 20% jitter |
| Retry-After | honoured, in seconds or as an HTTP date (F-002 `parseRetryAfter`, **Observed** `connectors/shared/retry.ts:35`); when ≥ the time left → `throttled` at once |
| Breaker | opens after 5 failed calls in a row, for 30,000 ms; while open → `unavailable` at once, no call made. **Counts only** `timeout`, `unavailable`, `throttled` (IA-10); `bad_data`, `unauthorised`, `forbidden`, `not_found` and successes do not count; a success sets the count to zero |
| Request limit | F-002 `createPerUserRateLimiter` (**Observed** `connectors/shared/rate-limiter.ts:36`; 50% of the configured limit per user), built in `index.ts` from `CON10_REQUEST_LIMIT`. Its refusals do **not** count toward the shared breaker (no call reached the service). Simulated: 1,000 per second (simulation only). Sandbox: set by a person from the vendor's published limits for Execute Queries **[Confirm]**, recorded in the sandbox evidence. Over the limit → `throttled` with the wait, no call made |
| Rows | at most `CON10_MAX_ROWS` (100,000) per table read **[Confirm the service's own limit]**; more → `bad_data`, never a cut reply |
| Reply size | at most `CON10_MAX_REPLY_BYTES` (50,000,000 bytes, **Proposal**) of body per table read, counted while reading; longer → `bad_data`, never a cut reply |
| De-duplication | a row whose every column equals an earlier row of the same reply is dropped (the `duplicate` fault; FR-030) |
| TLS | 1.2 or higher; https only |

## 7. Errors

As `contracts/reports-port.md` "Result":

| Vendor reply | Category | Retry? | BFF outcome (`data-model.md` §4.1) |
|---|---|---|---|
| 400 (bad query, row limit) | `bad_data` | No | 502 `bad_data` |
| 401 | `unauthorised` | No | 503 `unavailable`, never a hub 401 (DEC-F027-23) |
| 403 | `forbidden` | No | 503 `unavailable` |
| 404 (report or dataset) | `not_found` | No | 503 `unavailable` |
| 429 + Retry-After | `throttled` | within budget | 429 `throttled` |
| 500 | `unavailable` | No (IA-09) | 503 |
| 502, 503, 504 | `unavailable` | Yes, once | 503 after the retry |
| connection refused or reset | `unavailable` | No (**Assumption**) | 503 |
| no complete reply in the attempt | `timeout` | Yes, once | 504 `timeout` |
| body fails the contract; unknown key; column of another class | `bad_data` | No | 502 |
| more rows than `CON10_MAX_ROWS` | `bad_data` | No | 502 |
| the same row twice | de-duplicated; one row | — | the view, counted once |

## 8. Modes

| Mode | Address | Allowed when |
|---|---|---|
| simulated | `CON10_SIMULATED_URL` (`https://127.0.0.1:3449`) | always (the build's mode) |
| sandbox | `CON10_SANDBOX_URL` (`https://api.powerbi.com` **[Confirm]**) | a person sets it, and both: processing location `Australia` (OI-02, FR-034, NFR-003) and permission approved (OI-01, FR-037). Each missing condition is named in the refusal. The mock run credential set → refused |
| live | — | refused in every simulation environment (F-002 `selectConnectorMode`); never set by this feature |

Same code in every mode; only settings change (FR-034, IA-19).

**Settings** (`connectors/reports/settings.ts` reads these and nothing else; full list `data-model.md` §11):

| Variable | Default | Sandbox rule |
|---|---|---|
| `CON10_MODE` | `simulated` | `live` refused |
| `CON10_SIMULATED_URL` | `https://127.0.0.1:3449` | not used |
| `CON10_SANDBOX_URL` | not set | required, https only |
| `CON10_WORKSPACE_ID`, `CON10_REPORT_ID`, `CON10_DATASET_ID` | the seed's ids | required, set by a person |
| `CON10_PROCESSING_LOCATION` | not set (simulated passes `Australia`) | must be `Australia` |
| `CON10_PERMISSION_APPROVED` | not set | must be `true` |
| `CON10_ATTEMPT_TIMEOUT_MS` | 4,000 | 1,000 to 4,000 |
| `CON10_REQUEST_LIMIT` | 1,000 per second (simulation only) | required, from vendor limits **[Confirm]** |
| `CON10_MAX_ROWS` | 100,000 | 1 to 100,000 **[Confirm]** |
| `CON10_MAX_REPLY_BYTES` | 50,000,000 (**Proposal**) | 1 to 50,000,000 |
| `CON10_MOCK_RUN_CREDENTIAL` | the run credential | refused if set |

The mock run header `x-srih-mock-run` comes from an extra-headers map built in `index.ts` from
`CON10_MOCK_RUN_CREDENTIAL`; the client sends every header in the map with no mode check, and in sandbox the map is empty.

## 9. Tests

Contract tests in simulated mode (sandbox by a person, IT-40's sandbox half); one test per fault type (down; slow, 10 s;
throttled, 429; bad data; duplicate); a data-class filter test; a request-id test (FR-033). Also: retry set and breaker
set (T-FLT-06), Retry-After date form and `throttled` at once, per-user limit, mode selection and sandbox refusals
(T-MODE-01 to T-MODE-03), mapping (T-MAP-01), health asks for no row (T-OPS-01). Detail: `test-strategy.md` T-CTR-03,
T-FLT-01 to T-FLT-06, T-DCF-01, T-RID-01, T-MODE-01 to T-MODE-03, T-MAP-01, T-OPS-01, T-ID-01; by a person T-SBX-00,
T-SBX-01, T-OBO-01.

## 10. What the simulation cannot prove (SIM §13; FR-031)

- **Real row-level security** in the published dataset, and that its rules copy the hub's access rule (IT-18, IT-32).
- **Workspace-member bypass**: users with an edit role in the workspace are not subject to row-level security
  **[Confirm]**; only the sandbox check of the viewers' workspace roles shows they are Viewer only.
- **Rendering**: the mock returns details and rows only, never a drawn report (SIM §13); the hub draws the views, so there
  is no rendered report to prove.
- **Speed with real security applied** (NFR-PERF-04, FS O13): the 10-second target with the real service is the
  WVR-PERF-01 end-to-end pass and the sandbox suite.
- **The theme in Power BI**: that the generated theme file applies as intended in the service (FR-024).
- **Real Execute Queries limits and reply shape**: rows per query, requests per minute, the `"<Table>[<column>]"` key form
  and whether one query per request is the rule (DEC-F027-10).
- **Refresh behaviour** of the real dataset (timing of refreshes from Dataverse, the failed-refresh shape).
- **Processing location** of the capacity (OI-02).

Evidence for these comes only from the sandbox suite, run by a person (NFR-INT-11, P18).

## 11. Operations

Payload-free diagnostic per call (operation, table, outcome, duration, retries, row count, request id; never a row, a
token or a vendor error message). Health through `health()`. No run book entry beyond F-011's until hosted.

## 12. Certification checklist (for a person before live, NFR-INT-12, SIM-CON-09)

- Delegated permissions approved in the register (OI-01, DEC-F027-07).
- Capacity region recorded `Australia` in the catalogue (OI-02).
- The published dataset holds **exactly** the tables and columns of `x-dataset` in `contracts/reports-powerbi.openapi.yaml`:
  no name, owner id, hidden field, description, note, status rating or restricted row (FR-011, FR-012).
- The dataset's row-level security roles give each kind of viewer what the row rules of `data-model.md` §6 give, and no
  restricted row to anyone.
- Every viewer holds only the Viewer role in the workspace (no Admin, Member or Contributor), so row-level security
  applies **[Confirm]**.
- The tenant setting that allows the Execute Queries REST API is enabled for the viewers **[Confirm name]**.
- Each `CON10_*` flag recorded in the sandbox evidence with who set it and the record entry it rests on.
- Vendor facts confirmed (DEC-F027-10); the sandbox request limit and row limit set from the vendor's published limits.
- Sandbox contract tests, IT-18 and IT-32 passed for the fixed test viewers' sandbox counterparts; T-OBO-01 passed
  (security lead).
- The theme file applied to the report and checked against the tokens (FR-024).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `connectors/shared/retry.ts` (observed only) | F-002 | `32e3f5ef86fb` |
| `connectors/shared/rate-limiter.ts` (observed only) | F-002 | `3aa95822eba0` |
| `connectors/record-store/mapping.ts` (data-class map from the contract, observed only) | F-005 | `ce61ebfa7cb1` |
| `connectors/shared/data-class-filter.ts` | F-002 | not hashed (read for names) |
