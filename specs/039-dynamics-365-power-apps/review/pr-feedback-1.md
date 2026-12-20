# pr gate feedback #1

F-039 pr gate, round 1: rejected by claude-coordinator under DLG-001 (the most restrictive option at every crossroads). THIS IS THE WRITTEN DECISION THAT RESTARTS THE BUILD (G10).

GATE SUITE F-039-20261218T200029-ec02 (cloud, at 27311893293): about 70 failed files; 0 gitleaks findings. Report: .sdd/coordinator/gate-suite/F-039/F-039-20261218T200029-ec02/report.md.

THE REVIEW'S BLOCKING FINDING IS SETTLED: relationship-budgets (listNeedsAttention made 94 store calls against a budget of 62) and document-store-calls (the role filter made 34 against 25) fail on the base, with the same 94. Observed in the base reference suite F-022-20261217T132514-25c4. They are not F-039's. Record this under T067 and do not touch those budgets.

Also base failures, so leave them alone:
- ai-capture-logging: it puts the wall-clock date in a log.
- The browser spec shell-frame.spec.ts:46: it is out of date since the Interactions page.

20 files are new against the base reference. These are F-039's to fix:
1. SECURITY: the ring-fencing probe.
   - Failing files: access-probe-accountability, access-probe-commitments, access-probe-documents, access-probe-issues-library, access-probe-relationships, access-probe-risks, interaction-doors-reached, and commitment-offline (its nested run).
   - Each one reports F-039's doors (`app-list-stakeholders`, `app-read-person`, `app-read-organisation`, `app-list-organisation-people`, and the dynamics doors) as `"result": "not-tested"` for every test user. The probe requires every door to be tested.
   - Make each F-039 door testable in every probe: call the app doors with the Power App client token you added in T049, and the dynamics doors as their contract allows. Each door must then give `refused` or `not-reached` for each hidden target.
   - Do not widen the probe's allowance, and do not add F-039's doors to any "not tested" list. Do not change the probe's verdict logic beyond what T049 already recorded for the security lead.
   - Show each probe file passing alone, with its result.
2. SECURITY: access-plants.
   - The check "lets both personas see every ordinary item outside the records seed, except an item only service identities may see" fails on PACK-ITEM-390001. Its viewers are 25 seeded users; the expected viewers are MOCK-READONLY-PERSONA and the second persona.
   - Find how earlier features' items outside the records seed meet this rule, for example F-041's SaaS items, and follow the same pattern for F-039's items.
   - Never widen an item to more seeded users than F-039's spec gives it. If following the precedent would widen access, stop, and record the question for the product owner.
   - Do not change the test.
3. Assertion failures in assistant-offline and assistant-outside-send: the store contents differ from what they expect. Find whether F-039's seed or start changes cause it. Fix it under DEC-F031-PACK-01: an earlier key may gain F-039's ids and the counts that follow from them, and nothing else.
4. Timeouts and failures with no detail: record-store-f014-faults, accountability-query-limits, register-rename, reports-escalated, reports-export, reports-filters, reports-mock-reset, records-answer-key.
   - Run each alone. Record it as passing, or fix it.
   - record-store-f014-faults: F-031 found that a seed with more than 100 people breaks its whereIn tests. If F-039 causes the same thing, apply the same fix (ask for the first 100 ids).
5. T063, T066, T067:
   - Tick T067 with the base-failure answer above.
   - Tick T063 and T066 when every other check they list passes. The full npm test is recorded as "not run (coordinator gate suite at G5)" (WVR-E2E-01).
   - gitleaks: 0 findings in the gate suite. Cite that.
6. From the review ("worth fixing"):
   - give f039-seed-routing "byte-identical seeds from two builds" an explicit timeout, as relationship-budgets does;
   - collapse the four repeated "rounds" in implementation-notes.md into one current statement;
   - move APP_ACTIONS_BASE below the imports in services/bff/src/server.ts;
   - commit nothing under test-results/.
   The changes to tasks.md beyond ticks (T066, T067 and the Phase 11 heading) are accepted here; the product owner re-approves G4 at the code gate.
7. Do not run the full npm test. Run files alone or in small groups. The coordinator runs the gate suite again at the next pr gate. Commit one cause per commit.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
