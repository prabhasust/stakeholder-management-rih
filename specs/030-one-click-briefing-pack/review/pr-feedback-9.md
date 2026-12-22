# pr gate feedback #9

F-030 pr gate, round 9: rejected by claude-coordinator under DLG-001 (the most restrictive option at every crossroads). THIS IS THE WRITTEN DECISION THAT RESTARTS THE BUILD (G10).

DONE SINCE ROUND 8: the guard follows "DEC-F031-PACK-01, page follows position (owner ruling 18 Dec 2026)". Review pass 8 found nothing blocking. merge-step merged the base (d2c2be81783); it brings tooling changes only.

GATE SUITE F-030-20261218T173703-2541 (cloud, at d2c2be81783): 83 of 1,731 files failed. Report: .sdd/coordinator/gate-suite/F-030/F-030-20261218T173703-2541/report.md.
- 50 of them also fail in F-022's reference suite (F-022-20261217T132514-25c4). Treat those as base failures.
- 33 are new against that reference. Most fail on assertions, not timeouts. Your verify notes called the failures "all timeouts"; that is not what the suite shows.
- Known base failures, so leave them alone:
  - tests/unit/ai-capture-logging.test.ts: it puts the wall-clock date in a log. Observed failing on the base checkout.
  - The browser spec shell-frame.spec.ts:46: it is out of date since the Interactions page (bdee19c04f0), and it fails on F-031 too.

RULINGS:
1. Run each of the 33 files alone, or in small groups, on sdd/F-030. For each one that fails, find the cause.
   - If F-030 caused it, fix it under DEC-F031-PACK-01: an earlier key or list may gain F-030's ids and the counts and pages that follow from them, and nothing else.
   - Write a table in the G5 pack with these columns: file, result alone on the branch, cause, fix commit.
   The files with assertion failures:
   - activity: activity-feed, activity-sensitivity, activity-offline. A seeded user sees 2 extra feed items.
   - exports: export-lists (22 against 21), export-log-alert (512 rows against 500), export-refresh (35 against 23).
   - relationships: relationship-map, relationship-needs-attention, relationship-settings, relationship-stakeholder-list.
   - role lens: role-lens-answer-key and role-lens-lists (32 against 29; 109 against 108).
   - reports-escalated, migration-load (18 against 5), register-hidden-levels, register/count-by-organisation-type, f022-offline, assistant-offline.
   - The rest are 5,000 ms timeouts: run them alone, and if they pass, say so.
2. SECURITY, NOT NEGOTIABLE:
   - No access rule, sensitivity rule, export cap or alert threshold may change to make a test pass.
   - The export-log-alert test expects at most 500 rows. If F-030's records push an export over the cap, change F-030's records or the answer-key counts, never the cap.
   - access-plants (PACK-POS-30003 grant: expected true, got false): every ordinary records-seed item must stay visible to at least one seeded user and hidden from at least one. Find what F-030 changed in that position's access and restore the plant. Do not change the test.
3. foundation-scan fails on `userToken: "none"` in tests/integration/briefing-assistant-mock.test.ts:263. Replace the value with an obvious fake that the scan does not match, for example "test-token-not-a-secret". Never weaken the scan.
4. Pinned values, handled as F-031 handled them:
   - f022-pack-seed now expects 2.32.0 (F-022 holds 2.31.0);
   - f009-pack: generate, so the committed config, the seed and the log all name GEN-009-R25.
   Change nothing else in those files.
5. The shell tests (tests/unit/shell/route-decision, feature-pages, use-shell-session, PageErrorBoundary) fail because F-030's navigation change turns an item that had no screen into a real page.
   - Where a test used F-030's item as the example of "no screen yet", point it at an item that still has no screen.
   - Change no other expectation, and explain each change in the notes.
6. gitleaks: 5 generic-api-key hits on `subjectKey === "BRF-..."` lines in tests/security/briefing-meetings.test.ts (commits 045bd84c5a0 and f14df5c3392).
   - They are synthetic meeting keys. The product owner judged the same pattern "not secrets" on 16 Dec.
   - History is not rewritten. In new code, read those keys from the briefing plan or key, not from string literals next to the word "Key".
7. From review pass 8 ("worth fixing"):
   - tests/fixtures/briefing-web/replies.json gained a new packId, and its dates moved by a day. Either regenerate it from the current pack and say so in the pack, or restore it.
   - The guard should use the list key's own page size, not a fixed 25.
8. Do not run the full npm test. Run files alone or in small groups. The coordinator runs the gate suite again at the next pr gate. Commit one cause per commit, and commit nothing under test-results/.
9. Then tick T001, T036 and T040 with evidence, or say why each stays open.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
