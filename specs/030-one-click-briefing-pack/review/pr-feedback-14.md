# pr gate feedback #14

PR gate, round 15: decided by the coordinator under DLG-001. The branch is merged with the base that holds F-031 and F-042 (merge-step, 19 Dec 15:20 UTC; F-030 renumbered to pack 2.35.0, GEN-037, GEN-009-R27). Do not merge the base again, do not renumber, and do not re-take the base-key copies.

Done for you on the laptop (do not redo):
- c2555df31f: briefing-pack-seeds BASE_VERSION is the base's 2.33.0; syn_seed_01 sets aside the three seeds F-042 regenerates (sys-016, sys-025, sys-026); directory-changes.json reviewRecordId is GEN-009-R27. f009-pack and briefing-pack-seeds pass alone (41 tests).
- baa47f6ada: tests/fixtures/base-keys re-taken from 39aace2a92 (git show, gzip -9 -n). earlier-keys-only-gain-briefing-ids passes 40 of 40 alone.

Gate suite F-030-20261219T152356-b0c2 failed. The coordinator compared it by case with F-042's last suite and ran each new failing file alone on F-030 and on a clean checkout of the base 39aace2a92 (Observed, 19 Dec 16:00-16:35 UTC). These fail alone on F-030 and pass alone on the base, so they are F-030's to fix:

1. Shell "not ready yet" examples: tests/unit/shell/route-decision.test.ts (3 cases), tests/unit/shell/feature-pages.test.tsx (fr_001), tests/unit/shell/components/PageErrorBoundary.test.tsx. F-031 built Data quality on the base, and F-030 builds Briefings, the last item without a screen, so no real catalogue item is left with built: false. Keep every check. In each test, build a test-only copy of the navigation catalogue that adds one synthetic item with built: false (an obvious test name, the same roles as Briefings), and use it for the not-ready-yet cases. Do not change packages/navigation-catalogue or any product setting. Check tests/unit/shell/navigation-catalogue.test.ts the same way.

2. tests/unit/design-screen-list.test.ts: "row 6" of the plan's Screens table has no entry in the design screen list. Add the entry (or correct the row reference) so every row and named state has one. Do not remove the row.

3. F-031's tests/system/data-quality-reviews-due.test.ts fr_005: leadA and leadB on all get 17 items where the key's count of F-031's own cases is 15. F-030's items are counted as F-031's. Set aside F-030's ids (isBriefingItem) where the test counts F-031's own cases, as the earlier rulings did for F-031's other tests. Do not change F-031's counts or checks.

4. F-042's tests now count F-030's rows. Set aside F-030's ids (isBriefingItem) in each, and keep every F-042 check and count:
   - tests/unit/role-lens-key-f042-guard.test.ts: the role lens answer gains F-042's own-G commitment and F-030's ids, nothing else.
   - tests/unit/wider-backend-seeds.test.ts T-SEED-06: SYS-006 is 3750 where F-042 expects 3620; count without F-030's rows.
   - tests/integration/wider-backends-export-logging.test.ts T-EXP-03: commitment export holds 2 rows where 1 is expected; leave F-030's out.
   Then tests/integration/wider-backends-offline.test.ts must pass alone.

5. tests/unit/messaging-seed.test.ts t_seed_07: re-record tests/fixtures/messaging-seed/seeds-before.json after your last regeneration, naming which feature changed each file.

Passed alone on F-030 (Observed by the coordinator), so their suite failures were load; no action: relationship-access-log, register-owners, migration-audit, reports-figures, reports-refresh, reports-live-recheck, reports-ring-fence, access-probe-issues-library, interaction-doors-reached, local-smoke-start, reports-faults-other-screens, supplied-list-leak, data-quality-no-steward, reports-export, role-lens-faults, generation-log, identity-seed-rebasing, shell-coverage, flows-seed-build, generate-directory.

gitleaks: the same five generic-api-key findings in tests/security/briefing-meetings.test.ts (commits f14df5c339 and 045bd84c5a) as in the two earlier suites. They are in history; do not rewrite history. The product owner decides them at approval.

6. Run alone, and record as Observed: route-decision, feature-pages, PageErrorBoundary, navigation-catalogue, design-screen-list, data-quality-reviews-due, role-lens-key-f042-guard, wider-backend-seeds, wider-backends-export-logging, wider-backends-offline, messaging-seed, earlier-keys-only-gain-briefing-ids, briefing-pack-seeds, f009-pack. Then run build, lint and type check. Do not run the full npm test; the coordinator runs the gate suite.

7. Commit by cause in the format T### [FR-###] summary. Restore test-results/ (git checkout HEAD -- test-results), and commit nothing under it.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
