# Implementation notes: Role lens (F-015)

**Needs input** — the implement run is **partial**: Phases 1 and 2 (T001 to T008) are built and tested; T009 to T048 are not
started. See "Status".

## How to read this change

Read in task order (one task per commit, `T### [FR-###] short summary`; this run made no commit, the workflow commits after
approval). Each task names its test: read the test first (it says what a caller observes), then the code.

1. **T001, T002 — contracts.** `tests/contract/role-lens-bff-contract.test.ts` checks F-015's contract and the deltas other
   features' files must carry. T002 added those deltas: F-016 `interaction-bff.openapi.yaml` 1.1.0 (`lens`, `suggestion`,
   `rejectedSuggestions`, two refusal reasons, removed-list role parameters), F-013 `records-bff.openapi.yaml` (lens
   parameters, `lens`, `lensComplete`) and RDC-14, F-016 `record-store-hidden-links.openapi.yaml` (second answer), F-005
   `record-store-webapi.openapi.yaml` (`suggestedPerson`) and the F-006 scope-change description.
2. **T003 — store tests.** `tests/contract/record-store-contract.test.ts` (column, RS-21, change set, hidden links),
   `tests/security/rs21-scope-change.test.ts` (TS-27, connector level only, W1), `tests/system/role-lens-faults.test.ts`
   (TS-17 store part: five fault modes, data class, request identifier).
3. **T005 — records mock.** `mocks/record-store/record-rules.ts` (RS-21: access from both ends, person required for
   `roles`, no change of person or target, outcome recorded once), `draft-rule.ts`, `scope-change.ts` (a suggestion is
   re-set from both ends), `SPEC.md`. Canonical model: `ai-suggestion.schema.json`, `types.ts`, `table-rules.ts`
   (`suggestion-stricter`).
4. **T006, T007 — connector and access model.** `connectors/record-store/mapping.ts` (`suggestedPerson` lookup),
   `record-store-connector.ts` and `port.ts` (`hasHiddenLinks` returns `{hidden, hiddenWithoutRole}`),
   `mocks/record-store/hidden-links.ts`, `services/bff/src/api/scope-change-route.ts` and `access/record-facts.ts` (treat the
   new kind as a child). No route calls the scope-change action (W1).
5. **T004, T008 — shared pieces.** `readAiFieldMode` in `services/bff/src/assistant/ai-controls-routes.ts` (no route or
   setting changes) and the `srih.roleLens` session mark in `apps/web/src/shared/shell/browser-marks.ts`.

## Status

