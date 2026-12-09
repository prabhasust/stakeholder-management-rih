# ReportsPort 1.0.0 — the in-process interface of CON-10

**Ready for review (G3).** Source: FR-013, FR-029, FR-030, FR-034 to FR-037; SIM-CON-04, SIM-CON-05; IA-09, IA-10.
`connectors/reports/port.ts`. The only way hub code reaches SYS-008 (P4). Built on F-002's connector framework
(`connectors/shared`). Identifiers as `data-model.md`.

## Operations

| Operation | Input | Success value | Vendor call (`reports-powerbi.openapi.yaml`) |
|---|---|---|---|
| `getReportDetails(caller)` | the caller (§Identity) | `{reportId, name, datasetId}` | `getReportInGroup` |
| `getViewerRows(caller, table)` | `table`: one of the eight `ReportTable` names (`data-model.md` §3) | `{table, rows: ReportRow[]}`, each row with the hub's column names (the vendor key `<Table>[<column>]` mapped by `mapping.ts`), duplicates removed | `executeQueries` with `EVALUATE '<table>'` |
| `getRefreshStatus(caller)` | the caller | `{lastRefreshAt: string \| null, lastRefreshFailed: boolean}` (`Failed` → true; `Completed` → false; `Unknown`, `Disabled` or no entry → `lastRefreshAt: null`, `lastRefreshFailed: false`) | `getRefreshHistory` with `$top=1` |
| `health()` | none | `{reachable: boolean}`; asks for no report and no row (SIM-CON-04) | simulated: mock `GET /_srih/health`; sandbox: a TLS connection and an unauthenticated call answered 401 **[Confirm]** |
| `capabilities()` | none | `["getReportDetails", "getViewerRows", "getRefreshStatus", "health", "capabilities"]` | none |

No operation creates, changes or deletes anything in the reporting service, sends anything to a person, or reaches any
other system (FR-029, FR-035).

## Identity

`caller` is `{ kind: "user", hubUserId, token, requestId }`. A `service` identity, or a call with no user, is refused
`forbidden` before any call is made (FR-013, P6). There is no fallback to any other identity. The token is the viewer's
mock JWT in simulated mode and the BFF's on-behalf-of token for the Power BI service in sandbox (connector specification
§4). The connector never logs a token.

## Result

F-002's `ConnectorResult`. Failure categories: the nine of `SHARED_ERROR_CATEGORIES` (**Observed**
`connectors/shared/result.ts:4`): `unauthorised`, `forbidden`, `not_found`, `conflict`, `throttled`, `unavailable`,
`timeout`, `bad_data`, `duplicate` (the last is never returned: a duplicate row is removed, not refused).

| Vendor reply | Category | Retried? |
|---|---|---|
| 400 (bad query, row limit) | `bad_data` | No |
| 401 | `unauthorised` → BFF `unavailable` 503 ("Dashboards are not available right now") and a payload-free diagnostic; never a hub 401 (the viewer is signed in to the hub) | No |
| 403 | `forbidden` → BFF `unavailable` 503, as 401 | No |
| 404 (report or dataset not found) | `not_found` → BFF `unavailable` 503 | No |
| 429 + Retry-After | `throttled` | Yes, while time is left; Retry-After ≥ time left → `throttled` at once |
| 500 | `unavailable` | No (IA-09) |
| 502, 503, 504 | `unavailable` | Yes, once |
| connection refused or reset | `unavailable` | No (**Assumption**, most restrictive, as F-019) |
| no complete reply within the attempt limit | `timeout` | Yes, once |
| body fails the contract (a row key the table's schema does not list, a value outside its type, a column class other than `general`) | `bad_data` | No |
| more rows than `CON10_MAX_ROWS` | `bad_data` | No |
| reply body longer than `CON10_MAX_REPLY_BYTES` (50,000,000 bytes, **Proposal**; counted while reading, the read stops at the limit) | `bad_data` | No |

**Retry rule.** F-002's `retryConnectorCall` decides on the category alone (**Observed** `retry.ts:67`), so the call
handed to it throws only the retryable failures (a time-out of the attempt, 429, 502, 503, 504) and returns every other
failure as a result, as F-019 does. One retry, back-off 250 ms doubling with 20% jitter, within the view budget.

**Breaker rule.** One `CircuitBreaker` per connector instance: opens after 5 failed calls in a row, for 30,000 ms,
counting only `timeout`, `unavailable` and `throttled` (IA-10); while open, every call is `unavailable` at once with no
call made; a success sets the count back to zero.

**Request limit.** F-002 `createPerUserRateLimiter` (**Observed** `rate-limiter.ts:36`), built in `index.ts` from
`CON10_REQUEST_LIMIT`: over the limit → `throttled` with the wait, no call made. A refusal of the per-user limiter is
**not** a failed call of the service: it does not count toward the shared breaker (only a `timeout`, `unavailable` or
`throttled` answer that came from a call to the service counts), so one user over their own limit cannot open the
breaker for every other user (T-FLT-07).

**Time.** Attempt limit `CON10_ATTEMPT_TIMEOUT_MS` (4,000 ms; at most 4,000); the BFF gives each view a budget of
9,000 ms for all its CON-10 calls, which run in parallel (DEC-F027-06). A retry is not started when the time left in the
budget is shorter than one attempt; the call then ends with the failure it had.

## Data classes

`mapping.ts` builds the class of every vendor field, parameter and dataset column from the contract's `x-data-class`
when it loads the file (as F-005's `mapping.ts`, **Observed** line 98; API-09). Before a send, F-002's
`filterDataClasses` checks the outgoing fields against SYS-008's approved classes (`general`, `sensitive`), with the
location `Australia` in simulated mode (loopback) and `CON10_PROCESSING_LOCATION` in sandbox. On receipt, every column
of every row must be a column the table's schema lists, of class `general`; anything else is `bad_data` (FR-012).

**Class of a row's subject and title.** Q1 option A sends rows of sensitive records, so SYS-008 receives `general` and
`sensitive` data (catalogue `data_classes: ["general", "sensitive"]`), recorded for CON-10 and SYS-008 in the plan's
processing-location rows. The class of the `subject` and `title` columns follows the row's `dataClass`. A `dataClass`
other than `general` or `sensitive` is `bad_data` (as is a row of either class that fails §4.3 later); the hub's own
second check (data-model §4.3) still decides whether the viewer may see the row.

## Diagnostics

One payload-free diagnostic per call (F-002 `createPayloadFreeDiagnostic`): operation, table, outcome, duration,
retries, row count, request id. Never a row, a token or a vendor error message.
