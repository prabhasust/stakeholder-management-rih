# Mock specification (D15) — workbooks mock (SYS-022)

**Ready for review (G3).** `mocks/excel-workbooks/`; test-only, never deployed to a client (FR-046). Description
`mocks/excel-workbooks/description.ts`, checked by TS-34. Layout as `mocks/outlook-mail/` (F-017): `server.ts`,
`drive-store.ts`, `access-rules.ts`, `faults.ts`, `self-throttle.ts`, `description.ts`.

| Field | Value |
|---|---|
| Mock version | 1.0.0 |
| Copies | Microsoft Graph v1.0 drive item and workbook slice (`contracts/excel-graph.openapi.yaml` 1.0.0) [Confirm] |
| Address | `https://127.0.0.1:3450/v1.0` (override `EXCEL_WORKBOOKS_MOCK_PORT`); TLS 1.2 minimum |
| Started by | `npm run start:local` (part `excel-workbooks`, after `onenote-notes`); the generic `mock-SYS-022` part is removed |
| Seed | `data/synthetic/seeds/sys-022.json` via `loadMockSeed` (refuses another pack version) |
| Tokens | as the notes mock (run-bound, delegated; real identity tokens refused) |

## State per run

One drive per seeded hub user holding the seed's workbooks (`workbookPath` under that owner), each with worksheets and
tables (columns, rows). Writes change the run state only (kept during the run, SIM-MCK-15); reset returns the seed.
A created workbook is the blank workbook bytes (checked by their SHA-256 against `blank-workbook.ts`'s output; any
other bytes → 400) with sheets `List` and `About`.

## Business rules it applies

- **XW-01** `/me/drive` is the caller's own drive; no other drive or user path exists (404).
- **XW-02** A path or item not in the caller's drive → 404 `itemNotFound`, the same body as a missing one.
- **XW-03** Token: issued by this run, delegated kind.
- **XW-04** `createWorkbookFile` with conflict `fail` on an existing path → 409 `nameAlreadyExists`.
- **XW-05** The header row of every write is recorded in the request log (column names only, never values). Graph
  carries no data class, so the data class filter test (IT-48, TS-35) passes only when the header of a column of an
  unapproved class planted in the connector's input never appears in this log.
- **XW-06** Self-throttle 30 requests per user per 1,000 ms → 429 `Retry-After: 1`.
- **XW-07** Workbook sessions: `writeRange`, `clearRange`, `addTable`, `renameTable` need a session id from
  `createSession` on that item; `closeSession` ends it; persisted changes are visible to the next read.

## Fault modes (F-002, SIM-MCK-05)

| Mode | Reply |
|---|---|
| down | 503 / connection refused |
| slow | 10,000 ms delay, then the normal reply |
| throttled | 429 with `Retry-After` |
| bad data | the `FAULT-SYS-022-MALFORMED` fixture in place of the rows reply |
| duplicate | the first row of the asked table returned twice with the same `index` (from `FAULT-SYS-022-DUPLICATE`) |

## What it leaves out (SIM-M365-05)

Formulas, formatting, charts and comments as Excel objects (cell values only; the seed's "comments" are a text
column); file delete, rename, move, share, versions; drive change notifications; other drives and sites; the scope
claim check; real throttling limits; real workbook-session expiry.

## Status view and request log

Counts by operation and outcome, fault mode, run id — **no cell value, path or name** (P-03). Request log: request id,
operation, outcome, origin, and for writes the received column headers (no values).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/033-migration-import-and-knowledge/spec.md` | G2-approved | `92cc668ae574` |
| `governance/baseline/integration-simulation-spec.md` (SIM-MCK, SIM-M365, §5.16) | v1.5 | `8c40d051c99b` |
