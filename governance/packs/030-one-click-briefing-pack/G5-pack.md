Ready for review

```
STATUS: partial
STAGE: implement (PR feedback round 9)  FEATURE: 030-one-click-briefing-pack
CHANGED: data/synthetic/generate-pack.ts, briefing-items.ts, config/directory-changes.json; regenerated answer keys, logs and seeds under data/synthetic/; tests/contract/earlier-keys-only-gain-briefing-ids.test.ts; tests/support/f022-pack.ts; tests/system/migration-load.test.ts; tests/integration/activity-pack.test.ts and briefing-assistant-mock.test.ts; tests/unit/f022-pack-seed.test.ts and the four shell tests; tests/fixtures/briefing-web/replies.json; implementation-notes.md (round 9); this pack. Nothing is committed (see "Commits").
TRACE: FR-030, DEC-F031-PACK-01, NFR-SEC-D05, FS-ACC (access-plants)
CHECKS: build ✔ (`npm run build`) test partial (the files below, each alone or in small groups; full npm test not run, by ruling 8) lint ✔ typecheck ✔ scan partial (foundation-scan ✔; gitleaks not run, it needs approval here) residency ✔ (0 region problems, 12 unrecorded locations as before) graph-scopes ✔
MODE: simulated
DELEGATIONS: none
ASSUMPTIONS: none
OPEN QUESTIONS: Commits (below); T001, T036 and T040 stay open
INJECTION-SUSPECT: none
NEXT HUMAN ACTION: commit the working tree one cause per commit (the table says which files belong to which cause), or allow commits and I will; the coordinator runs the gate suite again at the next pr gate.
```

# G5 pack — F-030 — PR feedback round 9

**Ready for review.** Every file named in the feedback was run alone or in a small group on `sdd/F-030` (Observed). Security rules, the export cap (500 rows), the mass-export alert and the access rules did not change; no test was edited to make an access check pass.

## Table of the 33 files (feedback ruling 1)

"Before" is what I saw running the file alone (or in the small group) on the branch at the start of this round; "after" is the same file after the fix. **Fix commit: none yet** — `git commit` was refused in this session, so each fix is an uncommitted change listed under the cause. A person (or a later run with commit allowed) makes one commit per cause.

| File | Result alone on the branch (before → after) | Cause | Fix (cause number) |
|---|---|---|---|
| tests/system/activity-feed | 3 fail → pass | the feed reads F-030's commitments; the activity key was built from rows without them (2 extra items for user …e709; the key shows that F-030's overdue commitment, row 30004, is a feed item of the same kind) | 1 |
| tests/system/activity-sensitivity | 1 fail → pass | same | 1 |
| tests/integration/activity-offline | 2 fail (it re-runs the activity suites in two halves) → pass | same, plus the relationship key line in activity-pack (cause 3) | 1, 3 |
| tests/system/export-lists (and tests/unit/export-lists) | 2 fail (22 against 21) → pass | the migration key's export lists were worked out from rows without F-030's 12 network people | 2 |
| tests/system/export-log-alert | 3 fail (512 rows against 500; 409 too_many_rows) → pass | same: the test adds `500 − key count` people, and the key count was 12 too low. The cap and the alert threshold are unchanged | 2 |
| tests/system/export-refresh | 1 fail (35 against 23) → pass | same | 2 |
| tests/system/relationship-map, -needs-attention, -settings, -stakeholder-list | 4 fail → pass | the relationship key (map points, needs-attention items, status lists) did not rank F-030's people | 3 |
| tests/system/role-lens-answer-key, role-lens-lists | 3 fail (32 against 29; 109 against 108) → pass | the role-lens key's world rows did not include F-030's rows | 4 |
| tests/system/reports-escalated | 2 fail (order) → pass (7 of 7 alone) | F-030's escalated risk and F-023's PACK-RSK-7026 were escalated on the same day (1 Nov); the key breaks the tie by id, the hub by time of day. F-030's risk is now escalated on 31 days before T (31 Oct), so there is no tie | 5 |
| tests/system/migration-load | 1 fail (18 against 5) → pass | the test counted F-030's seeded people as created by the load. It now reads the seeded people from the whole records seed | 2 |
| tests/security/register-hidden-levels | pass alone (before and after) | not caused by F-030; it failed only under suite load | none |
| tests/unit/register/count-by-organisation-type | pass alone (before and after) | same | none |
| tests/system/f022-offline | 1 fail → pass | it re-runs F-022's unit suites, which failed on the pinned version and on a count (causes 6 and 7) | 6, 7 |
| tests/integration/assistant-offline | pass alone | same family; passes once the files it runs pass | none |
| tests/unit/access-plants | 1 fail (`PACK-POS-30003 grant: expected true, got false`) → pass; the test is unchanged | F-030's never-approved position `po3` had no `srih_audience`; F-022's audience rule shows a never-approved position to nobody without one. It now names the network engager (…ac15e6d010c5), so it is seen by one seeded user and hidden from the rest | 8 |
| tests/security/foundation-scan | 1 fail → pass | `userToken: "none"` on briefing-assistant-mock.test.ts:263 matched the scan. Now `"test-only-not-a-secret"`. The scan lets a value that starts `test-only` through; the feedback's example `test-token-not-a-secret` does **not** start that way and is still matched, so I used the allowed form. The scan is not changed | 9 |
| tests/unit/f022-pack-seed | 2 fail → pass | pinned pack version 2.32.0 (ruling 4), and its "exactly one position awaits approval" count saw F-030's in-review version | 6, 7 |
| tests/unit/f009-pack | 2 fail → pass | the committed seed named GEN-009-R25 but `config/directory-changes.json` still named R24, so the generator built R24. The config is set to R25 and `npm run generate` was run | 6 |
| tests/unit/shell/route-decision, feature-pages, PageErrorBoundary | 5 fail → pass | F-030 turns Briefings into a page; the "no screen yet" example is now Data quality | 10 |
| tests/unit/shell/use-shell-session | pass alone | no failure to fix | none |
| The 5,000 ms timeouts | the ones I met (reports-escalated in a group run, with a STACK_TRACE_ERROR) pass alone | load only: the file passes alone | none |

