Needs input

# G5 pack — F-030 One-click Briefing Pack — prepared by the implementer for human review

Prepared 2026-12-16 (implement run of 2026-12-15). **This run is partial.** Do not approve G5 as a finished feature.

## How to read this change

Read `specs/030-one-click-briefing-pack/implementation-notes.md` first: "How to read this change", then "Progress" (newest first), "Decisions taken by default" and "Blocked tasks". The code is in `services/bff/src/briefings/` (doors, seal, pack builders), `services/bff/src/reports/pdf/` (PDF writer), `services/bff/src/api/problem.ts` and `server.ts` (six problem kinds, the briefing routes, a file reply), `mocks/ring-fence-probe/door-registry.ts` (three probe doors) and the tests named in the notes. Nothing was committed.

## 1. Task status (`tasks.md`)

- **Ticked:** T002 to T014, T022, T024, T025, T028, T029.
- **Built, not ticked (part of the listed tests not written):** T021 and T023 (review and export). Missing: a user's scope moved after generate (`lines-dropped-access`), a quoted position retired after review (`position-changed`), one read entry per request for restricted records (T-ACC-01), the answer-key sweep over every allowed export, a direct 403 test of the seeded Approver on review and export, and the `pdf_characters_replaced` diagnostic.
- **T001 not ticked on purpose:** base `npm test` is not green (see notes).
- **Not started:** T015 to T017 (AST-14 and `proposeBriefingLines`), T026 and T027 (meetings), T030 to T033 (web pages and shared components), T034 to T040. T035 and T038 have drafts (`sandbox-handoff.md`, `run-book.md`), not ticked. T036, T037, T039 and T040 are not done.
- **Blocked:** T018 to T020 (DEC-F030-03).

## 2. Checks run in this session

| Check | Result |
|---|---|
| `npm run build` | ✔ Observed |
| `npm run lint` | ✔ Observed |
| `npm run type-check` | ✔ Observed (after the last edit) |
| security scan | not run: no scan command is set in `AGENTS.md` (placeholder) |
| `check_residency.py` | ✔ Observed: 0 region problems, 12 unrecorded locations (warnings) |
| `check_graph_scopes.py` | ✔ Observed: 0 problems |
| `npx vitest run --changed main` | **not completed**: stopped at the 50-minute background limit with no result. Not restarted. |
| Targeted runs | ✔ Observed: briefing review, export, limits, mode, interim, `briefing-export` security, surfaces, PDF unit, field-mode, problem-kind unit tests (all passed in their last runs); `tests/system/access-probe-records.test.ts` (the probe over a started system, 352 s) passed |
| `tests/contract/briefing-served.test.ts` | ✘ 1 failing: the meetings route answers 501 until T027 |
| Browser specs, smoke set, full `npm test`, `npm run test:e2e` | not run (no pages built; the full runs are for the G5-pack round and did not fit) |
| `npm run probe` bare | `result=incomplete`, as on the base (no plan file); the started-system probe test above is the evidence |

## 3. Things a person must decide or do

1. Whether F-006's shared Problem list should list the six new kinds (this feature checks them against its own contract instead).
2. Keep or restore 15 drifted `apps/web/src/**/*-types.ts` files (`git checkout -- apps/web/src` keeps the new `briefings/` folder).
3. Write the two human-owned review records (GEN-034 and GEN-009-R24); commit `27e09ebe` seeded them, so check them.
4. Test-order breaks to weigh: the PDF writer, the AI-setting gate and the ring-fence surfaces were written before their tests, so those tests were not seen failing. Noted in each Progress line.
5. Run `spectral lint` and `gitleaks` (not installed here), and the sandbox checks in `sandbox-handoff.md`.
6. Decide whether to run the next implement round for T015 to T017, T026/T027, T030 to T033, the missing T021 tests, and T034 to T040.

## 4. Sources used

| Path | Version | Hash |
|---|---|---|
| `specs/030-one-click-briefing-pack/tasks.md` | as edited (ticks only) | not computed |
| `specs/030-one-click-briefing-pack/contracts/briefing-bff.openapi.yaml` | unchanged | not computed |
