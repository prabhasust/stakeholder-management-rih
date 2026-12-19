# Independent review: pr gate

Pass: 2

Blocking findings: 1

First item (expected, not a finding): G4 is STALE because `tasks.md` was changed by more than ticking boxes (Phase 15, T135 to T138, added by converge). G3 is STALE for the plan documents the tasks told the implementer to update (`plan.md`, `data-model.md`, the contracts, `contracts/notification-settings.schema.json`; T122 to T125, T133). A person re-approves both at this gate. I did not run the G5 check.

## Earlier findings (pass 1)
1. Feature mostly unbuilt: **Fixed.** The Teams mock, connector, send and reminder jobs, BFF doors (`services/bff/src/api/notification-doors.ts`, `services/bff/src/notifications/*`) and web screens (`apps/web/src/features/notifications/*`) now exist. 134 of 138 tasks are ticked; the four open are T084, T085, T111 and T121.
2. Pack work undocumented: **Fixed in substance.** `packVersion` is 2.32.0, as the feedback directs. Notes now describe it, and the answer-key tests pass (`teams-answer-key`, `teams-seed*`, `teams-plants`). I did not count the generated files against Synthetic Data Spec v1.3; I relied on the answer-key test (see below).
3. `tests/unit/zz-probe.test.ts`: **Fixed** (file is gone). The `test-results/` artefacts are **not fixed**: see "Worth fixing".
4. Test and check evidence: **Partly fixed.** The security scan is still not run (the one blocking item below). `served-contracts.test.ts` now passes. The notes' counts now agree: 134 of 138 ticked.

## Blocking
- `implementation-notes.md` ("Round of 2026-12-18 … closing round", T111 and T121): the security scan (gitleaks with `.gitleaks.toml`) and the dependency scan have not been run, so T111 and T121 are unticked. AGENTS.md requires all five checks before a task is called done, and approving the gate without scan evidence would weaken a control. I could not run gitleaks either (it needs an approval I do not have). Fix: a person runs `gitleaks detect --config .gitleaks.toml` and the dependency scan, records the results in the notes, and ticks T111 and T121. If either finds something, it comes back to the implementer.

## Worth fixing
- `test-results/`: five tracked files are deleted in the working tree (`contrast-report-e2e-profile.json`, `contrast-report.json`, `debug-t016.txt`, `register-performance.json`, `themed-performance.json`). Two more are rewritten (`interaction-store-calls.json`, `register-duplicate-timing.json`). The feedback says to commit nothing under `test-results/`. Restore them (`git checkout -- test-results`) before the commit.
- T084 (FR-047, NFR-PRV-05/06): the find, correct and export procedure does not exist in the repository, so neither table could be added to it. The notice sentence is added and `notifications-dsar.test.ts` (5 tests) shows a person finds and corrects their own rows. This is an open item for the compliance owner, the same position as F-035's OI-F035-04. It needs a person's decision at G5 and I do not count it as blocking.
- T085: the 14 pictures were retaken (21 e2e tests passed in that round), but the full `npm run test:e2e` is the coordinator's. The smoke set had two failures that the notes say are not F-032's: `shell-frame.spec.ts:46` (F-016 now registers a page for Interactions) and a one-off timeout in `framework-form.spec.ts:372`. I did not run the e2e set.
- `npx vitest run --changed main` has no result: it was killed twice, and the notes blame host memory. The full suite is the coordinator's per the feedback. The coordinator should run it before approval.
- T022: the tables are `general-personal` per the feedback's rule. This is recorded as an ASSUMPTION for the owner.
- T016/T134: `textCheck` was added to F-034's `SettingDefinition`, a public-interface change without an ADR. A person should accept the change request.
- Other features' contracts and tests changed: F-005 v1.8.0, F-012 `outcome_unknown`, the F-006/F-009 pack-version pins, and `access-plants.test.ts`. Each owner re-approves at G5. List them all in the G5 pack.
- T107: the PLANT-ACCESS-007 test asserts "not told", not "may not open", because of the seed. It is recorded as an ASSUMPTION. The owner should confirm it.
- Several of the new tests (T103 to T105) were not seen failing first, because the code already existed. The notes say so openly. Their assertions are real: refusals, counts and no-entry checks.

## Checked and found sound
- Observed this session: `npm run type-check` printed no errors. `npm run lint` printed `token-use: 0 findings`. I did not see the exit codes, and the notes record earlier silent kills when memory ran low.
- Observed: 11 files and 78 tests pass in the contract and unit set (Teams mock 17, connector send 6, connector faults 8, notifications contracts 11, rules, raise, `served-contracts` 4). A further 12 files and 98 tests pass in the security set (`notifications-*`, `teams-*`), the answer-key and seed tests, the list and choices tests, and `teams-send-once`.
- `services/background/src/adapters/teams-sender.ts`: passes only the recipient and one of six kinds to the connector. It carries no content, and unknown kinds fail as `bad_data`.
- `connectors/teams/index.ts`: refuses live mode, a non-Australian location and plain http through the settings factory. It reads CON04_* in one place and imports nothing from `mocks/`. The notes record the residency and Graph-scope checks as passing, and I did not re-run them.
- The Sensitive-reminder picture finding (title and date shown above general, against FR-002 step 2) was caught by the implementer and the fixture was fixed.
- Human-owned files: `git diff --stat HEAD` shows no change under `governance/`, `.github/`, `AGENTS.md` or `CLAUDE.md`. I did not compare against the base ref, because the environment variables were not set.
- No secrets or real data in the files I opened.

## Assumed defaults for the approver
| Item | Default | Where |
|---|---|---|
| Table data class | general-personal | T022, notes closing round |
| Pack version | 2.32.0 (second feature to merge renumbers) | feedback 2 |
| PLANT-ACCESS-007 test asserts "not told" | as stated | T107 |
