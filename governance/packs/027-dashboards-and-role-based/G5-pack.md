# G5 pack — F-027 dashboards and role-based views — prepared by agent for human review

**Ready for review.** Second round, after PR feedback 1: convergence tasks T073 to T079 are built (section 1a). All
tasks are ticked. Browser checks left behind by earlier screen changes still fail (section 5).

Before you decide:

1. **Commits:** the commit command was refused to the builder, so "one task per commit" is not met. The changes are in the
   driver's `wip` snapshot commits; commit anything still in the working tree.
2. **Run the secret scan** (`gitleaks detect --source . --config .gitleaks.toml --no-banner`); the builder may not.
3. **Run the Spectral lint** on the three contracts (DEC-F027-11); it is not installed here, so P5 is not marked passed.

## 1. What you are approving

The files of `sdd/F-027` with the working-tree changes committed. `S/` is `specs/027-dashboards-and-role-based/`.

| File | SHA-256 (first 12) |
|---|---|
| `S/spec.md` | `ca88d6843ace` |
| `S/plan.md` | `1072cebf59e4` |
| `S/tasks.md` | `9d9a58e67331` |
| `S/implementation-notes.md` | `980d4d66ed21` |
| `S/data-model.md` | `f256ae58079e` |
| `S/quickstart.md` | `b30a27090166` |
| `S/contracts/reports-bff.openapi.yaml` | `8a893a86ac3e` |
| `S/contracts/reports-powerbi.openapi.yaml` | `d14129ae9337` |
| `S/sandbox-handoff.md` | `028f39147fee` |
| `data/synthetic/answer-key/reports-answer-key.json` | `3a21f7757a7a` |

## 1a. What changed after PR feedback 1

| Change | Task |
|---|---|
| Export, board pack and personal views decide access again before answering a repeated request | T073 |
| With no `to` date, later commitments and open and escalated risks of any age count (departs from `data-model.md` §2.2, §2.3, §4.6) | T074 |
| A list's saved view keeps the record table of a filter value | T075 |
| Default period and drill page size are settings rows | T076 |
| `npm run probe -- --reports-door <plan>` tests the reports door | T077 |
| "SIMULATED DATA" footer follows the connector mode | T078 |
| Exports hold the four headline totals; a long table goes on over further slides (departs from `data-model.md` §7) | T079, review |

**Not changed:** the shared circuit breaker. One viewer's failing view can still open it for everyone for 30 s; changing
it would change DEC-F027-06, the port contract and two approved fault tests. A proposal for the architect is in the notes.

**Decision for code owners and the security lead:** other features' write routes still answer a repeated key before
deciding access again (the shared `once()` helper).

## 2. Summary

1. A Dashboards screen with Executive, Board and Engager views, filters, and drill-through from a figure to its records.
2. Export of a view to Excel or Word, and a one-action PowerPoint board pack. The hub sends no file to anyone.
3. Personal views on the stakeholder list, each owned by one person, with a chart.
4. A new connector, CON-10, and a mock reporting service. The pack is 2.16.0.
5. The hub checks every row the reporting service returns against the access rules, on the record as it is now.

Everything ran in **simulated mode** with synthetic data. The mock is early warning only: it proves nothing about the
real service's row rules (T-SBX-01). The sandbox sign-in to the reporting service is not built.

## 3. Test-first gap (Constitution P10) — your decision

For these, no failing run was seen before the code they test. Detail: `S/implementation-notes.md`, "First failing run"
and "P10 gaps for the code gate".

| Task | Test | Why it still counts |
|---|---|---|
| T001, T014 | contract parse; answer key | the files tested already existed; a broken copy fails the first |
| T017, T037, T047 | absence cases (mock inventory, no direct call, no export button) | they state that something is absent |
| T032, T053 | `unit/reports-reader`; `e2e/dashboards-personal-views` | written after the code |
| T039, T051 | keyboard, no-match and failed-export browser cases | added after the screen |
| T058, T062 | some fault cases; AI-off | the behaviour was already there; AI-off fails against a temporary broken route |
| T071, T072 | probe, idempotency, export sweeps | sweeps have broken-content cases that fail |
| T073, T076, T078, long table | repeated delete; out-of-range setting; live-mode footer; empty table | they state behaviour that already held; the other cases of each failed first |

