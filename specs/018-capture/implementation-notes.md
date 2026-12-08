# F-018 Capture — implementation notes

## Progress

- T001, 8 Dec 21:54: `npm test -- tests/contract/capture-bff-contract.test.ts tests/contract/capture-answer-key-schema.test.ts` — first run 1 failed, 5 passed (**Observed**: all 16 operations lacked their own `security`); after T002's edit 6 passed.
- T003, 8 Dec 21:57: documents only, no test (proved by T040, T054, T057).
- T004, 8 Dec 22:03: `npm test -- tests/unit/capture-schema.test.ts tests/contract/record-store-capture.test.ts` — first run (**Observed**) 85 failed, 3 passed of 88 (for example `ENOENT ... schemas/capture-rate.schema.json`; the 3 that passed check what `capture-item` already did; planted fault run under T007).
- T005, 8 Dec 22:08: `npm test -- tests/unit/capture-access.test.ts tests/security/capture-owner-only.test.ts` — first run (**Observed**) both files failed: `Cannot find module '../../services/bff/src/capture/capture-access'`; security file 13 failed, 2 passed, 40 skipped (set-up failed: no table).
- T006, 8 Dec 22:11: `npm test -- tests/contract/calendar-port-1-1.test.ts tests/contract/capture-parity.test.ts` — first run (**Observed**) 9 failed (for example `expected undefined to be 'synthetic-uid-parity'`), 14 passed of 23 (the 14 check what 1.0.0 already does; planted fault runs under T009).

- T007, 8 Dec 22:20: `npm test -- record-store records- canonical-model classification capture-schema capture-owner connector-spec` — 1 failed (CAP-C36, waits for T020), all others passed (**Observed**; count in "Test evidence"). Planted fault for the "no email body column" refusal: with a column `srih_emailbody` added to the contract the test failed (`expected false to be 'bad_data'`); plant removed.

- T008, 8 Dec 22:30: `npm test -- access assistant capture-access capture-owner ring-fencing` — 2 failed (CAP-C30, CAP-C36, wait for T020), 1,616 passed, 17 skipped, 2 todo (**Observed**). Planted faults: the role-name scan failed with a role name written into `capture-access.ts`; with the mock's owner check switched off 17 tests of `capture-owner-only` failed. Both plants removed.
- T009, 8 Dec 22:32: `npm test -- calendar-port-1-1 capture-parity outlook --maxWorkers=3` — 2 failed (CAP-C14, CAP-C16, wait for T020), 337 passed (**Observed**). Planted faults: with the privacy skip and opt-in check switched off and `readChosenEvent` listed, 4 tests of `calendar-port-1-1` failed; plants removed.

## Facts recorded by tasks

- T001 (**Observed** 8 Dec): the base `data/synthetic/config/pack.json` is at `packVersion` **2.14.0**, not the 2.12.0 the plan recorded (other features merged since). By DEC-F018-09 (next minor) **F-018 takes pack 2.15.0**. Wherever the plan documents say "2.13.0" for this feature's pack, read 2.15.0.
- T002 (**not run**): `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/018-capture/contracts/capture-bff.openapi.yaml --ruleset .spectral.yaml` was refused permission in this run. The per-operation `security` block is added to all 16 operations (T001 passes). **The coordinator or a person runs Spectral; T002 stays unticked until a 0-error result is recorded.**

## Plan documents updated

- `contracts/capture-bff.openapi.yaml` (T002: per-operation `security` only).
- `test-strategy.md` (TS-49), `data-model.md` §9.2, `contracts/capture-screens-ui.md` §3, `plan.md` "Performance and reliability" (T003: the four points of plan review pass 3). G3 reports STALE for these; expected.

## Assertions still failing until T020 (seeded cases; they are not skipped)

Each fails with "`capture-answer-key.json` does not exist yet" (`tests/support/capture-answer-key.ts`).

