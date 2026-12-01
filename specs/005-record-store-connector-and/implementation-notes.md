# Implementation notes: F-005 Record Store Connector and Data Model

Labels: **Observed** (seen in this run), **Inferred**, **Decision** (a person's), **Not run**.

## Decisions of the product owner recorded for the build (T002)

- **DEC-F005-05** (tasks gate feedback #1). The SYS-006 catalogue entry has no request limit. Story 6 scenario 10 and P-RATE-01 therefore move to F-036 (CHK038 option A). T086 builds only the per-user limiter and its unit test, using a test-only limit from a fixture. The connector carries no product limit value. The catalogue is human-owned and is not edited.
- **DEC-F005-15** (tasks gate feedback #1). The seven vendor facts marked **[Confirm]** in `connector-specification.md` §11a are confirmed against the vendor's documentation before the first sandbox run, not before G4. The records mock is built to the shapes the connector specification states. Each fact stays marked **[Confirm]**; none is treated as confirmed. T085 lists them as checks for the person who runs sandbox mode.

## Phase 1 results

- T001 **Observed**: `git merge-base --is-ancestor bdacbb6 HEAD` and `... d08acd0 HEAD` both exit 0.
- T003 **Observed**: `package.json` pins `yaml` 2.8.0, `ajv` 8.17.1, `ajv-formats` 3.0.1; `npm ci` and `npm run build` exit 0. Nothing installed or changed.
- T004 **Observed**: the new test in `tests/integration/root-quality-commands.test.ts` failed before the change and passes after it. `eslint.config.mjs` lists no folders, so it needed no change. `npm run lint` reports "No files matching the pattern packages" until the first file lands under `packages/` (T011); that is expected between T004 and T011.

## Phase 2 results

- T005/T009 **Observed**: `tests/unit/connector-shared-extensions.test.ts` failed (6 of 10) before the change and passes after it; every F-002 unit test still passes. `ConnectorError` is defined in `connectors/shared/result.ts`, not `errors.ts`, so `fieldName` and `ruleId` were added there (and to `createFailureResult`). Additions are options with F-002 defaults: `CircuitBreaker(openPeriod, failureThreshold = 1)`; `RetryOptions.attemptTimeoutMilliseconds`, `.jitter`, `.throttledWhenRetryAfterExceedsBudget`.
- T006/T010 **Observed**: `tests/unit/mock-shared-extensions.test.ts` failed (14 of 15) before the change and passes after it. Seeded users use the ids `SEED-USER-001` to `SEED-USER-006` because `records-seed.schema.json` fixes that pattern for `permittedViewers`. Reset now also empties the run's request log (mock specification §3).
- T007/T008/T011–T014 **Observed**: the three test files failed to load before the code (missing modules) and pass after it. `TABLE_FIELDS` in `packages/canonical-model/types.ts` is checked at compile time against each interface by `fieldsOf<T>()`, and at run time against each schema by T-CM-01. T008's "every mock route equals a contract path" is not in `record-store-contract-file.test.ts`, because the mock server does not exist yet; it moves to T021 (`records-mock-operations.test.ts`), which can compare the route list with `contract.paths`.
- T015 **Observed**: the contract loader and validator are in `connectors/shared/openapi-contract.ts` (a file the task list does not name) so the connector (`connectors/record-store/contract.ts`) and the mock (`mocks/shared/contract-loader.ts`) share one implementation instead of two copies; a mock may import `connectors/shared`, a connector may not import `mocks/`.

## Phase 3 results so far (stopped at T029)

- T016 to T025 **Observed**: each new test file failed before its code (missing modules, or the old 1.0.0 seed) and the generator tests now pass. The mock tests (T020 to T025) stay red until T031 to T036 are built.
- T026 to T028 **Observed**: `npm run generate` and `npm run validate` run; `tests/unit/records-seed.test.ts`, `records-seed-counts.test.ts` and `records-seed-forms.test.ts` pass (80 tests). The pack holds 82 hub-record items (13 reference rows, 6 × 11 per-combination records, 2 internal people, 1 cross-scope link), 20 of them access plants, and `sys-006.json` holds those 82 plus the 2 fault fixtures (84 rows). **Observed** by counting `hubRecord`, `accessPlant` and `itemId` in the generated files. Interpretation: T062's "no client roles" means no client role among the FS 5.4 default values; the seeded "Distributor" is the A-03 placeholder, marked PLACEHOLDER in its description.
- T029 and T030 are **not ticked**. The seed code is written and the seeds are regenerated, but the F-003 test `answer-key-isolation.test.ts` now fails, and the cause is a conflict between approved sources. See `governance/stops/2026-12-01-005-seed-names-vs-isolation-test.md`.
- `prompts/implement-guardrails.md` says not to commit, so nothing is committed.

## Plan documents updated

None yet.

## How to read this change

Written at T098.

## Verification fix attempt (lint and test)

- Lint **Observed** green: the one error in `tests/support/records-mock-client.ts` (`any`) already carries its `eslint-disable-next-line` comment with a reason; `npm run lint` passes.
- `npm test` **Observed** still red: 9 files, 4 tests. Not fixed here, because it needs the unbuilt work, not a small change:
  - 7 files fail on `Cannot find module` for `mocks/record-store/{server,description,access-rules}`, and `startLocalSuite` is missing from `scripts/start-local.ts`. These are tasks T031 to T036, which are not ticked. `mocks/record-store/` does not exist.
  - `records-mock-start` (2 tests) needs the same mock started from `scripts/start-local.ts` (T036).
  - `answer-key-isolation` (`roles` found in `data/synthetic/generated/pack.json`) and `record-store-boundary` ("expected 0 to be greater than 0", no files under `mocks/record-store`) are the open stop in `governance/stops/2026-12-01-005-seed-names-vs-isolation-test.md` and T031 to T036.
- No test was deleted, skipped or weakened. Nothing committed.

## Verification fix attempt (second run)

- `.sdd-verify/verify.log` fails at type-check with the same six errors: `mocks/record-store/{server,access-rules,description}` do not exist and `startLocalSuite` is not exported from `scripts/start-local.ts`. **Observed** in the log.
- Cause: tests T020 to T025 were written first and stay red until T031 to T036 are built. Building them is implementation work, not a minimal fix, and T029 and T030 are blocked by the open stop `governance/stops/2026-12-01-005-seed-names-vs-isolation-test.md`. Nothing was changed. No test was deleted, skipped or weakened. Nothing committed.
- Next human action: decide the stop note, then rerun implement from T029.
