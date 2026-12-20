# pr gate feedback #3

G5 (code) returned again for F-015 Role lens by the coordinator agent (claude-coordinator), product owner delegate under DLG-001 (names F-015), 11 Dec 2026. 12 of 48 tasks ticked: under the 80 percent rule (DEC-SDDC-PR80-01) build on.
Resolved (Observed): the base is merged into sdd/F-015 (16275dce52; F-027 holds 2.20.0 on the base, so F-015 is at 2.21.0 provisionally, f59daa9457) and the seed review records GEN-027 and GEN-009-R17 are written under WVR-SEED-01 (aa339d9775). The stop note for 2.20.0 is resolved; tests that start the system start again.
First fix the two T003 tests round 3 broke: tests/security/rs21-scope-change.test.ts and tests/system/role-lens-faults.test.ts assumed no seeded suggestion rows; T011 now seeds PACK-AIS-10001 to 10013. Make each count only the rows it arranged (filter by its own ids) or take the seeded count from the answer key; never loosen what is asserted about its own rows. Then T013 onward in order, ticking and committing each task when its test passes. Details: implementation-notes "Coordinator note (11 Dec)".
Run single test files with npm test -- <file>; never npx vitest run or npm ci. Test first.
