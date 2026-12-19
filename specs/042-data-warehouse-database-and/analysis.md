# Specification Analysis Report — F-042 Data warehouse, database and reporting tool connectors

**Needs input** — 0 Critical findings after tasks feedback 1 (see "Critical Issues Count" below, the one place it is stated). Two things need a person before G4: re-approve G3 (the plan carries a change request) and run the Spectral contract lint (G1). Stage: analyze, revised 2026-12-18 after `review/tasks-feedback-1.md`. Analyst role: B07.

Artifacts analysed (SHA-256, first 12): `spec.md` `676f9f6fcbe9`, `plan.md` `f49ea07758b9` (G3 change request), `tasks.md` `51407e753dd9` (39 tasks), `test-strategy.md` `9f5ff6253a76`, `.specify/memory/constitution.md` **1.6.0** `b181f3125d7d`.
Gate check: **not run** in this revision. The earlier `PASSED` was for the plan before the change request; G3 is stale until a person re-approves it.

**Status of each finding after feedback 1** (the table below keeps the original wording, as found):

| ID | Status | Where it is fixed |
|---|---|---|
| D1 | Resolved | `tasks.md` L7 P10 rule, T039 (shared helper `tests/helpers/answer-key-cases.ts`, built before T007; tasks feedback 2 added T007, T011, T013, T015, T033 to the users), T009, T017, T019, T021, T023, T025, T027, T031; plan Constitution Check re-run against 1.6.0 (P10 row, new P21 row) |
| D2 | Resolved | `own-G` commitment and eight-class item seeded through the generator (T008) with answer-key entries (T010); T009 exemption removed; T019, T027, T031 read them; `test-strategy.md` T-KEY-02, T-EXP-02, T-RP-09, T-DCF-01; data-model §8 |
| C1 | Resolved | New rules are R17 (SYS-025), R18 (SYS-016), R19 (SYS-026); R1 to R16 untouched; plan, data-model, research, ADR-F042-04, T001, T007, T008 |
| I1 | Resolved | T035 moved early (after T002); the "Proposal for G4" label removed; plan DEC-F042-01 unchanged |
| I2 | Resolved | Ports 3455, 3456, 3457 (DEC-F042-09; **Observed** 3443 to 3454 taken); plan, research, contracts, specifications, quickstart, T001, T012, T014, T016, T031 and its T-DIR-01 mutation string |
| I3 | Resolved | "Observed 2.31.0, giving 2.32.0" in T001, T035, plan, research |
| U1 | Resolved | FR-007a in T023, T024 and the Coverage table |
| G1 | **Open, a person** | Spectral lint `not run`; T038 records it and hands it to a person before G4 |
| G2 | Resolved | T038 notes that the console part of SC-011 is F-047's |
| U2, U3, A1, F1 | Resolved | T035 and T037 lists; T038 glossary hand-off (nine terms); T029 "(2 a user)"; T005 and T006 `[P]` |
| I4, F2 | Unchanged (no task impact) | Spec text refresh at the next spec change |

Evidence labels: **Observed** = checked in this checkout in this session; **Inferred** = reasoned.

## Findings

