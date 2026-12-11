Ready for review

# Specification Analysis Report — F-015 Role lens

Stage: analyze (read-only for `spec.md`, `plan.md`, `tasks.md`). Prepared by the agent in role B07 on 2026-12-10.
G3 check: `python3 governance/scripts/check_gate.py --feature 015 --gate G3` → GATE CHECK PASSED (**Observed**).
Traceability: `python3 governance/scripts/check_traceability.py --feature 015 --stage tasks` → TRACEABILITY PASSED;
"Requirements without tasks: none; Tasks without trace IDs: none; IDs in tasks not in spec: none" (**Observed**).

Critical Issues Count: 0

**Revised after tasks feedback 1** (`review/tasks-feedback-1.md`). Findings C1 to O1 below are the first pass; their state
now is in "State after feedback 1" just under the table.

## Findings

| ID | Category | Severity | Location | Summary | Recommendation |
|----|----------|----------|----------|---------|----------------|
| C1 | Constitution | CRITICAL | `.specify/memory/constitution.md` 1.6.0 P10 (lines 165-167; history row 1.6.0, "G4 (tasks name the answer-key cases)"); `tasks.md` L55-59 ("Rules that apply to every task"), T014, T022, T029, T031, T032 (TS-16), T036; `test-strategy.md` TS-05, TS-07, TS-08, TS-09, TS-11, TS-16; `plan.md` L98 (P10 row, checked against 1.5.0) | Constitution 1.6.0 (amended 2026-12-08) says a test that checks seeded records "counts the answer-key cases it ran and fails when that count is zero", and takes its expected results from the answer key, "not from ... the generator's own rules". No task and no TS row asks for the count-and-fail-on-zero. Some seeded-record tests take their expected results from rules, not from the key. T036/TS-11: "every pack draft meeting the rules confirms". T031/TS-09: S1 to S4 come from `data-model.md` §2. T014/TS-07: roles offered come from the rule, although FR-019 puts "the roles offered" in the key. The plan's Constitution Check is against 1.5.0, so it does not show this rule. | Edit `tasks.md` only. (1) Add the 1.6.0 P10 sentence to "Rules that apply to every task". (2) In each seeded-record test task (T014, T022, T029, T031, T032 TS-16, T036), name the answer-key cases it reads from `data/synthetic/answer-key/role-lens-answer-key.json`, and add "counts the answer-key cases it ran and fails when the count is 0". (3) T036: replace "every pack draft meeting the rules confirms" with "each pack draft's outcome and message equal its answer-key entry" (FR-019 already puts them in the key). Record the plan's 1.5.0 Constitution Check for re-approval at G5. |
| F1 | Ambiguity | HIGH | `spec.md` FR-020, SC-008; `tasks.md` T009; `test-strategy.md` TS-22; `research.md` R-14 | The spec says "the pack holds at most 157 interactions after this feature's seed step" and that the seeds "match the pack's items and counts". R-14 says the reconcile counts only the pack's 150 interaction items. Feature seed steps add rows that it does not count: F-014 adds 4 and F-016 adds 37, and F-015's 7 are added the same way. So the seed holds about 198 interactions while the pack holds 150. T009 asserts both "at most 157 interactions" and "seed counts equal the pack's" without saying which set each count covers. Read one way, the test cannot pass. Read the other way, the 157 cap is always true. | T009 should name the counted sets exactly. Pack items: 150, reconciled within 5%. Seed: the pack items plus the listed seed rows of F-014, F-016 and F-015. Say which of these "≤ 157" applies to. If FR-020 meant the whole seed, raise it with the product owner (G02). Do not choose. |
| I1 | Inconsistency | MEDIUM | `plan.md` L105, L223-226 ("`docs/architecture/architecture.md` §16"); `tasks.md` T045 ("§23") | The plan places F-015's architecture views in §16. In the file, §16 is F-041, and F-015 is §23 ("proposal, plan stage", **Observed**). T045 uses §23. | The implementer follows T045 (§23). At G5, note that the plan's §16 reference is out of date. |
| I2 | Inconsistency | LOW | `tasks.md` T014 (FR-035, FR-026, BRU-009), T022 (FR-055), T027 (FR-031), T029 (FR-027, FR-029, BRU-001, BRU-003) | Some trace IDs belong to other features (F-016 FR-035, F-014 FR-026, F-023 FR-031, F-006 FR-027/029) or to FS 12 (FR-55), but carry no feature prefix, so they read as F-015 FR numbers. The BRU IDs are written in three digits; the spec uses `BRU-09`, `BRU-01` and `BRU-03`. The traceability check passed, but a matrix built from them can be misread. | Prefix them ("F-016 FR-035", "FS 12 FR-55") and use the spec's BRU form. |
| I3 | Inconsistency | LOW | `tasks.md` "Dependencies", Phase 4 ("T017 and T018 need T008") | T008 builds the AI field-mode reader and the session mark. The timeline and list doors (T017, T018) use neither. The ones that do are T020 (session mark) and T033 and T034 (field mode). | Move the dependency on T008 to T020 and T033. |
| I4 | Inconsistency | LOW | `tasks.md` L45 ("[P] means ... no dependency on an incomplete task") vs T031, T032, T036 [P] | T031, T032 and T036 are marked [P], yet the Dependencies section makes them wait for T008, T011 and T033. | Keep [P] only for "may run beside the other test tasks of this phase", or drop it. |
| I5 | Inconsistency | LOW | `tasks.md` Phase 5 checkpoint; T023, T025, T035 | T023 tests the "AI suggested" mark and "Confirm". Both arrive in Phase 7 (T035), so T023 is partly red at the Phase 5 checkpoint "Story 3 ... pass". T025 and T035 already split the work. | Make the Phase 5 checkpoint say "T023 passes for the lens states; suggestion states pass at T035". |
| G1 | Coverage | LOW | `spec.md` Edge Cases ("A role is renamed ... the choice still holds"); `tasks.md` T014, T015 | No test renames a role while it is chosen and checks that the choice holds and the new name shows. | Add one case to T015 (TS-19) or T014 (TS-07). |
| G2 | Coverage | LOW | `spec.md` Edge Cases ("If the settings allow again while ... still a Draft ..., it shows again"); `tasks.md` T031 | T031 tests settings Off but not Off and then On again. | Add one case to T031 (TS-09). |
| G3 | Coverage | LOW | `spec.md` FR-016 (dates "27 Nov 2026", Canberra time), NFR-002 (Year 8 reading level) | No task checks the date format or the reading level. T015 checks the words W-01 to W-17 exactly, and those words were reviewed at G3. It is not clear that the feature shows any date. | State in T020 or T046 whether a date is shown and how the reading level is checked (review of `role-lens-words.ts`). |
| O1 | Observation | LOW | `governance/approvals/015-role-lens/G3.yaml` `date: "2026-12-11"`; `tasks.md` Sources | The G3 record is dated one day after this run (2026-12-10, local date). This may be a time zone difference. The file is human-owned and is not edited here. | The approver confirms the date. |

