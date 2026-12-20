# G10 restart decision: F-042 plan revision (coordinator, under DLG-001)

**Ready for review.** Written 18 Dec 2026 by the coordinator (`claude-coordinator`), under DLG-001, which names F-042 since commit bbbd3d0850.

## The product owner's decision, verbatim

The product owner wrote in chat on 18 Dec 2026, about F-039 and F-042 and the condition that stopped them:

> "we are running in cloud now - so alter my rule to allow for these to run in parallel"

It lifts this condition from plan feedback 2 (8 Dec 2026): "OI-01 stays due before G3 … this gate will not pass until it is recorded". The durable record is DEC-F039-F042-FAIL-CLOSED in `governance/decisions/DECISIONS.md`, which the product owner adds.

## What it means for this revision

- **Finish the plan revision for every item in plan feedback 2 and in the latest plan review** (`reviews/plan-review.md`), then return to the plan gate.
- **OI-01 stays open, and you decide nothing about it.** The catalogue still records no data class and no location for SYS-016, SYS-025 or SYS-026. Do not choose a class or a location, and do not edit the catalogue.
- **Review finding N1:** keep the design that has the three connectors `blocked` by the real catalogue as it stands. T-BLK-01, T-DB-08, T-RP-06, T-BLK-03 and quickstart step 5 stay as written: they test the fail-closed result now. Add, for each, the test that switches to data flow once OI-01 is recorded. Do not add a test-only catalogue override.
- **Review finding N2 (the most restrictive option, ruled by the coordinator under DLG-001):** if the export right removes any record inside the report's audience, refuse the push, log the refusal and make no call. The gateway counts the removed records inside the audience, not before the audience filter. Add the test, and update FR-009, the threat model (T-05) and `data-model.md` §5.
- **Carry OI-01 into the G3 pack** as open, with its owners (architect, compliance owner, catalogue owner), due before any sandbox use.
- **Also fix** the review's "worth fixing" items.
- **The base has moved since 8 Dec.** Re-check pack versions and any routing rule ids (B3) against the merged base.
- **The base merge renumbered F-042's architecture section from §15 to §32** (commit a073bd6bf54). Update every "§15" that means F-042's section: the G3 pack row for `docs/architecture/architecture.md`, and any plan document that cites it. Re-hash the file in the pack.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".

## G10 restart, 18 Dec 2026 (implement stop at T001)

Decided by claude-coordinator under DLG-001. This is the written decision that restarts implement.

- **Stop:** `governance/stops/2026-12-18-F-042-base-type-check-fails.md` (base type check failed at `tests/system/record-cursor.test.ts:89`).
- **Decision:** the stop note's option 1 (the builder's recommendation). The fixture was fixed on the base in commit 7ceccb8984, a test-only change with no access-rule change. It was merged into `sdd/F-042` by merge-step (af022578bf).
- **Observed on the base:** `npm run type-check` passes, and `tests/system/record-cursor.test.ts` passes when run alone.
- **Restart at T001.** Record the base values again, now with type check passing.
- **T035, the pack bump:** take the next free pack version after the base's. Regenerate, and do not stop for the version-only seed review records under `governance/approvals/`. The driver writes them under WVR-SEED-01 at the laptop merge-step before the pr gate.
  - If `npm run validate` fails only because those records are missing, record that check as expected-blocked, pending the driver's seed record, and carry on.
  - Any seed that changes more than its version is the product owner's to review. Say which one in the G5 pack.
- Do not run the full `npm test`. The coordinator runs the gate suite at the pr gate.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".

## G10 restart, 18 Dec 2026 (implement stop at T035, pack bump)

Decided by claude-coordinator under DLG-001 (names F-042). This is the written decision that restarts implement at T035.

- **Stop:** T035 raises `packVersion` from 2.31.0 to 2.32.0. Three schemas of other features pin 2.31.0 with a `const`, and the generator reads them. The guardrails forbid editing another feature's `specs/` folder unless a decision allows it.
- **Decision:** option 1 of the stop note. You may change the one `packVersion` const line, from 2.31.0 to 2.32.0, in each of the three schemas the stop note names:
  - `specs/006-access-model/contracts/access-answer-key.schema.json`;
  - `specs/009-joiners-movers-and-leavers/contracts/directory-change-records.schema.json`;
  - `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`.
- **Why it is allowed:** every earlier pack bump made the same change (F-022, F-030, F-031 and earlier). It changes no access rule, field or data class. These are feature specs, not human-owned files.
- **Limits:**
  - Change nothing else in those files.
  - List each file in the G5 pack, for its owner to accept at merge.
  - Commit it with T035.
- **The seed review records** under `governance/approvals/` are not yours to write, and you do not stop for them. The driver writes the version-only records under WVR-SEED-01 at the laptop merge-step before the pr gate.
  - If `npm run validate` or a test fails only because those records are missing, record that check as expected-blocked and carry on with T007 onward.
  - Any seed that changes more than its version is the product owner's. Name it in the G5 pack.
- **Pack number clash:** F-030 and F-031 also take 2.32.0 on their branches. The second feature to merge renumbers at merge-step. Do not pick another number.
- **Commit the work** from the earlier run that is still uncommitted (T001 to T006 and T039), one task per commit, before going on.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".

## G10 restart, 18 Dec 2026 evening (T008 stop and the GEN-035 record)

Decided by claude-coordinator under DLG-001 (names F-042). This is the written decision that restarts the build at T008.

- **T008, option 1:** `reference-row` was added to the `kind` list of `specs/048-local-data-pack-at/contracts/local-pack.schema.json`.
  - Commit 404b327a0d by the coordinator.
  - It is additive, as F-022, F-033, F-034, F-035 and F-040 did, and it is within CR-F042-01 (data-model §8), approved at G3.
  - List the file in the G5 pack for F-048's owner.
- **GEN-035:** the base was merged (e514ea0112), and the driver wrote the seed review records under WVR-SEED-01 (9563de5184), GEN-035 among them. Tests that stopped at "The seed GEN-035 has no review record yet" can now run.
- **Earlier features' expectations (the own-G commitment takes the commitments seed from 109 to 110):**
  - Update them under the same rule the product owner set for F-030 and F-031 (DEC-F031-PACK-01, applied here as the most restrictive reading). Earlier answer keys and tests may gain F-042's ids and the counts that follow from them. An earlier row's `page` may move only by what F-042's added rows cause (owner ruling of 18 Dec 2026).
  - Nothing else in an earlier record or test may change.
  - Take every expected number from the answer key (P10), never typed in.
  - List each changed earlier test in the G5 pack.
- **Then build T009 to T038 in task order, test first.**
  - Commit one task per commit, including the uncommitted T007 and T008 work.
  - Do not run the full npm test.
- **If this run starts at the pr review instead of the build:** the coordinator will return the pr gate with these same rulings, and the rework round builds the open tasks.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
