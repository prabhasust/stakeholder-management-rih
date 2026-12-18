# Implementation notes — F-032 Notifications

Written by the implementer. `tasks.md` is changed only by ticking boxes; everything else is recorded here.

## How to read this change

**Partial: T001 to T016 of 128 are done.** The final note (T120) is not written, because most of the feature is not built.

Read in this order:

1. `tests/contract/notifications-contracts.test.ts` (T001): the contract files load, every object refuses extra properties, every BFF operation lists 401, 429 and 503.
2. `packages/notification-rules/` (T005 to T014): pure rules, no I/O. `kinds.ts` and `words.ts` are the six kinds and the only words Teams is ever given. `teams-allowed.ts` is the one yes/no on whether Teams may hear of a record (fails closed). `event-keys.ts` makes the once-only row id (UUID v5 of event and recipient). `channel-defaults.ts` reads F-034's channel values (risk escalation is always on). `wording.ts` accepts placeholders only and builds the audit entry. Each file has a test of the same name in `tests/unit/notifications-rules-*.test.ts`.
3. `packages/settings-catalogue/definitions/notifications.ts` and `packages/access-model/setting-validators.ts` (T015, T016): ten catalogue entries (reminder times, ring-fenced scopes, six wordings, retention, count limit) and the readers that fail closed. `tests/unit/notifications-settings.test.ts` also drives one change through the real admin door.
4. `connectors/teams/`, `mocks/teams/`, `services/bff/src/notifications/`, `apps/web/src/features/notifications/`: empty module folders from T004. Nothing else in the feature exists yet.

Nothing so far changes behaviour a user can see: the new settings are listed in the admin area, and nothing reads them yet.

## Where the work stopped, and what is next

