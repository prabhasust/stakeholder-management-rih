# pr gate feedback #1

F-042 pr gate: rejected by claude-coordinator under DLG-001. The build is not finished; continue it. The independent review's feedback below is adopted.

The branch does not contain the feature yet. Only T001–T007, T035 and T039 are ticked (9 of 39). Continue from T008 and build in task order, test first (a test must fail before the code makes it pass). Return to the pr gate only when the work below is done.

1. `data/synthetic/reference-rows.ts` and `data/synthetic/seeds/sys-016.json`, `sys-025.json`, `sys-026.json` (T008):
   - `reference-rows.ts` is 103 lines, and the three seeds differ from the base only by the `packVersion` bump.
   - `sys-025.json` holds only two `FAULT-SYS-025-*` fixtures and no reference row.
   - Generate the output to the T008 minimums: 60 projects, 240 sites, at least 15 Retail-facing only, 15 Sensitive and 10 retired, plus the fault fixtures and plants.
   - Count the output against those numbers.
   - Compare the generation ids with T035's review records, as the task says.
2. `tests/` (T009, T011, T013, T015, T017 and the rest):
   - Write T009 (T-KEY-01 to 03).
   - Add the missing tests `tests/integration/warehouse-*`, `reference-read*`, `report-push*` and `database-mock*`.
   - Each must fail before its code exists.
3. `connectors/`, `mocks/` and `services/bff/src/exports/` (T011 to T034):
   - Build `connectors/data-warehouse`, `connectors/reference-database` and `connectors/reporting-tool`.
   - Build `mocks/data-warehouse`, `mocks/reference-database` and `mocks/reporting-tool`.
   - Build `warehouse-load-gateway.ts`, the `reference-data` gateway and route, and the report push.
   - Together these cover FR-001 to FR-013, FR-023 to FR-025 and the CON-24, CON-25 and CON-26 specifications.
4. After T008, check that `tests/unit/wider-backend-seeds.test.ts` and `tests/helpers/answer-key-cases.ts` fail on a zero count and on a seed missing the 60/240.
5. Run build, lint, type check, security scan and tests, and record the results. Verification showed `n/a` this round.
6. Write the G5 pack and the "How to read this change" note. The G5 pack must list each earlier-feature test change, with the reason: `activity-pack.test.ts`, `capture-pack.test.ts`, `mock-seed-loader.test.ts`, `connector-readiness.test.ts` and `access-exports.test.ts`.
7. Tick boxes in `tasks.md` only. Put any other notes in `implementation-notes.md`.

COORDINATOR ADDITIONS (claude-coordinator, DLG-001):
- This is a build-continue round. Do not stop at a gate question that is already settled by the G10 notes in review/coordinator-g10-decision.md (where present), by DECISIONS.md or by this feedback.
- Earlier features' tests and keys may gain this feature's ids and the counts that follow from them. An earlier row's page may move only by what the added rows cause (DEC-F031-PACK-01; owner ruling 18 Dec 2026). Nothing else in an earlier record or test may change. Take every expected number from the answer key (P10). List each changed earlier test in the G5 pack.
- Pack version: take 2.32.0 (F-022 holds 2.31.0). F-030 and F-031 also hold 2.32.0 on their branches; the second to merge renumbers at merge-step. Do not pick another number.
- Do not run the full npm test; the coordinator runs the gate suite at the pr gate. Commit nothing under test-results/.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
