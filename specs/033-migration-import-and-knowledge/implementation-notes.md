# Implementation notes — F-033

## How to read this change

**Final reading order (T106).** 95 of 107 tasks are ticked. Open: T047, T053, T055, T087, T097 to T100 (the screens have no route), T082 (held for F-020), T101 (security suite not fully green, see Round 22), T106 and T107 (closing). Read in this order:

1. `specs/033-migration-import-and-knowledge/sandbox-handoff.md` (what a person must run or decide) and the "Closing summary" at the end of this file.
2. Data and access: `packages/access-model/role-rights.ts` and `decide-action.ts` (new conditions), the four new record tables (`tests/contract/migration-record-tables.test.ts`), `tests/unit/migration-access-rules.test.ts`.
3. The BFF doors by area: `services/bff/src/{migration,onenote,knowledge,exports}/` (each folder's `routes.ts` is a table of its doors), then `services/bff/src/api/area-doors.ts` (the four-area switch).
4. The connectors: `connectors/shared/call-guard.ts` (limiter, breaker, retries, shared by both), then `connectors/onenote-notes/` and `connectors/excel-workbooks/` (each `SPEC.md` is a one-page guide), then the mocks in `mocks/onenote-notes/` and `mocks/excel-workbooks/`.
5. The screens: `apps/web/src/features/{migration,knowledge,capture,exports}/` (built and unit-tested, not routed).
6. Evidence: `tests/system/migration-*.test.ts`, `onenote-*.test.ts`, `knowledge-*.test.ts`, `export-*.test.ts`; `tests/contract/notes-workbooks-*.test.ts`; `tests/security/migration-probe.test.ts`; `docs/architecture/architecture.md` §21.8.

Older round notes follow.

Round 2 reached T001, T002, T004 and T011 of 107. Read in this order: `tests/contract/migration-contract-files.test.ts` (T001); the plan-document edits listed under "Plan documents updated"; `tests/unit/migration-access-rules.test.ts` then `packages/access-model/role-rights.ts` and `decide-action.ts` (T004, T011: the new conditions and `ONLY_CONDITION_ON`); then the earlier tests changed for part E. Nothing else is built. T003 is not ticked (no baseline test count).

Rounds 12 and 13 built the stage step. Read `services/bff/src/migration/stage.ts` (body check, CSV and workbook plans, change sets), then `migration-doors.ts` (the five built doors and the 501 placeholders), then `tests/system/migration-stage.test.ts` and `migration-access.test.ts`. The workbook source needs `workbooksFor` in `BackendAccessServices` (`me-access-route.ts`, wired in `scripts/simulated-access-services.ts`) and the mock's `placeTable` seam (`mocks/excel-workbooks/`).

Round 3 added T006, T007, T008, T012, T013, T014 and T015 (11 of 107 now ticked). Read, after the list above: `services/bff/src/api/area-doors.ts` (the switch check and the 501 answer shared by the four areas), then the four `routes.ts` files under `services/bff/src/{migration,onenote,knowledge,exports}/` (one table of doors each), then the small `server.ts` edits (search for `area-`), then `services/bff/src/migration/migration-settings.ts` (the two settings), then the tests: `tests/unit/migration-body-limits.test.ts`, `tests/system/migration-switches.test.ts`, `tests/unit/migration-settings.test.ts`, `tests/security/migration-surfaces.test.ts`. The edits to other features' shared guards are listed under "Plan documents and other files updated this round". **T005, T009 and T010 are blocked** (see "BLOCKED" below), and so is everything after Phase 2 that stores a batch, row, session or proposal.

## Contract parse

**Observed** 2026-12-10, `npm test -- tests/contract/migration-contract-files.test.ts`: 13 tests pass. The three OpenAPI files load through `loadOpenApiContract`; every `$ref` (including those into F-006, F-013 and F-014 files) resolves; the BFF file holds exactly the 24 operation ids; every object schema in the BFF file is closed; the three JSON schemas compile with Ajv 2020; the two ports/screens documents name only known operations. `tests/contract/record-door-conventions.test.ts` (F-013's convention test): 5 tests pass, 0 findings.

Contract fixes made: none. Spectral lint: not run (G5)

Test-design notes (the test, not the contract, was corrected on its first run):
- A map whose values are described by a schema (`rowData`, `proposedValues`, `editedValues`, `filters`) is closed; the first version of the test wrongly flagged them.
- The seed schemas use the annotation keyword `x-data-class`; the test registers it with Ajv strict mode.
- `readTable` and `writeListTable` in the ports document are port methods, not contract operations.

## Plan documents updated (T002)

`research.md` (R-13 workbook stage size), `contracts/notes-workbooks-ports.md` (`readTable` 400 mapping; a ports document, not an approved OpenAPI operation), `threat-model.md` (T-05 limits), `data-model.md` (§1.2 `MatchResult` and `ConflictLine`, §2.2 import result, §7 SC-007 key rule and F-014 note), `plan.md` (F-014 note, Q5 option A final). The G3 check will report STALE for these files only; a person re-approves them at G5. No contract OpenAPI file and no `spec.md` was changed.

## Pending contract changes (re-approve at G5)

No contract file was edited. The data model now follows the contract; the contract differences below are for a person to decide.

1. **`no-text-found`** is in plan-review's list, but the contract's `OneNoteImportResult.notImported[].reason` holds only `bad_data` and `too_large`. The data model now says a page with no text is created with the note "no text found" and counts in `created`. If the owner wants that page named in the result, the contract needs a new field or reason.
2. **Missing 403** (the four-area switches and the access rule of T008 answer 403 on every door): `listKnowledgeSessions`, `getKnowledgeSession`, `listSessionProposals`, `listExportableLists`.
3. **Missing 400**: `listMappingTemplates`, `getMigrationBatch`, `checkMigrationBatch`, `loadMigrationBatch`, `getReconciliationReport`, `signOffMigrationBatch`, `listOwnNotebooks`, `getKnowledgeSession`, `requestSessionProposals`, `listExportableLists`. Until the contract changes, the handlers return the contract's other declared errors and T008 tests only the doors that declare 403.

## Base values (T003, partly done; the task is not ticked)

**Observed** 2026-12-10:
- `packVersion` in `data/synthetic/config/pack.json`: **2.17.0**, so the next minor is **2.18.0**. T025 reads it again before changing it.
- `data/synthetic/seeds/` holds **25** files. `sys-005.json` holds one access plant (`PLANT-ACCESS-011`, notes page, `sensitive`, viewer `MOCK-TEST-PERSONA`) and fault fixtures `FAULT-SYS-005-DUPLICATE` and `FAULT-SYS-005-MALFORMED`. `sys-022.json` holds `PLANT-ACCESS-012` (workbook, class `sensitive`, viewer `MOCK-TEST-PERSONA`) and the same two fault fixtures for SYS-022. T024 replaces both plants.
- `data/synthetic/generated/seeded-hub-users.json`: **43** seeded hub users (`accountCounts.seeded`). Holding `data_steward`: **2** (personas `data-steward`, one per scope: network, retail-facing). Holding `se_lead`: **2**. Holding `engager`: **20** by persona `engager` plus others that carry the role (`retail-side-probe-user` 3, `gas-transition-lead`, `network-planning-engineer`, `new-starter`).
- Records-mock rules in use: `RS-01` to `RS-24` (grep over `mocks/`). The next free number is **RS-25** (not RS-21; RS-16 to RS-19 are persona rules, RS-21 to RS-24 are in other files).
- Ports in use: 3443 (records), 3447 (assistant mock), 3448 (SaaS product mock). **3449 and 3450** are free.
- `npm run build` exit 0 (`foundation: all placeholders build-accepted`).

**Not done:** `npm ci` was not run (`node_modules` is present and an install needs the network). The baseline `npm test` could not be completed: the one full run was stopped by the 10-minute background limit with no vitest summary (it also overlapped my first edits, so it would not have been a clean baseline). The baseline test count is therefore **not recorded**. Targeted runs are recorded under Progress. This matches the note from the first verify run above: the full suite does not finish inside the available run time.

## Decisions taken by default

- **ASSUMPTION (T011): which roles hold `session-participant`.** CR-F033-02 C says only "edit on `srih_sessionproposal` when the record fact `participant` equals the user" and names no role. Granted to `engager`, `relationship_owner` and `data_steward` (the roles that can be the interviewed participant or the steward holding the session). Most restrictive reading: a user who is not the participant is refused whatever the role (TS-24).
- **ASSUMPTION (T011): one condition is the only grant that counts on the migration and session tables.** `ONLY_CONDITION_ON` in `packages/access-model/role-rights.ts`. Without it the general `create`/`edit` grants of the other roles (`any`) would reach `srih_migrationbatch`, so the batch would not be the data steward's alone (FR-010). Fail closed.

## Earlier tests changed because CR-F033-02 part E narrows the engager export (T011)

Part E is not delegated and is for the security lead at the code gate (see tasks.md). It makes every engager export refused. Evidence from earlier features that encoded the old right was changed; none was deleted or skipped.

- `tests/unit/access-decide-action.test.ts`: the engager `export` cell is now a blank cell (refused record only).
- `data/synthetic/access-answer-key.ts`: the engager has no `export` grant; `npm run generate` rebuilt `data/synthetic/answer-key/access-answer-key.json` (the only generated file that changed).
- `tests/security/access-role-matrix.test.ts`: the refused-export case picks any refused business export row (the engager's was the only one with qualifier `colleague`).
- `tests/security/access-export-create-log.test.ts`: no real role can now be refused part of an export (no export right varies by row within one table), so the partial-export logging tests give the engager the earlier "own records" grant for their duration only and restore the real table after each test. They check the logging mechanism (`refusal=<receipt>`, fail closed), not the role table.
- `mocks/record-store/role-rights-copy.ts` judges `view` only and needed no change.

**For the security lead:** after part E there is no role-table path to a partial export. The logging code stays and stays tested; it is reachable again when F-027 adds the saved view.

## Progress

- T001 — 2026-12-10 — `npm test -- tests/contract/migration-contract-files.test.ts`: 13 passed.
- T002 — 2026-12-10 — `shasum -a 256 spec.md` starts `92cc668ae574`; `check_gate.py --feature F-033 --gate G3` STALE for the five plan documents above only; `--gate G2` passed; `check_traceability.py --feature F-033 --stage tasks` passed.

- T004 — 2026-12-10 — `npm test -- tests/unit/migration-access-rules.test.ts`: 14 of 78 failed as intended (see First failing run).
- T011 — 2026-12-10 — `npm test -- tests/unit/access tests/security/access tests/unit/migration-access-rules.test.ts` plus `tests/security/access-role-matrix.test.ts`, `access-decide-action.test.ts`: all pass except `access-mock-parity` "mock fields" (see below). `npm run type-check` and `npm run lint` pass.

## Test results not cleared (Observed 2026-12-10)

- `tests/security/access-mock-parity.test.ts` "both equal the answer key's visible flag and empty fields" fails on `mock fields` rows for users without the column profile. It concerns the mock's hidden-field copy, not grants. **Inferred** not caused by T011; I could not prove it (a clean-tree run needs `git stash`/`checkout`, which was refused). A person should run it on the base branch.
- `tests/system/start-command.test.ts` (seed of another pack version) and `tests/integration/identity-seed-review.test.ts` (2 cases) time out at 5,000 ms when run alone. They start processes; **Inferred** machine speed, not caused by this work. Not proven.
- The commitment-reminder, proxy-log, start-token, mock-boundary and supplied-list-leak files failed only while two runs overlapped and pass alone.
- The wider run of `tests/system tests/contract tests/integration` was stopped before finishing; no summary exists for it.

## First failing run

| Task | Test | Command | Failure seen |
|---|---|---|---|
| T001 | `tests/contract/migration-contract-files.test.ts` | `npm test -- tests/contract/migration-contract-files.test.ts` | First run: 3 of 13 failed, all three because of test-design errors listed above (not contract defects); the contract files were not changed. Passed after the test was corrected. |
| T004 | `tests/unit/migration-access-rules.test.ts` | `npm test -- tests/unit/migration-access-rules.test.ts` | 14 of 78 failed: relationship_owner and se_lead could create or edit a batch or row; the steward could not approve one; relationship_owner could create a session; no spot-check right; the participant rule was absent (3 cases); the engager's export was still allowed. |
| T036 | `tests/system/migration-check.test.ts`, `tests/security/migration-match-secrecy.test.ts` | `npm test -- --silent --reporter=json --outputFile=test-results/f033-t036-run.json tests/system/migration-check.test.ts tests/security/migration-match-secrecy.test.ts` | 14 tests: 7 failed, 6 not run (their `beforeAll` staging and checking failed), 1 passed (the pack has a hidden and an open person). Every failure is `checking answered 501` or `expected 501 to be 200`: the check door answers 501 (not built). The opinion test failed with `expected 'Positive meeting…' to be null` (no masking yet). |

## Verification failure (fix-failures round)

**Observed:** `.sdd-verify/verify.log` (23,207 lines, 5.7 MB) shows `lint` (token-use: 0 findings) and `type-check` passing. The `test` stage (`vitest run`) began and about 287 passing test lines are logged. The log has no failed test, no assertion error, no timeout message and no vitest summary (`Test Files` / `Tests`). It stops mid-run on a `sign_in.succeeded` line.

**Inferred:** The test stage was cut off before it finished (a run-time limit or the process being killed). It did not fail on a test assertion. No production code or test defect can be pointed to from the log.

**Not done:** I could not re-run `npx vitest run --changed main` in this session, because the command needed approval that was not available. No code or test was changed, and nothing was weakened or skipped.

**Needs a person:** Re-run the test stage with a longer limit, or run the failed-file re-run once the failing file is known. If a specific test fails on that run, send it back for a fix.
- T007 — 2026-12-10 — `npm test -- tests/unit/migration-body-limits.test.ts`: 5 of 7 failed as intended (routes answer 404 until T015; the two "exactly at the limit" cases pass vacuously until then).

## Round 3 (this run): T007, T008, T014, T015

- T008 — 2026-12-10 — `npm test -- tests/system/migration-switches.test.ts`: 11 passed. Written before the switches, but T015 was needed for it to run; its first run was not recorded as failing (the file imports `area-doors.ts`, which did not exist, so it could not load: **Inferred** failing).
- T014, T015 — 2026-12-10 — `npm test -- tests/unit/migration-body-limits.test.ts tests/system/migration-switches.test.ts tests/system/door-inventory.test.ts tests/contract/served-contracts.test.ts tests/contract/record-door-conventions.test.ts tests/contract/migration-contract-files.test.ts`: all pass. `npm run type-check` and `npm run lint` pass.

### Decisions taken by default (round 3)

- **ASSUMPTION (T015): switch default.** `readAreaSwitches` in `services/bff/src/api/area-doors.ts`: unset is on in simulated mode, off in every other mode; only the exact words `true` and `false` count. Fail closed (P16). The switches are read once in `createBackendServer`.
- **ASSUMPTION (T015): no environment settings file.** The task says "add the four settings to the environment settings files". No file in the repository holds switches of this kind (`infra/profiles/` holds other settings), so the default lives in code and no file was invented or edited.
- **ASSUMPTION (T015): the table a switched-off refusal is logged against** is `migration-batch`, `capture-item`, `knowledge-session` and `document` for the four areas.
- **ASSUMPTION (T014): 413 only where the contract declares it.** Only `startMigrationBatch` and `attachSessionDocument` declare 413; a body over the limit on any other F-033 door is a 400, as on every other route.

### Plan documents and other files updated this round

- `package.json`: `generate:api-types` now also generates `apps/web/src/features/migration/migration-types.ts` (the task names it).
- `scripts/local-system/served-contracts.ts`: lists the F-033 BFF contract as served and excludes the two Graph contracts as vendor interfaces.
- `tests/contract/record-door-conventions.test.ts` (F-013's check): (1) RDC-03 now resolves a parameter's references against the file it was found in (`landedIn`, already returned by `parametersOf` and unused): F-033 is the first contract to use F-013's `PageSize` and `Cursor` by reference; no rule was loosened. (2) A named list of 7 known gaps in F-033's own contract (the four missing 403s and the `editedValues` limits); the list fails if a gap closes, and any other finding still fails.
- `tests/system/door-inventory.test.ts` and new `tests/support/migration-doors.ts`: the 24 doors answer 501 until built; each door task removes its name from the list.

## BLOCKED (needs a person): T005, T009, T010 and everything that stores migration or session records

CON-08's field mapping is built from the contract file `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (`connectors/record-store/mapping.ts` reads `x-canonical` from it; the connector checks every call against it). CR-F033-01 lists `migration-batch.schema.json`, `types.ts`, the CON-08 table map and the records mock rules, but not that contract file, and the implement guardrails forbid editing another feature's `specs/` folder. Without new columns and a `srih_sessionproposal` table in that file, the connector refuses every new field (`FieldError`), so T005's tests cannot pass and the stories that store batches, rows, sessions and proposals (T041 onward) cannot persist anything.

Options: (A) a person adds the columns and table to the F-005 contract file (or an F-033 overlay merged like F-006's `record-store-access.openapi.yaml`, which needs a change to `connectors/record-store/contract.ts`); (B) a person confirms that CR-F033-01 covers that file and I edit it. Recommended: **B** with a G3 change request, because F-018 and F-021 added their tables the same way. This changes a public interface of another feature, so I did not apply it by default.

Also unresolved and already listed above: the 7 contract gaps (missing 403 and 400 declarations, `editedValues` limits).

- T006 — 2026-12-10 — `npm test -- tests/unit/migration-settings.test.ts tests/security/migration-surfaces.test.ts`: 3 failed as intended (the settings module and `MIGRATION_SURFACES` did not exist, so neither file could load its subject).
- T012 — 2026-12-10 — `npm test -- tests/unit/migration-settings.test.ts`: 32 passed. New `services/bff/src/migration/migration-settings.ts` (validators, four default templates, reader). No door changes these settings: F-033's contract has none and F-006's settings door takes only its own keys, so the validators are what a later settings door calls. **Needs a person at G5:** the prohibited-column name list is an ASSUMPTION (the specification names three classes, not columns).
- T013 — 2026-12-10 — `npm test -- tests/unit/migration-settings.test.ts tests/security/migration-surfaces.test.ts tests/security/ring-fencing-surfaces.test.ts`: 43 passed. `MIGRATION_SURFACES` (nine surfaces, `builtBy: "F-033"`) in `tests/security/ring-fencing-surfaces.ts`; seven probe door ids in `mocks/ring-fence-probe/door-registry.ts`. The ids have no `askRecordDoor` call yet, so the probe asks them through its fallback (an always-refused reference read), as F-016 did; each door task adds its call, because an unbuilt door answers 501 and the probe reads that as "not tested". The vocabulary part of the task ("add the table names to the vocabulary"): the access model holds table names in `packages/access-model/kind-classes.ts` (not `vocabulary.ts`), and T011 already added `srih_sessionproposal`, `srih_migrationbatch` and `srih_migrationrow` there (Observed by grep this round); nothing more was needed.

- T013 correction — the seven probe door ids were **removed again** from `mocks/ring-fence-probe/door-registry.ts`. With them, `tests/system/access-probe-records.test.ts` "with the helper's plan" timed out at 600,000 ms (Observed twice; first with the 501 doors called, then with ids only). **Superseded:** it still timed out at 600,000 ms after the ids were removed (Observed), so the ids were not the cause. **Inferred:** the test is slow or hangs on this machine independent of F-033; not proven (no clean-base run was possible). A person should run it on the base branch. The ids stay out until T096 as a precaution, not as a fix. The probe door ids and calls are now left to T096; the "each read door has a probe door id" case in `tests/security/migration-surfaces.test.ts` is an `it.todo`. T013 is ticked for the surface list only; **the door-id part is open**.
- Checks run this round (Observed): `npm run build` exit 0; `npm run type-check` and `npm run lint` pass; `check_residency.py` and `check_graph_scopes.py` pass. Not run: `gitleaks` (approval refused), full `npm test`, browser specs, smoke set, Spectral.

## Round 5: T021 to T025 content built, nothing ticked

**Built (Observed 2026-12-10):** `data/synthetic/{migration-answer-key,notes-items,workbook-items,migration-items}.ts`; edits to `types.ts`, `derive-seeds.ts`, `seed-access.ts`, `test-plants.ts`, `generate-pack.ts`, `register-items.ts`, `reconcile-local-pack.ts`, `seed-routing.json` (R12, R13), `local-required-values.json` (five `report` rows). `npm run generate`, `validate`, `reconcile`, `type-check`, `lint` pass at pack 2.17.0. T016, T018, T019 pass; T017 passes except its four "2.18.0" cases (T025).
**Ticks held:** T021 to T023 are built and their own tests pass, but earlier suites now fail (below), so I did not tick them. T024 and T025 wait on the version bump.
**Earlier tests changed:** `tests/unit/access-plants.test.ts` (CON-06/07 plants and notes/workbook items exempt from the mock-persona rule), `tests/unit/capture-pack.test.ts` (the one unverified person and organisation now say `aria-extract`).
**Decisions by default (ASSUMPTION):** ambiguous duplicate = same family name and first initial; new ARIA-only people use mixed cast names; export key `leftOutColumns` empty until T073; required-count rows use kind `report` with Local minimums (a target of 3 collides with a literal in the reconcile code).

**Failures seen in a wider run of pack and seed unit/contract/integration files (Observed, 24 failed):**
- Likely caused by this work, need a person or a decision: `tests/contract/local-pack.test.ts` (two cases) and `seed-routing.test.ts` (F-003 contract schemas do not know the new item kinds; they live in another feature's `specs/`); `commitment-pack` fr_032, `relationship-pack` fr_027 and `framework-pack-items` syn_seed_01 (earlier-row-unchanged checks; the `srih_source` change or the new items; same narrow exemption as in capture-pack is probably needed); `earlier-features-on-pack-2-8` and `all-seeds` version cases.
- Probably unrelated, as in earlier rounds (timeouts of 5 to 10 seconds, `identity-seed-review`, byte-identical-build checks, HomeBoard text): not proven.
**Blocked on another feature's files:** the pack bump (F-006 and F-009 schema pins `2.17.0`, `tests/helpers/pack-version.ts`, `capture-pack` PACK_VERSION) and the F-003 contract schemas above.

## Round 4 (this run): Phase 3 tests first

- Gate check at start (Observed): `check_gate.py --feature F-033 --gate G4` reports G3 STALE only for the five plan documents T002 changed (data-model, plan, research, threat-model, notes-workbooks-ports). Expected; a person re-approves at G5. T005, T009, T010 and every task that stores records stay blocked (see BLOCKED above); `npm ci` is not allowed here (approval needed), so T003 stays unticked.
- T016 — 2026-12-10 — `npm test -- tests/unit/migration-answer-key.test.ts`: 9 of 10 failed as intended (key, migration CSV files and seed items do not exist yet; the import-isolation case passes vacuously).
- T017 — 2026-12-10 — `npm test -- tests/unit/notes-workbooks-seeds.test.ts`: 10 of 14 failed as intended (seeds at 2.17.0, old plants, no content types 17 to 20); 4 pass vacuously against the old seeds.
- T018 — 2026-12-10 — `npm test -- tests/unit/migration-pack-safety.test.ts`: 4 of 9 failed as intended (old plant forms do not validate against the Graph `Page` and `DriveItem` schemas; no ARIA files; no items yet). The cast check reads `data/synthetic/generated/pack.json`.
- T019, T020 — 2026-12-10 — `npm test -- tests/unit/migration-pack-counts.test.ts tests/system/pack-version-migration.test.ts`: 11 failed as intended (no key, no ARIA files, no required-counts values, every seed at 2.17.0).
- **Note for T025:** `V-NOTES-PAGES`, `V-WORKBOOKS`, `V-ARIA-FILES`, `V-SESSION-TRANSCRIPTS` and `V-UNVERIFIED-AT-T` are the value ids T019 expects in `local-required-values.json`. Raising the pack version also requires updating the 2.17.0 literals in earlier tests (e.g. `all-seeds-pack-version.test.ts`); list them when T025 runs.
- Round 4 checks (Observed 2026-12-10): `npm run type-check` and `npm run lint` pass; `check_residency.py` (12 unrecorded locations, 0 problems) and `check_graph_scopes.py` pass. Not run: full `npm test`, browser specs, smoke set, gitleaks, Spectral.
- **Round 4 stop point:** 16 of 107 tasks ticked now (T016 to T020 added). Next unticked and not blocked: T021 to T025 (answer key, items, seeds, pack 2.18.0), then Phase 4 (mocks, T026 onward). Read the five new tests first: `tests/unit/migration-answer-key.test.ts`, `notes-workbooks-seeds.test.ts`, `migration-pack-safety.test.ts`, `migration-pack-counts.test.ts`, `tests/system/pack-version-migration.test.ts`. T021 to T025 were not started: they wire a new path through `generate-pack.ts` and re-derive every seed, and the full suite needed to prove the earlier features still pass does not finish inside the run limit here.

## Round 6 (pr feedback 1): pack raise, earlier-row exemptions, T005 T009 T010 T021 to T024 ticked

**Decisions (pr feedback 1), applied this round:**
- Decision 1 (CR-F033-01 part F): the F-005 contract file `record-store-webapi.openapi.yaml` holds the batch, row, session and `srih_sessionproposal` columns with `x-canonical` mappings (built earlier in this round's working tree; `tests/contract/migration-record-tables.test.ts` 37 passed, Observed).
- Decision 2 (CR-F033-06): the F-003 schemas `local-pack.schema.json` and `plants.schema.json` list `notes-page`, `workbook`, `aria-row`, `session-transcript` and nothing else.
- Decision 3 (pack raise): `data/synthetic/config/pack.json` is 2.18.0 (next minor after 2.17.0 on this branch); the F-006 and F-009 schema pins (`access-answer-key`, `access-change-answer-key`, `directory-change-records`), `tests/helpers/pack-version.ts` (`BASE_PACK_VERSION` 2.17.0) and the capture-pack literal follow. `npm run generate`, `validate` and `reconcile` pass (Observed). **ASSUMPTION:** the number is final only when the base is merged; F-026 holds 2.18.0 on its own branch, so a person renumbers at the code gate.
- Decision 4 (earlier-row checks): `tests/support/f033-earlier-rows.ts` leaves out exactly two values (`srih_source` of the one unverified person and organisation; `sessionProposal.proposedValues` in the setting `access.hiddenFields`) on both sides. Used in capture-pack (earlier), commitment-pack fr_032 and interaction-pack-items fr_030 (this round); all pass (Observed). The canonical-model table count is now 30 (`tests/unit/canonical-model.test.ts`; additive, CR-F033-01 D).
- Decisions 5 to 7 are not built this round (see below).

**Needs a person (blocks every test that starts the system):** the pack raise makes the directory step log GEN-024 (and GEN-009-R14), and the started system refuses a seed with no review record: `The seed GEN-024 has no review record yet` at `governance/approvals/004-sign-in-with-entra/directory-review-GEN-024.yaml`. Those records are human-owned (F-025 and F-026 had the product owner write theirs). Seen failing for this reason (Observed): `tests/system/migration-switches.test.ts` (9), `ask-permission-pack`, `assistant-permission-pack`, `earlier-features-on-pack-2-8`, `records-offline`, `f009-pack` byte-identical cases, `assistant-answer-key-isolation`. Until the records exist, door and mock tasks cannot be proven against a started system, so I did not build them.

**Ticked (Observed 2026-12-10, `npm test -- <files>`):** T005 (37 passed), T009 and T010 (same file; canonical-model 76 passed; records-mock suites passed), T021 to T024 (T016 to T020 files: 55 passed; seed-routing, local-pack, capture-pack, framework-pack-items, register-pack-items, relationship-pack passed).
**Not ticked:** T003 (`npm ci` needs approval), T025 (its "every mock's start-up test" and `npm test` need the review records above), T026 onward (not started; see above). T013's door-id part stays open.
**Checks (Observed):** `npm run type-check`, `npm run lint`, `npm run build` pass. Not run: `check_residency.py`, `check_graph_scopes.py`, `check_gate.py` (each needed approval), gitleaks, full `npm test`, browser specs, smoke set.
**Not mine, as in earlier rounds:** `tests/system/access-probe-records.test.ts` 600 s timeout (decision 8, left alone).

### How to read this change (round 6)
Start with `tests/support/f033-earlier-rows.ts`, then the three earlier tests that call it. Then `data/synthetic/config/pack.json` and the four schema pins. Generated files under `data/synthetic/` are output of `npm run generate`.

## Round 7 (this run): Phase 4, the two mocks

Gate check at start (Observed): G3 STALE only for `data-model.md`, `plan.md`, `research.md`, `threat-model.md` and `contracts/notes-workbooks-ports.md`, the five files T002 was told to update. Expected; a person re-approves at G5.

**Progress**
- T026 — `npm test -- tests/integration/notes-mock.test.ts`: failed first (module `mocks/onenote-notes/server` did not exist); 18 passed after T030.
- T027 — `npm test -- tests/integration/workbooks-mock.test.ts`: failed first (module did not exist); 21 passed after T031.
- T028 — `npm test -- tests/integration/notes-workbooks-mock-state.test.ts tests/security/notes-workbooks-mock-boundary.test.ts`: failed first (modules did not exist); 9 + 4 passed after T030 and T031.
- T030 — notes mock built in `mocks/onenote-notes/` (`server.ts`, `notebook-store.ts`, `access-rules.ts`, `faults.ts`, `self-throttle.ts`, `description.ts`, `SPEC.md`). T026 and the notes parts of T028 pass.
- T031 — workbooks mock built in `mocks/excel-workbooks/` (`server.ts`, `drive-store.ts`, `access-rules.ts`, `faults.ts`, `self-throttle.ts`, `description.ts`, `SPEC.md`). T027 and the workbooks parts of T028 pass.
- Checks after these (Observed): `npm run type-check` and `npm run lint` pass; `tests/contract/seed-routing.test.ts` and `served-contracts.test.ts` pass.

- T033 — `npm test -- tests/unit/migration-csv-reader.test.ts tests/unit/migration-templates.test.ts`: 14 + 25 passed. The failing-first run is Inferred (the modules did not exist; I did not run it separately).
- T034 — `npm test -- tests/contract/workbooks-connector-read.test.ts`: 17 passed.
- T038 — workbooks connector read path built in `connectors/excel-workbooks/`; T034 passes. `writeListTable` and `health` are stubs (A-T1, A-T2).
- T039 — `npm test -- tests/unit/workbooks-gateway.test.ts`: failed first (module did not exist), 2 passed after `services/bff/src/exports/workbooks-gateway.ts`. Wired into `scripts/simulated-access-services.ts` (`workbooksFor`; `notesFor` still refuses until T062). The T035 read parts need a started system and are not proven (GEN-024).
- T040 — ticked in an earlier step of this round; see tasks.md.

**Assumptions for T033/T034/T038:** a header-only file is refused `empty`; a row whose key is over 100 characters is refused `bad_row` with its row number and no value; a table wider than 60 columns fails the contract check and is reported `bad_data` with rule `too_large` (hook in `get()`). A `duplicate`-mode page of exactly 500 rows becomes 501 and is refused `bad_data`.

**Not ticked, and why**
- T029 (and so T032): `npm test -- tests/system/notes-workbooks-started.test.ts` fails before any F-033 part starts: `The seed GEN-024 has no review record yet` at `governance/approvals/004-sign-in-with-entra/directory-review-GEN-024.yaml`. That file is human-owned (the same blocker as round 6). T029 is written and fails for that reason only; **T032's code is written** (`scripts/local-system/system-definition.ts`: ports 3449 and 3450, parts `onenote-notes` and `excel-workbooks` after `outlookCalendar`, `sys-005` and `sys-022` added to `SEEDS_WITH_THEIR_OWN_PART`; `scripts/local-system/start-system.ts`: free-port plan; `scripts/simulated-access-services.ts`: `StartedNotesWorkbooksMocks` and a gateway placeholder that throws until T039 and T062; `tests/helpers/started-system.ts`: `notesWorkbooks`). It type-checks but is **not proven** by a started system, so the box stays open. `served-contracts.ts` already held the F-033 entries from T015. T032 names `scripts/start-local.ts`; the parts and ports live in `scripts/local-system/`, so I edited those.

### Decisions taken by default (round 7)
- ASSUMPTION: "the mock key" in T030 and T031 is the run-bound token each mock run issues per seeded hub user (rules ON-03 and XW-03), as in the Outlook mocks. No other key exists for them. A token from a real identity service gets 401.
- ASSUMPTION: the blank-workbook bytes are built by T073, after this mock. The workbooks mock takes the expected SHA-256 as the option `blankWorkbookSha256` (the test passes its own bytes' hash); with none given it accepts a ZIP-signed upload of at most 65,536 bytes. T073 or T032's start must pass the real hash so "any other bytes → 400" holds in the started system. This is a gap against the mock specification until then.
- ASSUMPTION: a table is a named range; clearing a range that wholly holds a table removes it, and a new table over an existing table's range is refused 400 (Excel itself would also refuse). Not in the specification; needed so clear-then-write-then-add-table reads back the new content.
- ASSUMPTION: `duplicate` mode on the notes mock repeats the first item of every list route (the specification names pages); `bad_data` replaces the reply of every read route with the seed's malformed fixture; on the workbooks mock `bad_data` replaces the three read routes only.

### How to read this change (round 7)
Start with `mocks/onenote-notes/notebook-store.ts` and `mocks/excel-workbooks/drive-store.ts` (the state and the access rule each applies), then the two `server.ts` files (route table, then one call's order of checks), then the four test files: `tests/integration/notes-mock.test.ts`, `workbooks-mock.test.ts`, `notes-workbooks-mock-state.test.ts` and `tests/security/notes-workbooks-mock-boundary.test.ts`. The T032 edits are small and in `scripts/local-system/`.

## Round 8 (this run): stopped, no code change

Gate check at start (Observed): `check_gate.py --feature 033 --gate G4` reports G3 STALE only for the five plan documents T002 updated; expected.

Stopped before any edit. The review records for seeds GEN-024 and GEN-009-R14 (pack 2.18.0) are missing and are human-owned, so no started-system test can run. Details, options and the recommended action: `governance/stops/2026-12-10-F-033-seed-review-records.md`. No task ticked this round. T003 remains open (`npm ci` refused; the full suite does not finish in the run limit).

Untracked `scratch-summ.mjs` in the repository root is a leftover test-report helper from an earlier round and is not part of the change; a person should delete it before the PR.

## Fix round (verification failed)

- Root cause of ~430 of the failures: seed GEN-024 (and GEN-009-R14, pack 2.18.0) has no review record under `governance/approvals/`, which is human-owned. Every started-system test fails on it. Not fixable here; see `governance/stops/2026-12-10-F-033-seed-review-records.md`.
- Fixed two stale tests: `tests/unit/record-store-mapping.test.ts` (30 tables, F-033 adds session proposals) and `tests/unit/records-mock-rules.test.ts` (RS-25 added). Not re-run: the test command needed approval and was refused.
- Timeouts (5000 ms) in CLI-spawning tests are load effects of the full run; not changed.

## Round 9 (this run): stopped, no code change

Gate check at start (Observed): `check_gate.py --feature F-033 --gate G4` reports G3 STALE only for the five plan documents T002 updated (data-model, plan, research, threat-model, notes-workbooks-ports); expected, a person re-approves at G5.

Still true (Observed): `governance/approvals/004-sign-in-with-entra/directory-review-GEN-024.yaml` does not exist, so every started-system test fails before F-033 starts. The two review records are human-owned and are the control for T-30, so none was written. Details and options: `governance/stops/2026-12-10-F-033-seed-review-records.md`.
Also (Observed): `npx vitest run <file>` is refused for approval in this session, so no test could be run and no task could be seen failing then passing. Every remaining task (T035 onward) has a started-system test, so nothing was built unproven. No task ticked; 33 of 107 are ticked. No file other than this one was changed.

## Round 10 (pr feedback 2): blocker resolved, T003, T025, T029, T032 ticked

**Feedback applied (Observed 2026-12-10):**
- Point 1: `governance/approvals/004-sign-in-with-entra/directory-review-GEN-024.yaml` is on the branch. `npm test -- tests/system/notes-workbooks-started.test.ts`: 3 passed (the started system starts with ports 3449 and 3450). T029 and T032 are ticked on that evidence.
- Point 2: single files run with `npm test -- <file>`; `npm ci` not run (`node_modules` present). T003 baseline from targeted runs: `npm run build` exit 0 (round 1 and round 6); the T016 to T020 files pass together, 5 files, 45 tests (this round); `notes-workbooks-started` 3 passed. A full-suite count is not recorded: the coordinator runs the full suite at the code gate. `package.json` adds no dependency (only the `generate:api-types` script line, T015).
- T025: pack is 2.18.0 (read again this round; the base was 2.17.0), the five required-count values are in `data/synthetic/reconciliation/local-required-values.json`, the seeds are regenerated, and the started system starts on them. Ticked.
- Point 4: `scratch-summ.mjs` deleted from the repository root.
- Point 3: the remaining tasks (T035 onward, except those held for the security lead: CR-F033-02 part E confirmation and CR-F033-05 AI part) are **not built in this round**. See "Not done" below.

### T003 values (final)
`packVersion` 2.18.0 (base 2.17.0); 25 seed files; 43 seeded hub users (2 `data_steward`, 2 `se_lead`); next records rule RS-26 (RS-25 used by T010); ports 3449 and 3450 used by T032. Decisions DEC-F033-01 to -17 and Q5 option A apply as in the plan.

### Not done (honest status)
Tasks T035 to T107 minus the held ones are unbuilt: the stage, check, load, sign-off, OneNote, knowledge session, export and connector-framework work, the screens, and the closing tasks (T095 to T107). The five checks and the full suite were not run for a G5 pack. No task after T032 is ticked.

## Round 11 (pr feedback 2, continuation): T035 started, not ticked

- **Observed:** `tests/system/migration-stage.test.ts` is written (CSV stage per ARIA file against the key's source rows and the default templates, empty file, missing column, 413, 1,000 and 1,001 rows). `npm test -- tests/system/migration-stage.test.ts` fails as it should: the doors answer 501 (6 failed at the first run, before the 413 case was added; that case was not run).
- **T035 is not ticked:** its workbook cases (2,000-row table, 2,001 rows, the 3-second budget, own-drive reads and the other steward's 404 through the workbooks mock) are not written yet.
- **Found while reading for T041 (Observed in `services/bff/src/server.ts` and `api/area-doors.ts`):** the server calls `serveAreaDoor` with an empty door table and does not pass the request body, `Idempotency-Key` or `If-Match` to the four areas. T041 therefore needs that plumbing first, and `startMigrationBatch` must go through the F-006 create path with the `migration` grant condition. This is more than the T041 line says; the coordinator should know before sizing the remaining 70 tasks.
- Nothing else in T036 to T107 was started. No check (build, lint, type check, scan) was run this round.

## Round 12 (pr feedback 2, continuation): the CSV stage and the migration doors, T037 ticked

**Observed (2026-12-10).** `npm test -- tests/system/migration-stage.test.ts tests/system/migration-access.test.ts`: 21 passed. Both files failed first (the stage doors answered 501; then 403 and 400 for the reasons below), then passed. `npm run type-check` and `npm run lint` pass.

- **T037 ticked** (`tests/system/migration-access.test.ts`): each role set that is not a data steward (9 of them) gets 403 on all 11 migration doors with an access-log entry and an unchanged store; a refused user's repeat of the steward's `Idempotency-Key` gets 403 and none of the kept reply; the retail-facing steward asking for a network batch gets the same 404 body as for a missing id.
- **T035 and T041 stay open.** Built and passing: the CSV half. Not built: the workbook source (`workbook` in the body, template `se-contacts`). The notes and workbooks mocks start in the system (T032) but no gateway is passed to the backend (`createSimulatedNotesWorkbooksGateways` is not called from `start-local` or `createSimulatedAccessServices`, and `BackendAccessServices` has no `workbooksFor`). A workbook request now answers 503 (fail closed). T035's workbook cases (2,000 and 2,001 rows, the 3-second budget, own-drive reads, the other steward's 404) are not written.
- **Built for T041 (CSV part):** `services/bff/src/migration/{stage,batch-views,migration-doors}.ts`; `api/area-doors.ts` now passes the query, body and the two headers to a built door; `server.ts` keeps the area replies and passes `MIGRATION_DOORS`. Five doors answer: `listMappingTemplates`, `listMigrationBatches`, `startMigrationBatch`, `getMigrationBatch`, `listMigrationRows`. The other six migration doors ask the steward question first (403 for anyone else) and then answer 501.
- **Defect found and fixed in a shared file (`services/bff/src/access/record-facts.ts`, `storeTableOf`):** it made `srih_migrationbatch` from `srih_migrationbatches` as `srih_migrationbatche`, so F-006 never matched the migration grant and refused the steward. A plural in `-ches` now drops `es`. Not in the task list: a person should look at this edit at G5.
- **Test corrected:** T035's expected row count for a history file is the first reconciliation table's `sourceRows` (6 interactions), not the largest (8 links).

### Decisions taken by default (round 12)
- ASSUMPTION: `counts.pending` is the number of exception rows with no steward action yet (the contract names it and does not define it). Fail-closed reading: the rows that still stop a load.
- ASSUMPTION: the batch is created with `rowCount` 0 and set to the row count after the last part is written, so a stage that fails part-way leaves a batch that reads as empty and later steps refuse it. There is no delete in CON-08 to remove it.
- ASSUMPTION: the steward question is asked before the body, key or query is read, so a user who is not a steward gets 403 and never a 400.
- ASSUMPTION: a stage is written in change sets of up to 60 writes, in sequence; at most 17 sets for a 1,000-row CSV (research R-13). The log writes one `create` entry for the batch, not one for each row.

### Not done
T035 (workbook cases), T036, T038 onward are as before; T041 waits on the workbook gateway wiring and T035. Tasks T042 to T107 not started. `npm test` in full, build and the scan were not run this round.

## Round 13 (pr feedback 2, continuation): the workbook stage, T035 and T041 ticked

- **T035 — Observed 2026-12-10:** `npm test -- tests/system/migration-stage.test.ts`: 10 passed. The three workbook cases failed first (the door answered 503 for a workbook; then two test-design errors, below), then passed after the workbook source was built.
- **T041 — Observed 2026-12-10:** `npm test -- tests/system/migration-access.test.ts tests/system/migration-switches.test.ts tests/system/door-inventory.test.ts tests/unit/workbooks-gateway.test.ts tests/integration/workbooks-mock.test.ts tests/system/migration-stage.test.ts`: 61 passed. `npm run type-check` and `npm run lint` pass.
- **Built:** `BackendAccessServices.workbooksFor` (the workbooks gateway as the signed-in user), passed by `createSimulatedAccessServices` (new 5th argument) from `scripts/local-system/system-definition.ts` and `tests/helpers/started-system.ts`; `planWorkbookStage` and `workbookColumnsFor` in `services/bff/src/migration/stage.ts` (only the key and mapped columns are asked of CON-07; `discardedColumns` are the columns the connector left out); the workbook branch of `startMigrationBatch` (`not_found` is the same 404 as a missing batch; `bad_data` incl. over 2,000 rows is 400 naming `file`; any other failure is 503, fail closed).
- **Mock seam (ASSUMPTION):** `ExcelWorkbooksMock.placeTable(runId, userId, path, table)` and `DriveStore.placeTable`. The seed holds the master spreadsheet in the S&E lead's drive, while the key (TS-05) has the steward stage it. A person puts the file in their own drive, so the test does the same through this seam (like `copyMailMessage`). It is not a route; the hub cannot call it. **For a person:** the key's `asUserId` for the master spreadsheet is the steward, the seed's owner is the S&E lead; the test copies, the data is unchanged.
- **Speed:** the stage reply builds its counts from the rows it wrote (all unchecked) instead of reading 2,000 rows back, so the 2,000-row stage answers inside 3 seconds (asserted).
- **Test-design corrections:** `discardedColumns` legitimately names `Comments` and `Status colour` in the reply, so the raw scan covers rows and the mock log only; the 404 bodies are compared without `requestId`.

### Not done
T036 and T038 onward not built this round (see the list in round 12). Not run: full `npm test`, build, scan, browser specs.

## Round 14 (fix-failures, one attempt): verification failed, nothing changed

**Observed (from `.sdd-verify/verify.log`):** 47 files, 63 tests failed of 1,176 files; the run took 2,848 s.

- **Expected red, not a defect:** `tests/system/migration-check.test.ts` and `tests/security/migration-match-secrecy.test.ts` are T036's failing tests. The check door answers 501 until T042 builds it (T036 and T042 are unticked). Making them pass means building T042, which is the next task and not a fix. They must not be skipped or weakened.
- **Inferred, drift from F-026 commits:** `tests/unit/f009-pack.test.ts` expects review `GEN-009-R13` in the committed scenario files; the generator now writes `GEN-009-R14` (commit 640bb1d8, 7c80884d). `tests/contract/required-values.test.ts` (`population` values) and `identity-seed-review` may be the same cause. These need `npm run generate` output or a decision on F-026's files, which are outside F-033.
- **Inferred, load:** the many `Test timed out in 5000ms` and system/integration start failures (flows-seed-*, generator-cli, local-start*, register-*, commitment-*) match a full run at 2,848 s on a loaded machine. They were not re-run on their own: this session's permission mode refused `npx vitest run`, so nothing was confirmed.

**Next:** a person re-runs the failed files singly, (`npx vitest run <file>`), regenerates the pack files if the F-026 drift is confirmed, and decides whether T036's red tests count against this round or T042 comes first.

## Round 15 (implement, this run): the check step, T036 and T042 ticked

**Gate check (Observed):** `check_gate.py --feature 033 --gate G4` reports G3 STALE for the five plan documents T002 changed (data-model, plan, research, threat-model, notes-workbooks-ports) and nothing else. Expected; a person re-approves them at G5.

**Tests (Observed 2026-12-10).** `npm test -- tests/system/migration-check.test.ts tests/security/migration-match-secrecy.test.ts`: 14 passed (10 + 4). Both files failed first: the check door answered 501. Then `npm test -- tests/system/migration-access.test.ts tests/system/migration-stage.test.ts tests/system/migration-switches.test.ts tests/system/door-inventory.test.ts tests/security/migration-match-secrecy.test.ts tests/security/migration-surfaces.test.ts tests/contract/migration-contract-files.test.ts`: 57 passed, 1 todo. `npm run type-check` and `npm run lint` pass. Not run: build, scan, full `npm test`, browser specs (the full run belongs to the round that writes the G5 pack).

**Built:** `services/bff/src/migration/matching.ts` (hub lookups as the steward, conflict lines), `check.ts` (the check order of data-model 1.5, 50 rows per call, results written per row), and in `migration-doors.ts` the doors `checkMigrationBatch` and `getConflictReport`. `batch-views.ts`: opinion fields are masked in `rowData` and named in `maskedFields`; a match whose target the steward may not open now reads as `new`; a row the check rejected has no actions and does not count as `pending`.

**Test corrected (mechanism only, assertions unchanged):** the TS-09 masking test turned the column profile on and off with the records mock's `changeUserAccess`. That switch changes only what the store returns; the backend decides from the setting `access.columnProfileRoles`. The test now changes that setting through the hub administrator's settings door (as `risk-escalation.test.ts` does) and puts it back afterwards.

### Decisions taken by default (round 15)
- ASSUMPTION: a conflict line exists only where the hub already holds a value and the row holds a different one; a value filling an empty hub field is gap-fill and not listed (FR-007, A-05). The test requires this for phone numbers.
- ASSUMPTION: for an ARIA row, `kept` is `spreadsheet` when a spreadsheet row matched to the same hub record has a value for the field, else `hub`. For a spreadsheet row that differs from a held hub value, `kept` is `hub` (the hub value is never changed).
- ASSUMPTION: a given name that is one initial (ARIA-P-003 "C Dowling") makes every visible person with that surname and first letter a candidate; two or more candidates is `duplicate-ambiguous`. The rule does not ask for the same organisation, because the key's two candidates are in different organisation units.
- ASSUMPTION: a history row is `interaction-incomplete` when it names no person, or a person who is not in the checked people batch of the scope or was rejected. A person still waiting for the steward counts as present; T049 loads the interaction only if the person is loaded. The F-016 confirm rules beyond this are not applied in the check.
- ASSUMPTION: "already loaded in an earlier batch" (data-model 1.5, FR-009) is decided by the load step (T049), not the check.
- ASSUMPTION: a step stops at the first store failure and returns it; checked rows stay checked and the next call finishes. `failedRows` is never sent.

### Not done
Every task after T042 that is not already ticked: T043 to T055 (load, reconcile, sign-off, audit, the Migration screens), T056 to T107 (OneNote, export, knowledge sessions, connector framework, closing tasks), and the two parts held for the security lead (CR-F033-02 part E confirmation, CR-F033-05 AI part). 65 of 107 are open; this round ticked T036 and T042 (42 of 107 now ticked). The five checks, the full suite, the scan and the G5 pack were not run or written.

## Round 16 (implement, continuation): act, load, reconcile, sign-off and audit; T043 to T046 and T048 to T052 ticked

**Gate check (Observed):** `check_gate.py --feature 033 --gate G4` reports G3 STALE for the same five plan documents T002 changed (data-model, plan, research, threat-model, notes-workbooks-ports) and nothing else. Expected, as in round 15; a person re-approves them at G5.

**Order (stated plainly):** the act, load, reconcile, sign-off and audit code (T048 to T052) was written before the tests of T043 to T046 were run, so those tests were not seen red against a missing door in this round. Before this round the doors answered 501 (`NOT_BUILT_YET`), and the first run of `migration-load.test.ts` failed (the load answered 503 on the history file, then P-003 loaded instead of merged). The failures that remained after each fix are in the list below. A person who wants a clean red-first proof can switch `loadMigrationBatch` back to its `notBuiltYet` placeholder in `MIGRATION_DOORS` and run the four files.

**Tests (Observed 2026-12-10, `npm test -- <files>`):**
- `tests/system/migration-load.test.ts` (T043): 8 passed. `tests/system/migration-reconcile.test.ts` (T044): 5 passed. `tests/system/migration-rehearsal.test.ts` (T045): 3 passed (two full rehearsals, 0 difference). `tests/system/migration-audit.test.ts` (T046): 5 passed.
- Regression set after the last code change, one run: `npm test -- tests/system/migration-{access,switches,stage,check,load,reconcile,rehearsal,audit}.test.ts tests/system/door-inventory.test.ts tests/security/migration-match-secrecy.test.ts tests/security/migration-surfaces.test.ts tests/contract/migration-contract-files.test.ts`: 12 files, 88 passed, 1 todo.
- `npm run type-check` and `npm run lint` pass.
- A first version of the interrupted-load test used a fault name the mock does not have (`unavailable`), so it passed without interrupting anything; type-check caught it. It now uses `down` and asserts the interrupted call did not finish the batch.
- Not run in this round: build, security scan, full `npm test`, browser specs, `check_residency.py`, `check_graph_scopes.py`.

**Built:** `services/bff/src/migration/act.ts`, `load.ts`, `reconcile.ts`, `sign-off.ts`, `audit.ts`; the doors `actOnMigrationRow`, `loadMigrationBatch`, `getReconciliationReport`, `signOffMigrationBatch` in `migration-doors.ts`; `AreaRoute.secondId` (the row id in `/rows/{rowId}/action`) in `services/bff/src/api/area-doors.ts`; `securityEvents` on `AreaDoorServices`, passed from `server.ts`. Test helpers: `actAsKeySays`, `loadUntilDone`, `closestOrganisation` in `tests/helpers/migration-batches.ts`.

### Decisions taken by default (round 16)
- ASSUMPTION: a steward's reject settles the row at once (`outcome: rejected`, `reason: rejected-by-steward`); accept and merge wait for the load step. This matches `countsOf`, which already treats a row with an outcome as no longer pending.
- ASSUMPTION: a history row loads as a **draft** interaction, with its stakeholders linked and the ARIA staff member not linked. A confirmed interaction needs a link on each side (F-016 FR-021), the key's link counts hold the stakeholders only, and the first attempt at `confirmed` was refused by the records mock (`applyChangeSet` bad_data). `Notes` is written to `notes`; the source type is `note` and the source link names the batch.
- ASSUMPTION: the key's `expectUnverified` for history rows cannot be written, because an interaction has no `verified` field (FR-013 names a person or organisation). The rehearsal and load tests compare history rows on outcome and counts only.
- ASSUMPTION: a person, organisation or interaction the load creates has an id made from the source and the row key only, so the same file imported again meets the record already held and the row ends `merged` with no change, even when the check could not match it (FR-009; the pack's misspelt organisation the steward accepts again). To tell a load that stopped and is called again (its own earlier write, finishes as `loaded`) from another batch's record, a person or organisation is written with an owner assignment whose id is made from the batch, and an interaction holds the batch in its source link. One extra read happens only on that path.
- ASSUMPTION: a load call is allowed on a `loaded` batch and does nothing; `exceptions_open` is checked before `spreadsheet_first`.
- ASSUMPTION: the interrupted-load test stops the records mock with the `down` fault as soon as the first new contact is written (the mock has no "fail after n calls"). It asserts that the interrupted call did not finish the batch, then that the next calls finish with the key's counts and no record twice.
- ASSUMPTION: every refusal for a state (409) is written to the access log as a `refused` entry through F-006's `refuse`, with receipt `action`.

### For a person
- **History values (T043):** the fields a merge fills are in the target's change history as an entry (action `change`, the steward, the time). The mock keeps the old and new values only for the columns in its `AUDITED_COLUMNS`, and a person's phone is not one, so the entry's `changes` list is empty. If the owner wants the filled values in the audited list, that is a change to F-005/F-014's mock and connector, outside this feature.
- **Retention (T046):** the hub holds no access-log retention setting of its own. The test reads F-008's `elevationRetentionYears` (7) from `infra/profiles/proposed/security-settings.simulation.json`; the log's own retention is the store's policy.
- **Load speed:** a person row costs about 3 store reads and 3 writes (the log entry, the change set, the row update); the TS-41 limit of 4 store calls per row plus 2 has not been measured in this round (T049 names it; no test of it exists yet).

## Round 17 (implement, continuation): Migration review screens built; T054 ticked; T047, T053, T055 held

**Gate check (Observed):** `check_gate.py --feature 033 --gate G4` reports G3 STALE for the same five plan documents T002 changed and nothing else. Expected.

**Tests (Observed 2026-12-10).** `npm test -- tests/unit/migration-review-screens.test.tsx`: 19 passed (UI-01 batch list 4, UI-03 batch page 5, UI-04 exception actions 7, UI-02 start dialog 3). It failed first: the screen modules did not exist (the file could not load). `npm test -- tests/unit/migration-review-screens.test.tsx tests/unit/sign-in-components.test.tsx tests/unit/shell`: 34 files, 312 passed. `npm run type-check` and `npm run lint` pass. Not run: build, scan, browser specs, full `npm test`.

**Built:** `apps/web/src/features/migration/`: `migration-client.ts`, `migration-messages.ts`, `migration-session-provider.tsx`, `migration-session.tsx`, `BatchList.tsx`, `BatchListPage.tsx`, `StartImportDialog.tsx`, `BatchPage.tsx` (`BatchView` and the `BatchPage` that fetches), `BatchTabs.tsx` (All rows, Conflict report, Reconciliation), `ExceptionActions.tsx`. `App.tsx` gives the screens their sign-in (`MigrationSessionProvider`). The exception pickers reuse F-023's `RecordSearch` over F-014's `searchStakeholders`.

**T054 ticked.** **T047 not ticked:** its screen tests pass, but `tests/unit/migration-nav.test.ts` (TS-37 prerequisites) cannot be written while T053 is blocked. **T055 not ticked:** the pages are built, but the routes cannot be registered without the navigation item (below).

### BLOCKED (needs a person): T053, the two navigation items
Adding `migration` and `knowledge-sessions` to `NAVIGATION_CATALOGUE` was tried and **reverted** (Observed: 18 of `use-shell-session`, `Header`, `Footer` and other shell tests failed). F-010's loader requires the setting `shell.navigation` to name every catalogue item exactly once (`apps/web/src/shared/config/web-settings.ts`, `checkNavigationRows`). A working change also needs: the `navigationItemKey` enum in `specs/010-web-app-shell/contracts/environment-profile.schema.json` and `shell-answer-key.schema.json` (`maxItems` 15), two rows in each of the profile fixtures under `tests/fixtures/environment-profiles/`, the shell answer key (`data/synthetic/answer-key/shell-answer-key.json`) and `tests/unit/shell/navigation-catalogue.test.ts` (15 items). That changes F-010's public profile interface and another feature's `specs/` files, so I did not apply it. **Options:** (A) a person confirms CR-F033-04 A covers F-010's schema and fixtures and I make the change, recommended; (B) the items are not added, and the screens are reached from a link in an existing item. `registerFeaturePage` needs an item key, so until then no route reaches `/migration`. The 5 mapped steps are ready: add the registration file (as `commitment-registrations.tsx`) and the `Shell.tsx` call.

### Decisions taken by default (round 17)
- ASSUMPTION: **no start time in the list.** The contract's `MigrationBatch` has no `startedAt`, and UI-01 asks for "who started and when". The list shows who started it only. For a person: add `startedAt` to the contract if the owner wants the time.
- ASSUMPTION: **the batch has no `actions` field** (only rows and sessions do), so Check, Load and Sign off are offered from the batch's `status` (staged, checking: Check; checked, loading: Load; loaded: Sign off; signed-off: none). The backend still refuses a step that is not allowed, and the screen shows its words.
- ASSUMPTION: **the word "scope"**. data-model §8 words `spreadsheet_first` as "Load the S&E master spreadsheet for this scope first.", while T047 says "scope" appears nowhere. The screen shows the approved words exactly; every other label says "Team". For a person: decide whether §8 is reworded (a G02 conflict between two approved texts).
- ASSUMPTION: the Start dialog offers the teams `network` and `retail-facing` (the scopes a steward holds); the backend refuses any other.
- ASSUMPTION: the dialog reads the CSV with `File.text()` and does no parsing; a client-side size check is not made (the backend answers 413).

### Not done
T047 (nav test), T053, T055 (routes), then T056 to T107 (OneNote, export, knowledge sessions, connector framework, closing tasks, and the two parts held for the security lead). 55 of 107 are open after this round (52 ticked, T054 the one ticked this round). The full suite, the scan, the build and the G5 pack were not run or written.

## Round 18 (implement, continuation): the OneNote import, T056 to T066 ticked

### Progress
- T056 — 2026-12-10 — `npm test -- tests/contract/onenote-connector.test.ts`: 21 passed (written first; failed before the connector existed).
- T061 — 2026-12-10 — the same suite: the CON-06 connector (read only, owned notebooks only, `live` refused, Australian location) makes it pass.
- T062 — 2026-12-10 — `npm test -- tests/unit/notes-gateway.test.ts`: 2 passed; the gateway is wired in `scripts/simulated-access-services.ts` and `scripts/local-system/system-definition.ts`.
- T057 — 2026-12-10 — `npm test -- tests/system/onenote-import.test.ts`: first run red (501 from the unbuilt doors, then 400 for the unknown `sourceTitle` column), then 12 of 12 passed.
- T058 — 2026-12-10 — `npm test -- tests/system/onenote-capture-confirm.test.ts`: first run red (the type was unknown to capture), then passed.
- T059 — 2026-12-10 — `npm test -- tests/security/onenote-injection-and-access.test.ts`: first run red, then passed.
- T060 — 2026-12-10 — `npm test -- tests/unit/onenote-screens.test.tsx`: first run red (modules missing), then passed.
- T063 — 2026-12-10 — `npm test -- capture record-store canonical onenote notes`: all pass; two F-018 tests were updated for the CR (below).
- T064 — 2026-12-10 — the two doors are served by `services/bff/src/onenote/onenote-doors.ts`; T057 and T059 pass.
- T065 — 2026-12-10 — open, source, confirm and dismiss for `onenote-page`; T058 passes.
- T066 — 2026-12-10 — `npm test -- tests/unit/onenote-screens.test.tsx tests/unit/capture`: pass; `npm run type-check` and `npm run lint` clean.

### Decisions taken by default (round 18)
- ASSUMPTION: **the F-005 record-store contract gains `srih_sourcetitle` and `srih_sourcechangedat`** on the capture item (`specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`). T063 names the canonical schema, `types.ts` and F-018's BFF contract, but the records mock reads its columns from the F-005 file, so without the two columns every OneNote item was refused with 400. The change is additive and the same CR (CR-F033-03 part A). It is listed under "Pending contract changes" for re-approval at G5.
- ASSUMPTION: **two F-018 tests changed for CR-F033-03**: `tests/unit/capture-schema.test.ts` lists the two new columns with their classes (`sourceTitle` sensitive, `sourceChangedAt` general), and `tests/unit/capture-residency.test.ts` counts six Australian processing locations in the start file, because F-033 added the workbooks and notes connectors there. Both stay strict; nothing was loosened.
- ASSUMPTION: **a page that is gone or no longer the user's when a step reads it is reported `notImported` with `bad_data`**, so one missing page never stops a step. A page the notes service cannot answer for stops the step with a cursor, so the next call goes on.
- ASSUMPTION: **a import step answers 429 or 503 only when it did nothing**; once at least one page is done it answers 200 with the cursor of the page it stopped at. The test helper (and the dialog's loop in a later round) sends again after a pause.
- ASSUMPTION: **the page's text is opinion text**: a user without the column profile is refused at confirm (`note_masked`), is shown no text in the source and gets a review that cannot be confirmed. Every seeded engager has the profile.
- ASSUMPTION: **the confirmed page is stored by F-007 as a "briefing-note" file named after the page title, with the hub document type "OneNote page"**, parent the new interaction, id derived from the capture item id. If storing fails after the interaction was saved, the interaction stays confirmed and the reply lists the page with state `retries_used_up` (no retry row exists for a page). This cannot lose the page: it is still in OneNote.
- ASSUMPTION: the interaction made from a page records `sourceType: onenote-page` and the page reference as `sourceLink`. F-016's "view source" shows `no_source` for any type it does not know.
- ASSUMPTION: the cursor is three whole numbers (`section.part.page`), not signed: it names only a position in a list the caller may read, and a wrong one reads nothing it could not read anyway.
- ASSUMPTION: the dialog sits in the capture inbox as a second button beside "Add notes", because the import's items land in that inbox.

### Plan documents and other files updated this round
- `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (two columns, above), `specs/018-capture/contracts/capture-bff.openapi.yaml` (T063 enum), `packages/canonical-model/schemas/capture-item.schema.json` and `types.ts` (T063).
- F-018 files touched for CR-F033-03 parts B to D: `inbox-items.ts`, `dismiss-capture.ts`, `item-review.ts`, `item-source.ts`, `confirm-capture.ts`, `confirm-source.ts`, `inbox-list.ts`, `save-to-inbox.ts` (a `notes` member), `store-attachment.ts` (`libraryNameOf` exported), `interactions/confirmed-write.ts` (the acceptance names `onenote-page`), `api/capture-write-doors.ts`, and the new `capture/onenote-page.ts`.
- Web: `CaptureInboxPage.tsx`, `CaptureItemList.tsx`, `SourceCard.tsx`, `ReviewEditor.tsx`, `capture-messages.ts` and the new `OneNoteCaptureReview.tsx`; `ImportOneNoteDialog.tsx`, `onenote-client.ts` and `migration-messages.ts` in the migration feature.
- Tests: the mock seam `placePage` on the notes mock, and the support file `tests/support/onenote-calls.ts`.

### How to read this change (round 18)
Start with `services/bff/src/onenote/import-step.ts`: one step looks at at most 20 pages, skips any page the user already holds as an item, reads each page once to be sure it can be read, makes one item per page (reference, title, changed time only) and gives a cursor. `onenote-doors.ts` puts the capture-role check, the body check and the idempotency key around it. Then `capture/onenote-page.ts` and the small `onenote-page` branches in the capture files: opening and the source re-read the page as its owner and keep nothing; confirm reads it again, makes the interaction, and stores the page once as a document. The web side is two components and a client.

### Not done
T047, T053 and T055 stay held (the navigation items, see Round 17). T067 to T107 are open. The full suite, the scan, the build and the G5 pack were not run or written this round.

## Round 19 (implement, continuation): the CON-07 write path and the Excel export, T067 to T077 ticked

**Progress**

- T067, T072 (CON-07 write path): `npm test -- tests/contract/workbooks-connector-write.test.ts`, 18 passed. Failing first: **Inferred** from the earlier round (the stub answered `unavailable`).
- T068 to T071 (export tests): failing first, **Observed**: `export-rights.test.ts` gave 4 failed of 6 (the doors answered 501); `export-screens.test.tsx` failed to load (no `shared/export` module). `export-lists`, `export-log-alert` and `export-refresh` were written against the same 501 doors.
- T073, T074, T075, T076, T077: `export-rights` 6, `export-lists` 8, `export-log-alert` 5, `export-refresh` 8, `export-all-lists` 2, `export-screens` 13, `unit/export-lists` 8 passed; `apps/web/src/features` 175 passed; the earlier features' page suites (`tests/unit` risk, commitment, capture, relationship, interaction, register, stakeholder, migration, onenote, framework) 1,247 passed. `npm run type-check` and `npm run lint` exit 0.

**Decisions taken by default (ASSUMPTION)**

- `stakeholders` is the external people (the answer key's `exports[]` is built on `srih_persontype = external`); organisations are not in it. A workbook carries a `Record id` column first in every list, so a test can compare rows with the key.
- A row is written only when its level is `general`, its scope is not `retail-facing`, and it is not archived. An archived row is read so it is counted among the rows left out (the key counts it); it is never written. Ring-fenced = `retail-facing` (as the key); `network-and-retail-facing` is not left out by scope.
- A column is left out when its canonical class is not `general` or `general-personal`, or when the user's column profile hides it. Left-out columns are named by heading in the About table's `leftOutColumns` (a JSON array); the About columns are `item` and `value` (data-model §4.2; the connector wrote `Item`/`Value` before and was changed).
- The About `sort` is written as the caller sent it (`-fullName`); the connector's formula guard puts `'` in front of text that starts with `-`, and takes it off on a read, so the refresh reads it back unchanged.
- A refresh reads `SRIHAbout` through CON-07 and checks it as a new request: another list's name, a filter the list does not take, a sort that is not a column, or text that is not JSON is a 400 naming `SRIHAbout`. A missing workbook or table is a 404.
- An export for a list whose workbook exists and without `confirmReplace` is answered 409 `refresh_overwrites` **before** any row is read or logged (the existence check reads one column of `SRIHList`), so a refused replace leaves no export in the access log.
- F-006 `exportRows` pages nothing, so `exportAllRows` was added beside it (same decision, masking and log, read in pages, **one** log entry and **one** event per scope for the whole export). Rows left out do not leave and are not logged. More than 10,000 rows is `too_many_rows` and nothing is logged.
- `WrittenWorkbook` gained an optional `openUrl` (https only), because `ExportResult.openUrl` has to come from the drive. The BFF gateway gained `writeListTable` and a `mode`, so the About table carries the simulated-data note only while the connector is simulated.
- `readTable` reads an empty cell as `null` (port rule), so nulls round-trip; the 10,000-row round trip of T067 is shown by cell count because `readTable` stops at 2,000 rows (`too_large`).
- A write that fails once the workbook session is open is `timeout` with rule `outcome_unknown` (the shared categories have no outcome-unknown); the BFF answers 503 `outcome_unknown`.
- The workbooks mock allows 30 requests a second per user. An export is about ten requests, so three exports in one second by one user are throttled and the third answers `outcome_unknown`; tests that export many lists reset the mock between exports. (Not a defect of the build: a person does not export three lists a second.)
- T075 deviation (**Proposal**, for the person who reads this): the query functions are in `export-lists.ts`, not in each feature's list module. Each list's own page was not changed, so there is no change of behaviour to prove for the earlier features; the registry says which table, columns, filters and fixed filter an export uses.
- T077 deviation: the ninth page is `BatchListPage` (the Migration batches list), not `ProvingListPage`: `ProvingListPage` shows the proving tables, which are not one of the nine registered lists. The block is placed through `features/migration/ListExport.tsx`, which builds the export client from the app's sign-in and shows nothing outside a session. Pages pass the list id; the filters of the page are passed only where they map to the export's filters (`organisation-people`: the organisation; `removed-interactions`: the removal kind); other pages export the list unfiltered.
- `apps/web/src/shared/export/index.tsx` is `.tsx`, not `index.ts` as T076 names it: the root type-check reads `.ts` files only and has no JSX setting, so an `index.ts` that re-exports components fails it.

**Plan documents and other files updated**

- Mocks, test seams only: `mocks/excel-workbooks` (`tableOf`), `mocks/record-store` (`addRows`), `tests/helpers/started-system.ts`.
- F-005 contract (`record-store-webapi.openapi.yaml`) and F-018 contract (`capture-bff.openapi.yaml`) from the OneNote round (CR-F033-03); no plan document was changed in this round.

**How to read this change (export)**

1. Start at `services/bff/src/exports/export-lists.ts` (the nine lists, one row each, classes from the schema), then `export-step.ts` (what an export writes and what it leaves out), then `export-doors.ts` (the three doors: rights first, then the body, then the write).
2. `services/bff/src/access/access-reads.ts` `exportAllRows` is F-006's export rule for a list of many pages.
3. `apps/web/src/shared/export/` is the button, the confirmation and the result; `features/migration/ListExport.tsx` is the one line each page adds.
4. Tests: `tests/system/export-*.test.ts` (answer-key driven), `tests/unit/export-screens.test.tsx`, `tests/unit/export-lists.test.ts`.

## Round 20 — knowledge sessions and proposals (T078 to T087)

**Progress**

- T078, T079, T080, T081, T083, T084, T085, T086 done: tests seen failing first (every knowledge door answered 501), then passing. 52 backend tests and 14 screen tests; the migration system and unit tests still pass (335 tests in 23 files).
- T082 not ticked: the TS-40 suite is `describe.skip` ("HELD until F-020 merges", DEC-F033-01). FR-022, FR-023, the AI part of FR-025, FR-055 and SC-013 stay held.
- T087 not ticked: the pages are built (`apps/web/src/features/knowledge/`) but cannot be routed. `registerFeaturePage` needs a navigation item key, and adding `knowledge-sessions` breaks 18 F-010 shell tests and needs F-010 schema and fixture edits (same blocker as T047, T053, T055).

**Decisions taken by default**

- ASSUMPTION: the transcript is stored with document type `briefing-note`, the closest entry in the fixed list.
- ASSUMPTION: at most 59 proposals per request, because a change set takes 2 to 60 writes.
- ASSUMPTION: `linkTo` matches by name only, exactly one hit, over what the requester may open, at request time.
- ASSUMPTION: accepting a linked person proposal creates no new person (the spec says exactly one record); the linked record is the `createdRecord`.
- ASSUMPTION: a participant without the column profile sees `proposedValues` masked and cannot accept an interaction proposal; reject still works.
- ASSUMPTION: `server.ts` now sends 412 for a plain conflict (no detail, no field) on area doors.
- ASSUMPTION: the doors live in `knowledge-doors.ts`, not `routes.ts`; the byte-for-byte transcript read-back rests on document store rule DS-08 and is not tested directly.
- Gap for a person: the contract has no hub-user lookup door, so the Plan dialog's participant search is an injected prop that finds no one by default.

**Plan documents and other files updated**: none. Audit steps gained `session-*` (`migration/audit.ts`); the decision route in `knowledge/routes.ts` now captures the proposal id; shared paging helpers are in `api/area-paging.ts`.

**How to read this change (knowledge)**

1. `services/bff/src/knowledge/proposal-source.ts` is the unbound AI seam (answers `ai_unavailable`).
2. `sessions.ts` (the state machine and who may act), `proposals.ts` (masking and linking), `decide.ts` (one change set per decision), then `knowledge-doors.ts` (the eight doors).
3. `apps/web/src/features/knowledge/`: `SessionListPage`, `SessionPage`, `ProposalList`, `PlanSessionDialog`.
4. Tests: `tests/system/knowledge-*.test.ts`, `tests/security/knowledge-injection.test.ts`, `tests/unit/knowledge-screens.test.tsx`, `tests/unit/migration-proposal-source.test.ts`.

## Round 21 — connector framework rules, modes, request ids, parity (T088 to T094)

**Progress**

- T088 to T094 done. Tests were seen failing first: 9 of 16 fault tests failed (no retry, breaker, limiter or real `health()`), and the mode, no-copy and parity files failed on missing exports. They now pass (96 contract tests, 1 skipped = the sandbox parity suite) and the export, import and started-system tests still pass (34).
- T091: only simulated mode runs. The sandbox suite is `describe.skip`, so it can never read as passed; it is a person's run (T104).

**Decisions taken by default**

- ASSUMPTION: the framework rules are one shared class, `connectors/shared/call-guard.ts`, used by CON-06 and CON-07. CON-02 keeps its own copy (not refactored: no unrequested change).
- ASSUMPTION: CON-07 repeats a write only when it was throttled; a write that timed out may have been made, and a repeat could make a second item. Reads repeat for throttled, unavailable and timed out.
- ASSUMPTION: `lowerLimits` is a test-only setting that can only shorten the approved limits (8 s, 30 s, 2 retries, 500 ms, breaker 5 and 30 s), so fault tests take milliseconds.
- ASSUMPTION: the per-user request limit is test-only (`1000` a second, half used), as for CON-02; no limit is recorded for SYS-005 or SYS-022 (headroom is F-036's).
- ASSUMPTION: CON-06 sends no request body, so the data-class filter has nothing to run on there; CON-07's filter (T072) is what FR-040 tests.
- The started system now writes each connector's payload-free diagnostic to standard output (`source` is `onenote-notes-connector` or `excel-workbooks-connector`), so one request id can be followed from the request to the mock.
- The old test "health() reports unavailable until T092 builds it" asserted the stub; it now asserts the real behaviour (available on a TLS connect, unavailable when nothing listens).

**Plan documents and other files updated**: `connectors/onenote-notes/SPEC.md` and `connectors/excel-workbooks/SPEC.md` (the framework rules); `scripts/simulated-access-services.ts` and `scripts/local-system/system-definition.ts` (the diagnostic sink). No plan document.

**How to read this change (connectors)**

1. `connectors/shared/call-guard.ts` is the whole framework (limiter, breaker, attempts).
2. `connectors/onenote-notes/connector.ts` and `connectors/excel-workbooks/connector.ts`: `guarded`, `health`, `stateReport`; `settings.ts` and `index.ts` hold the limits and the `*SettingsFromEnvironment` readers.
3. Tests: `tests/contract/notes-workbooks-{faults,modes,no-copy,parity}.test.ts`, `tests/system/notes-workbooks-request-id.test.ts`.

## Round 22 — closing tasks: inventory, probe, threat map, scans, documents, handoff, quickstart (T095 to T105)

**Progress**

- T095 done. The test passed on its first run, as the task allows ("passes only when every earlier phase is done"): every door was built by earlier rounds. The not-built list (`tests/support/migration-doors.ts`) is now empty, so a door that answers 501 again fails `tests/system/migration-doors.test.ts` and `door-inventory.test.ts`.
- T096 done: see "Deviations". T101, T102, T103, T104, T105: see below. T106 and T107 are in the last round.
- **T097, T098, T099 not ticked (BLOCKED).** The accessibility, pictures and journey specs need UI-01 to UI-10 reachable in the built web app. The migration and knowledge screens have no route (the navigation items T053 are held, Round 17), so a browser cannot open them. The components themselves have unit tests (axe is not part of those).
- **T100 not ticked.** Written and passing: `tests/system/migration-call-counts.test.ts` (store calls per step, connector requests per import step and export). Not written: `npm run test:perf:migration`, its Playwright config and the 3-second page-load budget, which need the screens routed in a browser (same blocker). `package.json` is unchanged.

**NFR-PERF-10 is not met by the check step (Observed, for a person).** Store calls counted from CON-08's diagnostic lines while the pack's four files were checked: `se-master-contacts.xlsx` 44 calls for 5 rows (budget 3 × 5 + 3 × 1 = 18); `aria-organisations.csv` 20 for 5 (18); `aria-people.csv` 68 for 12 (39); the load step is within budget for every file (22 of 22, 19 of 22, 39 of 50). The check step asks F-014's `likelyDuplicates` for each person row, which is a search and a read of its own plus organisation reads, so a step of N rows makes more than 3N reads. A fix is a change to the check design (read the visible people once a step and match in memory), which changes F-014's reused rule, so it is a G03 decision and not made here. The test is `it.fails` ("KNOWN MISS"): it goes red the day the check meets the budget, and the person who fixes it changes it to `it`. (The records mock keeps only its latest 100 requests, so its log cannot count a step; first attempts that used it were wrong and are not the evidence.)

**Deviations and decisions taken by default**

- ASSUMPTION: T096 extends the probe's record-door registry (`mocks/ring-fence-probe/door-registry.ts`) with the seven F-033 read doors and their calls, and runs them from `tests/security/migration-probe.test.ts`, as F-016, F-021, F-023 and F-025 did. The probe's own CLI and its F-043 doors are unchanged. The migration-batch, session and notebook targets are a Network batch, a Network session and a made-up notebook-shaped id, asked of every Retail-side seeded user; every attempt at an F-033 door is a refusal. The canary sweep plants a test canary in a batch file name and a session title (a control shows the Network steward sees them), sweeps the Retail-side users' replies, and every exported workbook's cells (nothing found).
- The existing probe tests (`access-probe-*`) also ask the new doors. **Observed:** with the seven doors registered, `tests/system/access-probe-records.test.ts` timed out at 600 s (the register and commitments probes and `migration-surfaces` passed): every attempt waited on the default per-user rate limit, and the probe counted a throttle as a refusal, which is a weak result. Fix, in the test's set-up only (no assertion changed): the started system uses `profileWithBackendRateLimit(9_000)`, as the other F-033 system tests do. It then passes in 92 s, with real refusals.
- The `it.todo` "each read door has a probe door id (T096)" in `tests/security/migration-surfaces.test.ts` is now a passing test.
- T103: `docs/architecture/architecture.md` §21.8 "As built" maps S1 to S11 to the code and tests; `npm run generate:api-types` gives the same `migration-types.ts` twice (SHA-256 `ff9c2b1b4ea4`). ADR files stay Proposed.
- T104: `sandbox-handoff.md` written. It writes no human-owned file.

**T102 closing scans (Observed unless marked)**

| Scan | Result |
|---|---|
| `gitleaks detect --no-banner --config .gitleaks.toml` | **not run**: the permission settings refused the command |
| `python3 governance/scripts/check_residency.py` | passed: 0 region problems, 12 unrecorded locations (OI-03 for SYS-005 and SYS-022 among them) |
| `python3 governance/scripts/check_graph_scopes.py` | passed: 0 problems (`tests/contract/notes-workbooks-modes.test.ts` also scans `connectors/` for scope strings) |
| `tests/infra` (hosting template; neither mock in `infra/`) | Observed: 1 file passed, 3 tests passed, 70 tests skipped by the suite itself (they need the Bicep compiler, which is not installed here); the skipped tests are not evidence |
| Mock boundary (neither mock in `infra/` or imported by product code) | passed: `tests/security/notes-workbooks-mock-boundary.test.ts` (4 tests) |

**T105 quickstart (simulated mode)**

| # | Step | Result |
|---|---|---|
| 1 | `npm ci` | **not run**: no network, and no dependency was added (`package.json` has no new package) |
| 2 | `npm run generate` | Observed: pack 2.18.0, no file changed |
| 3 | `npm run validate` | Observed: passed |
| 4 | `npm run start:local` | not run as a long-lived command; the same start is run by every system test: `tests/system/notes-workbooks-started.test.ts` and `migration-doors.test.ts` show both parts ready and no `mock-SYS-005` or `mock-SYS-022` part |
| 5 | `npm test` | the full suite is run in the last round (T107) |
| 6 | `npm run probe` | the F-033 doors are probed by `tests/security/migration-probe.test.ts` (Observed, passing); the CLI itself was not run |
| 7 | `npm run test:e2e` | **not run**: TS-37 to TS-39 are not written (T097 to T099 blocked) |
| 8 | `npm run test:perf:migration` | **fails: the script does not exist** (T100 blocked); the call counts are in `tests/system/migration-call-counts.test.ts` |
| 9 | lint, type-check, build | the last round (T107) |
| 10 | residency and graph-scopes | Observed: passed |

**T101: every threat row of `threat-model.md`, mapped to a passing test** (pass criterion: the test passes; fail criterion: the named behaviour is wrong). Rows that depend on the held AI part are marked held.

| Threat | Test (file) | Pass and fail criterion |
|---|---|---|
| T-01 non-steward runs a batch step | TS-04 `tests/system/migration-access.test.ts`; TS-24 `tests/unit/migration-access-rules.test.ts` | every migration door answers 403 for a user without `data_steward`, with an access-log entry and the store unchanged; fails if any door answers 200 |
| T-02 matching reveals a hidden record | TS-08 `tests/system/migration-check.test.ts`, `tests/security/migration-match-secrecy.test.ts`; TS-03 `tests/security/migration-probe.test.ts` | no hidden id, name or count in any reply; fails if a reply names one |
| T-03 load overwrites a held value | TS-09/TS-11 `tests/system/migration-load.test.ts` | held values equal before and after the load except gap-fill; fails if a held value changes |
| T-04 formula text in a CSV cell | TS-05 `tests/unit/migration-csv-reader.test.ts`; TS-25 `tests/contract/workbooks-connector-write.test.ts` | cell stays text; written with a leading `'` and read back without it; fails if it is written as a formula |
| T-05 huge or wide file | TS-05 `tests/system/migration-stage.test.ts` | over 2,100,000 characters is 413, over 1,000 rows or 60 columns is 400, nothing stored; fails if staged |
| T-06 steward denies an action | TS-14 `tests/system/migration-audit.test.ts`; TS-12 `tests/system/migration-reconcile.test.ts` | access-log and change-log entry per action with user and time; a signed-off batch is immutable (`batch_closed`) |
| T-07 replay or concurrent load | TS-11 `tests/system/migration-load.test.ts`; TS-04 | the same `Idempotency-Key` gives the same answer and no second record; a stale `If-Match` is 412 |
| T-08 unmapped column stored | TS-05/TS-06 `tests/system/migration-stage.test.ts`, `tests/unit/migration-templates.test.ts` | the raw store scan finds no `Comments` or `Status colour` value; fails if one is stored |
| T-09 shared viewer imports a notebook | TS-15 `tests/system/onenote-import.test.ts`; TS-27 `tests/contract/onenote-connector.test.ts` | a notebook not owned is `not_found` with no content request; fails if its content is requested |
| T-10 page text stored before confirm | TS-15/TS-16 `tests/system/onenote-import.test.ts`, `onenote-capture-confirm.test.ts` | a capture item holds reference, title and time only; fails if text is stored |
| T-11 prompt injection | TS-26 `tests/security/onenote-injection-and-access.test.ts`, `tests/security/knowledge-injection.test.ts`; TS-40 `tests/system/knowledge-ai-proposals.held.test.ts` | content returned unchanged, nothing acted on, no other record in a reply; the AI part is **held** (DEC-F033-01) |
| T-12 export beyond access or class | TS-21 `tests/system/export-lists.test.ts`; TS-35 `tests/contract/notes-workbooks-modes.test.ts`; TS-03 | only `general` and `general-personal` columns and the user's rows; a planted column never reaches the mock |
| T-13 engager exports another team's records | TS-20 `tests/system/export-rights.test.ts` | the engager's export list is empty and a direct export is 403; fails if it succeeds |
| T-14 refresh after scope loss | TS-23 `tests/system/export-refresh.test.ts` | the refreshed table holds only rows the user may now see |
| T-15 write into another drive | TS-23; TS-27 `tests/contract/workbooks-connector-write.test.ts` | another user's drive is untouched; a service identity is refused |
| T-16 mass export without trace | TS-22 `tests/system/export-log-alert.test.ts` | `record.export` event with rows; alert above 500; refusal above 10,000 |
| T-17 tampered About filter | TS-23 `tests/system/export-refresh.test.ts` | an unknown list or filter is 400 and nothing is written |
| T-18 service identity or no token | TS-27 `tests/contract/onenote-connector.test.ts`, `workbooks-connector-read.test.ts` | no token is `unauthorised` with nothing sent |
| T-19 connector keeps content | TS-27 `tests/contract/notes-workbooks-no-copy.test.ts` (T090) | the connector object and the diagnostics hold none of the values read or written |
| T-20 throttling or outage cascade | TS-32 `tests/contract/notes-workbooks-faults.test.ts` (T088) | waits `Retry-After`, breaker opens, nothing reaches the mock while open, no second file after a time-out |
| T-21 live or non-Australian location | TS-35 `tests/contract/notes-workbooks-modes.test.ts` (T089) | live is refused in every environment; only `Australia` builds |
| T-22 non-participant decides, non-facilitator creates | TS-17/TS-18 `tests/system/knowledge-session.test.ts`, `knowledge-proposals.test.ts`; TS-24 | 403 for anyone else, with an access-log entry |
| T-23 opinion value in a general field | TS-18 `tests/system/knowledge-proposals.test.ts` | opinion values are written only where the reader holds the column profile; masked otherwise |
| T-24 new tables bypass scope | TS-31 `tests/contract/migration-record-tables.test.ts`; TS-03 | every new table carries scope and sensitivity; the probe's reads are refused |
| T-25 document in the wrong folder | TS-16/TS-17 `tests/system/onenote-capture-confirm.test.ts`, `knowledge-session.test.ts` | `storeDocument` carries the record's scope, sensitivity and parent |
| T-26 mock accepts a real token or is deployed | TS-34 `tests/security/notes-workbooks-mock-boundary.test.ts`, `tests/integration/notes-mock.test.ts`, `workbooks-mock.test.ts` | run-bound tokens only; not in `infra/`; not imported by product code |
| T-27 real data in seeds, answer key in product code | TS-28/TS-29 `tests/unit/migration-answer-key.test.ts`, `tests/unit/migration-pack-safety.test.ts` | screening finds no real name, address or domain; no product module imports the key |
| T-28 masked value on screen | TS-09 `tests/unit/migration-review-screens.test.tsx`, `knowledge-screens.test.tsx` (screens); TS-38 pictures **not run** (T098 blocked) | a masked value renders as hidden; the pictures part is not run |
| P-T1 leavers' data stays in staging | TS-07 `tests/system/migration-check.test.ts`, TS-05 | leaver and out-of-scope rows are rejected with their reason |
| P-T2 comments imported | TS-06 `tests/unit/migration-templates.test.ts` | not mapped, not stored |
| P-T3 matching links two people | TS-08 `tests/system/migration-check.test.ts` | an ambiguous match is `duplicate-ambiguous` and goes to the steward; no automatic merge |
| P-T4 hub reveals a page exists | TS-15 `tests/security/onenote-injection-and-access.test.ts` | owner-only listing; not owned is `not_found`, the same as missing |
| P-T5 dismissed page keeps content | TS-16 `tests/system/onenote-capture-confirm.test.ts` | dismissal keeps status and reference only |
| P-T6 transcript profiled by AI | TS-18 `tests/system/knowledge-proposals.test.ts`; TS-40 | every proposal needs a participant's decision, shown "AI suggested" with its source; the AI part is **held** |
| P-T7 list to workbook discloses | TS-21, TS-22 | general classes only, own drive, logged with rows, alert above 500 |
| P-T8 stale data after access removal | TS-23 `tests/system/export-refresh.test.ts` | refresh rewrites the table and the About sheet carries the time |

**T101 security suite run as a whole (Observed): T101 is NOT ticked.** `npm test -- tests/security`, two runs: 123 of 126 files passed on the second. What failed and why:

- Fixed in this round (tests only, no assertion weakened): `foundation-scan` (my gateway unit tests held `token: "tok-1"`-style literals, now `test-only-...`); `access-mock-parity` (its F-021 allowance named `commitment-history.closureNote`, the mock now reports `commitmentHistory.closureNote`; this was not caused by F-033).
- **Pre-existing, not F-033, left for a person:** `supplied-list-leak` finds "Cecily Faraday" (a name F-048's supplied list rejects) in the generated `pack.json`. It comes from the pack seed `data/synthetic/seeds/sys-002.json` (pack 2.18.0, from F-025/F-026); F-033 changed no pack data or generator. `data/synthetic/migration-answer-key.ts` line 83 quotes the same minutes text, so a person should also decide whether the key may keep that name.
- **Load-sensitive:** under the full parallel run `start-token` (4 tests, each takes 3.3 to 4.6 s against the 5 s default) and once `proxy-log`, `mock-boundary` and `interaction-every-surface` timed out. Run alone, all of them pass (`start-token` and `proxy-log` 9 of 9; the other two passed). I did not raise any timeout. I cannot say from this evidence whether F-033's two extra mock parts add to the start time.

Threats that depend on the held AI part: T-11 (AI half) and P-T6 (AI half), with TS-40, held with DEC-F033-01 and DEC-F033-02.

## T107 full run (Observed 2026-12-10): T107 is NOT ticked

`npm test` (whole suite, 2,593 s): the run **failed** (59 failed tests in about 20 files, plus nested sub-suite runs reported by the `*-offline` tests). `npm run build`, `lint`, `type-check`, `check_graph_scopes.py` and `check_residency.py` passed; gitleaks not run (refused); `check_traceability.py --stage implement` failed only on FS-R2-18 and NFR-INT-01 (both out of scope in `spec.md`; no test by design). I re-ran the suspect files alone:

| Failure | Cause | Result |
|---|---|---|
| `tests/integration/assistant-source-check.test.ts` ("a migration row that is not verified") | **F-033's CR-F033-01 narrowed `migration-batch.source` and `status` to enums; F-019's fixture used free text.** Fixture values changed to `aria-extract` and `staged` (the case's assertion is unchanged) | passes alone now |
| `tests/contract/required-values.test.ts` | **F-033's T025 added five values** (`V-NOTES-PAGES`, `V-WORKBOOKS`, `V-ARIA-FILES`, `V-SESSION-TRANSCRIPTS`, `V-UNVERIFIED-AT-T`) to `data/synthetic/reconciliation/local-required-values.json`, and F-048's schema (`specs/048-local-data-pack-at/contracts/required-values.schema.json`) rejects their `population`, `source.section` (`9.5`) and `status` (`added-by-F-033`). Fails alone, 15 errors. This is **not** the F-026 drift guessed in Round 8; that guess was wrong | **Needs a person (G03):** extend F-048's schema enums (another feature's approved contract, which F-033 may not edit), or change the values. Left failing |
| `tests/system/commitment-reminder-read.test.ts`, `commitment-reminder-schedule.test.ts` | Fail alone ("COM-DUE-0 on T-1: expected a due-tomorrow reminder, got none"). Cause not traced; F-033 changed nothing in the reminder code, and the pack anchor date is 2026-12-01 against today 2026-12-10, so a date dependence is **Inferred**, not shown | not fixed |
| `tests/integration/identity-seed-review.test.ts` | Two tests take about 6 s against the 5 s default timeout, alone as well as in the full run | not fixed; load or machine speed is **Inferred** |
| `tests/security/supplied-list-leak.test.ts` | Pre-existing name in the pack seed (see T101) | not fixed |
| `local-start*`, `*-offline`, `access-started-backend`, `assistant-mover`, `records-offline` and others | Whole-system starts and nested suite runs in a loaded parallel run; the earlier notes record the same pattern. **Not re-run alone**, so unconfirmed | not confirmed |

The first two rows are the only failures this feature is known to cause. The rest are either pre-existing or unconfirmed.

## Closing summary (T106)

**Task count (Observed from `tasks.md`):** 107 tasks; 95 ticked; 12 open: T047, T053, T055, T087 (routing), T082 (held for F-020), T097 to T100 (browser work), T101 (security suite, see above), T106 and T107 (this closing round).

**First failing run.** The table above holds the rows recorded when the failure was captured on screen. For every other behaviour task the "failed as intended" count is in that round's Progress line (for example T004 and T007). Where a test could not load before its code existed (T008), the note says **Inferred**. No earlier first-run output was kept for the rounds that did not record it, and I have not invented any.

**Plan documents changed by tasks (G3 will show STALE for these; a person re-approves at G5):** `research.md`, `contracts/notes-workbooks-ports.md`, `threat-model.md`, `data-model.md`, `plan.md` (T002), and the task-named updates recorded in the round sections. No OpenAPI contract, `spec.md` or wording of `tasks.md` was changed; `tasks.md` changed only by ticks.

**Held (not built), with the decision that holds each:**

| Item | Held because |
|---|---|
| FR-022, FR-023, FR-055, SC-013 and the AI part of FR-025 (T082, TS-40) | The proposal seam answers `ai_unavailable` until F-020 merges (DEC-F033-01, DEC-F033-02) |
| Issues and state-of-play parts | Their features are not merged |
| Routing of UI-01 to UI-10 (T047, T053, T055, T087) and the browser work that needs it (T097 to T099, the page-load part of T100) | The navigation catalogue is a human-owned shared fixture; adding items breaks 18 F-010 tests |

**Baseline ids not built, with reasons:** these are out of scope by the approved `spec.md`, not by this build (Source: spec.md traceability table): FS-R2-08 (A-11: the hub records no audio and reads no Teams transcript; Release 2), FS-R2-18 (BR-23: the handover brief is Release 2), NFR-INT-01 (live use is a client decision; no connector is set to live), SIM-DAT-06 (canaries cannot go in SYS-005 or SYS-022 seeds, which carry no `restricted` class; OI-04). FS-RPT-06 (Source: T106's wording): F-027 saved views carry it, and the engager sees no export until then (CR-F033-02 part E).

**Real task count for the cost owner:** 107 tasks against `cost-model.md`'s "≤ 40 tasks" estimate, about 2.7 times the estimate (Observed count; the cost owner decides what that means for the model).

**Pending contract and spec changes:** the three lists under "Pending contract changes" at the top, the `no-text-found` reason, the Navigation items and participant-search items in `sandbox-handoff.md` §3, and the "scope" wording conflict (data-model §8 against T047).

**Known misses for a person:** NFR-PERF-10 check step (above); `supplied-list-leak` (pre-existing, above); `start-token` and other tests near the 5 s default under a parallel run (above); contract lint (Spectral) not run; gitleaks not run (refused).

## Round 23 (implement, continuation): no task ticked, stopped on the same blocker

**Gate check (Observed 2026-12-10):** `check_gate.py --gate G4` reports G3 STALE only for `data-model.md`, `plan.md`, `research.md`, `threat-model.md` and `contracts/notes-workbooks-ports.md`, the five files T002 changed (listed under "Plan documents updated (T002)"). Expected; a person re-approves at G5.

**Traceability (Observed):** `check_traceability.py --stage implement`: no requirement without a task, none without a trace ID; without tests only FS-R2-18 and NFR-INT-01 (out of scope in `spec.md`, by design).

**Still open, still blocked:** T053 (navigation items) needs edits to F-010's `specs/010-web-app-shell/contracts/*.schema.json`, which this run may not edit (Round 17 options A and B stand). T047, T055, T087 and T097 to T100 wait on it. T082 is held (DEC-F033-01). T101 and T107 stay open: the security suite and the full `npm test` have failures that are not F-033's (see "T107 full run"). No code changed this round and no check other than the two above was run.

## Round 24 (implement, continuation): no task ticked, same blockers

**Gate check (Observed 2026-12-11):** `check_gate.py --feature 033 --gate G4` reports G3 STALE only for `data-model.md`, `plan.md`, `research.md`, `threat-model.md` and `contracts/notes-workbooks-ports.md`, the five files T002 told the implementer to update. Expected; a person re-approves at G5. Checklists: open items were accepted at the human gate (run instruction).

**Re-checked (Observed):** `grep` finds no `knowledge-sessions` or `migration` item in F-010's `contracts/`, in `packages/navigation-catalogue` or in the profile fixtures, so nobody has resolved T053 since Round 17. 11 tasks are open, 96 ticked.

**Why nothing was built.** The guardrails forbid editing another feature's `specs/` directory. Option A of Round 17 (the recommended option for T053) needs edits to `specs/010-web-app-shell/contracts/*.schema.json`, so it is not applied. Every option for T053 changes F-010's public profile interface or leaves the screens unreachable. Per the guardrails I stop on it, and everything else that was doable is done.

| Open task | Reason |
|---|---|
| T053 | F-010 schema and fixtures needed (Round 17, BLOCKED) |
| T047, T055, T087, T097 to T100 | Need T053's navigation item for routes |
| T082 | HELD (DEC-F033-01) until F-020 merges; never counted as passing |
| T101, T107 | The security suite and full `npm test` still fail on items outside F-033 (see "T107 full run") |

No code changed this round. No build, test, lint, type-check or scan was run in this round (not run, so not ✔).

### How to read this change (round 24)
Only this section was added to `implementation-notes.md`. Read "BLOCKED" under Round 17 and "T107 full run" for the decisions a person needs to make.

## Round 25 (pr feedback 3): required values, NFR-PERF-10, navigation and screens, browser and speed specs

**How to read this change (round 25).** Read in this order: (1) `services/bff/src/register/duplicates.ts` (`DuplicateCache`), then `services/bff/src/migration/matching.ts` and `check.ts` (B2); (2) `packages/navigation-catalogue/navigation-catalogue.ts`, the F-010 contract schemas and the eight profile fixtures (B4); (3) `apps/web/src/features/migration/{migration-paths,migration-registrations}.tsx`, `MigrationScreens.tsx`, `KnowledgeScreens.tsx`, `TableScroll.tsx`; (4) `tests/e2e/migration-{support,screen-list}.ts` and the three `migration-*.spec.ts`, `tests/performance/migration.perf.ts`; (5) `evidence/pictures/differences.md`.

**Progress (Observed in this session unless marked).** Feedback B1, B2 and B4 done; T047, T053, T055, T087, T097, T098, T099 and T100 ticked. T082 stays HELD. T101 and T107 are not ticked (below). Part E (B3) was left as built, as asked.

- **B1 (F-048 required values).** `specs/048-local-data-pack-at/contracts/required-values.schema.json` is extended, additively only: `population` accepts notes-pages, workbooks, aria-files, session-transcripts, unverified-at-t; `source.section` accepts 9.4 and 9.5; `status` accepts "added-by-F-033". `tests/contract/required-values.test.ts`: 6 of 6 pass with no value change. Recorded in `architecture/change-requests.md` as row H of CR-F033-06. **The feedback calls it "part G"; G is already the pack-version raise that T025 cites, so it is recorded as H.** A person should confirm the letter.
- **B2 (NFR-PERF-10 met, budgets unchanged).** The check step reads people and organisations once into a `DuplicateCache` and matches in memory, falling back to search only when a list is incomplete. `tests/system/migration-call-counts.test.ts` is a plain `it` again: 5 of 5 pass, so the check step stays within 18, 18 and 39 store calls for 5, 5 and 12 rows. This replaces the "known miss" text of Rounds 22 and 23. The migration check, load, stage and register-duplicates system tests pass (35 tests).
- **B4 (navigation).** `knowledge-sessions` (Engagement, after accountability; se_lead and data_steward) and `migration` (Care, after data-quality; data_steward) are catalogue items. F-010's `environment-profile.schema.json` and `shell-answer-key.schema.json` accept 17 items; the eight fixtures list them; the answer key was regenerated (`npm run generate`, pack 2.18.0, only that file changed). The F-010 tests that list items now expect them (`tests/unit/shell/navigation-catalogue.test.ts`, `allowed-items.test.ts`); `scripts/list-routes.ts` gives the two routes a plan row (27). New tests: `migration-nav.test.ts` (it did not fail first: the catalogue was changed before it was written) and `migration-routes.test.tsx` (red first on the built flag).
- **Bug found by the browser journey, fixed test-first.** After Sign off the batch page showed nothing, because the door answers with `{id, version}` and the page expected a batch. `BatchPage.signOff` now reads the batch again. The unit test "UI-03 the batch page signs a batch off" was red first.
- **Bugs found by the accessibility spec, fixed.** At 390 px the batch list and the conflict report made the page scroll sideways (51 and 82 px). The four tables now sit in `TableScroll` (a focusable, labelled box that scrolls inside itself). The spec was written after the screens, so it did not fail first on a new screen; it did fail on the unfixed screens (7 screens), which is the revert evidence TS-37 asks for, and its `label` test shows axe failing on a button whose name is removed.
- **T097 (TS-37).** `tests/e2e/migration-accessibility.spec.ts`: 91 of 91 pass (screens and states at 1440 and 390 px; keyboard walks; dialog focus return; no colour-only signal). The words of each screen are written to `test-results/migration-screen-words.json` for reviewer check RC-F033-RL.
- **T098 (TS-38).** `npm run test:e2e:shots-migration` took 246 pictures (41 screens and states × light, dark, contrast × 1440, 390) into `evidence/pictures/`. `differences.md` has a row for every screen and records five differences (D1 to D5), none fixed. I looked at a sample of the pictures, not all 246. A missing picture or a screen with no row fails the spec's last test (it passed).
- **T099 (TS-39).** `tests/e2e/migration-journeys.spec.ts`: 4 of 4 pass (steward spreadsheet-first; engager OneNote import and confirm; facilitator session with the AI part held; exporter export and replace). The session journey needs the internal-people sync; `global-setup.ts` runs it when a migration spec is named or `MIGRATION_E2E=on`.
- **T100.** `npm run test:perf:migration` passes (both specs and the call-count suite). Batch list 313 to 827 ms, batch page 813 to 824 ms over 3 loads each (budget 3,000 ms; under waiver WVR-PERF-01, no 95th percentile claimed). The first version timed the page frame, not the rows, so its "measure can fail" test failed; it now waits for the first row.
- **T082.** `tests/system/knowledge-ai-proposals.held.test.ts`: 5 tests, all reported as skipped. Held, not passing, not ticked: FR-022, FR-023, the AI part of FR-025, FR-055 and SC-013.
- **T101 not ticked.** The threat map of Round 22 stands (every row names a test). `npm test -- tests/security`: 125 of 126 files pass (818 tests, 2 todo). The one failure is `supplied-list-leak.test.ts`: "Cecily Faraday" appears in the generated `pack.json`. The name entered with F-014's seed, and F-048's supplied list now rejects it. It is not F-033's and is not fixed here: a fix changes an earlier feature's seed and every file generated from it. A person decides.

**Checks (Observed this session).** `npm run build`, `npm run lint` and `npm run type-check` exit 0. `check_residency.py` passed (0 region problems, 12 unrecorded locations); `check_graph_scopes.py` passed (0 problems). `check_traceability.py --feature F-033 --stage implement`: no requirement without a task; without tests only FS-R2-18 and NFR-INT-01 (out of scope in `spec.md`), so the script reports FAILED as in Round 24. `gitleaks`: **not run** (the permission settings require approval for it). **T107 is NOT ticked: the full `npm test` failed (Observed).** 19 files, 26 tests failed in the whole run (about 50 minutes). I fixed the two that this round caused: `tests/unit/environment-profile.test.ts` and `tests/unit/f010-fixture-profiles.test.ts` counted 15 navigation items; they now expect 17 (both pass). Of the rest, re-run on their own: `knowledge-proposals`, `knowledge-injection`, `commitment-reminder-read` **pass** (load-sensitive in the full run). `tests/unit/f009-pack.test.ts` (2 tests) fails on the GEN-009-R13/R14 drift already recorded in Round 13, from F-026's commits, not F-033. `start-command` fails because port 3000 is in use on this computer. The `*-offline`, `local-start*`, `start-background`, `access-started-backend`, `identity-seed-review`, `flows-seed-reconcile` and `earlier-features-on-pack-2-8` failures were seen in the full run only; **not re-run and not diagnosed** (Inferred: machine load, ports, and the F-026 drift above). `tests/system/interaction-request-id.test.ts` (getTimeline: no store call carries the request id) fails alone too; I found no link to this round's files (`duplicates.ts`, `matching.ts`, `check.ts`) but did not prove it. `supplied-list-leak` is the T101 item above.

**Design points for a person.**
1. People who hold only the engager role are refused by the shell route decision on `/knowledge-sessions`, because the item is limited to se_lead and data_steward. If engagers should open a session they take part in, the item's roles need widening (an F-010 profile decision).
2. `RefreshWorkbook` is exported but no page uses it; refresh is covered by the second export and the Replace dialog (UI-10).
3. An exception card that has been acted on stays in the list with no buttons. A reviewer may want it to leave the list.
4. Six tracked files under `test-results/` are rewritten or removed by test runs. They are not part of this change and were not restored (restoring needs approval).

**Plan documents and other files updated.** F-010: `specs/010-web-app-shell/contracts/environment-profile.schema.json`, `shell-answer-key.schema.json`, the eight fixtures in `tests/fixtures/environment-profiles/`, `data/synthetic/answer-key/shell-answer-key.json`. F-048: `specs/048-local-data-pack-at/contracts/required-values.schema.json`. F-033: `architecture/change-requests.md`, `tasks.md` (ticks only), this file, `review/impact.md`. A person re-approves the stale F-010 and F-048 contracts at G5.

## Round 26 (pr feedback 3, continuation): T101 and T107 still blocked

**How to read this change (round 26).** Only this section was added.

**Observed this session.** `npm test -- tests/security/supplied-list-leak.test.ts`: 2 of 3 pass. The failing test finds "Cecily Faraday" in the generated `pack.json` (F-014 seed, rejected by F-048's supplied list). Nothing F-033 wrote contains that name. The name appears only in earlier features' files (`tests/fixtures/name-screening/`, F-052 evidence, `tests/e2e/capture-screenshots.spec.ts`, two security tests).

**Why T101 and T107 are not ticked.** A green security suite needs a change to an earlier feature's seed and every file generated from it. That is outside F-033, so I did not make it. T107 needs the full `npm test` to pass; it cannot while this and the F-026 drift (`f009-pack`) stand. T082 stays HELD (DEC-F033-01) and is not ticked.

**Decision needed from a person:** who changes the F-014 seed (or F-048's supplied list) so `supplied-list-leak` passes, and whether the F-026 pack drift is fixed in the same change.

## Round 27 (implement, continuation): no task ticked, same blockers

**How to read this change (round 27).** Only this section was added.

**Gate check (Observed 2026-12-11):** `python3 governance/scripts/check_gate.py --feature 033 --gate G4` reports G3 STALE only for `data-model.md`, `plan.md`, `research.md`, `threat-model.md` and `contracts/notes-workbooks-ports.md`, the five files T002 told the implementer to update. Expected; a person re-approves at G5. (`uv run ...` and `check-prerequisites.sh` needed approval and were not run.) Open items in the checklists were accepted at the human gate (run instruction).

**Observed this session.** `npm run lint` and `npm run build` exit 0. `npm test -- tests/security/supplied-list-leak.test.ts tests/unit/f009-pack.test.ts`: both still fail. `supplied-list-leak` finds "Cecily Faraday" in the generated `pack.json` (F-014 seed, rejected by F-048's supplied list); `f009-pack` fails 2 of 25 on the generated-versus-committed comparison (the F-026 pack drift of Round 13). Neither is F-033's.

**Open tasks, unchanged.** T082 HELD (DEC-F033-01). T101 needs a green security suite; T107 needs a green full `npm test`. Both need a person to change an earlier feature's seed or the F-026 pack, which every option would do to another feature's data. Nothing else is left to build.

**Not run this session:** `npm run type-check` (started, output not seen), `vitest --changed`, the browser smoke set, the full `npm test`, `gitleaks`, `check_residency.py`, `check_graph_scopes.py`, `check_traceability.py`.

**Decision needed from a person:** as in Round 26.

## Base merge before the code gate (11 Dec 2026)

**How to read this change.** `chore/sdd-factory-setup` (501 commits, pack 2.23.0) was merged into the F-033 stage branch.
Generated data took the base side and was then regenerated with `npm run generate`. Lists, registries, route tables,
`App.tsx`, `Shell.tsx`, the navigation catalogue and test lists keep both sides, base entries first.

- **Pack version:** F-033 moves from 2.18.0 to **2.24.0**, the next free minor above the base's 2.23.0
  (`tests/helpers/pack-version.ts` now has `BASE_PACK_VERSION = "2.23.0"`). The F-033 tests that named 2.18.0
  (`pack-version-migration`, `notes-workbooks-seeds`) now take `PACK_VERSION` from that helper.
- **Port move, DEC-F033-MERGE-01:** the base holds 3449 (F-027 reports mock) and 3450 (F-037 consultation portal mock).
  The notes mock (SYS-005, CON-06) moves to **3453** and the workbooks mock (SYS-022, CON-07) to **3454**: the two
  `DEFAULT_*_MOCK_PORT` values, the CON06 and CON07 simulated-address defaults, the two mock `SPEC.md` files, the
  `PortPlan` comment and section 27 of the architecture document. The hashed plan documents (ADR-F033-07, CON-06.md,
  CON-07.md, `notes-workbooks-ports.md`, the two Graph contracts, `research.md`, `quickstart.md`, `tasks.md`, the mock
  specifications) still say 3449 and 3450; they are left for a person.
- **Records-mock rule renumbered:** the base took RS-25 to RS-28 (F-024, F-020). F-033's proposal-decision rule moves
  from RS-25 to **RS-29** (`record-rules.ts`, `description.ts`, `SPEC.md`, `records-mock-rules.test.ts`,
  `migration-record-tables.test.ts`).
- **Seed routing renumbered:** the base took R12 to R14 (F-037, F-040). F-033's notes and workbooks routing rules move
  from R12 and R13 to **R15** and **R16**; no code names them.
- **Architecture document:** F-033's section moves from 21 to **27** (the base holds 21 to 26).
- **Access model:** F-033's grants are kept beside F-027's `personal-view` grants. The engager's export stays
  `own-saved-view` (CR-F033-02 E), which still allows nothing. F-027 has now built saved views (`personal-view`), so
  whether `own-saved-view` should now mean an F-027 Personal View is **a decision for a person**; nothing was changed.
- **Name clash:** the base has `exportRouteOf` (F-027 dashboard export); F-033's list export route is imported as
  `listExportRouteOf` in `server.ts`. The paths do not overlap (`/api/v1/exports...` and `/api/v1/dashboards/...`).
- **Seed reviews needed (not written):** the regenerated pack asks for directory review `GEN-030` and change-records
  review `GEN-009-R20` (both pack 2.24.0). They are the product owner's to write.

## Fix: note and transcript texts name cast people by reference (11 Dec 2026; FR-015, SYN-SAF-01)

**Defect.** `PLANNED_PAGES` and `TRANSCRIPT_LINES` in `data/synthetic/migration-answer-key.ts` wrote cast display names
as literal text (for example the planned name of GOV-001 in NOTE-001), and the ARIA history rows wrote a fixed staff
email made from a planned name. A build with a supplied name list replaces or rejects planned candidates, but these
literal names still reached the pack, so `tests/security/supplied-list-leak.test.ts` failed.

**How to read this change.**
1. `data/synthetic/migration-answer-key.ts`: `withCastNames` (new, beside `castById`) replaces `{GOV-001}` with the
   name the screened cast holds and `{EVO-001.given}` with its given name only. The page texts and transcript lines now
   hold only these references. The history rows' staff email is made from the cast name of EVO-001. Every expected
   value (castPersonId, roles, topics, organisations) is unchanged.
2. `data/synthetic/notes-items.ts` and `data/synthetic/migration-items.ts`: the page text and the transcript pass
   through `withCastNames` with the cast of the build; `createNotesItems` now takes the cast, and `generate-pack.ts`
   passes `registerInputs.cast`, the same screened cast the workbooks and ARIA files already use.
3. `tests/unit/migration-cast-references.test.ts` (new): the case table holds no cast name, and the names of a renamed
   cast reach the notes page, the transcript and the history file.

No existing helper fills cast names into free text (other generators read `inventedName` from the cast directly), so
one small function was added. Organisation names are not screened (`name-screening.ts`: organisation is never used),
so they stay literal. The default build gives the same names as before: `npm run generate` changed no output.

**Observed results.**
- Before: `supplied-list-leak.test.ts` exit 1 (1 failed, 2 passed: a rejected candidate name in `pack.json`); the new
  unit test exit 1 (3 failed).
- After: both exit 0 (6 passed). `npm run generate` twice: exit 0, no generated file changed. `npm run validate`
  exit 0. `tsc --noEmit` exit 0. `npm run lint` exit 0.
- Leak, `f009-pack` and the 32 migration, notes and onenote test files outside `tests/system`: 29 files passed, 5
  failed. Four need a started system, which stops on the missing seed review record `GEN-030`. One,
  `notes-workbooks-mock-boundary`, fails on ports 3449 and 3450 in `infra/profiles/proposed/public-sources.simulation.json`,
  a file this fix does not touch (from the base merge port move).

**Open item for a person.** The ARIA and S&E rows also hold invented names of people who are not in the cast (the new,
unverified contacts, for example in ARIA-P-006 and R3). They are not drawn through name screening, so a supplied list
does not check them. Whether they should be is a decision for a person.

## Fix: new-contact names pass name screening like cast names (FR-015, SYN-SAF-01)

Coordinator decision (DLG-001, restrictive): every person name the pack writes goes through the same screening as the
cast names. This closes the open item above.

**How to read this change.**
1. `data/synthetic/migration-answer-key.ts`: `NEW_CONTACTS` lists the seven new contacts by source row key (ARIA-P-006,
   -007, -008, -011, -012, R3, R4), each with its planned name as first candidate and a name group to draw from.
   `withNewContacts` adds them to the cast through `chooseName`, with the same list, resources and accepted names as the
   cast, so a rejected planned name is replaced by a seeded draw (FR-012). `newContactCells` writes the chosen first
   name, surname and work email into the rows. The older ARIA email of GOV-008 (ARIA-P-010, `a.lyndon`) is now made
   from the screened cast name too. No expected value or id changes.
2. `data/synthetic/generate-pack.ts`: the migration key, notes pages, workbooks and ARIA files are built with that cast.
3. Tests: `tests/security/supplied-list-leak.test.ts` puts one new-contact name (ARIA-P-006) in the supplied list and
   searches every output and the console for its two parts with any short separator (cells, CSV, email);
   `tests/unit/migration-cast-references.test.ts` passes the renamed cast through `withNewContacts`.

As for F-043's simulation cast, the new contacts' rejections are not added to the pack's screening counts, so the
default build is unchanged: the planned names pass the test list and `npm run generate` changed no output. A
replacement name is screened against the list and the cast's full names only; it is not also kept apart from a cast
person with the same surname and initial (a rare draw, only in a supplied-list build).

**Observed results.**
- Before: `supplied-list-leak.test.ts` exit 1 (1 failed, 2 passed: the new-contact name in `migration/aria-people.csv`).
- After: leak and cast-references tests exit 0 (6 passed). See the commit for the full check list.

## Fix: earlier tests at the code gate, after the base merge (pack 2.24.0)

Each failed alone and passed on the base. Each cause is a change F-033 makes by design; no F-033 code changed. Each
earlier test now leaves out exactly that change, the way the test already left out F-020 or F-027 changes.

| Test | Cause | Change |
|---|---|---|
| `ai-capture-pack-safety` fr_038 (2) | FR-053 raises the pack to 2.24.0; the F-020 test held the literal 2.23.0 | uses `PACK_VERSION` (DEC-F028-01) |
| `accountability-pack` fr_018 | PACK-SET-012 hidden field (CR-F033-01 D), `aria-extract` source of PACK-PER-3026 and PACK-ORG-3025 (CR-F033-06 E) | `withoutF033Changes` on both sides, as commitment-pack fr_032 |
| `document-pack` syn_chk_02 | the same three, and PLANT-ACCESS-011 and 012 replaced (T024) | plants left out by id; the three taken back before the hash; new digest taken from the base pack the same way and matched (Observed) |
| `document-pack` fr_030 | the addresses are in WB-SE-MASTER and WB-EARLIER-EXPORT (spec: `se-contacts` Work email), not in a hub record; PACK-COM-8060 was only the first item printed | notes pages and workbooks left out by kind, as F-037 and F-020 items; `migration-pack-safety` syn_saf_01 checks their domains |
| `messaging-seed` t_seed_07 | sys-005, sys-022 (T024), sys-006 (the three values), sys-001 and sys-001-changes (GEN-030, GEN-009-R20); five new required values (T025 F) | those fingerprints and volumes re-recorded as DEC-F020-MERGE-02; the script refused any other change |
| `local-start-simulation` | ADR-F033-07 serves sys-005 and sys-022 by `onenote-notes` and `excel-workbooks` | two entries in the seed-to-part map, as F-037 and F-040 |
| `document-offline`, `accountability-offline` | they run `document-pack` and `accountability-pack` | none of their own |
| `knowledge-injection` sc_006 (found in the re-run) | F-033 code: the fifth transcript stored in one run had its labels throttled (label connector limit), so the attach door gave 503 | `knowledge-doors.ts` stores through `storeWithLabelPacing`, as F-024 doors do. Not changed: `capture/onenote-page.ts` also calls `storeDocument` directly but ignores label failures, so it does not fail; a person may want the same pacing there |

**Observed (11 Dec):** `npm run generate` twice (no file changed), `npm run validate`, `tsc --noEmit`, eslint and the
token check exit 0 (`npm run lint` cannot find `./node_modules/.bin` in a worktree; its two steps were run through npx).
The seven files above, `f009-pack`, `supplied-list-leak` and the 36 non-system migration, notes, workbooks and knowledge
files: 43 files, 581 passed, 1 skipped, exit 0. `document-offline` (9) and `accountability-offline` (7) pass, exit 0. The
three knowledge system files pass (40).
