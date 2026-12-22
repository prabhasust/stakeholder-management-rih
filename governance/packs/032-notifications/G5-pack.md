Blocked

The build is partial and a person's action blocks the next step. This pack lists what changed so far; it does not ask for approval of the whole feature.

# G5 pack — F-032 Notifications — prepared by agent (pr-feedback round 1)

Approver: code owner(s), per file below. No gate is marked passed here.

## 1. State of the build

- Tasks ticked: **44 of 138** (T001 to T028, T029, T030, T031, T036, T037, T038, T129 to T138). 94 unticked. **Observed** from `tasks.md`.
- **Blocker (Observed):** the pack at 2.32.0 adds the directory generation `GEN-035`. `startSystem` refuses to start without `governance/approvals/004-sign-in-with-entra/directory-review-GEN-035.yaml`, a human-owned file. Every started-system test fails until a person writes it (`tests/security/teams-plants.test.ts` and `tests/system/notifications-scope-change.test.ts` both fail at `startSystem`). The Teams mock (T039 onward) was not built unchecked behind it.
- Not built: Teams mock, connector, send job, doors, screens, polish (T032 to T035, T039 to T128 except the pack tasks above). `tests/contract/served-contracts.test.ts` fails until the mock and doors register F-032's two contract files (T039, T080).

## 2. Plan and tasks documents changed (for re-approval)

| File | Why |
|---|---|
| `specs/032-notifications/tasks.md` | boxes ticked only (T029, T030, T031, T036, T037, T038, T135 to T138 this round) |
| `specs/032-notifications/data-model.md` | T133: wording keys in camel case; unreadable `notification.reminderTimes` gives no reminder |
| `specs/032-notifications/contracts/notification-settings.schema.json` | T133, same reason |

`plan.md` (T122, T123) and `test-strategy.md` (T124, T125) are **not yet changed**; those tasks are open.

## 3. Shared files changed by this feature

- `packages/access-model/kind-classes.ts` (T022): both tables are class `business`; T022 says `general-personal`, which is not a `KindClass` value. ASSUMPTION; the plan owner confirms. `tasks.md` text unchanged.
- `packages/settings-catalogue/kinds.ts` (F-034's file; T016, change request T134): additive optional `textCheck` on `SettingDefinition`. F-034's `admin-settings*` and `access-settings-*` tests pass unchanged (80 passed). F-034's owner re-approves. Also `packages/access-model/index.ts` and `setting-validators.ts` (new exports).

## 4. Other features' contracts and tests changed

| Owner | File | Change |
|---|---|---|
| F-005 | `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` | 1.7.0 to 1.8.0: two entity sets (T129) |
| F-012 | `specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml`, `job-events.schema.json` | `outcome_unknown` added (T130) |
| F-006 | `specs/006-access-model/contracts/access-answer-key.schema.json` | pack version pin |
| F-009 | `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`, `directory-change-records.schema.json` | pack version pin |
| F-009 | `tests/scenarios/f009/every-change-kind.yaml` | pack version |
| shared | `tests/helpers/pack-version.ts` | `BASE_PACK_VERSION` 2.31.0 |
| F-005 / mocks | `tests/contract/record-store-contract-file.test.ts`, `tests/unit/records-mock-description.test.ts` | version 1.8.0 |
| count follow-ons | `tests/unit/canonical-model.test.ts`, `tests/unit/record-store-mapping.test.ts` (tables 40 to 42), `tests/unit/access-vocabulary.test.ts`, `tests/unit/records-mock-rules.test.ts` | this feature's tables and rules RS-45 to RS-49 |

F-021 and F-023 files (T091, T099, T127, T128) are not yet changed.

## 5. Pack version

2.32.0 (coordinator's number; F-030 and F-031 also hold it on their branches, so the second to merge renumbers at merge-step). `npm run validate` passes. Counts and check against Synthetic Data Spec v1.3: `implementation-notes.md`, "Pack version 2.32.0".

## 6. Checks (this round)

build ✔ lint ✔ typecheck ✔ residency ✔ graph-scopes ✔; **security scan not run** (needs an approval this session lacks). Tests ✘: `npx vitest run --changed chore/sdd-factory-setup` ran and failed, many started-system files, all at `GEN-035 has no review record` (the blocker, section 1). Smoke set not run. Full `npm test` not run (coordinator runs the gate suite).

## 7. Cleanup

`tests/unit/zz-probe.test.ts` deleted (T135). `test-results/*` equal the base (T136). `G6-pack.md` is the convergence stage's own file, unchanged since commit `8b397d0b`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/032-notifications/tasks.md` | working tree | not hashed |
| `specs/032-notifications/implementation-notes.md` | working tree | not hashed |
| `specs/032-notifications/review/pr-feedback-1.md` | round 1 | not hashed |
