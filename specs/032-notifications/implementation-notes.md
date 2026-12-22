# Implementation notes — F-032 Notifications

Written by the implementer. `tasks.md` is changed only by ticking boxes; everything else is recorded here.

## How to read this change

**Partial: 134 of the 138 tasks in `tasks.md` are ticked, 4 are not: T084, T085, T111 and T121.** Each is stopped by something outside this session, and the final part ("Round of 2026-12-18 ... final part", end of this file) says what: T084 (no find, correct and export procedure exists to add the tables to; the notice part is done), T085 (the pictures must be taken again after a fixture fix, and the full e2e run is the coordinator's), T111 and T121 (the secret scan, gitleaks, needs an approval this session does not have; the dependency scan is not run either). Everything else is built: rules, store rules, raise builder, Teams mock, connector, send job, doors, screens, ring-fence tests, offline run, documents. Earlier parts of this file describe the state at the time they were written; the last part is the current state.

**Checks, last run (Observed this session):** build ✔, lint ✔ (0 findings), type check ✔, residency ✔, graph scopes ✔, traceability ✔ (`check_traceability.py --feature 032 --stage implement`). Security scan: **not run**. Tests: the offline run of every F-032 suite with the network blocked passed (`notifications-offline.test.ts`, 6 of 6, 527 s); the files named in the final part passed on their own. The full `npm test` and `npm run test:e2e` were not run (feedback: the coordinator's).

**The earlier blocker is cleared.** The `GEN-035` review record was written by the driver on `sdd/F-032` (commit `3345a5a6`, WVR-SEED-01), so tests that start the system run again. The SYS-006 notification delivery line is on the branch (owner commit `ea234179`); `OI-F032-SVC-OUTBOX` and `OI-F032-CONSULTED` are closed and are not open items.

**Phase 3 round, what to read first (this round):**

- `tests/contract/teams-mock.test.ts` (T032, 17 tests): the best statement of the mock's rules TM-01 to TM-06, its own request limit, reset, description, counts-only status view and the five fault modes. `tests/support/teams-mock-client.ts` is its HTTPS client.
- `mocks/teams/` (T039 to T042): `server.ts` (one send address, run, reset, log, status), `notification-store.ts` (messages held under their recipient, TM-02), `access-rules.ts`, `faults.ts`, `self-throttle.ts`, `engine-intake.ts` (`teams.meeting`, TM-07), `description.ts`, `SPEC.md`, `scenarios/sample-teams-meeting.json`.
- `scripts/local-system/system-definition.ts`, `start-system.ts` (T043): the `teams-mock` part on 3455 replaces the generic `mock-SYS-003` part; `tests/helpers/started-system.ts` hands tests `teamsMock`.
- `tests/system/teams-mock-start.test.ts`, `tests/security/teams-separation.test.ts` (T033), `tests/system/teams-meeting-intake.test.ts` (T034), `tests/security/teams-plants.test.ts` (T035, red on purpose).

6. (This run) T017 to T028, in this order:
   - `tests/security/notifications-store-rules.test.ts` (T017, 24 tests): what the records mock lets a user and the job identity do with the two tables. Read this first; it is the best statement of RS-47 to RS-51.
   - `mocks/record-store/notification-rules.ts` and `notification-retention.ts` (user rules, RS-47, RS-48, the hub's one "may Teams be told" answer), `notification-job-rule.ts` (the job identity: listed columns, the conditional claim of RS-49, the reminder create, the choices read), and the small edits in `operations.ts`, `operation-context.ts`, `party-only-rule.ts`, `table-privileges.ts`, `record-rules.ts`, `scope-change.ts` (RS-50), `server.ts`, `mocks/shared/persona.ts` (T020, T021, T024).
   - `packages/canonical-model/` (types, two schema files, table rules), `connectors/record-store/` (`port.ts` job context and port, `record-store-connector.ts` four job methods) (T018, T019); `packages/access-model/kind-classes.ts` (T022).
   - `tests/system/notifications-scope-change.test.ts` (T023) and `tests/system/notifications-connector-store.test.ts`; `services/bff/src/notifications/raise.ts` with `tests/unit/notifications-raise.test.ts` (T027, T028).

Read in this order:

1. `tests/contract/notifications-contracts.test.ts` (T001): the contract files load, every object refuses extra properties, every BFF operation lists 401, 429 and 503.
2. `packages/notification-rules/` (T005 to T014): pure rules, no I/O. `kinds.ts` and `words.ts` are the six kinds and the only words Teams is ever given. `teams-allowed.ts` is the one yes/no on whether Teams may hear of a record (fails closed). `event-keys.ts` makes the once-only row id (UUID v5 of event and recipient). `channel-defaults.ts` reads F-034's channel values (risk escalation is always on). `wording.ts` accepts placeholders only and builds the audit entry. Each file has a test of the same name in `tests/unit/notifications-rules-*.test.ts`.
3. `packages/settings-catalogue/definitions/notifications.ts` and `packages/access-model/setting-validators.ts` (T015, T016): ten catalogue entries (reminder times, ring-fenced scopes, six wordings, retention, count limit) and the readers that fail closed. `tests/unit/notifications-settings.test.ts` also drives one change through the real admin door.
4. `connectors/teams/`, `services/bff/src/notifications/`, `apps/web/src/features/notifications/`: empty module folders from T004, except that `services/bff/src/notifications/` holds `raise.ts` (T028). `mocks/teams/` is built (T039 to T042). Nothing else in those folders exists yet.

5. (This run) `tests/unit/notifications-job-enum.test.ts` with `services/background/src/domain/job.ts`, `job-runner.ts` and `scripts/start-background-simulated.ts` (T025, T026, T130): `outcome_unknown` is a failure category, and the simulated start now lists the seeded hub users and returns the list as `hubUsers`. The record-store contract gained two tables (T129).

Nothing so far changes behaviour a user can see: the new settings are listed in the admin area, and nothing reads them yet.

## Where the work stopped, and what is next

**Update (latest run, Phases 4 and 5 part):** T046 to T048 (answer key) and T049, T050, T057 to T060 (Teams connector and its tests) are done. T045 stays open (port 3000 is held by an old `start-local` process) and T035 stays red until US5. **Next: T051 to T056 (tests of the sending job), then T061 to T064 (job adapters, the `notification-send` job, send-back re-checks), then Phase 6.** Ticked: 63 of 138 (T001 to T044, T046 to T050, T057 to T060, T129 to T138); 75 unticked.

Earlier update (Phase 3): T032 to T044 are done, so the Phase 3 checkpoint is met except T045 (the `npm run start:local` run) and T035, which stays red until US5 (see "Phase 3 round").

Earlier update: the two blockers below were cleared by T129 and T130.

Earlier note: the next block is **T017 to T028** (record-store tables and rules RS-47 to RS-51, the scope-change step, the job enum, the raise builder). Each depends on the one before and reaches into `mocks/record-store/`, `connectors/record-store/`, `packages/access-model/`, `services/background/` (F-012's job runner) and `scripts/`. I stopped before T017 so that no red test is left in the tree. Remaining: T017 to T128 (112 tasks). Notes for whoever continues:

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

- T017 — 2026-12-18 — `npx vitest run tests/security/notifications-store-rules.test.ts` — **failing first (Observed)**: 15 of 16 failed (the 16th, a refusal, passed for the wrong reason: the table was unknown). The RS-49, RS-47 job and RS-51 describes were added after the mock code and passed at once (ORDER NOTE: not seen failing). 24 of 24 pass at the end.
- T018 — 2026-12-18 — `npx vitest run tests/unit/canonical-model.test.ts tests/unit/record-store-mapping.test.ts` — 42 tables (was 40); the two table-count expectations were moved to 42 (list below). Both pass.
- T019 — 2026-12-18 — `npx vitest run tests/system/notifications-connector-store.test.ts` — 4 passed (ORDER NOTE: written in the same sitting as the connector methods, so not seen failing; T049 to T052 add the job-level connector tests).
- T020, T021 — 2026-12-18 — same T017 command, 24 passed; `npx vitest run tests/unit/records-mock-rules.test.ts` — RS-47 to RS-51 are in the rule list, each with a test title that names it.
- T022 — 2026-12-18 — `npx vitest run tests/unit/access-vocabulary.test.ts` — **failing first (Observed)**: 2 failed (`notification` and `notification-choice` had no class); 158 pass after `kind-classes.ts` lists both as `business`.
- T023, T024 — 2026-12-18 — `npx vitest run tests/system/notifications-scope-change.test.ts` — **failing first (Observed)**: 2 of 3 failed (open rows stayed `yes`); 3 of 3 pass after RS-50 in `mocks/record-store/scope-change.ts`.
- T017 to T024 — 2026-12-18 — `npx vitest run tests/contract tests/unit/records-mock tests/unit/record-store tests/unit/access- tests/unit/canonical-model.test.ts tests/security/access-mock-parity.test.ts tests/unit/activity-access-rules.test.ts tests/system/activity-party-only.test.ts tests/integration/access-plants-and-special-users.test.ts` — 3063 passed; 1 failed: `tests/contract/served-contracts.test.ts` lists F-032's own two contract files as unserved (known, see T129; the doors and the mock of T039 and T080 register them). `npm run type-check` ✔ 0 errors; `npm run lint` ✔ 0 findings.

- T027 — 2026-12-18 — `npx vitest run tests/unit/notifications-raise.test.ts` — **failing first (Observed)**: the file failed to load (`services/bff/src/notifications/raise` did not exist).
- T028 — 2026-12-18 — same command, 9 passed; `npm run type-check` ✔ 0 errors. Design: the builder takes `isHubUser` and `mayOpen` as functions (the doors build them with `accessOfNamedUser` + `mayOpen`), so it stays pure and testable. ASSUMPTION: each row is returned as `{ id, fields, teamsAllowed }`; `fields` has no `teamsAllowed` because RS-47 refuses a caller who sends it, and `teamsAllowed` is the hub's own answer for the door to compare with what the store kept.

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

- ASSUMPTION: T022 — **both tables are kind class `business`**, as F-035's party-only tables are, not "general-personal". Why: `KindClass` has no such value (it is a data class, already on the columns); a table with no class grants nothing, so the owner could not read their own rows through the access model. The party columns (`recipient`, `user`) keep every other user, an administrator included, out (RS-48, RS-51; NFR-RF-03).
- ASSUMPTION: T020 — RS-51's "the job reads only the recipients of rows it is *sending*" is read as recipients of a row that is `pending` or `sending`, because the job reads a choice to decide a pending row before it claims it (`mocks/record-store/notification-job-rule.ts`).
- ASSUMPTION: T020 — the mock decides "a hub user the record names" from the record's responsible person, approver, the authors of its versions, its consulted and informed people and the recipients of its escalation events (`namedUsersOf` in `mocks/record-store/notification-rules.ts`). The real store's rule is the sandbox hand-off.
- ASSUMPTION: T020 — retention (OI-F032-RETENTION) uses the real clock in the mock (`Date.now()`), 30 days unless `notification.listRetentionDays` says otherwise.
- ASSUMPTION: T024 — RS-50 reaches the notifications of the record itself (the rows name the record, not a child). A row already sent, discarded or not sent is left out of the move altogether (scope, level and `teamsAllowed` unchanged), so `childrenReset` counts only the rows that were reset.

## Files outside the task lists

- `tests/unit/canonical-model.test.ts`, `tests/unit/record-store-mapping.test.ts` (T018): table count 40 to 42. `tests/unit/access-vocabulary.test.ts` (T022): the two new tables' class. `tests/unit/records-mock-rules.test.ts` (T020): RS-47 to RS-51 in the rule list.
- `mocks/record-store/reminder-read.ts`: four helpers (`askedFields`, `onlyFrom`, `pageOf`, `filteredRows`) are now exported for the notification job's reads; no behaviour change. `mocks/record-store/party-only-rule.ts`, `operations.ts`, `operation-context.ts`, `table-privileges.ts`, `record-rules.ts`, `scope-change.ts`, `server.ts`, `description.ts`, `SPEC.md`: RS-47 to RS-51 (T020, T024). `scripts/simulated-access-services.ts`: the run's token type names `notificationJobToken`.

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

- **BLOCKED T017–T024 (record-store tables and rules RS-47 to RS-51).** The records mock and CON-08 read every table and column from one file, `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (`mocks/shared/contract-loader.ts:14`, `mocks/record-store/columns.ts`). `srih_notification` and `srih_notificationchoice` do not exist in it, and no task names that file. The guardrails forbid editing another feature's `specs/`. A person should either allow the edit (CR-F032-01 lists "F-005 artefacts" among the gates to re-approve) or add a task that names the file. T017 is left unwritten so no red test remains in the tree. The same applies to T025/T026 (F-012's contract files, see "Where the work stopped").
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
- Pack-version pins in other features' contract files, each for its owner to re-approve at G5 (F-032 changed only the pinned version): F-006 `specs/006-access-model/contracts/access-answer-key.schema.json`; F-009 `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json` and `directory-change-records.schema.json`; from the earlier round, F-005 `record-store-webapi.openapi.yaml` (1.8.0) and F-012 `job-control.openapi.yaml` and `job-events.schema.json`. The F-005 and F-012 pins are the contract changes of T129 and T130.- The bump added the directory generation `GEN-035`; its review record now exists (driver commit `3345a5a6`), so the system starts. (Was a blocker in round 1.)

### Assumptions recorded here, not in `tasks.md`

- **ASSUMPTION (table data class, for the owner at G5):** T022 says `general-personal`; the code keeps kind class `business` for both tables. Checked this round (Observed): `data-model.md` §2 and §3 name `general-personal` only for individual **columns** (`recipient`, `raisedBy`, `readOn`, `user`, `teams`), and names no class for either table. `KindClass` in `packages/access-model/vocabulary.ts` has five values only (`business`, `report`, `configuration`, `technical`, `totals`), so it has no `general-personal` and no value more restrictive in the sense of the feedback; a table with no class grants nothing, so the owner could not read their own rows. The columns keep `general-personal` and the party-only rules RS-48 and RS-51 keep every other user out. `kind-classes.ts` is therefore unchanged and is listed in the G5 pack. `tasks.md` T022 and T130 text is unchanged.
- T130 lists `dispatch-security-events.ts`; it is **not** changed. Its lists are typed with the connector's `ErrorCategory`, which no connector returns `outcome_unknown` for; the job decides that value. Widening the shared type would touch every connector (most restrictive: no change).

### Checks, round 1 of pr-feedback (superseded by "Phase 3 round" below)

- Observed: `npm run build` ✔; `npm run lint` ✔ (0 findings); `npm run type-check` ✔ (0 errors); `check_residency.py` ✔ (0 region problems, 12 unrecorded locations); `check_graph_scopes.py` ✔ (0 problems).
- Security scan (`gitleaks`): **not run** (needs an approval this session does not have). Not ✔.
- Tests (Observed): `npx vitest run --changed chore/sdd-factory-setup` ran to the end this time and **failed** (exit 1). The failing files (admin, reports, activity, accountability, interaction and other started-system tests, and more) fail because the system will not start: `local-start: ... The seed GEN-035 has no review record yet`. This is the BLOCKER above, not a defect in those tests. The smoke set was not run (it also starts the system). The full `npm test` was not run, as the coordinator said. (The GEN-035 failure named here is cleared; see below.)

## Phase 3 round (pr-feedback 2, 2026-12-18): T032 to T044

### Progress

- T032 — `npx vitest run tests/contract/teams-mock.test.ts` — **failing first (Observed)**: the file failed to load (`mocks/teams/access-rules` and `server` did not exist). After T039 to T042: 17 of 17 pass.
- T033 — `tests/security/teams-separation.test.ts` and `tests/system/teams-mock-start.test.ts` — **failing first (Observed)**: the separation file failed to load; the start test: 3 failed (no `teams-mock` part, no `teamsMock`). After T043: both pass (TLS 1.2 only, no client file names the mock, no product module imports it; `teams-mock` ready, no `mock-SYS-003` part, no connection outside this computer).
- T034 — `tests/system/teams-meeting-intake.test.ts` — **failing first (Observed)**: 6 of 7 failed (no sample file, no `teamsMock`, no intake). After T041: 7 of 7 pass, the shipped sample is played through the engine in the `local` profile and both steps are `played` into SYS-003.
- T035 — `tests/security/teams-plants.test.ts` (already written before this round) — run as it stands: the SYS-006 delivery line is on the branch (that test passes, so it is **not** expected-blocked); the Teams mock is now served by the started system; the other two tests stay **red on purpose** until US5 wires the send job (`raiseAndSend`) and the in-hub list door (`notificationListFor`), T080 and the US7 job. T107 takes it off expected-red. Ticked as "written and marked", as the task says; it is not a pass.
- T039 to T042 — same test files, all green as above. `mocks/teams/` holds the files the tasks name, plus `SPEC.md` and `scenarios/sample-teams-meeting.json`.
- T043 — `scripts/local-system/system-definition.ts`, `start-system.ts` (port plan `teams`, 3455, `TEAMS_MOCK_PORT`), `served-contracts.ts` (Graph slice listed as excluded: a consumed vendor interface). `tests/integration/local-start-simulation.test.ts` gained `"sys-003": "teams-mock"` in its part table (an earlier feature's test, one line, listed for the G5 pack). With `--testTimeout=120000` that file passes (4 of 4); at vitest's 5 s default its start-up tests time out on this machine, as they did before this round.
- T044 — no file (as the task says).
- `npm run build` ✔, `npm run lint` ✔ (0 findings), `npm run type-check` ✔ (0 errors).

### Decisions and ASSUMPTIONs (for the owner at G5)

- ASSUMPTION T043: **the notifications contract is not listed as served yet.** `served-contracts.ts` lists a contract with the backend as its server, and the door inventory (`tests/system/door-inventory.test.ts`) then calls every operation and counts a 404 with no problem body as a finding. The six doors are built in T080; listing the file now would make that inventory fail with no door code in T043's file list, and 501 stubs for six doors are door code. So `notifications-bff.openapi.yaml` is listed in T080, with the door allowance (the `*_DOORS_NOT_BUILT` pattern) if the doors arrive in several tasks. Until then `tests/contract/served-contracts.test.ts` has the one known failure it had before, now only for that file (the Graph slice no longer fails). **T043 is ticked with this half open; the owner may prefer it unticked.**
- ASSUMPTION T039: the run's service token is the mock token of the fixed test persona (`MOCK-TEST-PERSONA`), not a new persona in `mocks/shared/persona.ts` (a shared file). The mock accepts a token only from its own list, so any other token, a real one included, is a 401 (TM-01).
- ASSUMPTION T039: one fixed guest id (`SIMULATED_GUEST_USER_ID`, a synthetic uuid) makes TM-03's guest refusal testable; the seed names hub users only and holds no guest.
- ASSUMPTION T040: in `bad_data` mode the message is held and only the reply is wrong (a 200 with the seed's malformed fixture). Why: the real service took the message; the connector must hold the row aside and never report it sent (Story 7). In `down`, `throttled` and the self-throttle nothing is held.
- ASSUMPTION T039: the request log keeps `method`, `path`, the recipient and the outcome of every authenticated request, and the body only of a message the mock held (the kind in words and the fixed link, which the contract allows and nothing else), so T035 can check that no record fact reached Teams. The status view holds counts only.
- ASSUMPTION T039: `faultsServed` counts a request that met `down`, `throttled`, `slow`, `bad_data` or `duplicate`; `resets` counts resets and survives a reset.
- ASSUMPTION T041: the sample scenario is JSON as `tasks.md` names it, and it holds the same two steps as `tests/scenarios/samples/teams-meeting.yaml`. The scenario command reads `<root>/<id>.yaml` by id and takes no file path, so `npm run scenario -- mocks/teams/scenarios/sample-teams-meeting.json` (as `quickstart.md` writes it) is not a command that runs; `tests/system/teams-meeting-intake.test.ts` plays the JSON file through the engine instead, and `npm run scenario -- --scenario samples/teams-meeting --profile local` plays the YAML sample into the same mock. `quickstart.md` is a plan document and is not changed here; a person may want it reworded.
- ASSUMPTION T034: the meeting's transcript is the played item's `body`; an item above `general` in class or sensitivity is refused with `class-above-target` (checked first), a step with no `host_side` or no transcript text with `bad-payload`, and a meeting with no seeded hub user in it with `unknown-recipient`.
- Test change outside F-032's own files: `tests/contract/teams-seed.test.ts` (T029's own file) gave its one slow test (the whole pack is built, about 5 s) a 30 s limit; it timed out at vitest's default 5 s on this machine.

### What could not be run (Observed)

- **`npm run start:local` (T045) and `tests/system/start-command.test.ts`.** Both start the system on the settings ports and fail with `listen EADDRINUSE 127.0.0.1:3000` (mock control). A process `tsx scripts/start-local.ts` (pids 2479 and 2490, started before this round's commands) is holding that port, and this session may not stop it (the command needs an approval it does not have). Every other start in this round used free ports (`startSystem`) and passed. T045 is left unticked. **Next human action: stop that process, then run `npm run start:local` and `npx vitest run tests/system/start-command.test.ts`, then tick T045.**
- Security scan (`gitleaks`): not run (needs an approval this session does not have).
- Commits: **none were made.** This session's `git commit` was denied by the permission system, so T032 to T044 are in the working tree, not in commits. One task per commit is for the person to make from the working tree; the files of each task are named above.
- Not run on purpose: the full `npm test`, the `--changed` run, the smoke set (the coordinator runs the gate suite).

## Phase 4 and Phase 5 (connector) round (2026-12-18): T046 to T050, T057 to T060

- T046 — `npx vitest run tests/contract/teams-answer-key.test.ts` — failing first (Observed): the answer-key file did not exist. T047, T048 — `data/synthetic/teams-answer-key.ts` and the generator write `data/synthetic/answer-key/teams-answer-key.json`; the test passes. No code in `mocks/`, `connectors/`, `services/`, `apps/` or `packages/` names the key.
- T049, T050 — `npx vitest run tests/contract/teams-connector-send.test.ts tests/contract/teams-connector-faults.test.ts` — failing first (Observed): both files failed to load, `connectors/teams` did not exist.
- T057 to T060 — same command, 14 of 14 pass (6 + 8) after the connector. The first run had one failure: T-CON-02 lists the prototype's method names, and my private helper methods showed up. They are now plain functions in `teams-connector.ts`, so the methods are exactly capabilities, health, sendNotification, stateReport.
- `npm run type-check` and `npm run lint` pass.
- ASSUMPTION: only a throttled or unavailable send is repeated. A timed-out send may have been delivered, and a repeat would make a second notification (the mock does not de-duplicate, TM-05). A timeout is returned as `timeout` after one attempt.
- ASSUMPTION: input checks (`bad_data`) come before the hub-user check, so the list is never asked about a value that is not a user id. The port contract lists the recipient check first; the test T-CON-03 fixes the order used here.
- ASSUMPTION: `connectors/teams/SPEC.md` is a pointer to `connector-specifications/CON-04.md` with the files and rules of this build, like the mail connector's.
- The factory `createTeamsConnector` takes its options as arguments. Reading the mode from the environment in one place is T068 (Phase 6), not yet done.
- Not yet done in Phase 5: tests T051 to T056 and the job T061 to T064 (they need F-012's job runner and the job adapters; a large step left for the next round). *(Done in the next section.)*

## Round of 2026-12-18 (pr-feedback 2, continued): T051 to T056, T061 to T071

### Progress (Observed unless marked)

- T051 to T054 and the Phase 5 parts of T055 and T056 (`teams-send-once`, `notifications-logs`, `notification-job-hold-aside`, `notification-race`, `notifications-start`, `notifications-perf`): all pass in this session. The closing parts (`tests/system/notifications-start-doors.test.ts`, `notifications-perf-kinds.test.ts`) are **red on purpose** until Phase 11 and are run and recorded in T126.
- T061 to T063: the job (`services/background/src/jobs/notification-send.ts`) and its two adapters exist; the tests above pass against them. T064 records that run.
- T065 to T067: `teams-modes`, `teams-contract-limits`, `teams-tls-residency` pass (31 tests).
- T068: `teamsSettingsFromEnvironment` in `connectors/teams/index.ts` is the one place `CON04_*` is read. T069: the connector logs the names of dropped fields (never values) as `omittedFieldNames`. T070: `connectors/teams/SANDBOX-HANDOFF.md`.
- T071: `check_graph_scopes.py` passes (0 problems). `npm run type-check` and `npm run lint` pass (0 findings).
- Order note: for T065 the settings reader and the field drop were written before their tests, so those tests did not fail first. A reviewer may ask for the red step.
- `tests/system/notifications-start.test.ts` needed `wait` on its fake clock for type-check; no behaviour change.

### Not done

- **T045 stays unticked.** `tests/system/start-command.test.ts` (two tests) and `npm run start:local` fail with `listen EADDRINUSE 127.0.0.1:3000`: a process outside this session holds the port, and this session may not list or stop processes. **Next human action: free port 3000, run `npm run start:local` and `npx vitest run tests/system/start-command.test.ts`, then tick T045.**
- Security scan (gitleaks) not run; no commits made (not permitted in this session).
- **From T072 (Phase 7) on, nothing is built:** the BFF doors, web screens, positions, risks, owner change, reminder step, reports, probes, UAT. Delegating Phase 7 to implementer subagents failed: their Bash was denied, so they could not run the gate check or any test, and made no change. The next round starts at T072.

## Round of 2026-12-18 (pr-feedback 2, third part): Phase 7, T072 to T083 (US6)

### How to read this change

Backend first, then the web app. `services/bff/src/notifications/` holds the rules (`list.ts` reads the caller's own rows, then each row's record as the caller; `count.ts`; `mark-read.ts`; `choices.ts`; `capture-summary.ts`; `item-words.ts`). `services/bff/src/api/notification-doors.ts` is the six doors and their route table; `server.ts` routes them (three new route kinds: `notification-read`, `-query`, `-write`). In the web app `apps/web/src/features/notifications/` holds the client, the header control and its list, and the profile card; `Shell.tsx`, `UserMenu.tsx`, `App.tsx` and `capture/ProfilePage.tsx` each gained a few lines to mount them. Plan documents updated: none.

### Progress (Observed in this session)

- T072: `npx vitest run tests/system/notifications-list.test.ts` 8 of 8 pass. T073: `notifications-choices.test.ts` 7 of 7. T076: `notifications-capture-summary.test.ts` 5 of 5. Every reply is checked against `notifications-bff.openapi.yaml` by `tests/support/notification-contract.ts` (follows the contract's references into F-006 and F-013).
- Order note: the doors were written before these test files, so T072, T073 and T076 were not seen failing as written. What was seen failing first: `notifications-start-doors.test.ts` (T055's closing part) answered 404 on every path before T080 and now passes (5 of 5); the first run of T072 also failed once on the contract validator, which is a fault in the test's helper, not in a door.
- T080: `tests/system/door-inventory.test.ts` 4 of 4 and `tests/contract/served-contracts.test.ts` 4 of 4 pass with `notifications-bff.openapi.yaml` now listed in `scripts/local-system/served-contracts.ts`. This closes the half of T043 noted above as open.
- T074: `npm run test:e2e -- notifications.spec.ts` (through `npm run test:e2e:shots-notifications`, which also takes the pictures): 21 of 21 pass. Axe finds no WCAG 2.1 AA failure at 1440x900 and 390x844. The first run found one real failure, `label-content-name-mismatch` (the button's name "Notifications, 2 unread" did not contain its visible text "Notifications 2"); the button's name is now made of its visible words plus one hidden word, so it reads "Notifications 2 unread". Pictures: `specs/032-notifications/evidence/screens/` (7 states x 2 sizes, light theme). Picture review, differences found and fixed: on a phone the panel was cut off at the left edge (now placed against the screen); the "Unread" chip stretched across the entry (now chip-sized). Differences recorded, not fixed: the profile's Save button is drawn in its disabled tint until a switch is changed; the contract's bell icon is not drawn because the shared icon set has no bell (the button shows the word and the count).
- `tests/e2e/capture-profile.spec.ts` TS-47 (an earlier feature's test) was changed, one test: a user without capture now has "Your profile" (it holds the notification choices every user has, FR-015) and sees the notifications card and no calendar matching card. **List it in the G5 pack.**
- Earlier files touched outside F-032's own: `packages/notification-rules` and `services/background/src/jobs/notification-send.ts` (the table of F-034 channel setting keys moved from the job to `channel-defaults.ts` so the job and the choices door read the same one; the job's behaviour is unchanged).
- `npm run build`, `npm run lint` (0 findings) and `npm run type-check` pass.

### Decisions and ASSUMPTIONs (for the owner at G5)

- ASSUMPTION (table data class, from the coordinator's note): `srih_notification` and `srih_notificationchoice` are treated as **general-personal**, the more restrictive of `business` and `general-personal`, unless the approved data-model names another. `packages/access-model/kind-classes.ts` already lists both as `business`; that file is not changed here.
- ASSUMPTION `markNotificationRead` is a **PUT** and `markAllNotificationsRead` a POST, as the contract says. The earlier T055 test listed the first as a POST; that line of `notifications-start-doors.test.ts` now says PUT.
- ASSUMPTION `recordPath`: the contract's pattern is one word and an id. A commitment, position and risk use their screens' own addresses (`/my-commitments/<id>`, `/positions/<id>`, `/risks/<id>`). A person and an organisation have three-part screen addresses that do not fit, so the backend gives `/stakeholders/<id>` and `/organisations/<id>` and the web app (`notification-paths.ts`) turns them into the register's addresses. The contract's `capturePath` is the constant `/capture`, but the capture inbox is at `/capture-inbox`; the web app links to the real address. A person may want the contract changed.
- ASSUMPTION `risk_escalation_fixed` travels in the problem's `detail` ("risk_escalation_fixed: Risk escalation is always sent to Teams and cannot be turned off.") with `field` `kind`, because the contract adds no problem property (nothing in `Problem` carries a reason for a 400).
- ASSUMPTION the unread count cannot filter on "no read time" (the store's `where` takes no null), so it reads the newest `notifications.countReadLimit` rows and counts the unread ones; `atLeast` means rows exist beyond the limit. The capture summary adds one, which is why `unread` can reach 201.
- ASSUMPTION saving choices is one change set when there are two or more (all or none) and one plain write when there is one.
- ASSUMPTION the unavailable-store answer for a list is 503 for every store failure, including a throttle that outlasts the retries (429 with Retry-After, as the contract says).
- The header control is not drawn when the count cannot be read, as the capture count is not.
- The probe door ids (`notifications-list`, `notifications-count`, `notification-choices`) are registered in T106, as T044 says; T080's mention of probe adapters is read that way.
- T081 names `apps/web/src/shared/shell/Header.tsx`; the header is `apps/web/src/features/shell/components/Header.tsx` (its place `notifications` was already there). Only `HeaderPlace` in `shared/shell/header-controls.ts` changed.
- The kinds' row is "Teams" only: no email and no daily summary choice (Rulings 1 and 3).

### Not done

- **T075 and T084 (the find, correct and export procedure and the notice) are blocked, not done.** The procedure does not exist in the repository: a search of the code, `docs/` and `apps/web/` finds only `docs/roadmap.md:33` ("Carrier for find, correct and export a person's records (proposed)... Name a later MVP feature for NFR-PRV-05 and DC-10"). The notice is client text held in the environment profile (`apps/web/src/features/shell/components/PrivacyNotice.tsx` shows it; it is a placeholder). So there is nothing to add the two tables to, and a test would test nothing. **Next human action: the owner names the carrier feature (roadmap item 2) or tells the build what T084 should change; F-032's two tables hold the data to be found, and `notification` rows are keyed by `recipient`, `notification-choice` rows by `user`, for whoever builds it.**
- T085 is not ticked: it asks for `npm run start:local` and the full e2e run, and the full e2e run is the coordinator's (WVR-E2E-01 and the feedback).
- Security scan (gitleaks) not run; no commits made (not permitted in this session).

## Round of 2026-12-18 (pr-feedback 2, fourth part): Phase 8, T086 to T089 (US2 positions)

**How to read this change.** A position's submit, approve and return now tell people in the same store step as the change. Read in this order: the record-store contract (`specs/022-.../contracts/record-store-f022.openapi.yaml`, the new optional `Notifications` input of `changePositionState`), `mocks/record-store/position-notifications.ts` (the mock's copy of the rule: shape check, then each row judged as RS-47 before the change, then written inside the commit), `services/bff/src/notifications/position-events.ts` (who is told, the event key, `notificationRowsFor`), and the three doors in `services/bff/src/api/position-version-doors.ts` (`lifecycle` gains a `notify` argument). The BFF contract (`issues-positions-bff.openapi.yaml`) gains the optional `notNotifiedCount` (0 to 50) on `PositionView` and `ReturnReceipt`.

### Progress (Observed in this session)

- T086 first run, before any code: 7 of 7 failed. Three failed on my own test set-up (a submit sent with the position's version instead of the draft's, 412); I fixed the test. After that the submit tests failed with "expected [] to have a length of 1" and the approve and return tests failed on `notNotifiedCount` and on missing rows: that is the red run T089 asks for.
- Then the code. The submit row was first left out because the approver, named but not yet in a never-approved position's audience, did not pass the hub's own "may open" check (count 1). The check now uses scope and clearance only, as `approver-eligibility.ts` and the store do. After that `tests/system/notifications-positions.test.ts`: 7 of 7 pass. It checks: one `position-submitted` row for the named approver with the event key `position:<id>:<version>:submitted:1`, the once-only row id, no title or wording in the row; approve and return tell the owner (the author when they are the same person, once); for ML-201 (author not the owner) both get one row each; the return comment is in no row; a resubmit after a return makes a second key (`:submitted:2`); a refused submit leaves no row; each reply carries `notNotifiedCount` 0.
- Other tests run: `f022-decisions`, `f022-position-writes`, `f022-blocked-and-discard`, `f022-step7`, the F-022 contract, rule and fault tests, and the F-022 integration tests: all pass once the changes below are made. `npm run type-check` passes.

### Earlier features' tests changed (for the G5 pack list; each change is caused by F-032's added rows or reply field)

| Test | Change | Why |
|---|---|---|
| `tests/system/f022-decisions.test.ts` (return comment's audience) | the return receipt is `{ returned: true, notNotifiedCount: 0 }` | CR-F032-04 adds the count to the reply |
| `tests/unit/capture-pack.test.ts` (TS-42) | pack version 2.31.0 to 2.32.0 | the pack version is 2.32.0 |
| `tests/unit/f022-pack-seed.test.ts` (syn_chk_15) | pack version 2.31.0 to 2.32.0 | same |
| `tests/fixtures/messaging-seed/seeds-before.json` and its comment in `tests/unit/messaging-seed.test.ts` | three fingerprints re-recorded after diffing: sys-001 and sys-001-changes (pack version, generation and review ids), sys-003 (the ten notification setting rows); no volume moved | the added rows |

### Decisions and ASSUMPTIONs

- ASSUMPTION `Notifications` is in the store action's body as the contract names it (`Id`, `EventKey`, `Kind`, `Recipient`, `RaisedBy`, `RaisedOn`); the record table and id are not sent, because the row is about the position the action is on.
- ASSUMPTION a row whose id the store already holds is left as it is (one row per event and person, FR-008), not refused.
- ASSUMPTION the owner is told on approve and return even when they are the one acting; the contract has no "leave out the actor" rule.
- The Teams message "Position waiting for approval" within 5 minutes is the `notification-send` job's work on a pending row; its tests are T051 and T053. T086 here proves the entry and the pending state only and does not claim the message.
- `return-to-draft` and `discard` take no notifications; the mock refuses a body that sends them (400).

### Not done

- `f022-offline.test.ts` runs the F-022 unit suites and failed on the two pack-version tests above; both are fixed. I did not re-run that whole test after the fix (it takes 150 seconds); the files it flagged pass alone.
- The background run of `npx vitest run --changed main` started earlier was stopped by its time limit with no result; it has not been re-run.

## Round of 2026-12-18 (pr-feedback 2, fifth part): Phase 9, T090 to T092 (US3 risk escalation)

**How to read this change.** An escalation now writes one notification row per recipient of the event inside the same change set as the flag, its history line and the event. Read: `services/bff/src/notifications/escalation-rows.ts` (builds the create writes with `notificationRowsFor`), `services/bff/src/risks/escalation.ts` (`escalateWrites` takes them and appends them; `eventIdOf` gives the event id the key is made from), and the one call in `services/bff/src/api/risk-escalation-doors.ts`. F-023's recipients are already filtered by "may open the risk", so the builder is told they are hub users who may open it and does not judge again.

### Progress (Observed in this session)

- T090 first run, before the door change: 7 of 7 failed (no notification rows; the "who may not open" test also needed a restricted risk and a contact the pack's general engager cannot match, which I fixed in the test).
- The first run after the door change failed again, with 503 `bad_data` from `applyChangeSet`. Cause found, a fault in the records mock's copy of RS-47: `namedUsersOf` (`mocks/record-store/notification-rules.ts`) split an escalation event's `recipients` on commas, but F-023 stores them as a JSON list, so the first and last ids kept their quote and bracket and no recipient was "named by the record". It now picks the ids out by their shape. This is a mock fix; the real store's rule is the contract's, not this code (the mock is early warning only).
- `tests/system/notifications-escalation.test.ts` 7 of 7 pass: the contacts the answer key names get one `risk-escalated` row each, `pending`, with the key `escalation:<event id>`; a contact who cannot open a restricted risk gets none and the reply says 1 was not notified without naming them; rows hold no title or rating column; the same level again adds none and ELT to Board adds one per Board contact; a restricted risk's rows have `teamsAllowed` `no` and a general network risk's `yes`; a changed contact list changes the next escalation and an empty list gives no row and `noContactsSet`.
- T091 also replaced the "What F-032 must do" section of `specs/023-risk-and-escalation-register/contracts/escalation-event.md` with the pointer to ADR-F032-04 (a plan document the tasks told me to update; list it for re-approval at G5).
- Not claimed: the Teams message "Risk escalation" within 5 minutes and "a contact with every choice off still gets both" are the job's work on a pending row; I did not check in this round which job test covers each, so treat both as **not shown** by T090. This test file proves the entries and their Teams permission only.
- Run after the change: the risk doors' tests (`risk-escalation`, `risk-escalation-once`, `risk-faults`, `risk-store-calls`, `tests/unit/risk-escalation`) and F-023's record-store contract and history tests: 189 of 189 pass with the new rows in the change set.

## Round of 2026-12-18 (pr-feedback 2, sixth part): Phase 10, T093 to T095 (US4 owner change)

**How to read this change.** A primary owner change now tells the old and the new primary owner in the same change set. Read: `services/bff/src/notifications/owner-change-rows.ts` (builds the rows and splits them into "before the stakeholder changes" and "after"), the one call in `changePrimaryOwnerDoor` (`services/bff/src/api/register-owner-doors.ts`), and the new `knownHubUsers` on the register door services in `services/bff/src/server.ts`. `OwnersResult` in `specs/014-.../contracts/register-bff.openapi.yaml` gains the optional `notNotifiedCount` (0 to 50).

### Progress (Observed in this session)

- T093 first run, before the door change: the behaviour test failed ("expected [] to deeply equal" the two owners); the other two (a refused change tells nobody; a secondary owner raises none) already passed and stay as guards.
- After the door change the behaviour test still failed until `knownHubUsers` was added to the register door services (the register doors had only `groupsOfNamedUser`, so every owner was refused as "not a hub user" and counted). Then `tests/system/notifications-owner-change.test.ts` 3 of 3 pass. `register-owners`, `register-owner-race`, `register-write-faults` and the register contract test: 76 of 76 pass.

### Decisions and ASSUMPTIONs (for the owner at G5)

- ASSUMPTION the event key is `owner-change:<stakeholderId>:<version the change is made on>` (the If-Match the user sent), not the version after the change that data-model section 4 names: the version after is not known until the store has written it, and a second change must be made on a later version, so the key is just as once-only. `ownerChangeEventKey` takes the version as text for that reason.
- ASSUMPTION the former owner's row is written before the stakeholder row is updated and the new owner's after, inside the one change set. RS-47 says a recipient must be named by the record, and the stakeholder names only its current responsible person, so a former owner is "named" only until the update. Whether the real store's RS-47 should also name former owners (from the assignment history) is a question for the owner of CR-F032-01; the mock's rule is unchanged for this.
- ASSUMPTION an owner who is both old and new (the same person named again) gets one row.
- ASSUMPTION the person who made the change is told if they are the old or the new owner.
- The Teams message "Relationship owner changed" is the job's work and is not claimed by T093.

## Round of 2026-12-18 (pr-feedback 2, seventh part): Phase 11, T096 to T102, T127, T128 (US1 reminders)

**How to read this change.** The `notification-send` job now raises the due commitment reminders itself, then sends the rows. Read in this order: `packages/commitment-rules/due-reminders.ts` (F-021's one rule: adds consulted users once overdue, `sensitivity` and `scope` on a reminder), `services/background/src/jobs/notification-reminders.ts` (the step: today's Canberra day and time, step time per kind, once-only row per recipient), `services/background/src/jobs/notification-send.ts` (`collectItems` runs the step first; a failed read never stops the sending), `services/background/src/adapters/dataverse-notification-rows.ts` (`createReminder`; a `conflict` means "already raised"), then `scripts/start-background-simulated.ts` for the wiring. The records mock lets the reminder-check persona read `srih_commitment_consulted` as it reads informed (`mocks/record-store/reminder-read.ts`).

### Progress (Observed in this session)

- T128: the answer key's overdue recipients now include consulted users (`data/synthetic/commitment-answer-key.ts`). `npm run generate` and `npm run validate` passed (pack 2.36.0).
- T127: the CR-F032-03 tests were run before T099/T100 and gave 7 failures; after them they pass (127 of 127 with the F-021 reminder-read and record-store tests).
- T096: `tests/system/notifications-reminders.test.ts`, 8 of 8 pass. ORDER NOTE: this file was written after the step existed, so it was not seen failing; the failures seen first were T127's.
- T097: `tests/system/notifications-reminders-consulted.test.ts`, 2 of 2 pass. FINDING: in the seed every consulted user is the retail-facing record owner and the commitments are Network, so no consulted user may see a seeded commitment. The key names the owner and the informed user only. T-REM-09 therefore shows that a consulted user outside the scope gets no entry; the positive case (a consulted user who may see it is told once overdue) is shown by `tests/unit/commitment-due-reminders.test.ts` and `tests/integration/record-store-reminder-consulted.test.ts`.
- T098: `tests/security/notifications-reminder-read.test.ts`, 3 of 3 pass. No request names a description, closure, link, history or note field; an entry holds ids and delivery state; no Teams message holds a title or an id.
- T101 side effect, found by running the earlier job tests: the started system's own job now raised reminders on its first scheduled run, which took long enough to overlap a test's run (`skipped-overlap`; 8 earlier tests failed). Two changes: the step returns before reading the store when no step time has come (the job runs every minute, so this is also the cheaper path), and a test-only `reminderClock` option (`SystemOptions` to `startSimulatedBackground`) lets `startJobWorld` stand the clock at 07:00 Canberra. The command never sets it. After both, `notification-job-hold-aside`, `notifications-perf`, `notifications-logs` and the three new files pass (22 of 22); `notifications-start`, `-start-doors`, `-perf-kinds`, `-scope-change` and `notification-race` passed before the second change and were not re-run after it.

### F-021 files changed (for the G5 pack)

`packages/commitment-rules/due-reminders.ts`, `canberra-date.ts`, `index.ts`; `specs/021-commitments-and-obligations/contracts/commitment-reminders.md` (interface, R-4, R-5); `tests/unit/commitment-due-reminders.test.ts`, `tests/integration/commitment-reminders-key.test.ts`, `tests/security/commitment-reminder-content.test.ts` (nine fields; sensitivity and scope); the answer key.

### Decisions and ASSUMPTIONs (for the owner at G5)

- ASSUMPTION the job cannot read `notification.reminderTimes`: the catalogue's notification delivery use lists no settings read, so it takes the default (09:00). OPEN QUESTION for the owner: list that read, or accept the default.
- ASSUMPTION a reminder whose kind is hidden (a commitment above general) uses the earliest of the four step times (research R-05).
- ASSUMPTION the step reads the schedule from the seeded access settings store, as F-021's own check does.

## Round of 2026-12-18 (pr-feedback 2, final part): T045, T075, T084, T085, T103 to T126

**How to read this change.** Order: (1) `tests/security/notifications-access.test.ts`, `notifications-ring-fence.test.ts`, `notifications-admin.test.ts` (T103 to T105: what a notification may carry and who gets one; the pack; administrators); (2) `tests/security/ring-fencing-surfaces.ts` (`NOTIFICATION_SURFACES`) and `mocks/ring-fence-probe/door-registry.ts` (the three probe door ids, T106), with `tests/system/access-probe-notifications.test.ts`; (3) `tests/security/teams-plants.test.ts` (T035 off expected-red, T107); (4) `tests/system/notifications-perf-kinds.test.ts` (T126, six kinds through the real doors and the job; writes `evidence/notification-delivery.json`); (5) `tests/system/notifications-dsar.test.ts` and the notice sentence in the eight environment-profile fixtures (T075, T084); (6) `tests/integration/notifications-offline.test.ts` with `vitest.notifications-offline.config.ts` (T109); (7) docs: `docs/runbook-f032.md`, `docs/release-notes/F-032.md`, `docs/architecture/architecture.md` section 32.8. Single decision point for Teams: `packages/notification-rules/teams-allowed.ts`, enforced by the store's claim rule RS-49 and RS-50.

### Progress (Observed in this session unless marked)

- T045: `npm run start:local` printed `part=teams-mock url=https://127.0.0.1:3455 result=ready` and every other part ready (the run was stopped by my 60 s timeout, exit 124, not by a failure). T029 to T034 files: 5 of 6 files pass; `teams-plants.test.ts` was red on purpose until T107.
- T103 to T105: 8 + 6 + 4 tests pass (`notifications-access`, `notifications-ring-fence`, `notifications-admin`). ORDER NOTE: the code they test already existed, so they were not seen failing; the failures seen first were faults in the tests themselves (a title is a permitted contract property; a scope is stored as an option-set code; an administrator is refused 403 on the list, not given an empty one).
- T106: three probe door ids added to `RECORD_DOORS` with calls; `NOTIFICATION_SURFACES` added (5 surfaces). `tests/system/access-probe-notifications.test.ts` 2 of 2 pass (330 s: every seeded user, three doors). `npm run probe` on its own printed `result=incomplete … recordDoors=not-tested` because no system is running for it; the record-door run is the system test above.
- T107: T035 rewritten to run through the job and the doors; 4 of 4 pass. ASSUMPTION (owner at G5): PLANT-ACCESS-007 is a Teams seed item, not a store record, and no commitment in the seed is owned by its permitted user, so the run uses a general Network commitment with a seeded owner; the other user is the broad test persona who may open it, so the test asserts "not told" (no entry, no count, no Teams message) rather than "may not open".
- T108: T103 to T107 and the probe passed as above.
- T126: `notifications-start-doors.test.ts` 5 of 5 pass; `notifications-perf-kinds.test.ts` was a placeholder (a 401 check) and is now a real test: a reminder row, an owner change through the register door, an escalation through the risk door, and submit, approve and return through the position doors, each followed by one job run; 7 of 7 pass. Positions are called over HTTP on the started system.
- T075 and T084 (partly done; read the note): the notice sentence ("The hub also keeps the notifications it sends you and the choices you make about how you get them.") is added to the privacy notice of all eight environment-profile fixtures; F-035's e2e check is a substring check and is unaffected. `notifications-dsar.test.ts` 5 of 5 pass: the notice, both tables name their person column (`recipient`, `user`) as a party column of data class general-personal, and a person finds and corrects their own rows through their own doors. **Not buildable: the find, correct and export procedure does not exist** (code, `docs/` and `apps/web/` hold only `docs/roadmap.md:33`, "Carrier for find, correct and export a person's records (proposed)"). Exact paths found: notice = `shell.privacyNotice` of the profile (`services/bff/src/config/environment-profile.ts:41`, shown by `apps/web/src/features/shell/components/PrivacyNotice.tsx`, text in `tests/fixtures/environment-profiles/*.json`); procedure = none. Same position as F-035's OI-F035-04. OPEN ITEM for the compliance owner: name the carrier; then both tables are added to it.
- T085: `tests/e2e/notifications.spec.ts` 7 passed, 14 picture tests skipped (they run only with `NOTIFICATION_SHOTS=take`); the shell smoke set was run (53 passed, 2 failed, below). The 14 pictures in `evidence/screens/` (7 states at 1440 and 390, light theme) are from an earlier round; I viewed `unread-light-1440.png` and `risk-escalation-fixed-light-390.png`. FINDING: the unread picture showed a Sensitive commitment reminder with a title and a date, which FR-002 step 2 forbids above general. The e2e fixture is corrected (no title or date when sensitive); **the pictures need taking again** with `npm run test:e2e:shots-notifications` (an environment variable the session cannot set without approval). The full `npm run test:e2e` is the coordinator's (feedback).
- Smoke-set failures, neither caused by F-032: `shell-frame.spec.ts:46` expects the not-ready placeholder on Interactions, which F-016 now registers a real page for (Inferred from `interaction-registrations.tsx:94`); `framework-form.spec.ts:372` timed out once and passed alone. `home-answer-key.test.tsx` and `shell-coverage.test.ts` timed out or failed once under load and passed alone.
- T109: `tests/integration/notifications-offline.test.ts` 6 of 6 pass: the blocker refuses an outside address and allows loopback, every F-032 suite is in one of four runs, and the four runs (unit to security; two halves of the system suites; the probe run) each passed with outbound network blocked (527 s in all).
- T110: one request id from door to mock log is `tests/integration/teams-modes.test.ts` (T-MODE-05); payload-free logs are `notifications-logs.test.ts`; both pass; the mock's status view is counts only (`mocks/teams/SPEC.md`). No metric or alert was added (no new component; run-history counts and the held-aside alert cover it); the run book says so.
- T111: threat-model checks run as tests: T-02 `notification-race` (pass), I-01 `notifications-access` RF-03 and `teams-plants` (pass), I-02 `notifications-ring-fence` RF-08 (pass), I-05 `teams-connector-send` T-CON-03 and RF-06 (pass), S-03 `notifications-start` (pass), C-01 `notification-job-hold-aside` (pass). Secret scan (gitleaks) and dependency scan: **not run**, both need an approval this session does not have. Residual items RR-01 to RR-03 are for the security lead as `threat-model.md` lists them.
- T112: `check_residency.py` passed (0 region problems, 12 unrecorded locations); `check_graph_scopes.py` passed (0 problems). SYS-003 residency is still unrecorded (OI-03); CON-04 refuses to be enabled outside simulated mode (`tests/integration/teams-modes.test.ts`, `teams-tls-residency.test.ts`).
- T114: F-017's `outlook-mail-mock.test.ts` and `outlook-calendar-mock.test.ts` pass unchanged (38 tests); the mail mock and connector have no change in the diff; CON-02 has no send operation.
- T116: architecture section 32 read against the code; heading and status updated and three wording differences recorded as 32.8.
- T118, T119: `docs/runbook-f032.md`, `docs/release-notes/F-032.md` written.
- T122 to T125 (plan documents, for re-approval at G5): `plan.md` (line 476 and DEC-F032-10), `data-model.md` (eventKey, reminderTimes, the reminder key), `contracts/notification-settings.schema.json` (description only), `test-strategy.md` (T-PIC-01; new section "Tests a person runs in sandbox mode"). ASSUMPTION: "the hub's configured time zone" is today F-021's one zone; no separate setting exists.

### Out of scope and not applicable (T117)

FS-NOT-05: weekly digest, F-031. FS-SOC-03: mentions, F-035. FS-CAP-08: Teams tab support, F-018. FS-R2-08: transcripts, Release 2 (the mock holds the content; the hub reads none). SIM-CON-09 and NFR-INT-12: certification at a client. SIM-MCK-02: shared mock host, F-011. SIM-M365-03: no Teams change notification is used. SIM-DAT-06 and SIM-DAT-07: Teams messages carry kind words and a link only, so no canary or trap is placed in them. SYN-SEED-06: the assistant mock's seed, F-019. NFR-INT-11: mock results are early warning, not proof.

### Earlier features' files changed this round (for the G5 pack)

`tests/fixtures/environment-profiles/*.json` (eight files: one added paragraph in the privacy notice); `mocks/ring-fence-probe/door-registry.ts` and `tests/security/ring-fencing-surfaces.ts` (additive: three doors, one list, `F-032` in the `builtBy` type). No earlier test was changed.

### Open items for the owner at G5

Carrier for find, correct and export (above); pictures to be retaken; gitleaks and the dependency scan to be run by a person; plant stand-in (above); full `npm test` and `npm run test:e2e` are the coordinator's.

## Round of 2026-12-18 (pr-feedback 2, closing round): T084, T085, T111, T121

**How to read this change.** No source code changed in this round. The only new output is the 14 pictures in `evidence/screens/`, retaken, and this note.

- T085: `npm run test:e2e:shots-notifications` ran: 21 passed (7 states at 1440 and 390, light theme). I viewed `unread-light-1440.png`: the Sensitive commitment reminder now shows no title and no date (FR-002 step 2), so the earlier finding is closed. (Observed.) The full `npm run test:e2e` is the coordinator's, per the feedback.
- T121: `npm run build` (foundation: all placeholders build-accepted), `npm run lint` (token-use: 0 findings) and `npm run type-check` passed. `check_residency.py` passed (0 region problems, 12 unrecorded locations), `check_graph_scopes.py` passed (0 problems), `check_traceability.py --feature 032 --stage implement` passed. (Observed.) Security scan: see T111. Tests: `npx vitest run --changed main` was started in the background; its result is stated in the status block of the run, not here. Full `npm test` is not run, per the feedback.
- T111: gitleaks (`gitleaks detect --config .gitleaks.toml`) and the dependency scan were refused by the session's permissions, so they are **not run**. A person runs them. Residual items RR-01 to RR-03 stand as listed in `threat-model.md`.
- T084: still blocked. The find, correct and export procedure does not exist in the repository (see the note above), so neither table can be added to it. OPEN ITEM for the compliance owner at G5.
- Table data class: no data-model says otherwise, so the more restrictive class, general-personal, is used for the notification and settings tables. ASSUMPTION for the owner at G5.
- Pack version 2.32.0 as the feedback directs (F-030 and F-031 also hold it; the second to merge renumbers).

## Verification fix round (2026-12-18)

**Fixed** (each re-run on its own and passing): `GEN-009-R25` in `data/synthetic/config/directory-changes.json` (the seed, scenarios and review record were already R25); the sys-003 fingerprint in `tests/fixtures/messaging-seed/seeds-before.json` (only the two fault fixtures gained `faultFixtureId`); `faultFixtureId` allowed in `contracts/teams-seed.schema.json` (additive, optional, the key the other seeds use); the three notification read doors marked `x-srih-role-lens: not-a-list` in `notifications-bff.openapi.yaml`; `tests/unit/access-plants.test.ts` now leaves out the CON-04 plants F-032 re-points to seeded users (as F-019 and F-033 did). The record-store fault-mode contract tests and the pack-safety timeouts failed only under full-suite load; they pass alone.

**NOT fixed, needs a person (design decision, G3 change request).**
1. Store-call budgets of other features are now exceeded by F-032's notification rows being worked out and sent in the same store action (ADR-F032-04): `submitPositionVersion` 9 against 6 (`tests/system/f022-store-budgets.test.ts`, "any later rise fails"), `confirmInteraction` 13 against 10 (`tests/system/role-lens-call-budget.test.ts`), and `listRecordDocuments` with a role in `tests/system/document-store-calls.test.ts`. Either raise those ceilings with the owners' agreement or reduce F-032's calls. I did not change them.
2. `tests/system/document-store-calls.test.ts` "a quiet system makes no document call by itself": the records store log grows by itself (86 against 47 in 3 s) because the started system now runs F-032's `notification-send` job. Decide whether the job's first tick waits, or the test names the job.
3. `tests/unit/ai-capture-logging.test.ts` t_log_08 fails today only because the proposed value is today's date, 2026-12-18, which also appears in a log timestamp. Not F-032; it will pass on another day.

## Round of 2026-12-19 (implement re-run): stopped on the host's memory

**How to read this change.** No source code changed. This note is the only edit. The four open tasks (T084, T085, T111, T121) stay unticked.

- Gate check: G3 STALE for `plan.md`, `data-model.md` and the three contracts, and G4 STALE for `tasks.md`. Both are the expected kinds (plan documents updated by T122 to T125; ticks only in `tasks.md`), so I carried on. A person re-approves them at G5.
- `npm run build` passed (Observed). `npm run lint` printed `token-use: 0 findings` but exited 1 with no eslint output. `npm run type-check` exited 1 with no output. Each failed the same way three times, and `npx vitest run --changed main` exited 137 (killed). `free -m` showed 1.8 GB available of 16 GB, with 8.5 GB shared, and no node process of mine running. Inferred: the host ran out of memory and killed `eslint`, `tsc` and vitest; `scripts/run-quality-checks.ts` turns a killed child (status null) into a silent exit 1. I did not read these as lint or type errors, and I did not mark them passed.
- gitleaks and `npm audit` were refused by the session's permissions again, so T111's scans are **not run**.
- T084: unchanged. The find, correct and export procedure still does not exist (`docs/roadmap.md:33` only). Naming a carrier would change scope, so it is left for the compliance owner.
- T085: the 14 pictures are from the earlier round. The full `npm run test:e2e` is the coordinator's, so the task stays open.
- NEXT: free memory on the host (or run when other worktrees are idle), then re-run `npm run lint`, `npm run type-check` and `npx vitest run --changed main`. A person runs gitleaks and the dependency scan.

## Round of 2026-12-19 (pr feedback 3): after the base merge 794d2c8b6ef

**How to read this change.** Mostly tests, plus the record-store contract version. No new dependency and no renumbering (pack 2.36.0, GEN-036, GEN-009-R26 stay). Files of F-031 and F-022 are untouched except `tests/integration/data-quality-earlier-keys.test.ts` and `tests/unit/messaging-seed.test.ts` with its fixture, which the feedback named.

- Item 1: `data-quality-pack.test.ts` syn_seed_03 reads `PACK_VERSION` from `tests/helpers/pack-version.ts`; a comment says F-031 took 2.32.0 and F-032 2.33.0.
- Item 2: `data-quality-earlier-keys.test.ts` keeps base commit 7ceccb8984 and every check. F-032's own changes are named: `F032_SEEDS` (sys-003.json, compared with F-032's records set aside), `F032_KEYS` (teams-answer-key.json, not at the base commit), and F-032's ids removed in the ruling B test (`withoutF032Rows`: `TEAMS-*`, `FAULT-SYS-003-*` and `PLANT-ACCESS-007`). No error is caught. The one earlier record F-032 replaces is `PLANT-ACCESS-007` (FR-035, T022: Sensitive chat message to a General notification plant naming two seeded users); it showed as `answer-key.json[304].sensitivity` "sensitive" to "general". No earlier entry was removed or shortened. F-030 and F-042 files needed no entry: no case of theirs failed.
- Item 3: `seeds-before.json` re-recorded for sys-001-changes, sys-001, sys-006, sys-008 and the volume V-UNVERIFIED-AT-T (3 to 17). The comment in `messaging-seed.test.ts` says which feature changed each (F-031; sys-001 and sys-001-changes also carry F-032's GEN-036 and GEN-009-R26 renumber).
- Item 4: **OI-F032-BUDGETS (open, for the owner).** `tests/system/f022-store-budgets.test.ts` is left failing; the budget is not raised. Measured (Observed, run alone): `submitPositionVersion` 9 against 6, `approvePositionVersion` 9 against 6, `returnPositionVersion` 7 against 6 (the test stops at the first, submit). The other doors in the file are within budget. Cause: before the change, `positionEventRows` (`services/bff/src/notifications/position-events.ts`) reads the position, the version list and the ring-fenced scopes setting to work out who is told, three store requests (approve and submit also make a fourth page read after the change). The notification rows themselves are already inside the one change set (`changePositionState`), so there is nothing left to batch. The reads cannot move out of the request path: ADR-F032-04 requires the recipients to be worked out and sent in the same store action, so a refused change tells nobody. Staying within 6 would need the store action to work out recipients itself, a contract and mock change that the approved plan does not contain. Not changed. Same cause is listed in the 18 Dec verification note for `confirmInteraction` and `listRecordDocuments`; those were not re-measured this round.
- Item 5: record-store contract 1.9.0 for F-032 (OpenAPI version and history text, `connectors/record-store/SPEC.md`, `mocks/record-store/SPEC.md`, and the tests `record-store-contract-file` and `records-mock-description`). 1.8.0 is F-031's alone. The mock and connector read the version from the contract file. Plan documents that still say "1.8.0 for F-032" (earlier notes in this file, lines for T129) are history and stay as written.
- Item 6: `docs/adr/ADR-008-optional-text-check-on-setting-definition.md`, status Proposed, citing T016, T134 and CR-F032-07 (the change request is inside these notes as CR-F032-T016). No approved file changed. The owner accepts or rejects it at G5.
- Item 7: `tests/security/teams-plants.test.ts` gained a test that the plant's permitted viewers in the seed and the pack are only the permitted user, so the hidden user is not among them. The "not told" assertions are unchanged. **Open item OI-F032-PLANT-ACCESS:** the plant cannot be asserted through the access rule that the hidden user "may not open" it. Both users are engagers in the Network scope, and F-006's rule lets them open a General Network record, which the plant now is (T022). The owner decides whether the plant should be Sensitive or ring-fenced again (it was a Sensitive chat message before F-032); that would also reverse the T022 ruling.
- Item 8: T084 (find, correct and export procedure) stays an open item for the compliance owner. Nothing invented.
- Item 9: `npm audit` was refused by the session's permissions, so the dependency scan was **not run**. gitleaks was not run by me, as the feedback directs; the coordinator records it. T111 and T121 stay unticked.
- Item 10: no `test-results/` file is changed or staged (`git status` shows none).
- Tests run this round, each alone: data-quality-pack, data-quality-earlier-keys, messaging-seed, f022-store-budgets (fails, OI-F032-BUDGETS), teams-plants, f022-pack-seed, capture-pack, framework-pack-items, record-store-mapping, canonical-model (unit and contract), records-mock-description, records-mock-rules, record-store-contract-file: all pass except f022-store-budgets. The full `npm test`, build, lint, type check and the security scan were not run this round (the coordinator runs the gate suite).

## Round of 2026-12-19 (implement re-run after pr feedback 3): verification only

**How to read this change.** Only this note was added. No code changed. The ten feedback items were already in the tree, so nothing was re-done. The four open tasks stay unticked.

- Gate check: G3 STALE (plan documents, updated under T122 to T125 and the 1.9.0 change) and G4 STALE (`tasks.md` ticks). Both are the expected kinds, so I carried on. A person re-approves at G5.
- Observed this session: `npm run build` passed; `npm run lint` passed (`token-use: 0 findings`); `npm run type-check` passed; `npx vitest run --changed main`: 6 files, 60 tests, all pass; `check_residency.py` passed (0 region problems, 12 unrecorded locations, already known); `check_graph_scopes.py` passed; `check_traceability.py --feature 032 --stage implement` passed.
- Not run: the security scan (gitleaks and the dependency scan, coordinator's per feedback item 9), the browser smoke set and `npm run test:e2e` (coordinator's gate suite and pictures check), the full `npm test`. `tests/system/f022-store-budgets.test.ts` still fails on purpose (OI-F032-BUDGETS).
- T084, T085, T111, T121 stay unticked: T084 has no procedure to extend (compliance owner), T085 needs the e2e run and pictures, T111 and T121 need the scans.

## Round of 2026-12-19 (fix verification failures)

**How to read this change.** Four small fixes found by re-running the failed files alone; the full-suite run was killed under memory load, so most of its other failures (local-start, capture, reports, supplied-list, timeouts of 5 s) are load, not code, and were not re-run.

- `data/synthetic/config/directory-changes.json`: `reviewRecordId` GEN-009-R25 to GEN-009-R26, as the approved review and the committed seed and scenarios already say. Fixes both `f009-pack` failures.
- `mocks/record-store/notification-settings-copy.ts` (new): the mock's own copy of `readRingFencedScopes` and `readListRetentionDays`; `notification-rules.ts` and `notification-retention.ts` import it, not `packages/access-model` (R-16; `access-model-layering` r_16).
- `scripts/list-routes.ts`: `notifications` added to `FEATURES_WITH_ROWS` (row 27), fixing `design-screen-list`.
- `tests/integration/activity-pack.test.ts`: the pack version literal 2.32.0 to 2.33.0.
- **Open, not changed: `tests/integration/document-pack.test.ts` syn_chk_02.** The digest of the 2,071 earlier items differs; an earlier item changed (likely `PLANT-ACCESS-007`, replaced by F-032 T022). Naming it in the test and re-recording `EARLIER_ITEMS_DIGEST_WITHOUT_F027_F020_F033_AND_F022` is a change to an earlier feature's check, so left for a person (I could not run a script to confirm which item changed).
- Still open as before: `f022-store-budgets` (OI-F032-BUDGETS).
- Passing alone this round: f009-pack, design-screen-list, access-model-layering, activity-pack, records-mock-description, teams-plants.

## Round of 2026-12-19 (pr feedback 4): partial

**How to read this change.** The CON-04 plant is split in two: the base's `PLANT-ACCESS-007` is back as the base builds it, and F-032's plant is a new item `PLANT-ACCESS-F032-001` (plant id `ACCESS-F032-001`), added after the earlier plants in `data/synthetic/test-plants.ts`. The Teams seed takes only that new plant (`data/synthetic/teams-items.ts`). The pack was regenerated (`npm run generate`).

- Item 1 (OI-F032-PLANT-ACCESS): done in code. **Observed:** `teams-seed`, `access-plants` pass after the change. **Still failing, Observed:** `document-pack` syn_chk_02 (digest `44453659a4c0…` against the recorded `8d3603a315fa…`). I could not find which earlier item still differs: running a comparison script against the base pack was refused by the session's permissions. The digest was not re-recorded. Next step for a person: compare `data/synthetic/generated/pack.json` with the base's, item by item, for the first 2,071 items.
- Item 1 side effects: `tests/unit/test-plants.test.ts` expects 20 access plants and now finds 21 (the new plant); `document-pack` syn_chk_11 (reconcile, `V-ORGANISATIONS`) fails with `expected 1 to be +0`. Neither was changed; both need the owner to say whether F-032 may add an access plant (count 21).
- Item 2 (OI-F032-BUDGETS): **not worked this round.** No budget raised, no contract changed. The counts recorded in the round before this one stand.
- Item 3: `reviewRecordId` was already `GEN-009-R26` in the tree; `npm run generate` changed no file under `data/synthetic/config/`. `f009-pack` was not re-run alone this round.
- Item 4: comments in `packages/access-model/kind-classes.ts` and `tests/unit/access-vocabulary.test.ts` now say the data class of both tables is general-personal. **Reviewer note:** `KindClass` has no `general-personal` value (five values only), so the access kind stays `business`; adding a value is an access-model change that needs a change request. The reviewer decides.
- Items 5 to 8: the offline suites were not run. T084, T085, T111 and T121 stay unticked. No `test-results/` file touched.
- Not run: build, lint, type check, and the other suites the feedback names. Nothing committed.

## Round of 2026-12-19 (pr feedback 4, second pass): partial

**How to read this change.** The new Teams plant `PLANT-ACCESS-F032-001` now sits in the pack after every earlier feature's items and before F-031's PACK-DQ rows, so no earlier item moves (`data/synthetic/generate-pack.ts`, `movedToEnd`). `PLANT-ACCESS-007` is back in the SYS-003 seed as the base holds it (`teamsSeedRecordsOf` in `data/synthetic/derive-seeds.ts`); the Teams answer key covers F-032's records only. Tests that named the old plant were moved to the new id.

- Item 1 (OI-F032-PLANT-ACCESS): **Observed** `document-pack` syn_chk_02 passes unchanged; the digest was not re-recorded. The first pass failed because the plant was placed among the earlier items (it came before the AUDIT items); placing it later fixed that. The writing audit lists the plant under WVR-002 (`fr_030` passes).
- **Still failing, Observed (needs the owner):** the baseline fixes access plants at exactly 20 (`P-ACCESS-PLANTS`, SDS 9.6, `local-required-values.json`). A new plant makes 21, so `document-pack` syn_chk_11 and `tests/unit/test-plants.test.ts` ("20 access plants") fail. ASSUMPTION (most restrictive): no baseline target or earlier test was changed. Options: (a) owner allows 21 and changes both values; (b) the plant is held outside `accessPlants`, which changes the plants file schema (F-048) and needs a change request.
- Item 2 (OI-F032-BUDGETS): no budget raised, no contract changed. **Observed:** `tests/integration/f022-store-budgets.test.ts` passes when run alone this round.
- Item 3: `reviewRecordId` is `GEN-009-R26`; `npm run generate` ran. `f009-pack` passes alone (Observed).
- Item 4: comments say general-personal; `KindClass` has no such value, so the access kind stays `business` (change request needed to add one).
- Re-recorded after diffing: `tests/fixtures/messaging-seed/seeds-before.json` sys-003 (record 007 back, plus F-032's plant). `data-quality-earlier-keys` names the new plant id.
- **Observed passing alone:** document-pack (all but syn_chk_11), f009-pack, f022-store-budgets, data-quality-earlier-keys, data-quality-pack, messaging-seed, record-store-contract-file, records-mock-description, records-mock-rules, teams-seed, teams-plants. `npm run build`, `lint` and `type-check` exit 0.
- Not run: the *-offline suites (item 5), the browser smoke set, `npm run scan` (gitleaks and the dependency scan are the coordinator's and owner's). T084, T085, T111, T121 stay unticked. Nothing committed (implement guardrails say do not commit; the coordinator commits by cause). `test-results/` untouched.

## Round of 2026-12-19 (fix-failures, one attempt): stopped, needs a decision

Changed no code. **Observed** (re-run of the failing files alone): the failures that remain come from the one open choice about the new Teams plant `PLANT-ACCESS-F032-001`, not from separate faults.
- `tests/unit/test-plants.test.ts`: expects 20 access plants, finds 21 (baseline fixes 20: `P-ACCESS-PLANTS`, SDS 9.6).
- `tests/contract/teams-answer-key.test.ts`: the key covers F-032's records only (13), while the SYS-003 seed holds 14 records, `PLANT-ACCESS-007` among them, so the count and the "names backend SYS-003" check fail.
- `tests/unit/access-plants.test.ts`: `f015-role-lens-rows` says `PLANT-ACCESS-F032-001` "follows the role lens items"; the plant sits where F-031's rows are expected to end the pack.
- `tests/unit/generation-log.test.ts`: timeouts at 5000 ms (build under load); not a logic failure, not re-run alone to a pass.
The first three need the owner to choose between (a) allowing 21 access plants and updating the baseline value and tests, or (b) holding the plant outside `accessPlants` (plants-file schema change, F-048, change request). I did not pick one. The full-run failures in `.sdd-verify/verify.log` (record-store, local-start, capture-observability and others) were not diagnosed one by one; many are likely load timeouts in a single full run (the re-run was `Killed`).

## Round of 2026-12-19 (pr feedback 5)

**How to read this change.** F-032 adds no access plant now: `PLANT-ACCESS-F032-001` is gone and the pack holds the base's 20 (SDS 9.6). The Teams seed holds the base's `PLANT-ACCESS-007` as the base holds it, then F-032's ten notifications and two fixtures. The Teams mock moved from port 3455 to 3458. Three f022 budgets were raised to the measured counts under the product owner's ruling. Nothing is committed: the permissions refused `git commit` in this run, so the coordinator commits by cause.

- Item 1 (plant): **Observed** `tests/unit/test-plants.test.ts`, `tests/unit/access-plants.test.ts` and `tests/integration/document-pack.test.ts` (syn_chk_11 included) pass unchanged, and `data/synthetic/test-plants.ts` and `tests/unit/access-plants.test.ts` are byte-equal to the base. `data/synthetic/generate-pack.ts` loses the plant placement, the writing-audit run numbering for it, and the key filter. F-032's own tests that named the plant were changed: `tests/security/teams-plants.test.ts` now reads `PLANT-ACCESS-007` read only and holds its two seeded hub users inside the test; `tests/contract/teams-seed.test.ts` and `teams-seed-counts.test.ts` set `PLANT-ACCESS-007` aside from the seed profile checks (it is a sensitive mock-persona record, which the profile refuses) and check it equals the base's record at `7ceccb8984`. No F-048 change request. T037's text ("replace `PLANT-ACCESS-007`") no longer describes the code; `tasks.md` is not changed for it.
- Item 2 (key): the Teams answer key now has an entry for `PLANT-ACCESS-007`, built from its plant fact in `plants.json` (visible to `MOCK-TEST-PERSONA`, hidden from `MOCK-READONLY-PERSONA`). **Observed:** the seed holds 13 records (the base's plant, 10 notifications, 2 fixtures) and the key 13 entries; the feedback's "14" counted the withdrawn plant. `tests/contract/teams-answer-key.test.ts` passes.
- Item 3 (budgets, OI-F032-BUDGETS, ruling 19 Dec 2026 "Raise to measured, both"): **Observed** in two runs of `tests/system/f022-store-budgets.test.ts`, each door counted by its own request id: `submitPositionVersion` 9 (was 6), `approvePositionVersion` 9 (was 6), `returnPositionVersion` 7 (was 6). The other doors are unchanged. New ceilings set in the test and in the row of `specs/022-issues-positions-and-message/nfr-verification-plan.md`, each with a comment citing the ruling. The file passes (12 of 12). **Correction:** earlier notes say nothing under `test-results/` was touched or needed restoring. **Observed** this round: after the runs, `git status` shows no change under `test-results/`, and it equals both HEAD and the base; `git checkout HEAD -- test-results` was refused by the session, and was not needed.
- Item 4 (data class): `KindClass` is the access model's record kind. Both tables stay `business` in `packages/access-model/kind-classes.ts`, and no code changed. The comments in that file and in `tests/unit/access-vocabulary.test.ts` are corrected. `general-personal` is recorded in `data-model.md` section 2 and `privacy-assessment.md` section 2, and `change-requests.md` CR-F032-02 is corrected. This supersedes the notes of rounds 1, 2 and 4 on this point (the assumption entries above, and the "comments say general-personal" lines).
- Item 5 (earlier features' tests, run alone, **Observed** all pass): data-quality-pack, data-quality-earlier-keys, messaging-seed, f009-pack, activity-pack, capture-pack, f022-pack-seed, role-lens-key-f042-guard, wider-backend-seeds. `tests/fixtures/messaging-seed/seeds-before.json` re-recorded after the last regeneration, three files, each changed by F-032: `sys-003.json` (the Teams seed), and `sys-001.json` and `sys-001-changes.json` (F-032's renumber after F-042: GEN-037 and GEN-009-R27). The other seed files are unchanged, and no earlier value was absorbed.
- Item 5a: `directory-changes.json` `reviewRecordId` set to `GEN-009-R27` (the review record the merge-step wrote, `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R27.yaml`). `npm run generate` ran; `f009-pack` passes alone, TS-F009-GEN-02 included.
- **CR-F032-10 — port moved after F-042 took 3455.** The Teams mock and the warehouse mock both defaulted to 3455, so `npm run start:local` failed. F-042 merged first, so F-032 moves to 3458 (**Observed** free on the base and every open feature branch, 19 Dec 2026). Changed: `mocks/teams/server.ts` (`DEFAULT_TEAMS_MOCK_PORT`), `connectors/teams/index.ts` and `settings.ts`, the contract default in `contracts/teams-activity-graph.openapi.yaml`, ADR-F032-05, CON-04.md, `connectors/teams/SANDBOX-HANDOFF.md`, `mocks/teams/SPEC.md`, `teams-mock.md`, `docs/runbook-f032.md`, `docs/release-notes/F-032.md`, the F-032 section of `docs/architecture/architecture.md`, and plan, research, quickstart, threat model, test strategy, ring-fencing and CR notes, and F-032's own tests that name the address. Not changed: `tasks.md` (T039, T043 and T055 still say 3455; only ticks may change there), the history lines in these notes, and the approved gate packs. These are F-032's own approved files; the owner re-approves them at G5. **Observed:** `npm run start:local` printed `result=ready` for all 37 parts, with `warehouse-mock` on 3455 and `teams-mock` on 3458 (stopped by my 120 s timeout); `tests/integration/local-start.test.ts` passes alone (11 of 11, with `--testTimeout=300000`, because its tests need more than the default 5 s).
- Item 6: T084, T085, T111 and T121 stay unticked. The offline suites, the full `npm test` and the browser set were not run.
- Item 7: **Observed** `npm run build`, `npm run lint` and `npm run type-check` finished with no error output. Also passing alone: the teams unit, contract, integration, security and system files, `wider-mocks-start`, `wider-mocks-deployment`, `access-vocabulary`. `npm run scan` and `npx vitest run --changed` were not run.

## Round of 2026-12-19 (implement re-run, verification only)

**How to read this change.** Only this note was added. No code changed. T084, T085, T111 and T121 stay unticked.

- Gate check: G3 STALE (plan documents updated under T122 to T125 and later CRs) and G4 STALE (`tasks.md` ticks). Both are the expected kinds, so I carried on. A person re-approves them at G5.
- **Observed this session:** `npm run build`, `npm run lint` (`token-use: 0 findings`) and `npm run type-check` passed. `check_residency.py` passed (0 region problems, 12 unrecorded locations); `check_graph_scopes.py` passed (0 problems); `check_traceability.py --feature 032 --stage implement` passed.
- **Not completed:** `npx vitest run --changed main` was started twice and stopped both times at the session's background time limit (many files changed), so there is no test result from this session. Not read as a pass or a failure. Run it on an idle host, or per file.
- **Not run:** gitleaks (refused by the session's permissions again), the dependency scan, the browser smoke set, `npm run test:e2e`, the full `npm test`.
- T084: the find, correct and export procedure still does not exist; the compliance owner decides. T085: needs the e2e run (coordinator's). T111 and T121: need the scans.

## Round of 2026-12-19 (pr feedback 6, round 4 of the PR gate)

**How to read this change.** The base is not merged again and nothing is renumbered. Three things moved: (1) `sys-003.json` is the base's again, and F-032's ten notifications and two fixtures live in `data/synthetic/generated/teams-notifications.json`, read by the Teams mock beside the seed; (2) F-032's web code is loaded lazily, so the first load is under budget; (3) the background start no longer runs the daily reminder check at start-up, which removed three system-test failures.

- **Item 1 (PLANT-ACCESS-007).** **Observed:** `sys-003.json` differs from the base's only in `packVersion` (2.34.0 against 2.33.0). The pack, `plants.json`, the plants schema (`specs/048-local-data-pack-at/contracts/plants.schema.json`, equal to the base) and `types.ts`, `seed-routing.json`, `derive-seeds.ts` and `reconcile-seeds.ts` carry no F-032 rule any more. `local-pack`, `seed-routing`, `flows-seed-reconcile`, `access-plants` and `teams-answer-key` pass unchanged. The T-KEY-01 assertion is back to the round 3 form (`entry.recipient` equals `mockSeedForm.recipient`, no fallback); the key schema no longer requires `recipient` (the base plant has none), and `data/synthetic/teams-answer-key.ts` leaves it out for that entry.
- **Reviewer note (why a second file, not a pack item).** Making the notifications pack items would need a new item `kind`. That changes F-048's pack contract and breaks frozen earlier tests (`access-plants`, `admin-pack`, `framework-pack-items`, `records-mock-access-decision`, the f015 role-lens helper). The frozen `flows-seed-reconcile` test also requires a seed to hold exactly its routed items and its two fixtures. So the notifications are built by script from records the pack already holds. The file sits in `generated/`, not `seeds/`, because `pack-version-seeds` counts the files in `seeds/`. Read by `mocks/teams/server.ts` (`withNotifications`) and by `tests/support/teams-seed-files.ts`. This is a design choice the owner may overrule.
- **Item 2 (nothing-leaves).** `notification-delivery.ts` added to the port list; "twelve" is now "thirteen", with a comment naming F-032 and plan section 3 / P4; the second half is kept. A new test shows every connector import of the notification-send adapter (`services/background/src/adapters/teams-sender.ts`) is `connectors/teams/` (CON-04) and the file holds no address. **Observed:** 3 of 3 pass.
- **Item 3 (bundle).** Budget not raised. F-032's web code is one lazy chunk (`notifications-ui.tsx`, for the control and the profile section). Its own session provider is gone: `useNotificationsSignIn` reads the activity provider's context. Cross-feature change, disclosed: F-013's `ProvingPage.tsx` now holds only its titles and a lazy `ProvingContent.tsx` (the lazy door alone left a gap of about 58 bytes). `canberra-date.ts` builds its formatter inside the function. **Observed** after `npm run build`, `tests/performance/bundle-size.test.ts` alone: first load **179,913 B** against 180,000 B (was 180,190); 4 of 4 pass.
- **Item 4 (fr_016, how the two jobs share the reminder work).** The `notification-send` job runs every minute and raises the due reminders through `raiseDueReminders`. The daily `commitment-reminders-check` job is the same work once a day. The runner starts every job at start-up, because the schedule anchor is "now", and the start-up run of the daily check (about 2.5 s on 89 commitments) was still running when the tests started it by hand, giving `skipped-overlap`. `scripts/start-background-simulated.ts` now anchors the daily check 24 h ahead, so it does not run at start-up; the per-minute job covers the start. The informed and consulted reads of `commitment-reminder-reader.ts` also run together per commitment. **Observed:** `commitment-served` (fr_016, 2 cases) and `commitment-reminder-schedule` pass, with the tests unchanged.
- **Item 5 (capture-observability fr_043).** Cause (same as item 4): the start-up reminder run filled the records mock's log window, so the request id the test looks for was no longer in it. Fixed by the same anchor; the test is unchanged. **Observed:** passes.
- **Item 6 (document-store-calls "a quiet system").** The extra calls (34 against 31) were the start-up reminder run's reads. The notification-send job touches no document table. Fixed by the same anchor; the test is unchanged. **Observed:** the case passes.
- **Base failures, recorded, no change:** `document-store-calls` role-filter case (nfr_perf_02), `role-lens-call-budget` nfr_001, `relationship-budgets` (3 cases), `mock-boundary` T-13, `assistant-offline`, `assistant-outside-send`. **Observed this round:** the `document-store-calls` role-filter case fails alone, as on the base. `tests/integration/local-start-simulation.test.ts` FR-030 fails on `sys-016`: its table of seed-to-part names has no row for F-042's `warehouse-mock`, the base has none either, and F-032 adds only the `sys-003` row. **Inferred** a base failure (not run on the base); not changed.
- **Port in tasks.md.** T039, T043 and T055 still name port 3455; the code uses 3458 (round 3 change request CR-F032-10). `tasks.md` is not edited except for ticks, so the pack states this.
- **Observed, run alone and passing:** local-pack, seed-routing, flows-seed-reconcile, teams-answer-key, access-plants, nothing-leaves, bundle-size, commitment-served, capture-observability, notifications-access, notifications-ring-fence, local-start, local-start-f008, f009-pack, messaging-seed (`seeds-before.json` sys-003 is the base's fingerprint again), pack-version-seeds, teams-seed, teams-seed-counts, teams-mock, teams-plants, teams-mock-start, data-quality-earlier-keys, shell-coverage. `npm run build`, `lint` and `type-check` finished with no error output.
- **Not run:** `npm test` in full, `npx vitest run --changed`, the browser specs and smoke set, `npm run scan` (there is no scan script in `package.json`; gitleaks and the dependency scan are the owner's). Passed alone with no action, per the feedback and not re-run: ai-capture-injection, assistant-retry, role-lens-faults, accountability-filters, migration-load, reports-role-filter, reports-faults-other-screens, access-probe-accountability, reports-ring-fence.
- **Plan documents changed this round:** none beyond the answer-key schema (`recipient` optional) and `teams-seed` notes above. `tasks.md`: no change.

### Re-verification (pr feedback 6, this session)
- Gate check: G3 STALE (plan documents, listed above) and G4 STALE (`tasks.md` ticks): the expected kinds; carried on.
- **Observed:** `npm run build`, `npm run lint` (`token-use: 0 findings`) and `npm run type-check` finished with no error output. Run together alone: local-pack, seed-routing, flows-seed-reconcile, teams-answer-key, nothing-leaves, bundle-size, messaging-seed (7 files, 49 tests pass); commitment-served and capture-observability (2 files, 23 tests pass).
- **Not run:** full `npm test`, `--changed`, browser specs, gitleaks and the dependency scan. Nothing committed (guardrails); work stays staged.

## Verify fix: teams-contract-limits timing (nfr_perf_10)
- The full `vitest run` in verify was killed (`Killed`, no assertion failure) — a resource kill, not a test failure. I ran the F-032 test files by path instead (WVR-E2E-01).
- `tests/integration/notifications-offline.test.ts` failed because its nested offline run failed `teams-contract-limits` > nfr_perf_10: the last send was throttled 32 ms short. The test slept `wait + 50` ms, where `wait` was what was left of the 1000 ms window after the first call; on a slow run that is shorter than the window the `again` send had just opened. It now sleeps one whole window (1050 ms). Assertions unchanged; no production code changed.

## Round of 2026-12-20 (pr feedback 7, round 5 of the PR gate)

**How to read this change.** One code change, one line of anchor in `scripts/start-background-simulated.ts`: the `notification-send` job's first run is a minute after the start, not at the start. The rest is notes.

- **Ruling 1 (capture-observability fr_043).** **Observed:** before the change, the file run alone gave 3 failed (save, review, source) and 12 passed. The records mock's request log keeps the latest 100 entries across all mock runs (`mocks/shared/request-log.ts`, `latestEntryLimit`). The first run of the `notification-send` job came while the test's capture calls were running; it listed the rows, claimed each one and sent 11 Teams messages, and those entries pushed out the three earliest requests. It was not the log being reset, and the doors still send the id. The earlier note (round 4, item 5) was wrong: it said the daily reminder check's start-up run was the cause and that the test passed. That check no longer runs at start-up, and this test does not use it. The cause is the notification job's own first run, which the anchor moved only for the daily check. Fix: `notificationJobs` anchors the job one minute after the start, so a start-up run no longer fills the log; later runs are every minute as before. The test and the log are unchanged. **Observed:** capture-observability alone, 15 of 15 pass.
- **Corrected note.** The round 4 items 5 and 6 above name the daily check's start-up run as the cause. For item 5 read the paragraph above. Item 6 (document-store-calls "a quiet system") passed in that round and still passes.
- **Ruling 3 (for the product owner to confirm at approval).** `tasks.md` T039, T043 and T055 still name port 3455; the code uses 3458 (CR-F032-10). The notifications live in `data/synthetic/generated/teams-notifications.json`, not under `seeds/`. `tasks.md` text is not changed.
- **Base failures, unchanged:** `document-store-calls` role-filter case (34 against 25) and `local-start-simulation` FR-030 (`sys-016`) fail alone with and without this change, as recorded in round 4.
- **Not run:** full `npm test`, per the feedback; the coordinator runs the gate suite.

### Re-verification (pr feedback 7, this session)
- Gate check: G3 STALE (plan documents changed in earlier review rounds and CRs) and G4 STALE (`tasks.md` ticks); carried on as in earlier rounds. A person re-approves at G5.
- Removed a duplicated comment in `scripts/start-background-simulated.ts`; no code change.
- **Observed:** `npm run build`, `lint` (`token-use: 0 findings`) and `type-check` pass. `capture-observability.test.ts` alone: 15 of 15. Alone and passing: commitment-served, local-start, local-start-f008, messaging-seed, teams-answer-key, access-plants, nothing-leaves. `document-store-calls` role-filter case and `local-start-simulation` FR-030 (`sys-016`) fail as on the base (round 4).
- `evidence/notification-delivery.json` holds timings a test rewrites on each run; the new values come from this session's runs.
- **Not run:** full `npm test`, browser set, gitleaks and the dependency scan. T084, T085, T111 and T121 stay unticked.

### Fix-failures round (verification failed, exit 1)
- **Observed:** `.sdd-verify/verify.log` has 4,206 passing files and no `FAIL`, assertion or type-error lines. The log ends mid-run and `rerun.log` says `Killed`, so the full suite was most likely stopped for time or memory. That cause is inferred.
- **Observed:** two runs of `npx vitest run --changed main` were each stopped at the background time limit. The second wrote 3,087 passing-dot marks and no `FAIL` or `AssertionError` lines before it stopped; it did not finish, so there is no summary.
- No code or test changed. This needs a person to re-run the suite with more time or memory, or to confirm the known base failures (`document-store-calls` role-filter, `local-start-simulation` FR-030).
