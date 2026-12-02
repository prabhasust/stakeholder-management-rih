# Traceability: F-005 (stage: implement)

Written from the output of `python3 governance/scripts/check_traceability.py --feature 005 --stage implement`, run on 2026-12-03 (**Observed**). The "Tests" column is the number of test files and titles that cite the ID, as the script counts them.

Result: **TRACEABILITY PASSED**. Requirements without tasks: none. Tasks without trace IDs: none. IDs in tasks not in spec: none. Requirements without tests: none.

Items this feature leaves to other features (NFR-DAT-05, NFR-PRV-05, SIM-CON-09, NFR-INT-12 and others) are tested only by `tests/unit/records-handoff-notes.test.ts`, which checks that `implementation-notes.md` names an owner for each. They are not built here.

| ID | Tasks | Tests |
|---|---|---|
| BRU-001 | T059 | 1 |
| BRU-009 | T062 | 1 |
| BRU-010 | T046 | 1 |
| BRU-013 | T059 | 1 |
| FR-001 | T040, T042, T052, T054, T056, T089, T097, T098 | 17 |
| FR-002 | T021, T032, T040, T043, T044, T045, T052, T053, T054 | 39 |
| FR-003 | T040, T046, T053, T055, T054, T094, T095 | 17 |
| FR-004 | T005, T009, T040, T042, T051, T053, T054 | 30 |
| FR-005 | T005, T009, T071, T072, T073, T075, T076, T077, T093 | 38 |
| FR-006 | T002, T072, T084, T092 | 20 |
| FR-007 | T003, T008, T015, T045, T052, T091 | 26 |
| FR-008 | T041, T050, T084 | 26 |
| FR-009 | T071, T074, T075, T077, T079, T085 | 21 |
| FR-010 | T078, T082 | 15 |
| FR-011 | T001, T078, T079, T082, T088 | 16 |
| FR-012 | T006, T010, T056, T080, T083 | 15 |
| FR-013 | T004, T007, T011, T012, T013, T014 | 19 |
| FR-014 | T012, T014, T027, T043, T057, T058, T065, T069, T094, T095 | 21 |
| FR-015 | T007, T011, T059 | 22 |
| FR-016 | T060, T066 | 20 |
| FR-017 | T060, T066 | 23 |
| FR-018 | T012, T060 | 14 |
| FR-019 | T061, T067 | 13 |
| FR-020 | T011, T026, T061 | 9 |
| FR-021 | T012, T061, T067 | 6 |
| FR-022 | T061, T067, T095 | 12 |
| FR-023 | T007, T011, T059, T066 | 16 |
| FR-024 | T007, T011, T012, T013, T014, T033, T041, T047, T050, T063, T068 | 17 |
| FR-025 | T062, T066 | 6 |
| FR-026 | T062, T066 | 9 |
| FR-027 | T026, T062, T067 | 4 |
| FR-028 | T021, T031, T046, T055 | 6 |
| FR-029 | T020, T021, T023, T033, T042, T047, T063, T068, T089 | 10 |
| FR-030 | T021, T031, T032, T034, T035 | 5 |
| FR-031 | T023, T036, T070, T092 | 8 |
| FR-032 | T036, T064, T065, T066, T070 | 9 |
| FR-033 | T006, T010, T019, T022, T025, T035, T036, T093, T096 | 14 |
| FR-034 | T006, T010, T021, T031, T035 | 8 |
| FR-035 | T001, T024, T089 | 5 |
| FR-036 | T016, T026, T028 | 5 |
| FR-037 | T006, T010, T016, T019, T029, T030 | 5 |
| FR-038 | T017, T020, T027 | 2 |
| FR-039 | T018, T029 | 1 |
| FR-040 | T037, T038, T039 | 2 |
| FR-041 | T017, T027, T095 | 1 |
| FR-042 | T016, T029, T095 | 1 |
| FR-043 | T005, T009, T048, T051, T055, T054, T076, T094, T097, T098 | 2 |
| FS-ACC-03 | T033, T047, T057, T058 | 5 |
| FS-ACC-04 | T033, T047, T057, T058 | 4 |
| FS-ACC-05 | T033, T047 | 1 |
| FS-ADM-02 | T062 | 1 |
| FS-DM-01 | T060 | 1 |
| FS-DM-02 | T060 | 1 |
| FS-DM-03 | T060 | 1 |
| FS-DM-04 | T060 | 1 |
| FS-DM-05 | T061 | 1 |
| FS-DM-06 | T061 | 1 |
| FS-DM-07 | T059 | 1 |
| FS-DM-08 | T061 | 1 |
| FS-DM-09 | T061 | 1 |
| FS-REG-01 | T046, T095 | 2 |
| FS-REG-03 | T059 | 1 |
| NFR-001 | T049, T090 | 11 |
| NFR-002 | T022, T035, T052, T090 | 15 |
| NFR-003 | T002, T081, T086, T090 | 7 |
| NFR-004 | T003, T025, T087, T090, T096 | 5 |
| NFR-AI-11 | T028 | 1 |
| NFR-AI-12 | T028 | 1 |
| NFR-ARC-02 | T078, T088 | 2 |
| NFR-CAP-03 | T061, T090 | 1 |
| NFR-DAT-01 | T046, T090 | 1 |
| NFR-DAT-02 | T046, T090 | 1 |
| NFR-DAT-05 | T095 | 1 |
| NFR-DAT-06 | T062, T090 | 1 |
| NFR-DAT-10 | T032, T044, T095 | 2 |
| NFR-INT-03 | T048, T071, T072, T073, T076, T090 | 6 |
| NFR-INT-05 | T078, T090 | 5 |
| NFR-INT-08 | T078, T079, T088, T090 | 7 |
| NFR-INT-09 | T087 | 3 |
| NFR-INT-10 | T024, T090 | 14 |
| NFR-INT-11 | T049, T081, T085, T090 | 7 |
| NFR-INT-12 | T095 | 3 |
| NFR-PERF-03 | T049 | 1 |
| NFR-PERF-09 | T049 | 1 |
| NFR-PERF-10 | T002, T081, T086 | 3 |
| NFR-PRV-02 | T059, T090 | 1 |
| NFR-PRV-04 | T047, T063, T090 | 2 |
| NFR-PRV-05 | T095 | 1 |
| NFR-RF-01 | T033, T047, T090 | 2 |
| NFR-SEC-D01 | T022, T052, T078, T089 | 6 |
| NFR-SEC-D03 | T057, T058, T065, T069, T090 | 4 |
| NFR-SEC-D07 | T090 | 6 |
| SIM-CON-01 | T043 | 3 |
| SIM-CON-02 | T084 | 2 |
| SIM-CON-03 | T008, T015, T045, T091 | 4 |
| SIM-CON-04 | T048, T072, T074 | 6 |
| SIM-CON-05 | T071, T073, T077 | 4 |
| SIM-CON-06 | T042 | 5 |
| SIM-CON-07 | T041, T050 | 4 |
| SIM-CON-08 | T084, T085 | 3 |
| SIM-CON-09 | T095 | 3 |
| SIM-CON-10 | T024 | 4 |
| SIM-DAT-06 | T020 | 3 |
| SIM-DAT-09 | T016 | 4 |
| SIM-DAT-10 | T018 | 3 |
| SIM-M365-01 | T032 | 4 |
| SIM-M365-02 | T034, T071 | 4 |
| SIM-M365-03 | T034, T044 | 1 |
| SIM-M365-04 | T022, T035 | 4 |
| SIM-M365-05 | T023 | 2 |
| SIM-M365-06 | T085 | 1 |
| SIM-MCK-01 | T008 | 6 |
| SIM-MCK-02 | T095 | 5 |
| SIM-MCK-03 | T078 | 3 |
| SIM-MCK-04 | T035 | 4 |
| SIM-MCK-05 | T034, T071, T074 | 6 |
| SIM-MCK-06 | T006 | 7 |
| SIM-MCK-07 | T021 | 3 |
| SIM-MCK-08 | T078, T082 | 5 |
| SIM-MCK-09 | T085 | 4 |
| SIM-MCK-10 | T079 | 5 |
| SIM-MCK-11 | T078 | 2 |
| SIM-MCK-12 | T080, T083 | 10 |
| SIM-MCK-13 | T021 | 5 |
| SIM-MCK-14 | T019, T025, T036, T093 | 5 |
| SIM-MCK-15 | T021, T031 | 6 |
| SIM-MCK-16 | T035 | 5 |
| SIM-MCK-17 | T023, T036 | 3 |
| SIM-MCK-18 | T022, T024 | 9 |
| SYN-CHK-08 | T017, T095 | 3 |
| SYN-GEN-01 | T028 | 2 |
| SYN-GEN-07 | T028 | 2 |
| SYN-KEY-04 | T038, T039 | 4 |
| SYN-KEY-06 | T037, T039 | 4 |
| SYN-PRN-09 | T018, T029 | 2 |
| SYN-SAF-10 | T016 | 5 |
| SYN-SAF-11 | T016 | 1 |
| SYN-SEED-01 | T016, T029 | 5 |
| SYN-SEED-02 | T016, T029 | 4 |
| SYN-SEED-03 | T006, T010, T019 | 4 |
| SYN-SEED-04 | T006, T010, T019, T029, T030 | 6 |
| SYN-SEED-05 | T016, T029 | 2 |
| SYN-SEED-06 | T095 | 2 |
| SYN-TIM-01 | T006, T010 | 4 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/scripts/check_traceability.py` | as in this checkout | not computed |
| `specs/005-record-store-connector-and/tasks.md` | as ticked in this run | not computed |
| `specs/005-record-store-connector-and/spec.md` | G2-approved, changed by plan gate feedback #1 | `00f0192541f6` |
