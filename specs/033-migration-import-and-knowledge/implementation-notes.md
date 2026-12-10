# Implementation notes — F-033

## How to read this change (interim; T106 completes it)

Round 2 reached T001, T002, T004 and T011 of 107. Read in this order: `tests/contract/migration-contract-files.test.ts` (T001); the plan-document edits listed under "Plan documents updated"; `tests/unit/migration-access-rules.test.ts` then `packages/access-model/role-rights.ts` and `decide-action.ts` (T004, T011: the new conditions and `ONLY_CONDITION_ON`); then the earlier tests changed for part E. Nothing else is built. T003 is not ticked (no baseline test count).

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
