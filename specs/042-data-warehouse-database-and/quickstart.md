# Quickstart: validate F-042 in simulated mode

**Prerequisites**:
- Node.js 24.18.0 and npm 11.16.0.
- No tenant and no internet.
- The two version-only directory review records for the new pack version have been written by a person (DEC-F042-01). Without them the start refuses the directory seeds.

| Step | Command | Expected outcome |
|---|---|---|
| 1. Install | `npm ci` | Exit 0 |
| 2. Generate the pack, seeds and answer key | `npm run generate` | `data/synthetic/config/pack.json` shows the new minor. `sys-016`, `sys-025` and `sys-026` are re-derived. `answer-key/export-expectations.json` exists. A second run is byte-identical (T-SEED-01) |
| 3. Validate and reconcile | `npm run validate && npm run reconcile` | Exit 0. The counts match FR-026 (T-SEED-06) |
| 4. Start everything | `npm run start:local` | `data-warehouse` (3448), `reference-database` (3449) and `reporting-tool` (3450) are ready within 5 minutes, with no `mock-SYS-016/025/026` generic parts (T-STR-01) |
| 5. See the fail-closed state | `npm test -- tests/integration/wider-backends-blocked.test.ts` | Each connector reports `blocked`/`OI-01`. Each mock's request log is empty. The backend reference route answers `not_available` "blocked: no approved data class (OI-01)" (T-BLK-01, SC-011) |
| 6. Prove each connector working with the test-only record | `npm test -- tests/integration/warehouse-load.test.ts tests/integration/reference-read.test.ts tests/integration/report-push.test.ts` | The US1, US2 and US3 scenarios pass against `export-expectations.json` (test-strategy T-WH, T-DB, T-RP) |
| 7. Faults | `npm test -- tests/integration/wider-backends-faults.test.ts` | Five modes × three connectors pass (SC-007) |
| 7a. Export right and logging | `npm test -- tests/integration/wider-backends-export-logging.test.ts` | T-EXP-01 to 05 pass: no export right or no log means nothing is sent |
| 8. Ring-fence probe | `npm run probe` | Doors `warehouse-load`, `report-push` and `reference-read` run for every probe identity, with 0 findings (T-RFP-01) |
| 9. All checks | `npm run build && npm run lint && npm run type-check && npm test` | All pass |
| 9a. Contract lint | `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/042-data-warehouse-database-and/contracts/*.openapi.yaml --ruleset .spectral.yaml` | No `srih-operation-declares-security` error. A vendor contract's `srih-errors-use-problem-details` errors are recorded as exceptions pending the owner's ruleset decision. Needs the npm registry; **not run at plan stage** (a person runs it before the gate is approved) |
| 10. Governance scripts | `python3 governance/scripts/check_residency.py && python3 governance/scripts/check_graph_scopes.py` | PASSED (no Graph scope added) |

The contracts are in `contracts/`, and the data shapes are in `data-model.md`. The test file names above are proposals; `tasks.md` fixes them.