| ID | Severity | Location | Summary | Recommendation |
|----|----------|----------|---------|----------------|
| D1 | CRITICAL | `tasks.md` L7 (Tests preamble), T009, T017–T033; `test-strategy.md`; `plan.md` L88 (Constitution Check "1.4.0"); constitution 1.6.0 P10 L165–167 | Constitution 1.6.0 (approved at project G1 on 2026-12-08, **Observed** in `governance/approvals/project/G1.yaml`, "applies to later features from their G4 tasks") requires every test that checks seeded records to **count the answer-key cases it ran and fail when that count is zero**. No task or test-strategy row asks for this (**Observed**: no match for "zero" or "cases it ran" in either file). The plan's Constitution Check was made against 1.4.0 (`973481983343`); the constitution in this checkout is 1.6.0 (`b181f3125d7d`). | Add, to each answer-key test task (T-KEY-01/02, T-WH-01/03/09, T-DB-01/02/09–11, T-RP-01/07, T-SEED-06), "counts the answer-key cases it ran and fails on 0"; or add one shared helper task before T017 that every such test uses. Re-run the plan's Constitution Check against 1.6.0 (P10 row). |
| D2 | CRITICAL | T019 (T-EXP-02 `CT-WH-LOAD-OWN`), T027 (T-RP-09 `CT-RP-PUSH-OWN-NARROWER`), T009 (T-KEY-02 exemption), T031 (T-DCF-01) | P10 (1.6.0): expected results come from the answer key, "not from values typed into the test, a made-up record". T-EXP-02 and T-RP-09 **create a record at run time** and are expressly exempt from `export-expectations.json`; T-DCF-01 sends a made-up record with one field of each of 8 classes — the same pattern the amendment log cites as F-041 R-04. | Seed the `own-G` commitment (and an eight-class filter item) through the generator so the answer key holds their expected results, and remove the T-KEY-02 exemption; or record a person's decision that these are not "tests that check seeded records" before G4. |
| C1 | CRITICAL | `plan.md` L32, L228, CR-F042-01; `tasks.md` T008 ("routing R12 … R13 and R14") | Routing ids R12–R14 are **already used** on the base: R12 → SYS-013, R13 → SYS-023, R14 → SYS-020, and R15, R16 exist too (**Observed** in `data/synthetic/config/seed-routing.json`). T008 as written either defines a second R12–R14 (P3: one definition per identifier list; the amendment log cites a reused rule id, RS-14, as the earned case) or overwrites three merged features' routing. The coordinator's G10 decision asked to re-check routing ids against the merged base; the plan was not updated. | Re-plan CR-F042-01 with the next free ids (R17 onward) and re-approve G3; then update T007/T008 and any test naming R12–R14. |
| I1 | CRITICAL | `tasks.md` L26 and T035; `plan.md` DEC-F042-01 (L406) | Tasks contradict the plan: DEC-F042-01 (**Decided (PF1)**) says "the pack task is early, so the build's own stop for them comes early"; tasks move the pack bump to the last phase (T035) and flag this only as a Proposal for G4. A lower artifact may not override a higher one (A4 rule 1). | Either change DEC-F042-01 in `plan.md` (re-approval at G3) to accept the late bump, or move T035 back to Phase 1/2. A G4 approval alone cannot settle it. |
| I2 | HIGH | `plan.md` DEC-F042-09; `tasks.md` T001, T012, T014, T016, T031 (T-DIR-01 mutation `127.0.0.1:3448`) | Ports 3448, 3449 and 3450 are **taken** on the base: SaaS mock 3448, Reports mock 3449 (DEC-F027-14), consultation-portal mock 3450 (**Observed**). T001's own check would stop the build at the first task. | Re-decide DEC-F042-09 with free ports in the plan; update the three build tasks and the T-DIR-01 mutation. |
| I3 | HIGH | `tasks.md` T001, T035 ("**Observed** `2.10.0`, giving `2.11.0`"); `plan.md` L67 (counts "at pack 2.10.0") | The base pack is **2.31.0** (**Observed** `data/synthetic/config/pack.json`). The tasks' "Observed" label dated 2026-12-18 is wrong; seed counts and the next minor quoted are stale. Tasks do say "re-read", so the behaviour is safe (**Inferred**), but the evidence label is not. | Correct the observation to 2.31.0 → 2.32.0 (or "re-read at T001") when the plan is re-approved for C1/I2. |
| U1 | HIGH | `tasks.md` (all task ID lists, Coverage table L189–217) | FR-007a (BFF filters each reference row by scope and sensitivity) is never tagged in any task or in the Coverage table (**Observed**: only FR-007b appears, T021/T022). The work is present (T023 T-DB-09/10/11, T024 `canSee` per row), but the implement-stage trace reads task IDs from test headers, so FR-007a would show as uncovered (P1). | Add FR-007a to T023 and T024 and to the Coverage table. |
| G1 | HIGH | `plan.md` P5 row and "Contract lint" row; G3 pack item 1; `tasks.md` T002, T038 | Contract lint (Spectral) has still **not run**; the plan said "Before approving this gate" (G3). P5 is "checked by contract lint". Tasks defer it again to a person (quickstart 9a). | A person runs the lint and records the result before G4, applying the PF3 exception rule. |
| G2 | MEDIUM | `spec.md` SC-011 | SC-011 includes "integration console sample calls" refused with the OI-01 reason; the console is F-047 and no task here can test it. | Note in T038 that this part of SC-011 is carried by F-047, or narrow SC-011 by change request. |
| I4 | MEDIUM | `spec.md` L13, L140 (Observed at pack 2.5.0: `sys-026` "26 items … all Network"), L7 status "for review at G2", L558 "G2: not approved" | Stale observations and status text in the spec (pack has moved 2.5.0 → 2.31.0; G2 and G3 are approved). | Refresh at the next spec change; no task impact. |
| U2 | LOW | `tasks.md` T035, T037 | Files not named in the plan: `tests/helpers/pack-version.ts`, `S/sandbox-handoff.md`, `docs/runbook-f042.md`, `docs/release-notes/F-042.md`. | Acceptable as documentation; list them in "Plan documents updated". |
| U3 | LOW | `tasks.md` T038; `spec.md` Key Entities | Nine proposed glossary terms (product owner) are not in T038's hand-off list. | Add the glossary hand-off to T038. |
| A1 | LOW | `tasks.md` T029 (T-RATE-01) | "A limit of 4 a minute holds back the third call for a user" reads as a contradiction unless the reader knows it is 2 per user (data-model L155, research R-16). | Add "(2 a user)" to the task text. |
| F1 | LOW | `tasks.md` "Parallel opportunities" | T005/T006 are described as parallel with T003/T004 but carry no `[P]` marker; only T037 does. | Mark `[P]` consistently. |
| F2 | LOW | `mocks/reports`, `connectors/reports` (F-027) vs new `mocks/reporting-tool`, `connectors/reporting-tool` | Near-identical folder names for Power BI reports and the non-Power-BI reporting tool. | Keep; say "reporting tool other than Power BI" in each `SPEC.md` header. |

