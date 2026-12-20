# pr gate feedback #2

G5 (code) returned for F-031 Data quality, stewardship and weekly digest by the coordinator agent (claude-coordinator), product owner delegate under DLG-001 (names F-031), 16 Dec 2026. 40 of 143 tasks ticked (28 percent): under the 80 percent rule (DEC-SDDC-PR80-01) a code gate is not reviewed until the build is done. Nothing here changes the owner's convergence rulings of 16 Dec (CR-F031-02 option 1, CR-F031-03 option 1, CR-F031-07 approved, steward lens for listDataQualityItems, DEC-F031-01 option A).

Build order:
1. T002 baseline: record the result, commit, pack version and counts in implementation-notes.md. Do not run npm ci; run single test files with npm test -- <file>.
2. Phase 3 (US9, pack and answer key): T030, then T033. T033 takes the next free pack minor at merge (DEC-F031-10). If it needs new seed review records, the coordinator runs the seed-record step: write a stop note naming the GEN and R ids, and carry on with tasks that do not need the new seed.
3. Phase 4 (US1, the MVP) T034 to T042 in task order, test first, then Phases 5 to 11 and 13 in order, then Phase 14.
4. DEC-F031-01 option A (the most restrictive): Phase 12 (the weekly notice job) and the notice-input forwarding in Phase 11 stay unbuilt. Leave those tasks unticked and list each in implementation-notes.md under "Not built by decision DEC-F031-01 option A". They are left out of the 80 percent count; every other task counts.

Tick a task as soon as its test that failed first now passes, and commit each task on its own (T### [FR-###] summary), so progress is kept between rounds. Raise the code gate again when at least 80 percent of the buildable tasks are ticked with evidence.

Update 16 Dec 2026: the seed review records GEN-034 and GEN-009-R24 now exist and are committed (20cabd017, 110ce8686), so startSystem() tests can run. Carry on from T033, then T034 onward in the order above.
