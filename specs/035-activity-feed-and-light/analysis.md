# Specification Analysis Report — F-035 Activity feed and light social features

**Ready for review.** Read-only analysis of `spec.md`, `plan.md` and `tasks.md` (`/speckit.analyze`, role B07, `prompts/analyze-report.md`). No CRITICAL finding. Three HIGH findings for the G4 approver.

- G3 check: `python3 governance/scripts/check_gate.py --feature 035 --gate G3` → `GATE CHECK PASSED` (**Observed**, this session; WVR-001 note shown).
- Artifacts analysed (**Observed** SHA-256): `spec.md` `eb18ffd30520…`, `plan.md` `8c4c8ceff595…` (matches G3 record), `tasks.md` `ecdf65198eae…` (84 tasks, counted).
- The Spec Kit prerequisite script `check-prerequisites.sh` was not run, because it needs an approval this session did not have. The feature folder came from `.specify/feature.json` and every required file is present.
- No `before_analyze` or `after_analyze` hooks are in `.specify/extensions.yml`.

## Findings

| ID | Category | Severity | Location | Summary | Recommendation |
|----|----------|----------|----------|---------|----------------|
| C1 | Constitution (P7, P10): test gap | HIGH | `tasks.md` T033 (build), T025, T044, T057, T062; constitution P7 | **Inferred.** T033 builds "`Idempotency-Key` decided again before any kept reply", but no "Failing test" task checks it. P7 requires two things here. A repeat from a caller who has since lost access must be decided again. It must also be refused and logged like a first call. The test tasks cover only same-key retries (one row) and same key with another body (409). Because T033's behaviour has no failing test, P10 would be broken during implementation. | Add a clause to T044, T057 and T062 (or to T025). Send a write, then remove the caller's access (the mover case or the sensitivity-rise case), then repeat the same key. Expect one 404 body, a refusal in the F-006 access log and no kept reply. |
| I1 | Inconsistency (spec ↔ plan) | HIGH | `spec.md` FR-023, Story 6 sc. 8, SC-007; `data-model.md` §3 ("Not sent outcomes are in the F-006 access log only"); `research.md` R-15; `tasks.md` T030, T057 | The spec says every mention must be in the **change history** "with each colleague's outcome, sent or not sent". The plan and data model keep not-sent outcomes in the F-006 **access log** only, and the tasks follow the plan. Neither `checklists/spec-changes.md` nor `open-items.md` records this departure. (A4 rule 4: two approved sources disagree.) | A person decides. Either accept the access log as meeting FR-023 for not-sent outcomes and record it for the next spec edit (OI-F035-08), or change the plan so not-sent outcomes reach the change history. The second option needs a G3 change request. |
| G1 | Gate prerequisite | HIGH | `tasks.md` "Base, decisions" row DEC-F035-04, T004, T042, T061, T065; `checklists/open-items.md` DEC-F035-04, OI-F035-03; G3 record `conditions: []` | The product owner must accept CR-F035-06 (the feed card, system entry, noted toggle and picker patterns) **before G4**, and no acceptance is recorded yet. Without it T004 stops with a G01 note, and the three web tasks that build those patterns cannot start (P21). That blocks the UI part of the MVP (US1) and of US3 and US4. | The G4 approver records the product owner's acceptance of CR-F035-06 in the G4 record, or sets it as a condition before implement starts T004. |
| G2 | Coverage gap | MEDIUM | `spec.md` FR-012 ("on the record's feed items"), FR-015 ("and on its feed items"), Story 2 sc. 7; `tasks.md` T049, T061 (build); T046, T058 (tests) | T049 and T061 build "Follow" and "Mention a colleague" on feed items, but no test task checks either control there. Story 2 sc. 7 makes the feed item the **only** way to follow an issue until F-022 exists. | Add to T046: follow an issue from its feed item and see it in the Following list. Add to T058: open the picker from a feed item. |
| C2 | Constitution (P6, P20): open decision | MEDIUM | `plan.md` Constitution Check P6, P20; `tasks.md` DEC-F035-05 row | The `activity` writer is built as option (a), written as the user. Today this is not a breach: P6 lists audit, access-log and outbox records as the ones that need a create-only service identity. If the security lead picks (b) or (c), the plan changes and T009, T018, T034, T037 and T038 change. | The security lead decides DEC-F035-05 before T009 starts. |
| U1 | Underspecification | LOW | `spec.md` FR-003 (issue changes); `plan.md` "Handed to other features"; `tasks.md` OI-F035-07 | No issue door exists (F-022 is not merged), so no F-035 code writes the issue change kinds of FR-003. They are proved only with seeded pack rows. This is documented, and the spec's Scope coverage marks it "Covered in part". | No change. The G4 approver should be aware; F-022 takes the hand-over. |
| G3 | Coverage gap | LOW | `spec.md` edge case "The author of a change has left"; `data-model.md` `actorName`; `tasks.md` T017, T035 | `actorName` is stored (T017), but no answer-key case or feed test shows an item whose author has since left. | Add a `FEED-1-*` case with a leaver author (the leaver `CHG-SIM-007` may be reused) to T021, and its check to T035. |
| G4 | Coverage gap | LOW | `spec.md` FR-017 ("The header's notifications control stays absent until its feature exists") | No test task checks that the notifications control stays absent. | Add the check to T036. |
| I2 | Inconsistency (internal) | LOW | `tasks.md` line 16 (DEC-F035-05 row) | The row says "T009, T018, T036 to T038 build option (a)". T036 is the browser feed test. The writer tasks are T017, T018, T034, T037 and T038. | Fix the reference at the next edit of `tasks.md` (G4 re-approval). |
| I3 | Terminology drift | LOW | `plan.md` Project structure (`tests/unit/feed-*.test.ts`); `tasks.md` T010 (`tests/unit/activity-feed-words.test.ts`) | Test file names differ between the plan and the tasks. This has no effect on execution. | None needed; the tasks win. |
| W1 | Waiver noted | LOW | `spec.md` SC-008, NFR-001; `tasks.md` T076, T082; WVR-PERF-01 | The 95% speed measure is deferred to the end-to-end pass, so SC-008 cannot be fully passed in F-035. This is documented and waived. | None. T082 records it as deferred, not passed. |

