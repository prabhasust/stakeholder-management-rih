# Specification Analysis Report — F-016 Interaction history

**Ready for review.**

Stage: analyze (read-only for `spec.md`, `plan.md`, `tasks.md`). Run on 2026-12-06 under `prompts/analyze-report.md`.
G3 was valid at the start (**Observed**: `check_gate.py --feature 016 --gate G3` → `GATE CHECK PASSED`, WVR-001 notice).
`check_traceability.py --feature 016 --stage tasks` → `TRACEABILITY PASSED` (**Observed**: no requirement without a
task, no task without a trace ID, no task ID absent from the spec).

Inputs analysed: `spec.md` (`5e899892bce6`), `plan.md` (`0981013fa7a1`), `tasks.md` (`73e7b3ac1c2e`, after tasks feedback 1; earlier `27c782dec71c`),
`test-strategy.md` (`39f51d1c967f`), `G3.yaml` (`b5a2c4d4b6ef`), constitution 1.4.0 (`973481983343`).

## Findings

| ID | Category | Severity | Location | Summary | Recommendation |
|----|----------|----------|----------|---------|----------------|
| I1 | Inconsistency | HIGH | tasks.md:72-74; G3.yaml `notes`; plan.md:338 | `tasks.md` says CR-F016-01 to -06 are "all approved at G3 (DEC-F016-01 to -06 and **-09** as the G3 record states)". The G3 record says the opposite for CR-F016-06: "Open for the product owner, not decided here … CR-F016-06 (calendar-event sources)", and the plan lists DEC-F016-09 as "Open, before G5". T007 still changes F-017's calendar mock and connector under that CR. | At G4 the approver either (a) allows T007 to build CR-F016-06 with the `source_unavailable` default switch, pending DEC-F016-09, or (b) holds T007 until DEC-F016-09 is approved. Fix the wording in `tasks.md` line 73 so it no longer says DEC-F016-09 is approved. |
| I2 | Inconsistency | HIGH | tasks.md:322-323; T004, T021; spec.md:22, FR-014 | The stop-point rule says "A decision still open (Q6, DEC-F016-09) is built as the restrictive default and tested both ways". For Q6 that is not true: option A (the interim choice in G3) is the **broader** reading (interactions linked to an owned stakeholder). The narrower reading is the other option. T004 and T021 build and test option A only. Neither tests the narrower reading. | Correct the sentence: Q6 is built as option A (G3 interim), not as the restrictive default. Either add a test for the narrower reading behind the same grant condition, or record that choosing option B at G5 means reworking CR-F016-02 C (T004, T008, T021). |
| C1 | Coverage (constitution P7) | HIGH | constitution P7 (kept-reply rule); plan.md:274; test-strategy TS-13; T021 | P7 says a kept reply to a repeated `Idempotency-Key` goes only to a caller the current decision allows, and a refused repeat is refused and logged like a first call. The plan claims this ("decided before replay"), but TS-13 and T021 test only "same key twice → one interaction" and a stale `If-Match`. No task tests (a) the same key from a different user, or (b) a repeat after the caller lost the right. Removal and restore writes (T034) have no repeat test either. | Add to T021 (TS-13) and T034: a repeat of a create, a change, a confirm and a removal with the same key by a caller now refused → 403 or 404, no kept reply, access-log entry written. No new task is needed, so the list stays at 40. |
| I3 | Inconsistency | MEDIUM | tasks.md:132 (T015) | T015 says `TimelineFilters.tsx` is "shell only; filters wired in **T029**". T029 is View source. The filters are wired in T027. | Change the reference to T027. |
| C2 | Coverage | MEDIUM | FR-011; ring-fencing-residency.md:5; T004, T008 | FR-011 and the ring-fencing assessment say each new surface **joins** `tests/security/ring-fencing-surfaces.ts` (each row has `id`, `builtBy`, `checkedBy`). T004 and T008 only widen the `builtBy` type to allow `"F-016"`. No task adds the F-016 surface rows (timeline, filter choices, interaction page, people search, View source, restore list), each with its `checkedBy` test. | In T008 (or T038), add one row per surface listed in `ring-fencing-residency.md`, each `checkedBy` the F-016 security test that covers it. In T004, assert that those rows exist. |
| C3 | Coverage | MEDIUM | test-strategy TS-02; T016; T040; `tests/system/door-inventory.test.ts` | TS-02 fails on "an extra route": the door inventory must list the 12 operations and **no other** interaction or timeline route. The existing `door-inventory.test.ts` (F-013) checks that every served operation answers. It does not check that no other route exists. T016 writes only the first part of TS-02, and T040 only runs the existing file. No task writes the "no extra route" assertion. | Extend T016's `interaction-doors-reached.test.ts` to check that the served interaction contract has exactly 12 operations and that an undeclared path under `/api/v1/interactions` or `/api/v1/timeline` returns 404 route-missing. |
| U1 | Underspecification | MEDIUM | tasks.md:130 (T013) | T013 asserts "`git diff` over `apps/web/src/shared/timeline/` and `services/bff/src/timeline/` is empty while the `commitment` kind is registered". T013 is written before those folders exist (T014 and T015 create them), so it does not say what the diff is compared against. On a working branch the check either fails or proves nothing. | Prove SC-008 without git: register the test-only kind from the test file through the public `registerTimelineEntryKind` and `registerEntryKindDisplay`, and add a static check that no file under the block folders names `commitment`. |
| I4 | Inconsistency | MEDIUM | plan.md:330-341; G3.yaml | The plan's decisions table still shows DEC-F016-01 to -08 and -10 to -12 as "**Open**, G3". G3 is approved with `conditions: []`, but its record does not name these decisions. `tasks.md` builds on them as approved (CRs, DEC-F016-07 own-only Engager, DEC-F016-08 limits, DEC-F016-10, -12). | The G4 approver should confirm in the G4 record that approving G3 also approved DEC-F016-01 to -08 and -10 to -12 (DEC-F016-09 excepted, see I1). Plan text is updated at implement or re-approved at G5. |
| I5 | Terminology drift | LOW | T016, T019, T021-T025, T028, T029, T032-T035 | Tasks write baseline IDs in a form the baseline does not use: `BRU-003`, `BRU-006`, `BRU-009`, `BRU-010`, `BRU-014`, `BI-001`, `NFR-023`. The baseline and `spec.md` use `BRU-03`, `BRU-06`, `BRU-09`, `BRU-10`, `BRU-14`, `BI-01`, `NFR-23`. The traceability script normalises them and passes. | When `tasks.md` is next edited, use the baseline's own form. |
| I6 | Inconsistency | LOW | tasks.md:207 (T030) | T030 (follow-up places) cites SC-008, which is about the timeline block's second entry kind. | Drop SC-008 from T030's trace. FR-025 is enough. |
| I7 | Inconsistency | LOW | spec.md:221, 246, 401-402 | User Story 11 comes before Story 10, and SC-013 comes before SC-012. This is already tracked as OI-F016-07 (G2 condition 3, "next time spec.md is edited"). | No action now. Keep it with OI-F016-07. |
| U2 | Underspecification | LOW | tasks.md:281 | The tasks Coverage table maps SC-001 to SC-013 only indirectly ("as the rows of the plan's map"). This analysis checked each SC against its tasks (table below). Every SC has tasks. | Optional: list SC rows directly in the next edit. |
| A1 | Ambiguity | LOW | spec.md:7, 635 | The spec header still says "Status: Draft, for the spec gate (G2)" and "G2: not approved", although G2 is approved. The approval record is the authority. | Reviewer note only. Editing the spec would make G2 stale. |

