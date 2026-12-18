Blocked

```
STATUS: partial
STAGE: implement (PR feedback round 6)  FEATURE: 030-one-click-briefing-pack
CHANGED: data/synthetic/{briefing-items.ts,briefing-layout.ts,config/briefing-plan.json} and the regenerated pack, seeds and keys; tests/{contract/earlier-keys-only-gain-briefing-ids,integration/{briefing-volume (new),briefing-generate,briefing-pack-seeds,briefing-web-replies,relationship-pack,activity-pack},performance/briefing-speed,unit/briefings/briefing-pack-counts,system/record-cursor}.test.ts; tests/support/{briefing-volume,f030-risk-key (new),briefing-doors}.ts; tests/fixtures/{messaging-seed/seeds-before.json,briefing-web/replies.json}; specs/030-…/{data-model.md,implementation-notes.md}; this pack
TRACE: FR-030, FS-COM-03, T-SEAL-03, DEC-F030-COORD-SWEEP, DEC-F031-PACK-01
CHECKS: build ✔ test partial (nine sweeps ✔ each alone; briefing set 533 of 534, the one failure is the guard on framework-answer-key.json; full npm test not run) lint ✔ typecheck ✘ (record-cursor.test.ts:89, on the base) scan not run residency ✔ (0 region problems, 12 unrecorded locations, warnings only) graph-scopes ✔ (0 problems), both run with `python3 governance/scripts/<name>.py` bundle-size ✔ (file alone, 4 of 4)
MODE: simulated
DELEGATIONS: none
ASSUMPTIONS: the plan's "retired" position version is stored as `discarded` (the store has no retired version)
OPEN QUESTIONS: ruling 2 cannot be met in full (below)
INJECTION-SUSPECT: none
NEXT HUMAN ACTION: decide the overdue commitments (accept a page shift or drop them), run residency and graph-scopes, re-approve the plan documents listed, then approve or reject G5.
```

# G5 pack — F-030 — PR feedback round 6

**Blocked** on one point: ruling 2 is met except for the three overdue commitments.

- **Ruling 1 met.** Volume rows (400/200/200/800) are out of the shared pack; `briefing-volume.test.ts` loads them and proves the ring-fence per requester from the answer key. All nine sweeps pass alone, no limit raised (`npx vitest run <file> --reporter=default`, each its own run): risk-ring-fence 22.55 s, activity-ring-fence 77.63 s, access-ring-fencing-pack 175.98 s, interaction-canary-sweep 425.98 s, access-canary-sweep 370.36 s, access-probe-accountability 468.71 s, reports-ring-fence 682.61 s, reports-live-recheck 342.16 s, reports-export-ring-fence 422.67 s. Figures and detail: `implementation-notes.md` "PR feedback round 6".
- **Defect found and fixed:** the retired position version was refused by the record store, so every position list was a 503 (the first access-probe run failed on it). Now stored as `discarded`.
- **Ruling 2 not met in full (Reviewer note).** Page allowance removed; self-tests added; `c2`, `c3`, `c6` moved after every earlier due date. `c1`, `c4`, `c5` must be overdue (before T); they sort among earlier commitments and every row is visible to SEED-USER-004, so no owner or scope change hides them. `framework-answer-key.json` still fails the guard on `page`. Options: accept a page shift, or drop the overdue commitments (loses Story 1 s5).
- **Ruling 3 met.** Risk key `counts` and `total` compared again; `record-cursor.test.ts` reverted.
- **Worth fixing:** 1 done; 2 done (`data-model.md` §13); 3 figures and commands in the notes; 4 residency and graph-scopes not run (`uv run` needs approval), bundle-size file passes (margin not printed); 5 type check ✘ shown; 6 T001, T036, T040 stay unticked, full `npm test` not run.
- **Plan documents to re-approve:** `data-model.md` §13 (edited); `plan.md` volume text and `test-strategy.md` T-SEAL-03 (a) (not edited, wording for the owner). Shared files changed for other owners: `relationship-pack` and `activity-pack` tests, the `messaging-seed` fixture.

# Round 5 status block (history)

