Blocked

# Specification Analysis Report — F-025 Priority, relationship status and heat map

Stage: analyze (role B07). Read-only for `spec.md`, `plan.md` and `tasks.md`; none was changed. Protocol: `prompts/analyze-report.md`.
Date: 2026-12-09.

**Observed in this session:**
- `check_gate.py --feature 025 --gate G3`: GATE CHECK PASSED.
- `check_traceability.py --feature 025 --stage tasks`: TRACEABILITY PASSED.
- Artifact hashes: `spec.md` `917e7f28ce77`, `plan.md` `e983596a04c1` (both equal G3), `tasks.md` `b80584d6fa36`.

CRITICAL means one of three things: a constitution breach, a requirement with no task, or tasks that contradict the plan. That includes the conditions the G3 approval set for the tasks.

## Findings

| ID | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|
| C1 | CRITICAL | `governance/approvals/.../G3.yaml` notes "Carry into tasks … all required" item 1; `reviews/plan-review.md` worth-fixing 1; tasks T027, T032 | G3 requires tests for: 401 with no token, a bad token, or a role claimed in a header or body; 413 on `recordAssessment`; and the backend's own 429 with `Retry-After`. No task asserts any of them. T027 (TS-02) checks only that each operation answers. T032 (TS-26) tests store faults, not the backend's own limits. T001 only checks that the contract *lists* 401 and 429. Threat T-14 (spoofing) has no test. | Add these assertions to T027 or T032 (or a new failing-test task), with pass and fail wording. Cite BE-08, BE-09 and T-14. |
| C2 | CRITICAL | G3 carry-in item 2; `contracts/relationship-bff.openapi.yaml:759-766` (**Observed**); T001 | `AttentionReason` is still a flat object with `required: [kind]` only. A `status` reason without `relationshipStatus`, or a `no-contact` reason without `days`, validates. No task makes it a `oneOf` (or `if/then`), and no task adds the contract test G3 asked for. | Extend T001: make the contract defect fix a named step (`oneOf` per kind), and add a failing contract test for a reason with no payload. Note the contract change, so the STALE G3 file is expected. |
| C3 | CRITICAL | G3 carry-in item 7; T042 (TS-10); T044 | G3 requires a stated behaviour and a TS-10 test for the same `Idempotency-Key` with a different body. The behaviour is either F-006's kept-reply rule, cited, or a 409. T042 tests only a same-body retry, a restart and an ended ownership. The UUID v5 id comes from stakeholder, caller and key, so a different second assessment would silently be answered with the first. | Add the case to T042 and the behaviour to T044. Cite the F-006 rule or answer 409. |
| C4 | HIGH | G3 carry-in item 3; T031 (TS-06) | G3 asks for a table of door → logged field names → count basis for the derived views (priority list, map, heat map, needs-attention status reason, list chip), and for TS-06 to assert it. T031 asserts only that `fieldNames` and `recordCount` "equal what was returned". The derived views return positions and points, not the fields they read, so that rule is undefined for them. | Have T031 (or T037) define the table in `implementation-notes.md` or the contract and assert it for each derived door. |
| C5 | HIGH | G3 carry-in item 4; T090 (TS-33); `nfr-verification-plan.md` budgets | G3 asks for Home, with the needs-attention row, in TS-33 and in the store-call budget list, plus a statement on whether a Home load writes one access-log entry. T090 times the list, map, heat map, needs-attention list and a person page, but not Home. No task states the access-log behaviour of a Home load. | Add Home to T090's quick loads and budgets. Add the access-log expectation for a Home load to T031 or T079. |
| I1 | HIGH | tasks.md "Base, decisions and open items" row OI-F025-04; T004; vs "Dependencies and order", T076 | The decisions table and T004 say T069, T070 and **T075** wait for CR-F025-06. T075 is the backend `getHeatMap` door. The heat-map *web* task is **T076**, which "Dependencies" and T076 itself gate correctly. If T004 stops, an implementer following T004 would hold a backend task and could start the heat-map grid with no approved pattern. | Change T075 to T076 in the decisions table and in T004. |
| I2 | MEDIUM | tasks.md decisions table row DEC-F025-10 | Says "T019 measures it before any generator work". T019 builds `assessment-rules.ts`. The measuring task is T020 (TS-36). | Change T019 to T020. |
| I3 | MEDIUM | T028 (`FR-029`), T079 and T082 (`FR-041`, `FR-055`), T029 (`BI-017`), T040, T043, T046 (`BRU-010`, `BRU-014`) | Some trace IDs belong to other features but carry no qualifier: FR-029 is F-006's, and FR-041 and FR-055 are F-051's. The traceability output lists them as F-025 requirements (**Observed**). Some IDs are also written differently from the spec: `BI-017` against `BI-17`, and `BRU-010`/`BRU-014` against `BRU-10`/`BRU-14`. The trace matrix overstates F-025's IDs and could mislead the G5 reviewer. | Qualify foreign IDs (`F-006 FR-029`, `F-051 FR-041`), and write baseline IDs exactly as the spec does. |
| I4 | MEDIUM | `G3.yaml` notes ("CR-F025-06 … accepted under the owner's screen rules"); `checklists/open-items.md:24`; tasks T004; `G4-pack.md` §5 | G3 records CR-F025-06 as accepted for build. The open items, T004 and the G4 pack still treat OI-F025-04 as open, and T004 requires "the G4 record" to show acceptance. The two sources disagree about whether the decision has already been made. | The G4 approver states in the G4 record whether G3's acceptance closes OI-F025-04, so that T004 has an unambiguous condition. |
| U1 | MEDIUM | spec Edge Cases ("A stakeholder is archived. It leaves the list, map, heat map and needs-attention list"); T061, T062, T072, T078 | Only T061 (priority list) asserts archived stakeholders are absent. The map, heat-map and needs-attention tests do not. | Add an archived-stakeholder assertion to T062, T072 and T078, from an answer-key case. |
| U2 | MEDIUM | spec Edge Cases ("A heat-map cell or a map point holds more … shows the first page and links to the list filtered"); T060, T062, T072 | Overflow is tested for map points (20 members). It is not tested for heat-map cells, whose paging and link to the filtered list have no task. | Add the heat-map cell overflow case to T072 (and a pack case to T023 if needed). |
| U3 | MEDIUM | spec FR-026 last bullet; tasks "Answer-key minimum"; T022, T024 | FR-026 requires the key to record the backend each item is seeded into (SYS-006), and the expected result of each connector test that uses it. Neither the answer-key minimum table nor T022 checks this part. | Add the part to the minimum table and to T022's check. |
| N1 | MEDIUM | spec SC-007, NFR-001, Story 3 sc. 8; T090, T095 | The 95% within 3 s measure is deferred to the end-to-end pass under WVR-PERF-01 (approved). SC-007 is therefore not verified in this feature. The deferral is documented, so this is not a gap in the tasks, but SC-007 stays open at G5. | No task change. Carry SC-007 as "deferred, not passed" into the G5 pack, as T095 states. |
| N2 | MEDIUM | spec NFR-002 ("plain English at about a Year 8 reading level"); T012, T085 | No task checks reading level. T012 checks only that each message says what happened and what to do next. | Add a reading-level check of the UI-06 messages to T012 or T088, or record it as a review-only item for G5. |
| C6 | LOW | G3 carry-in item 8 (advisory); T094, T096 | No task adds the pointer to the F-005 control (mock tokens work only on mocks; no mock is deployed to a client) to `threat-model.md`. | Add `threat-model.md` to T094's documents, or cover it in T096. |
| T1 | LOW | spec FR-013 bullet "The map MUST offer the role filter …" | This bullet sits under **Heat map** but says "the map". The plan (G2 note 3) reads it as the heat map. | Fix the wording at the next spec revision. No build impact. |
| T2 | LOW | spec FR-025 item 3 ("at least one … at least three"); T020 ("exactly 4") | The tasks narrow "at least" to exactly SYN 9.4's 4, following G2 note 1 and G3 carry-in 5. This is consistent with the approvals but differs from the spec text. | No change. The approver should be aware that T020 can stop the build (DEC-F025-10). |
| T3 | LOW | T022 files list (`contracts/relationship-answer-key.schema.json`) | T022 names a G3-approved contract among the files it touches. Reviewer note 2 expects STALE only for T001's fixes. | Say whether T022 may change the schema. If it may, add it to reviewer note 2. |

