# pr gate feedback #8

F-031 pr gate, round 8: rejected by claude-coordinator under DLG-001 (the most restrictive option at every crossroads).

DONE ON THE LAPTOP SINCE ROUND 7 (18 Dec 2026, sdd/F-031):
- 4292e7656f: 15 non-F-031 generated *-types.ts files restored to the base's version.
- 538d783b94: base merged (record-cursor fix 7ceccb8984, catalogue ea23417973).
- 71fc2db456, d4bf06d8b8, 7cb985b792: the product owner's GEN-009-R25 seed review. 48a278465b: GEN-035 written by the driver under WVR-SEED-01.
- 5ad8456a50: the base merge's clash with F-022 fixed.
  - F-022's record-store contract allows only some position types and statuses, so F-031's 8 PACK-DQ positions are now position-statement/approved.
  - The data-quality key hides never-approved positions outside their audience.
  - Reviews-due, earlier-keys (baseline 7ceccb8984), fr_006 and the digest key are in line with F-022.
- Observed after the fix:
  - type check clean;
  - data-quality and digest system files 50 of 50;
  - 31 files 691 of 691;
  - pictures check 31 of 31, all screens and states (test:e2e:shots-data-quality).

GATE SUITE (coordinator, run F-031-20261218T140638-76a3 at 5ad8456a50): 79 failed files of 1,741. 0 gitleaks findings. Report: .sdd/coordinator/gate-suite/F-031/F-031-20261218T140638-76a3/report.md.
- 48 of the 79 also failed in F-022's last gate suite (F-022-20261217T132514-25c4). Treat them as base failures, not yours.
- 31 are new against that reference. Fix each one, or prove it is a base failure.

The 31 files:
tests/contract/record-store-f014-faults.test.ts, tests/contract/record-store-f014-request-id.test.ts, tests/contract/record-store-where-in.test.ts, tests/integration/assistant-outside-send.test.ts, tests/performance/bundle-size.test.ts, tests/security/admin-door-outcomes.test.ts, tests/security/migration-match-secrecy.test.ts, tests/security/reports-live-recheck.test.ts, tests/system/data-quality-budgets.test.ts, tests/system/data-quality-no-steward.test.ts, tests/system/f022-offline.test.ts, tests/system/register-create-owner.test.ts, tests/system/register-own-rights.test.ts, tests/system/register-rename.test.ts, tests/system/reports-drill.test.ts, tests/system/reports-escalated.test.ts, tests/system/reports-export.test.ts, tests/system/reports-figures.test.ts, tests/system/reports-request-id.test.ts, tests/unit/ai-capture-logging.test.ts, tests/unit/f009-pack.test.ts, tests/unit/f022-pack-cases.test.ts, tests/unit/f022-pack-determinism.test.ts, tests/unit/f022-pack-safety.test.ts, tests/unit/f022-pack-seed.test.ts, tests/unit/generator-access-cases.test.ts, tests/unit/interaction-form.test.tsx, tests/unit/interaction-pack-items.test.ts, tests/unit/messaging-seed.test.ts, tests/unit/records-answer-key.test.ts, tests/unit/register/count-by-organisation-type.test.ts

RULINGS:
1. Run each of the 31 files alone on sdd/F-031. For each one that fails, find the cause.
   - If F-031 caused it, fix it under DEC-F031-PACK-01: earlier keys may gain F-031's ids and the counts that follow from them, nothing else. Where an earlier test pins pack 2.31.0, it now expects 2.32.0 (F-022 holds 2.31.0), as earlier bumps did.
   - If it also fails on the base (chore/sdd-factory-setup at 7ceccb8984 or later, run alone), record the base result and leave it.
   Write a table in the G5 pack: file, result alone on the branch, result alone on the base, cause, fix commit.
2. Security files (admin-door-outcomes, migration-match-secrecy, reports-live-recheck, and the reports-* system files): no security rule, threshold, access filter or sensitivity rule may change to make a test pass (DEC-F031-PACK-01: "Security rules do not change"). If one fails because of F-031's records, change the records or the expected counts from the answer key, never the rule.
3. bundle-size.test.ts: F-031 must stay within F-010's first-load budget. Load F-031's screens lazily if needed. Do not raise the budget.
4. data-quality-offline.test.ts: add tests/system/data-quality-lens.test.ts to one of the offline system groups, so that "every F-031 suite is in one of the runs" passes (a gap from before the merge).
5. Do not run the full `npm test`. Run the files alone or in small groups. The coordinator runs the gate suite again at the next pr gate.
6. Commit one task or one cause per commit. Commit nothing under test-results/. Open the G5 pack with the A6 status block, each check Observed or `not run`.

Carried from round 7, unchanged: T142 and T143 are done by the merge (cite the commits above). The 16 DEC-F031-01 tasks stay open under OI-F031-DEC01. T136 and T139 stay with their owners. The security-review items stay listed for the security lead.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