No duplicated requirements were found. No unresolved placeholder was found (`NEEDS CLARIFICATION`, `TODO`, `TKTK`, `???`: 0 hits, **Observed**). No vague adjective lacks a measure.

## Coverage summary

Requirements with at least one task: **45 of 45**. Every requirement also has at least one test task, and no requirement is without a task. The full test-task and build-task map is in `tasks.md` "Coverage"; this analysis cross-checked it against the task lines.

| Requirement | Has task? | Test tasks | Build tasks | Notes |
|---|---|---|---|---|
| FR-001 | Yes | T012, T035, T036 | T013, T014, T041, T043 | |
| FR-002 | Yes | T015, T035 | T016, T041 | |
| FR-003 | Yes | T017, T028, T034 | T018, T037, T038, T040 | Issue writers: F-022 (U1) |
| FR-004 | Yes | T010, T035, T036 | T011, T040, T042 | |
| FR-005 | Yes | T015, T035, T036 | T014, T041, T043 | |
| FR-006 | Yes | T045, T066, T067 | T047, T068, T069 | |
| FR-007 | Yes | T035, T036 | T041 | |
| FR-008 | Yes | T015, T026, T027, T050, T052, T053, T066 | T008, T016, T033, T039, T041, T055, T083 | |
| FR-009 | Yes | T017, T034, T035, T050 | T037, T038, T039, T055 | |
| FR-010 | Yes | T010, T017, T028, T034 | T011, T018, T038, T040, T055, T068, T083 | |
| FR-011 | Yes | T012, T051 | T014, T039, T041, T042 | |
| FR-012 | Yes | T005, T044, T045, T046 | T008, T047, T048, T049 | Follow on feed item untested (G2) |
| FR-013 | Yes | T044 | T016, T048 | |
| FR-014 | Yes | T044, T046 | T048, T049 | |
| FR-015 | Yes | T045, T057, T058 | T047, T059, T061 | Mention from feed item untested (G2) |
| FR-016 | Yes | T012, T057, T058 | T013, T060, T061 | |
| FR-017 | Yes | T054, T057 | T060, T080 | Notifications control absence untested (G4) |
| FR-018 | Yes | T057 | T060 | |
| FR-019 | Yes | T005, T012, T031, T062, T063 | T008, T032, T064 | |
| FR-020 | Yes | T005, T031, T052, T062, T063 | T008, T032, T064, T065 | |
| FR-021 | Yes | T036, T062, T063, T078 | T042, T065 | |
| FR-022 | Yes | T036, T053, T054, T078 | T042, T083 | |
| FR-023 | Yes | T007, T028, T030, T057 | T008, T033, T048, T060, T064, T079, T083 | Not-sent outcomes in access log (I1) |
| FR-024 | Yes | T053 | T056 | |
| FR-025 | Yes | T010, T029, T046, T058 | T011, T043, T049, T056, T061, T079 | |
| FR-026 | Yes | T001, T005, T006, T025, T026, T029, T077 | T003, T008, T009, T033, T048, T070, T075, T081, T084 | |
| FR-027 | Yes | T036, T073 | T004, T043, T049, T056, T061, T065, T069, T070, T074, T081 | Depends on G1 |
| FR-028 | Yes | T036 | T004, T042 | Depends on G1 |
| FR-029 | Yes | T019 | T021, T023, T084 | |
| FR-030 | Yes | T020 | T022 | |
| FR-031 | Yes | T019 | T002, T009, T023, T024 | |
| FR-032 | Yes | T019 | T021, T023, T024 | |
| NFR-001 | Yes | T076 | T003, T080, T082 | 95% measure waived (W1) |
| NFR-002 | Yes | T036, T058, T063, T067, T071 | T042, T072, T082 | |
| NFR-003 | Yes | T001, T019, T077 | T002, T024, T082 | |
| SC-001 | Yes | T035, T036, T066 | — | |
| SC-002 | Yes | T044 | — | |
| SC-003 | Yes | T057 | — | |
| SC-004 | Yes | T031, T062, T063, T078 | — | |
| SC-005 | Yes | T027, T028, T050, T051, T052, T055 | — | |
| SC-006 | Yes | T054, T078 | — | |
| SC-007 | Yes | T007, T030 | — | See I1 |
| SC-008 | Yes | T076 | — | Deferred measure (W1) |
| SC-009 | Yes | T019, T020, T024 | — | |
| SC-010 | Yes | T001, T006, T025, T029, T071, T073 | — | |

