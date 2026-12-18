# pr gate feedback #1

One more build round before the code gate (product owner, 9 Dec 2026). Build the open tasks, then converge again:
1. T111: bring a person's and an organisation's timeline back inside F-016's store-call budgets (8 and 14; now 16 and 33) with the option the notes recommend: under a change request, F-006's link decision skips the srih_interactions(<id>) read for a link whose artefact is a commitment. Write the change request and say plainly what the access check still covers, so the product owner can review it as security lead. Do not raise the budgets.
2. T117: "None recorded" for the fourth header fact when a commitment has no external link (not "Hidden"); replace the it.todo with a real test.
3. T118: make tests/integration/commitment-pack.test.ts "items 8 and 9" pass inside its time limit by doing less work per test (share the built pack), not by raising the limit alone.
4. T119: add a person to "Linked people" (person and role) on form S-4 by searching, as contracts/commitment-screens-ui.md describes; test it.
5. tests/system/commitment-create.test.ts about line 179: the fixed Idempotency-Key literal trips the secret scan (generic-api-key). Use randomUUID() instead.
6. tests/system/door-inventory.test.ts nfr_sec_d06 now gets 429 (the merged F-018 and F-021 doors pass the 120-per-minute client limit inside one test file). Keep the 404 check meaningful: for example a fresh started system or client address for that test, or waiting for the rate window; never raise the product's limit.
7. T120: time npm run start:local and record it against the start time before F-021; check the board with the role filter against its store-call budget.
Leave T113 (pictures) and T114 (secret scan) to the coordinator at the code gate. Quick speed checks only (WVR-PERF-01). Restore tracked test-results files before committing.