## 4. Trace coverage

`check_traceability.py --stage implement`: **passed** (every requirement has a task and a test).

## 5. Check results (Observed, 10 and 11 Dec, simulated mode)

No independent E-review was run by the builder (A1 rule 11).

**This round (after PR feedback 1):**

| Check | Result |
|---|---|
| Build; type check; lint (`token-use: 0 findings`) | pass |
| Full `npm test -- --maxWorkers=3`, once, after the last code change | **1,138 files passed** (10,499 tests passed, 19 skipped, 4 todo) |
| Earlier, tests affected since `main` (914 files) | 1 failed (`reports-equal-app-counts` still had the old period rule); updated |
| `foundation-scan`; `bundle-size` | pass |
| Dashboards and smoke browser specs | 123 passed, 71 skipped |
| Residency; Graph scopes; traceability scripts | **not run** this round (the builder may not run them); no region or Graph scope changed |

**First round (before T073), for the checks not repeated:**

| Check | Result |
|---|---|
| Full `npm test -- --maxWorkers=3`, once | 1,130 files passed, **4 failed** (10,468 tests passed, 5 failed, 19 skipped, 4 todo) |
| ...two load failures (`reports-idempotency`, `record-store-fault-throttled`), run alone | pass |
| ...two real gaps (contracts not listed; screen not on the theme list), fixed; the four related files | 18 of 18 pass |
| Offline suite, outside connections blocked | 622 passed, 1 timeout under load; limit raised, passes alone |
| Full `npm run test:e2e`, finished in batches (one run cannot complete it, see the notes) | Dashboards specs and theme, accessibility and zoom checks pass; one F-027 expectation fixed (`shell-requests`) |
| ...left failing: sidebar and focus-ring colours from before F-052's navy sidebar | `design-accessibility` focus ring (every screen with the sidebar), `design-shell-theme` 4, `design-theme` 1 |
| ...left failing: the header with F-018's Capture button | `theme-v3-text-roles` 9, `shell-responsive` 1 |
| ...left failing: contrast of a selected row in F-018's capture review | 3 checks |
| Why "not this feature" | **Inferred**: no change here to the sidebar, header, tokens, list rows or capture screens. Not run on the base |
| Quick speed check, `test:perf:dashboards` | 3 passed (views 0.8 to 1.8 s, limit 10 s); full timing is deferred (WVR-PERF-01) |
| Build; type check; lint (`token-use: 0 findings`) | pass |
| `check_traceability.py --stage implement` | passed |
| Residency; Graph scopes | pass (12 processing locations unrecorded, SYS-008 among them) |
| Gates G3, G4 | pass (single-approver waiver WVR-001) |
| Secret scan; Spectral | **not run** |

## 6. Open items

| Item | Owner |
|---|---|
| Commit; secret scan; Spectral lint | coordinator; tech lead |
| Decide the test-first gap (section 3) | code owners |
| Fix the earlier features' failing browser checks (section 5); split the browser run so it can finish in one go | F-052's and F-018's owners; test lead |
| `.sdd-tmp/` was committed by a driver snapshot; its deletion is in the working tree | coordinator |
| E12-03 security review of the access, export and connector changes; E09 check of the pack text | security lead; reviewer |
| Re-approve the plan documents the tasks changed ("Plan documents updated" in the notes) | coordinator |
| OI-01, OI-02: reporting permissions and processing location; sandbox and live stay refused until recorded | security lead; compliance owner |
| Which feature builds the sandbox sign-in to the reporting service | architect |
| OI-F027-01 to -05 (label on files, D14, REG-004, pack text) | their owners |
| An engager with no records of their own sees zeros under "Me"; should the seed give V1 some? | product owner |
| `access.mismatch` is logged on ordinary report reads (link rows), so an F-011 alert on it would be noisy | architect |
| `npm run probe` alone reports the reports door `not-tested`; no npm script writes the plan `--reports-door` takes | F-043's owner |
| Breaker counts every failed read of a view (section 1a) | architect (DEC-F027-06) |
| `once()` replays before deciding access on other features' write routes | code owners; security lead |
| Personal views on the risk register are not built (FR-021 covers framework lists only) | product owner |
| `plan.md` names SCH-01 to SCH-05 (SCH-06 exists); `traceability.md` predates the task list | a person |
| Every `ASSUMPTION:` in the notes | their owners |

