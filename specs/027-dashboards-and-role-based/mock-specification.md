# Mock specification (D15) — reports mock (SYS-008)

**Ready for review (G3).** Source: SIM §5.16 Reports row ("Return what is needed to show a report to a viewer, and which
rows that viewer would get; return refresh status"; state "Reports, row rules"), §13, SIM-MCK-01 to SIM-MCK-18,
SIM-M365-01 to SIM-M365-05; FR-038 to FR-041. Folder `mocks/reports/`; version 1.0.0; copies
`contracts/reports-powerbi.openapi.yaml` 1.0.0. Test-only; never deployed to a client environment (SIM-MCK-18,
NFR-INT-10; absent from the deployment inventory, T-MCK-08); holds synthetic data only. Built before the connector
(SIM-MCK-13). Identifiers as `data-model.md`.

**Hosting**: HTTPS on `127.0.0.1:3449` (DEC-F027-14; 3443 to 3448 are taken, **Observed**), the shared local
certificate, TLS 1.2 or higher, F-002's run manager (`MockRunManager`; one run state per run). Started by
`npm run start:local` as the part `reports-mock`, which replaces the generated readiness-only `mock-SYS-008` part
(CR-F027-06). Ready when its seed is loaded and checked; ready within 5 minutes with no network (SIM-MCK-14, IT-101).

## Seed and start

- Loads `data/synthetic/seeds/sys-008.json` (`contracts/reports-seed.schema.json`) with F-002 `loadMockSeed`, checks it
  against the profile, and refuses a seed of another pack version with `assertSeedPackVersion` (RPT-12, SYN-SEED-04):
  the part then fails to start, naming the reason, and `npm run start:local` exits unsuccessfully.
- Re-bases every date offset to the run's clock at start (`rebaseSeedDate`, SYN-SEED-03, SYN-TIM-01).
- Serves rows from each record's `mockSeedForm` re-keyed as `realInterfaceForm` (`"<Table>[<column>]"`); never serves
  the seed-only fields `responsiblePersonId`, `permittedViewers`, `sourceRecordId`, `plant`, `plantIds` (DEC-F027-05).
- The answer key is never loaded (SYN-KEY-04).

## State per run

The seed (report, rows, row rules), the last-refresh status (initially the seed's, `Completed`), the request log (F-002
`MockRequestLog`), the field record (RPT-10), the fault mode, the run clock. Reset returns to the seed state with an
empty log (RPT-12; SIM-MCK-06, SIM-MCK-15).

## Business rules it applies

RPT-01 to RPT-12, exactly as `data-model.md` §6:

| Id | Rule |
|---|---|
| `RPT-01` | Every call needs a bearer token from the mock identity service (`verifyMockToken`) **and** the mock's own run credential; a token of a real issuer is refused 401 (SIM-M365-04, SIM-MCK-18) |
| `RPT-02` | `getViewerRows` returns only the rows the caller's row rules give (§6 table); `RR-NONE` gives an empty table, never an error that tells why |
| `RPT-03` | No rule gives a `restricted` row; the seed's restricted plant rows are never returned |
| `RPT-04` | The `network-and-retail-facing` scope needs both team scopes at the row's level (as `canSee`) |
| `RPT-05` | `executeQueries` accepts only `EVALUATE '<Table>'` for a table of §3; any other query is 400 with the vendor error body |
| `RPT-06` | Unknown group, report or dataset id → 404 vendor error body |
| `RPT-07` | Rows above the run's row cap (default 100,000) → 400 vendor error body (as the real limit **[Confirm]**) |
| `RPT-08` | Refresh status is the seed's last refresh (time re-based to the run's clock, status `Completed`); a scenario can set it to `Failed` |
| `RPT-09` | Every request is logged (time, viewer id, request id, operation, table, outcome, row count); no row content in the log or the status view (P-02) |
| `RPT-10` | Every field received in a request is recorded for the data-class test (SIM-MCK-10) |
| `RPT-11` | The five fault modes of F-002 (`down` 503; `slow` 10,000 ms; `throttled` 429 with `Retry-After`; `bad_data` malformed body; `duplicate` the same row twice) apply to the next calls, recorded in the log |
| `RPT-12` | Reset returns the seed state and an empty request log; the mock refuses a seed of another pack version at start |

