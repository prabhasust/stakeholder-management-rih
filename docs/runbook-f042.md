# Run book: F-042 warehouse, reference database and reporting tool connectors

For the people who run the hub. Nothing here deploys anything, and nothing here reaches a real product: no product is named, and only the simulated mode runs (the three mocks on loopback ports 3455 to 3457).

## What it does
- **Warehouse load** (CON-24): a gateway reads the changes a person may export, sends them to the warehouse and checks the reconciliation line (row count and checksum). It has no web route; it is called in process.
- **Reference read** (CON-25): `/api/v1/reference-data/*` gives a signed-in person the project and site rows they may see, page by page, and named queries. The hub keeps no copy.
- **Report push** (CON-26): a gateway pushes a full snapshot of a report's rows, only to the audience in `services/bff/src/config/report-audiences.json`. No web route.
- **Today nothing is sent.** The integration catalogue approves no data class for SYS-016, SYS-025 or SYS-026, so each connector says `blocked` (OI-01) and refuses before any request.

## What to watch
| Signal | What it means |
|---|---|
| Health says `blocked` | No data class is approved for the target, or the location is not recorded. Expected today |
| Health says `unavailable` | The breaker is open: five failed calls, then 30 seconds with no request |
| Log `warehouse.load.reconciliation` (`reconciled` or `reconciliation_failed`) | The reconciliation line of one load. Row values are never logged |
| Log `report.push` (`outcome`, `sentRowCount`, `notExportableInAudienceCount`) | One line for each push |
| Log `reference.read` | One line for each read: table and outcome |
| Security event `flow.failed` with `flowId=warehouse-load`, `report-push` | A load or push failed: the detail names the step and, if there is one, the refusal. One event for each failure, not for each retry |
| Access log, event `export`, with the row ids and a count | Written before anything is sent. If it cannot be written, nothing is sent (`log_unavailable`) |
| `mass_export` alert | A load or push of more than 500 rows (F-008) |

## When a push or load is refused
- `not_allowed` / `OI-01`: expected until the compliance owner approves classes and locations.
- `not_allowed` / `AUDIENCE-ACCESS`: a person in the report's audience scopes sees less than the report's top level. Fix the report's audience setting, not the person's access.
- `not_allowed` / `EXPORT-PARTIAL`: the requester's export right removes rows the audience may see. The push was **not** made, so the target keeps its last full snapshot. Ask a person with the full export right to push.
- `not_allowed` with no reason after a settings read: `report-audiences.json` is missing or invalid. It is read fresh at each push and fails closed.
- `unavailable` / `BREAKER-OPEN`: wait 30 seconds, then run the push again. A push replaces the dataset and a load with the same `loadId` replaces its rows, so a repeat never adds duplicates.

## Rollback
Revert the F-042 merge commit. The generic mock parts for SYS-016, SYS-025 and SYS-026, routing rule R7 as it was and the previous pack come back with it; `npm run generate` reproduces them. There is no data migration, cloud resource or tenant change.
