# Workbooks mock (SYS-022) — test only

The approved specification is `S/mock-specifications/workbooks-mock.md`, where S is `specs/033-migration-import-and-knowledge/`. The interface it copies is `S/contracts/excel-graph.openapi.yaml`. This folder builds the mock; it is never deployed to a client (FR-046, SIM-MCK-18).

| File | What it holds |
|---|---|
| `server.ts` | The HTTPS server (TLS 1.2 or higher, loopback, port 3454; DEC-F033-MERGE-01 moved it off 3450), the ten routes, run creation, reset and the test views |
| `drive-store.ts` | One run's drives (one per seeded user), built from `data/synthetic/seeds/sys-022.json`: sheets of cells, tables as named ranges, sessions |
| `access-rules.ts` | The path, session and range checks of XW-02, XW-04 and XW-07; the delegated-token check of XW-03 is the Outlook mocks' helper |
| `faults.ts`, `self-throttle.ts` | The Outlook mocks' fault replies and self-throttle, re-exported (one copy); `faults.ts` adds the drive error codes |
| `description.ts` | The machine-readable description TS-34 checks |

Simplifications (all in the description's "left out" list or named here):
- A table is a named range; clearing a range that wholly holds a table removes the table. A new table over a range another table holds is refused 400.
- A seed workbook's sheets keep their seeded names; a write is accepted only on the sheets `List` and `About`, as the contract says.
- **The blank workbook (XW-04).** The export code that builds the blank workbook bytes is T073, later than this mock. The mock takes the expected SHA-256 as the option `blankWorkbookSha256`; with none given it accepts any ZIP-signed upload of at most 65,536 bytes. The started system (T032) or T073 passes the hash.
- The mock key of the task text is the run-bound token each run issues per seeded user (XW-03).
- Fault mode `down` answers 503 rather than refusing the connection, as the Outlook mocks do. `bad_data` replaces the reply of a read route with the seed's malformed fixture; writes are not changed by it.
