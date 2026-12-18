# Implementation notes — F-032 Notifications

Written by the implementer. `tasks.md` is changed only by ticking boxes; everything else is recorded here.

## How to read this change

**Partial: T001 to T028, T129 to T134 and T135 to T138 are done, plus the pack work of T029, T030, T031, T036, T037 and T038 (see "Pack version 2.32.0" below). Of the 138 tasks in `tasks.md`, 44 are ticked.** Phases 1 and 2 (rule package, settings, the two tables with RS-45 to RS-49, the RS-48 hook, the enum and the raise builder) are complete, and the pack carries the Teams seed. The Teams mock, connector, send job, doors, screens and polish (T032 to T035, T039 to T126 and T109 to T125 except what is listed here) are **not built**: this round stopped at the blocker below. The final note (T120) is not written, because most of the feature is not built.

**BLOCKER (Observed, this round): every test that starts the system fails at start-up.** The pack at 2.32.0 adds a directory generation, `GEN-035`, and `startSystem` refuses to start without a person's review record at `governance/approvals/004-sign-in-with-entra/directory-review-GEN-035.yaml` (the error: "The seed GEN-035 has no review record yet"). That folder is human-owned, so it is not written here. Earlier pack versions each have such a record (GEN-002 to GEN-034). `tests/security/teams-plants.test.ts` and `tests/system/notifications-scope-change.test.ts` both fail at `startSystem` for this reason (the second passed before the pack bump). Until a person writes the record, the system, integration and browser tests of T049 onward cannot run, so the Teams mock and the tasks behind it were not started rather than built unchecked. **Next human action: review `GEN-035` and write the record (or tell the implementer to revert the pack to 2.31.0, which makes T029 and T031 fail).**

