# Independent review: pr gate

Pass: 1

Blocking findings: 4

First item (expected, not a finding): G4 is STALE because the implementer changed `tasks.md` by more than ticking boxes (Phase 15, T135 to T138, appended by converge). G3 is STALE for the plan documents T133 told the implementer to update: `data-model.md` and `contracts/notification-settings.schema.json`. The person re-approves both at this gate. I did not run the G5 check.

## Blocking
- `specs/032-notifications/tasks.md` and `implementation-notes.md` ("How to read this change", "Where the work stopped"): the feature is mostly unbuilt. 34 tasks are ticked (T001-T028, T129-T134) and 105 boxes are unticked. Not started: the Teams mock (`mocks/teams/server.ts` is an empty export), the Teams connector (`connectors/teams/index.ts` is empty), the dispatch job, the BFF doors (`services/bff/src/notifications/` holds only `raise.ts`), the web screens (`apps/web/src/features/notifications/index.ts` is empty), and the polish and verification tasks (T120, T121 and others). Sending, reading and choosing notifications, and the Teams delivery and failure paths (`outcome_unknown`, retries), have no behaviour a user or caller can reach. Approving this would approve a feature that does nothing visible. Fix: finish T029-T128 and T135-T138, or have a person explicitly accept a staged merge and re-scope at G3/G4.
- Working tree, `data/synthetic/**` (about 110 files modified), `data/synthetic/config/pack.json` (`packVersion` 2.32.0), `tests/helpers/pack-version.ts`, `tests/scenarios/f009/every-change-kind.yaml`, `specs/009-joiners-movers-and-leavers/contracts/directory-change-records.schema.json`, `tests/contract/teams-seed*.test.ts`, `tests/security/teams-plants.test.ts`, `data/synthetic/teams-items.ts`: pack work (T031, T038) is partly done but both tasks are unticked and `implementation-notes.md` does not describe it. The notes still say `packVersion` is 2.31.0 and that Phase 3 is not started. The run changed other features' contract and test files and about 110 generated files with no record of what was done or checked. I did not count the generated output against Synthetic Data Spec v1.3, and the notes give no counts. Fix: complete or revert it, record it (T137), and show the counts against the specification.
- `tests/unit/zz-probe.test.ts`: a debug test that only prints seed rows and asserts nothing. It is unrequested (NFR-003) and cannot fail. Fix: delete it (T135). Also restore `test-results/interaction-store-calls.json` and `test-results/register-duplicate-timing.json`, which are run artefacts (T132, T136).
- Test and check evidence (`implementation-notes.md`, "Checks run" and "Test run"): the security scan was not run. `npx vitest run --changed main` was killed with no result, twice. The smoke set was not run. `served-contracts.test.ts` fails. The "Checks run" section says type check has 1 error while the Progress lines say 0 after T130, which contradicts it. I did not re-run the checks because the build is incomplete. Fix: when the work is complete, run build, lint, type check and the security scan in full, then the `--changed` run and the smoke set, and report the results consistently.

## Worth fixing
- `implementation-notes.md` says "34 of 134" but `tasks.md` now holds 138 tasks (T135-T138 added). Align the counts.
- T022: the tables are class `business` while T022 says `general-personal`. This is recorded as an ASSUMPTION; a person confirms it at G5.
- T016: `textCheck` is added to F-034's `SettingDefinition` (`packages/settings-catalogue/kinds.ts`), a public interface change with no ADR. T134 records it as a change request; a person should accept it.
- T130: `dispatch-security-events.ts` was deliberately not changed although T130 names it. The reasoning is sound, but the task text should be corrected.
- Other features' contracts changed (F-005 v1.8.0, F-012 `outcome_unknown`, F-006/F-009 pack-version pins): each needs its owner's re-approval at G5. The notes list F-005 and F-012; the pack-version ones appear only in T137.
- `governance/packs/032-notifications/G6-pack.md` is modified in the working tree. There is no G5 pack yet.

## Checked and found sound
- The contract test (T001) and the `packages/notification-rules/` package: pure rules, glossary names, each file has a test of the same name.
- RS-45 to RS-49 (`tests/security/notifications-store-rules.test.ts`, 24 tests): the notes record a failing-first run, and the tests cover refusals as well as the success path. T023/T024 recorded 2 of 3 failing first. The scope-change hook sets `teamsAllowed` to `no` and never returns it to `yes`.
- `services/bff/src/notifications/raise.ts`: takes `isHubUser` and `mayOpen` as functions, so it is pure. Rows hold references only. An unreadable user list refuses every recipient (fails closed).
- No secrets, non-Australian regions or live connectors appeared in the files I opened. The notes record the residency and Graph-scope checks as passing; I did not re-run them.
- Human-owned files (`governance/**`, `.github/**`, `AGENTS.md`, `CLAUDE.md`): I saw no run edits except the pack file listed above.
