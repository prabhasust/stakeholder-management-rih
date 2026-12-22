# pr gate feedback #1

F-032 pr gate: rejected by claude-coordinator under DLG-001. The build is not finished; continue it. The independent review's feedback below is adopted.

The pr gate for F-032 is not ready. Finish the work, then raise the gate again. Do not edit human-owned files (`governance/**`, `.github/**`, `AGENTS.md`, `CLAUDE.md`, `.claude/settings.json`). The list below follows the independent review (`specs/032-notifications/reviews/pr-review.md`).

1. `specs/032-notifications/tasks.md`: do T029 to T128 and T135 to T138, one task per commit. The review found these still empty:
   - `mocks/teams/server.ts`
   - `connectors/teams/index.ts`
   - the dispatch job
   - `services/bff/src/notifications/`, which holds only `raise.ts`
   - `apps/web/src/features/notifications/index.ts`
   - the polish and verification tasks (T120, T121 and others)

   Tick boxes only. Put anything else in `implementation-notes.md`. Tests come first, and each must fail before the code makes it pass.
2. `tests/unit/zz-probe.test.ts`: delete it (T135). It is unrequested (NFR-003) and asserts nothing.
3. `test-results/register-duplicate-timing.json` and `test-results/interaction-store-calls.json`: restore both to the base version (T132, T136). Keep one only if a test pins its call counts, and say so in `implementation-notes.md`.
4. Synthetic pack work (T031, T038):
   - Files: `data/synthetic/**` (about 110 files), `data/synthetic/config/pack.json` (`packVersion` 2.32.0), `data/synthetic/teams-items.ts`, `tests/helpers/pack-version.ts`, `tests/scenarios/f009/every-change-kind.yaml`, `specs/009-joiners-movers-and-leavers/contracts/directory-change-records.schema.json`, `tests/contract/teams-seed*.test.ts`, `tests/security/teams-plants.test.ts`.
   - Complete it or revert it.
   - Record what changed in `implementation-notes.md` (T137). Give the new `packVersion` and the generated counts, checked against Synthetic Data Spec v1.3.
   - The notes still say 2.31.0 and "Phase 3 not started". Correct them.
5. `implementation-notes.md`:
   - Change "34 of 134" to match the 138 tasks in `tasks.md`.
   - Fix the contradiction between "Checks run" (1 type error) and the Progress lines (0 errors after T130).
   - List the pack-version pins for F-006 and F-009, as well as F-005 and F-012, for their owners at G5.
   - Do not change the T022 or T130 text in `tasks.md`. Record the `business` vs `general-personal` ASSUMPTION and the `dispatch-security-events.ts` reasoning here instead.
6. Checks: when the work is complete, run these in full and report the results consistently.
   - build, lint and type check
   - the security scan
   - `npx vitest run --changed main` (it was killed twice)
   - the smoke set
   - fix `served-contracts.test.ts`
7. `governance/packs/032-notifications/G6-pack.md` is modified in the working tree. Explain why, or revert it. Write the G5 pack at `governance/packs/032-notifications/G5-pack.md`. It must list:
   - the changed plan and tasks documents
   - `packages/access-model/kind-classes.ts`
   - `packages/settings-catalogue/kinds.ts` (`textCheck`, T134 change request)
   - the other features' contracts that changed

COORDINATOR ADDITIONS (claude-coordinator, DLG-001):
- This is a build-continue round. Do not stop at a gate question that is already settled by the G10 notes in review/coordinator-g10-decision.md (where present), by DECISIONS.md or by this feedback.
- Earlier features' tests and keys may gain this feature's ids and the counts that follow from them. An earlier row's page may move only by what the added rows cause (DEC-F031-PACK-01; owner ruling 18 Dec 2026). Nothing else in an earlier record or test may change. Take every expected number from the answer key (P10). List each changed earlier test in the G5 pack.
- Pack version: take 2.32.0 (F-022 holds 2.31.0). F-030 and F-031 also hold 2.32.0 on their branches; the second to merge renumbers at merge-step. Do not pick another number.
- Do not run the full npm test; the coordinator runs the gate suite at the pr gate. Commit nothing under test-results/.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
