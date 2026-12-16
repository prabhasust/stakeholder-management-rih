Needs input

# G5 pack — F-030 One-click Briefing Pack — PR feedback round 2

Updated after `specs/030-one-click-briefing-pack/review/pr-feedback-2.md`. **Still partial**: not ready to approve as finished. Nothing is committed.

## How to read this change

1. `specs/030-one-click-briefing-pack/implementation-notes.md`: "How to read this change", then "PR feedback round 2" at the end.
2. AI lines, in `services/bff/src/briefings/`: `ai-lines.ts` → `ai-log-rows.ts` → `ai-line-deps.ts` → `ai-line-door.ts` → `ai-line-rebuild.ts` → `generate-door.ts`, `sealed-rebuild.ts`, `pack-view.ts`. Web: `hooks/keep-ai-words.ts`, `useBriefingPack.ts`.
3. AI log rule: `mocks/record-store/ai-suggestion-log-rule.ts` (RS-28a for briefing targets), `connectors/record-store/port.ts`, `mocks/record-store/store.ts`.
4. Meetings: `connectors/outlook-calendar/*` (body-free read), `mocks/outlook-calendar/server.ts`, `meetings-door.ts`.
5. Tests: `tests/unit/briefings/ai-lines.test.ts`, `tests/integration/briefing-ai-lines.test.ts`, `briefing-ai-faults.test.ts`, `tests/security/briefing-ai-log.test.ts`; the older briefing suites were moved to AI-off where they compare against the records-only key.

## 1. Task status (`tasks.md`)

- Ticked now: T018, T019, T020 (BLOCKED markers removed, the only non-tick change), T034 (speed and offline re-run in this job), T037, T039 (quickstart UI scenarios not walked by hand; Inferred from the browser specs). `tasks.md` also lost its "AI lines are blocked" paragraph and the "(blocked)" words in the trace table (G4 re-approval at the code gate).
- **Unticked:** T001 and T040 (full suite: coordinator gate suite); **T036** (`npm run probe` prints `result=incomplete`).

## 2. Checks (Observed = run in this job)

| Check | Result |
|---|---|
| `npm run lint`, `type-check`, `build` | Observed pass |
| `npx vitest run briefing outlook-calendar bundle-size ai-suggestion` (F-030 files, F-017 calendar tests, record-store AI log tests, speed, offline, bundle) | Observed 423 tests in 49 files; one stale web test (`pack-states` Preview: several "AI draft" labels now) fixed, then pass |
| Bundle first load (`bundle-size.test.ts`, run explicitly) | Observed **179,878** bytes gzip, budget 180,000 (122 left); both tests pass |
| Speed (seven record subjects, one pass) and offline tests | Observed pass in the run above (meeting, review and export routes are not timed: gap) |
| Browser `briefing-pack`, `briefing-a11y` | Observed 26 passed. Smoke set and pictures: not run |
| Started-system ring-fence probe (`access-probe-records.test.ts`) | Observed 4 of 4. Stands in for T036; bare `npm run probe` is `incomplete` |
| `check_residency.py`, `check_graph_scopes.py` | Observed pass |
| `local-pack.test.ts` (`dateOffsetDays` above 0, four items) | Observed fail; data not changed here; not run on base |
| `record-store-interactions.test.ts` (two fault-mode cases, 30 s timeout) | Observed fail, also alone; cause not found; not run on base |
| Full `npm test`, full `npm run test:e2e` | not run (ruling 6: coordinator gate suite) |
| gitleaks, Spectral | not run (for a person or CI) |

## 3. Open for a person

- **Contract gap:** AI wording in action and review replies. Built as placeholder-and-merge in the web hook; `contracts/briefing-bff.openapi.yaml` not changed. Accept, or amend the contract.
- **Commits:** ruling 9 asks for per-task commits and a separate types commit; `apply-feedback` says not to commit. None made. A person or the coordinator commits.
- **Test order:** the AI suites were written first, but no failing-first run was kept for each; N1 was checked by mutation. Weigh at G5.
- **DEC-F030-19** (caps): open, interim caps kept.
- The two failing contract files above, to be checked against the base by the coordinator gate suite.
- Shared first-load code outside F-030, for each owner to accept at merge: `apps/web/src/app/App.tsx` (F-010); `shared/theme/apply-tokens.ts` (F-010); `features/activity/activity-session.tsx`, `lazy-activity-client.ts` (F-035); `features/admin/api/lazy-admin-client.ts` (F-034); `features/register/lazy-register-client.ts` (F-014); `features/interactions/lazy-interaction-client.ts` (F-016); `shared/timeline/lazy-timeline-client.ts` (F-016, assumed); `shared/role-lens/lazy-role-lens-client.ts` (F-015).
- Other features' code changed this round: F-020 (`ai-suggestion-log-rule.ts`, `record-store/port.ts`, `store.ts`), F-017 (`connectors/outlook-calendar/*`, its mock and openapi file), F-019 (`ai-query-entry.ts`). Plan documents to re-approve: `architecture.md`, `quickstart.md`, F-017's openapi file.
- `test-results/`: the seven deleted tracked files were restored to their committed state in this job (written from `git show HEAD:<path>`); no run output is added.
- Real-store control for the new AI rows: T-HAND-03, run by the tester.

## 4. Sources used

| Path | Version | Hash |
|---|---|---|
| `specs/030-one-click-briefing-pack/review/pr-feedback-2.md` | round 2 | not computed |
| `specs/030-one-click-briefing-pack/tasks.md` | as edited | not computed |
