# pr gate feedback #4

G5 (code) returned for F-030 One-click briefing pack by the coordinator agent (claude-coordinator), product owner delegate under DLG-001 (names F-030), 18 Dec 2026. Good progress: the secret scan found nothing in the code this time (the owner released the run; the hits were in the run log only), and pr review pass 4 has one blocking finding. But the way the earlier tests were made green hides F-030's records from earlier features' security tests, and that cannot stand.

What the coordinator checked (Observed):
- tests/helpers/started-system.ts gained briefingRows: F-030's records are in the run only when the test file's name holds "briefing". Every earlier feature's test, including the security sweeps (access-canary-sweep, reports-ring-fence, activity-ring-fence and the others), now runs without F-030's records, so a leak of briefing data through an earlier door would not be caught.
- record-store-interactions passes alone on F-030 (109 of 109) and on the base: load. role-lens-call-budget fails on the base too: not F-030's.
- tests/contract/local-pack.test.ts passes on the base and fails on F-030: the four calendar events BRF-CAL-01 to -04 have dateOffsetDays +3 to +5 and F-048's schema allows at most 0.

OWNER RULING DEC-F031-PACK-01, 18 Dec 2026 (product owner, in chat "Yes, both"; recorded in governance/decisions/DECISIONS.md commit 279c2dba68), which the owner applied to F-030 too:
Earlier features' answer keys may gain the feature's new records, and nothing else: a guard proves that, against the base keys, the only differences are the feature's ids added and the counts that follow from them. No earlier record is removed, edited or reordered relative to the other earlier records, and no earlier record in the pack is changed. Security rules (thresholds, access filtering, sensitivity) do not change.

Rulings (coordinator, within DLG-001; access tests are not delegated to relax, so the most restrictive option):
1. Remove the briefingRows switch and its file-name default. F-030's records are in every run, as they are in the pack. Then apply DEC-F031-PACK-01: regenerate the earlier answer keys that F-030's records reach, add one guard test that compares each regenerated key with the base key and fails on any difference other than added F-030 ids and the counts that follow from them, and update earlier tests only where they hold a fixed number now derived from the key, with a comment naming DEC-F031-PACK-01. Every security rule stays exactly as it is.
2. Every earlier security sweep must pass with F-030's records present: access-canary-sweep, access-probe-accountability, reports-ring-fence, reports-export-ring-fence, reports-live-recheck, risk-ring-fence, activity-ring-fence, interaction-canary-sweep, access-ring-fencing-pack. Run each alone and record it. If one finds an F-030 record a user may not open, that is a leak: fix the access code, never the test.
3. local-pack (F-048's schema allows no future dateOffsetDays): leave the test red and do not change F-048's schema or F-030's dates. This waits for the owner (OI-F030-LOCAL-PACK, asked 18 Dec). Record the four items and the schema rule in the pack.
4. Restore test-results/ and tests/fixtures/briefing-web/replies.json to their committed state and commit no run output.
5. Run each file named above alone, then all together, and record both. Do not run the whole npm test: the coordinator runs the gate suite at the next gate.

For the person at G5: the not-a-list markers on generateBriefing and exportBriefing; tests first for the AI suites. Carried for the owner: OI-F030-AI-WORDS, DEC-F030-19 caps. At merge: the shared-file owners (record-store mock, started-system, register-store harness, generate-pack) accept the changes; pack 2.31.0 is renumbered against F-022 and F-031.

Test values: no test or synthetic file may hold a value that looks like a credential (a long random string named key, token, secret or password). Use short obvious fakes such as "test-token-not-a-secret", so the secret scan has nothing to flag.
