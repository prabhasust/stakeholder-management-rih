# G5 pack — F-051 theme across every screen — prepared by agent for human review

**Ready for review**, with one thing to decide first: at pack 2.11.0 the browser suite passes in full, and the full
`npm test` passes **only with `--maxWorkers=3`**. With the default number of workers, tests timed out at 5 s on this
computer, in different places each run (section 4).

## 1. What you are approving

`sdd/F-051` against `chore/sdd-factory-setup` (`0978795`): 443 files, +20,821 / -1,126, at the coordinator's snapshot
`8ab2949` plus, in the working tree, `implementation-notes.md`, `test-results/contrast-report.json` and this pack.
The builder made no commit.

**Merge by squash.** Snapshot `9d80b86` holds temporary 2.10.0 data. Other snapshots hold this round's trial edits
(planted style faults and a worker cap, all removed since).

| File | SHA-256 (first 12) | Changed this round |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | `bc2126e91d5f` | no |
| `specs/051-design-system-families-for/plan.md` | `e9fecf067cea` | no |
| `specs/051-design-system-families-for/tasks.md` | `436ae6b7ab1d` | yes |
| `specs/051-design-system-families-for/implementation-notes.md` | `220177d1f26f` | yes |
| `specs/051-design-system-families-for/review/impact.md` | `e73d01e420c9` | yes |
| `data/synthetic/directory/generation-log.json` | `0d0ca4235af3` | yes |
| `data/synthetic/seeds/sys-001.json` | `ab9720790a71` | no |
| `data/synthetic/seeds/sys-001-changes.json` | `ea9cad343665` | no |
| `tests/e2e/design-polish.spec.ts` | `f4ea066b06b4` | yes |
| `tests/infra/compile-template.ts` | `adcdc769c404` | yes |
| `tests/infra/compile-template.test.ts` | `85383f682455` | new |
| `test-results/contrast-report.json` | `eab060fdd634` | yes |

Start with the pictures: `specs/051-design-system-families-for/evidence/after/` and its `side-by-side.md`. No screen
changed this round.

## 2. Summary in five lines

1. The browser suite and the full test suite have now run on pack 2.11.0 and passed (the second with three workers).
2. The chip-line rule is now measured at 1280 px on "Current" with "Ministerial – restricted", and on a three-mark row.
3. `tasks.md` T040 now agrees with FR-061: full record read, one access-log entry for each selection.
4. One cause of time-outs is fixed in F-003's template tests. No time limit or assertion changed.
5. No app code changed this round. Everything ran in simulated mode, with synthetic data.

## 3. Trace coverage

- `check_traceability.py` passes: no requirement without a task, no task without a trace id.
- With `--stage implement` it **fails**: BRU-014, FS-COM-03, FS-COM-05, FS-NOT-01, FS-POS-07, FS-RSK-01 and FS-SOC-01
  show as without tests. `spec.md`'s coverage table puts them out of scope. Accepted in pr feedback 4.
- 45 tasks, over the cap of 40; accepted. T033 stays **deferred**.
- F-016's interaction screens are not on the base, so they are not themed here.

## 4. Check results (Observed this round, pack 2.11.0)

No independent E-review was run by the builder (A1 rule 11).

| Check | Result |
|---|---|
| `npm run test:e2e`, full | **1,144 passed, 299 skipped, 0 failed** |
| `npm test -- --maxWorkers=3`, full | **818 of 818 files; 7,110 tests passed, 19 skipped, 4 todo** |
| `npm test`, full, default workers (4 runs) | **failed**: 1, 2, 2 and 3 files, all 5 s time-outs |
| Second brand; live-mode refusal | 72 passed; 1 passed, 4 skipped |
| Build, lint, type check, contrast | pass |
| Residency; Graph scopes; baseline hashes; traceability (default stage) | pass (12 processing locations unrecorded) |
| Quick speed checks | 2 passed, 8 skipped |
| `npm run probe` | **`incomplete` for the record and assistant doors** (see below) |
| Secret scan | **gitleaks not run**: the project has no npm script for it |
| Gate check G4 | **stale** for `tasks.md` |

**The default-worker failures.** Run 1: `access-offline`. Run 2: two `hosting-template` files (cause since fixed).
Run 3: `proxy-log`, `internal-people-sync`. Run 4: `internal-people-sync`, `register-pack-internal-people`,
`register-offline`. This branch changes none of those test files. Alone, with one worker, the files of runs 3 and 4
pass. The computer had 6 users and a load average up to 18. **Inferred:** contention, not a fault in the product. It
may recur wherever `npm test` runs with all processors, including a verify step.

