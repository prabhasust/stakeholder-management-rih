# CON-10 reports connector — what it is and how to read it

The approved specification is `specs/027-dashboards-and-role-based/connector-specification.md` (D11). This file says the same in short and points to where each part lives. Version 1.0.0; target SYS-008 Power BI.

## Operations

| Operation | What it does |
|---|---|
| `getReportDetails` | The report's id, name and dataset id, as the viewer |
| `getViewerRows` | The rows of one dataset table the viewer gets; one fixed query `EVALUATE '<Table>'`; duplicate rows removed |
| `getRefreshStatus` | The last refresh's time and whether it failed |
| `health` | Reachability only; asks for no report and no row |
| `capabilities` | The names of these five operations |

Nothing is created, changed, deleted, exported or sent through the reporting service.

## Identity and permissions

Every read uses the signed-in viewer's own delegated token. A service caller, or no caller, is refused and no call is made. Delegated permissions `Report.Read.All` and `Dataset.Read.All` are recorded here and **not approved**: they are not in the permission register (OI-01), so sandbox and live are refused.

## Data classes

SYS-008 is approved for `general` and `sensitive` only. The class of every field comes from `x-data-class` in the vendor contract, which `mapping.ts` reads; F-002's filter runs before every send. Only the fixed ids, the fixed query and a request id are sent. A reply column that the contract does not list, or of another class, is `bad_data`.

## Limits and errors

One call is cut off at 4,000 ms and one request has 9,000 ms in all. A time-out, a 502, 503 or 504 and a 429 are tried once more, after about 250 ms or the `Retry-After`, only if a whole attempt still fits. Five failed calls in a row (time-out, unavailable, throttled) open the breaker for 30,000 ms. Each user has a request limit, checked before each attempt; its refusal does not count towards the breaker. At most 50,000,000 reply bytes and 100,000 rows per table (more is `bad_data`, never a cut reply); a repeated row counts once. The error table is §7 of the specification, written as `vendor-errors.ts`; the vendor's error text is never read.

## Modes

| Mode | Allowed when |
|---|---|
| simulated | always; the reports mock on `https://127.0.0.1:3449` |
| sandbox | a person records processing location Australia, the approved permission and the request limit |
| live | refused |

## What the simulation cannot prove

Real row-level security, rendering, speed, the theme and export files. Evidence for these comes only from the sandbox, run by a person.

## Files

| File | What it holds |
|---|---|
| `port.ts` | The five operations and the refusal of a caller who is not a user |
| `settings.ts` | The `CON10_*` settings, their limits and the sandbox refusals |
| `index.ts` | The factory; the only place the mode is read |
| `reports-connector.ts` | One read: caller, data-class filter, call, vendor failure or contract check, diagnostic |
| `powerbi-client.ts` | The HTTPS calls; sends and reads only, and stops reading at the reply size limit |
| `resilience.ts` | The retry, the breaker, the per-user limit and the time budget around one call |
| `vendor-errors.ts` | What a status, a time-out or a lost connection means |
| `mapping.ts` | Vendor keys to hub columns, and the data-class map |

## Not built

- Not built: the on-behalf-of token exchange for sandbox (OI-01). It belongs to the BFF and is checked by a person before the first sandbox run (T-OBO-01).