# Independent review: pr gate

Pass: 5

Blocking findings: 0

Reviewed: branch `sdd/F-014` at `5ebc6e4`, against pass 4 (`b5c5619`) and `review/pr-feedback-3.md`. Review prompt: `governance/prompts/reviews/E06-code-review.prompt.md` (v2.4.0).
Evidence labels: **Observed** means I read or computed it in this session. **Inferred** means I reasoned it. The sandbox refused `vitest` for me, so every test result below is the coordinator's or builder's (from `implementation-notes.md`, "PR feedback #3") unless marked Observed. I ran no G5 check and relied on the G2 to G4 records.

**First item (expected staleness, not a finding).** Plan documents changed by the run for the approver to re-approve: `plan.md`, `threat-model.md`, `test-strategy.md` (TS-39 list budget 6 to 24), `nfr-verification-plan.md` (NFR-001 budget row), and `architecture/CR-F014-10-list-store-call-budget.md`. Nothing new since pass 4. `tasks.md` is ticks only per the notes.

## Earlier findings (pass 4)

| # | Pass 4 finding | Now |
|---|---|---|
| Blocking 1 | `records-offline` red (240 s timeout) | **Fixed in code, result not re-run by me.** `tests/integration/records-offline.test.ts` now has `timeout: 600_000`, test timeout `620_000`, and `maxBuffer: 256 MiB` (Observed in the diff). The comment says why. The failure message now lists status, signal and FAIL lines. The coordinator reports the child alone takes 334 s with 140 of 142 files passing, then 509 s through the test after the ENOBUFS fix, with the child passing 142 files and 1,212 tests (Observed by the coordinator, per `implementation-notes.md`). The check still asserts `Test Files N passed` and status 0, so nothing was weakened. See Worth fixing 1. |
| W1 (B2 follow-up) | F-009 tests after R2 record | **Fixed.** `generation-log.json` now shows GEN-009-R2 `outcome: approved`, `recordSha256` `adcfa3c8…4356a`. I computed sha256 of the R2 record: `adcfa3c851e9…4356a`, equal to the log (Observed). `sys-001-changes.json` is `ce50287b…551386` and `sys-001.json` is `d548438a…da015`, both unchanged from pass 4 (Observed). The log change is the only data change since pass 4. The two F-009 tests were refused for the pending log, so they should now pass; **not run by me**. |
| W-debug | `tests/unit/zz-debug-t016.test.ts` | **Not fixed** (Observed: file exists). Still worth fixing. |
| W-notes | DEC-F014-15 amendment | Not checked as changed; still worth fixing. |
| W5 | G5 pack stale | **Not fixed** (Observed: `governance/packs/014-…/G5-pack.md` still says "Blocked, 14 of the 40 tasks, Nothing is committed"). |

## Blocking
None.

## Worth fixing

1. **Evidence for the final state is a report, not a run I saw.** The records-offline test passed in 509 s against a 600 s limit, a margin of 15%. On a slower machine or CI runner it can fail again for time, not for a defect. Fix: raise the limit once more (for example 900 s) or split the F-014 files into their own offline config and test. Also run `npm test`, `check_graph_scopes.py`, `check_residency.py` once after the last commit and put the Observed results in the pack. `pr-feedback-3.md` item 3 asked for them; the notes record the diagnosis but I found no record of the full-suite result after `5ebc6e4`.
2. Delete `tests/unit/zz-debug-t016.test.ts` (its own header says it is deleted before the task is ticked) and the untracked `test-results/debug-t016.txt`, `register-duplicate-timing.json`, `register-performance.json`. Run `git checkout -- test-results/` for the tracked files the perf run changed.
3. Regenerate the G5 pack for T001 to T040 with current evidence. Today it describes a stopped run at T014 and says nothing is committed.
4. Commit history is `wip` snapshots, not `T### [FR-###] short summary` (RD-27). The approver decides whether to squash or accept.
5. `implementation-notes.md`: record the DEC-F014-15 amendment (40 people `PACK-PER-3001` to `3040`, 6 F-005 ids, 2 internal rows) still open from pass 2.
6. `records-offline.test.ts` belongs to F-005. The edit is a CR-level change to another feature's test; the notes list it, but confirm F-005's owner is told (`replanning-items.md` carries only the `listUnderMany` proposal).
7. Decisions left to the approver stand from pass 2 and pass 4: search and archived records, tree omits archived units, TS-24 shortcut, `endSecondaryOwner` field, 412 vs 409, reading-level check RC-F014-RL, `mocks/record-store/search.ts:19-20` extra columns, `register-doors.ts` and `register-items.ts` over RD-04's 300 lines. `gitleaks` is not installed and not run.
8. The R2 review record was written by a person; the "same changes as R1" comparison in the notes is **Inferred** from a diff, so the approver relies on the person's check.

**Assumed defaults for the approver:** list budget 24 (CR-F014-10, `(assumed - pending review)`, confirmed by approving). It does not contradict the baseline, since the 3 s and 5 s NFR-001 targets are asserted by timing in the same test.

## Checked and found sound
- **Protected files.** `git diff --name-only 566ad11 HEAD` over `AGENTS.md`, `CLAUDE.md`, `.github`, `.claude`, `prompts`, `governance/harness|standards|baseline|decisions` is empty (Observed). The review record was not edited by the builder (hash matches the person's file).
- **No weakened control.** The offline test still runs the full offline config with the network blocked and asserts exit 0 and a passing file count. Only the time limit and output buffer changed, each with a comment saying why.
- **Data integrity.** The regenerated log changes only the GEN-009-R2 review block; the seed hashes are unchanged.
- **Scope.** Since pass 4 only the offline test, the generation log, notes, CR and handoff files changed. No code behaviour, dependency or connector mode changed.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `prompts/independent-review.md` | working tree at `5ebc6e4` | not computed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |
| `specs/014-stakeholder-register-and-organisation/review/pr-feedback-3.md`, `implementation-notes.md` | working tree at `5ebc6e4` | not computed |
| `data/synthetic/seeds/sys-001-changes.json` | pack 2.6.0 | ce50287b6a21 |
| `data/synthetic/seeds/sys-001.json` | GEN-012 | d548438a6e28 |
| `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R2.yaml` | 6 Dec 2026 | adcfa3c851e9 |
