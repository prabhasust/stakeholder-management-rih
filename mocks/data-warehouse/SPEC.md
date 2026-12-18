# Warehouse mock (SYS-016) — what it is and how to read it

The approved specification is `specs/042-data-warehouse-database-and/mock-specifications/warehouse-mock.md` (D15). This file points to it and says where each part lives. Where this mock and that specification differ, the mock is changed, not the specification; any difference is listed in `specs/042-data-warehouse-database-and/implementation-notes.md`.

- **Test-only.** Never deployed; synthetic data only; product code never imports this folder (T-SEC-01).
- **Version** `warehouse-mock 1.0.0`. Copies `specs/042-data-warehouse-database-and/contracts/data-warehouse.openapi.yaml` 1.0.0 (SIM v1.5 section 5.10; no product is named, A7). The connector (CON-24) reads the same file.
- **Hosting.** HTTPS on `127.0.0.1:3455` (`WAREHOUSE_MOCK_PORT` changes it), the shared local certificate, TLS 1.2 or higher. Started by `npm run start:local` as the part `warehouse-mock`.
- **Who may call.** A person's mock JWT for the audience `urn:srih:mock:warehouse`, signed by the identity mock's run keys, with an `oid` that is a seeded hub user (WM-01). The hub sign-in token and another target's token are refused with 401; a seeded person with no hub role gets 403.

| File | What it holds |
|---|---|
| `server.ts` | The two routes of the contract, the run settings (`approvedDataClasses`, `failAfterRows`, `reconciliationFault`) and `createWarehouseMock` |
| `rules.ts` | WM-02 to WM-04: what a load carries, `never-receive` and `class-not-approved` marks |
| `store.ts` | The run's state: loads held one row per `(loadId, sourceRecordId)` (WM-05), the seed items, re-based dates |
| `faults.ts` | `duplicate`, `failAfterRows` and the two reconciliation faults |
| `description.ts` | The mock's own description: version, A7, rules and what it leaves out |
| `../shared/wider-backend-core.ts` | The listener, WM-01, the fault modes `down`, `slow`, `throttled`, `bad_data`, the request log and the `/_srih/` pages, shared with the database and reporting mocks |

It holds data in memory only. A reset returns it to the seed with an empty log.