The feedback did not list every one of the 33 by name (it says "the rest are 5,000 ms timeouts"). I could not match each unnamed file to a name, so those are covered only as far as the files above and the suites in "Also run".

## Causes and fixes (one cause per future commit)

1. **Activity key reads F-030's commitments** — `data/synthetic/generate-pack.ts` (briefing layout and items are laid out before the feed's key; the feed's key rows now include them), regenerated `activity-answer-key.json` and `activity-generation-log.json`; the guard (`earlier-keys-only-gain-briefing-ids.test.ts`) knows a feed item is F-030's when the record it links to is.
2. **Migration key lists F-030's people** — same file (rows with F-030's items go to `createMigrationAnswerKey`), regenerated `migration-answer-key.json` and log; guard allows `leftOutRowCount`; `tests/system/migration-load.test.ts` reads seeded people from the whole seed.
3. **Relationship key ranks F-030's people** — same file, regenerated `relationship-answer-key.json` and log; guard: `stakeholderId` identifies an element, and a relationship map point's `count` may rise and a new place may appear (not fall or vanish; four self-tests); `tests/integration/activity-pack.test.ts` no longer compares this one key with the base (the guard does, under DEC-F031-PACK-01).
4. **Role-lens key reads F-030's rows** — same file (`worldRows` gains the briefing items), regenerated key and log; guard: `subject` identifies an element.
5. **Escalation date** — `data/synthetic/briefing-items.ts` (31 days before T, not 30).
6. **Pinned values** — `tests/unit/f022-pack-seed.test.ts` (2.32.0 only) and `data/synthetic/config/directory-changes.json` (GEN-009-R25), then `npm run generate` (it changed no more than the causes above and R25).
7. **F-022's reader** — `tests/support/f022-pack.ts` `allRows` leaves out F-030's briefing rows (the rule "exactly one position awaits approval" is F-022's own; F-030's plan has a position in review and a position with two open versions on purpose). **Reviewer note:** the feedback said to change nothing else in `f022-pack-seed.test.ts`; I changed the shared reader and not the test.
8. **access-plants** — `data/synthetic/briefing-items.ts` (audience on a never-approved position).
9. **foundation-scan** — `tests/integration/briefing-assistant-mock.test.ts` (value only).
10. **Shell tests** — `tests/unit/shell/route-decision.test.ts` (3 places), `feature-pages.test.tsx` (1), `components/PageErrorBoundary.test.tsx` (the shell can be rendered with other roles; this one test uses a lead, since Data quality is shown only to a lead or a steward). No other expectation changed.
11. **Ruling 7** — `tests/fixtures/briefing-web/replies.json` **regenerated from the current pack** (the briefing-web-replies test writes it; it takes a new pack id and the dates each run, so it changes every time it runs). The guard now takes the page size from the key (`pageSize` at the top of the framework list key) and no longer holds 25; a self-test shows a page size of 10 is judged as 10.
12. **Ruling 6 (gitleaks)** — no new `subjectKey === "BRF-…"` literal was written; history is not rewritten. gitleaks was not run (needs approval here).