## Coverage summary

All 41 requirement keys have at least one test task and one build task. The trace map is in the "Coverage" table of `tasks.md`, checked against the spec in this session.

| Requirement key | Has task? | Task IDs (test → build) | Notes |
|---|---|---|---|
| FR-001 | Yes | T005, T018, T039 → T008, T019, T044, T046 | |
| FR-002 | Yes | T018, T041 → T019, T044 | |
| FR-003 | Yes | T005, T006, T018, T039 → T008, T019, T044 | |
| FR-004 | Yes | T005, T006, T040 → T008, T009, T045 | |
| FR-005 | Yes | T043, T050 → T046 | |
| FR-006 | Yes | T016, T018, T042, T047 → T017, T019, T036, T044, T051 | C3 |
| FR-007 | Yes | T030, T033, T056 → T035, T036, T051, T057, T058 | |
| FR-008 | Yes | T031, T034 → T037, T051, T057, T096 | C4, C5 |
| FR-009 | Yes | T059, T061 → T065, T067 | |
| FR-010 | Yes | T010, T014, T063 → T011, T015, T068 | |
| FR-011 | Yes | T059, T061, T064 → T065, T067, T069 | |
| FR-012 | Yes | T060, T062, T064 → T038, T066, T067, T070 | U1 |
| FR-013 | Yes | T049, T071, T072, T073 → T074, T075, T076 | U1, U2, I1 |
| FR-014 | Yes | T010, T014, T077, T078 → T011, T015, T080, T081 | U1 |
| FR-015 | Yes | T030, T078 → T081, T083 | C2 |
| FR-016 | Yes | T079 → T082, T083 | C5 |
| FR-017 | Yes | T033, T047, T050 → T036, T051, T054, T055 | |
| FR-018 | Yes | T030, T033, T048, T050 → T036, T052, T055 | |
| FR-019 | Yes | T028, T029, T033, T056, T072 → T008, T035, T037, T057, T067, T075, T081, T096 | C1 |
| FR-020 | Yes | T034, T049, T061, T064 → T053, T054, T058, T069, T070, T076 | |
| FR-021 | Yes | T007, T010, T063 → T011, T068, T092 | |
| FR-022 | Yes | T012, T032, T043 → T013, T046, T058 | N2 |
| FR-023 | Yes | T001, T006, T027, T032 → T003, T009, T037, T084, T089, T091, T092, T094 | C1, C2 |
| FR-024 | Yes | T049, T087 → T004, T038, T053, T054, T069, T070, T076, T083, T088, T094 | I4 |
| FR-025 | Yes | T020, T021 → T023, T025, T026, T097 | T2 |
| FR-026 | Yes | T022 → T024 | U3 |
| FR-027 | Yes | T021, T022 → T002, T024, T026 | |
| FR-028 | Yes | T021 → T023, T025, T026 | |
| NFR-001 | Yes | T090 → T003, T035, T095 | N1, C5 |
| NFR-002 | Yes | T064, T073, T085 → T054, T069, T070, T076, T086, T095 | N2 |
| NFR-003 | Yes | T021, T091 → T001, T002, T026, T095 | |
| SC-001 | Yes | T005, T012, T018, T039–T042 | |
| SC-002 | Yes | T014, T059–T064 | |
| SC-003 | Yes | T071, T072 | |
| SC-004 | Yes | T077–T079 | |
| SC-005 | Yes | T016, T047, T050 | |
| SC-006 | Yes | T028–T031, T056 | |
| SC-007 | Yes (in part) | T090 | 95% measure deferred (WVR-PERF-01), N1 |
| SC-008 | Yes | T020–T022 | |
| SC-009 | Yes | T001, T027, T084 | |
| SC-010 | Yes | T049, T085, T087, T088 | |

