# tasks gate feedback #1

F-045 tasks gate, round 1: rejected by the coordinator under DLG-001 (most restrictive option). Independent review: 4 blocking findings (I1, G1, G2, G3), all fixable now.

THE BASE IS MERGED (laptop, 18 Dec 2026, commit 7c91569d4a). It brings commit 19ea4778f: the catalogue's SYS-006 `acts_as` now lists the policy watch read (OI-F045-SVC), and `governance/decisions/DECISIONS.md` holds DEC-F045-P03-CON16. No seed record was needed and nothing was renumbered.

1. I1: add the service identity and the time to the T083 checks and the T-SRC-01 row. Reword T103 to "no payload, receipt id or grant" (FR-014, US4-5).
2. G1: change H1 to "approved at G3; catalogue listing on the base at 19ea4778f, merged into this branch at 7c91569d4a". Make T046, T094 and T098 prove the registered path through `startSystem()`. Keep "not registered" as a negative case, with a fixture (FR-016, FR-017, SC-006).
3. G2: add a task that fills `privacy-assessment.md` §6 from DEC-F045-P03-CON16 and marks the G3 conditions P6 and P8 as met. List both files under "Plan documents updated".
4. G3: add a task after H4 that applies the Spectral findings to `policy-watch-bff.openapi.yaml` under a named change request, re-runs T-CTR-01, and lists the contract for re-approval at the code gate. Name this task in Rules (line 20) as the one exception to the `contracts/` freeze. Spectral itself needs a person (a G5 entry condition).
5. Worth fixing (fix all of these):
   - G4: add a test that each stored watch item has the store's change-history entry with the service identity as who. Reword T039 so "0 access-log entries by the job" cannot be misread.
   - G5: add a test that the schedule follows `policyWatch.readIntervalDays` (a 2-day setting runs after 2 days and not after 1).
   - I2: add the nine missing test-strategy rows.
   - I3: the narrowing of FR-010 and US3-1 by DEC-F045-07 and -08 (the CON-16 call cap; the receipt id shown to Q4 roles only) is raised as a spec change request in the G4 pack, for re-approval of the spec. It narrows, so it is the restrictive choice.
   - L1 to L5 and coverage line 288: correct the mistyped ids, T013's FR tag, the FR-011 row (T106 is not a build task), and the T058 lost-race budget.
6. Task count: do not split F-045 and do not drop stories. The 111-against-40 size is a product owner decision (as for F-033 and F-035), held by the coordinator; no build starts until it is made. Keep every task, keep the count accurate in the pack, and group the tasks by user story so a split could be named quickly if the owner chooses one.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