| Task | State |
|---|---|
| T001, T002 | done, tested |
| T003, T004 | done (written, seen failing, now passing) |
| T005, T006, T007, T008 | done, tested (see "Open points" for T006's wording) |
| T009 | **not started** (no `tests/unit/role-lens-pack.test.ts`) |
| T010 | **partly built, not ticked**: `data/synthetic/config/role-lens-plan.json` exists (plan only). Still missing: `data/synthetic/role-lens-answer-key.ts`, `data/synthetic/answer-key/role-lens-answer-key.json`, `tests/helpers/role-lens-key.ts` |
| T011 | **partly built, not ticked**: `data/synthetic/role-lens-items.ts` (layout and items, type-checks) exists but is **not wired** into `generate-pack.ts`, no seed update, no pack version bump, `npm run generate` not run |
| T012 | **built, not ticked**: `data/synthetic/role-lens-volume.ts` type-checks; it has no test yet (T009's volume part) |
| T013 to T048 | **not started** (lens rule and doors, web lens, person and organisation pages, coverage check, ring-fencing proof, suggestion save and confirm rule, door fault/served/budget proof, closing documents) |

Why nothing from T009 on is ticked: a task is ticked only when its test failed first and now passes. T010's key must give the
expected list of each surface LS-01 to LS-08 for each seeded user, worked out from the seed under F-006's rule; it was not
written, and a key without those lists would not meet T010. The note under "Open points" about the earlier run stands.

**Next run starts at T009**: write `tests/unit/role-lens-pack.test.ts` and see it fail, then T010 (key and helper, key written
before the items), then wire `role-lens-items.ts` after the document items in `generate-pack.ts` (the layout needs the rows of
every earlier step, as F-025's does), bump the pack version, run `npm run generate`, `validate`, `reconcile`.

## Progress

- T001 2026-12-10 `npx vitest run tests/contract/role-lens-bff-contract.test.ts` — 10 passed (first run failed 4 of 10, **Observed**).
- T002 2026-12-10 same command, 10 passed; `npx vitest run tests/contract` 107 of 109 files passed, the two failures are listed under "Open points".
- T003 2026-12-10 `npx vitest run tests/contract/record-store-contract.test.ts tests/security/rs21-scope-change.test.ts tests/system/role-lens-faults.test.ts` — all failed first (suggestedPerson unknown, hidden-links one field), then 32 passed after T005 to T007.
- T004 2026-12-10 `npx vitest run tests/unit/ai-field-mode-reader.test.ts tests/unit/browser-marks.test.ts` — 15 failed first (not a function), 22 passed with `tests/security/shell-source-scan.test.ts` after T008.
- T005 to T007 2026-12-10 the T003 files above, passing.
- T008 2026-12-10 the T004 files above, passing.

## First failing run of each test (Observed)

| Test | Command | Failure seen |
|---|---|---|
| TS-01 `tests/contract/role-lens-bff-contract.test.ts` | `npx vitest run tests/contract/role-lens-bff-contract.test.ts` | 4 failed, 6 passed: the CR deltas were not in the other features' contract files |
| TS-15 `tests/contract/record-store-contract.test.ts` | `npx vitest run tests/contract/record-store-contract.test.ts` | 7 of 8 failed: `bad_data suggestedPerson` (column unknown), hidden-links reply had one field |
| TS-27 `tests/security/rs21-scope-change.test.ts` | `npx vitest run tests/security/rs21-scope-change.test.ts` | 2 of 2 failed: `bad_data suggestedPerson` |
| TS-17 `tests/system/role-lens-faults.test.ts` | `npx vitest run tests/system/role-lens-faults.test.ts` | 21 of 22 failed: `bad_data suggestedPerson` |
| TS-09 (settings) `tests/unit/ai-field-mode-reader.test.ts` | `npx vitest run tests/unit/ai-field-mode-reader.test.ts tests/unit/browser-marks.test.ts` | 15 failed: `readAiFieldMode is not a function`, `readRoleLensMark` missing |

## Decisions taken by default (ASSUMPTION)

- **ASSUMPTION: the rule id RS-21 is used a third time in the records mock.** F-018's owner-only rule and F-023's
  append-only rule already carry it, and `mocks/record-store/SPEC.md` already says "two rules". F-015's approved plan, tasks
  and tests all name its rule RS-21, so it is kept and the clash is written in the SPEC row. Option not taken: renumber to
  RS-28. Why: a rename would change an approved id in five documents and the connector's parsed refusal text.
- **ASSUMPTION: only a role suggestion (a row that names a person) of another user's draft is hidden by the draft rule.**
  CR-F015-03 A says "a suggestion whose target is another user's draft is hidden". `tests/integration/record-ai-suggestion-class.test.ts`,
  which T003 says "runs unchanged", creates a suggestion for another field on a draft and reads it as two other users;
  hiding every suggestion of a draft fails that test, and a test may not be edited to pass. The narrower reading meets
  the CR's purpose (no one learns a person was suggested) and leaves other suggestions as they behave today. **For a
  person to settle** (see "Open points").
- **ASSUMPTION: T006's "updates of `ai-suggestion` send `action`, `user`, `time` only" is a rule for F-015's callers**
  (the outcome writer passes those three), not a filter inside the connector. The connector stays generic, so the mock's
  refusals of a changed person or target are reachable and tested.
- **ASSUMPTION: the F-016 interaction contract test (`tests/contract/interaction-bff-contract.test.ts`) pins the files the
  contract references.** CR-F015-01 adds F-015's contract to them, so the expected list gained
  `specs/015-role-lens/contracts/role-lens-bff.openapi.yaml`. No check was removed or loosened.
- T003 names `tests/contract/record-store-contract.test.ts` and `tests/unit/browser-marks.test.ts` as "extended"; neither
  existed, so both are new files.

## Regression evidence for T003 to T008 (Observed, 2026-12-10)

The first `tests/unit` plus `tests/integration` run was stopped at its time limit with 23 files failing, mostly load
timeouts. Rerun with `--maxWorkers=2 --testTimeout=120000`: 22 of 23 files passed. The one failure,
`tests/unit/design-words.test.ts` (HomeBoard.tsx wording), is in files this change does not touch (HomeBoard last changed by
the F-025 merge), so it is not caused by F-015. The full `npm test` is still for the G5 round.

## Verification failure (fix-failures round, 2026-12-10)

`.sdd-verify/verify.log` is cut off with no summary (no failed test is printed). Re-run on its own, `npx vitest run tests/contract/served-contracts.test.ts` fails 1 of 4: "no OpenAPI file under specs/ is left unlisted" (the F-015 contract). This is the first open point below and is fixed by T016 (door and serving entry together). Changed nothing: listing the contract as served before its door exists, or as excluded, would weaken the check. `npx vitest run --changed main` finds no test files. Next run: do T009 to T016.

## Open points

- `tests/contract/served-contracts.test.ts` ("no OpenAPI file under specs/ is left unlisted") **fails** because
  `specs/015-role-lens/contracts/role-lens-bff.openapi.yaml` is not yet in `scripts/local-system/served-contracts.ts`.
  That is T016 (CR-F015-04 D). It failed before this run too (the contract file came with the plan).
- `tests/contract/record-store-f014-faults.test.ts` failed once in a full contract run and passed alone: a timing flake
  under load, not caused by this change.
- The `hiddenWithoutRole: true` case of the hidden-links answer has no test yet at the mock level, because the store's own
  rule (RS-04) refuses a role-less link and the mock cannot take a row outside its seed. It is proved end to end with the
  seeded `RL-DRAFT-HIDDEN-ROLELESS` draft (T011, T036), which is not started.
- A single yes-or-no answer is not malformed by the mock's `bad_data` mode (it malforms pages), so the fault test accepts
  success for `hasHiddenLinks` in that mode; the connector still refuses a wrong-shaped answer.

## Plan documents updated (G3 will report STALE for these; a person re-approves at G5)

`specs/015-role-lens/nfr-verification-plan.md` (budget text, W2 and W3), `specs/015-role-lens/review/impact.md` (F-049, W1),
`specs/015-role-lens/contracts/role-lens-answer-key.schema.json` (`inMemory`), and the contract files of other features:
`specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`,
`specs/006-access-model/contracts/record-store-access.openapi.yaml`,
`specs/013-record-screens-framework/contracts/records-bff.openapi.yaml`, `.../record-door-conventions.md`,
`specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` (1.1.0) and `.../record-store-hidden-links.openapi.yaml`.
`tasks.md` was changed only by ticking boxes.