A viewer's row rules come from the scopes and clearances on their mock token: each team scope at its clearance gives the
matching `RR-NET-*` or `RR-RET-*` rule; a token with no business role gives `RR-NONE`. Rows of scope `hub-wide` are given
to every rule up to its level; `network-and-retail-facing` rows follow RPT-04.

## Routes

| Route | Purpose |
|---|---|
| `GET /v1.0/myorg/groups/{groupId}/reports/{reportId}` | `getReportInGroup` (contract): `{id, name, datasetId}` and the vendor's `webUrl` and `embedUrl` as fixed placeholder strings on loopback (the hub drops them) |
| `POST /v1.0/myorg/groups/{groupId}/datasets/{datasetId}/executeQueries` | `executeQueries` (contract), RPT-02 to RPT-07 |
| `GET /v1.0/myorg/groups/{groupId}/datasets/{datasetId}/refreshes?$top=1` | `getRefreshHistory` (contract), RPT-08 |
| `GET /_srih/health` | readiness (mock only); used by `health()` in simulated mode; reads no row |
| `GET /_srih/description` | the description below (mock only) |
| `GET /_srih/status` | the status view: requests received (time, viewer id, request id, operation, report, table, outcome, row count); never a row's content (FR-038, P-02, SIM-MCK-07) |
| `PUT /_srih/runs/{runId}/refresh-status` | **test-only**: body `{ "status": "Failed" \| "Completed" }`; sets the run's last-refresh status (RPT-08, IT-111). Requires the run credential; not in the vendor contract |

The request log is also read through F-002's mock-control for the run. Addresses, field names and the error format are the
vendor contract's (SIM-M365-01); the connector needs no change between simulated and sandbox (Story 6 scenario 2).

## Fault modes (F-002 `FaultMode`, SIM-MCK-05, SIM-M365-02; switched by the scenario engine through `PUT /v1/mock-runs/{runId}/fault`)

| Mode | Behaviour |
|---|---|
| `down` | 503 vendor error body on every call (retried once by the connector). 404 and 500, which are not retried, are tested against a stub client, as F-019 does: F-002's fault modes have no such mode |
| `slow` | 10,000 ms before the reply (F-002 `getFaultBehavior`) |
| `throttled` | 429 with `Retry-After` in seconds (F-002 default; a run setting may set 1 s). The HTTP-date form is tested against a stub client |
| `bad_data` | a body that fails the contract (a row key the table's schema does not list, and a value of the wrong type) |
| `duplicate` | the first returned row twice in the same reply |

The mode is recorded in each log entry (RPT-11).

## Change notifications (SIM-M365-03)

The real service sends no change notifications to the hub for these reads; the mock sends none.

## What it leaves out (SIM-M365-05, §13; stated in its description)

Drawing reports (details and rows only, never a rendered report); real row-level security and the workspace-role bypass;
speed and capacity behaviour with security applied; the Power BI theme; export files (export through the service is not
used); change notifications; paging (Execute Queries has none); other DAX queries; the real refresh pipeline from
Dataverse; real limits on rows and requests.

## Description (`GET /_srih/description`)

Its own version (1.0.0), the version of the interface it copies (`reports-powerbi.openapi.yaml` 1.0.0), the rules RPT-01
to RPT-12 with their words, the row rules held, and the list "What it leaves out" above (SIM-MCK-17).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `mocks/shared/fault-modes.ts` | F-002 | `38fa4789be25` |
| `mocks/shared/run-manager.ts`, `seed-loader.ts`, `mock-token-verifier.ts`, `request-log.ts` | F-002 | not hashed (read for names) |
| `scripts/local-system/system-definition.ts` | F-013 | not hashed (read for the generated part) |
