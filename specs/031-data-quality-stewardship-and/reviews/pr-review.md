# Independent review: pr gate

Pass: 6

Blocking findings: 0

First item (expected, not a finding): G3 is STALE for plan documents the approved tasks told the implementer to update (`plan.md`, `threat-model.md`, `contracts/`), and G4 is STALE for `tasks.md` (ticks, T115). A person re-approves them at this gate, together with the other features' files changed under the approved CRs and under DEC-F031-PACK-01 (earlier tests with a comment naming it: `activity-pack`, `relationship-pack`, `role-lens-earlier-filters`, `records-seed-counts`, timeouts on `relationship-priority` fr_020 and `framework-pack-items` fr_041, and the `messaging-seed` fixture).

Evidence is **Observed** (run this session) unless marked **Inferred**. Files run, each in its own call because one call with many system files timed out on this machine: `data-quality-pack` (19 of 19), `data-quality-earlier-keys` and `relationship-pack` and `activity-pack` (74 of 75 tests in one call, then the worker of one file exited; see worth fixing), `record-model-behaviour` (14 of 14), `role-lens-answer-key` (1 of 1), `export-lists` (8 of 8), `relationship-needs-attention` and `export-log-alert` (8 of 8 together). I did not run build, lint, type check, the scan, the browser specs, `data-quality-budgets`, `export-refresh` or `role-lens-earlier-filters`; I rely on the notes for those (**Inferred**).

## Earlier findings (pass 5)
| Pass 5 finding | State |
|---|---|
| 1. FR-025 counts red | **Fixed.** Owner ruling A (DEC-F031-PACK-01): counts taken over PACK-DQ rows (`ownForms`), spec numbers unchanged, layout adds the rows needed. `data-quality-pack` 19 of 19 pass. |
| 2. Earlier keys red | **Fixed.** Ruling B: keys regenerated from earlier plus PACK-DQ rows; `export-lists`, `relationship-needs-attention`, `role-lens-answer-key`, `export-log-alert`, `relationship-pack`, `activity-pack` pass. |
| 3. T115 budget / tree | **Partly fixed.** T115 is ticked on the coordinator's quiet-machine runs (2226 and 2241 ms, 40-call budget) as the ruling allows; I did not re-run it (**Inferred**). Tree clean-up: not done, see worth fixing. |

## Blocking
None.

## Worth fixing
- **Tree is not clean (person's action; the run's tools were refused).** `scratch-f031/build.test.ts` and nine files under `.f031-tmp/` are tracked (committed in `a51d3416`); `test-results/` has 5 tracked files deleted and 2 modified; all other work of this round is uncommitted. Fix: a person removes `.f031-tmp/` and `scratch-f031/`, runs `git restore test-results`, and commits by task before the PR. Do not merge with the scratch files tracked.
- **Guard strength.** `tests/integration/data-quality-earlier-keys.test.ts` ruling B guard is real (it fails on a removed, edited or reordered earlier entry or a fallen number) but permits two named exceptions (`rolesOffered.externalRoles` order; the access key's `recertify` refused to allowed) and treats any `N ids` text growth as a followed count. The approver should accept those two exceptions knowingly.
- **DEC-F031-PACK-01 is recorded only in `pr-feedback-6.md` and the notes** ("in chat"). A person should write it under `governance/decisions/` before merge; FR-025's wording in `spec.md` also stays unrevised until the next spec revision.
- **Worker crash.** In one multi-file run a vitest worker exited unexpectedly (load, not a test failure); the same files passed on their own. Run the gate suite on a quiet machine, as the coordinator plans.
- The notice scope is DEC-F031-01 option A. The G5 pack must say "not met, OI-F031-DEC01" for FR-016, FR-020, FR-022, SC-008, SC-009.
- `register-facts.ts` `datesOnly` change and the CR-F031-03 diff: the security reviewer reads these at merge.
- The T139 lens leaves people and organisations unfiltered (assumed F-015 FR-004 reading); fail-first not shown for T007, T008, T043 to T047, T061, T139; `RS-46` may be renumbered at merge.
- Security scan, smoke set and the `--changed` run were not re-run by me; the G5 pack states them as `not run` unless the coordinator's gate suite shows otherwise.

## Checked and found sound
- FR-025 counts: the built PACK-DQ rows meet the spec numbers (12 no steward, 14 unverified, 6 without a primary owner, 3 Moved, 3 Left, the 60/61 pair), with the pack at 256 items; `data-quality-pack` asserts them.
- Earlier rows are unchanged (`fr_027 every earlier row of the records seed is unchanged` passes); keys differ only by PACK-DQ additions, per the guard.
- Security thresholds kept: the 500-row export alert, access filtering, sensitivity and rows left out are untouched per the diff.
- T-DM-08 change is narrow and names CR-F031-02; `record-model-behaviour` 14 of 14.
- No secret, credential-like value, region change, Graph scope, connector set to live, or edit to `AGENTS.md`, `CLAUDE.md`, `.github/**` or `governance/baseline/**` seen in the diff I read.

## Assumed defaults for the approver
| Item | Default | Note |
|---|---|---|
| Digest "7 days" | 7 Canberra calendar days | T014 |
| Door body limit | 2,000 characters | T021 |
| RS-46 judged on the write | `confirmedOn` only with status confirmed | T007 to T011 |
| Review state from the stored date only | no dependence on `review.months.*` | T061 |
| Lens keeps role-linked issues and positions, leaves people and organisations | F-015 FR-004 reading | T139 |

Verdict: Ready for human decision. 0 blocking; the owner's ruling closed the two main findings. Before merge a person must clean the tree, commit by task and record DEC-F031-PACK-01.
