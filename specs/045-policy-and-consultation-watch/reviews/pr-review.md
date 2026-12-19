# Independent review: pr gate

Pass: 3

Blocking findings: 1

## Gate state (first item)
- G3 is expected STALE for `plan.md`, `nfr-verification-plan.md`, `test-strategy.md` and `contracts/policy-watch-bff.openapi.yaml`, and G4 for `tasks.md` (ticks only). The tasks and the feedback told the implementer to change them; a person re-approves them at this gate. I did not run the gate check for G5.
- Base drift (files that differ only from the base branch) is not a finding.

## Earlier findings (pass 2) and feedback 2 items
- Item 1, `reviewRecordId` GEN-009-R27: **fixed** (read in `directory-changes.json`).
- Item 2, `seeds-before.json` re-recorded and the F-045 comment in `messaging-seed.test.ts` names the files and ids GEN-037, GEN-009-R27: **fixed** (diff read).
- Item 3, no reorder, comment in `generate-pack.ts` and a note in `implementation-notes.md`: **fixed**.
- Item 4, NFR-PERF-10 text in `plan.md` and `nfr-verification-plan.md` now states 21 against 11 and the 50-row cap; the `> 1` lost-race check and the `PACK-ITEM-725000` item case are recorded with reasons: **fixed**.
- Item 5, 30 s timeout on the five store-budget cases with a comment: **fixed** (`store-budgets.test.ts` lines 8, 92, 107, 124, 175, 188).
- Item 6, T035/T113/T117/T118 left unticked: **honoured**, still a person's steps.
- Item 8, restore `test-results/`: **not fixed.** See "Worth fixing".
- Pass-2 "worth fixing" on timeouts is now fixed.

## Blocking
- `tests/system/f022-store-budgets.test.ts:53`, case "listIssues, with a role filter makes at most 20 store requests": it fails. Observed this session, run alone with `--testTimeout=60000`: 23 requests against a ceiling of 20 (11 of 12 pass). The notes say the extra requests probably come from F-045's records (`srih_watchitems`, CR-F045-02); that cause is Inferred, but this branch is the one that fails it. `implementation-notes.md` (lines 330, 402, 414, 449) leaves it as a "product-owner decision" and pass 2 did not list it. A test in the existing suite fails and the decision about it is still open, so approving as it stands leaves undecided what a person must decide. The file's own rule says the ceiling is "never raised here". The ruling "Raise to measured, both" (feedback 1) is not clearly about this case: feedback 2 item 4 lists only F-045's own ceilings, and the 20 was set by a different ruling (OI-BUDGETS-LISTISSUES). Fix: the product owner states in `review/` whether 23 is accepted (then the ceiling and header comment of this file change under that ruling) or F-045's rows must cost nothing on this door. Do not leave the failing case for the gate suite to find.

## Worth fixing
- **Nothing is committed.** `git status` shows staged and unstaged changes and an untracked `traceability.md`. Feedback item 8 asks for commits by cause, `T### [FR-###] summary`. The workflow may do this; the approver should confirm it before the PR.
- **`test-results/interaction-store-calls.json` and `register-duplicate-timing.json` are still modified** (unstaged). Feedback item 8 says restore them (`git checkout HEAD -- test-results`) and commit nothing under it.
- **Other budget failures in the notes are unresolved:** `role-lens-call-budget` updateInteraction 13 against 10, and `relationship-budgets` listNeedsAttention 100 against 62 plus the register list 13 against 3 (`implementation-notes.md` line 330, round "fix-failures"). The later notes do not say whether they still fail; I did not run them. Run them alone and record the result, or confirm they fail on the base.
- **Traceability script fails on FS-R3-03** (out of scope, carried by T110). The implementer's reading is reasonable; a person should decide whether the script treats out-of-scope ids as covered. `traceability.md` is untracked and must be added.
- **A person's steps before G5:** Spectral (H4), secret scan, a `--changed` run on an idle machine (T035, T113, T117, T118). Not run; I did not run `--changed` either.
- **Evidence is simulated only.** Access rules, ring-fencing and receipt reads count from sandbox (NFR-INT-11); `sandbox-handoff.md` and `uat.md` cover this.
- **Root `implementation-notes.md`** also changed, in a separate "fix-failures" section that duplicates the feature notes. Keep one place, or say why both.

## Checked and found sound
- Feedback 2 diffs read: `generate-pack.ts` (comment only), `wider-backend-seeds.test.ts` (adds `isF045Item` exclusion; no expected count changed), `messaging-seed.test.ts` (comment only), plan and NFR text, 30 s timeouts. No ceiling changed in `store-budgets.test.ts`.
- Ran this session (Observed): `f022-store-budgets` alone (11 of 12, the failure above). I rely on the implementer's record for the other 20 named files, build, lint and type check (each exit 0 per notes); not re-run by me.
- No secrets, regions outside Australia, real data or live connectors seen in the changed files. No human-owned file was changed by the run beyond the plan documents and contract that the tasks name.
- Failures and open tasks are reported honestly; none ticked falsely.

## Assumed defaults for the approver
None found in this pass.
