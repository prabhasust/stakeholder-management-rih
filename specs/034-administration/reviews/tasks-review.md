# Independent review: tasks gate

Blocking findings: 2

Pass: 2. Reviewed `tasks.md` (`0635325dc9e9`), `analysis.md` and `review/tasks-feedback-1.md`. The G3 gate check passed (**Observed**). No tests were run. Base branch facts were read from `chore/sdd-factory-setup` without merging.

The three pass 1 blocking findings are fixed in the task text. The two below were missed in pass 1. Both come from F-051, which is on the base that `tasks.md` now requires.

## Pass 1 findings

| Finding | State |
|---|---|
| B1 test rules | **Fixed in the text.** The base merge is **not done** (see "Worth fixing") |
| B2 planted delay and store-call budgets | Fixed: T039, T025, T030, T033 |
| B3 hidden-link retired role | Fixed: T014, T015, T025 |
| Order of Phase 2 and Phase 3 | Fixed: T009, T010, T015 |
| F-051 families and design system | Fixed in T017, T024, T029, T032, T035, T037. The consequences are B4 and B5 |
| Connector request identifier; log values and later-entry failure | Fixed: T011 |
| Manual-result refusals; empty set never "Met" | Fixed: T033 |
| Live and sandbox target refused | Fixed: T021 |
| Administrator with a business role | Fixed another way: T018 (Reviewer note 1). Acceptable |
| Failed reference read; T-AUX-03 moved earlier | Fixed: T025, T023 |
| Waiver records, trace tags, "in part", critical count | Fixed |

## Blocking

- **B4. `tasks.md` T017 and T037: F-051's screen-list check will fail, and no task is allowed to fix it.**
  - **Wrong:** on the base, `tests/unit/design-screen-list.test.ts` ("has a table row for every route of the web app") calls `routesWithoutRow()` in `scripts/list-routes.ts` (**Observed**). It reports:
    - a built navigation item with no entry in `ROW_OF_BUILT_ITEM` (only `home`, `stakeholders`, `organisations`);
    - a `registerFeaturePage` key with no entry there;
    - a feature folder imported by `Shell.tsx` that is not in `FEATURES_WITH_ROWS`.
  - T017 and T037 do all three (`admin`, `access-report`, `features/admin`, `features/access-report`).
  - A fix needs new rows in the "Screens" table of F-051's `plan.md`, plus edits to `scripts/list-routes.ts` and `tests/e2e/design-screens.ts`. No task or CR names F-051 (**Observed**), and `tasks.md` "Other features' files" forbids the edit without a CR.
  - **Effect:** the implementer must stop, or leave a red test. The failure is **Inferred** from the code; it was not run.
  - **Fix:** add a CR on F-051 to `architecture/change-requests.md`, and name the three files in T017 (Admin and access report). Add the new screens and their states to `design-screens.ts`, so the theme checks cover them.

- **B5. `tasks.md` T039: the screen evidence does not meet constitution P21.**
  - **Wrong:** the base holds constitution 1.5.0, approved at G1 on 8 Dec (`governance/approvals/project/G1.yaml`; the hash matches, **Observed**). P21 applies to every later feature that adds or changes a screen. It asks for pictures from the started system at the listed viewports, themes and **named states** (loading, empty, error, masked and so on). Each picture is compared with `design/design-system.md`, and each difference is fixed or **recorded with its reason**.
  - T039 takes each section at two sizes. It names no state and no theme, leaves out the changed existing screens (`contracts/admin-area-ui.md` §6a), and records no difference.
  - F-034's plan and its Constitution Check were written against 1.4.0, so no approved file lists the screens and states.
  - **Effect:** F-034's screens would not count as built at G5. The implementer may only tick boxes.
  - **Fix:** in T039, list the screens (four sections, the access report, the §6a changes) and their states (for example loading, empty, error, refused, "cannot be read", retired value, masked field) and the themes. Require a short comparison table in `implementation-notes.md` with each difference fixed or recorded.

## Worth fixing

- **The base merge (analysis M1)** is still open, and your feedback asked for it first. The plan-stage files are staged, not committed. `tasks.md` "Before T001" makes the implementer stop without it, so nothing wrong gets built. Merge before approving, so the B4 and B5 edits are written against what is on the base.
- **`tasks.md` "Running tests" item 4:** the filter `ring-fence` does not match `tests/integration/seed-ring-fencing.test.ts` (**Observed** file name). Use `ring-fenc`. WVR-E2E-01 says ring-fence tests are never left out.

Assumed defaults and acceptances for the approver:

| Item | What is assumed | Note |
|---|---|---|
| Analysis I1 | Admin doors refuse while access settings are unusable; the spec says read-only | More restrictive; in the G3 "Not met" list |
| Analysis I2 | A refused access-report call writes no F-006 entry | US9 scenario 4 met in part |
| Analysis V1 | F-051's Home chart need not mark a retired organisation type | A count is not a record or link |
| Reviewer note 1 | No seeded administrator with a business role; T018 grants it for one run | Sound |
| Reviewer note 2 | Out-of-scope ids stay named in T024 and T040 | They are not claimed |
| WVR-PERF-01 | The record applies although its text still opens "Needs input" | Confirm it is final |

## Checked and found sound

- The test rules match WVR-E2E-01 on the base, including the full browser suite in the G5 round.
- The store-call limits match `plan.md`: 12 counts per page and three reference reads per record request.
- The hidden-link case has a refusal and a grant on the same person, both taken from the answer key.
- The F-051 component families named in the tasks exist on the base.
- `spec.md`, `plan.md` and `data-model.md` hashes equal those listed in `tasks.md` and `analysis.md`.
- The pass 1 items under "Checked and found sound" still hold: G3 conditions first, every FR and SC has a task, and failing tests come before code.
