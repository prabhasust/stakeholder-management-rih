# Independent review: pr gate

Pass: 2

Blocking findings: 0

Reviewed against E06 and `tasks.md`. Relied on the G4 approval record (G4 stale by `tasks.md` is expected here). The pass-1 review was written when only T001 to T007, T035 and T039 were built; the branch has moved on, so each pass-1 finding is re-checked below.

## Earlier findings (pass 1)
- Tasks open (about 30): **fixed.** `tasks.md` has no open `- [ ]` box now; T019 and T038 were the last two and are ticked in the working tree (uncommitted).
- No connectors, mocks or gateways: **fixed.** `connectors/data-warehouse`, `connectors/reference-database`, `connectors/reporting-tool`, the three mocks under `mocks/`, `services/bff/src/exports/warehouse-load-gateway.ts` and `report-push-gateway.ts` exist (Observed by listing).
- Seeds below the specified count (T008): **fixed on the evidence I ran.** `tests/unit/wider-backend-seeds.test.ts` and `tests/unit/wider-answer-key.test.ts` pass. I did not count the 60 projects and 240 sites by hand; I rely on that test, which counts through the answer-key helper.
- No tests: **fixed.** Test files exist for the warehouse load, connector, mapping, row rules, reference read, report push and mocks.

## First item: files the person must know about
- G3 stale is expected for plan documents the tasks or the coordinator told the implementer to update: `plan.md` (CR-F042-04) and, per ruling 1, `contracts/data-warehouse.openapi.yaml` and `contracts/reporting-tool.openapi.yaml`. The person re-approves G3 at this gate.
- G4 stale: `tasks.md` is changed (ticks only in the working diff; I saw no other change).
- Cross-feature schema edits allowed by `review/coordinator-g10-decision.md`: F-006, F-009 and F-048 contracts (one-line changes). Owners accept at merge.
- Pack bump (packVersion 2.32.0, GEN-035, GEN-009-R25) touches many earlier answer keys and seeds under `data/synthetic/`. Not renumbered, by ruling 6.
- The round-2 changes are uncommitted in the working tree: `data/synthetic/answer-key/*`, `wider-answer-key.ts`, three test files, `G5-pack.md`, `implementation-notes.md`, `plan.md`, `tasks.md`. They need committing, one task per commit (ruling 5).

## Blocking
None.

## Worth fixing
- Ruling 2 is applied consistently: `wider-answer-key.ts` drops the engager override, so own-G has no export right; `T-EXP-02` and `T-RP-09` are real tests (the `it.skip` is gone); `wider-answer-key.test.ts` expects `not-loaded` and 0 rows. In `wider-backends-export-logging.test.ts` the own-G test accepts either `success` or a `not_allowed`/`not_found` failure. It is looser than it should be: pin the one outcome the hub gives, so a change from refusal to an empty load fails the test. Stale comment lines above that test still say the case is "held as a named skip"; delete them.
- The same test only checks the mock request count when the answer is a failure. Assert the count in both branches.
- Confirm the G5 pack lists CR-F042-04, OI-F042-EXPORT and OI-F042-ESCALATEDTO and the A6 status block with each check Observed or `not run` (ruling 5). I did not re-read the whole pack.
- Spectral, gitleaks and the full `npm test` are `not run` by decision (rulings 4); the coordinator runs the gate suite at G5.

## Checked and found sound
- Observed this pass: `npm run type-check` and `npm run lint` finished with no errors. `npx vitest run` on `report-push`, `wider-backends-export-logging`, `wider-answer-key`, `wider-backend-seeds` and `warehouse-load`: 5 files, 62 tests passed. Build, scan, residency, graph-scopes and the smoke set: not run by me.
- The contract edits match the written decision (enum to pattern, commitment status enum, nullable `escalatedOn`) and appear under CR-F042-04 in `plan.md`. No other contract change seen in the diff I read.
- `escalatedTo` is left undecided, as ruling 3 says.
- Real catalogue stays blocked (`OI-01`): tests assert `not_allowed` with 0 mock requests. No connector set to live. No secrets or real data seen in the diffs I read.
- Protected files: no run change to `AGENTS.md`, `CLAUDE.md`, `.github/**`, `.claude/**`, the constitution or the baseline in what I looked at.
- Tests count cases through the answer-key helper and fail on 0 (`expectRanAtLeastOne`), so they would fail if the behaviour or the seed were missing.

Verdict: Ready for human decision. 0 blocking.
