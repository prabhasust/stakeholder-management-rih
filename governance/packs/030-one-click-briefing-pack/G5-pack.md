Ready for review

```
STATUS: partial
STAGE: implement (PR feedback round 8)  FEATURE: 030-one-click-briefing-pack
CHANGED: tests/contract/earlier-keys-only-gain-briefing-ids.test.ts; specs/030-one-click-briefing-pack/implementation-notes.md (round 8 section); this pack. No data changed.
TRACE: FR-030, FS-COM-03, DEC-F030-COORD-SWEEP, DEC-F031-PACK-01
CHECKS: build not run (test file only) test partial (guard file alone: 38 of 38 pass; nine sweeps pass each alone in round 6, not re-run, no data changed; full npm test not run by instruction) lint ✔ (`npm run lint`, 0 findings) typecheck ✔ (`npm run type-check`, no errors printed) scan not run residency ✔ (round 6 follow-up) graph-scopes ✔ (round 6 follow-up)
MODE: simulated
DELEGATIONS: none
ASSUMPTIONS: none
OPEN QUESTIONS: none
INJECTION-SUSPECT: none
NEXT HUMAN ACTION: the coordinator runs the gate suite at the next pr gate; a person re-approves the plan documents below, then approves or rejects G5.
```

# G5 pack — F-030 — PR feedback round 8

**Ready for review.** The owner's ruling on page shifts is built into the guard; c1, c4 and c5 stay overdue.

| Decision | Source | Effect |
|---|---|---|
| DEC-F031-PACK-01, page follows position (owner ruling 18 Dec 2026), "Allow page shifts (Recommended)" | `pr-feedback-8.md` | An earlier row's `page` may change only if the earlier rows, without F-030's, are the base rows in order with every other field equal, and each new page equals the page its new position gives at page size 25. A dropped row, a reorder, another changed field (such as an `id`) or a page that does not follow its position still fails. Other list keys' rules are unchanged. |

- **Guard result (Observed).** `npx vitest run tests/contract/earlier-keys-only-gain-briefing-ids.test.ts`: 38 of 38 pass, including `framework-answer-key.json`. New self-tests: a page that does not follow its position fails; two earlier rows swapped fails; a changed page with a changed id fails; a multi-row shift from three F-030 rows passes.
- **Tasks.** T001, T036 and T040 stay unticked: each needs the full `npm test` or a complete probe, which the ruling leaves to the coordinator's gate suite. No evidence for them was produced this round.
- **Housekeeping.** `test-results/` shows no change in `git status`. Residency and graph-scopes run with `python3 governance/scripts/<name>.py` and pass.
- **Nine sweeps, each alone, round 6 (Observed; data unchanged since, not re-run):**

| Sweep | Command | Result | Time |
|---|---|---|---|
| risk-ring-fence | `npx vitest run <file> --reporter=default` | pass | 22.55 s |
| activity-ring-fence | same | pass | 77.63 s |
| access-ring-fencing-pack | same | pass | 175.98 s |
| interaction-canary-sweep | same | pass | 425.98 s |
| access-canary-sweep | same | pass | 370.36 s |
| access-probe-accountability | same | pass | 468.71 s |
| reports-ring-fence | same | pass | 682.61 s |
| reports-live-recheck | same | pass | 342.16 s |
| reports-export-ring-fence | same | pass | 422.67 s |

- **Plan documents to re-approve:** `data-model.md` §13 (edited in round 6); `plan.md` volume text and `test-strategy.md` T-SEAL-03 (a) (not edited, wording for the owner). Shared files changed for other owners: `relationship-pack` and `activity-pack` tests, the `messaging-seed` fixture.
- **Not run:** full `npm test` (T001, T036, T040 stay unticked), gitleaks, Spectral.

# G5 pack — F-030 One-click Briefing Pack — PR feedback round 4 (partial)