The next block is **T017 to T028** (record-store tables and rules RS-45 to RS-49, the scope-change step, the job enum, the raise builder). Each depends on the one before and reaches into `mocks/record-store/`, `connectors/record-store/`, `packages/access-model/`, `services/background/` (F-012's job runner) and `scripts/`. I stopped before T017 so that no red test is left in the tree. Remaining: T017 to T128 (112 tasks). Notes for whoever continues:

- T025/T026: `FailureCategory` is listed in four places in code (`services/background/src/domain/job.ts:10`, `job-runner.ts:59` FAILURE_PRECEDENCE, `jobs/commitment-reminders-check.ts:25`, `jobs/dispatch-security-events.ts:41`) and in F-012's contract `specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml:487` and `job-events.schema.json:10`. The guardrails forbid editing another feature's `specs/`, and T026 names code files only, so the two contract files need a person (or a task that names them).
- `scripts/start-background-simulated.ts:95` passes `createTestHubUserList([])`; the seeded users are in `data/synthetic/generated/seeded-hub-users.json` (field `seededHubUsers`).
- T038: seed rows for the ten new setting keys belong in `data/synthetic/hub-records.ts` (see the T016 note), and `packVersion` goes 2.31.0 to 2.32.0.

## Checks run this session (Observed)

- `npm run build` ✔ (foundation: all placeholders build-accepted)
- `npm run lint` ✔ (token-use: 0 findings)
- `npm run type-check` ✘ **1 error, the same one as before any F-032 change** (`tests/system/record-cursor.test.ts(89,53)`, see Baseline). F-032 adds 0.
- `python3 governance/scripts/check_residency.py` ✔ (0 region problems, 12 unrecorded locations, as before)
- `python3 governance/scripts/check_graph_scopes.py` ✔ (0 problems)
- Security scan (`gitleaks`): **not run** — the command needs an approval this session does not have.
- Tests (waiver WVR-E2E-01 round rules): this feature's files ran and passed — `tests/contract/notifications-contracts.test.ts`, `tests/unit/notifications-rules-*.test.ts`, `tests/unit/notifications-settings.test.ts` (12 of 12 pass), plus F-034's `admin-settings*`, `access-settings-*` tests (80 passed). The `--changed main` run and the smoke set: see "Test run" below. The full `npm test` and `npm run test:e2e` are for the round that writes the G5 pack, which has not been reached.

## Test run

`npx vitest run --changed main` was started in the background and was **killed at its time limit with no result** (Observed). It is not evidence of a pass or a fail. The wider suite status is unknown. Re-run it, or only the failed files, in the next round.

## Progress

- T001 — 2026-12-18 — `npx vitest run tests/contract/notifications-contracts.test.ts` — 11 passed. The contracts already exist, so this test passes at once; its first run failed twice and was fixed in the test (see Decisions).
- T002 — 2026-12-18 — `data/synthetic/config/pack.json` read: `packVersion` is still 2.31.0 on this branch, so the target stays **2.32.0** (DEC-F032-13). No other feature has taken it.
- T003 — 2026-12-18 — `npm run build` ✔ (foundation: all placeholders build-accepted); `npm run lint` ✔ (token-use: 0 findings); `npm run type-check` ✘ on the untouched branch, see "Baseline".
- T004 — 2026-12-18 — five module folders with an `index.ts` (and `mocks/teams/server.ts`), each an empty export. Covered by build/lint.
- T005–T009 — 2026-12-18 — `npx vitest run tests/unit/notifications-rules-` — **failing first (Observed)**: 5 files failed, 0 tests ran, because `packages/notification-rules/{kinds,words,teams-allowed,event-keys,channel-defaults,wording}` did not exist.
- T010–T014 — 2026-12-18 — `npx vitest run tests/unit/notifications-rules- tests/contract/notifications-contracts.test.ts` — 6 files, 34 tests passed. `npm run lint` ✔; `npm run type-check` still only the 1 baseline error.
- T015 — 2026-12-18 — `npx vitest run tests/unit/notifications-settings.test.ts` — **failing first (Observed)**: `TypeError: undefined is not a function` (the readers and `wordingSettingKey` did not exist).
- T016 — 2026-12-18 — same command, 12 passed (11 unit + 1 through the started system's admin door: 91 refused 400, 45 accepted and read back). `npx vitest run tests/integration/admin-settings.test.ts tests/unit/admin-settings-view.test.ts tests/unit/admin-settings-section.test.tsx tests/unit/access-settings-check.test.ts tests/unit/access-settings-change.test.ts tests/unit/admin-settings-catalogue.test.ts` — 80 + 12 passed (F-034 unchanged).

## Baseline (T003, Observed)

- `npm run type-check` reports 1 error before any F-032 change: `tests/system/record-cursor.test.ts(89,53)` — TS2345, `keptUser` lacks `simulated`, required by `SeededHubUserEntry`. It is in another feature's test and no F-032 task touches it. **Not fixed here**; a person decides whether to fix it on the base. Every F-032 change must add 0 new type errors.

## Decisions taken by default

- ASSUMPTION: T001 — the seed profile (`teams-seed.schema.json`) lists F-003's `mock-seed.schema.json` in `allOf`, which is closed (`additionalProperties: false`). The profile's top level therefore cannot be closed too; the test exempts only a schema with `allOf` at the top and still checks every `$defs` object. Why: closing it would reject the profile's own fields.
- ASSUMPTION: T001 — the test rewrites the `allOf` path to F-003's `$id` in memory so Ajv can compile the profile; no contract file is changed.
- ASSUMPTION: T016 — **wording keys are camel case**: `notification.wording.commitmentReminder`, `…positionSubmitted`, `…positionApproved`, `…positionReturned`, `…riskEscalated`, `…ownerChanged` (`wordingSettingKey` in `packages/notification-rules/wording.ts`). Why: F-034's contract and door allow setting keys of `^[a-z][a-zA-Z0-9.]*$` only (`specs/034-administration/contracts` line 242, `services/bff/src/admin/settings-door.ts:19`), so the data-model's `notification.wording.<kind>` with a hyphenated kind cannot be a key. The alternative (widening F-034's key pattern) changes another feature's public interface, so it is not taken. F-034's own `notification.default.commitmentDue` already uses camel case. Data-model §6 and the settings schema description still say `<kind>`; a person may want them reworded.
- ASSUMPTION: T016 — **no new setting kind**. `notification.reminderTimes` and `notification.ringFencedScopes` are `fixed-text` settings whose stored text is JSON, and the wordings are `fixed-text`; each has an optional `textCheck` that holds it to the schema. Why: a new kind would change F-034's admin screens. This needed one additive optional field, `textCheck`, on `SettingDefinition` in `packages/settings-catalogue/kinds.ts`, which is a file the task did not name (disclosed in "Files outside the task lists" below).
- ASSUMPTION: T016 — **a missing row reads as the default; an unreadable one fails closed**. Readers in `packages/access-model/setting-validators.ts` take `undefined` (no row yet: default), `null` (store unreadable) or text (bad text fails closed). Why: no seed row exists for the new keys until the pack is regenerated (T038), and the tests of this feature need the defaults before then.
- CONFLICT (recorded, most restrictive taken): for an **unreadable `notification.reminderTimes`**, `tasks.md` T015 and data-model §6 say "no reminder", while the schema description (`notification-settings.schema.json`) says "the built-in 09:00 for each step". `readReminderTimes` returns `null`, meaning no reminder (the more restrictive). A person should align the schema text.
- NOTE: T016 — a started system logs `setting_unreadable … no_row` diagnostics for the new keys until seed rows exist. Seed rows for the ten keys belong with the pack regeneration (T038, `data/synthetic/hub-records.ts`); T016 does not name that file, so none were added.

## Files outside the task lists

- `packages/settings-catalogue/kinds.ts` (T016): optional `textCheck` on `SettingDefinition`, applied to `fixed-text` values. F-034 owns the file; F-034's tests pass unchanged.
- `packages/access-model/index.ts` (T016): exports the new keys and readers.

## Plan documents updated

None yet.

## Blockers (continuation run, 2026-12-18)

- **BLOCKED T017–T024 (record-store tables and rules RS-45 to RS-49).** The records mock and CON-08 read every table and column from one file, `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (`mocks/shared/contract-loader.ts:14`, `mocks/record-store/columns.ts`). `srih_notification` and `srih_notificationchoice` do not exist in it, and no task names that file. The guardrails forbid editing another feature's `specs/`. A person should either allow the edit (CR-F032-01 lists "F-005 artefacts" among the gates to re-approve) or add a task that names the file. T017 is left unwritten so no red test remains in the tree. The same applies to T025/T026 (F-012's contract files, see "Where the work stopped").
- Tasks that depend on those rows (T027, T028, T061 and later) wait behind them; independent tasks were taken first.