## Resolved by tasks feedback 1 (6 Dec 2026)

| ID | Status | Where it went |
|----|--------|---------------|
| I1 | **Resolved** | `tasks.md` lines 35-40 and 76-78: DEC-F016-09 and CR-F016-06 "Open, product owner, before G5"; G3 covers DEC-F016-01 to -08 and -10 to -12. T007 builds only the restrictive default (`source_unavailable`) and makes no change to F-017; the calendar read is in `review/carried-after-CR-F016-06.md`. T003, T028, T029, T039, T040 follow. |
| C1 | **Resolved** | T021 (create, update, confirm) and T034 (remove, restore): kept-reply repeat cases (a) different user, (b) same user after losing the right; named in TS-13. No new task. |
| I2 | **Resolved** | Stop points reworded: Q6 option A is the broader reading; T021 adds one option B test behind a single rule switch (default A); DEC-F016-09 is built as its restrictive default only. |
| I3 | **Resolved** | T015 now says filters are wired in T027. |
| C2 | **Resolved** | T008 adds F-016's surface rows to `tests/security/ring-fencing-surfaces.ts` with `builtBy` and `checkedBy`; T004 asserts them. |
| C3 | **Resolved** | T016 checks exactly 12 operations are served and an undeclared path under `/api/v1/interactions` or `/api/v1/timeline` answers 404. |
| U1 | **Resolved** | T013 registers the test-only `commitment` kind from the test file through the public functions and adds a static check that no block file names `commitment`; the empty-`git diff` check is dropped. |
| I4 | **Resolved** | The `tasks.md` text now states that G3 approval covers DEC-F016-01 to -08 and -10 to -12 and that DEC-F016-09 is Open. The plan's table text is re-approved at the code gate. |
| I5, I6 | **Resolved** | IDs now BRU-03, BRU-06, BRU-09, BRU-10, BRU-14, BI-01, NFR-23; SC-008 dropped from T030; the Coverage table lists SC-001 to SC-013 per row. |

