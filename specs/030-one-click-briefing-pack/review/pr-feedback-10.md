# pr gate feedback #10

PR gate, round 11: sent back by the coordinator under DLG-001. The branch is merged with the base that now holds F-031 (merge 66b8082db78; F-030 renumbered to pack 2.34.0, GEN-036, GEN-009-R26, architecture section 33; listIssues budget 23 under the owner's ruling). Do not renumber again and do not merge the base again.

Gate suite F-030-20261218T235129-06cd, compared by test case. Ten new cases are timeouts under load. reports-live-recheck T-RF-03 and briefing-pack-seeds pass alone (Observed). briefing-pack-seeds was fixed by the coordinator in f2b1a22f475: base version 2.32.0.

Observed, run alone on sdd/F-030: 5 cases fail in three files that came with F-031. Fix these, and change nothing else in them.

1. tests/integration/data-quality-pack.test.ts syn_seed_03: it pins "2.32.0" for PACK_VERSION and pack.json. Compare with PACK_VERSION from tests/helpers/pack-version.ts instead, and keep a comment that F-031 took 2.32.0 and F-030 2.33.0.
2. tests/integration/data-quality-earlier-keys.test.ts (fr_025 other seed files: sys-021.json differs; fr_026 earlier keys and fr_026 DEC-F031-PACK-01 ruling B: briefing-answer-key.json is not at the base commit). It compares with base commit 7ceccb8984 (pack 2.31.0). Keep that commit and keep every check. Set aside only F-030's own changes, each named in a comment citing F-030:
   - (a) The seed files F-030 changes (sys-021.json, and any other F-030 seed) go in a named set, as F-031 does with REGENERATED_SEEDS.
   - (b) An answer key that does not exist at the base commit (briefing-answer-key.json and any other F-030 key) is F-030's own new key: leave it out by a named list, not by catching the git error.
   - (c) In the ruling B test, remove F-030's own ids (briefing rows) as well as F-031's before comparing, so the only allowed differences stay counts that grew and lists that gained entries.
3. tests/unit/messaging-seed.test.ts t_seed_07 (and tests/fixtures/messaging-seed/seeds-before.json): re-record the fingerprints from the regenerated seeds only for the files the merge changed. Say in the comment which feature changed each.

F-042 gets the same rulings for its own files. Keep your helper names feature-specific (for example F030_SEEDS, F030_KEYS), so the two branches merge cleanly later.

Then run, one at a time and alone: these three files, plus briefing-pack-seeds, f022-pack-seed, capture-pack, framework-pack-items, f022-store-budgets and navigation. Keep them passing. Do not run the full npm test; the coordinator runs the gate suite.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
