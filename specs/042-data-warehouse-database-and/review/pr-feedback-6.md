# pr gate feedback #6

PR gate, round 6: sent back by the coordinator under DLG-001. The pass-5 review lists 3 blocking findings, so approval is not allowed. Fix them as below, and change nothing else. Do not merge the base and do not renumber. The base F-042 merged is ce3828c29ce (second parent of 44d46b791f2); it holds F-031.

1. tests/unit/role-lens-key-f042-guard.test.ts: the guard must not snapshot its own output. Replacing the hash with the key's current value, minus F-042's id, means the guard can never catch an F-042 change. Restore its meaning:
   - Read the role lens key at the base commit ce3828c29ce with git show, as data-quality-earlier-keys does with its BASE_COMMIT.
   - Strip F-042's own-G id from the current key.
   - Compare the two canonical forms, ignoring only the pack version stamp.
   - Remove the 64-character hash constant entirely, and give no constant or variable a name containing "key", "token" or "secret". Example: BASE_COMMIT and ROLE_LENS_PATH.
   - If the comparison fails, the difference is an F-042 change to an earlier entry. Fix it in the generator, not in the test.
2. tests/unit/wider-backend-seeds.test.ts line 120: SYS-006 is 3620 against a pinned 3364. 256 of the difference is F-031's PACK-DQ rows, merged with the base (Inferred: 3620 - 3364 = 256 = F-031's item count). Do not pin today's count:
   - Observe the base counts at ce3828c29ce for each listed seed, write them into `base` with a comment "Observed at ce3828c29ce (base with F-031)", and keep the rule that F-042 adds exactly one item to SYS-006 and none to the others.
   - If any other seed's count differs from the base, that is an F-042 change. Report it, and do not absorb it.
3. tests/unit/messaging-seed.test.ts t_seed_07: re-record tests/fixtures/messaging-seed/seeds-before.json after the last regeneration of this round, and only then. The comment names which feature changed each file.
4. The own-G due date (data/synthetic/wider-backend-forms.ts, 2027-03-31): confirm that no test or screen treats it as overdue or due soon, and that the implementation notes' sentence about it is complete. Record the check as Observed.
5. Commits: one cause per commit, in the format `T### [FR-###] summary`. The causes are: the generator due date; the regenerated data; the guard; the seed counts; the fingerprints. Nothing goes under test-results/.
6. Checks: run build, lint and type check, and record each as Observed. Record gitleaks as "not run: coordinator gate suite". Run alone and report: the four files above, plus data-quality-earlier-keys, data-quality-pack, accountability-pack, activity-pack, f022-pack-seed, capture-pack, framework-pack-items and f022-store-budgets. Do not run the full npm test.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