U2 is also resolved (per-row SC coverage). I7 and A1 stay as before.

No CRITICAL finding: no constitution MUST is broken by the spec, plan or tasks. Every requirement has a task. No task
contradicts the plan's design (12 operations, 6 read and 6 write handlers, module layout, CRs, budgets). I1 and I2 are
contradictions with the G3 record's notes, not with the plan's design, so they are HIGH.

## Coverage summary

| Requirement key | Has task? | Task IDs (build; test) | Notes |
|---|---|---|---|
| FR-001 | Yes | T014, T015, T017; T013, T016 | |
| FR-002 | Yes | T015, T017, T018; T013, T016 | |
| FR-003 | Yes | T014, T015; T013 | See U1 |
| FR-004 | Yes | T014, T017; T013, T016 | |
| FR-005 | Yes | T009, T018, T020; T005, T016, T019 | |
| FR-006 | Yes | T015, T018; T016 | |
| FR-007 | Yes | T017, T025; T016, T024 | |
| FR-008 | Yes | T020; T019 | |
| FR-009 | Yes | T014, T017, T025; T013, T024 | |
| FR-010 | Yes | T017, T020; T016, T019 | |
| FR-011 | Yes | T008, T017, T020, T022, T027, T029, T035; T004, T016, T019, T034 | See C2 |
| FR-012 | Yes | T027; T026 | |
| FR-013 | Yes | T009, T022, T023; T005, T021 | |
| FR-014 | Yes | T008, T022, T035; T004, T021, T034 | See I2 |
| FR-015 | Yes | T022, T023; T021 | |
| FR-016 | Yes | T022, T023; T021 | |
| FR-017 | Yes | T006, T022; T003, T021 | See C1 |
| FR-018 | Yes | T009, T022, T023; T005, T021 | |
| FR-019 | Yes | T008, T022, T025; T004, T024 | |
| FR-020 | Yes | T006, T008, T025; T003, T004, T024 | |
| FR-021 | Yes | T025; T024 | |
| FR-022 | Yes | T025; T024 | |
| FR-023 | Yes | T007, T029; T003, T028 | See I1 |
| FR-024 | Yes | T029; T028 | |
| FR-025 | Yes | T009, T023, T031; T005, T030 | |
| FR-026 | Yes | T006, T008, T033; T003, T004, T032 | |
| FR-027 | Yes | T006, T008, T033; T003, T004, T032 | |
| FR-028 | Yes | T015, T018, T040; T016, T021 | |
| FR-029 | Yes | T001, T017, T040; T001, T016 | See C3 |
| FR-030 | Yes | T012; T010 | |
| FR-031 | Yes | T012; T010 | |
| FR-032 | Yes | T011; T010 | |
| FR-033 | Yes | T012; T010 | |
| FR-034 | Yes | T011, T012; T010 | |
| FR-035 | Yes | T006, T008, T035; T003, T004, T034 | See C1 |
| NFR-001 | Yes | T036, T039; T036 | |
| NFR-002 | Yes | T015, T023, T027, T029, T031, T035, T039; T013, T021, T026, T028, T034 | Reading level: RC-F016-RL at G5 |
| NFR-003 | Yes | T038, T040; T038 | |
| SC-001 | Yes | T016, T019 | |
| SC-002 | Yes | T004, T024 | |
| SC-003 | Yes | T024 | |
| SC-004 | Yes | T026 | |
| SC-005 | Yes | T021, T024 | |
| SC-006 | Yes | T021, T038 | |
| SC-007 | Yes | T002, T028 | |
| SC-008 | Yes | T013 | See U1 |
| SC-009 | Yes | T032 | |
| SC-010 | Yes | T036, T039 | |
| SC-011 | Yes | T010, T012 | |
| SC-012 | Yes | T001, T003, T016 | |
| SC-013 | Yes | T004, T034 | |

