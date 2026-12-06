Ready for review

# Specification analysis report — F-013 Record Screens Framework

- Stage: analyze (B07), run on 2026-12-04 after `tasks.md` revision 2 (tasks feedback 1 applied).
- Authority to run: `review/tasks-feedback-1.md`, "Analyze (W1 …): option 2". The G2 and G3 STALE results are
  expected: they come from the changes the G2 and G3 approvals asked for, and G4 re-approves them
  (`governance/stops/2026-12-04-013-analyze-g2-g3-stale.md`, option 2).
- Inputs read: `spec.md`, `plan.md`, `tasks.md`, `test-strategy.md`, `threat-model.md`,
  `contracts/records-bff.openapi.yaml`, `contracts/record-door-conventions.md`, `.specify/memory/constitution.md`
  (Part A principles, through the plan's Constitution Check), `reviews/tasks-review.md`.

**This is the one place the critical count is kept. Critical findings: 0. High findings open: 0.**

## Checks run

| Check | Result |
|---|---|
| `check_gate.py --feature 013 --gate G3` | FAILED, as expected: G2 STALE for `spec.md`; G3 STALE for `plan.md`, `data-model.md`, `research.md` and three contracts (**Observed**). Not a stop, per feedback option 2 |
| `check_traceability.py --feature 013 --stage tasks` | PASSED: no requirement without a task, no task without trace IDs, no ID outside the spec (**Observed**) |
| Task count | 37, within the 40-task cap (**Observed**) |

## Findings

Severity follows the analyze heuristic. "Fixed in rev 2" means the fix is in the files as they now stand.

| ID | Category | Severity | Location(s) | Summary | Status |
|---|---|---|---|---|---|
| F1 | Inconsistency (order) | High | tasks T026, T027, T028, T029, T031 | Build tasks claimed tests pass that need later work (record-page perf at T027; proving-door refusal at T029) | Fixed in rev 2: split passes, done lines and Dependencies agree |
| E1 | Coverage | High | spec SC-005, FR-025, Story 4 s12; tasks T030 | Records mock `down` and `bad data` saves were not tested | Fixed in rev 2: T030 asserts message, input kept, record unchanged, no "Saved"; TS-25 updated |
| E2 | Coverage (security control) | High | threat-model T-16; tasks T017 | Input limits and rate limit on the read doors had no test that fails without them | Fixed in rev 2: `record-door-limits.test.ts` in T017; TS-23 updated |
| E3 | Coverage | Medium | spec FR-008, FR-032, NFR-PERF-10; tasks T016, T024 | "Only the fields asked for" not asserted | Fixed in rev 2 |
| E4 | Coverage | Medium | spec FR-012 (10,000 cap) | Cap untested | Fixed in rev 2: T016 (no `nextCursor` at the cap), T017 (beyond → 400 `cursor`), unit level with a fixed key because no seeded table holds 10,000 records |
| E5 | Coverage | Medium | spec FR-016, FR-022, Story 4 s11; tasks T028, T030 | Tabs, collapsible sections, two columns, save indicator, hint, one column under 768 px, pencil edit with **Cancel** restoring the value not asserted | Fixed in rev 2 |
| E6 | Coverage | Medium | CF-14 fault modes; tasks T017 | Bad data and duplicate untested on `getRecord` and `searchRecords` | Fixed in rev 2 |
| E7 | Coverage (privacy) | Medium | threat-model P-04 "never in logs" | No log assertion for masked or opinion values | Fixed in rev 2: T017 / TS-24 |
| E8 | Coverage (edge cases) | Medium | spec Edge Cases 1, 6, 7; Story 1 s4 | Page 2 after a record is archived or moved; session time-out with unsaved input; long name in the header; helper frees its ports on `stop()` | Fixed in rev 2: T016, T030, T028, T010 |
| E9 | Coverage | Low | spec FR-009 "the default is a setting"; Story 7 s4 | Setting-driven page size and source-link navigation not asserted | Fixed in rev 2: T016, T020 |
| U1 | Underspecification | Medium | tasks T001, T002; G4 pack A-T2 | `problem.ts` change had no failing test; the pack's evidence missed the skipped F-006 test that asserts the old type | Fixed in rev 2: T001 unit test fails first; T002 updates `access-scope-change.test.ts:282-292` and records the pre-existing `describe.skip`; A-T2 corrected |
| U2 | Underspecification | Medium | tasks T031, T019, T033, T037 | Helper option `provingWriteDoor` had no owner; `package.json` not listed for `generate:api-types`; scan command not named | Fixed in rev 2 |
| I1 | Inconsistency | Low | plan "Commands (exact)" vs tasks T001, T033 | Plan said the scan "stays as F-001 set it" and its contract-check command missed the new unit test | Fixed in rev 2: plan rows name the exact commands |
| I2 | Inconsistency | Low | test-strategy TS-17, TS-23, TS-24, TS-25 vs tasks | Test rows narrower than the tasks after revision 2 | Fixed in rev 2 |
| I3 | Inconsistency | Low | threat-model T-16 and P-04 "Test" column | T-16 still cites TS-22 and TS-23 (TS-23 now holds the limits); P-04 cites TS-19 only, TS-24 now also covers it. `threat-model.md` is the security lead's document and was not edited | Open, no action needed before build: T033 maps each threat to the test that covers it |
| D1 | Constitution | — | plan Constitution Check | No conflict with a MUST principle. P5 stays Open until T001 runs (contract check first), as the plan states | None |

Duplication: none found. Ambiguity: no vague adjective without a measure; no placeholder (`TODO`, `???`) in
`spec.md`, `plan.md` or `tasks.md`.

## Coverage summary

| Requirement key | Has task? | Task IDs (test → build) | Notes |
|---|---|---|---|
| FR-001, FR-002, FR-006, FR-007 | Yes | T009, T010 → T011 | |
| FR-003 | Yes | T003, T012 → T004, T013 | |
| FR-004 | Yes | T010, T014 → T011, T015 | |
| FR-005 | Yes | T017 → T019 | |
| FR-008 to FR-015 | Yes | T005, T016, T017, T022, T024 → T006, T018, T019, T023, T027 | |
| FR-016 to FR-021, FR-043, FR-044 | Yes | T028 → T029 (TS-17 door call at T031) | |
| FR-022 to FR-028 | Yes | T022, T030 → T023, T031 | Proved through the test-only door: GAP-F013-01, carried to F-014 |
| FR-029 | Handed off | T036 | Moved to F-016 at G2 |
| FR-030 to FR-034 | Yes | T001, T016, T017, T022 → T002, T004, T018, T019, T023 | |
| FR-035 to FR-037 | Yes | T020 → T021 | DEC-F013-07 not needed |
| FR-038 | Yes | T025 → T027, T029, T031 | |
| FR-039 | Yes | T026 → T027 (list), T029 (record page) | |
| FR-040 to FR-042 | Yes | T007 → T008 | |
| SC-001 to SC-011 | Yes | see `tasks.md` "Coverage" | SC-005 now covers all four mock fault modes |

Constitution alignment issues: none. Unmapped tasks: none (T032 to T037 are mandatory closing tasks with trace IDs).

## Metrics

- Total requirements: 44 FR (FR-029 handed to F-016) and 11 SC.
- Total tasks: 37.
- Coverage: 100% of in-scope FR and SC have at least one test task and one build task.
- Ambiguity count: 0. Duplication count: 0.
- Critical issues: **0**. High open: 0. Medium open: 0. Low open: 1 (I3).

## Next actions

- No critical finding: `/speckit.implement` may start once G4 is approved.
- At G4 the approver re-approves `spec.md` (G2) and the six G3 files, plus `test-strategy.md` and `plan.md` as
  changed in revision 2, and decides DEC-F013-07.
- I3 needs no edit before build; the security lead may update the threat-model test column at G5.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/013-record-screens-framework/spec.md` | G2 STALE, Q2 bullet at tasks stage | `46d06b2158a4` |
| `specs/013-record-screens-framework/plan.md` | G3 STALE, revision 2 command rows | `9b1632e95216` |
| `specs/013-record-screens-framework/test-strategy.md` | revision 2 | `d2ac9ac3e1d0` |
| `specs/013-record-screens-framework/threat-model.md` | G3 | `222cb78afba8` |
| `specs/013-record-screens-framework/contracts/records-bff.openapi.yaml` | G3 STALE | `22f5bc113ee5` |
| `specs/013-record-screens-framework/contracts/record-door-conventions.md` | G3 STALE | `40440ee1ef3a` |
| `specs/013-record-screens-framework/review/tasks-feedback-1.md` | 2026-12-04 | `d7250178b210` |
| `specs/013-record-screens-framework/reviews/tasks-review.md` | pass 1 | `c5f6babbcf87` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |

`tasks.md` is not hashed here because this report is cited from it; its hash is in the G4 pack.
