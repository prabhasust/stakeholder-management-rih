# Independent review: pr gate

Pass: 11

Blocking findings: 0

Gate state: I did not run the G5 check (the gate under review). Expected for the person to re-approve: G3 STALE for plan documents the tasks told the run to update, and G4 STALE because `tasks.md` changed (renumber merge-step commits). Observed by me this pass: seven test files run, each on its own (below). Build, lint, type check, scan, the full suite and browser specs: **not run** (the coordinator runs the gate suite).

## Earlier findings (pass 10)
| Finding | Status |
|---|---|
| Blocking 1: `earlier-keys-only-gain-briefing-ids` 13 of 40 failing | **Fixed.** Coordinator re-took the base keys from 7e1e0652674 (commit 54231b8d) and the round 12 F-031 set-aside is removed. Observed: 40 of 40 pass. |
| Blocking 2: round 11 work uncommitted | **Fixed** for rounds up to 12 (committed in the log). Round 13/14 work is staged, not committed (Worth fixing 1). The feedback allows this when tools refuse, so it is not blocking. |
| Worth fixing 1 to 4 | Carried; not re-raised, except `test-results/` (Worth fixing 2). |

## Blocking
None.

## Worth fixing
1. Round 13/14 work is staged but not committed (`generate-pack.ts`, `writing-audit.json`, the guard test, `implementation-notes.md`, `pr-feedback-13.md`). `implementation-notes.md` also has unstaged edits on top of the staged ones. Fix: commit by cause (generator order with its regenerated key; guard set-aside removal; notes), format `T### [FR-###] summary`.
2. `test-results/interaction-store-calls.json`, `test-results/register-duplicate-timing.json` and `tests/fixtures/briefing-web/replies.json` are modified in the working tree by test runs (run output, not a change to make). Fix: `git checkout -- test-results/ tests/fixtures/briefing-web/replies.json` before committing so they do not reach the PR.
3. `data/synthetic/generate-pack.ts` (`STATIC_CONTENT_FILES`): the order now matters for run numbers. The comment says so, which is enough for a reader; a test that pins F-031's `WRITE-RUN-STATIC-020` would stop a later reorder. Minor.
4. Open from earlier passes: `risk-answer-key.json` set aside on an assumption; `replies.json` regenerating on each run; plan documents not reworded for the volume change; `not-a-list` markers; OI-F030-AI-WORDS; DEC-F030-19 caps.

## Checked and found sound
- Observed, each file run alone: `earlier-keys-only-gain-briefing-ids` 40/40; `data-quality-earlier-keys` 6/6; `briefing-pack-seeds`, `data-quality-pack`, `f022-store-budgets`, `f009-pack` and `messaging-seed` pass together (5 files, 86 tests).
- Ruling 1: the guard test now compares every row, F-031's included, against base copies that hold F-031's rows. Its rule (`disallowedDifferences`) is unchanged. The comment names 7e1e0652674. The guard is stricter than in round 12, not weaker.
- Ruling 2: the one real difference was F-031's static writing run number, caused by F-030's file sitting before F-031's in `STATIC_CONTENT_FILES`. The fix moves F-030's file last in the generator, as asked ("fix in the generator, not the guard"). `writing-audit.json` changes by one line. No item moved in the pack.
- Ruling 3: `npm run generate` changed only `writing-audit.json`, as the notes say.
- Notes entry for round 13/14 is present and matches the diff.
- No change in this round to `.github/`, `AGENTS.md`, `CLAUDE.md` or `governance/`; no credential-like value in the diff. (I could not diff against the base branch, as the variable was not available to me; the round's own diff against 54231b8d touches none of these.)

## Assumed defaults for the approver
| Item | Default taken |
|---|---|
| `risk-answer-key.json` is F-030's own change (rows 30001, 30002) | set aside from fr_026 byte check; ruling B still compares |
| DEC-F030-19 caps | interim caps kept, owner decision open |
| Page follows position | on, by the owner's ruling of 18 Dec 2026 |
| Role-lens markers | `not-a-list` / `no-six-type-records`, owner to confirm |