**Requirements with no task:** none.

## Constitution alignment

No violation found. One gap in test coverage against a constitution rule: C1 (P7, kept-reply rule). The plan's
Constitution Check leaves P5 open, and T001 is the first task that closes it, as G3 requires.

## Unmapped tasks

None. Every task carries at least one trace ID (**Observed**, traceability). T037 to T040 are closing tasks that map to
FR-003, FR-023, FR-029, FR-035, NFR-001 to NFR-003 and SC-010 or SC-012.

## Metrics

- Total requirements: 51 (FR-001 to FR-035, NFR-001 to NFR-003, SC-001 to SC-013)
- Total tasks: 40 (the G3 cap)
- Coverage: 100% (51 of 51 with at least one task)
- Ambiguity count: 1
- Duplication count: 0
- Critical Issues Count: 0
- Findings: 13 (HIGH 3, MEDIUM 5, LOW 5); resolved by tasks feedback 1: 11 (I1, C1, I2, I3, C2, C3, U1, I4, I5, I6, U2); open: 2 (I7, A1; both LOW, not for this gate)

## Next actions

- There is no CRITICAL finding, so G4 is not blocked by this report.
- **Before `/speckit-implement`, the agent recommends** that the three HIGH findings be settled at G4:
  - I1: say how T007 may proceed while DEC-F016-09 is open.
  - I2: correct the Q6 sentence and decide whether the narrower reading is tested.
  - C1: add kept-reply repeat cases to T021 and T034.
- The MEDIUM findings (I3, C2, C3, U1) are small edits inside existing tasks and do not change the task count. Make them
  by a manual edit of `tasks.md` (then `tasks.md` gets a new hash, and the G4 pack must be refreshed), or record them as
  G4 conditions.
- LOW findings: optional, at the next edit.

Would you like the agent to suggest exact remediation text for the top 7 findings (I1, I2, C1, I3, C2, C3, U1)? Nothing
is applied unless you approve it.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/016-interaction-history/spec.md` | G2-approved | `5e899892bce6` |
| `specs/016-interaction-history/plan.md` | G3-approved | `0981013fa7a1` |
| `specs/016-interaction-history/tasks.md` | for G4, after feedback 1 | `73e7b3ac1c2e` |
| `specs/016-interaction-history/test-strategy.md` | as on this branch | `a891dc698cd9` |
| `governance/approvals/016-interaction-history/G3.yaml` | 2026-12-06 | `b5a2c4d4b6ef` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `prompts/analyze-report.md` | Unversioned | not hashed (read only) |
