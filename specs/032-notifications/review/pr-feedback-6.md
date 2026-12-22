# pr gate feedback #6

PR gate, round 4: decided by the coordinator under DLG-001, taking the most restrictive option where there is a choice. The independent review (pass 5) found no blocking finding. The gate suite F-032-20261219T183117-e3aa failed (41 files, 0 gitleaks findings). The coordinator compared it by case with F-042's last suite and ran each new failing file alone on F-032 and on a clean checkout of the base 39aace2a92 (Observed, 20 Dec 19:05-19:20 UTC). Do not merge the base again and do not renumber.

These fail alone on F-032 and pass alone on the base, so they are F-032's to fix:

1. PLANT-ACCESS-007 is still changed. tests/contract/local-pack.test.ts: "$.accessPlants[6].visibleTo does not match the pattern" (contracts/plants.schema.json). tests/contract/seed-routing.test.ts FR-007: sys-003 holds PLANT-ACCESS-007, which no routing rule sends there. tests/unit/flows-seed-reconcile.test.ts: sys-003.json holds 13 records where the pack routes 3. Round 3 ruled that PLANT-ACCESS-007 stays as the base holds it. Restore PLANT-ACCESS-007 in the pack, the plants listing and every seed exactly as on the base 39aace2a92 (compare with git show 39aace2a92:<path>), keep the 20 access plants, and route only F-032's own items into sys-003. Do not change any of the three tests. In tests/contract/teams-answer-key.test.ts, restore the T-KEY-01 assertion to what round 3 asked (no responsiblePersonId fallback).

2. tests/integration/nothing-leaves.test.ts (F-012): the background service now has 13 ports; notification-delivery.ts is new. The approved plan (section 3 and P4) adds the notification-send job, whose sender reaches Teams only through CON-04 (no direct call, NFR-INT-06), so the port is approved. Add notification-delivery.ts to the test's port list, change "twelve" to "thirteen" in the test name with a comment naming F-032 and the plan section, and keep the second half of the test: no port or adapter may send outside the client. Show in the test that the notification-send adapter reaches only CON-04 (the Teams connector). Do not remove or weaken any other check.

3. tests/performance/bundle-size.test.ts: first-load JavaScript is 180,190 bytes against a budget of 180,000. Do not raise the budget (performance budgets are not delegated). Load F-032's web code lazily (for example the notification panel and its Home card behind a dynamic import), as the Home cards are, so first load is at or under 180,000. Run npm run build and the bundle-size test alone, and record the first-load figure.

4. tests/system/commitment-served.test.ts fr_016 (2 cases): the reminder check run reports skipped-overlap with 0 counts where succeeded with 1 is expected. The notification-send job (every minute) also raises due reminders (CR-F032-03), so a manual start of the reminder check now overlaps it. Fix it so the reminder check started through job control runs and records its counts, and an administrator can list and start it while a lead may not, without weakening the test. Say in implementation-notes.md how the two jobs share the reminder work.

5. tests/system/capture-observability.test.ts fr_043 (save, review, source): the request id no longer appears in the records mock log (87 entries read). Find why (for example F-032's job filling the log window the test reads) and fix it so one request id is traced through the reply, the mock log and the access log, without changing the test's check.

6. tests/system/document-store-calls.test.ts nfr_perf_02 "a quiet system makes no document call by itself": 34 calls where 31 are expected. The case with the role filter fails on the base too (not yours). Find which calls are new (table, origin, runId). No feature may poll the document store. If the three calls are the notification-send job reading notification rows (not documents), make the job not touch the document tables and say so; if they are document calls, remove them. Do not change the test.

Passed alone on F-032 (Observed), so their suite failures were load; no action: ai-capture-injection, assistant-retry, role-lens-faults, accountability-filters, migration-load, reports-role-filter, reports-faults-other-screens, access-probe-accountability, reports-ring-fence.

Base failures (fail alone on the base too; record them in implementation-notes.md, no change): document-store-calls role-filter case, role-lens-call-budget nfr_001, relationship-budgets (3 cases), mock-boundary T-13, assistant-offline and assistant-outside-send.

For the pack (no change needed): tasks.md T039, T043 and T055 still name port 3455; the code uses 3458 under the round 3 change request. Say so in implementation-notes.md and the pack.

7. Run alone, and record as Observed: local-pack, seed-routing, flows-seed-reconcile, teams-answer-key, access-plants, nothing-leaves, bundle-size (after npm run build), commitment-served, capture-observability, document-store-calls, notifications-access, notifications-ring-fence, local-start, f009-pack, messaging-seed. Then run build, lint and type check. Do not run the full npm test; the coordinator runs the gate suite.

8. Commit by cause in the format T### [FR-###] summary if your tools allow it; if they refuse, leave the work staged and say so. Restore test-results/ (git checkout HEAD -- test-results), and commit nothing under it.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
