# Reports mock (SYS-008) — what it is and how to read it

The approved specification is `specs/027-dashboards-and-role-based/mock-specification.md` (D15). This file points to it and says where each part lives. Where this mock and that specification differ, the mock is changed, not the specification; any difference is listed in `specs/027-dashboards-and-role-based/implementation-notes.md`.

- **Test-only.** Never deployed; synthetic data only; product code never imports this folder (T-MCK-08).
- **Version** 1.0.0. Copies `specs/027-dashboards-and-role-based/contracts/reports-powerbi.openapi.yaml` 1.0.0 (the routes are read from that file).
- **Hosting.** HTTPS on `127.0.0.1:3449` (`REPORTS_MOCK_PORT` changes it), the shared local certificate, TLS 1.2 or higher. Started by `npm run start:local` as the part `reports-mock`.
- **Who may call.** The run credential in `x-srih-mock-run` and a mock JWT for the audience `https://analysis.windows.net/powerbi/api` (RPT-01).
- **What a viewer gets.** The row rules of the seed that fit the groups in the viewer's token (RPT-02 to RPT-04). A viewer with no business role gets an empty table.

| File | What it holds |
|---|---|
| `server.ts` | Routes, the order of checks, the log, the mock's own routes under `/_srih/` |
| `queries.ts` | The three operations, answered in the vendor's shapes (RPT-05 to RPT-07) |
| `row-rules.ts` | Which rules a viewer has and which rows they give (RPT-02 to RPT-04) |
| `run-state.ts` | The seed and one run's state: rows with re-based dates, refresh status, logs (RPT-09, RPT-10, RPT-12) |
| `tokens.ts` | The viewer's token in simulated mode, from the identity mock or a standalone key |
| `faults.ts` | RPT-11: `down` 503, `slow` 10,000 ms, `throttled` 429 + `Retry-After`, `bad_data` a body that fails the contract, `duplicate` the first row twice |
| `refresh.ts` | RPT-08: the test-only route that sets the last refresh to `Failed` or `Completed` |
| `description.ts` | The description: version, copied interface, RPT-01 to RPT-12, row rules, what it leaves out, no change notifications |

**Order of one call:** route → run credential → viewer's token (RPT-01) → the run's fault (RPT-11) → the operation for that viewer's rows → log by id, name, class and count only. A `slow` reply is logged before it waits.

**What it leaves out** is listed in the description and in the specification. In short: it draws no report, it is not real row-level security, and it proves nothing about speed. Evidence for those comes from the real service.

Reset (`resetRun` or mock control) returns the run to its seed, with refresh status `Completed` and empty logs.
