# pr gate feedback #5

Fix the one blocking finding from the pass-4 independent review (`specs/042-data-warehouse-database-and/reviews/pr-review.md`, "Blocking"). Then commit round 4 as separate commits, one cause per commit.

1. `tests/integration/data-quality-earlier-keys.test.ts`, test "fr_026 DEC-F031-PACK-01 ruling B" (about lines 113-134), still fails. Run the file alone: 1 failed, 5 passed.
   - The failures look like `accountability-answer-key.json.views[33].expected.columns[0].rows: 25 entries to 24`. They occur in views 33, 34, 35, 40, 45, 90, 91, 92, 97 and 102.
   - After F-031's ids and F-042's own-G id are removed, the regenerated key has one entry fewer than the base key in those lists.
   - Compare `before` and `after` for `views[33]` after the removal. Find which base row drops out.
   - If the cap of 25 pushed a base row out because of the own-G commitment, change the generator or where the own-G commitment goes. The base rows must stay. This is a behaviour fix, not a test fix.
   - Do not loosen the check to allow shorter lists in general. The only allowed differences are counts that grew and lists that gained entries.
   - If you find the cap is intended and no generator change is right, do not add an exception yourself. Record it in `implementation-notes.md` as an open question for the owner, and leave the test failing.
   - Run the file alone and show it green.
2. Re-run `tests/integration/accountability-pack.test.ts` after the fix and report the result. The pass-4 reviewer did not run it.
3. Run the other files that `pr-feedback-4.md` lists, and report each result: f022-pack-seed, capture-pack, framework-pack-items, activity-pack and f022-store-budgets. Then run build, lint, type check and the security scan, and report each result. The pack says "verification did not run".
4. `tests/unit/role-lens-key-f042-guard.test.ts`, lines 1-3 and 11: reword the comment. The hash is the key at the last F-042 commit, not "as F-022 left it".
5. `tests/integration/data-quality-earlier-keys.test.ts`, the comment on `F042_REGENERATED_SEEDS`: name what each seed holds. sys-016 and sys-025 hold reference rows. The own-G item is in sys-006, as the messaging-seed comment says.
6. Commit the round-4 changes: the four test files and the fixture. Use one cause per commit and the `T### [FR-###] summary` format.

Decided by the coordinator under DLG-001: the draft's feedback, as written. Do not merge the base again and do not renumber.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
