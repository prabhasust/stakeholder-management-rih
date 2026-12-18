# tasks gate feedback #2

Tasks gate decision for F-034, tasks review pass 2, product owner (also security lead and compliance owner under WVR-001), 8 Dec 2026. **Not approved.** Fix the two blocking findings and apply the "worth fixing" item, then return to this gate.

The coordinator committed the plan-stage files, the G3 record and this revision (`9b4971a`), and merged the base (`df36bd5`). The base brings F-051 (with `scripts/list-routes.ts`, `tests/unit/design-screen-list.test.ts` and `tests/e2e/design-screens.ts`), constitution 1.5.0 with P21, WVR-E2E-01, WVR-PERF-01 and DEC-TEST-LOAD-01. Analysis M1 is closed. Write the fixes against these files as they now are.

## Blocking
- **B4, F-051's screen-list check: raise the change request and name the files.**
  - Add a CR on F-051 to `architecture/change-requests.md`. It adds rows to the "Screens" table of F-051's `plan.md` for `admin` and `access-report`, adds their entries to `ROW_OF_BUILT_ITEM` and `FEATURES_WITH_ROWS` in `scripts/list-routes.ts`, and registers the new screens and their states in `tests/e2e/design-screens.ts`, so the theme checks cover them. I accept the CR as product owner, the owner of F-051.
  - Name the three files in T017, and in T037 for the access report.
  - `tests/unit/design-screen-list.test.ts` must pass unchanged.
- **B5, constitution P21: the screens are built only when they are seen.** Rewrite T039 so that it:
  - lists every screen F-034 adds or changes: the four admin sections, the access report, and each change to an existing screen in `contracts/admin-area-ui.md` §6a;
  - lists each screen's named states: at least loading, empty, error, refused, "cannot be read", retired value and masked field, where the screen has them;
  - takes pictures from the started system (`npm run start:local`, simulated mode) at 1440×900 and 390×844 in light, with the admin area and the access report also in dark and contrast;
  - compares each picture with `design/design-system.md` (§8 shared components, §12 screen patterns) and the F-051 theme target;
  - records a short table in `implementation-notes.md` and the G5 pack: each difference is fixed, or kept with its reason. A difference is never kept by moving the check to another size, theme or state.

  Update the Constitution Check of the plan for P21 as one of the first tasks.

## Worth fixing
- **"Running tests" item 4:** use the filter `ring-fenc`, so that `tests/integration/seed-ring-fencing.test.ts` is included. Ring-fence tests are never left out (WVR-E2E-01).

## Accepted defaults
- **I1:** admin doors refuse while the access settings are unusable. This is more restrictive than the spec's read-only and stays in the G3 "Not met" list.
- **I2:** a refused access-report call writes no F-006 entry, so US9 scenario 4 is met in part.
- **V1:** F-051's Home chart need not mark a retired organisation type.
- **Reviewer note 1:** T018 grants a business role to an administrator for one run. **Reviewer note 2:** out-of-scope ids stay named in T024 and T040.
- **WVR-PERF-01** applies as committed.

## Tests (WVR-E2E-01)
Planning only; no test suites.
