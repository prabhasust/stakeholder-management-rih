Needs input

# G5 pack — F-030 One-click Briefing Pack — PR feedback round 1

Updated 2026-12-16 after the G5 return (`specs/030-one-click-briefing-pack/review/pr-feedback-1.md`). **Still partial.** Do not approve as a finished feature.

## How to read this change

Read `specs/030-one-click-briefing-pack/implementation-notes.md`: "How to read this change", then "PR feedback round 1" at the end. Nothing is committed: the per-task commits and the separate `chore(base): regenerate api types for privacy_sign_off_required` commit for the 15 regenerated types files are for a person to make.

## 1. Task status (`tasks.md`)

- T034, T036, T037 and T039 ticked this round. T036 rests on the started-system ring-fence probe test (Observed, 4 of 4); a bare `npm run probe` stays `incomplete`, as on the base. T039: the quickstart's UI scenarios were stood in for by browser specs (Inferred).
- **Open, not ticked:** T001 (base not shown green) and T040 (full `npm test` has 83 failing files outside F-030; full `npm run test:e2e` not run).
- **Blocked:** T018, T019, T020 (DEC-F030-03).

## 2. Checks (Observed = run this session)

| Check | Result |
|---|---|
| `npm run type-check`, `npm run lint` | Observed pass (after the last edit) |
| `npm run build` | Observed pass |
| Bundle first load | Observed 179,891 bytes gzip, budget 180,000; mutation (eager import) failed the guard at 186,552, reverted |
| Meeting switch tests (`briefing-meetings` integration, security, `briefing-served`) | Observed pass; 13 of 13 in the integration file |
| `tests/unit/lazy-admin-client.test.ts` | Observed pass |
| Browser: briefing-pack, briefing-a11y, smoke set | Observed 84 passed, 2 skipped |
| Full `npm test --maxWorkers=3`, three shards | Observed **not green**: 1,574 files passed, 83 failed, 12 skipped (of 1,669). No failing file is an F-030 test. Not run on the base, so "not caused by F-030" is inferred |
| Full `npm run test:e2e` | not run |
| `npm run probe` | Observed `result=incomplete` (recordDoors not-tested without a plan, as on the base) |
| `check_residency.py`, `check_graph_scopes.py` | Observed pass (0 region problems, 0 scope problems) |
| gitleaks, Spectral | **not run**: for a person or CI |

## 3. Open decisions (all open, none passed)

- **DEC-F030-03** (AI lines; T018 to T020 blocked).
- **OI-F030-MEETING-BODY** (owner): meeting subjects are switched off, no calendar event is read. PROPOSAL: a change request to F-017 for a body-free event read used only by briefings.
- **DEC-F030-19** (the very long pack edge case).

## 4. For a person

1. Make the commits as above.
2. Accept the first-load changes in other features' code (admin, register, interaction, timeline, activity, role-lens clients, `apply-tokens`) needed to bring the first load under 180,000.
3. F-006's shared Problem contract is unchanged; F-030 checks its six kinds against its own contract. Decide whether to list them there.
4. Run gitleaks and Spectral; make the per-task commits and the separate types commit; restore the seven deleted `test-results/*` files; decide the 83 failing test files outside F-030 and run the full `npm run test:e2e`, so T001 and T040 can be ticked.

## 5. Sources used

| Path | Version | Hash |
|---|---|---|
| `specs/030-one-click-briefing-pack/review/pr-feedback-1.md` | round 1 | not computed |
| `specs/030-one-click-briefing-pack/tasks.md` | as edited (T034 ticked) | not computed |