### State after feedback 1 (`tasks.md` re-read)

| ID | State |
|---|---|
| C1 | **Resolved.** The 1.6.0 P10 rule is in "Rules that apply to every task". T014, T022, T029, T031, T032 (TS-10, TS-13, TS-16) and T036 each name the answer-key case keys they read and count the entries they ran with `tests/helpers/role-lens-key.ts`, failing on 0. T010 adds the cases the key lacked (`RL-DRAFT-ROLELESS-VISIBLE`, `RL-DRAFT-ALL-ROLES-SET`, `RL-DRAFT-NO-EXTERNAL-INTERNAL-ONLY`, `RL-DRAFT-OTHER-USER`, `RL-ROLE-ADMIN`, `RL-ROLE-CHANGE`, `RL-SETTINGS-TOGGLE`, `RL-SUGGEST-CAP`, `RL-VOLUME-RECORDS`, `RL-VOLUME-PEOPLE`) and the helper, before T011 to T036. T036 compares each draft's outcome and message with its key entry. |
| F1 | **Resolved.** T009 quotes FR-020 and says: the 150 (and its 157 bound) cover the pack's reconcile items; the whole seed is pack items plus the F-014, F-016 and F-015 plan rows, with no 157 limit. A reviewer note leaves the other reading to the owner (G02), not chosen here. |
| I2, I3, I4, I5, G1, G2, G3 | **Resolved** in `tasks.md` (prefixes and BRU-09 form; T008 dependency moved to T020, T033, T034; [P] defined for test tasks; Phase 5 checkpoint; rename case in T015; Off-then-On case in T031; T020 and T046 on date and reading level). |
| I1, O1 | **Open, not tasks faults.** Plan says §16 (T045 uses §23): note at G5. G3 record date: for the approver. |

Traceability re-run: TRACEABILITY PASSED, no requirement without a task, no task without trace IDs (**Observed**). Tasks: 48
(feedback asked for 40 or fewer "if you can"; kept at 48, reason in the G4 pack).

No duplication was found. No unresolved placeholder (TODO, `[NEEDS CLARIFICATION]`, `???`) is in the three files (**Observed**, read in full).

## Coverage summary

