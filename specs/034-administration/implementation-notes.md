# F-034 implementation notes

Written at the tasks stage (review round 3) to list changes made to task text after the merge of `chore/sdd-factory-setup`. The build stage adds its own notes below.

## Changes to tasks.md after the base merge (tasks feedback 3)

| Task | Was | Now | Why |
|---|---|---|---|
| T039 | "Add the states of rows 1 to 6 to `tests/e2e/design-screens.ts`" | Every state of rows 1 to 6 except loading; `admin-screenshots.spec.ts` still pictures loading in light, dark and contrast (P21); CR-16 not widened; `design-theme-checks.spec.ts` unchanged | Feedback B6 |
| T004 | "architecture §15 S8" | "architecture §22 S8" | The base numbers F-034's section "22. F-034 Administration" in `docs/architecture/architecture.md`; §15 is now F-016 and F-023 |
| T040 (b) | "`docs/architecture/architecture.md` §15" | "§22 (F-034 Administration)" | Same |

Checked and unchanged: every file, test, script and npm command named in tasks.md that exists in the base (`tests/e2e/design-screens.ts`, `design-screen-states.ts`, `design-theme-checks.spec.ts`, `design-accessibility.spec.ts`, `design-motion-density.spec.ts`, `tests/unit/design-screen-list.test.ts`, `mocks/ring-fence-probe/door-registry.ts`, `tests/security/ring-fencing-surfaces.ts`, `design/design-system.md`, the F-051 `target.html`, `npm run test:e2e:second-brand`, `probe`, `reconcile`, `validate`, `type-check`, the five `governance/scripts/check_*.py`). tasks.md names no pack version.

## Plan documents outside this round's scope (not edited)

`plan.md` lines 132, 145, 391 and 411 to 418 still say architecture "§15". The section is now §22. T006 edits `plan.md`, so its text now also says to correct these references at build time (listed as a T006 change).

## How to read this change

Only `tasks.md` task text and this file changed. The branch already contained `chore/sdd-factory-setup` (no commits left to merge, no conflict).
