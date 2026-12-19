# pr gate feedback #2

PR gate, round 2: decided by the coordinator under DLG-001, taking the most restrictive option where the draft left a choice. The branch is merged with the base that holds F-031 (merge d598a2baf; F-039 renumbered to pack 2.33.0, GEN-036, GEN-009-R26, architecture section 33). Do not merge the base again and do not renumber. Observed: no human-owned file differs between F-039's merge base and the branch; the files the pack listed are base drift.

1. tests/unit/access-plants.test.ts:104 (permittedViewers of 25 seeded users): option (b). Keep the test unchanged. Change F-039's data model and seed derivation so its items' permittedViewers meet the test's rule. Do not widen anyone's access, and do not add exceptions to the test.
2. assistant-offline and assistant-outside-send:
   - assistant-outside-send also fails on the base. The coordinator observed this on 19 Dec on the base at 2026eab9409, with the same store-contents assertion. Record it in implementation-notes.md as a base failure.
   - assistant-offline: run it alone in a clean checkout of the base commit (not the main checkout, where vitest also collects .sdd/worktrees copies), and alone on F-039. If the base passes and F-039 fails, find and fix the cause in F-039. Do not record a load race without that evidence.
3. tests/system/access-probe-register.test.ts: fix it within the approved plan. Do not raise its timeout. If it only times out under load, show it passing alone, as Observed.
4. The merge put F-039's items after F-031's data quality items in the pack (generate-pack.ts), so no earlier item moves. Update any F-039 test that pinned their old position, and do not move them back.
5. F-031's own tests now fail on later features (the same rulings as F-030, F-032 and F-042):
   - data-quality-pack syn_seed_03: compare with PACK_VERSION, not "2.32.0".
   - data-quality-earlier-keys: keep base commit 7ceccb8984 and every check. Set aside only F-039's own seeds (sys-015, sys-019 and sys-024) in a named set F039_SEEDS, and its new keys not at that commit in F039_KEYS. In the ruling B test, remove F-039's own ids as well.
   - messaging-seed t_seed_07: re-record tests/fixtures/messaging-seed/seeds-before.json after your last regeneration, naming which feature changed each file.
6. data/synthetic/config/directory-changes.json: change `reviewRecordId` from "GEN-009-R25" to "GEN-009-R26" (the merge renumbered the record). Then run `npm run generate`. tests/unit/f009-pack.test.ts TS-F009-GEN-02 must pass alone.
7. Run alone, and record as Observed: access-plants, assistant-offline, assistant-outside-send, access-probe-register, f009-pack, data-quality-pack, data-quality-earlier-keys, messaging-seed, activity-pack, capture-pack, f022-pack-seed and door-inventory. Then run build, lint and type check. Do not run the full npm test; the coordinator runs the gate suite.
8. Commit by cause in the format `T### [FR-###] summary`. Restore test-results/ (git checkout HEAD -- test-results), and commit nothing under it.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