| Requirement | Has task? | Build tasks | Test tasks | Notes |
|---|---|---|---|---|
| FR-001 | Yes | T013, T016, T017, T024 | T013, T014, T029 | |
| FR-002 | Yes | T016, T020 | T013, T015 | |
| FR-003 | Yes | T016, T020 | T014 | roles offered not taken from the key (C1) |
| FR-004 | Yes | T018, T021, T024, T025, T028 | T014, T022, T023 | |
| FR-005 | Yes | T021, T027 | T026 | |
| FR-006 | Yes | T018, T020, T021, T024 | T015, T022 | |
| FR-007 | Yes | T008, T020 | T004, T015 | rename case missing (G1) |
| FR-008 | Yes | T020, T021, T025 | T014, T015 | |
| FR-009 | Yes | T016, T018, T030 | T029 | |
| FR-010 | Yes | T024, T030, T033 | T003, T029, T032 | |
| FR-011 | Yes | T034, T035, T037 | T032, T036 | |
| FR-012 | Yes | T007, T037 | T036 | expected results from rules (C1) |
| FR-013 | Yes | T035 | T036, T038 | |
| FR-014 | Yes | T005, T006, T033, T034, T035 | T003, T031, T032 | |
| FR-015 | Yes | T008, T033 | T004, T031 | settings On again not tested (G2) |
| FR-016 | Yes | T020, T034, T039 | T015, T038 | date format not checked (G3) |
| FR-017 | Yes | T016, T027, T030, T039 | T003, T038 | sandbox parity handed to a person (T044) |
| FR-018 | Yes | T011, T012 | T009 | |
| FR-019 | Yes | T010 | T009 | |
| FR-020 | Yes | T011 | T009 | count ambiguous (F1) |
| FR-021 | Yes | T010, T011 | T009 | |
| FR-022 | Yes | T017, T021 | T014 | |
| NFR-001 | Yes | T018, T043 | T038 (TS-24) | timing deferred (WVR-PERF-01) |
| NFR-002 | Yes | T020, T028, T035 | T015, T023 | reading level not checked (G3) |
| NFR-003 | Yes | T039 | T039 (TS-25) | |
| SC-001, SC-002 | Yes | as FR-001 to FR-010 | T029 (TS-08), T030 (TS-18) | |
| SC-003 | Yes | T037 | T036 | |
| SC-004 | Yes | T033 to T035 | T031, T032 | |
| SC-005 | Yes | T027 | T026 | |
| SC-006 | Yes | T016 | T014 (TS-07) | |
| SC-007 | Yes (pictures) | T028 | — | the owner's acceptance is a human action before G5 |
| SC-008 | Yes | T010, T011 | T009 | |
| SC-009 | Yes | T039 | T038 | |

Requirements without a task: none. Tasks without a mapped requirement: none. Every task from T001 to T048 carries trace IDs. T019, T044, T045 and T047 are documents with "test: none", and each states why.

## Constitution alignment

- **P10 (1.6.0), answer-key rule**: met by the tasks after feedback 1 (C1 resolved). The plan's Constitution Check is still against 1.5.0; re-approve at G5.
- **P5**: the contract check comes first (T001, T002).
- **P21**: pictures are compared with design §12.1 (T028), and the owner's acceptance is left to the owner.
- **P7**: the real-store parts stay open (DEC-F015-02 and DEC-F015-03, handed off in T044).
- **AGENTS.md**: no task writes a human-owned file.
- **No other conflict was found.**

## Unmapped tasks

None.

## Metrics

- Total requirements: 34 (FR 22, NFR 3, SC 9)
- Total tasks: 48
- Coverage: 100% (34 of 34 requirements with at least one task)
- Ambiguity count: 0 (F1's reading is recorded as a reviewer note in T009)
- Duplication count: 0
- Critical issues count: 0

Critical Issues Count: 0

## Next actions

- No critical or high finding is open. G4 can be reviewed again.
- If the owner meant FR-020's 157 limit for the whole seed, raise G02 (T009 reviewer note).
- I1 and O1 are for G5 and the approver.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/015-role-lens/spec.md` | G2-approved | `f6ce17843085` |
| `specs/015-role-lens/plan.md` | G3-approved | `b84c204d8ea3` |
| `specs/015-role-lens/tasks.md` | tasks stage, not committed | `b7512db788d3` |
| `specs/015-role-lens/test-strategy.md` | plan stage | `643235a0d562` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `specs/015-role-lens/research.md` (R-14) | G3-approved | `95f45e76d325` |
| `specs/015-role-lens/data-model.md` (§5) | G3-approved | `c848f3e4bcd6` |
| `governance/approvals/015-role-lens/G3.yaml` | 2026-12-11 | not hashed |
| `docs/architecture/architecture.md` (headings only) | branch head | not hashed |
| `prompts/analyze-report.md` | analysis protocol | not hashed |
