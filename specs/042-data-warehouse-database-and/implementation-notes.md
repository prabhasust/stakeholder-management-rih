# Implementation notes — F-042

## How to read this change
Work is **partial**: T001 to T006 and T039 are done and ticked (7 of 39). The run stopped at **T035** (the pack version bump), which needs a person's decision (see "Stop note (G01)" below). Every other task needs the new seeds, so none was started. The earlier stop on the base type-check failure is cleared (fixed on the base in 7ceccb89, G10 restart in 4c03b13c).

Read the change in this order:
1. `tests/contract/wider-backend-contracts.test.ts` and `scripts/local-system/served-contracts.ts` (T002): the six contract files load, and the four OpenAPI files are listed as not served by the hub.
2. `connectors/shared/readiness.ts`, `connectors/shared/load-checksum.ts`, `mocks/shared/person-token.ts` (T004), each with its test in `tests/unit/` (T003). They are small, new, and used by all three connectors.
3. `services/bff/src/access/access-exports.ts` (T006) with `tests/unit/access-exports.test.ts` (T005). It is F-006's export path for a load or push: role step, store read as the person, second check, export right row by row, never-held log. The only edit to an existing F-006 file is two optional inputs on `ReturnedRows` in `access-logging-steps.ts`.
4. `tests/helpers/answer-key-cases.ts` (T039): the count-and-fail-on-zero helper later tests use.

No seed, generator, mock or connector was changed. Nothing was committed.

## Progress
- T001 2026-12-18: base `npm run build`, `lint`, `type-check`, `generate`, `validate`, `reconcile` all passed (Observed). `probe` ran: `result=incomplete`, with recordDoors and assistantDoor `not-tested` and the three tested doors `pass` (base state, not an F-042 effect). Full `npm test` not run, as the G10 restart decision says (the coordinator runs the gate suite at the pr gate).

- T002 2026-12-18: `npx vitest run tests/contract/wider-backend-contracts.test.ts tests/contract/served-contracts.test.ts` passed, 13 tests (Observed). Spectral is not installed, so T038's Spectral run is `not run`; a person runs `quickstart.md` step 9a.

- T035 2026-12-18 (not ticked, BLOCKED, stop note below): the red run was seen (`BASE_PACK_VERSION` set to `2.31.0` failed 10 tests in `all-seeds-pack-version`, `pack-version-migration`, `capture-pack` and `activity-pack`). Then `packVersion` 2.32.0 made `npm run generate` fail with `directory-changes-answer-key-invalid`, because three schema files of other features pin the version with a `const`. Both edits were reverted, `npm run generate` was re-run at 2.31.0 and succeeds, and the tree holds no T035 change.
- T003 and T004 2026-12-18: `npx vitest run tests/unit/connector-readiness.test.ts tests/unit/load-checksum.test.ts tests/unit/person-token.test.ts` passed, 29 tests (Observed). `npm run lint` and `npm run type-check` pass. The shared parts were added to `connectors/shared/readiness.ts` (plus `processingLocationOf`, which T-LOC-01 needs), `connectors/shared/load-checksum.ts` and `mocks/shared/person-token.ts`.
- T005 and T006 2026-12-18: `npx vitest run tests/unit/access-exports.test.ts` passed, 17 tests (Observed). F-006's suites `access-export-create-log`, `access-events-and-receipts`, `access-role-matrix`, `access-counts`, `access-canary-sweep` and `access-ring-fencing-pack` pass unchanged (36 passed, 1 todo). `npm run lint` and `npm run type-check` pass.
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
| T002 (T-CTR-00, regression guard) | `tests/contract/wider-backend-contracts.test.ts` | `npx vitest run tests/contract/wider-backend-contracts.test.ts` | Regression guard: the contracts already exist, so it passes at once. Its one mutation (a `$ref` changed to `NoSuchSchema` in a temporary copy) is a test in the file and is reported by name. `served-contracts.test.ts` failed before the four paths were listed (4 unlisted files), then passed. |

## Decisions taken by default
- ASSUMPTION (T005/T006): the role step refuses a role that holds no export grant on business records (administrators, support). The engager's `own-saved-view` grant passes the role step and is refused row by row, so `readChangesForExport` and `readSnapshotForExport` return success with `records: []` and `notExportableCount` above 0 for an engager. They do not log that refusal. The load and push gateways (T020, T028) return the refusal and log it once, so the push's `EXPORT-PARTIAL` writes exactly one refusal entry (T-RP-09). Option chosen because the alternative (logging in the read) would write two entries on a push. The gateway tasks add the small helper that writes it.
- ASSUMPTION (T005/T006): a record the store gave the person but the hub's own rule refuses (`access.mismatch`) is dropped and is not counted in `notReadableCount`, which counts `not_found` reads only, as data-model section 2 says.
- ASSUMPTION (T006): `ExportAudience` (scopes and highest sensitivity) is defined in `access-exports.ts` as a structural type. T028's `ReportAudience` from `report-audiences.ts` has the same two fields and is passed as is.

## Plan documents updated
- T006: `services/bff/src/access/access-logging-steps.ts` (two optional inputs, `neverHold` and `totalRows`, on `ReturnedRows`; existing callers pass neither and behave as before) and the new `services/bff/src/access/access-exports.ts`. Both are F-006 files named by CR-F042-03.
- T002: `scripts/local-system/served-contracts.ts` lists the four F-042 contracts as excluded; T024 moves `reference-data-bff.openapi.yaml` to the served list.
