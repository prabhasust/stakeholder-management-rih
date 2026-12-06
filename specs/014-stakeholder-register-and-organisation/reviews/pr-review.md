# Independent review: pr gate

Pass: 4

Blocking findings: 1

Reviewed: branch `sdd/F-014` at `b5c5619` (plus uncommitted notes, CR-F014-10, replanning-items, sandbox-handoff), against pass 3 (`43ed944`) and `review/pr-feedback-2.md`. Review prompt: `governance/prompts/reviews/E06-code-review.prompt.md` (v2.4.0).
Evidence labels: **Observed** means I read or computed it in this session. **Inferred** means I reasoned it. The sandbox refused `vitest` and `npm` for me, so every test result below is the builder's (from `implementation-notes.md`, "pr round 2") unless marked Observed.

**First item (expected staleness, not a finding).** Plan documents changed by the run for the approver to re-approve: `plan.md`, `threat-model.md`, `test-strategy.md` (TS-39 list budget 6 → 24), `nfr-verification-plan.md` (NFR-001 budget row), and the new `architecture/CR-F014-10-list-store-call-budget.md` (untracked). `tasks.md` is ticks only per the notes. I relied on the G2 to G4 records and ran no G5 check.

## Earlier findings (pass 3)

| # | Pass 3 finding | Now |
|---|---|---|
| B1 | TS-39 list door 22 store calls vs budget 6 | **Fixed.** CR-F014-10 sets the list budget to 24 (measured 22 plus 2), as `pr-feedback-2.md` item 1 decided. Updated consistently in `test-strategy.md`, `nfr-verification-plan.md`, `plan.md` and `tests/performance/register-pages.perf.ts` (Observed in the diff). Builder reports `test:perf:register` 5 of 5 passing, including the timing assertions (not re-run by me). Option 1 is recorded as a proposal, option 3 rejected, as decided. |
| B2 | F-009 files and tests red | **Mostly fixed.** `directory-changes.json` now says `GEN-009-R2`. The sha256 of `sys-001-changes.json` is `ce50287b…551386` and equals the `seedSha256` in `change-records-review-GEN-009-R2.yaml` (Observed, `shasum`). The file holds 14 changes `CHG-SIM-001`..`014` with the expected kinds and `packVersion` 2.6.0 (Observed). `sys-001.json` is still `d548438a…da015` (Observed). The R2 review record was written by a person (commit `b5c5619`, author is the human), not the builder, so the two tests the builder listed as refused for want of that record (`f009-joiner` JNR-02, `f009-every-change-kind` SIM/02) should now pass. **Not run by me or by the builder after `b5c5619`.** See Worth fixing 1. |
| B3 | `records-offline` red | **Not fixed.** See Blocking 1. |
| W1 | `tests/unit/zz-debug-t016.test.ts` | **Not fixed** (Observed: file exists, header says "deleted before the task is ticked"). |
| W-notes | DEC-F014-15 amendment record | Not done; see Worth fixing 2. |
| W5 | G5 pack stale | **Not fixed** (Observed: still "Blocked, 14 of the 40 tasks, Nothing is committed"). |

## Blocking

