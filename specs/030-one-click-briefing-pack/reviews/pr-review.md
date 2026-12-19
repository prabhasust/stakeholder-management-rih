# Independent review: pr gate

Pass: 10

Blocking findings: 2

Gate state: I did not run the G5 check (the gate under review). Expected for the person to re-approve: G3 STALE for plan documents the tasks told the run to update, and G4 STALE because `tasks.md` changed (renumber merge-step commits). Observed by me this pass: four test files run (below). Build, lint, type check, scan, the full suite and browser specs: **not run** (the coordinator runs the gate suite).

## Earlier findings (pass 9)
| Finding | Status |
|---|---|
| Blocking 1: listIssues and updateInteraction budgets | **Fixed in part.** Commit 0782311a moves the listIssues budget 20 to 23 (the notes say under the owner's ruling). `f022-store-budgets` passes per the notes; I did not re-run it. |
| Blocking 2: round 9 work uncommitted | Rounds 9 and 10 are committed. Round 11's work is again uncommitted (Blocking 2 below). |
| Worth fixing 1: `test-results/` modified | **Not fixed.** `interaction-store-calls.json` and `register-duplicate-timing.json` are modified again. |
| Worth fixing 2 to 7 | Carried; not re-raised. |

## Blocking
1. `tests/contract/earlier-keys-only-gain-briefing-ids.test.ts` (line 173, via `tests/fixtures/base-keys/`): Observed, run alone, **13 of 40 cases fail** (`[4113]/safetyDecisionIds: added element that is not an F-030 record`, and the same for `generatedOutput`, `itemId`, `promptText`, `writingRunId`; other cases are the access, admin, main, framework, migration, register, relationship, reports and role-lens keys, sys-008 and writing-audit). The cause is F-031's rows that came in with the merge, which this F-030 guard does not set aside. The feedback's three-file list did not include this file, so round 11 left it red and the implementation notes (Round 12) say a person must choose between (a) re-taking `tests/fixtures/base-keys/` from the base that holds F-031 and (b) letting the guard set F-031's rows aside as `tests/support/f031-earlier-keys.ts` does. This is an open decision on a guard that protects earlier packs, and approving leaves a red test that the pack does not list. Fix: the person decides (a) or (b) and a round applies it; option (b) is the smaller change, because it keeps the base keys unchanged and reuses `f031RowIds`/`withoutF031Rows`. Name the choice in the pack.
2. Working tree: the round 11 changes (`data-quality-pack.test.ts`, `data-quality-earlier-keys.test.ts`, `messaging-seed.test.ts`, `seeds-before.json`, `implementation-notes.md`) and `pr-feedback-10.md` are uncommitted, with two `test-results/` files also modified. `AGENTS.md` requires one task per commit. Fix: `git checkout HEAD -- test-results/`, then commit the round 11 files by cause (syn_seed_03; earlier-keys; messaging-seed fingerprints).

## Worth fixing
1. `tests/integration/data-quality-earlier-keys.test.ts`: `F030_REGENERATED_KEYS` sets `risk-answer-key.json` aside from the fr_026 byte-identical check on an ASSUMPTION (notes). Ruling B still compares it, so the control stays, but the approver should accept the assumption knowingly.
2. `f030RowIds()` is called inside the ruling B test using `recordsSeed()`; fine, but the comment on line "F-030's briefing rows are set aside" could name the ruling letter for a reader. Minor.
3. Round 11 evidence is the author's own run (notes list ten files passing). I re-ran three and they pass; the other seven I did not.
4. Open from earlier passes: `replies.json` regenerates on each run; plan documents not reworded for the volume change; `not-a-list` markers; OI-F030-AI-WORDS; DEC-F030-19 caps.

## Checked and found sound
- Observed: `data-quality-pack` 19/19, `messaging-seed` 14/14 and `data-quality-earlier-keys` 6/6 pass, run together.
- Ruling 1: `syn_seed_03` now compares `pack.json` with `PACK_VERSION` and keeps the comment on 2.32.0 versus 2.33.0. The earlier line `expect(PACK_VERSION).toBe("2.32.0")` is removed; the seed loop still checks every seed file against `PACK_VERSION`, so the version check is not weakened.
- Ruling 2: base commit and all checks kept. Named sets `F030_SEEDS` and `F030_KEYS` replace catching a git error; ruling B removes F-030's briefing row ids with F-031's, so only grown counts and added list entries stay allowed.
- Ruling 3: `seeds-before.json` changes only sys-001, sys-001-changes, sys-006, sys-008, sys-009 and V-UNVERIFIED-AT-T (17 to 19), each attributed to a feature in the comment.
- No change in the round to `.github/`, `AGENTS.md`, `CLAUDE.md` or `governance/`; no credential-like value in the diff.

## Assumed defaults for the approver
| Item | Default taken |
|---|---|
| `risk-answer-key.json` is F-030's own change (rows 30001, 30002) | set aside from fr_026 byte check; ruling B still compares |
| DEC-F030-19 caps | interim caps kept, owner decision open |
| Page follows position | on, by the owner's ruling of 18 Dec 2026 |
| Role-lens markers | `not-a-list` / `no-six-type-records`, owner to confirm |
