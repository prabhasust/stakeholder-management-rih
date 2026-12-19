# pr gate feedback #4

PR gate, round 4: sent back by the coordinator under DLG-001. The branch is merged with the base that now holds F-031 (merge 44d46b791f2; F-042 renumbered to pack 2.33.0, GEN-036, GEN-009-R26, architecture section 33). Do not renumber again and do not merge the base again.

Observed, run alone on sdd/F-042 after the merge: 6 cases fail in three files that came with F-031. Fix these, and change nothing else in them.

1. tests/integration/data-quality-pack.test.ts syn_seed_03: it pins "2.32.0" for PACK_VERSION and pack.json. Compare with PACK_VERSION from tests/helpers/pack-version.ts instead, and keep a comment that F-031 took 2.32.0 and F-042 2.33.0.
2. tests/integration/data-quality-pack.test.ts syn_seed_01: CR-F042-01 puts F-042's items after F-031's, so F-031's items are no longer last. Keep the check that F-031's PACK-DQ items are the named list, in order and together. Then allow only F-042's own items (its reference rows and test items) after them, and nothing else.
3. tests/integration/data-quality-earlier-keys.test.ts (fr_025 other seed files; fr_026 earlier keys; fr_026 DEC-F031-PACK-01 ruling B). It compares with base commit 7ceccb8984 (pack 2.31.0). Keep that commit and keep every check. Set aside only F-042's own changes, each named in a comment citing F-042:
   - (a) The seed files F-042 regenerates (the three it reported different) go in a named set, as F-031 does with REGENERATED_SEEDS.
   - (b) An answer key that does not exist at the base commit (export-expectations.json) is F-042's own new key: leave it out by a named list, not by catching the git error.
   - (c) In the ruling B test, remove F-042's own ids as well as F-031's before comparing, so the only allowed differences stay counts that grew and lists that gained entries.
4. tests/unit/messaging-seed.test.ts t_seed_07 (and tests/fixtures/messaging-seed/seeds-before.json): re-record the fingerprints from the regenerated seeds only for the files the merge changed (sys-001-changes, sys-006, sys-008 and any F-042 seed). Say in the comment which feature changed each.

Then run, one at a time and alone: these three files, plus f022-pack-seed, capture-pack, framework-pack-items, accountability-pack, activity-pack and f022-store-budgets. All passed alone after the merge, apart from the three above; keep them passing. Do not run the full npm test; the coordinator runs the gate suite.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
