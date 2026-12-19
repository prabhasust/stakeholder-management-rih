# Database mock (SYS-025) — what it is and how to read it

The approved specification is `specs/042-data-warehouse-database-and/mock-specifications/database-mock.md` (D15). This file points to it and says where each part lives. Where this mock and that specification differ, the mock is changed, not the specification; any difference is listed in `specs/042-data-warehouse-database-and/implementation-notes.md`.

- **Test-only.** Never deployed; synthetic data only; product code never imports this folder (T-SEC-01).
- **Version** `database-mock 1.0.0`. Copies `specs/042-data-warehouse-database-and/contracts/reference-database.openapi.yaml` 1.0.0 (SIM v1.5 section 5.11; no product is named, A7). The connector (CON-25) reads the same file. It has no write operation.
- **Hosting.** HTTPS on `127.0.0.1:3456` (`DATABASE_MOCK_PORT` changes it), the shared local certificate, TLS 1.2 or higher. Started by `npm run start:local` as the part `database-mock`.
- **Who may call.** A person's mock JWT for the audience `urn:srih:mock:database`, signed by the identity mock's run keys, with an `oid` that is a seeded hub user (WM-01). Others get 401; a seeded person with no hub role gets 403.
- **What a person gets.** Only the rows `userMaySee` gives them by scope and level (DB-01), 50 to a page, with per-run cursors (DB-03). `accessFilterOff` is a test-only run setting that turns the filter off (A-09) and is refused outside simulated mode.

| File | What it holds |
|---|---|
| `server.ts` | The two routes of the contract, the run settings and `createDatabaseMock` |
| `rules.ts` | DB-01 (rows a person may see) and DB-02 (named queries with declared parameters only) |
| `store.ts` | The run's state: the 300 reference rows and the cursors issued in the run, which a reset clears (DB-03) |
| `faults.ts` | `duplicate`: one row repeated on a page |
| `description.ts` | The mock's own description: version, A7, rules and what it leaves out |
| `../shared/wider-backend-core.ts` | The listener, WM-01, the fault modes `down`, `slow`, `throttled`, `bad_data`, the request log and the `/_srih/` pages |

Cursors are kept in `store.ts`, not in a file of their own. It holds data in memory only. A reset returns it to the seed with an empty log.
