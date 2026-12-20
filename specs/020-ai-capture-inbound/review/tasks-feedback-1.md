# tasks gate feedback #1

G4 (tasks) returned for one revision for F-020 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001, 10 Dec 2026. Review pass 1 had 0 blocking; these fixes are required because items 1, 2 and 4 would stop the build in order or break test-first.

1. T019 runs score:ai-capture over proposals the hub showed, but the door (T037), mock and connector (T021, T025) come later. Say T019 goes green at T037 (or after T025), not in Phase 3.
2. T017 writes captureProposals into sys-009.json before T021 adds that property to the seed schema (additionalProperties false). Move the schema change before T017, or make T017 green at T021.
3. T004 and the WVR-F020-01 row: the waiver is filed (d64ed02a, now merged into this branch). Record it as filed, not as not yet filed.
4. The mover edge case (a proposed person who becomes unavailable, FS-ACC-09) is built in T034 and T047 with no failing test first. Add a test task before them.
5. List every plan document the tasks update (the seed schema at T021, the port contract at T025, the BFF contract at T057, the connector and mock specification updates at T075, nfr-verification-plan), for the stale-approval rule.
6. Write other features ids with their feature (F-018 FR-040, FR-041, FR-044).
7. T028: add an integration case for source_gone (no assistant call, the screen words).
8. T001: say four machine-readable contracts, or name the fifth.
9. T003 checks that npm run test:perf exists and records the result (T070).
10. T077: carry the leaver part of FS-ACC-09 with F-009 as the carrier.
11. Split T037 into reviewable tasks (request, door, locks, routes), and make T062 name what it builds.
Analysis C8 to C10 (wording drift) may be deferred as the report says.