All 32 test-strategy rows (TS-01 to TS-32) are named by at least one task. **Observed**: each TS id was found in the task lines while reading `tasks.md` this session.

**Constitution alignment.** No MUST principle is violated by the spec, the plan or the tasks.
- P7 and P10: C1 is a planned test gap, not a breach at this stage. It becomes a P10 gap if T033 is built without a failing test.
- P6 and P20: C2 is an open decision.
- P21: depends on G1.
- P12: the speed measure is waived (WVR-PERF-01).
- P5: the contract is parsed in the first task (T001).

**Tasks against the plan.** No contradiction was found. The task order follows the plan's change requests (CR-F035-01 to -06), its store-call budgets (feed 45, tab 10, Following 7), its pack cases, its rollback, and the waivers WVR-PERF-01 and WVR-E2E-01.

**Unmapped tasks:** none. Every task carries at least one requirement or source ID.

## Metrics

- Total requirements: 45 (FR 32, NFR 3, SC 10)
- Total tasks: 84
- Coverage (requirements with at least one task): 100%
- Ambiguity count: 0
- Duplication count: 0
- High: 3 (C1, I1, G1). Medium: 2 (C2, G2). Low: 6 (U1, G3, G4, I2, I3, W1)

Critical Issues Count: 0

## Next actions

- No CRITICAL issue. G4 may be decided, but the three HIGH findings need a person first:
  - **G1**: record the product owner's acceptance of CR-F035-06 (DEC-F035-04), or make it a G4 condition.
  - **I1**: decide whether the F-006 access log meets FR-023 for not-sent mention outcomes, and record the decision for OI-F035-08.
  - **C1**: have the tasks edited by hand so that a test proves the kept-reply rule (repeat after lost access is refused and logged).
- MEDIUM and LOW: add the feed-item checks to T046 and T058 (G2), the leaver-author case (G3) and the notifications-control check (G4), and fix the T036 reference (I2). Any edit to `tasks.md` needs G4 re-approval.
- Suggested commands: edit `tasks.md` by hand, or run `/speckit-tasks` again for C1, G2, G3, G4 and I2. I1 can be closed by a written decision. Changing the plan instead needs `/speckit-plan` with a G3 change request.

Remediation edits for the top issues can be drafted on request. None will be applied without approval.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/035-activity-feed-and-light/spec.md` | G2-approved | `eb18ffd30520` |
| `specs/035-activity-feed-and-light/plan.md` | G3-approved | `8c4c8ceff595` |
| `specs/035-activity-feed-and-light/tasks.md` | awaiting G4 | `ecdf65198eae` |
| `specs/035-activity-feed-and-light/data-model.md` | G3-approved | `edfa4734d135` |
| `specs/035-activity-feed-and-light/test-strategy.md` | on this branch | `7e2a9c9f4a8d` |
| `specs/035-activity-feed-and-light/checklists/open-items.md` | on this branch | not computed |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/approvals/035-activity-feed-and-light/G3.yaml` | 2026-12-10 | `4c5299322420` |
| `prompts/analyze-report.md` | Unversioned | not computed |
