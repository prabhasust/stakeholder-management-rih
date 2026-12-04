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

## Decisions taken by default

## Plan documents updated

At the tasks stage (listed in `tasks.md` Prerequisites; a person re-approves at G5): `plan.md`, `data-model.md`,
`research.md`, `contracts/record-door-conventions.md`, `contracts/records-bff.openapi.yaml`,
`contracts/framework-answer-key.schema.json`, `test-strategy.md`, `architecture/ADR-F013-01`,
`architecture/CR-F013-02-access-bff-door-kind-and-problem-types.md`, `spec.md` (Clarifications Q2 bullet).

## For a person

## How to read this change