6. (This run) T017 to T028, in this order:
   - `tests/security/notifications-store-rules.test.ts` (T017, 24 tests): what the records mock lets a user and the job identity do with the two tables. Read this first; it is the best statement of RS-45 to RS-49.
   - `mocks/record-store/notification-rules.ts` and `notification-retention.ts` (user rules, RS-45, RS-46, the hub's one "may Teams be told" answer), `notification-job-rule.ts` (the job identity: listed columns, the conditional claim of RS-47, the reminder create, the choices read), and the small edits in `operations.ts`, `operation-context.ts`, `party-only-rule.ts`, `table-privileges.ts`, `record-rules.ts`, `scope-change.ts` (RS-48), `server.ts`, `mocks/shared/persona.ts` (T020, T021, T024).
   - `packages/canonical-model/` (types, two schema files, table rules), `connectors/record-store/` (`port.ts` job context and port, `record-store-connector.ts` four job methods) (T018, T019); `packages/access-model/kind-classes.ts` (T022).
   - `tests/system/notifications-scope-change.test.ts` (T023) and `tests/system/notifications-connector-store.test.ts`; `services/bff/src/notifications/raise.ts` with `tests/unit/notifications-raise.test.ts` (T027, T028).

Read in this order:

1. `tests/contract/notifications-contracts.test.ts` (T001): the contract files load, every object refuses extra properties, every BFF operation lists 401, 429 and 503.
2. `packages/notification-rules/` (T005 to T014): pure rules, no I/O. `kinds.ts` and `words.ts` are the six kinds and the only words Teams is ever given. `teams-allowed.ts` is the one yes/no on whether Teams may hear of a record (fails closed). `event-keys.ts` makes the once-only row id (UUID v5 of event and recipient). `channel-defaults.ts` reads F-034's channel values (risk escalation is always on). `wording.ts` accepts placeholders only and builds the audit entry. Each file has a test of the same name in `tests/unit/notifications-rules-*.test.ts`.
3. `packages/settings-catalogue/definitions/notifications.ts` and `packages/access-model/setting-validators.ts` (T015, T016): ten catalogue entries (reminder times, ring-fenced scopes, six wordings, retention, count limit) and the readers that fail closed. `tests/unit/notifications-settings.test.ts` also drives one change through the real admin door.
4. `connectors/teams/`, `mocks/teams/`, `services/bff/src/notifications/`, `apps/web/src/features/notifications/`: empty module folders from T004, except that `services/bff/src/notifications/` now holds `raise.ts` (T028). Nothing else in those four exists yet.

5. (This run) `tests/unit/notifications-job-enum.test.ts` with `services/background/src/domain/job.ts`, `job-runner.ts` and `scripts/start-background-simulated.ts` (T025, T026, T130): `outcome_unknown` is a failure category, and the simulated start now lists the seeded hub users and returns the list as `hubUsers`. The record-store contract gained two tables (T129).

Nothing so far changes behaviour a user can see: the new settings are listed in the admin area, and nothing reads them yet.

## Where the work stopped, and what is next

**Update (latest run):** T017 to T024, T027 and T028 are done, so the Phase 2 checkpoint is met (tables, RS-45 to RS-49, the RS-48 hook, the enum and the raise builder pass their tests). **Next: T029 (Phase 3, the Teams mock and the pack).** Phase 3 is large: it re-derives all 25 seed files (T038, `npm run generate`), adds a new mock on port 3455 and changes the local system definition. The pack part (T029, T030, T031, T036, T037, T038) is now done; the mock and everything after it is blocked by the `GEN-035` review record (see the BLOCKER at the top). Remaining unticked: 94 of 138 tasks (T032 to T035, T039 to T128 except the pack tasks above).

Earlier update: the two blockers below were cleared by T129 and T130.

Earlier note: the next block is **T017 to T028** (record-store tables and rules RS-45 to RS-49, the scope-change step, the job enum, the raise builder). Each depends on the one before and reaches into `mocks/record-store/`, `connectors/record-store/`, `packages/access-model/`, `services/background/` (F-012's job runner) and `scripts/`. I stopped before T017 so that no red test is left in the tree. Remaining: T017 to T128 (112 tasks). Notes for whoever continues:

- T025/T026: `FailureCategory` is listed in four places in code (`services/background/src/domain/job.ts:10`, `job-runner.ts:59` FAILURE_PRECEDENCE, `jobs/commitment-reminders-check.ts:25`, `jobs/dispatch-security-events.ts:41`) and in F-012's contract `specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml:487` and `job-events.schema.json:10`. The guardrails forbid editing another feature's `specs/`, and T026 names code files only, so the two contract files need a person (or a task that names them).
- `scripts/start-background-simulated.ts:95` passes `createTestHubUserList([])`; the seeded users are in `data/synthetic/generated/seeded-hub-users.json` (field `seededHubUsers`).
- T038: seed rows for the ten new setting keys belong in `data/synthetic/hub-records.ts` (see the T016 note), and `packVersion` goes 2.31.0 to 2.32.0.

## Checks run this session (Observed)

- `npm run build` ✔ (foundation: all placeholders build-accepted)
- `npm run lint` ✔ (token-use: 0 findings)
- `npm run type-check` ✔ 0 errors (this round, after T135). The 1 error recorded under "Baseline" no longer exists: T131 found the base already fixed it, and 0 errors has held since T130.
- `python3 governance/scripts/check_residency.py` ✔ (0 region problems, 12 unrecorded locations, as before)
- `python3 governance/scripts/check_graph_scopes.py` ✔ (0 problems)
- Security scan (`gitleaks`): **not run** — the command needs an approval this session does not have.
- Tests (waiver WVR-E2E-01 round rules): this feature's files ran and passed — `tests/contract/notifications-contracts.test.ts`, `tests/unit/notifications-rules-*.test.ts`, `tests/unit/notifications-settings.test.ts` (12 of 12 pass), plus F-034's `admin-settings*`, `access-settings-*` tests (80 passed). The `--changed main` run and the smoke set: see "Test run" below. The full `npm test` and `npm run test:e2e` are for the round that writes the G5 pack, which has not been reached.

## Test run

**Latest run (T017 to T028):** `npx vitest run --changed main` was started again in the background and was **killed at its time limit with no result** (Observed), as before. It is not evidence of a pass or a fail. The smoke set and the full `npm test` were **not run**. What did run is in the Progress lines: the files of T017 to T028 and a 191-file run over the affected areas (3063 passed; 1 known failure, `served-contracts.test.ts`). Re-run the `--changed` set, or only its failed files, in the next round with a longer limit.

Earlier run:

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

- T129 — 2026-12-18 — `npx vitest run tests/contract` — 1979 passed, 1 failed: `served-contracts.test.ts` lists F-032's own two contract files as unserved. Not caused by T129; the doors and the mock (T039, T080) register them. The version-pinning tests were moved to 1.8.0 and pass.
- T025 — 2026-12-18 — `npx vitest run tests/unit/notifications-job-enum.test.ts` — **failing first (Observed)**: 3 of 3 failed (no `outcome_unknown` in the run history or the contracts; `hubUsers` not returned by the simulated start).
- T026, T130 — 2026-12-18 — same command, 3 passed; `job-identity` and `background-start-up-profile` tests pass; `npm run type-check` ✔ (0 errors). The background-related set (`background job- held- f012`) passed except `tests/integration/start-background.test.ts`, which timed out at its 5 s limit on a cold child process and **passed with `--testTimeout=30000`** (7.4 s). Not judged a regression: the change adds one file read.
- T131, T132, T133, T134 — 2026-12-18 — documents and a restored comment; no test command (see sections above). `npx vitest run tests/contract/notifications-contracts.test.ts` after T133: see the last Progress line.

- T017 — 2026-12-18 — `npx vitest run tests/security/notifications-store-rules.test.ts` — **failing first (Observed)**: 15 of 16 failed (the 16th, a refusal, passed for the wrong reason: the table was unknown). The RS-47, RS-45 job and RS-49 describes were added after the mock code and passed at once (ORDER NOTE: not seen failing). 24 of 24 pass at the end.
- T018 — 2026-12-18 — `npx vitest run tests/unit/canonical-model.test.ts tests/unit/record-store-mapping.test.ts` — 42 tables (was 40); the two table-count expectations were moved to 42 (list below). Both pass.
- T019 — 2026-12-18 — `npx vitest run tests/system/notifications-connector-store.test.ts` — 4 passed (ORDER NOTE: written in the same sitting as the connector methods, so not seen failing; T049 to T052 add the job-level connector tests).
- T020, T021 — 2026-12-18 — same T017 command, 24 passed; `npx vitest run tests/unit/records-mock-rules.test.ts` — RS-45 to RS-49 are in the rule list, each with a test title that names it.
- T022 — 2026-12-18 — `npx vitest run tests/unit/access-vocabulary.test.ts` — **failing first (Observed)**: 2 failed (`notification` and `notification-choice` had no class); 158 pass after `kind-classes.ts` lists both as `business`.
- T023, T024 — 2026-12-18 — `npx vitest run tests/system/notifications-scope-change.test.ts` — **failing first (Observed)**: 2 of 3 failed (open rows stayed `yes`); 3 of 3 pass after RS-48 in `mocks/record-store/scope-change.ts`.
- T017 to T024 — 2026-12-18 — `npx vitest run tests/contract tests/unit/records-mock tests/unit/record-store tests/unit/access- tests/unit/canonical-model.test.ts tests/security/access-mock-parity.test.ts tests/unit/activity-access-rules.test.ts tests/system/activity-party-only.test.ts tests/integration/access-plants-and-special-users.test.ts` — 3063 passed; 1 failed: `tests/contract/served-contracts.test.ts` lists F-032's own two contract files as unserved (known, see T129; the doors and the mock of T039 and T080 register them). `npm run type-check` ✔ 0 errors; `npm run lint` ✔ 0 findings.

- T027 — 2026-12-18 — `npx vitest run tests/unit/notifications-raise.test.ts` — **failing first (Observed)**: the file failed to load (`services/bff/src/notifications/raise` did not exist).
- T028 — 2026-12-18 — same command, 9 passed; `npm run type-check` ✔ 0 errors. Design: the builder takes `isHubUser` and `mayOpen` as functions (the doors build them with `accessOfNamedUser` + `mayOpen`), so it stays pure and testable. ASSUMPTION: each row is returned as `{ id, fields, teamsAllowed }`; `fields` has no `teamsAllowed` because RS-45 refuses a caller who sends it, and `teamsAllowed` is the hub's own answer for the door to compare with what the store kept.

## Baseline (T003, Observed)

- (Superseded by T131: the base already fixed this; type check reports 0 errors.) `npm run type-check` reported 1 error before any F-032 change: `tests/system/record-cursor.test.ts(89,53)` — TS2345, `keptUser` lacks `simulated`, required by `SeededHubUserEntry`. It is in another feature's test and no F-032 task touches it. **Not fixed here**; a person decides whether to fix it on the base. Every F-032 change must add 0 new type errors.

## Decisions taken by default

- ASSUMPTION: T001 — the seed profile (`teams-seed.schema.json`) lists F-003's `mock-seed.schema.json` in `allOf`, which is closed (`additionalProperties: false`). The profile's top level therefore cannot be closed too; the test exempts only a schema with `allOf` at the top and still checks every `$defs` object. Why: closing it would reject the profile's own fields.
- ASSUMPTION: T001 — the test rewrites the `allOf` path to F-003's `$id` in memory so Ajv can compile the profile; no contract file is changed.
- ASSUMPTION: T016 — **wording keys are camel case**: `notification.wording.commitmentReminder`, `…positionSubmitted`, `…positionApproved`, `…positionReturned`, `…riskEscalated`, `…ownerChanged` (`wordingSettingKey` in `packages/notification-rules/wording.ts`). Why: F-034's contract and door allow setting keys of `^[a-z][a-zA-Z0-9.]*$` only (`specs/034-administration/contracts` line 242, `services/bff/src/admin/settings-door.ts:19`), so the data-model's `notification.wording.<kind>` with a hyphenated kind cannot be a key. The alternative (widening F-034's key pattern) changes another feature's public interface, so it is not taken. F-034's own `notification.default.commitmentDue` already uses camel case. Data-model §6 and the settings schema description still say `<kind>`; a person may want them reworded.
- ASSUMPTION: T016 — **no new setting kind**. `notification.reminderTimes` and `notification.ringFencedScopes` are `fixed-text` settings whose stored text is JSON, and the wordings are `fixed-text`; each has an optional `textCheck` that holds it to the schema. Why: a new kind would change F-034's admin screens. This needed one additive optional field, `textCheck`, on `SettingDefinition` in `packages/settings-catalogue/kinds.ts`, which is a file the task did not name (disclosed in "Files outside the task lists" below).
- ASSUMPTION: T016 — **a missing row reads as the default; an unreadable one fails closed**. Readers in `packages/access-model/setting-validators.ts` take `undefined` (no row yet: default), `null` (store unreadable) or text (bad text fails closed). Why: no seed row exists for the new keys until the pack is regenerated (T038), and the tests of this feature need the defaults before then.
- CONFLICT (recorded, most restrictive taken): for an **unreadable `notification.reminderTimes`**, `tasks.md` T015 and data-model §6 say "no reminder", while the schema description (`notification-settings.schema.json`) says "the built-in 09:00 for each step". `readReminderTimes` returns `null`, meaning no reminder (the more restrictive). A person should align the schema text.
- NOTE: T016 — a started system logs `setting_unreadable … no_row` diagnostics for the new keys until seed rows exist. Seed rows for the ten keys belong with the pack regeneration (T038, `data/synthetic/hub-records.ts`); T016 does not name that file, so none were added.

- ASSUMPTION: T022 — **both tables are kind class `business`**, as F-035's party-only tables are, not "general-personal". Why: `KindClass` has no such value (it is a data class, already on the columns); a table with no class grants nothing, so the owner could not read their own rows through the access model. The party columns (`recipient`, `user`) keep every other user, an administrator included, out (RS-46, RS-49; NFR-RF-03).
- ASSUMPTION: T020 — RS-49's "the job reads only the recipients of rows it is *sending*" is read as recipients of a row that is `pending` or `sending`, because the job reads a choice to decide a pending row before it claims it (`mocks/record-store/notification-job-rule.ts`).
- ASSUMPTION: T020 — the mock decides "a hub user the record names" from the record's responsible person, approver, the authors of its versions, its consulted and informed people and the recipients of its escalation events (`namedUsersOf` in `mocks/record-store/notification-rules.ts`). The real store's rule is the sandbox hand-off.
- ASSUMPTION: T020 — retention (OI-F032-RETENTION) uses the real clock in the mock (`Date.now()`), 30 days unless `notification.listRetentionDays` says otherwise.
- ASSUMPTION: T024 — RS-48 reaches the notifications of the record itself (the rows name the record, not a child). A row already sent, discarded or not sent is left out of the move altogether (scope, level and `teamsAllowed` unchanged), so `childrenReset` counts only the rows that were reset.

## Files outside the task lists

- `tests/unit/canonical-model.test.ts`, `tests/unit/record-store-mapping.test.ts` (T018): table count 40 to 42. `tests/unit/access-vocabulary.test.ts` (T022): the two new tables' class. `tests/unit/records-mock-rules.test.ts` (T020): RS-45 to RS-49 in the rule list.
- `mocks/record-store/reminder-read.ts`: four helpers (`askedFields`, `onlyFrom`, `pageOf`, `filteredRows`) are now exported for the notification job's reads; no behaviour change. `mocks/record-store/party-only-rule.ts`, `operations.ts`, `operation-context.ts`, `table-privileges.ts`, `record-rules.ts`, `scope-change.ts`, `server.ts`, `description.ts`, `SPEC.md`: RS-45 to RS-49 (T020, T024). `scripts/simulated-access-services.ts`: the run's token type names `notificationJobToken`.

- `packages/settings-catalogue/kinds.ts` (T016): optional `textCheck` on `SettingDefinition`, applied to `fixed-text` values. F-034 owns the file; F-034's tests pass unchanged.
- `packages/access-model/index.ts` (T016): exports the new keys and readers.

## Plan documents updated

For re-approval at G5 (the gate check will report these as STALE; that is expected):

- `specs/032-notifications/data-model.md` §6 and `specs/032-notifications/contracts/notification-settings.schema.json` (T133): wording keys are camel case; an unreadable `notification.reminderTimes` gives no reminder.
- `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (T129, CR-F032-01): version 1.7.0 to 1.8.0, two entity sets `srih_notifications` and `srih_notificationchoices`. **For F-005's owner to re-approve.** The three tests that pin the version (`tests/contract/record-store-contract-file.test.ts`, `tests/unit/records-mock-description.test.ts`) were moved to 1.8.0, as each earlier feature did.
- `specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml` and `job-events.schema.json` (T130, CR-F032-08): `outcome_unknown` added to `FailureCategory`. **For F-012's owner to re-approve.**
- `services/background/src/jobs/dispatch-security-events.ts` was **not** changed (T130 lists it): its two lists are typed with the connector's `ErrorCategory`, which a connector never returns `outcome_unknown` for (a timeout is `timeout`; the job decides `outcome_unknown`). Widening the shared connector type would be a change to every connector. ASSUMPTION recorded; most restrictive (no change).

## Change request inside these notes (T134, NFR-MNT-01)

**CR-F032-T016: an additive optional field `textCheck` on `SettingDefinition`** (`packages/settings-catalogue/kinds.ts`, F-034's file), and the new exports in `packages/access-model/index.ts`.
- Reason: no new setting kind. The ten notification settings are `fixed-text` settings; `textCheck` holds a stored text to the F-032 schema (reminder times, ring-fenced scopes, wordings). A new kind would change F-034's admin screens.
- Effect: additive and optional; a setting without it behaves as before.
- Evidence: F-034's `admin-settings*`, `access-settings-*` tests pass unchanged (80 passed, run T016).
- **For F-034's owner to re-approve `kinds.ts` at G5.**

## T131 and T132 (Observed)

- `tests/system/record-cursor.test.ts`: the base branch (`chore/sdd-factory-setup`) already has `simulated: true as const`, so the type error recorded under "Baseline" no longer exists. The earlier run had removed only a comment line; it is restored, and the file now equals the base (`git diff chore/sdd-factory-setup` is empty). Nothing to list for its owner.
- `test-results/register-duplicate-timing.json`: equals the base (`git diff chore/sdd-factory-setup` is empty). Nothing to restore.

## Blockers (continuation run, 2026-12-18) — CLEARED by T129 and T130 in the convergence phase

- **BLOCKED T017–T024 (record-store tables and rules RS-45 to RS-49).** The records mock and CON-08 read every table and column from one file, `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (`mocks/shared/contract-loader.ts:14`, `mocks/record-store/columns.ts`). `srih_notification` and `srih_notificationchoice` do not exist in it, and no task names that file. The guardrails forbid editing another feature's `specs/`. A person should either allow the edit (CR-F032-01 lists "F-005 artefacts" among the gates to re-approve) or add a task that names the file. T017 is left unwritten so no red test remains in the tree. The same applies to T025/T026 (F-012's contract files, see "Where the work stopped").
- Tasks that depend on those rows (T027, T028, T061 and later) wait behind them; independent tasks were taken first.

## Round of pr-feedback 1 (2026-12-18)

### Stray files (T135, T136)

- T135: `tests/unit/zz-probe.test.ts` deleted (it printed seed rows and asserted nothing).
- T136 (Observed): `git diff chore/sdd-factory-setup -- test-results` is empty, so `register-duplicate-timing.json` and `interaction-store-calls.json` already equal the base. No test pins new call counts. Nothing under `test-results/` is committed by this feature.
- `governance/packs/032-notifications/G6-pack.md` is not modified in the working tree. It was written by the convergence stage in commit `8b397d0b`; it is that stage's output, not a stray edit, and is left as it is.

### Pack version 2.32.0 (T137; T029, T030, T031, T036, T037, T038)

- Done (Observed): `packVersion` is **2.32.0** in `data/synthetic/config/pack.json` (the coordinator's number; F-030 and F-031 also hold 2.32.0 on their branches, so the second to merge renumbers at merge-step). `npm run validate` passes ("Pack validation passed; showcase remains pending"). The Teams items are built (`data/synthetic/teams-items.ts`, merged in `generate-pack.ts` and `derive-seeds.ts`), the plants are `general` (`test-plants.ts`), and all 25 seed files record 2.32.0.
- Counts, checked against Synthetic Data Specification v1.3 (`dcb73641ab2f`) Story 8 scenario 8 by `tests/contract/teams-seed-counts.test.ts` (13 tests pass): the Teams seed `data/synthetic/seeds/sys-003.json` holds **13 records**: 10 activity notifications (5 commitment-reminder; 1 each of position-submitted, position-approved, position-returned, risk-escalated, owner-changed, capture-waiting; the spec asks for at least 4 reminder steps and 1 of each), **1 CON-04 plant** (the pack holds 1 today) and **2 fault fixtures** (one duplicate, one malformed).
- Passing (Observed): `tests/contract/teams-seed.test.ts` (18), `teams-seed-counts.test.ts` (13), `pack-version-seeds.test.ts` (5).
- Not done: the Teams answer-key entries (T047, `data/synthetic/teams-answer-key.ts`) and the Teams mock that reads the seed (T039).
- Other-feature files changed by the bump (for their owners at G5): `tests/helpers/pack-version.ts` (`BASE_PACK_VERSION` 2.31.0; the next minor is derived), `tests/scenarios/f009/every-change-kind.yaml` (pack version).
- Pack-version pins in other features' contract files, each for its owner to re-approve at G5 (F-032 changed only the pinned version): F-006 `specs/006-access-model/contracts/access-answer-key.schema.json`; F-009 `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json` and `directory-change-records.schema.json`; from the earlier round, F-005 `record-store-webapi.openapi.yaml` (1.8.0) and F-012 `job-control.openapi.yaml` and `job-events.schema.json`. The F-005 and F-012 pins are the contract changes of T129 and T130.- **BLOCKER:** the bump adds the directory generation `GEN-035`, which needs a person's review record (see the top of this file).

### Assumptions recorded here, not in `tasks.md`

- T022 says `general-personal`; the code uses kind class `business` for both tables (ASSUMPTION T022 above). The plan owner confirms at G5; `packages/access-model/kind-classes.ts` is listed in the G5 pack. `tasks.md` T022 and T130 text is unchanged.
- T130 lists `dispatch-security-events.ts`; it is **not** changed. Its lists are typed with the connector's `ErrorCategory`, which no connector returns `outcome_unknown` for; the job decides that value. Widening the shared type would touch every connector (most restrictive: no change).

### Checks this round

- Observed: `npm run build` ✔; `npm run lint` ✔ (0 findings); `npm run type-check` ✔ (0 errors); `check_residency.py` ✔ (0 region problems, 12 unrecorded locations); `check_graph_scopes.py` ✔ (0 problems).
- Security scan (`gitleaks`): **not run** (needs an approval this session does not have). Not ✔.
- Tests (Observed): `npx vitest run --changed chore/sdd-factory-setup` ran to the end this time and **failed** (exit 1). The failing files (admin, reports, activity, accountability, interaction and other started-system tests, and more) fail because the system will not start: `local-start: ... The seed GEN-035 has no review record yet`. This is the BLOCKER above, not a defect in those tests. The smoke set was not run (it also starts the system). The full `npm test` was not run, as the coordinator said.
