# Implementation notes — F-042

## pr-feedback-2 round (G10 restart at T019, 2026-12-18)

Every task is now ticked. Nothing was committed (apply-feedback rule 4); the coordinator or a person commits.

**Rulings applied**
1. **CR-F042-04** written in `plan.md` (change requests). It covers exactly the three contract edits: `data-warehouse.openapi.yaml` (`interactionType` enum to pattern, commitment `status` enum, risk `escalatedOn` nullable) and `reporting-tool.openapi.yaml` (commitment `status`, `escalatedOn`). No other contract change. G3 is STALE for those two files and `plan.md`; the product owner re-approves at the code gate.
2. **OI-F042-EXPORT (fail closed).** The F-006 role table is unchanged: the engager keeps `own-saved-view`, which exports nothing. `data/synthetic/wider-answer-key.ts` lost its two "engager" clauses and the push's table-level pre-check, then `npm run generate` rewrote `export-expectations.json` (and `answer-key.json`): `CT-WH-LOAD-OWN` for own-G now has 0 rows and `notExportableCount` 272; `CT-RP-PUSH-OWN-NARROWER` is `not_allowed`/`EXPORT-PARTIAL` with count **126** (was 125). T-EXP-02 (`wider-backends-export-logging.test.ts`) and the own-G count in T-RP-09 (`report-push.test.ts`) are real tests, no longer `it.skip`; three `wider-answer-key.test.ts` cases follow the key. **For the product owner:** if engagers should export their own commitments, that is a change to F-006's role table, made by its owner; this feature would then regenerate its key.
3. **OI-F042-ESCALATEDTO (not decided).** The plan maps `escalatedTo` as a uuid with class general-personal (the stricter class); the canonical field holds `elt` or `board` (class general). The plan's mapping, the class and the mapping test's `KNOWN_DRIFT` entry are kept. It does not block T038.
4. **T038**: full `npm test` is **not run** (coordinator gate suite at G5, WVR-E2E-01). Spectral and gitleaks are **not run** (a person's).

**Observed this round**: `wider-answer-key`, `wider-backends-export-logging`, `report-push` (34 pass); `warehouse-load`, `wider-backends-blocked`, `warehouse-load-security` (16 pass); the other key readers and probe tests, 11 files (94 pass); `npm run lint`, `type-check`, `build` pass; `check_residency.py` and `check_graph_scopes.py` pass; `check_traceability.py --feature 042 --stage implement` passes. Browser smoke set: **not run**.

**T038 NFR rows** (`nfr-verification-plan.md`): every row's tests are in the suites above or the earlier targeted runs in the G5 pack §4 (Observed there, not re-run in full this round). Not built here, with owner: NFR-INT-02 (live is out of scope; product owner), NFR-INT-11 (mocks are early warning; real product evidence later), NFR-INT-12 and SIM-CON-09 (certification before live), SIM-MCK-02 (F-011), SYN-SEED-06 (F-019), SYN-EXT-05 (when a product is named), NFR-AI-11 and NFR-AI-12 (no AI runs in the hub or a mock; WVR-002; the approver decides). The integration console sample calls of SC-011 are F-047's.

**Plan documents updated (this round)**: `contracts/data-warehouse.openapi.yaml` and `contracts/reporting-tool.openapi.yaml` (the edits of the pr-feedback-1 round, now under CR-F042-04, named by this decision as plan documents the implementer was told to update); `plan.md` (CR-F042-04 added).

## How to read this change (pr-feedback-1 round)
Work was **partial** then (T019 and T038 open); both are now done, see above. The Stop notes below are history, cleared by the G10 restarts.

Read in this order, then the older list further down:
1. The shared guard `connectors/shared/wider-guard.ts` (limiter, retries, breaker) with `tests/unit/wider-backends-limits.test.ts`, then the three connectors (`connectors/data-warehouse/`, `reference-database/`, `reporting-tool/`, each with a `SPEC.md`), then `connectors/shared/export-row-rules.ts`.
2. The three mocks (`mocks/data-warehouse/`, `reference-database/`, `reporting-tool/`) and `mocks/shared/wider-backend-core.ts`.
3. The gateways: `services/bff/src/exports/warehouse-load-gateway.ts`, `report-push-gateway.ts` with `report-audiences.ts` and `config/report-audiences.json`, and `services/bff/src/reference-data/` with `api/reference-data.ts` (the only route).
4. The probe doors: `mocks/ring-fence-probe/wider-backend-doors.ts`, and the small hooks in `probe.ts` and `door-registry.ts`.
5. The offline run: `vitest.wider-offline.config.ts` and `tests/integration/wider-backends-offline.test.ts`.

## Older reading order (first rounds)
Work was **partial** then: T001 to T007, T035 and T039 done. Read the change in this order:
1. `tests/contract/wider-backend-contracts.test.ts` and `scripts/local-system/served-contracts.ts` (T002): the six contract files load, and the four OpenAPI files are listed as not served by the hub.
2. `connectors/shared/readiness.ts`, `connectors/shared/load-checksum.ts`, `mocks/shared/person-token.ts` (T004), each with its test in `tests/unit/` (T003). They are small, new, and used by all three connectors.
3. `services/bff/src/access/access-exports.ts` (T006) with `tests/unit/access-exports.test.ts` (T005). It is F-006's export path for a load or push: role step, store read as the person, second check, export right row by row, never-held log. The only edit to an existing F-006 file is two optional inputs on `ReturnedRows` in `access-logging-steps.ts`.
4. `tests/helpers/answer-key-cases.ts` (T039): the count-and-fail-on-zero helper later tests use.

No seed, generator, mock or connector was changed. Nothing was committed.

## Progress
- T001 2026-12-18: base `npm run build`, `lint`, `type-check`, `generate`, `validate`, `reconcile` all passed (Observed). `probe` ran: `result=incomplete`, with recordDoors and assistantDoor `not-tested` and the three tested doors `pass` (base state, not an F-042 effect). Full `npm test` not run, as the G10 restart decision says (the coordinator runs the gate suite at the pr gate).

- T002 2026-12-18: `npx vitest run tests/contract/wider-backend-contracts.test.ts tests/contract/served-contracts.test.ts` passed, 13 tests (Observed). Spectral is not installed, so T038's Spectral run is `not run`; a person runs `quickstart.md` step 9a.

- T035 2026-12-18 (DONE after the G10 restart decision of 18 Dec 2026, which allowed option 1 of the stop note below; the stop note is history): red run seen again (`BASE_PACK_VERSION` 2.31.0 made `register-pack-items` and `generator-access-pack` fail: expected 2.32.0, received 2.31.0). Then `packVersion` 2.32.0 in `pack.json` (the three schema `const` lines were committed in 7e4a6800), `reviewRecordId` GEN-009-R25 in `directory-changes.json`, the literal 2.32.0 in `capture-pack.test.ts`, `activity-pack.test.ts` and `every-change-kind.yaml`. `npm run generate`, `validate` and `reconcile` pass (Observed). The seeds changed only in their version and the hashes derived from it (Observed by diff). `npx vitest run --changed HEAD` (no local `main` ref exists in this checkout, so HEAD was the base): the version tests pass; 65 files fail only with "The seed GEN-035 has no review record yet" for `governance/approvals/004-sign-in-with-entra/directory-review-GEN-035.yaml` (and the two GEN-009-R25 and directory records the driver writes under WVR-SEED-01). **Expected-blocked, pending the driver's seed record** (G10 decision). `ai-capture-pack-safety.test.ts` times out at the 5 s default under load and passes (12 tests) with `--testTimeout=60000`: slow, not changed by this task. Full suite not run (G10 decision). The pre-existing text below about `main`: not used. The earlier red run: the original note follows. The red run was seen (`BASE_PACK_VERSION` set to `2.31.0` failed 10 tests in `all-seeds-pack-version`, `pack-version-migration`, `capture-pack` and `activity-pack`). Then `packVersion` 2.32.0 made `npm run generate` fail with `directory-changes-answer-key-invalid`, because three schema files of other features pin the version with a `const`. Both edits were reverted, `npm run generate` was re-run at 2.31.0 and succeeds, and the tree holds no T035 change.
- T003 and T004 2026-12-18: `npx vitest run tests/unit/connector-readiness.test.ts tests/unit/load-checksum.test.ts tests/unit/person-token.test.ts` passed, 29 tests (Observed). `npm run lint` and `npm run type-check` pass. The shared parts were added to `connectors/shared/readiness.ts` (plus `processingLocationOf`, which T-LOC-01 needs), `connectors/shared/load-checksum.ts` and `mocks/shared/person-token.ts`.
- T005 and T006 2026-12-18: `npx vitest run tests/unit/access-exports.test.ts` passed, 17 tests (Observed). F-006's suites `access-export-create-log`, `access-events-and-receipts`, `access-role-matrix`, `access-counts`, `access-canary-sweep` and `access-ring-fencing-pack` pass unchanged (36 passed, 1 todo). `npm run lint` and `npm run type-check` pass.
- T007 2026-12-18 (tests only, red by design): `npx vitest run tests/unit/wider-backend-seeds.test.ts tests/contract/wider-backend-seed-schema.test.ts tests/contract/seed-routing.test.ts tests/integration/mock-seed-loader.test.ts tests/unit/test-plants.test.ts` gives 19 failing tests that name the missing generator work (no `reference-row` kind, no R17 to R19, no `mustExclude`/`hubRecord`, no test items, sys-016 holds 20 commitments not every interaction, commitment and risk) (Observed). The tests that pass at once are pure checks of the shared helper `tests/helpers/wider-seed-counts.ts` fed a deliberately broken seed (A-08, 300 rows, A-06 minimums), the profile refusing a bad `rowId`, and the existing assertions of the three changed tests; none is weakened. `npm run lint` and `npm run type-check` pass (Observed). T008 turns the 19 green.
- T039 2026-12-18: `npx vitest run tests/unit/answer-key-cases.test.ts` passed, 5 tests (Observed). The helper takes cases from the caller and reads no answer key itself.

## Stop note (G01) — T035 needs a person's decision

**Needs input.** Feature F-042, stage implement, task T035, branch `sdd/F-042`.

- **What blocks it (Observed):** the pack version 2.31.0 is pinned by `const` in `specs/006-access-model/contracts/access-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/directory-change-records.schema.json` and `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`. The generator reads them, so `packVersion` 2.32.0 cannot generate until all three say 2.32.0. Earlier bumps (F-015's 08958894) edited these files too. The guardrails say "Do not edit other features' `specs/` directories", and the permission check refused the edit, so I did not make it. Neither T035 nor `plan.md` lists these three files.
- **Also needed with them (from the F-015 precedent):** `data/synthetic/config/directory-changes.json` (`reviewRecordId` GEN-009-R24 to the next id), `tests/scenarios/f009/every-change-kind.yaml`, the literal `2.31.0` in `tests/unit/capture-pack.test.ts` and `tests/integration/activity-pack.test.ts`, and `docs/architecture/architecture.md`. These are not other features' `specs/`, so I can do them once the three schemas are decided.
- **Options:**
  1. A person (or the coordinator under DLG-001) allows the one-line `const` change in those three schema files for the bump. *Recommended: it is the same change every earlier bump made, and it changes no access rule.*
  2. Keep 2.31.0 for F-042 and drop FR-028's bump (a plan change, G3).
- **Done meanwhile:** every task that does not depend on the pack version (T003 to T006, T039) is built first. T007 onward needs the new seeds, so the run stops after them.
- **Next human action:** choose option 1 or 2, then restart implement at T035.

## Stop note (G01) — T008 needs a person's decision on the pack contract

**Needs input.** Feature F-042, stage implement, task T008 (unticked), branch `sdd/F-042`. Last safe state: commit `7e4a6800`; the working tree holds T007 (ticked) and the T008 work described below, which builds and type-checks but leaves other features' tests red (listed below). It is not a clean state.

- **What blocks it (Observed):** T008 adds the pack item kind `reference-row` (CR-F042-01, data-model §8). `tests/contract/local-pack.test.ts` ("passes contracts/local-pack.schema.json") now fails with 300 errors `$.items[n].kind: not one of the allowed values`, because the kind list in `specs/048-local-data-pack-at/contracts/local-pack.schema.json` (line 36) does not name it. That file is another feature's public contract (F-048). Neither `plan.md`, `data-model.md` nor T008 lists it, and T008 may not edit another feature's `specs/`. AGENTS.md says a schema change needs an ADR and a G3 change request.
- **Options:**
  1. A person allows one additive change: `reference-row` added to the `kind` list of `specs/048-local-data-pack-at/contracts/local-pack.schema.json`. *Recommended: F-022, F-033, F-034, F-035 and F-040 each added their kinds to this same list the same way (Observed in git history), the change only widens what the schema accepts, and no other contract changes.*
  2. Do not add a pack kind: carry the 300 rows under an existing kind such as `export`. This departs from CR-F042-01, routing rule R17 (`reference-row` to `SYS-025`) and T-SEED-06, so it is a plan change (G3).
- **Next human action:** choose option 1 or 2, then restart implement at T008.

**What T008 already has (Observed, `npm run generate`, `validate`, `reconcile` pass; `npm run type-check` and `lint` pass):**
- `data/synthetic/reference-rows.ts` (300 rows: 60 projects, 240 sites; Retail-facing only 30, Sensitive 36, retired 24; both tables hold one of each), `data/synthetic/wider-backend-forms.ts` (the three seed forms, the `own-G` commitment, the eight-class items), `types.ts` (kind `reference-row`), `derive-seeds.ts` (routing by `scopes` and a list of levels; seed build; reconciliation), `config/seed-routing.json` (R7 on `SYS-017` only; R17 to R19; `CON-25` to `SYS-025`), `generate-pack.ts` (the new items go last in the pack).
- The T007 tests pass except `tests/integration/mock-seed-loader.test.ts` "makes no generic part for sys-016, sys-025 or sys-026", which needs the three mocks of T014 to T016 and so stays red until then (by design of T007; not a defect).
- By diff against the working tree before T008: every seed other than `sys-016`, `sys-025`, `sys-026`, `sys-006` (one added row, the `own-G` commitment) and `sys-008` (its report rows are derived from the records seed, so the new row shifts the `RPT-RSK-…` ids) is unchanged apart from the version. `sys-001.json` and `directory/generation-log.json` are unchanged by T008, so the T035 generation ids still hold (the review-record comparison stays for a person to confirm once those records exist).
- **Other features' tests that now fail because of T008 (each expectation to be updated and recorded once option 1 or 2 is chosen):** `tests/contract/local-pack.test.ts` (the kind, above); the `own-G` commitment adds one commitment to the records seed: `tests/integration/accountability-pack.test.ts` (108 to 109 commitments; base seed byte-for-byte), `tests/integration/commitment-pack.test.ts` (109 to 110), `tests/integration/activity-pack.test.ts` and `relationship-pack.test.ts` (interaction answer key `commitmentOrder` gains the new id), `tests/integration/document-pack.test.ts` (hash of the earlier items), `tests/unit/framework-pack-items.test.ts`, `tests/unit/messaging-seed.test.ts` ("the other 24 seed files"), `tests/unit/records-mock-access-decision.test.ts`, `tests/system/earlier-features-on-pack-2-8.test.ts`. Not classified yet: 111 further lines mention the missing directory review record (the known T035 block), and some timeouts under load.
- Not done for T008: the per-feature expectation updates, the "how" of the test items in notes below, answer-key entries (T009), `generate` re-run after the pending T035 review records exist, and ticking T008.

**How the test items are seeded (T008, ASSUMPTION, for the answer key at T009):** the `own-G` commitment is a hub-only `hub-commitment` pack item `PACK-REF-90001` (renamed from `TESTITEM-OWN-G-COMMITMENT` in pr-feedback-3 so it fits the records-seed id pattern; row id `5eed0005-0000-4000-8000-00000f042001`, responsible `0e5a1000-0000-5000-8000-e0c390ef7dae`), routed to `SYS-006` by R10 and added to `SYS-016` and `SYS-026` by the generator. The eight-class items are `PACK-REF-90016`, `PACK-REF-90025` and `PACK-REF-90026` (formerly `TESTITEM-EIGHT-CLASS-SYS-016`, `-SYS-025`, `-SYS-026`) (kind `export`, or `reference-row` for `SYS-025`), each holding its eight fields in `mockSeedForm.eightClassFields`; they are not `mustExclude`, and no fault fixture copies them.

## T001 base values (Observed)
- `packVersion` in `data/synthetic/config/pack.json`: `2.31.0` (T035 gives `2.32.0`).
- Highest routing id in `seed-routing.json`: R16 (new rules R17 to R19).
- Files in `data/synthetic/seeds/`: 25.
- Ports 3443 to 3454 taken in `scripts/local-system/system-definition.ts`; 3455, 3456, 3457 free.
- SYS-016, SYS-025, SYS-026 in the integration catalogue: `data_classes: []`, `residency: "<must be Australia>"`, `status: "not_approved"` (unchanged; no G01 needed for this).
- `DECISIONS.md`: DEC-F042-OI01 present; WVR-PERF-01 present.
- Six requester ids of `test-strategy.md` (`exec-S`, `exec-R`, `net-G`, `net-G2`, `retail-G`, `own-G`) are each found once in `data/synthetic/generated/seeded-hub-users.json` (Observed, DEC-F042-19).

## First failing run
| Task | Test | Command | Failure seen |
|---|---|---|---|
| T039 | `tests/unit/answer-key-cases.test.ts` | `npx vitest run tests/unit/answer-key-cases.test.ts` | `Cannot find module '../helpers/answer-key-cases'`: the file failed to load, no tests ran |
| T005 | `tests/unit/access-exports.test.ts` | `npx vitest run tests/unit/access-exports.test.ts` | `Cannot find module '../../services/bff/src/access/access-exports'`: the file failed to load, no tests ran |
| T003 | `tests/unit/connector-readiness.test.ts`, `load-checksum.test.ts`, `person-token.test.ts` | `npx vitest run tests/unit/connector-readiness.test.ts tests/unit/load-checksum.test.ts tests/unit/person-token.test.ts` | `Cannot find module '../../connectors/shared/readiness'` (and the same for `load-checksum` and `mocks/shared/person-token`): 3 files failed, no tests ran |
| T007 | `tests/unit/wider-backend-seeds.test.ts`, `tests/contract/wider-backend-seed-schema.test.ts`, `tests/contract/seed-routing.test.ts`, `tests/integration/mock-seed-loader.test.ts`, `tests/unit/test-plants.test.ts` | `npx vitest run` on those five files | 19 tests fail: e.g. `SYS-016 profile: expected [ …(773) ] to deeply equal []` (T-SEED-02), `the warehouse seed holds a tagged restricted item: expected undefined to be defined`, `ran 0` style failures of the own-G and eight-class lookups, and `expected [...] not to contain "mock-SYS-016"` for the generic part list |
| T002 (T-CTR-00, regression guard) | `tests/contract/wider-backend-contracts.test.ts` | `npx vitest run tests/contract/wider-backend-contracts.test.ts` | Regression guard: the contracts already exist, so it passes at once. Its one mutation (a `$ref` changed to `NoSuchSchema` in a temporary copy) is a test in the file and is reported by name. `served-contracts.test.ts` failed before the four paths were listed (4 unlisted files), then passed. |
| T009 (T-KEY-01, T-KEY-02) | `tests/unit/wider-answer-key.test.ts`, `tests/unit/export-checksum.test.ts` | `npx vitest run tests/unit/wider-answer-key.test.ts tests/unit/export-checksum.test.ts tests/unit/answer-key-isolation.test.ts` | `Cannot find module '../../data/synthetic/export-checksum'`: both files failed to load, no tests ran. `answer-key-isolation.test.ts` also failed on `interactionType must not be a key in data/synthetic/seeds/sys-016.json` (the warehouse row has that field by contract; exemption added, listed below) |
| T009 (T-KEY-03, regression guard) | `tests/unit/answer-key-isolation.test.ts` | same command | Passes at once (nothing under `services/`, `connectors/`, `mocks/` reads a key). Mutation, run once and reverted: the scan's own check line `import key from "../../data/synthetic/answer-key/answer-key.json"` must match; the test asserts that it does, and it fails if the pattern is weakened to not match it |

## Decisions taken by default
- ASSUMPTION (T005/T006): the role step refuses a role that holds no export grant on business records (administrators, support). The engager's `own-saved-view` grant passes the role step and is refused row by row, so `readChangesForExport` and `readSnapshotForExport` return success with `records: []` and `notExportableCount` above 0 for an engager. They do not log that refusal. The load and push gateways (T020, T028) return the refusal and log it once, so the push's `EXPORT-PARTIAL` writes exactly one refusal entry (T-RP-09). Option chosen because the alternative (logging in the read) would write two entries on a push. The gateway tasks add the small helper that writes it.
- ASSUMPTION (T005/T006): a record the store gave the person but the hub's own rule refuses (`access.mismatch`) is dropped and is not counted in `notReadableCount`, which counts `not_found` reads only, as data-model section 2 says.
- ASSUMPTION (T006): `ExportAudience` (scopes and highest sensitivity) is defined in `access-exports.ts` as a structural type. T028's `ReportAudience` from `report-audiences.ts` has the same two fields and is passed as is.

## Plan documents updated
- T035: `tests/helpers/pack-version.ts` (`BASE_PACK_VERSION` 2.31.0), `data/synthetic/config/pack.json`, `data/synthetic/config/directory-changes.json`, regenerated `data/synthetic/seeds/`, `answer-key/`, `generated/`, `directory/generation-log.json`, `inputs/`. Three other-feature schema files (by decision, one `const` line each, for their owners to accept at merge): `specs/006-access-model/contracts/access-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/directory-change-records.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`. Pack number may clash with F-030 and F-031 (both take 2.32.0): the second to merge renumbers.
- T006: `services/bff/src/access/access-logging-steps.ts` (two optional inputs, `neverHold` and `totalRows`, on `ReturnedRows`; existing callers pass neither and behave as before) and the new `services/bff/src/access/access-exports.ts`. Both are F-006 files named by CR-F042-03.
- T002: `scripts/local-system/served-contracts.ts` lists the four F-042 contracts as excluded; T024 moves `reference-data-bff.openapi.yaml` to the served list.
- Restart 2026-12-18 (continuation run): T008 stop note below is still true (Observed: `reference-row` is absent from `specs/048-local-data-pack-at/contracts/local-pack.schema.json`; the G10 decisions of 18 Dec 2026 allow only the three T035 schema `const` lines). T009 to T038 all need the T008 seeds, so none was started. No task ticked this run; no tests run.

## Verification failure round (fix-failures, 2026-12-18)

No code changed. Verification failed in 9 files. Each failure traces to a block recorded above, and fixing it needs a person's decision (Observed by re-running `commitment-pack`, `timeline-merge` and `register-write-faults`).
- **Missing directory review record:** `register-write-faults` (33 failures) and the other failures that stop at "The seed GEN-035 has no review record yet" (`governance/approvals/004-sign-in-with-entra/directory-review-GEN-035.yaml`). That path is human-owned; the driver writes the record under WVR-SEED-01.
- **T008 `own-G` commitment (109 to 110 commitments):** expectations in `commitment-pack`, `accountability-pack`, `timeline-merge`, `activity-pack`, `relationship-pack`, `document-pack`, `framework-pack-items`, `admin-pack` and `interaction-form-recovery`. Updating them is the "per-feature expectation updates" listed in the T008 stop note, to do once a person picks option 1 or 2 there.
- I did not edit these other-feature tests. Doing so before that decision would be a guess.
  (Superseded by the pr-feedback-1 round below: the G10 restart at T008 allowed the changes and they were made.)

## pr-feedback-1 round (T008 to T037, continuation run)

### First failing runs (T017 to T033, test first)
| Task | Test files | Failure seen before the code |
|---|---|---|
| T017 | `tests/unit/warehouse-connector.test.ts`, `warehouse-mapping.test.ts`, `warehouse-row-rules.test.ts`, `tests/integration/warehouse-connector-mock.test.ts` | Cannot find module `connectors/data-warehouse/*` (files failed to load) |
| T019 | `tests/integration/warehouse-load.test.ts`, `tests/security/warehouse-load-security.test.ts` | Cannot find module `warehouse-load-gateway` |
| T021 | `tests/unit/reference-database-connector.test.ts`, `tests/integration/reference-database-connector-mock.test.ts` | Cannot find module `connectors/reference-database/*` |
| T023 | `tests/integration/reference-read.test.ts`, `reference-read-slow.test.ts`, `tests/security/reference-read-security.test.ts` | Cannot find module `reference-data-gateway`; route absent |
| T025 | `tests/unit/reporting-connector.test.ts`, `reporting-mapping.test.ts`, `tests/integration/reporting-connector-mock.test.ts` | Cannot find module `connectors/reporting-tool/*` |
| T027 | `tests/integration/report-push.test.ts`, `tests/unit/report-audiences.test.ts` | Cannot find module `report-push-gateway` and `report-audiences` |
| T029 | `tests/unit/wider-backends-limits.test.ts`, `tests/integration/wider-backends-faults.test.ts`, `wider-backends-rate.test.ts` | Cannot find module `connectors/shared/wider-guard` (see the lapse below) |
| T031 | `tests/unit/wider-backends-modes.test.ts`, `wider-backends-data-classes.test.ts`, `tests/security/wider-backends-test-record.test.ts`, `wider-backends-web-isolation.test.ts`, `wider-backends-tls.test.ts` | The sandbox, live and T-BLK-03 cases failed against the first settings (see the lapse below) |
| T033 | `tests/integration/wider-backends-probe.test.ts`, `wider-backends-probe-mutation.test.ts` | Cannot find module `wider-backend-doors` (see the lapse below) |
| T036 | `tests/integration/wider-backends-offline.test.ts` | Both tests failed: `vitest.wider-offline.config.ts` did not exist ("Could not resolve"). The planted fixture then fails the run with "Outbound network is blocked"; the real run passes |

**Test-first lapses (Observed, recorded honestly):** the shared guard, the CON-26 sandbox settings and the probe module were written before their tests. For the guard and the sandbox rule a mutation run was made afterwards (a removed limit, a removed sandbox check: the tests failed). For the probe, `wider-backends-probe-mutation.test.ts` is the T033 mutation (removing the reference backend filter, with the mock's `accessFilterOff`, gives a `reference-row-outside-scope` finding).

### Threat model to tests (T036; each threat has a control and a pass and fail test)
| Threat | Test ids | Files |
|---|---|---|
| S-01 service identity | T-ID-01, T-ID-02 | `tests/helpers/wider-identity-cases.ts` used by the three `*-connector.test.ts` and `*-mock-security.test.ts` files |
| S-02, S-04 tokens | T-ID-02, T-ID-03 | `tests/security/warehouse-mock-security.test.ts`, `database-mock-security.test.ts`, `reporting-mock-security.test.ts` |
| S-03 no user or role | T-DB-07 | `tests/security/reference-read-security.test.ts` |
| T-01 tampered reply | T-CTR-01, T-FLT-04, T-RP-04 | `tests/integration/*-mock.test.ts`, `wider-backends-faults.test.ts`, `report-push.test.ts` |
| T-02 injected parameter | T-DB-03 | `tests/unit/reference-database-connector.test.ts`, `tests/integration/reference-read.test.ts` |
| T-03 test record | T-BLK-03 | `tests/security/wider-backends-test-record.test.ts` |
| T-04 replay | T-WH-05, T-WH-09 | `tests/integration/warehouse-load.test.ts` |
| T-05 partial push | T-RP-08, T-RP-09 | `tests/integration/report-push.test.ts` (own-G count in T-RP-09 is a named skip, open question A) |
| R-01 unnoticed failure | T-WH-04, T-RP-04, T-FLT-03 | `warehouse-load.test.ts`, `report-push.test.ts`, `wider-backends-faults.test.ts` |
| R-02 export not logged | T-EXP-03, T-EXP-04 | `tests/integration/wider-backends-export-logging.test.ts`, `tests/unit/access-exports.test.ts` |
| I-01, I-02 rows outside access or audience | T-WH-09, T-RP-07, T-RP-01, T-RFP-01 | `warehouse-load.test.ts`, `report-push.test.ts`, `wider-backends-probe.test.ts` |
| I-03 never-sent rows and fields | T-WH-03, T-WH-10, T-RP-02, T-DCF-01 | `warehouse-row-rules.test.ts`, `wider-backends-data-classes.test.ts` |
| I-04 values in logs | T-WH-03, T-WH-07, T-DB-05 | `warehouse-load-security.test.ts`, `warehouse-connector-mock.test.ts`, `reference-read.test.ts` |
| I-05 hidden reference rows | T-DB-09, T-DB-10, T-DB-11, T-RFP-01 mutation | `reference-read.test.ts`, `wider-backends-probe-mutation.test.ts` |
| I-06 no copy kept | T-WH-07, T-DB-05 | `warehouse-load-security.test.ts`, `reference-read.test.ts` |
| I-07 answer key | T-KEY-03 | `tests/unit/answer-key-isolation.test.ts` |
| I-08 bulk export | T-EXP-05 | `tests/unit/access-exports.test.ts`, `tests/integration/wider-backends-export-logging.test.ts` |
| D-01 slow database | T-DB-04, T-FLT-02 | `reference-read-slow.test.ts`, `wider-backends-faults.test.ts` |
| D-02 flooding | T-RATE-01, T-WH-12 | `wider-backends-rate.test.ts`, `wider-backends-limits.test.ts`, `warehouse-connector.test.ts` |
| E-01 test-only mock settings | T-SEC-01 | `tests/security/wider-mocks-deployment.test.ts` |
| E-02 live or no sandbox | T-MODE-01, T-MODE-02 | `tests/unit/wider-backends-modes.test.ts` |
| E-03 web reaches a target | T-DIR-01 | `tests/security/wider-backends-web-isolation.test.ts` (no address in `apps/web`: tested; "the direct-call proxy refuses": **not tested**, see deviations) |
| E-04 export right | T-EXP-01, T-EXP-02 | `tests/unit/access-exports.test.ts`; T-EXP-02 is a named skip (open question A) |
| P-L1, P-I1 | T-DCF-01, T-MAP-01 | `warehouse-mapping.test.ts`, `reporting-mapping.test.ts`, `wider-backends-data-classes.test.ts` |
| P-N1, P-D1 | T-WH-03, T-RP-02 | as I-03 and I-04 |
| P-D2 | T-DB-09 | `reference-read.test.ts` |
| P-N2, P-U1 | Not testable here | compliance owner before live |
| Offline | T-OFF-01 | `tests/integration/wider-backends-offline.test.ts` |

### Deviations from the plan and tasks (each for a person to accept at G5)
1. **The guard is shared**: limiter, retries and breaker live in `connectors/shared/wider-guard.ts` (DEC-F042-08), not in each `settings.ts`. The connector factories take an optional `guard`.
2. **No route for the load or push**: `SimulatedWiderBackendServices` builds the reporting connector (blocked by the real catalogue) and the gateways are built in tests only. The architecture §33.1 already says "no route" for both; the reference-data route is real.
3. **Probe doors run by `npm run probe` only when a started system is supplied** (`widerDoors`); there is no plan-file hookup. Without it the run is unchanged.
4. **T-DIR-01 "direct-call proxy refuses them"** is not tested; the "no address in `apps/web`" part is.
5. **T-PAR-01** is recorded as "not run, no sandbox".
6. **Push refusal audit entry** carries `recordCount 0`; the count is in the gateway log (`notExportableInAudienceCount`).
7. **T-DCF-01** for all three connectors is checked at filter level against the answer key, not by a full-system run.
8. **The reference budget** (P-05): the backend path asks for one 1,000 ms attempt and no retry; the 502 category of a malformed reply is now `bad_data` (was `unavailable`) in `categoryOfResponse`.
9. **A test seam**: `backendExtras.referenceData` lets tests supply the reference-data gateway to the started backend.

### Open questions for a person
- **OI-F042-EXPORT (was A; answered by pr-feedback-2, fail closed):** the key now follows the F-006 role table (own-G exports nothing, count 126). Open for the product owner only if engagers should export their own commitments: a change to F-006's role table, made by its owner.
- **OI-F042-ESCALATEDTO (was B; not decided):** the plan maps `escalatedTo` as `uuid` (class general-personal), but the canonical field is `elt|board` (general). The mapping tests hold it as `KNOWN_DRIFT`. For the product owner; it does not block T038.

### Plan documents updated (this round; G3 re-approval may be needed)
- `specs/042-.../contracts/data-warehouse.openapi.yaml` (interactionType pattern, commitment status enum, risk `escalatedOn` nullable) and `reporting-tool.openapi.yaml` (commitment status, `escalatedOn`).
- `specs/042-.../connector-specifications/CON-24.md` to `CON-26.md`, `mock-specifications/*`: checked against the code; no text change was needed beyond the above.
- New: `specs/042-.../sandbox-handoff.md`, `docs/runbook-f042.md`, `docs/release-notes/F-042.md`, `connectors/reporting-tool/SPEC.md`, `docs/architecture/architecture.md` §33.6a (as built).
- F-006 `services/bff/src/access/access-exports.ts` and `access-logging-steps.ts` (`logReturnedRows`), by CR-F042-03.
- Earlier features' tests and keys (see the G5 pack for each reason): activity-pack, capture-pack, mock-seed-loader, connector-readiness and access-exports tests.

## pr-feedback-5 round

- **Cause of the failing earlier-keys test:** the accountability board lists 25 rows a column (`PAGE` in `data/synthetic/accountability-answer-key.ts`). The own-G commitment was due 2026-12-15, so it sorted into the first 25 of those columns and pushed the base's 25th row off the page. The cap is intended; the generator was not changed.
- **Fix (behaviour, in the seed item):** `ownGCommitmentItem()` in `data/synthetic/wider-backend-forms.ts` is now due 2027-03-31, after every earlier commitment (the latest is 2027-01-25), so it sorts last in its column and every base row stays. Dropping the due date was tried first and rejected: it moved the admin answer key measure `measures[3].value.percent` from 99 to 98. The pack was regenerated (`npm run generate`); the check was not loosened.
- **`tests/unit/role-lens-key-f042-guard.test.ts` (pr feedback 6):** the guard no longer snapshots its own output. It reads the role lens key at the base ce3828c29ce (with F-031) using `git show`, takes F-042's own-G id out of the current key, and compares the two canonical forms apart from the pack version stamp. The hash constant is gone. Observed: it passes, so F-042 changes no earlier entry.
- **Own-G due date 2027-03-31 (pr feedback 6, Observed):** no test or screen names that date. Overdue means before today, and due soon means the current Monday-to-Sunday week (P-05). Today is 2026-12-19, and the latest clock any test sets is 2027-03-15. So the commitment is neither overdue nor due soon in any test or screen. It sorts last on the accountability board, as intended. The date is a seed value only; it should be moved if a simulated clock is ever set past it.
- **Seed counts (pr feedback 6):** `wider-backend-seeds.test.ts` now holds the counts Observed at ce3828c29ce (base with F-031): SYS-006 3619, SYS-010 116, SYS-013 56, SYS-023 3, SYS-020 18, SYS-005 11, SYS-022 4. F-042 adds one to SYS-006 and none to the others; no other seed differs from the base.
- **Fingerprints (pr feedback 6):** `tests/fixtures/messaging-seed/seeds-before.json` re-recorded after the last regeneration of the round (`npm run generate` changed nothing): sys-006, sys-008, sys-016 and sys-026 moved with the own-G due date.
- **`tests/integration/data-quality-earlier-keys.test.ts`:** the comment on `F042_REGENERATED_SEEDS` now names what each seed holds.

## pr-feedback-7 round

- **Cause of the two failing f009-pack cases (TS-F009-GEN-02):** the test helper builds the pack with an empty generation log, so the change records take the id in `data/synthetic/config/directory-changes.json` (`reviewRecordId`). The full generation reads the committed log, where the next revision is `GEN-009-R26`. The renumber commit 358727b6 moved the pack from 2.32.0 to 2.33.0 but left the config at `GEN-009-R25`, so the two builds named different review records. Observed: the only difference between the helper's build and the committed scenario file was the line `# Source: ... review GEN-009-R25.` against `GEN-009-R26`. The pack version stamp (2.33.0) matched.
- **Fix:** `reviewRecordId` in `directory-changes.json` is now `GEN-009-R26`. Earlier pack bumps moved it with the pack version (for example commit 08958894). `npm run generate` then changed no tracked file, so no committed output was edited by hand. The test and the helper are unchanged.
- **Base ce3828c29ce (Inferred, not run):** the base holds pack 2.32.0 and config `GEN-009-R25`, which is the id an empty log gives, so the case passes there. No separate clean checkout was made in this run. F-042 caused the failure through the renumber, not through the own-G commitment or the round 5 due date.
- **Observed this round, each run alone:** f009-pack 25 of 25 pass; identity-seed-rebasing 4 of 4; records-offline 3 of 3; role-lens-key-f042-guard 2 of 2; wider-backend-seeds 17 of 17; messaging-seed 14 of 14; data-quality-earlier-keys 6 of 6.
- **Checks:** build Observed pass; lint Observed pass; type check Observed pass. gitleaks: not run: coordinator gate suite.
