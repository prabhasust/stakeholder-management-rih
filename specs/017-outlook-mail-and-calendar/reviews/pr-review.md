# Independent review: pr gate

Pass: 4

Blocking findings: 1

Reviewed against `governance/prompts/reviews/E06-code-review.prompt.md` (2.4.0), `prompts/independent-review.md` "Later passes", the pass 3 review and `review/pr-feedback-4.md`. I read the worktree and ran `git` and `grep`. I ran no build or test commands. I did not run the G5 gate check, as the rules say.

## Earlier findings (pass 3)

| Pass 3 finding | Status |
|---|---|
| Blocking: the rebase round has not been carried out | **Not fixed.** The merge is half done (see below). Steps 2 to 5 of decision 3 have not been run |
| Worth fixing: the pack's checks line must come from that session's runs | Open. No new runs exist yet |
| Worth fixing: list the tests that fail only because the GEN-013 and GEN-009-R3 reviews are missing | Open. `implementation-notes.md` has no such list yet |

## Blocking

- **The branch is in an uncommitted merge, and the rebase round is not finished, so approving it would approve a state that cannot merge.**
  - `MERGE_HEAD` is `50ae1a1` (the base, with F-014) (Observed). `git merge-base --is-ancestor chore/sdd-factory-setup HEAD` still says NOT merged, because the merge commit has not been made. HEAD is `eac94df`.
  - The coordinator's merge started as pr-feedback-4 describes. The three files it left conflicted (`data/synthetic/generate-pack.ts`, `docs/architecture/architecture.md`, `tests/unit/all-seeds-pack-version.test.ts`) now have no conflict markers (grep count 0, Observed) and no unmerged paths. They are not yet committed, so I cannot check the resolutions as a merge result.
  - `data/synthetic/config/pack.json` reads `"packVersion": "2.6.0"` (Observed). Step 2 requires 2.7.0. The pins in `specs/006-access-model/contracts/access-answer-key.schema.json:10` (const `2.6.0`) and the two `specs/009-*/contracts/*.schema.json` titles are still at 2.6.0, so the CR-F017-05 pin change is not made.
  - The seven generated files are the base's placeholder versions, not regenerated output. They carry no F-017 Outlook data. Steps 3 and 4 (regeneration, version-only diff of `sys-001` and `sys-001-changes`, `sys-002` and `sys-021` counts of 65 and 80) have no evidence.
  - `implementation-notes.md` has no GEN-013 or GEN-009-R3 hash and no step-5 results.
  - The version tests expect the literal "2.7.0" and fail against 2.6.0.
  - Fix: finish `review/pr-feedback-4.md`. That means committing the merge, doing steps 2 to 5, and recording the results and the hashes in `implementation-notes.md`. Then re-run this review on the committed result, so the conflict resolutions and the regenerated data can be checked.

## Worth fixing

- After the rebase, take the pack's checks line from that session's runs only.
- Name in the notes each test that fails only because the human-owned GEN-013 and GEN-009-R3 reviews are missing, so the approver can tell them from real failures.
- G5 pack §4 says "Ten" files where "Nine" is right (pass 2). It will be rewritten at the rebase.

## Assumed defaults and proposals for the approver to confirm

Unchanged from pass 3: DEC-F017-23 (1,000 ms), DEC-F017-19 (4,194,304 bytes), DEC-F017-10 (4,230 min), DEC-F017-16/17/18, D-1, D-9, D-14 to D-22, the Story 1 scenario 8 wording, and CR-F017-05 (Proposed; re-approved at G5). None contradicts an approved source or weakens a control.

## Checked and found sound

- The code-level checks in passes 2 and 3 (build, lint, type-check, graph-scopes, residency, the targeted tests, the offline exclusion, the removal of git-history-dependent version helpers) were not re-run here, and the rebase will invalidate them.
- No new code change since `eac94df` that I could find, other than the merge in progress.
- The G3 and G4 staleness the gate check reports (plan documents the tasks told the implementer to update) is expected: `data-model.md`, `plan.md`, `threat-model.md` and `contracts/outlook-ports.md`. A person re-approves them at this gate.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `prompts/independent-review.md` | n/a | not computed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |
| `specs/017-outlook-mail-and-calendar/review/pr-feedback-4.md` | n/a | not computed |
