# Independent review: pr gate

Pass: 4

Blocking findings: 1

Reviewed the round-4 changes against `review/pr-feedback-4.md` and E06. Relied on the G4 record. Round-4 changes are uncommitted: four test files (`tests/fixtures/messaging-seed/seeds-before.json`, `tests/integration/data-quality-earlier-keys.test.ts`, `tests/integration/data-quality-pack.test.ts`, `tests/unit/messaging-seed.test.ts`) plus `pr-feedback-4.md`.

## First item: files the person must know about
- G3 stale is expected for the plan documents listed in pass 3 (CR-F042-04). The person re-approves G3 at this gate.
- G4 stale: `tasks.md`. I did not check it again this pass.
- The round-4 changes touch only test files and one fixture. `git diff --stat` shows no change to `AGENTS.md`, `CLAUDE.md`, `.github/**`, `.claude/**` or `governance/**`.

## Earlier findings (pass 3)
- Guard comment says the hash is the key "as F-022 left it": **not checked this pass.** It is a comment only and is still worth fixing.
- The other pass-3 items were not re-run; round 4 did not change those files.

## Feedback #4 items
1. `data-quality-pack` syn_seed_03: **fixed.** The test reads `PACK_VERSION` and carries the F-031 2.32.0 / F-042 2.33.0 comment. Observed: the file passes, 19 of 19.
2. `data-quality-pack` syn_seed_01: **fixed.** F-031's items stay a named, ordered, unbroken run, and `withoutF042PackItems` must leave nothing after it. Observed: it passes.
3. `data-quality-earlier-keys`: **not fixed.** (a) and (b) are done with named sets, and the file's other five tests pass. (c) leaves one test failing (see Blocking).
4. `messaging-seed` t_seed_07: **fixed.** The fingerprints for sys-001, sys-001-changes, sys-006 and sys-008 were re-recorded, and a comment names the feature behind each. Observed: 14 of 14 pass.

## Blocking
- `tests/integration/data-quality-earlier-keys.test.ts`, the test "fr_026 DEC-F031-PACK-01 ruling B" (about line 113-134): it still fails. Observed by running the file alone: 1 failed, 5 passed. The failures are 10 reported (more may follow) of the form `accountability-answer-key.json.views[33].expected.columns[0].rows: 25 entries to 24`, in views 33, 34, 35, 40, 45, 90, 91, 92, 97 and 102. After F-031's ids and F-042's own-G id are removed, the regenerated key has one entry fewer than the base key in those lists. Feedback item 3(c) says the only allowed differences are counts that grew and lists that gained entries. A shorter list means a base entry dropped out of those views, most likely because these accountability lists have a cap of 25 and the added own-G commitment pushed one base row out. Two readings are possible, and only one is acceptable:
  - If the cap pushed a base row out, the key does not hold what the base held. The generator, or the placement of the own-G commitment, has to change so the base rows stay. This is a behaviour finding and not a test finding.
  - If the cap is intended, a person must decide that, and the test then needs a named, cited exception for capped lists.
  Fix: find why those ten views lose an entry (compare `before` and `after` for `views[33]` after the removal), then either fix the generator or add a named F-042 exception citing the decision. Do not loosen the check to allow shorter lists in general. Run the file alone and show it green.
  The pack's claim that the accountability tests pass alone should be re-checked after the fix: `accountability-pack` is on the feedback's list and I did not run it.

## Worth fixing
- `tests/unit/role-lens-key-f042-guard.test.ts` lines 1-3 and 11 (pass 3, not rechecked): the comment says the hash is the key as F-022 left it, but it is the key at the last F-042 commit. Reword it.
- Items 3(a) and 3(b) use named sets with a comment citing F-042, as asked. `F042_REGENERATED_SEEDS` lists sys-016, sys-025 and sys-026. The comment says "reference rows and the own-G item" for all three, but the own-G item lives in sys-006 (the messaging-seed comment says so). Make the comment name what each seed holds.
- Round 4 is not committed yet. Feedback #2 item 8 asked for one cause per commit.
- I did not run the other files the feedback lists (f022-pack-seed, capture-pack, framework-pack-items, accountability-pack, activity-pack, f022-store-budgets), build, lint, type check or the security scan. Full `npm test` was not run, per the coordinator's instruction.

## Checked and found sound
- Observed this pass: `data-quality-pack.test.ts` 19 of 19 passed; `messaging-seed.test.ts` 14 of 14 passed; `data-quality-earlier-keys.test.ts` 5 of 6 passed.
- syn_seed_01 would fail if a non-F-042 item followed F-031's run, or if F-031's items were split or reordered, so it asserts something real.
- `F042_NEW_KEYS` is a named list and the git error is not caught, as asked. The base commit `7ceccb8984` is kept.
- The seed-file exclusion is by name, so any other changed seed file still fails the test.
- The fingerprint change touches only the four files named. Fake values only; no real data; no connector set to live.

Verdict: Not ready. 1 blocking.
