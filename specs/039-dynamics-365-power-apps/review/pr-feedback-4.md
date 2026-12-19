# pr gate feedback #4

PR gate, round 4: decided by the coordinator under DLG-001. The independent review (pass 4) found no blocking finding, and rounds 1 to 3 are settled. The gate suite F-039-20261219T170137-d5ed failed; the coordinator compared it by case with F-042's last suite and ran each new failing file alone on F-039 and on a clean checkout of the base 39aace2a92 (Observed, 19 Dec 17:35-18:02 UTC). Do not merge the base again and do not renumber.

These fail alone on F-039 and pass alone on the base, so they are F-039's to fix:

1. tests/contract/f039-seed-routing.test.ts t_seed_07: the hashes of sys-001.json and sys-001-changes.json differ from the ones the test pins. The merge renumbered the review records (GEN-037, GEN-009-R27), which changes those two files. Re-record the pinned hashes from the merged base's seeds, and say in a comment which merge changed them and why. Every other seed hash stays as it is. Then tests/integration/f039-offline.test.ts must pass alone (its only nested failure is this one).

2. tests/contract/seed-routing.test.ts FR-007: a seed record of scope network, data class general has 25 permitted viewers where its pack item has 2 (MOCK-READONLY-PERSONA, MOCK-TEST-PERSONA). Every seed record must carry the same scope, sensitivity and forms as its pack item. Find which of F-039's records it is (the round 2 permittedViewers change is the likely cause) and make the seed and the pack item agree, without widening anyone's access and without changing the test. tests/unit/access-plants.test.ts must still pass alone.

3. tests/unit/framework-pack-items.test.ts syn_seed_01: "F-035's activity items are the last items" finds none. F-039's items now come after the base's last items. Set aside F-039's items (isF039Item) where the test looks for the last items, as the merge did for F-031 and F-042. Do not reorder any item.

4. tests/unit/role-lens-pack.test.ts syn_saf_09: the step rows now include F-039's PACK-ITEM-390001, whose column accountid matches the identifier check. The step is the role lens's own rows. Set aside F-039's items (isF039Item) in stepItems, next to F-031's, and do not change the check.

Fail on the base as well (Observed alone on 39aace2a92), so not F-039's; record them in implementation-notes.md as base failures with this evidence, no change: tests/security/mock-boundary.test.ts T-13 (dependency-cruiser reports one violation), tests/system/role-lens-call-budget.test.ts nfr_001, and, from round 3, assistant-offline and assistant-outside-send.

Passed alone on F-039 (Observed), so their suite failures were load; no action: ai-capture-send, ai-capture-pack-safety, timeline-block, directory-labels, directory-safety, flows-seed-build, generation-log, identity-seed-rebasing, shell-coverage, supplied-list-leak, register-own-rights, register-owners, relationship-access-log, role-lens-faults, start-command, reports-filters, access-probe-commitments, access-probe-issues-library, interaction-doors-reached.

Draft questions settled:
- The 120 s timeouts on six tests in tests/integration/local-start.test.ts stay (they change only how long a test may wait, no check); list them, with the reason, in implementation-notes.md and the pack.
- tasks.md T022, T024, T026, T028 and T050 still name ports 3455 to 3457: leave tasks.md as it is (only ticks are yours there) and record in implementation-notes.md that the ports moved to 3464 to 3466 under the round 3 change request.
- OI-F039-PROBE-REUSE stays open for the product owner; the probe stays reverted.

5. Run alone, and record as Observed: f039-seed-routing, f039-offline, seed-routing, access-plants, framework-pack-items, role-lens-pack, access-probe-register, access-probe-risks, data-quality-pack, data-quality-earlier-keys, messaging-seed, f009-pack. Then run build, lint and type check. Do not run the full npm test; the coordinator runs the gate suite.

6. Commit by cause in the format T### [FR-###] summary if your tools allow it; if they refuse, leave the work staged and say so. Restore test-results/ (git checkout HEAD -- test-results), and commit nothing under it.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
