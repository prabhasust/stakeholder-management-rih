# F-013 Implementation notes: Record Screens Framework

Branch `sdd/F-013`. Nothing was committed, pushed or opened as a pull request (implement guardrails). Evidence is
**Observed** (run in this session) unless marked **Inferred** or **not run**.

## Run limits of this session (read first)

- The agent's permissions allow `npm test …`, `npm run build`, `npm run lint` and the governance scripts. They do not
  allow `npx …`, `npm run type-check`, `npm run generate`, `npm run validate`, `npm run start:local`,
  `npm run test:e2e` or `npm run test:perf:framework` (each asks for approval, which a headless run cannot give). Where
  a task names one of those, the result is recorded as `not run` with this reason.

## Progress

- T001 2026-12-04 12:26 `npm test -- tests/contract/records-bff-contract.test.ts tests/unit/outcome-unknown-problem.test.ts tests/contract/record-door-conventions.test.ts` — **first run fails as expected (Observed)**: 4 failed, 18 passed, 1 suite failed to load. Failures: `served-contracts.ts` missing; `identity_unavailable` and `outcome_unknown` not on F-006's `Problem.type` list; `outcome_unknown` sent as `urn:srih:problem:unavailable`. Spectral: `not run` (not installed, F-008 OD-4).
- T002 2026-12-04 12:27 `npm test -- access outcome-unknown records-bff-contract` — 852 passed, 17 skipped, 2 failed (Observed). Both failures are `tests/integration/access-offline.test.ts`, which spawns `node node_modules/vitest/vitest.mjs` by path; this worktree's `node_modules` holds no `vitest` (it resolves from the main checkout), so the child cannot start. Environmental and unrelated to the change: every other F-006 suite passes unchanged. The skipped test `tests/integration/access-scope-change.test.ts` (`describe.skip` "the bound action is sent once and never repeated", which predates F-013; the door refuses 403 until F-049) keeps its skip; its one expected type changed from `urn:srih:problem:unavailable` to `urn:srih:problem:outcome_unknown` (CR-F013-02 part B allows it). Nothing else changed.
- T003 2026-12-04 12:27 `npm test -- tests/contract/served-contracts.test.ts` — first run fails as expected (Observed): `served-contracts.ts` missing.
- T004 2026-12-04 12:27 `npm test -- tests/contract/served-contracts.test.ts tests/contract/records-bff-contract.test.ts tests/unit/outcome-unknown-problem.test.ts tests/contract/record-door-conventions.test.ts` — 30 passed (Observed). The convention check finds 0 findings on the served contracts and the records contract (P5 closed). F-008's elevation contract and F-013's records contract are excluded with a reason until T013 and T019 serve them.

- T005 2026-12-04 12:29 `npm test -- tests/unit/records-mock-orderby-search.test.ts tests/contract/record-store-orderby-search.test.ts` — first run fails as expected (Observed): 18 failed, 3 passed (no `$orderby`, no `{ name, selectColumns }` entities, no `orderBy`/`tables`/`fields` on the port). The 3 that passed check behaviour that must not change (old search form, unknown columns refused).
- T006 2026-12-04 12:31 same command — 21 passed (Observed). F-005 suites: `npm test -- record-store records- connector-faults dataverse-adapters` — 475 passed, 1 failed (Observed); the failure is `tests/integration/records-offline.test.ts`, the same environmental cause as in T002 (it spawns `node_modules/vitest/vitest.mjs`, absent in this worktree). F-005 documents changed as the CR names: `record-store-port.md` (two operation rows) and `record-store-webapi.openapi.yaml` (`$orderby` pattern and text; `entities` item form; `SearchResponse.Attributes` takes the chosen columns, bounded by `maxProperties: 60`, with the connector checking them against the table's row schema).

- T020 2026-12-04 12:31 `npm test -- tests/unit/records/components.test.tsx tests/unit/records/date-time.test.ts` — first run fails as expected (reported by the delegated implementer, see "Delegations"): 2 files failed to load, the modules did not exist.
- T021 2026-12-04 12:33 same command — 32 passed (Observed by the parent in this session, re-run after the delegate finished). No `dangerouslySetInnerHTML` in the new files (Observed, grep). F-010's `EmptyState` (`apps/web/src/shared/shell/EmptyState.tsx`) is reused, not copied.
- T014 2026-12-04 12:34 `npm test -- tests/unit/start-helper-guard.test.ts` — first run fails as expected (Observed), naming the eight files T015 moves: `tests/e2e/global-setup.ts`, `tests/integration/access-started-backend.test.ts`, `local-start-f008.test.ts`, `local-start-simulation-failure.test.ts`, `local-start-simulation.test.ts`, `local-start.test.ts`, `start-background.test.ts`, `tests/security/start-token.test.ts`. It passes once T011 and T015 are done.

## Delegations

- T020, T021 to the `implementer` role (G09). Inputs: the two task lines, `building-blocks-ui.md`, spec FR-014, FR-019, FR-035 to FR-037, TS-27; write access only to the two test files, `apps/web/src/shared/components/**` and `apps/web/src/shared/format/**`. **Verified** by the parent: the 32 tests pass on re-run; no unsafe HTML; `MaskedValue.tsx` and `date-time.ts` read. **Not checked**: the delegate's report of the first failing run (its own transcript). Its first attempt stopped because compound shell commands were refused; it was restarted with the allowed single-command forms.

## Decisions taken by default

- ASSUMPTION (T006): `SearchResponse.Attributes` in F-005's copied interface was closed to the four display columns. With `selectColumns` it must carry the chosen columns, so it is opened with a bound (`maxProperties` 60, scalar values of at most 4,000 characters), and the connector checks every chosen column against the table's own row schema, so a stray column is still refused `bad_data`. Most restrictive option that makes the CR work.
- ASSUMPTION (T006): the store's sort rule is null lowest, numbers by size, false before true, text without regard to case by character code (not by locale), then the id ascending. Chosen so the order is the same on every machine; exported as `compareSortValues` for the answer key. A person confirms the real Dataverse collation with OI-F013-01.

## Plan documents updated

At the tasks stage (listed in `tasks.md` Prerequisites; a person re-approves at G5): `plan.md`, `data-model.md`,
`research.md`, `contracts/record-door-conventions.md`, `contracts/records-bff.openapi.yaml`,
`contracts/framework-answer-key.schema.json`, `test-strategy.md`, `architecture/ADR-F013-01`,
`architecture/CR-F013-02-access-bff-door-kind-and-problem-types.md`, `spec.md` (Clarifications Q2 bullet).

## For a person

- **Lint and type check cannot run in this worktree** (Observed 12:35): `npm run lint` and `npm run type-check` exit 1 with no output, because `scripts/run-quality-checks.ts` spawns `./node_modules/.bin/eslint` and `./node_modules/.bin/tsc`, and this worktree's `node_modules` has neither (Vitest resolves from the main checkout). The same cause makes `tests/integration/access-offline.test.ts` and `tests/integration/records-offline.test.ts` fail (they spawn `node_modules/vitest/vitest.mjs`). Run `npm ci` in the worktree, or run these checks where `node_modules` is complete, before G5. `npm run build` passes (Observed 12:35).
- **`not run` here, by permission**: `npx …` (Spectral is not installed anyway), `npm run start:local`, `npm run test:e2e`, `npm run test:perf:framework`, `gitleaks`.

## How to read this change