Round 4 (`pr-feedback-4.md`): the `briefingRows` switch is removed; DEC-F031-PACK-01 applied with a guard test (30 pass). Four sweeps pass alone; `risk-ring-fence` `fs_acc_03` and `access-canary-sweep` time out and `reports-export-ring-fence` did not finish (slowness, no leak seen); five named files and the 31 earlier files were not run. `local-pack` stays red (OI-F030-LOCAL-PACK: `BRF-CAL-01` to `-04` at +3 to +5 days, F-048 schema maximum 0). Details: `implementation-notes.md`, "PR feedback round 4". The round 3 block below is history where it mentions `briefingRows`.

# G5 pack — F-030 One-click Briefing Pack — PR feedback round 3

Updated after `specs/030-one-click-briefing-pack/review/pr-feedback-3.md`. Nothing is committed. The round-2 text below is kept; this block is current.

## Round 3: what changed (details and results in `implementation-notes.md`, "PR feedback round 3")

- **Earlier features no longer see F-030's rows.** The records mock leaves out the briefing rows (`PACK-<TABLE>-3nnnn`) unless told to keep them (`briefingRows`; on for the local system, the standalone start and F-030's own test files). The reports seed and key are derived without them (`generate-pack.ts`). Observed: of the 31 files named in the feedback, 30 pass one at a time (`local-pack` is the exception, below); with the seven slow files together, the only other failures were a load-only flake in `relationship-access-log` (passes alone) and `reports-figures`, which this change fixed; the seven slow files then pass (26 files, 208 tests). No earlier test, answer key or store-call budget was edited.
- **Role lens.** The six briefing read doors carry `x-srih-role-lens` with a reason. **For the owner to confirm:** `generateBriefing`, `exportBriefing` and `listBriefingIssues` are `not-a-list`; `actOnAiLine`, `markBriefingReviewed` and `listBriefingMeetings` are `no-six-type-records`. F-015's lens is not applied to a pack (it has its own roles filter).
- **Reminder job.** `commitment-served` passes; its run was active only because the system held F-030's rows. No F-030 job changed.
- **Secret scan.** The made-up event id in `briefing-meetings.test.ts` is `test-event-not-real`. gitleaks not run here.
- **First load:** 178,067 bytes gzip against 180,000 (1,933 left; limit not raised).
- **`local-pack.test.ts` still fails: Needs input.** The four calendar events are 3 to 5 days after T (spec FR-030 / US2-s3) but the F-048 pack schema allows no `dateOffsetDays` above 0; the workaround (offset 0 plus start minutes) breaks F-017's calendar seed schema (maximum 1439), so it was reverted. Owner to choose: (a) raise the pack schema maximum (recommended), (b) change the spec to T or earlier, (c) widen F-017's `startOffsetMinutes`. See `implementation-notes.md` ruling 1.
- **`record-store-interactions.test.ts`:** its seed reader no longer lists the briefing rows; two `applyChangeSet` fault cases still time out at 30 s (as in round 2, cause not found, not compared with the base).
- **T-AI-02 gap:** the alert path (SYS-011) for a line citing a hidden record is tested at **unit level only**; no route test proves it end to end.
- **Housekeeping:** `test-results/` is at its committed state; the `briefing-history-causes.test.ts` comments are corrected; `tests/fixtures/briefing-web/replies.json` restored after the run.
- **Other features' files changed this round (owners to accept at merge):** `mocks/record-store/server.ts` (F-005/F-020), `tests/helpers/started-system.ts` (shared helper), `scripts/local-system/system-definition.ts`, `scripts/start-local.ts`.
- **Not run:** full `npm test`, `npm run test:e2e`, browser smoke set (coordinator gate suite); gitleaks, Spectral.
- **Carried (unchanged):** DEC-F030-19 caps; OI-F030-AI-WORDS (reload loses AI words in confirm, edit, remove and review replies; contract unchanged); AI suites written without recorded failing runs (mutation check instead).

# Round 2 (kept for history)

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
