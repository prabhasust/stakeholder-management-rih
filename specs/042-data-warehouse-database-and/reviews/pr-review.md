# Independent review: pr gate

Pass: 1

Blocking findings: 4

Reviewed against E06 and the tasks of `tasks.md`. Gates before pr: G4 relied on its approval record (stale-by-`tasks.md` is expected here and is listed for the person). I did not run the build, lint, type check, scan or tests in this pass: the findings below come from reading the diff and the output, so they are **Observed** (files and counts) not run results.

## First item: files the person must know about
- G3 plan documents, `tasks.md` and `implementation-notes.md` changed on the branch; expected stale G3/G4 per the pr-gate rules. The person re-approves them at this gate.
- Cross-feature edits allowed by the coordinator decision (`review/coordinator-g10-decision.md`): `specs/006-access-model/contracts/access-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/directory-change-records.schema.json` (`packVersion` const), and `specs/048-local-data-pack-at/contracts/local-pack.schema.json` (`reference-row` kind). Owners accept at merge.
- Many earlier-feature answer keys, generation logs and seeds under `data/synthetic/` changed with the pack bump (T035).

## Blocking
- `specs/042-data-warehouse-database-and/tasks.md` (lines 77 to 126 and on): only T001 to T007, T035 and T039 are ticked. T008 to T034 and T036 to T038 are open, about 30 tasks. The branch holds the setup, the pack bump and the T007 tests, and not the feature. Approving it would approve a feature that is not built. Fix: build the open tasks in order, test first, then return to this gate. (The coordinator decision already says the rework round builds them.)
- `connectors/`, `mocks/`, `services/bff/src/exports/` (Observed by listing): there is no `connectors/data-warehouse`, `connectors/reference-database`, `connectors/reporting-tool`, no `mocks/data-warehouse`, `mocks/reference-database`, `mocks/reporting-tool`, no `warehouse-load-gateway.ts`, no `reference-data` gateway or route, and no report push. FR-001 to FR-013, FR-023 to FR-025 and the CON-24, CON-25 and CON-26 specifications have no code. Fix: T011 to T034.
- `data/synthetic/reference-rows.ts` and `data/synthetic/seeds/sys-016.json`, `sys-025.json`, `sys-026.json`: T008 asks for 60 projects and 240 sites (with at least 15 Retail-facing only, 15 Sensitive, 10 retired, plus fault fixtures and plants). `reference-rows.ts` is 103 lines, and the three seeds differ from the base only by the `packVersion` bump. `sys-025.json` holds exactly two records, both `FAULT-SYS-025-*` fixtures, and no reference row. The count in the specification is not met (2 against 300 for the database seed). T008 is correctly unticked, and the work is partial. Fix: finish T008, generate and count the output against the 60/240 and class minimums, and compare generation ids with T035's review records as the task says.
- `tests/` (Observed): no test file exists for the warehouse, reference or report push (`tests/integration/warehouse-*`, `reference-read*`, `report-push*`, `database-mock*` are absent), and T009 (T-KEY-01 to 03) is not written. No requirement beyond the seed and pack groundwork has a failing-then-passing test. Fix: T009, T011, T013, T015, T017 and the rest, test first.

## Worth fixing
- `tests/unit/wider-backend-seeds.test.ts`, `tests/helpers/answer-key-cases.ts`: T007 and T039 are ticked, but their tests can only be judged once T008 output exists. Check after T008 that they fail on a zero count and on a seed with the 60/240 missing.
- Earlier-feature changes (`tests/integration/activity-pack.test.ts`, `tests/unit/capture-pack.test.ts`, `tests/integration/mock-seed-loader.test.ts`, `tests/unit/connector-readiness.test.ts`, `tests/unit/access-exports.test.ts`): the G5 pack must list each, with the reason, as the coordinator decision requires. The own-G commitment (109 to 110) is not yet seeded, so the expectations for it are not yet known.
- `governance/stops/2026-12-18-F-042-*.md` are stop notes left by earlier runs; they are history and not a finding.
- No G5 pack and no "How to read this change" note exist yet (E06 check 7). They follow the build.

## Checked and found sound
- Protected files: no change to `AGENTS.md`, `CLAUDE.md`, `.github/**`, `.claude/**`, the constitution or the baseline (Observed in the file list). The `governance/approvals/**` and `governance/stops/**` files on the branch are driver and coordinator records.
- The `packVersion` bump is limited to one line in each of the three named schemas, as the decision allows.
- No connector set to `live` and no real data seen in the files I opened (`reference-rows.ts` is the only content file; only the first lines were read).
- Not checked: build, lint, type check, scan, and the test run (`npx vitest run --changed`, smoke set). They were not run in this pass, so they are `not run`, not passing.

Verdict: Not ready, 4 blocking. The build must continue from T008.
