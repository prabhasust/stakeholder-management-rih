# Independent review: pr gate

Pass: 2

Blocking findings: 0

## Gate state (first item)
- G3 is expected STALE for `plan.md`, `nfr-verification-plan.md`, `test-strategy.md` and `contracts/policy-watch-bff.openapi.yaml`, and G4 for `tasks.md` (ticks T060, T114, T115, T116). The tasks and the feedback told the implementer to change them; a person re-approves them at this gate. I did not run the gate check for G5. Not re-run this pass.
- The base drift (files deleted or changed only on the base branch) is not a finding.

## Earlier findings (pass 1)
1. Store budgets, all 5 cases failing: **fixed** by the product owner's ruling "Raise to measured, both" (`pr-feedback-1.md` item 1). `store-budgets.test.ts` passes 5 of 5 run alone (Observed, this session). In one run beside seven other files it timed out at 5 s on the decide case; alone it passed (4.5 s). See "Worth fixing".
2. `record-door-conventions` sc_010 (14 findings): **fixed**. The file passes (Observed). The shared fields are written into each of the three views with `additionalProperties: false`. The `sort` parameter carries a description in place of a field list, because it is one of three fixed orders (see "Worth fixing").
3. `admin-live-replies` fr_009: **fixed**. It passes (Observed). The change came from the base (F-031's CR-F031-07 widened `SettingLimits.allowed`), not from F-045, and `implementation-notes.md` says so.
4. Tests and scans not completed (T035, T113, T117, T118): **not fixed, and deliberately left to a person** (feedback item 7). Not a new finding; see the entry condition below.

## Blocking
None.

## Worth fixing
- **A person's steps before G5 is approved (not blocking, as the coordinator ruled).** T113, T117 and T118 stay unticked. Spectral (DEC-F045-16, H4), the secret scan, and a clean `npx vitest run --changed` on an idle machine have not been run, so the approver has no changed-set result. I did not run `--changed` either. The type check I tried to run needed approval and did not run: mark it `not run`, not ✔, until someone records an exit code.
- **Nothing is committed.** `git status` shows about 30 modified and 2 untracked files (including `services/bff/src/policy-watch/types.ts` and `review/pr-feedback-1.md`). Feedback item 9 asks for commits by cause in the form `T### [FR-###] summary`. Commit before the PR so the reviewer sees the diff by cause.
- **`test-results/` is modified** (`interaction-store-calls.json`, `register-duplicate-timing.json`). Feedback item 9 says nothing goes under `test-results/`. Some of this may come from my own test runs this session. Restore both files before committing.
- **The D3 gap is pinned, not closed.** A list of 50 rows costs 21 store requests against 11 for one row. The rise is bounded by the ceilings and by the 50-row page cap, and it is the owner's accepted ruling. The test no longer asserts that 50 rows cost the same as one; the revised wording says so, but the plan's NFR-PERF-10 text should not still claim it. Also, the lost-race check changed from `> accept - 3` to `> 1`, and the item-page case now opens `PACK-ITEM-725000`, not `B4()`. The notes explain the item change (the count depended on test order: 18 in order, 14 alone). Both are within the ruling. The approver should know they were made.
- **RDC-06 is met by a description, not by a field list.** The `sort` parameter has no "record-door-fields" list to point to. If the person wants a stricter reading, F-013's checker is the place to decide; the feedback ruled not to change it.
- **Four views repeat eight shared fields** in `policy-watch-bff.openapi.yaml`. This is the cost of option (a), and the contract comment says to keep the lists in step. `watch-item-view.ts` should be the single source in code; a test that compares the three lists would stop drift. Optional.
- **Timing sensitivity.** `store-budgets` cases take 3 to 5 s each against a 5 s default timeout. Run beside other heavy files, the decide case timed out. Give the file a longer timeout (`it(..., 30_000)`), or it will fail on a busy machine for a reason that is not a budget rise.
- **Evidence is simulated only (mocks).** Access rules, ring-fencing and receipt reads count only from sandbox (NFR-INT-11); `sandbox-handoff.md` and `uat.md` cover this.

## Checked and found sound
- Run this session (Observed): `store-budgets` 5 of 5 (alone), `record-door-conventions`, `admin-live-replies` (5 tests), `record-store-contract-file`, `records-mock-description`, `data-quality-pack`, `data-quality-earlier-keys`, `messaging-seed`. In the combined run 69 of 70 passed, with the one timeout above. I did not run the other files listed in feedback item 8 (`records-mock-rules`, `canonical-model`, `record-store-mapping`, `f009-pack`, `generator-access-cases`, `navigation-catalogue`); I rely on the implementer's record for them.
- `types.ts` is a pure move of shared type definitions out of `routes.ts`, re-exported from `routes.ts`, so doors no longer import the file that imports them. All 9 import edits point to it. No behaviour change.
- Contract change is additive in effect: 7 operation ids, paths, status codes and property names are unchanged (diff read). The change is listed under CR-F045-13 for G3 re-approval.
- Record-store 1.9.0 line added to both `SPEC.md` files; version pins and history comments updated (diff read).
- `directory-changes.json` `reviewRecordId` now GEN-009-R26 as ruled.
- G5 and G6 packs give the same ceilings (list 14, item 12/12, decide 32/28/22, link 23, unlink 18, linked-to 4, 50 rows 21, item page 13), and the plan's budget row matches.
- No secrets, regions outside Australia, real data or live connectors seen in the changed files. No human-owned file was changed by the run beyond the contract and plan documents the tasks name.
- Failures are reported honestly in the packs and notes; T117 and T118 are left open rather than ticked.

## Assumed defaults for the approver
None found in this pass.