- `tests/security/capture-owner-only.test.ts` — "TS-25 CAP-C36 the planted item of another user". Needs capture-item rows in the records seed (`srih_captureitems`) and the case's `users[].userId` / `itemExpected`.
- `tests/unit/capture-access.test.ts` — "story_3 CAP-C30 ...". Needs `users[].itemScope` / `itemSensitivity` where `itemExpected`.
- `tests/contract/capture-parity.test.ts` — "TS-46 CAP-C14-..." and "TS-46 CAP-C16-...". Needs `iCalUId` in `sys-021.json` (one value for the copies of one meeting) and the case's `sourceRefs`.

## Decisions taken by default

- **ASSUMPTION** (T006): a case's `sourceRefs` in the capture answer key are the Graph ids of its calendar copies. T019/T020 follow this or change the test's one line that reads them.
- **ASSUMPTION** (T007): CR-F018-01 needs two contract files of other features, which the task's folder list did not name: F-005 `contracts/record-store-webapi.openapi.yaml` (columns, four tables, the relationship; `info.version` stays 1.4.0 because a test pins it and the change only adds) and F-017 `contracts/outlook-calendar-graph.openapi.yaml` (`iCalUId` in `$select` and `Event`; CR-F018-03 names it).
- **ASSUMPTION** (T007): the four new tables are listed in a new `CAPTURE_TABLE_NAMES` (in `ALL_TABLE_NAMES`), not in `TABLE_NAMES`, which stays the 28 business tables.
- **ASSUMPTION** (T007): the store column of a waiting attachment's interaction is `srih_interactionref`. `srih_interaction` would be a part of the existing relationship name `srih_interaction_topic`, which F-005's test of vendor names in the connector reads as a column name.
- **ASSUMPTION** (T007): the records mock gives a capture row that names no user to its creator (as Dataverse makes the creator the owner), so F-005's data-class test passes unchanged.
- **ASSUMPTION** (T007): no capture row is deleted or has its scope changed, even by its owner (data-model §8 gives no Delete privilege).
- **ASSUMPTION** (T008): `captureAccessOf` throws for a user with no team scope (the contract gives it no "none" answer); callers ask `mayUseCapture` first. A scope the user holds with no clearance is not counted.
- **ASSUMPTION** (T008): data-model §8 also asks the backend to put the user's scopes and levels into every capture query. CON-08 can express one `in` list only, so `capture-records.ts` asks `user eq me` and F-006's second check drops a row outside the user's scope or level before anything leaves the backend (it records `access.mismatch`). For the security lead with OI-10 / threat model R-07 at the code gate.

## Edits to other features' files (what, why, tests)

| File | What and why | Tests |
|---|---|---|
| `services/bff/src/access/record-facts.ts`, `access-reads.ts` (F-006) | Supply and apply the owner fact; without it every capture row counts as nobody's (CR-F018-02 A) | F-006 and assistant suites, under T008 |
| `mocks/record-store/columns.ts` `canonicalFieldOf` | Writes the table in camel case as the setting does (`captureItem.noteText`), or the mock would not hide the note text | records mock suites, T007 |
| `mocks/record-store/draft-rule.ts` | `hubUserOf` exported, reused by the owner rule | same |
| `tests/unit/record-store-mapping.test.ts` (F-005) | Its list of contract tables now includes `CAPTURE_TABLE_NAMES` (as F-023 added to it) | itself |
| `tests/support/access-settings-fixtures.ts` (F-006) | `captureItem.noteText` added to the opinion fields: settings that do not hide every opinion field are unusable | access unit suites, T008 |
| `data/synthetic/` generated files and `seeds/sys-006.json` | Regenerated with `npm run generate`: the seeded `access.hiddenFields` now holds `captureItem.noteText` (without it no user has any access). Pack stays 2.14.0; T020 raises it to 2.15.0 | as above |

| `tests/support/outlook-mock-client.ts`, `tests/unit/outlook-calendar-mapping.test.ts`, `tests/integration/outlook-calendar-read.test.ts` (F-017) | T009 expected F-017's suites to pass unchanged, which cannot be: they hold the `$select` text and the exact list of `CalendarEvent` fields, and CR-F018-03 adds one to each. Only `iCalUId` / `sharedIdentity` added; no assertion removed | Outlook suites, under T009 |

