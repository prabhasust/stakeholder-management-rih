# pr gate feedback #6

G5 (code) returned for F-022 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001 (names F-022), 17 Dec 2026. This round fixed nearly everything: the earlier access, relationship, role-lens, document and messaging tests pass. The coordinator ran the cloud gate suite on c494f5042587 (F-022-20261217T015701-947e: 62 failed of 1688, gitleaks 0 findings). It then re-ran the remaining failures on the laptop, on the base and on this branch (Observed). One builder item is left; two items wait for the owner.

What the coordinator did on this branch (pipeline steps, not code):
- Merged the current base into sdd/F-022 with the driver's merge step (12ffabcfc3; nothing renumbered, no seed record needed). The base carries the first-load trim d14698fa17. On the merged branch, tests/performance/bundle-size.test.ts passes (Observed). Ruling 4 of feedback 5 is met; do not change the first load further.
- Ran governance/scripts/check_residency.py (passed, 0 region problems) and check_graph_scopes.py (passed, 0 problems) on the merged branch (Observed). Record both as Observed by the coordinator in the pack.
- Restored test-results/; the branch carries no test-results change. Keep it so.
- interaction-every-surface, accountability-list and role-lens-faults failed in the cloud suite but pass on the laptop, on this branch and on the base (Observed): load, not F-022. List them as known.

Ruling (coordinator, within DLG-001):
1. tests/system/record-cursor.test.ts fr_009 (id ...6103 answers 200 where 404 is expected) still fails on this branch (Observed) and passes on the base. Your notes say it is a page-boundary shift, not a leak: F-022's retail-facing issues ML-105, -106 and -110 sort into page 1 and move the count cursor. Prove it with a run that prints, for the test's user, the scope and sensitivity of 6103, 6105, 60008 and 60002 and the scopes the user kept. Record the output in implementation-notes.
   - If any of those records is outside what the user kept, it is a leak: fix the access code.
   - If all are in reach, fix it by placement, as for the relationship tests. Keep the plan's titles and scopes, and change only values the plan does not fix (for example the F-022 rows' created dates or ids), so F-022's rows sort after the earlier rows and the earlier page boundaries do not move.
   - Do not edit the test or the key. If neither works, leave it red and list both options for the owner.
2. Keep everything that passes now. Run record-cursor alone, then with the 14 files of the last round, and record both results. Do not run the whole npm test.

Waiting for the owner (most restrictive interim; do not change these):
- tests/integration/f009-roles.test.ts ROLE-02: CR-F022-01 B/H makes the approve right the named approver's, which narrows F-009's role-based approve. The owner decides whether to accept it at G5 and update the F-009 test. Interim: the narrowed rule stays and the test stays red; do not edit it.
- Six store-call budgets not covered by DEC-F022-BUDGETS: namePositionApprover 6 (5), updatePositionVersion 10 (5), updatePosition 11 (6), createPositionVersion 12 (5), retirePosition 6 (4), updateIssue 17 (5). Interim: no budget raised, the tests stay red.

Test values: no test or synthetic file may hold a value that looks like a credential (a long random string named key, token, secret or password). Use short obvious fakes such as "test-token-not-a-secret", so the secret scan has nothing to flag.