**Requirements without tasks**: none. The spec places NFR-PERF-01, NFR-PRV-01, NFR-PRV-05, FS-R2-09, FS-R2-11 and FS-RPT-01 out of scope, and T093 names the feature that carries each.

**Unmapped tasks**: none. Every task carries at least one trace ID (**Observed**, traceability script).

## Constitution alignment

No breach of a MUST principle was found in `spec.md`, `plan.md` or `tasks.md`.
- P5: T001 comes first.
- P10: every behaviour task has a failing-test task first; answer-key counts must be above 0; doors are reached through `startSystem`.
- P7: T042 re-decides access before a kept reply.
- P21: T087 and T088 take the pictures and do the comparison.

C1 to C3 were rated CRITICAL because they broke the G3 approval's required conditions ("tasks contradict the plan"), not because they breach the constitution.

## Resolution after tasks feedback #1

`tasks.md` was amended in place (`review/tasks-feedback-1.md`). Each finding now has a task that carries it:

| Finding | Where it is now |
|---|---|
| C1 | T027 sub-bullet (401 for no token, bad token, claimed role in header or body, T-14; 413; backend 429 with `Retry-After`), file `tests/system/relationship-request-limits.test.ts`; T084 runs it |
| C2 | T001 (a): `AttentionReason` `oneOf` per kind, failing contract test first |
| C3 | T001 (b), T042, T044: same key, different body gives 409 (F-006 BE-13 covers only a repeat of the same request) |
| C4 | T031: door → logged field names → count basis table, asserted per derived door |
| C5 | T090 (Home in quick loads and budgets); T079 and `relationship-home-log.test.ts` (Home load log behaviour) |
| I1, I2, I4 | decisions table, T004, reviewer note 1, "Dependencies": T076; T020; OI-F025-04 closed by G3 |
| I3 | foreign and baseline ids qualified and respelled |
| U1, U2 | `ASM-ARCHIVED` in T061, T062, T072, T078; `ASM-HEAT-OVERFLOW` in T023 and T072 |
| U3 | T022 and the answer-key minimum table |
| N2 | T012 (Year 8 reading-level check) |
| C6 | T094 names `threat-model.md` |
| T3 | T022 and reviewer note 2 |

