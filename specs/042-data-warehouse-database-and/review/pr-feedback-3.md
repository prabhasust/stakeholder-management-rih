# pr gate feedback #3

F-042 pr gate, round 3: rejected by claude-coordinator under DLG-001 (the most restrictive option at every crossroads). THIS IS THE WRITTEN DECISION THAT RESTARTS THE BUILD (G10).

DONE IN ROUND 2: CR-F042-04 written. Question A is fail closed (own-G exports nothing). Question B is carried as OI-F042-ESCALATEDTO. T019 and T038 are ticked. Review pass 3 found nothing blocking.

GATE SUITE F-042-20261218T201217-f94a (cloud, at dedd4be733d): 63 of 1,740 files failed; 0 gitleaks findings. Report: .sdd/coordinator/gate-suite/F-042/F-042-20261218T201217-f94a/report.md.
- 49 of them also fail in the base reference suite (F-022-20261217T132514-25c4).
- Also base failures, so leave them alone:
  - ai-capture-logging: it puts the wall-clock date in a log;
  - shell-frame.spec.ts:46: out of date since the Interactions page;
  - timeouts at 5,000 ms (admin-retired-values, reports-escalated, reports-export): run each alone, and record it as passing.

FIX THESE (F-042's):
1. SECURITY: foundation-scan fails on `Token: "token-after"`, in tests/unit/access-exports.test.ts:49 (`nextChangeToken`). Use an obvious fake that the scan does not match, for example "test-change-marker-after". Never weaken the scan.
2. records-seed-forms: record 3363's `itemId` breaks the records-seed pattern `^(PACK-[A-Z]+-[0-9]{3,5}|INT-…|COM-…|PLANT-ACCESS-…|FAULT-SYS-006-…)$`.
   - Give F-042's items ids that fit the existing pattern, for example PACK-REF-NNNNN with 3 to 5 digits.
   - Do not change the schema. If no id can fit, stop and record a change request for the product owner.
3. role-lens-coverage: `readReferencePage` and `runReferenceQuery` (/api/v1/reference-data) carry no `x-srih-role-lens` marker.
   - Follow F-015's rule as written. If these doors return records under F-015's lens rule, add the marker to F-042's own contract as CR-F042-05, and apply the lens.
   - If F-015 gives a named way to mark a door as outside the lens (reference data that holds no record), use that way, and give the reason in the contract.
   - Do not change F-015's test or its rule.
4. role-lens-answer-key (LS-07, 102 against 101), role-lens-lists, timeline-merge (100 against 101) and f022-offline (its nested run): F-042's rows appear in earlier lists.
   - Fix this under DEC-F031-PACK-01 (owner ruling, 18 Dec 2026, "page follows position"). An earlier key or list may gain F-042's ids and the counts and pages that follow from them, and nothing else.
   - Prove it with a guard, as F-030 and F-031 did.
5. f022-pack-seed now expects 2.32.0 (F-022 holds 2.31.0), as F-031 and F-030 did. Change nothing else in that file.
6. assistant-offline and assistant-outside-send fail on store contents. F-039 and F-030 fail the same way and F-031 does not, so they may come from the base. Run both alone on sdd/F-042, and record the result. If they fail, find whether F-042's records cause it. Fix only what F-042 causes.
7. From review pass 3: pin the own-G export test to the one outcome the hub gives, check the mock request count in both cases, and remove the stale skip comment.
8. Do not run the full npm test. Run files alone or in small groups. The coordinator runs the gate suite again at the next pr gate. Commit one cause per commit, and commit nothing under test-results/. Update the G5 pack with a row for each file above.

Carried: OI-F042-EXPORT and OI-F042-ESCALATEDTO for the product owner. CR-F042-04 is re-approved at the code gate.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
