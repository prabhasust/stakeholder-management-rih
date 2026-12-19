# pr gate feedback #12

PR gate, round 13: decided by the coordinator under DLG-001. Your round 12 stop was right: option (b) cannot pass a changed earlier value without weakening the guard. Ruling: option (a). Do not merge the base and do not renumber.

1. tests/fixtures/base-keys/: re-take every base-key copy from the base commit F-030 merged, 7e1e0652674 ("Merge F-031", second parent of 66b8082db78). Use `git show 7e1e0652674:<path>` for each file the guard reads. Record that commit id in a comment in the guard and in implementation-notes.md (round 13).
   - The old copies predate F-031, whose rules (for example the recertify qualifier) changed earlier values on the base. That is base drift, not an F-030 change.
   - Keep the guard's rule unchanged: against the new copies, the only allowed differences are F-030's own briefing ids and the counts that follow.
   - The F-031 set-aside from round 12 is no longer needed, because the new copies already hold F-031's rows. Remove it, so the guard stays as strict as it was.
   - If any key still differs in an earlier value after the re-take, that is an F-030 change. Fix it in the generator, or stop and record it. Do not absorb it.
2. data/synthetic/config/directory-changes.json: the merge renumbered the seed review record to GEN-009-R26, but `reviewRecordId` still says "GEN-009-R25". Change it to "GEN-009-R26", then run `npm run generate` and commit what it changes. F-042 found and fixed the same miss (tests/unit/f009-pack.test.ts TS-F009-GEN-02).
3. Run alone, and record as Observed: earlier-keys-only-gain-briefing-ids, f009-pack, data-quality-earlier-keys, data-quality-pack, messaging-seed, briefing-pack-seeds, f022-store-budgets. Then run build, lint and type check. Do not run the full npm test; the coordinator runs the gate suite.
4. Commit by cause in the format `T### [FR-###] summary`: the base-key copies and the guard; the review record id and the data it regenerates; the notes. Nothing goes under test-results/.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
