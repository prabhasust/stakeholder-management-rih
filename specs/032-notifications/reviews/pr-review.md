# Independent review: pr gate

Pass: 4

Blocking findings: 3

First item (expected, not a finding): G3 is STALE for plan documents the tasks told the implementer to update (T122 to T125, T133, contract 1.9.0). G4 is STALE because `tasks.md` changed by more than ticking boxes (Phase 15, T135 to T138). A person re-approves both at this gate. I did not run the G5 check. I could not read `SDD_BASE_REF` or `SDD_BASE_BRANCH`. I did not check human-owned files against the base.

## Earlier findings (pass 3)
- document-pack syn_chk_02 (blocking): **Fixed.** The plant moved to a new item `PLANT-ACCESS-F032-001`, placed after the earlier items, and `PLANT-ACCESS-007` is back. syn_chk_02 passes (implementer's notes; not in this run's failures). This fix caused the new blocking findings 1 and 2.
- `test-results/` restore: **Not fixed** (blocking finding 3).
- f022-store-budgets: **Fixed in this tree.** Notes say it passes alone. I did not re-run it. The OI-F032-BUDGETS counts in the notes are not reconciled with that. The owner should confirm it was a real fix and not a budget change (see Worth fixing).
- Cosmetic `Difference ={` slip, other-feature file list: not re-checked; unchanged in nature.
- Security scan (gitleaks, dependency scan), T084, T085, T111, T121: still open and owned by the coordinator and the compliance owner. Not a new finding.

## Blocking
- `data/synthetic/test-plants.ts` (new `PLANT-ACCESS-F032-001`), `tests/unit/test-plants.test.ts`, `tests/unit/access-plants.test.ts`, `tests/integration/document-pack.test.ts` syn_chk_11: the baseline fixes access plants at exactly 20 (`P-ACCESS-PLANTS`, SDS 9.6). The branch makes 21. **Observed failing this session** (run alone): test-plants ("20 access plants … got 21"), syn_chk_11 ("expected 1 to be +0"), and access-plants ("makes every ordinary records-seed item visible to at least one seeded user and hidden from at least one"). The implementer stopped on this and left it for the owner. Fix: the owner chooses (a) allow 21 and amend the baseline value and tests, or (b) hold the plant outside `accessPlants` (F-048 schema change, change request). Until then the suite cannot be green. Feedback 4 item 1 said "add a new item with a new id", but the count is a baseline requirement and a higher source than the feedback.
- `tests/contract/teams-answer-key.test.ts`: **Observed failing** (2 tests: "expected 13 to be 14"; "PLANT-ACCESS-007: expected undefined to be defined"). The SYS-003 seed has 14 records, and the Teams answer key covers 13, so `PLANT-ACCESS-007` (restored) has no key entry. Fix: give the restored item its key entry as the base held it, or the key stays as the base's for that item. This is caused by the restore, so F-032 owns it.
- `test-results/interaction-store-calls.json` and `test-results/register-duplicate-timing.json` are still modified (Observed: `git diff HEAD --stat -- test-results` shows 2 files, 64 insertions, 60 deletions). Feedback 4 item 8 said restore them. The notes say "No `test-results/` file touched", which is false. The budget block in the first file changed (person 8 to 10, organisation 14 to 11), which reads as a budget change that item 2 forbids. Fix: `git checkout HEAD -- test-results`, correct the note. This is blocking because it may hide a budget change that is the owner's decision.

## Worth fixing
- Item 4 of feedback 4 asked for general-personal. `KindClass` has no such value, so the access kind stays `business`; only comments changed (`packages/access-model/kind-classes.ts`). The notes say this and ask for a ruling. The owner should confirm or raise a change request. The mismatch between the comment and the code value is a trap for a reader.
- `tests/unit/generation-log.test.ts` times out at 5 s under load; not shown to pass alone.
- Nothing is committed: 23 files modified and `pr-feedback-4.md` untracked. Feedback 4 item 8 asked for commits by cause (`T### [FR-###] …`). The coordinator commits, but the diff cannot be reviewed per task until then.
- The *-offline suites, browser smoke set, full `npm test`, `npm run test:e2e`, gitleaks and the dependency scan did not run this round. I did not run them.
- Other features' files changed (F-005 v1.9.0 contract, F-012 `outcome_unknown`, F-006/F-009 pack pins, `scripts/list-routes.ts`, `directory-changes.json`). List each in the G5 pack for owner re-approval.

## Checked and found sound
- Observed: `data/synthetic/config/directory-changes.json` `reviewRecordId` is `GEN-009-R26` (feedback 4 item 3).
- Observed: document-pack syn_chk_02 is not among this run's failures, so the earlier 2,071 items hold as recorded; the digest was not re-recorded (item 1's main ask).
- No secrets or real data in the files I opened. No governed file appears in `git status`.

## Assumed defaults for the approver
| Item | Default | Where |
|---|---|---|
| Table data class | general-personal in comments; code value `business` pending change request | T138 |
| Pack version | 2.33.0, record-store contract 1.9.0 | feedback 3 |
| Plant count | 21 access plants (not yet accepted; see Blocking 1) | T022 |
