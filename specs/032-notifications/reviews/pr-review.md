# Independent review: pr gate

Pass: 5

Blocking findings: 0

First item (expected, not a finding): G3 is STALE for plan documents the tasks told the implementer to update (T122 to T125, T133, contract 1.9.0, and the port change CR-F032-10 in plan, research, quickstart, threat model, test strategy, ring-fencing, ADR-F032-05, CON-04, teams-mock). G4 is STALE because `tasks.md` changed by more than ticking boxes (Phase 15, T135 to T138). A person re-approves both at this gate. I did not run the G5 check. I did not check human-owned files against `SDD_BASE_REF` or the base branch (the variables could not be read here).

## Earlier findings (pass 4)
- Access plants (21 against the baseline's exactly 20): **Fixed.** `PLANT-ACCESS-F032-001` and its `laterItems` path are gone from `data/synthetic/test-plants.ts`; the Teams plant import is removed. Observed: `tests/unit/test-plants.test.ts` and `tests/unit/access-plants.test.ts` pass, unchanged in their count assertions. (document-pack syn_chk_11 was not re-run by me.)
- `teams-answer-key.test.ts` (13 against 14): **Fixed.** Observed: passes alone. The fix is a one-line change in the test (the base's plant record has no `recipient`, so the test falls back to `responsiblePersonId`), not a key entry as feedback 5 item 2 asked. It is a weakening of one assertion for one item. Worth fixing, see below.
- `test-results/` restore: **Not fixed**, but I no longer judge it blocking (see Worth fixing 1).
- Port clash (feedback 5 item 5b): **Fixed.** Teams mock default is 3458 in `mocks/teams/server.ts`, `connectors/teams/index.ts`, `settings.ts`, the contract, SPEC, runbook, release notes, hand-off; CR-F032-10 is recorded. Observed: `tests/integration/local-start.test.ts` passes alone, 11 of 11.
- f022 budgets: **Fixed as ruled.** `submitPositionVersion` 9, `approvePositionVersion` 9, `returnPositionVersion` 7, in the test and in the F-022 NFR plan row, each citing the ruling. Observed: `tests/system/f022-store-budgets.test.ts` passes.
- Data class: **Fixed.** `packages/access-model/kind-classes.ts` and `access-vocabulary.test.ts` now change comments only; the kind stays `business`.

## Blocking
None.

## Worth fixing
1. `test-results/interaction-store-calls.json` and `test-results/register-duplicate-timing.json` are modified against HEAD (Observed: `git diff HEAD --stat -- test-results`, 2 files, 64 insertions, 60 deletions; they were already modified before my runs). The `budget` block in the JSON (person 10, organisation 11) matches the BUDGET constant already in `tests/system/interaction-store-calls.test.ts:18`, which this branch did not change, so the file is stale run output at HEAD and not a budget change. Still, feedback 5 item 3 said restore them, and `implementation-notes.md` (the item 3 note) says `git status` shows no change there. That is false. Fix: `git checkout HEAD -- test-results` before commit, and correct the note. Running these tests rewrites the files, so restore as the last step.
2. `tests/contract/teams-answer-key.test.ts` (T-KEY-01): feedback 5 item 2 asked for a key entry for `PLANT-ACCESS-007`. Instead the assertion was loosened to accept `responsiblePersonId`. The test still requires an entry and non-empty connector tests, so the effect is small. Say so in the pack, or add the entry.
3. Nothing is committed: 58 changed paths plus untracked `review/pr-feedback-5.md`. Feedback 5 item 7 asked for commits by cause (`T### [FR-###] …`). The diff cannot be read per task until the coordinator commits.
4. `tasks.md` T039, T043 and T055 still say port 3455. Only ticks may change there, so this is correct under the rule; the implementer recorded it. A reader of tasks.md will be misled; mention it in the pack.
5. Not run this round by me: the *-offline suites, browser smoke set, full `npm test`, `npm run test:e2e`, gitleaks and the dependency scan. T084, T085, T111 and T121 remain open and owned by the coordinator and the compliance owner. Build was not run by me.
6. Other features' files changed (F-005 v1.9.0 contract, F-012 `outcome_unknown`, F-006/F-009 pack pins, F-022 NFR plan row and budget test, `scripts/list-routes.ts`, `directory-changes.json`, `tests/fixtures/messaging-seed/seeds-before.json`). List each in the G5 pack for owner re-approval.

## Checked and found sound
- Observed, run together: test-plants, access-plants, teams-answer-key, teams-seed, teams-seed-counts, access-vocabulary, messaging-seed, f022-store-budgets, local-start: 9 files, 154 tests, all pass.
- Observed: `npm run lint` clean (token-use 0 findings); `npm run type-check` produced no errors.
- Observed: no plant added to the pack; the baseline count of 20 holds in code and tests.
- Observed: no `3455` remains in F-032's code, mocks, connector, contract or docs; the remaining mentions are history lines, tasks.md and the feedback file.
- Teams mock stays on loopback with TLS; no Graph scope, real data or live connector seen in the diffs I read.

## Assumed defaults for the approver
| Item | Default | Where |
|---|---|---|
| Access kind of F-032 tables | `business`; privacy class general-personal recorded in the data model and privacy notes only | T138, feedback 5 item 4 |
| Pack version | 2.34.0, record-store contract 1.9.0 | feedback 5 |
| Plant count | 20 access plants (baseline), no F-032 plant | feedback 5 item 1 |
| Teams mock port | 3458 | CR-F032-10 |
| F-022 budgets | submit 9, approve 9, return 7, as new ceilings | OI-F032-BUDGETS ruling |