Checks a person runs before a sandbox or live run are in `S/sandbox-handoff.md`.

## 7. Screens

70 pictures of 22 states are in `S/evidence/screens/`. The target is `design/design-system.md` sections 0, 8 and 10.

| State | 1440 px | 390 px |
|---|---|---|
| Executive | ![Executive](../../../specs/027-dashboards-and-role-based/evidence/screens/01-executive-data-light-1440.png) | ![Executive, phone](../../../specs/027-dashboards-and-role-based/evidence/screens/01-executive-data-light-390.png) |
| Board | ![Board](../../../specs/027-dashboards-and-role-based/evidence/screens/02-board-data-light-1440.png) | ![Board, phone](../../../specs/027-dashboards-and-role-based/evidence/screens/02-board-data-light-390.png) |
| Engager | ![Engager](../../../specs/027-dashboards-and-role-based/evidence/screens/03-engager-data-light-1440.png) | ![Engager, phone](../../../specs/027-dashboards-and-role-based/evidence/screens/03-engager-data-light-390.png) |
| Drill-through | ![Drill-through](../../../specs/027-dashboards-and-role-based/evidence/screens/15-drill-through-paged-light-1440.png) | ![Drill-through, phone](../../../specs/027-dashboards-and-role-based/evidence/screens/15-drill-through-paged-light-390.png) |
| List with a view's chart | ![List chart](../../../specs/027-dashboards-and-role-based/evidence/screens/20-list-with-chart-light-1440.png) | ![List chart, phone](../../../specs/027-dashboards-and-role-based/evidence/screens/20-list-with-chart-light-390.png) |

Left for you to judge: on a phone the organisation table scrolls sideways, and long names in the view chart wrap.

## 8. Changes to earlier features

- F-006: nine report keys in the access-log `detail`; `ReturnedRows` gains `alwaysLogged`, `moreRows`, `reportDetail`
  and `outcome`; a new grant condition that covers the personal-view table only.
- F-005: a new table, personal views (record store contract 1.4.0 to 1.5.0).
- F-043: four report doors in the registry and a probe for them.
- F-050 and F-013 shared screen parts: additive props; a 204 reply has no body.
- F-003 and F-048: the pack is 2.16.0, with its seed reviews written by the product owner (`8c2b91f90`).
- `tests/system/door-inventory.test.ts` now starts a system for each test (the call limit); assertions unchanged.
- `tests/security/reports-live-recheck` time limit 120 s to 300 s; assertions unchanged.

## How to read this change

1. `S/contracts/reports-bff.openapi.yaml`: the doors.
2. Where the access rule lives: `services/bff/src/reports/row-check.ts`, then `packages/access-model/`.
3. A view: `services/bff/src/reports/` from `dashboard-views.ts`; the files are written in `ooxml/`.
4. The connector: `connectors/reports/` (`SPEC.md` first; limits in `resilience.ts`). The mock: `mocks/reports/`.
5. Screens: `apps/web/src/features/dashboards/` and `apps/web/src/shared/records/personal-views/`.
6. Test data: `data/synthetic/reports-seed.ts` and `reports-answer-key.ts`.
7. Run it: `S/quickstart.md`.

A figure is only ever what the viewer may open now. A hidden record is dropped, not counted.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | as merged | `b181f3125d7d` |
| `governance/baseline/BASELINE-MANIFEST.md` | as merged | `11ac1faacfb9` |
| `S/spec.md` | approved | `ca88d6843ace` |
| `S/plan.md` | approved | `1072cebf59e4` |