## Metrics

- Total Requirements: 41 (FR 28, NFR 3, SC 10)
- Total Tasks: 97
- Coverage % (requirements with >= 1 task): 100%
- Ambiguity Count: 2 (I3, T1)
- Duplication Count: 0
- Findings: 18 raised (3 critical, 3 high, 8 medium, 4 low); all addressed in `tasks.md` as in "Resolution" above. N1, T1 and T2 need no task change.

Critical Issues Count: 0 (was 3 before feedback #1; to be confirmed by a re-run of `/speckit-analyze`, not run in this session)

## Next actions

1. Re-run `/speckit-analyze`. Expected: Critical Issues Count 0.
2. The G4 approver reviews the amended `tasks.md`. T001 now makes two named contract fixes, so G3 will show STALE for the contract file, which `AGENTS.md` allows.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/025-priority-relationship-status-and/spec.md` | G2-approved | `917e7f28ce77` |
| `specs/025-priority-relationship-status-and/plan.md` | G3-approved | `e983596a04c1` |
| `specs/025-priority-relationship-status-and/tasks.md` | draft for G4 | `b80584d6fa36` |
| `specs/025-priority-relationship-status-and/contracts/relationship-bff.openapi.yaml` | G3-approved | `d431679f0e6a` (per G4 pack; lines 755-774 read) |
| `specs/025-priority-relationship-status-and/test-strategy.md` | on branch | `3d79d5e288ab` (per G4 pack) |
| `specs/025-priority-relationship-status-and/reviews/plan-review.md` | pass 1 | not computed |
| `specs/025-priority-relationship-status-and/checklists/open-items.md` | on branch | not computed |
| `governance/approvals/025-priority-relationship-status-and/G3.yaml` | 2026-12-09 | `cbb69ee7e7cc` (per tasks.md) |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` (per plan) |
| `prompts/analyze-report.md` | Unversioned | not computed |