`npm run probe` leaves the record and assistant doors untested without a plan. These 10 tests cover them and are in the
full run above:

- `tests/system/access-probe-register.test.ts`: `nfr_rf_01` every register read door refuses every hidden record.
- `tests/system/access-probe-records.test.ts`: four `fr_005` tests (with a plan; without a plan; a backend that does not
  answer; a plan that cannot be read).
- `tests/security/assistant-ring-fence-probe.test.ts`: `us2_s11` Retail users refused every Network question; a planted
  leak fails the run; without a plan the door is not tested; the door's adapter is registered; F-006's pack lists the
  assistant surface.

Not shown by this evidence: access rules against real services. The mocks are early warning only; see
`specs/051-design-system-families-for/sandbox-handoff.md`.

## 5. Open items

| Item | Owner |
|---|---|
| Accept the three-worker run as the `npm test` evidence, or ask for a run on an idle computer | coordinator |
| Make the full suite reliable with default workers (a feature of its own: it is shared test setup) | coordinator |
| Re-approve G4 (`tasks.md`, the T040 wording) | product owner |
| Place WVR-F051-01 and WVR-PERF-01 (owner decision 7 Dec 2026; no record file yet) | product owner |
| Confirm the change to F-003's `compile-template.ts` | code owners |
| Three marks on one row wrap below 1440 px (one line would hide 12 px of the table at 1280 px) | accepted default |
| Search box words end in "…" beside a long page name | accepted default |
| The second-brand check leaves out the style guide's preview | accepted default |
| Q6, Q7; Teams token pictures; count line, no sorting, no period control, bar rows | accepted defaults |
| D14 (OI-F051-04), REG-004 (OI-F051-05) and glossary terms (OI-F051-07) interim defaults | their owners |
| Some tests were written after the code, and existing tests were changed (listed in the notes) | code owners |
| Other `ASSUMPTION:` entries: notes, "Decisions taken by default" | code owners |
| Install `pipeline/proposed/f051-theme-checks.yml` | code owners |

## 6. Changes since last approval

`tasks.md`: the T040 panel note. `spec.md` is as re-approved at G2. Plan documents updated by tasks are listed in the
notes.

## 7. Agent self-check

- No commit, push, pull request or deploy by the builder. No approval or review record written or edited. No new
  dependency. No real data.
- Both full suites ran on this tree; counts are in section 4. The failed runs are reported there too.
- No time limit raised, no check loosened, no test skipped to get a pass.
- `test-results/themed-performance.json` is untracked output: leave it out.
- Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Approve, if the three-worker `npm test` run is accepted as the evidence. Then squash on merge.

## How to read this change

Follow "How to read this change" in `specs/051-design-system-families-for/implementation-notes.md`: tokens, shared
parts, the shell, the stakeholder list, record pages, Home and its count door, forms and dialogs, the Ask pane, then
`tests/e2e/design-theme-checks.spec.ts`. For this round read "PR feedback 4 round": one new browser test and a short
change to the template test helper.

## Sources used

| Path | Version or hash (first 12) |
|---|---|
| `specs/051-design-system-families-for/review/pr-feedback-4.md` | `ff33551b0f57` |
| The files in section 1 | as listed |
| `governance/baseline/BASELINE-MANIFEST.md` | `11ac1faacfb9` |

## Coordinator addendum, 8 Dec 2026 (before the G5 decision)

- **Test evidence rules.** This pack's test evidence is judged under DEC-TEST-LOAD-01 and WVR-E2E-01 (product owner, 8 Dec 2026). The round 4 full runs passed: browser suite 1,144 passed, 0 failed; `npm test --maxWorkers=3` 818 of 818 files. The earlier default-worker failures were all time-outs. The three-worker question needs no new decision.
- **Driver "verification failed".** `.sdd-verify/verify.exit` (1) and `verify.log` date from 7 Dec, before round 4. The failures there are time-outs (`register-archive`, `register-offline`) under machine load, superseded by the round 4 runs above.
- **Secret scan.** Not waived (WVR-E2E-01). Run before the merge into the base; result recorded at the merge.
- **`tests/infra/compile-template.ts`** (an F-003 file): accepted with this approval. Templates compile as the suite loads; no limit or assertion changed.
- **WVR-F051-01 and WVR-PERF-01** are one waiver, drafted as WVR-PERF-01 for the product owner to place. T033 stays deferred under it.
- **Secret scan result (8 Dec 2026, 07:48):** gitleaks 8.30.1 with the repo's `.gitleaks.toml`, over the 53 commits from the base to the G5 head: no leaks found (Observed by the coordinator).
