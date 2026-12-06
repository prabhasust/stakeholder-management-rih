# Independent review: pr gate

Pass: 3

Blocking findings: 0

Scope: pass 2 findings, and what the pack 2.10.0 rebase changed (staged, uncommitted merge of `chore/sdd-factory-setup`; `implementation-notes.md` "Pr feedback 2", `review/pr-feedback-2.md`, `tasks.md` T042). I read the staged index. I did not run vitest or the build (the sandbox refused earlier runs), so test and check results are **Inferred** from the notes unless marked **Observed**.

First item (expected, not a finding): G3 is STALE for `plan.md`, `quickstart.md` and now `docs/architecture/architecture.md` (F-028 renumbered to section 14), and G4 is STALE for `tasks.md` (T037 to T042 appended, T042 ticked). A person re-approves these at this gate.

## Earlier findings
1. Pass 2 had no blocking findings. Its "worth fixing" items: **not changed** by the rebase (test evidence partly Inferred, dependency-cruiser rule only proposed, other features' file edits need code-owner sign-off, `gitleaks` and Spectral not run, tests written after code for T014 to T019).
2. The `test-results/debug-t016.txt` file still shows as modified in the working tree (unstaged). The four deletions pass 2 listed no longer appear. Restore or confirm `debug-t016.txt` is a run artefact.
3. T042 (pack version): **fixed in the working tree, not yet committed.** See assumed defaults.

## Blocking
None.

## Assumed defaults, for the approver
| Item | State | Why not blocking |
|---|---|---|
| Review records `directory-review-GEN-016.yaml` and `change-records-review-GEN-009-R6.yaml` | Do not exist. `sys-001.json` carries GEN-016 and `directory-changes.json` carries GEN-009-R6. | Decided by the coordinator (pr decision 2): they draft, a person records. Consequence: every test that starts the system fails on "no review record yet" (about 57 files plus start-up hooks, per the notes). The Ask end-to-end, probe and performance runs therefore did not run against this merge. The approver should not merge until the records exist and a run on the merged tree passes. |
| OI-02 (security lead confirms DEC-F019-05) | Open | Confirmed by approving this gate. |

## Worth fixing
- **The merge is not committed.** The index holds F-028 plus the whole of F-050 (about 330 staged files). This review can only judge F-028's own part of it. After the coordinator commits, the pr diff against the base should show only F-028 changes plus the conflict resolutions; check that it does.
- **Evidence is thin after the merge.** Not run: `npm run test:e2e`, the Ask performance run, and the probe on the merged tree. The full `npm test` had 86 failures; the notes attribute 57-plus to the missing review records, and the rest (`hosting-template-*`, `tls-web-dev-server`, `local-start-simulation-failure`, `proxy-log`) to port or load, **Inferred**, not shown. Rerun on a quiet machine once the review records exist.
- **Question-set filter.** `data/synthetic/assistant-question-set.ts` (six-week draft, about line 573) now drops F-050 design-system meetings with the pattern `PACK-xxx-5nnn`, because they would push the answer past the 50-source cap. That works, but it ties F-028's question to F-050's id range. Say so in the F-050/F-028 notes or give the cases a flag so the next pack does not break the question silently. Not a behaviour change for people.
- `tests/contract/declined-contract.test.ts` line 105 still writes `packVersion: "2.8.0"`. The schema only checks a version pattern, so it passes, but it is a stale literal next to a rule that says tests hold none.
- `docs/architecture/architecture.md`: F-028 moved from section 13 to 14. The notes say nothing else cites the old number; I did not search every spec file for "§13".
- Pass 2's remaining items: `gitleaks` and Spectral not installed; the dependency-cruiser rule for `assistant/` is a proposal in a human-owned file.

## Checked and found sound
- **Observed:** no conflict markers remain in the staged `.ts`, `.tsx`, `.json`, `.yaml` or `.css` files. No unmerged paths.
- **Observed:** `pack.json` reads 2.10.0; the F-006 key schema and both F-009 contracts carry 2.10.0; `sys-001.json` has GEN-016 and 2.10.0. `tests/helpers/pack-version.ts` works the version out as the next minor of 2.9.0, so tests hold no literal (apart from the line above).
- **Observed:** `sys-001.json` and `sys-001-changes.json` equal the base's, after masking `packVersion`, `generationId` and `reviewRecordId`, in the base's own text. The directory data is unchanged; only the version and review ids moved, as pr decision 2 required. I did not recompute the two SHA-256 values in the notes.
- **Observed:** the Ask pane's three literals became tokens (`--component-focus-width`, `--component-focus-ring`, `--component-focus-offset`, `--component-preview-elevation`), and each is defined in the F-050 token package. `ProvingPage` now loads the record page lazily to stay in the bundle budget; the notes record `bundle-size` passing (**Inferred**).
- **Observed:** human-owned files (`AGENTS.md`, `CLAUDE.md`, `governance/harness`, `standards`, `baseline`, `.github`, `.claude`, `policy`, `prompts`) show no difference between the index and HEAD. No `governance/approvals` file for F-028 was written by the run. The F-050 approval files in the index come from the merge.
- `tasks.md` changed only by ticking T042 in this round.
- Pass 1 and 2 findings on the question set (79 questions), suggested-questions route, decline path and pane behaviour are unchanged by the rebase, apart from the filter above.
- No secret, non-Australian region, unregistered Graph scope or live connector setting seen in the changed Ask files.