- **`tests/integration/records-offline.test.ts:36-37`; `vitest.offline.config.ts` (F-014 include lines): the suite is still red and the cause is not diagnosed.** The test starts a child Vitest run with `--config vitest.offline.config.ts` and a hard `timeout: 240_000`. The builder reports it fails alone (not load) with exit 143 after 240 s, the child being killed by that timeout. This feature added `tests/**/register-*.test.ts` and `tests/**/internal-people-*.test.ts` to the offline config (T037, TS-41), so the child now runs many more files than F-005 and F-009 did. That makes the run's own change the likely cause (Inferred). It also means TS-41, the "F-014 suites pass offline with no tenant" requirement (NFR-003), has no passing evidence: the one test that runs them offline times out. AGENTS.md says run all five checks before done, and the full run is 3 failed (at the builder's last run; 2 of them should now pass), so this one stays. Fix: run `npx vitest run --config vitest.offline.config.ts --maxWorkers=2` directly and show it passes, with its duration; then raise the 240 s timeout (a one-line change in an F-005 test, which goes to F-005's owner in `replanning-items.md` or a CR) or split the F-014 files into their own offline config and test. Do not weaken what the offline config checks.

## Worth fixing

1. **Re-run after `b5c5619`.** Builder's `npm test` figure (3 failed, 641 files passed) predates the R2 record. Re-run `f009-joiner`, `f009-every-change-kind`, `f009-pack` and the full suite, and record the result. Also still **not run**: `check_graph_scopes.py`, `check_residency.py`, and `git checkout -- test-results/` (tracked `.last-run.json` and `contrast-report-e2e-profile.json` are modified or deleted by the perf run). Build, type check and lint are reported clean (builder).
2. `implementation-notes.md`: the DEC-F014-15 amendment (40 people `PACK-PER-3001`..`3040`, 6 F-005 ids, 2 internal rows, named by id) asked for in pass 2 and pass 3 is still an open ASSUMPTION. Add it. The test is exact, so the code is right.
3. Delete `tests/unit/zz-debug-t016.test.ts`. Ignore or delete the untracked `test-results/debug-t016.txt`, `register-duplicate-timing.json`, `register-performance.json`.
4. Commit the untracked work (CR-F014-10, `replanning-items.md`, `sandbox-handoff.md`, notes). The history is `wip` snapshots, not `T### [FR-###] short summary` (RD-27). The G5 pack must be regenerated for T001 to T040 with current evidence.
5. The F-009 review record `change-records-review-GEN-009-R2.yaml` is human-owned and recorded by the person; the builder correctly did not write it. Its `checked` text says the coordinator compared it with R1. The builder's own comparison is **Inferred** from reading a diff (notes), so the approver relies on the person's check. Fine, but note it.
6. `mocks/record-store/search.ts:19-20`: four extra person search columns outside a CR (F-005 owner to confirm). Root `implementation-notes.md` has an "F-014 verification failure triage" section that belongs in the feature's notes.
7. Decisions left to the approver stand from pass 2 (search and archived records, tree omits archived units, TS-24 shortcut, `endSecondaryOwner` field, 412 vs 409, reading-level check RC-F014-RL). `register-doors.ts` and `register-items.ts` are over RD-04's 300 lines. `gitleaks` not installed, not run.
8. **Assumed defaults for the approver:** list budget 24 (CR-F014-10, decided by the coordinator under DLG-001, re-approval at G5). The approver confirms it by approving. It does not contradict the baseline: NFR-001's 3 s and 5 s targets are asserted by timing in the same test.

## Checked and found sound

- **Protected files.** `git diff --name-only 566ad11 HEAD` over `AGENTS.md`, `CLAUDE.md`, `.github`, `.claude`, `prompts`, `governance/harness|standards|baseline|decisions` is empty. In `governance/approvals` the only change is the R2 record by a person (Observed).
- **Budget change is honest.** The budget moved only after a recorded decision; the measured number (22) and the batching from round 1 are kept, person (8) and organisation (16) budgets are unchanged, and the timing assertions remain.
- **Batching and pack people sets** from pass 3 are unchanged and still sound; no code changed since except the budget constants.
- **Scope and data.** No new dependency, no connector set to live, synthetic data only (builder; not re-run by me).

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `prompts/independent-review.md` | working tree at `b5c5619` | not computed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |
| `specs/014-stakeholder-register-and-organisation/review/pr-feedback-2.md`, `implementation-notes.md`, `test-strategy.md`, `nfr-verification-plan.md`, `plan.md` | working tree at `b5c5619` | not computed |
| `data/synthetic/seeds/sys-001-changes.json` | pack 2.6.0 | ce50287b6a21 |
| `data/synthetic/seeds/sys-001.json` | GEN-012 | d548438a6e28 |
| `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R2.yaml` | 6 Dec 2026 | not computed |
