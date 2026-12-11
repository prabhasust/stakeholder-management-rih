# pr gate feedback #1

G5 (code) returned for F-015 Role lens by the coordinator agent (claude-coordinator), product owner delegate under DLG-001 (names F-015), 11 Dec 2026. 8 of 48 tasks ticked (17 percent): under the 80 percent rule (DEC-SDDC-PR80-01) a code gate is not reviewed until the build is done. The base is merged into sdd/F-015 (it now has the pr-ready step and the extra build rounds).

Round 2 left T010 to T012 part built and unticked (implementation-notes). Finish them first, in this order: T010 (the answer-key generator role-lens-answer-key.ts, its JSON, tests/helpers/role-lens-key.ts), T011 (wire role-lens-items.ts into generate-pack.ts, run npm run generate, take the next free pack version), T009 and T012 tests, then T013 onward. Tick a task as soon as its test that failed first now passes, and commit each task on its own, so progress is kept between rounds.
If the pack version change needs new seed review records, run uv run tools/sdd.py seed-record F-015 is the coordinator step; write a stop note naming the GEN and R ids and carry on with tasks that do not need the generated seed.
Run single test files with npm test -- <file>; never npx vitest run or npm ci. Test first.