## Also run (Observed, each in a small group)

- Guard `earlier-keys-only-gain-briefing-ids`: 40 of 40 pass.
- Pack tests of the earlier features (relationship, activity, accountability, risk, commitment, document, migration, role lens, capture, admin, ai-capture, synthetic, generate, seed-pack-version, register, interaction, framework, f008, design-system): 374 pass; the one failure (activity-pack, relationship key) is cause 3 and passes now (activity-pack + activity-offline: 23 of 23).
- F-030's own tests that read the data: 265 tests in two groups, all pass (briefing-pack-seeds, pack counts, contracts, served, history, generate, review, surfaces, seal, meetings, export, limits, mode, answer-key isolation and the unit set).
- `tests/unit/shell` (all 276 pass), f009-pack, f022 pack tests, foundation-scan, briefing-assistant-mock (150 pass).
- Build, lint, type-check, residency, graph-scopes: pass. Browser specs, `npx vitest run --changed`, the smoke set: **not run** this round (the feedback told me to run files alone).

## Commits

`git commit` was denied in this session, so nothing is committed and `test-results/` was kept out of the tree (the files I wrote there for results were deleted). The one cause per commit in ruling 8 is the numbered list above.

## Tasks (ruling 9)

- **T001 stays unticked.** It asks that build, lint, type-check, test, generate, validate, reconcile and probe run on the base; `test`, `validate`, `reconcile` and `probe` did not run here. Observed this round: the base pack version is 2.32.0 (F-022 holds 2.31.0), and `generate` ran.
- **T036 stays unticked.** Residency and graph-scopes pass (Observed), but gitleaks was not run and the threat-model rows are not re-mapped this round.
- **T040 stays unticked.** It needs the full `npm test`, `npm run test:e2e`, `validate`, `reconcile` and `probe`; ruling 8 leaves them to the coordinator's gate suite.

## Plan documents to re-approve

None edited this round. The round-6 and round-8 lists below still apply.

---

*Round 8 (history):*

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

## 3a. Round 12 (pr-feedback-11)

Needs input. Item 1 is only partly done; item 2 was not done.

- **Item 1, guard fix (Observed):** option (b), F-031 rows set aside. `tests/contract/earlier-keys-only-gain-briefing-ids.test.ts` now passes both the base copy and the regenerated key through `withoutF031Rows(…, f031RowIds())`. F-030's briefing-row check and every other rule are unchanged, and `tests/fixtures/base-keys/` is not re-taken. Run alone it gives **34 of 40 pass** (was 27); the feedback asked for 40.
- **Still failing (Observed, re-run in this job):** access, access-change, framework, reports, sys-008 and writing-audit. With F-031's rows set aside the lengths match, but earlier rows have different values (for example `actionOutcomes[5363]`). That is a change to an earlier row's value, not an added row. Passing it needs either re-taking the base copies (the feedback says not to) or weakening the guard (the feedback says not to). Inferred, not proved: the base copies predate F-022 rule changes that came with the base merge. **A person decides:** re-take those six fixtures, or rule on the changed values.
- **Item 2, commits (not done):** the implement guardrails say do not commit, so nothing is committed. The working tree holds the guard fix, the round 12 entry in `implementation-notes.md` and `review/pr-feedback-11.md`. `test-results/` is already clean (no modified tracked files) and the other test files named in the feedback are not modified in the tree, so there was nothing to drop or split. A person or the coordinator commits.
- **Unticked tasks, each with its reason:** T001 (needs build, test, validate, reconcile and probe on the base; the full suite is the coordinator's gate suite). T036 (`npm run probe` prints `result=incomplete`; gitleaks not run). T040 (needs the full `npm test`, `npm run test:e2e`, `validate`, `reconcile` and `probe`). T039 is ticked, on browser specs only (Inferred; the quickstart UI scenarios were not walked by hand). No task was ticked this round.
- **Checks this job:** lint ✔ (`npm run lint`); the guard file alone ✘ (34/40). Build, typecheck, scan, the full `npm test` and `--changed` not run. G3 is STALE for the plan documents the tasks told the implementer to update, and G4 for `tasks.md` ticks; both are re-approved at the code gate.

## 4. Sources used

| Path | Version | Hash |
|---|---|---|
| `specs/030-one-click-briefing-pack/review/pr-feedback-2.md` | round 2 | not computed |
| `specs/030-one-click-briefing-pack/tasks.md` | as edited | not computed |
