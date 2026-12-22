# pr gate feedback #13

PR gate, round 14: decided by the coordinator under DLG-001. Do not merge the base and do not renumber.

Done for you: the coordinator re-took all 28 copies in tests/fixtures/base-keys/ from 7e1e0652674, with git show and gzip -9 -n, in commit 54231b8d8. Do not re-take them again. Observed after the re-take: earlier-keys-only-gain-briefing-ids passes 38 of 40, with the round 12 F-031 set-aside still in place.

Commits: commit your work this round, by cause, in the format `T### [FR-###] summary`. This feedback overrides the "do not commit" default for this round only. If your tools still refuse, leave the work staged and say so.

1. Remove the round 12 F-031 set-aside from tests/contract/earlier-keys-only-gain-briefing-ids.test.ts. The new copies already hold F-031's rows. Add a comment naming 7e1e0652674, and a round 13/14 entry in implementation-notes.md. Leave the guard's rule as it is.
2. The two cases still failing are F-030 changes to earlier values. Fix them in the generator, not in the guard:
   - writing-audit.json [4132]/writingRunId changed. The row is an F-031 data quality row (PACK-DQ person). Its run id moved because F-030's briefing items come before F-031's items in the pack, and the writing run ids are counted by position. Number F-031's writing runs without F-030's items, the same way generate-pack.ts already leaves briefing items out of itemsBeforeDataQuality for F-031's layout, so every F-031 row keeps its base run id.
   - framework-answer-key.json: 5 differences. Find each one, and fix the cause in the generator in the same way.
   - If a difference cannot be fixed without moving F-030's items in the pack, stop and record it with the exact entries. Do not absorb it.
3. data/synthetic/config/directory-changes.json already says GEN-009-R26. Run `npm run generate` and commit what it changes.
4. Run alone, and record as Observed: earlier-keys-only-gain-briefing-ids (40 of 40), f009-pack, data-quality-earlier-keys, data-quality-pack, messaging-seed, briefing-pack-seeds and f022-store-budgets. Then run build, lint and type check. Do not run the full npm test; the coordinator runs the gate suite.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
