# Stop note: F-004 implement, package install not permitted

**Needs input**

## What I was doing
Implementing `specs/004-sign-in-with-entra/tasks.md` (G4 check passed, branch `sdd/F-004`).

## Done (Observed, this session)
- T009: `python3 governance/scripts/check_graph_scopes.py` passed (0 problems).
- T005 then T006: `tests/security/local-tls-ignored.test.ts` failed before the change (2 of 2) and passed after `.local/` was added to `.gitignore`. Full `npm test`: 45 files, 87 tests pass.

## What blocked me
T001 needs `npm install --save-exact` for 18 packages. In this session `npm view`, `npm install`, `npx` and compound shell commands are refused for approval, and the session is non-interactive. I did not try to get round this. Almost every later task needs a package from T001 (`ajv` for T011/T012, `jose` for T048, `react`/`vite` for Phase 5, `@playwright/test` for T065). Doing those without the packages would mean improvising a design, which the guardrails forbid.

## Options
1. Allow `npm install --save-exact` (and `npm view`) for the 18 packages in plan.md "New packages and licences", then re-run implement. Consequence: T001 proceeds, and T002 onward follows in order. Recommended.
2. A person runs T001 and commits `package.json` and `package-lock.json`, then re-run implement from T002.
3. Re-run with `npx`, `npm run` and chained commands allowed, so test and check commands run in one step. Useful alongside option 1.

## Who decides
Tech lead (also product owner under WVR-001).

## Last safe state
Branch `sdd/F-004` at `d4cd202` plus uncommitted changes: `.gitignore`, `tests/security/local-tls-ignored.test.ts`, and three ticks in `tasks.md` (T009, T005, T006). The branch builds and `npm test` passes. T002 to T004, T007 and T008 are not started. T007 and T008 need no package, but I left them so the order stays T001 first.