## Coverage summary

| Requirement | Has task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 | Yes | T005, T006, T017–T020 | |
| FR-002 | Yes | T003, T004, T019, T020 | |
| FR-003 | Yes | T019, T020 | |
| FR-004 | Yes | T005, T006, T017–T020 | |
| FR-005 | Yes | T013, T014, T021, T022 | |
| FR-006 | Yes | T013, T014, T021, T022 | |
| FR-007 | Yes | T023, T024 | |
| FR-007a | Yes (tagged after feedback 1) | T023, T024 | U1 resolved |
| FR-007b | Yes | T021, T022 | |
| FR-008 | Yes | T023, T024 | |
| FR-009 | Yes | T015, T016, T027, T028 | |
| FR-010, FR-011 | Yes | T025–T028 | |
| FR-012 | Yes | T003, T004, T017, T018, T023, T025, T027, T031, T032 | |
| FR-013 | Yes | T017, T018, T021, T022, T025, T026, T031 | |
| FR-014 | Yes | T029, T030 | |
| FR-015 | Yes | T002–T004, T023, T037 | |
| FR-016 | Yes | T017, T018, T021, T022, T025, T026, T029 | |
| FR-017, FR-018, FR-019, FR-020 | Yes | T003, T004, T019, T020, T031, T032 | |
| FR-021 | Yes | T029, T030 | |
| FR-022 | Yes | T023, T024, T031 | |
| FR-023, FR-024 | Yes | T011–T016 | |
| FR-025, FR-026, FR-027 | Yes | T007, T008 | C1 affects T008 |
| FR-028 | Yes | T035 | I1 |
| FR-029 | Yes | T009, T010 | D2 |
| FR-030 | Yes | T023, T033, T034 | |
| SC-001 to SC-014 | Yes (via test ids in `test-strategy.md` "Success criteria to tests") | T009, T015, T017, T019, T021, T023, T025, T027, T029, T031 | SC-011 console part: G2 |

Requirements without any task: none. Tasks without a mapped requirement: none.

## Constitution alignment issues

- **P10 (1.6.0 answer-key rule)**: D1, D2 resolved (T039 and the seeded test items).
- **P3 (one definition per identifier list)**: C1 resolved (R17 to R19).
- **P5 (contracts checked by lint)**: G1 open, HIGH (contracts exist and parse; lint not run; a person runs it).
- The plan's Constitution Check is now against 1.6.0 (P10 updated; P21 added, not applicable: no screen).

## Unmapped tasks

None.

## Metrics

- Total requirements: 46 (32 functional: FR-001 to FR-030 plus FR-007a, FR-007b; 14 success criteria)
- Total tasks: 39 (within the 40-task limit)
- Coverage (requirements with at least one task): 100% by content and by explicit ID tag (FR-007a now tagged)
- Ambiguity count: 1 (A1)
- Duplication count: 0 in the artifacts (C1 is a collision with the base, counted as Critical)

Critical Issues Count: 0

## Next actions

1. A person re-approves **G3** (change request: routing R17 to R19, ports 3455 to 3457, Constitution Check against 1.6.0, pack 2.31.0 giving 2.32.0, test items seeded through the generator; listed in `review/impact.md`).
2. A person runs the Spectral contract lint on the four OpenAPI files and records the result (G1; `not run` here).
3. Then G4 is re-run on `tasks.md`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/042-data-warehouse-database-and/spec.md` | G2 + plan-stage changes | `676f9f6fcbe9` |
| `specs/042-data-warehouse-database-and/plan.md` | G3 change request, awaiting re-approval | `f49ea07758b9` |
| `specs/042-data-warehouse-database-and/tasks.md` | draft for G4 (revised after feedback 1) | `51407e753dd9` |
| `specs/042-data-warehouse-database-and/test-strategy.md` | G3 change request | `9f5ff6253a76` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `data/synthetic/config/seed-routing.json` | base | `3d039f1902d1` |
| `data/synthetic/config/pack.json` | 2.31.0 | `7687aef81f64` |
| `governance/approvals/project/G1.yaml` | 2026-12-08 (constitution 1.6.0) | not hashed |
| `prompts/analyze-report.md` | as in repo | not hashed |
