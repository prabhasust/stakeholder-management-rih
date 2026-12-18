# Independent review: pr gate

Pass: 3

Blocking findings: 0

Reviewed against E06, `review/pr-feedback-3.md` and `tasks.md`. Relied on the G4 record. Round-3 changes are uncommitted in the working tree.

## First item: files the person must know about
- G3 stale is expected: `contracts/reference-data-bff.openapi.yaml` (new role lens markers) joins `plan.md`, `data-warehouse.openapi.yaml` and `reporting-tool.openapi.yaml` (CR-F042-04). The person re-approves G3 at this gate.
- G4 stale: `tasks.md` (ticks only, as far as I saw).
- Working tree is uncommitted (36 files changed plus `pr-feedback-3.md` and `tests/unit/role-lens-key-f042-guard.test.ts` new). Feedback item 8 asks for one cause per commit.
- No change to `AGENTS.md`, `CLAUDE.md`, `.github/**`, `.claude/**`, `governance/baseline/**` or `test-results/` in the diff (Observed by `git diff --stat`).

## Earlier findings (pass 2), all fixed
- Own-G test accepted success or failure: **fixed.** It now asserts `failure` with `not_allowed` (`wider-backends-export-logging.test.ts`).
- Mock request count checked only on failure: **fixed.** Now unconditional.
- Stale "named skip" comment: **fixed.** Replaced.

## Feedback items 1 to 7
1. foundation-scan: **fixed.** Fake values `test-only-change-marker-after` and `test-only-token-not-a-secret`; scan not changed. Observed: the file passes.
2. records-seed-forms: **fixed.** Ids are `PACK-REF-9NNNN`, which fit the pattern; schema unchanged. Observed: the test passes.
3. role-lens-coverage: **fixed.** Both doors use F-015's named marker `no-six-type-records` and give a reason. F-015's test and helper are unchanged. Observed: 10 of 10 pass with records-seed-forms (17 tests in all).
4. LS-07 / timeline-merge: **fixed.** `generate-pack.ts` adds only the own-G id to the key's world; the new guard proves it. Observed: guard and `timeline-merge` pass.
5. f022-pack-seed: **fixed.** Only the version string changed.
6. assistant-offline / assistant-outside-send: **recorded.** The pack gives a credible cause (the current week's usage marks), which is Inferred. I did not rerun them.
7. Own-G export test pinned: **fixed** (see above).

## Blocking
None.

## Worth fixing
- `tests/unit/role-lens-key-f042-guard.test.ts` lines 1-3 and 11: the header and the `BASE_KEY_SHA256` comment say the hash is the key "as F-022 left it (pack 2.31.0)". It is not. F-022's committed key (`c494f504`) hashes to `38477ba8…`. `00843d21…` is the key at this branch's HEAD, which already carries the 2.32.0 pack version bump from an earlier F-042 round (Observed by hashing both). The guard still proves this round added only the own-G id, which is what DEC-F031-PACK-01 allows. Fix: reword the comments to say "the key at the last F-042 commit", or pin the F-022 hash and state the version-bump difference.
- `tests/unit/timeline-merge.test.ts`: the added guard asserts the pack has one F-042 commitment, which is useful. The page-size cases now join pages with `.flat()`. That is correct under "page follows position", but the one-page assumption in the old comments is gone, so check no other comment still says "fewer than 100".
- The G5 pack status block says `CHECKS … test ✔` for targeted runs only. This is honest in the text, but the next human should read it as `partial`, which the block already says.
- Full `npm test`, gitleaks, Spectral and the browser smoke set were not run, by the coordinator's decision. The gate suite covers them.

## Checked and found sound
- Observed this pass: 8 files passed (6 files, 57 tests, plus `role-lens-coverage` and `records-seed-forms`, 17 tests): guard, timeline-merge, f022-pack-seed, access-exports, wider-backends-export-logging, foundation-scan, role-lens-coverage and records-seed-forms. I did not run build, lint, type-check or the security scan this pass, and rely on the pack's claim for them.
- The guard test would fail if any other id were added, removed or moved (hash comparison), so it proves something.
- The own-G test fails if the hub changes from refusal to an empty load.
- Test id helpers use the `PACK-REF-9NNNN` pattern consistently across the helpers, support files and tests I read.
- Fake credential values are obvious fakes. No real data found. No connector set to live.
- CR-F042-04, OI-F042-EXPORT and OI-F042-ESCALATEDTO remain carried for the product owner.

Verdict: Ready for human decision. 0 blocking.
