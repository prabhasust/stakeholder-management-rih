# tasks gate feedback #1

F-025 tasks gate (G4) returned by the coordinator under DLG-001: the five blocking findings are G3 conditions that tasks.md dropped. Add each as a named step with a failing test first, then re-run analyze (expected: zero critical).

Blocking:
1. T027 or T032 (TS-02 / TS-26): 401 for no token, a bad token, and a role claimed in a header or body (threat T-14); 413 on recordAssessment; the backend's own 429 with Retry-After.
2. T001: AttentionReason becomes oneOf per kind (status needs relationshipStatus; no-contact needs days), with a failing contract test first.
3. T042 / T044 (TS-10): the same Idempotency-Key with a different body: cite F-006's kept-reply rule if it covers it, else answer 409; test the different-body case.
4. T031 / T037 (TS-06): a door -> logged field names -> count basis table for the priority list, map, heat map, needs-attention reason and list chip; TS-06 asserts each.
5. T090 (TS-33) and T079: Home with the needs-attention row in the quick loads and the store-call budgets; state and test whether a Home load writes one access-log entry.

Also fix (worth fixing):
- T075 -> T076 in the decisions table and T004 (the web heat-map task waits for CR-F025-06). G3 accepted CR-F025-06 for build, so OI-F025-04 is closed; T004's condition is the G3 record.
- DEC-F025-10: T020 measures it, not T019.
- Qualify other features' ids (F-006 FR-029, F-051 FR-041 and FR-055) and spell BI-17, BRU-10, BRU-14 as the spec does.
- Archived stakeholder leaves the list, map, heat map and needs-attention list: assert it in T061, T062, T072 and T078.
- Heat-map cell overflow (first page plus link to the filtered list): test it in T072, with a pack case in T023 if needed.
- FR-026: T022 checks the answer key records each item's backend and the expected result of each connector test that uses it.
- T055: name CR-F025-03 as the decision record for editing the two F-014 tests.
- T022: say whether it may change relationship-answer-key.schema.json; if yes, add it to reviewer note 2.
- T027: "expected to fail until T083" aligned with the closing run T084.
- NFR-002 reading level (Year 8): add a check to T012 or T088.
- T094: add threat-model.md (pointer to the F-005 mock-token control).