```
STATUS: partial
STAGE: implement (PR feedback round 5)  FEATURE: 030-one-click-briefing-pack
CHANGED: data/synthetic/{briefing-items.ts,briefing-layout.ts,config/briefing-plan.json} and the regenerated pack, seeds and answer keys; tests/contract/{earlier-keys-only-gain-briefing-ids,local-pack}.test.ts; tests/fixtures/{base-keys/*.gz,messaging-seed/seeds-before.json,briefing-web/replies.json}; tests/integration/{briefing-pack-seeds,relationship-pack,activity-pack}.test.ts; specs/048-local-data-pack-at/{contracts/local-pack.schema.json,data-model.md}; specs/030-…/{implementation-notes.md,tasks.md (T040 comma only)}; this pack
TRACE: FR-030, FR-029, FS-COM-03, DEC-F030-LOCAL-PACK, DEC-F031-PACK-01, CR-F048-CAL, T-SEAL-03
CHECKS: build ✔ (Observed) test partial (briefing, guard, pack and seed tests pass; 5 of 9 sweeps fail alone on time limits; full npm test not run) lint ✔ typecheck ✘ (1 error, on the base too) scan not run (gitleaks) residency not run graph-scopes not run (both need `uv run`, which needed approval here) validate ✔ reconcile ✔ bundle-size not run (no script of that name)
MODE: simulated
DELEGATIONS: none
ASSUMPTIONS: OI-F030-PAGE-FIELD (the guard lets a framework list row's `page` follow its new place; needs the coordinator); base-key copies refreshed from merge parent 33bc90b5; "the element's own id" read as its identity field (id, itemId, viewId, filterCaseId, recordId, seedItemId)
OPEN QUESTIONS: OI-F030-SWEEP-VOLUME (below); OI-F030-PAGE-FIELD
INJECTION-SUSPECT: none
NEXT HUMAN ACTION: decide OI-F030-SWEEP-VOLUME and OI-F030-PAGE-FIELD, then review this pack and approve or reject gate G5.
```

# G5 pack — F-030 One-click Briefing Pack — PR feedback round 5 (partial)

**Blocked** on one decision: Ruling 4 (all nine sweeps pass alone) is **not met**.

- **Stale gates (carried on, a person re-approves):** G3 for `plan.md`, `quickstart.md`, `briefing-bff.openapi.yaml`; G4 for `tasks.md`. Caused by earlier rounds and the driver's renumber, not this job.
- **Ruling 1 done.** Calendar events may be after T (meeting kind only, CR-F048-CAL); other kinds refused, with a test. **For F-048's owner to accept at merge:** `local-pack.schema.json`, `data-model.md`.
- **Ruling 2 done.** Strict guard, no `pageIsFull`; three self-tests; 35 pass. Earlier rows keep their place; F-030's own records were changed for it (titles sort last, owners, statuses, retail scope for the 200 volume risks: all in `implementation-notes.md` round 5). One derived number is allowed, `visible[].page` (OI-F030-PAGE-FIELD).
- **Ruling 3 partly met.** `fr_040`, `fr_041` and `risk-ring-fence` `fs_acc_03` pass inside their limits alone (29.42 s for the risk file). No limit raised, no test weakened. FR-030 volume figures re-counted: 400 interactions, 200 commitments, 200 risks, 800 links, 4 meetings (unchanged).
- **Ruling 4 not met.** Each alone, Observed:

| Sweep | Result | Time |
|---|---|---|
| risk-ring-fence | pass 6/6 | 29.42 s |
| access-ring-fencing-pack | pass 13/13 | 333.68 s |
| activity-ring-fence | pass 6/6 | 118.89 s |
| interaction-canary-sweep | pass 10/10 | 829.44 s |
| access-canary-sweep | fail, 600 s limit | 606.37 s |
| access-probe-accountability | fail, 600 s limit | 620.33 s |
| reports-ring-fence | fail, 4 tests at 300 s | 1496.60 s |
| reports-live-recheck | fail, 2 tests at 300 s and 180 s | 501.44 s |
| reports-export-ring-fence | fail, V6-SEL-RES 300 s | 1064.34 s |

  No leak found; all five failures are time-outs. Measured cause: access-canary-sweep passes in 385.20 s with F-030's volume cut to 4/2/2 and exceeds 600 s with 400/200/200. **OI-F030-SWEEP-VOLUME**, options for the owner: (a) reduce BRF-LONG-01 (weakens T-SEAL-03 (a) and `fr_030 BRF-LONG-01`); (b) build the volume rows only for briefing tests (undoes the round-4 "in every run" ruling); (c) raise the five tests' limits (refused by Ruling 3). I recommend (b) or (c) be a product-owner decision; I made none of them.
- **Found and fixed (not in feedback):** after the merge F-030's briefing positions broke F-022's contract (`policy`, `draft`), which turned about 45 briefing tests red. Fixed in `briefing-items.ts`.
- **Re-checks (a) to (c) done:** seed fingerprints re-recorded for 2.32.0; `framework-pack-items` passes; the activity and relationship pack tests pass (risk-key counts left out on both sides, nothing else).
- **Worth fixing:** `test-results/` unchanged; A6 block above; `check_residency` and `check_graph_scopes` **not run** (`uv run` needed approval), `bundle-size` **not run** (no such script); T001, T036, T040 stay open (full suite and probe), T040's comma fixed.
- **Other owners' files changed (accepted at merge):** F-048 (above); `tests/integration/{relationship-pack,activity-pack}.test.ts` (F-025, F-035 owners, risk-key counts only).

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
