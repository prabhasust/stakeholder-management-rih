# pr gate feedback #11

Fix the two blocking findings in `specs/030-one-click-briefing-pack/reviews/pr-review.md` (pass 10), then re-run the gate suite.

1. `tests/contract/earlier-keys-only-gain-briefing-ids.test.ts` (line 173, using `tests/fixtures/base-keys/`) fails 13 of 40 cases. The cause is F-031 rows that came in with the merge.
   - Use option (b) from the review. Do not re-take `tests/fixtures/base-keys/`.
   - Make the guard set F-031's rows aside the same way `tests/support/f031-earlier-keys.ts` does, with `f031RowIds` and `withoutF031Rows`.
   - Keep F-030's own briefing-row check in the guard. Do not weaken the guard for any other row.
   - Run the file alone and check that all 40 cases pass.
   - Record the choice, "option (b), F-031 rows set aside", in `specs/030-one-click-briefing-pack/implementation-notes.md` under the round 12 entry. Name it in the pack.
2. Clean the working tree and commit by cause, one task per commit with the message `T### [FR-###] summary`.
   - Run `git checkout HEAD -- test-results/` to drop the modified `interaction-store-calls.json` and `register-duplicate-timing.json`.
   - Commit these files in separate commits by cause:
     - `tests/integration/data-quality-pack.test.ts` (syn_seed_03)
     - `tests/integration/data-quality-earlier-keys.test.ts` and the guard fix from item 1 (earlier-keys)
     - `tests/unit/messaging-seed.test.ts` and `tests/fixtures/messaging-seed/seeds-before.json` (messaging-seed fingerprints)
     - `specs/030-one-click-briefing-pack/implementation-notes.md` and `specs/030-one-click-briefing-pack/review/pr-feedback-10.md`
3. Do not edit `AGENTS.md`, `CLAUDE.md`, `.github/` or `governance/`.
4. In the pack, list any task still unticked (T001, T036, T039, T040 carry "left unticked" notes) with the reason. Do not tick a task without a run behind it.

Decided by the coordinator under DLG-001: the draft's feedback, option (b), as written. Do not merge the base and do not renumber. Do not run the full npm test; the coordinator runs the gate suite.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
