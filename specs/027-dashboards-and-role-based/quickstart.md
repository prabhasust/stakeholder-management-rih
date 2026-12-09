# Quickstart: validate Dashboards and Role-Based Reporting (F-027)

**Ready for review (G3).** A run guide, not code. Simulated mode only; no tenant; no network. Viewer keys (`V1` to
`V10`) are the fixed test viewers of `data-model.md` §10; expected figures come from
`data/synthetic/answer-key/reports-answer-key.json` (`contracts/reports-answer-key.schema.json`).

## Prerequisites

- Node.js 24.18.0, npm 11.16.0; `npm ci`.
- No `CON10_MODE` set (defaults to `simulated`).

## Steps and expected outcomes

| # | Command or action | Expected |
|---|---|---|
| 1 | `npm run generate` | Pack `2.16.0`; every seed in `data/synthetic/seeds/` re-derived and recording `2.16.0`; `sys-008.json` holds report rows of the eight tables, seven row rules, `PLANT-ACCESS-018`, restricted plant rows in both scopes, the two fault fixtures; build passes SB-RPT-01 to SB-RPT-07; `reports-answer-key.json` written |
| 2 | `npm run validate`, then `npm run reconcile` | Both pass |
| 3 | `npm run start:local` | A ready line for the part `reports-mock` at `https://127.0.0.1:3449`; all parts ready in under 300 s |
| 4 | Sign in to the web app as `V4-EXEC-RES`; open Insight → Dashboards | Lands on Executive; tabs Executive and Board only; four areas and Escalated risks; "Restricted records are not included in reports"; refresh line; "Simulated data" |
| 5 | Compare each figure with the answer key's entry for (`executive`, `V4-EXEC-RES`, `FC-00`) | Every figure equal; key relationships in the key's order; no person's name on the page |
| 6 | Sign in as `V1-NET-ENG-GEN`; open Dashboards | Lands on Engager, owner filter "Me"; no other tab; `/dashboards/executive` shows "You do not have access to this." |
| 7 | Sign in as `V8-ADMIN` (and `V7-BOARD`, `V9-COMPLIANCE`, `V10-SUPPORT`) | No Dashboards entry; `/dashboards` refused; one refusal entry in the access log for each |
| 8 | As `V6-SEL-RES`, set each filter alone, then all five, on each view | Figures equal the answer key's `FC-ROLE`, `FC-TOPIC`, `FC-ORG`, `FC-OWNER`, `FC-DATE`, `FC-ALL`; the statement names each filter; `FC-NONE-MATCH` shows "No records match these filters." with **Clear filters** |
| 9 | Select a figure, page through its rows | Rows add up to the figure; interaction and risk rows link to their pages; stakeholder rows show no name |
| 10 | As `V4-EXEC-RES`, export the view to Excel, Word and PowerPoint; on Board choose **Produce board pack** | Four files; each holds the same figures and filter statement, "Restricted records are not included in reports", "Sensitivity: …" in header and footer, "SIMULATED DATA" in every footer; one `export` entry per file in the access log with the record ids and `leftOut` |
| 11 | As `V3-RET-ENG-GEN`, look for Export; call `POST /api/v1/dashboards/engager/exports` | No Export control; the call is 403, logged |
| 12 | On the stakeholder list as `V1-NET-ENG-GEN`, save the filters as a view with a chart; reopen it; rename it; then sign in as `V2-NET-ENG-RES` and open its link | The view reopens with the same filters and a chart whose total equals the list's; `V2` gets 404 and does not see it in the menu |
| 13 | Switch each fault on the reports mock through the scenario engine (`npm run scenario` with a `fault.set` on SYS-008: `down`, `slow`, `throttled`, `bad_data`, `duplicate`), opening a view after each | The plain message of `contracts/dashboards-ui.md` §4 for `down`, `slow`, `throttled`, `bad_data`; `duplicate` counts the row once; the stakeholder list still works |
| 14 | Set the last refresh to failed (`PUT /_srih/runs/{runId}/refresh-status` with `Failed`, test-only), open a view | "Figures may be out of date: the last refresh failed." |
| 15 | `CON10_MODE=sandbox npm run start:local` | Refused, naming the missing conditions (location, permission); nothing started. `CON10_MODE=live` is refused too |
| 16 | `npm test -- tests/contract/reports- tests/unit/reports- tests/system/reports- tests/security/reports- tests/integration/reports-` | F-027 suites pass; each answer-key test reports the number of cases it ran (never zero) |
| 17 | `npm run probe` | The reports door is run; every Retail-side probe attempt to read Network data through a view, drill-through or export returns nothing from Network |
| 18 | `npm run test:perf:dashboards` | Each view renders within 10 s in the quick check; the planted-delay run fails as it should |

When the run is over, stop the started system with Ctrl C; it removes nothing from the repository. A personal view saved
in step 12 lives only in that run's records mock and is gone when the run ends.

Data shapes: [data-model.md](./data-model.md). Routes: [reports-bff.openapi.yaml](./contracts/reports-bff.openapi.yaml).
Tests: [test-strategy.md](./test-strategy.md).

## By a person (not the agent)

Only after OI-01 (permissions approved) and OI-02 (capacity region recorded Australia) are closed and T-OBO-01 has passed:
set the sandbox settings (recording, for each `CON10_*` flag, who set it and the record entry it rests on), load the pack
into the simulation tenant's dataset, refresh it, then run the contract tests, IT-18 and IT-32 against the real service
with the sandbox counterparts of the fixed viewers, and record the result as evidence (connector specification §12).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `package.json` | Unversioned | `76da2fdd79f9` |
| `specs/027-dashboards-and-role-based/plan.md` ("Commands") | this stage | `bcb06a45c49d` |
