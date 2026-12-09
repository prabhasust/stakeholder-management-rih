# Independent review: tasks gate

Pass: 1. Reviewed against E05 and `prompts/author-self-check.md` (Tasks and analyze). G3 gate check run before this gate: **Observed** GATE CHECK PASSED. I relied on that record. I did not run the G4 check. I re-read `G3.yaml`, `tasks.md` and the contract lines the analysis cites, and each finding below holds against them.

Blocking findings: 5

## Blocking
All five are conditions G3 set for the tasks. `G3.yaml` notes say "Carry into tasks (the review's worth-fixing items, all required)". Approving `tasks.md` as it stands would drop required controls.

- `tasks.md` T027 and T032 (TS-02, TS-26), `G3.yaml` item 1: no task asserts 401 for no token, a bad token, or a role claimed in a header or body. None asserts 413 on `recordAssessment` or the backend's own 429 with `Retry-After`. T027 only checks that each operation answers. T032 covers store faults only. Threat T-14 (spoofing) has no test. Fix: add these assertions to T027 or T032, or add a failing-test task, with pass and fail wording. Cite BE-08, BE-09 and T-14.
- `tasks.md` T001, `contracts/relationship-bff.openapi.yaml` lines 759-766, `G3.yaml` item 2: `AttentionReason` has `required: [kind]` only. A `status` reason with no `relationshipStatus`, or a `no-contact` reason with no `days`, validates. No task fixes it and no task tests it. Fix: extend T001 with a named step that makes it `oneOf` per kind, plus a failing contract test for a reason with no payload. Note the contract change so the STALE G3 file is expected.
- `tasks.md` T042 and T044 (TS-10), `G3.yaml` item 7: only a same-body retry is tested. The assessment id is a UUID v5 of stakeholder, caller and key, so a different body under the same `Idempotency-Key` would silently get the first assessment back. Fix: state the behaviour in T044 (cite F-006's kept-reply rule, or answer 409) and add the different-body case to T042.
- `tasks.md` T031 and T037 (TS-06), `G3.yaml` item 3: T031 asserts only that `fieldNames` and `recordCount` equal what was returned. The priority list, map, heat map, needs-attention reason and list chip return positions, points and counts, not the fields they read. No task defines which field names and count each of those doors logs. Fix: define a door → logged field names → count basis table (in `implementation-notes.md` or the contract) and have T031 assert it for each derived door.
- `tasks.md` T090 (TS-33), T079, `G3.yaml` item 4: Home with the needs-attention row is not in T090's quick loads or the store-call budgets. No task says whether a Home load writes one access-log entry. Fix: add Home to T090 and its budget. Add the access-log expectation for a Home load to T031 or T079.

The analysis report rates C4 and C5 as HIGH and counts 3 critical. `G3.yaml` makes both required, so they block. `analysis.md` is itself headed **Blocked** and tells the person not to run implement. Re-run analyze after the fixes. The expected result is zero critical findings.

## Worth fixing
- `tasks.md` decisions table (OI-F025-04) and T004 say T069, T070 and **T075** wait for CR-F025-06. T075 is the backend `getHeatMap` door. The web task is T076, which already carries "Needs T004". Change T075 to T076 in both places.
- `tasks.md` decisions table (DEC-F025-10) says "T019 measures it". T019 builds `assessment-rules.ts`. The measuring task is T020.
- OI-F025-04 versus `G3.yaml`: G3 records CR-F025-06 as accepted for build. T004 still needs "the G4 record" to show acceptance. The G4 approver should say whether G3's acceptance closes OI-F025-04. Otherwise T004 has no clear condition.
- T028, T079, T082: IDs from other features carry no qualifier. FR-029 is F-006's. FR-041 and FR-055 are F-051's. `BI-017`, `BRU-010` and `BRU-014` are written differently from the spec (`BI-17`, `BRU-10`, `BRU-14`). The trace matrix overstates F-025's IDs.
- Spec edge case "archived stakeholder leaves the list, map, heat map and needs-attention list": only T061 asserts it. Add it to T062, T072 and T078.
- Heat-map cell overflow (first page plus link to the filtered list) has no test. T060 and T062 cover map points only. Add it to T072, and a pack case in T023 if needed.
- FR-026: the answer key must record the backend each item is seeded into and the expected result of each connector test that uses it. The "Answer-key minimum" table and T022 do not check this.
- T055 edits two existing F-014 tests. The edit is covered by CR-F025-03 and replaces the old assertion with a stronger one, so it is not a weakening. Name CR-F025-03 in the task as the decision record for E05 check 2.
- T022 lists a G3-approved contract (`relationship-answer-key.schema.json`) among its files. Say whether it may change it. If it may, add it to reviewer note 2.
- T027 says "expected to fail until T083", but T084 is the closing run. T083 builds the page. Align the reference.
- NFR-002 reading level (Year 8) has no check. Add it to T012 or T088, or list it as review-only at G5.
- Threat-model pointer to the F-005 control that mock tokens work only on mocks (`G3.yaml` item 8, advisory) has no task. Add `threat-model.md` to T094.

## Checked and found sound
- Every requirement key FR-001 to FR-028, NFR-001 to NFR-003 and SC-001 to SC-010 has a test task and a build task. **Observed**: traceability passed per the analysis, and I compared the Coverage table with the task list. The out-of-scope IDs name their carrying feature (T093).
- Test-first order: each behaviour task has a "Failing test" task before it. T001 comes first (P5), T020 runs before every generator task, and T022 must be shown failing on an emptied key part.
- Tests assert what a caller observes. They take expected values from the answer key and count expectations, failing at 0. Doors go through `startSystem()`. No hand-written fixture is used.
- Access rules (E05 check 4): grants and refusals are both covered (T005, T028-T030, T039, T040, T056, T057, T072). Refusals are checked byte-identical, with 404 for hidden and missing.
- Fault types (E05 check 5): all five fault modes are covered for the store (T006) and for every door (T032). The sandbox-mode runs are listed for a person (T089, E05 check 7).
- Synthetic data only. No task writes under `governance/`, `.github/`, `prompts/` or `AGENTS.md`, and no CI workflow is needed. Commands are stated. The WVR-E2E-01 and WVR-PERF-01 handling is stated (full suites once in the G5 round; the 95% measure recorded as deferred, not passed).
- T020's "exactly 4" with a stop note for DEC-F025-10 is consistent with G2 note 1 and G3 item 5. I raise no finding.

## Assumed defaults for the approver
| Item | Default |
|---|---|
| OI-F025-01 (Q2, Q3 / D12) | Restrictive interims: no score is shown, and opinion views are for column-profile holders only. |
| OI-F025-02, -03 | A person runs the sandbox hand-off (T089). Nothing is recorded as confirmed. |
| DEC-F025-11 | Pack version is the next free minor version. |
