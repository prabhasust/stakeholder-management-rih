# tasks gate feedback #1

Revise tasks.md, rerun /speckit-analyze, then return to the tasks gate. The base branch is merged first: it lists the DEC-F021-01 reminder read in integration-catalogue.yaml SYS-006 and records WVR-PERF-01 as approved.
1. C1: put the failing fault e2e test before its code (T033 before T032, or one task that starts with the failing test).
2. H2: split T063, T065, T079 and T085 into a failing-test task then a build task; move the T079 per-door fault tests beside each door; drop the T065 forward reference to T078.
3. C2: WVR-PERF-01 is recorded (expiry F-036 G4 or 31 Mar 2027); T083 stays quick checks only and cites it; the NFR-001 and SC-008 95th percentile measures move to the end-to-end pass under it.
4. H1: the catalogue lists the reminder read as two-step and read only; unblock T049 to T052 and TS-18 and build exactly that read.
5. Add CON-08 data class filter and request identifier tests for commitment-history, consulted and informed.
6. M1: keep notRemindedCount; the owner accepts it as an answer-level count holding no commitment data, and FR-015 nothing-else applies to each reminder.
7. M2 to M5 and L1 to L7: prefix other features IDs, match BI-01 and BRU-07, -09, -10, add a Year 8 reading-level check task (NFR-002), add the FR-033 answer-key clause to T019 and T025, fix the file extensions, the writing-audit path and the coverage table.
8. Regenerate analysis.md so the critical count is correct and appears once.
