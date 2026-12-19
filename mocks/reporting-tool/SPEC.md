# Reporting mock (SYS-026) — what it is and how to read it

The approved specification is `specs/042-data-warehouse-database-and/mock-specifications/reporting-mock.md` (D15). This file points to it and says where each part lives. Where this mock and that specification differ, the mock is changed, not the specification; any difference is listed in `specs/042-data-warehouse-database-and/implementation-notes.md`.

- **Test-only.** Never deployed; synthetic data only; product code never imports this folder (T-SEC-01).
- **Version** `reporting-mock 1.0.0`. Copies `specs/042-data-warehouse-database-and/contracts/reporting-tool.openapi.yaml` 1.0.0 (SIM v1.5 section 5.12; no product is named, A7). The connector (CON-26) reads the same file.
- **Hosting.** HTTPS on `127.0.0.1:3457` (`REPORTING_TOOL_MOCK_PORT` changes it), the shared local certificate, TLS 1.2 or higher. Started by `npm run start:local` as the part `reporting-mock`.
- **Who may call.** A person's mock JWT for the audience `urn:srih:mock:reporting`, signed by the identity mock's run keys, with an `oid` that is a seeded hub user (WM-01). Others get 401; a seeded person with no hub role gets 403.
- **What it holds.** The dataset `DS-EXEC-001` of the report `RPT-EXEC-001`. A push replaces the dataset's rows, one per `rowId`, and the report is `ready` after a push with a row and `no_data` after an empty one (WM-06).

| File | What it holds |
|---|---|
| `server.ts` | The two routes of the contract, the `duplicate` fault, the run settings and `createReportingMock` |
| `rules.ts` | WM-02 to WM-04: what a push carries, `never-receive`, `class-not-approved` and `outside-audience` marks |
| `store.ts` | The run's state: the dataset's rows, the report status, the seed's `mustExclude` marks |
| `description.ts` | The mock's own description: version, A7, rules and what it leaves out |
| `../shared/wider-backend-core.ts` | The listener, WM-01, the fault modes `down`, `slow`, `throttled`, `bad_data`, the request log and the `/_srih/` pages |

The report link is a string only: this mock serves no report page, so a request for it is 404 (T-MCK-01). It has no `faults.ts`; its one content fault is in `server.ts`. It holds data in memory only. A reset returns it to the seed with an empty log.
