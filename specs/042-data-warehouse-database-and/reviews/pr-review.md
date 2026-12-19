# Independent review: pr gate

Pass: 5

Blocking findings: 3

Reviewed the round-5 changes against `review/pr-feedback-5.md` and E06. Relied on the G4 record. Round 5 is uncommitted: 16 regenerated data files, `data/synthetic/wider-backend-forms.ts`, two test files, `implementation-notes.md` and `pr-feedback-5.md`.

## First item: files the person must know about
- G3 stale is expected for the plan documents listed in pass 3 (CR-F042-04). The person re-approves G3 at this gate.
- G4 stale: `tasks.md`. Not checked again this pass.
- Round 5 changes no human-owned file (`AGENTS.md`, `CLAUDE.md`, `.github/**`, `.claude/**`, `governance/**`).

## Earlier findings (pass 4)
- Blocking: `data-quality-earlier-keys` "ruling B" fails with 25 entries to 24: **fixed.** `ownGCommitmentItem()` is now due 2027-03-31, so it sorts last and no base row leaves a 25-row column. The notes give the cause and say the cap is intended. Observed: the file passes, 6 of 6. `accountability-pack` passes.
- Worth fixing, guard comment "as F-022 left it": **fixed in wording**, but see Blocking 2.
- Worth fixing, `F042_REGENERATED_SEEDS` comment: **fixed.**
- Worth fixing, commit round 4 as separate commits: **not fixed.** `git log` shows no commit after `841e28ab`, and round 4's files are in that wip commit.
- Worth fixing, other files, build, lint, type check, security scan: **not shown.** The notes record no results for the checks feedback item 3 asked for. I did not run build, lint, type check or the security scan either.

## Blocking
- `tests/unit/messaging-seed.test.ts` line 176, test "leaves the other 24 seed files and the SYN section 9 volumes as …" (t_seed_07): it fails. Observed: 1 failed, 13 passed. It passed 14 of 14 in pass 4. Round 5 regenerated `sys-008.json`, `sys-016.json` and `sys-026.json` (the due date moved), and `tests/fixtures/messaging-seed/seeds-before.json` still holds the old fingerprints. The diff shows the fixture's hashes for sys-008, sys-016 and sys-026 differ from the current ones. Fix: re-record those three fingerprints with a comment naming F-042 and the due-date change, as round 4 did, and run the file alone green. Also run every test that reads these seeds and the pack, because the regeneration changed 16 data files and the pack says only the accountability tests were rerun.
- `tests/unit/wider-backend-seeds.test.ts` line 126, test "keeps the item counts of the seeds that routing rules R10 to R16 feed": it fails with `SYS-006: expected 3620 to be 3364`. Observed on the working tree. I could not tell whether this predates round 5, because I did not run the file at the last commit. A due-date change cannot alter a count, so the likelier cause is the base merge or an earlier round. Either way the branch has a red test on a count the spec gives. Fix: find the cause, then fix the generator or the expected count with a cited reason. Show the file green.
- `tests/unit/role-lens-key-f042-guard.test.ts` lines 3-15 and `implementation-notes.md` (pr-feedback-5 round, third bullet): the guard's hash was replaced to make a failing test pass. The new value is the key as it stands now, with F-042's id taken out. So the guard no longer detects changes made to the key before this round, including F-031's ids brought in by the merge. The notes raise this as an open question for the owner and still change the hash. The feedback said not to make this kind of decision alone. This weakens a control that a person must decide. Fix: restore the old hash and leave the test failing with the open question recorded, or get the owner's decision first. If the owner accepts the refresh, the notes must name who decided and under which decision id.

## Worth fixing
- `data/synthetic/wider-backend-forms.ts` (the `srih_duedate` change): a due date of 2027-03-31 sorts the commitment last, which keeps base rows on the page. Check that no test or screen treats it as overdue or due-soon on a fixed date, and that the notes' claim "the latest earlier date is 2027-01-25" is tested. A comment alone does not protect it. A test that fails when an earlier commitment is due after the own-G one would.
- The notes say the pack "was regener..." and the line is cut off in the file I read. Confirm the sentence is complete and that it names the regenerated files.
- Round 5 is not committed. Feedback item 6 asked for one cause per commit, with `T### [FR-###] summary` messages. The regenerated data, the generator change and the guard hash are three different causes.
- No build, lint, type check or scan result is recorded this round. Do not mark the pack done without them.

## Checked and found sound
- Observed: `data-quality-earlier-keys` 6 of 6, `accountability-pack`, `data-quality-pack` and `role-lens-key-f042-guard` pass. The remaining files I ran (`wider-answer-key`, `timeline-merge`, `mock-shared-extensions`, `f022-viewer-status`, `migration-record-tables`, `activity-pack`) pass; the earlier-keys check still compares every seed file other than the three named ones.
- The ruling-B fix is in the generator, as feedback item 1 asked, and the check was not loosened to allow shorter lists.
- Fake values only; no real data; no connector set to live.

Verdict: Not ready. 3 blocking.