| `tests/unit/register-pack-items.test.ts` (F-014), `interaction-pack-items.test.ts` (F-016), new `tests/support/capture-pack-change.ts` | Both compare today's seed with an earlier pack. The one setting row `access.hiddenFields` now differs by `captureItem.noteText`; only that entry is taken out before comparing (as F-019 did for its planted marker). **A reviewer should check this exception** | both files, 37 passed |

## Follow-ups found (not changed)

- `tests/contract/served-contracts.test.ts` fails: `specs/018-capture/contracts/capture-bff.openapi.yaml` is in no served or excluded list yet. It has failed since the contract was written; the task that serves the capture doors lists it.
- `services/bff/src/api/access-settings-routes.ts` counts every business table for the impact preview as the service identity, capture tables included. The mock answers 0; in the real store that identity holds no privilege on them (data-model §8), so a person should check the preview in the sandbox, or a later change leaves the owner-only tables out.
- The mock's rule id RS-21 is now used by F-023 (append-only) and F-018 (owner-only).

## Test evidence

All **Observed** on 8 Dec in simulated mode. A run marked "before the fix" is followed by the rerun that cleared it.

| Command | Result |
|---|---|
| T007 area run (the T007 line above) | 64 files passed, 1 failed; 1,024 tests passed, 1 failed (CAP-C36), 2 todo |
| T008 area run (the T008 line above) | 131 files passed, 2 failed; 1,616 passed, 2 failed (CAP-C30, CAP-C36), 17 skipped, 2 todo |
| T009 area run (the T009 line above) | 40 files passed, 1 failed; 337 passed, 2 failed (CAP-C14, CAP-C16) |
| `npm run type-check`, `npm run lint`, `npm run build` | all passed |
| `npm test -- tests/unit tests/contract packages --maxWorkers=3` | before the fix: 459 files passed, 5 failed; 5,453 tests passed, 6 failed (CAP-C14, CAP-C16, CAP-C30, served-contracts, two pack-items) |
| the two pack-items files, after the fix | 37 passed |
| `npm test -- tests/security --maxWorkers=2` | before the fix: 103 files passed, 2 failed; 707 passed, 2 failed (CAP-C36, foundation-scan), 2 todo |
| foundation-scan and capture-access, after the fix | 36 passed, 1 failed (CAP-C30) |
| `npm test -- tests/system/risk tests/system/record tests/system/access --maxWorkers=2` | 30 files, 311 tests, all passed |
| `npm test -- services/bff scripts/check-token-use --maxWorkers=2` | 3 files, all passed |
| `npm test -- apps/web packages/design-tokens --maxWorkers=2` | 58 files, 477 tests, all passed |
| `npm test -- tests/integration tests/infra tests/scenarios --maxWorkers=2` | 261 files passed; 1,614 passed, 19 skipped, 2 todo |
| `npm test --` the other `tests/system` files, `--maxWorkers=2` | 67 files, all passed (with the 30 above: all 97 system files) |

Not run: `tests/performance`, browser (e2e) tests, a security scan (gitleaks needs a person), Spectral (see T002). Residency and Graph-scope checks were not run: no region, service or scope changed.


## How to read this change

**T004 to T009** (the store, access and calendar groundwork), in reading order:

1. `packages/canonical-model/schemas/` — the new columns and the four new tables. `x-owner-column` marks a table whose rows belong to one user.
2. `mocks/record-store/capture-owner-rule.ts` — the store's side of "one user only".
3. `packages/access-model/visibility.ts` (`isAnotherUsersRow`) and `decide-action.ts` — the hub's side of the same rule, asked before scope and level.
4. `services/bff/src/capture/capture-access.ts` — who may use capture, and the scope and level of their rows.
5. `services/bff/src/capture/capture-records.ts` — every capture read, always `user eq me`.
6. `connectors/outlook-calendar/mapping.ts` — `sharedIdentity` from `iCalUId`.
