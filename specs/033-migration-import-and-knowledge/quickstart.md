# Quickstart — validating F-033 (simulated mode, no tenant)

**Ready for review.** How a developer checks the feature end to end after implement. Details live in
`contracts/`, `data-model.md` and `test-strategy.md`; this guide only runs them.

## Prerequisites

Node 24.18.0, npm 11.16.0; checkout on `sdd/F-033`; no network needed after `npm ci`.

## Steps

| # | Command | Expected |
|---|---|---|
| 1 | `npm ci` | installs; no new package (ADR-F033-04) |
| 2 | `npm run generate` | seeds re-derived at pack 2.18.0, incl. `sys-005.json`, `sys-022.json` and `answer-key/migration-answer-key.json` |
| 3 | `npm run validate` | every seed and the answer key valid against their schemas |
| 4 | `npm run start:local` | parts ready, including `onenote-notes` (3449) and `excel-workbooks` (3450); no `mock-SYS-005` / `mock-SYS-022` part |
| 5 | `npm test` | unit, contract, system and security suites pass, incl. TS-01 to TS-39 and TS-41 (TS-40 held, reported as skipped with reason DEC-F033-01) |
| 6 | `npm run probe` | 0 rows and 0 canaries outside scope on every F-033 read door and exported workbook |
| 7 | `npm run test:e2e` | TS-37 to TS-39 pass; pictures written for review (P21) |
| 8 | `npm run test:perf:migration` | TS-41 budgets met |
| 9 | `npm run lint && npm run type-check && npm run build` | clean |
| 10 | `python3 governance/scripts/check_residency.py && python3 governance/scripts/check_graph_scopes.py` | pass (no unregistered scope string in code while OI-01 is open) |

## A manual walk-through (optional)

Sign in to the local web app as the seeded data steward; open **Migration review**; start the four pack batches in
the key's load order; check; act on the two exception kinds; load; read the reconciliation; sign off. Then, as a seeded
engager, import from **My OneNote** and confirm one page; as a seeded exporter, **Export to Excel** a list and
**Refresh** it.

## Reset

Stop and start `npm run start:local` again, or use each mock's F-002 reset control (`MockRunManager` reset); both
return every mock to its seed. `test:perf:migration` is a new script
(`playwright test --config tests/performance/playwright.migration.config.ts`), added by the TS-41 task.

## Sources used

As `plan.md` "Sources used".
