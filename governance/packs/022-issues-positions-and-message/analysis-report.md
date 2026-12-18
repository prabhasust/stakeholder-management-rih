**Blocked**

# Specification Analysis Report — F-022 Issues, positions and message library

Stage: analyze (read-only for `spec.md`, `plan.md`, `tasks.md`; none was changed). Run 2026-12-15 by the agent in role B07.
Protocol: `prompts/analyze-report.md`; core step `/speckit-analyze`.

**Observed in this session**: `check_gate.py --feature 022 --gate G3` → GATE CHECK PASSED (WVR-001 note);
`check-prerequisites.sh --json --require-tasks --include-tasks` → FEATURE_DIR found, tasks.md present;
`check_traceability.py --feature 022 --stage tasks` → requirements without tasks: none; tasks without trace IDs: none;
IDs in tasks not in spec: none; TRACEABILITY PASSED. `.specify/extensions.yml` has no `before_analyze` or
`after_analyze` hook.

## Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Constitution | CRITICAL | constitution P21 (L216–237; 1.5.0, approved in project G1 `b181f3125d7d`, 8 Dec 2026); plan.md L153–182; tasks.md T034, T039, T049, T065, T066 | F-022 adds four screens (issue list, issue page, library, position page), two dialogs and the version editor, and changes F-014's linked-records section. **P21** says a screen counts as built only when pictures of the started system, at the viewports, themes and named states **the plan lists**, were compared with `design/design-system.md` and each difference was fixed or recorded. The plan's Constitution Check stops at P20 and lists no screens, viewports, themes or states. No task takes or compares pictures. The amendment log names G3 (the list) and G5 (the evidence) as the gates, so the gap has already passed one gate. | Plan: add a P21 row and a list of screens × viewports (1280, 1024, 375) × themes × named states (loading, empty, no match, error, blocked, masked state of play, Draft / In review / Approved / Retired / Discarded). This changes G3, so a person must re-approve it. Tasks: add a picture task per screen, after T064 so it runs on the started system (for example `tests/e2e/f022-screenshots.spec.ts`, as other features' `*-screenshots.spec.ts` do), plus a comparison record in `implementation-notes.md`. |
| C2 | Constitution | CRITICAL | constitution P10 L165–167 (1.6.0; G1 note: "applies to later features from their G4 tasks"); tasks.md L51, T026, T035, T040, T041, T042, T046, T050, T052, T053, T061 | **P10's answer-key rule** says a test that checks seeded records takes its expected results from the answer key, **counts the answer-key cases it ran and fails when that count is zero**. The amendment log names G4 as the gate ("tasks name the answer-key cases"). tasks.md has the general rule (L51: "compares with the answer key") but no task asks for the count or the fail-on-zero. Several seeded-record test tasks write their expected values into the task text instead of naming the answer-key cases: T041 (approval numbers, review date), T050 ("the retired one and the future-dated one do not"), T052/T053 (who sees each draft), T042 (tamper outcomes) and T046 (step 7 end state). | Add to "Rules that apply to every task": every seeded-record test reads its cases from `message-library-answer-key.json`, counts them and fails on 0. Name the answer-key case kinds in each test task listed. Changing tasks.md re-opens G4 only. |
| I1 | Inconsistency | MEDIUM | plan.md L155 (cites constitution 1.4.0 `973481983343`); tasks.md L340 ("1.5.0 on this branch") | The constitution on this branch is **1.6.0** (`b181f3125d7d`, header L61; approved in project G1). The plan checks against 1.4.0 and tasks.md calls it 1.5.0. Both are out of date, which is why C1 and C2 were missed. | Re-run the plan's Constitution Check against 1.6.0 (with C1). Correct the tasks.md Sources row. |
| I2 | Inconsistency | MEDIUM | contracts/issues-positions-ui.md L3–4 | The UI contract says "no `design-system.md` exists in this checkout". `design/design-system.md` exists now (**Observed**), and P21 names it as the design reference. | Re-check the UI contract's patterns, tokens and states against `design/design-system.md` (part of the C1 fix). |
| I3 | Inconsistency / Coverage | MEDIUM | spec.md Story 3 sc. 18; plan.md L46–48 (DEC-F022-01 item 2); tasks.md T040 | The spec says a change of title, type or issue goes into "a new Draft version". The plan, as accepted at G3, says that when a Draft is already open, the change goes into that open Draft (owner or author only). T040 tests only the "new Draft" case and the refusal while In review. It does not test that the change goes into an existing open Draft, or that a user who is neither owner nor author is refused. | Add both cases to T040, or name them in test-strategy T-APR-10. |
| U1 | Underspecification | MEDIUM | spec.md FR-009, SC-004; test-strategy T-TAMPER-01; tasks.md T027, T042 | "Each listed service identity" is used, but no F-022 artifact says where the list is. A test cannot cover every identity if it does not know which ones exist. | Name the source of the list (for example F-006's service-identity register or the role-rights copy) in T042 and T027. |
| A1 | Ambiguity | LOW | spec.md FR-013 ("Nobody MUST be able to name themselves"), FR-009 ("No role … MUST be able to delete") | Rules worded "nobody MUST" are meant as MUST NOT, but read awkwardly. The tasks interpret them correctly (T040, T027). | When the spec is next revised, write them as "MUST NOT". No task change. |
| A2 | Ambiguity | LOW | spec.md NFR-002 ("about a Year 8 reading level"); tasks.md T065 | No measure or tool is named for the reading level, so T065's check cannot fail in a repeatable way. | Name the measure in T065, or record it as a manual review item for G5. |
| D1 | Duplication | LOW | plan.md L444 and L446 | The "Timeout after an approval was sent" row appears twice in the dependency table. | Merge the rows when the plan is next edited. |
| D2 | Duplication | LOW | spec.md FR-011 (card badge), FR-036, Story 2 sc. 9 | The sensitivity badge on cards is required in three places. They agree with each other. | None needed. |
| I4 | Inconsistency | LOW | spec.md FR-014 ("only version Discarded"); plan.md L49–51 (DEC-F022-01 item 3, "every version Discarded"); tasks.md T053 | The plan widens the spec's wording. The reading was accepted at G3, and the tasks follow the plan. | Note for the next spec revision. |
| I5 | Inconsistency | LOW | plan.md L168 (P8 row), L505 (E-reviews) | The plan says E09 "is re-run on the changed assistant design". The G3 notes (Q2) accept the review reading with "no separate E09 run". | Update the plan text when it is next touched. |
| I6 | Inconsistency | LOW | spec.md A-06 ("record pending"); plan.md L500 | WVR-PERF-01 has now been recorded. The plan already notes this, and the spec is G2-approved. | None now. |
| U2 | Underspecification | LOW | plan.md DEC-F022-05, DEC-F022-11, OI-F022-01, PA-2 | Decisions that are still open carry into implement. None of them blocks a simulated-mode task. T003, T027 and T071 already handle them. | Keep them open for the named owners. |

## Coverage summary

All 38 functional requirements, 4 NFRs and 12 success criteria have at least one task and at least one test task with a lower
number. Per-ID detail: tasks.md "Coverage" table and `traceability.md` (generated, **Observed**).

| Requirement key | Has task? | Task IDs (test tasks first) | Notes |
|---|---|---|---|
| FR-001 to FR-009 (issues) | Yes | T005, T026, T027, T031, T033 → T006, T007, T028–T030, T032, T034 | |
| FR-010 to FR-012 (library) | Yes | T014, T035, T038, T040 → T015, T036, T037, T039, T043 | |
| FR-013 to FR-021 (approval) | Yes | T010, T014, T040–T042, T048 → T011, T015, T043–T045, T049 | FR-020 sc. 18 open-Draft path: see I3 |
| FR-022, FR-023 (review dates) | Yes | T041, T050 → T045, T051 | |
| FR-024 to FR-027 (audit, messages, mocks, step 7) | Yes | T001, T008, T012, T046, T059, T063 → T002, T009, T013, T047, T060, T064 | |
| FR-028 to FR-032 (pack, answer key) | Yes | T020 → T021–T025 | Answer-key count rule missing: see C2 |
| FR-033 to FR-038 (draft rights, privacy, badges, logging, owner return) | Yes | T016, T041, T052, T053, T056, T059 → T017, T045, T054, T055, T057, T058, T060 | |
| NFR-001 | Yes | T067 → T068 | Quick checks only (WVR-PERF-01) |
| NFR-002 | Yes | T033, T038, T048, T065 → T034, T039, T049, T066 | P21 pictures missing: see C1 |
| NFR-003 | Yes | T010, T014, T042 → T011, T015, T045 | Service-identity list: see U1 |
| NFR-004 | Yes | T001, T005, T010, T012, T056, T063 → T013, T064, T070, T071 | |
| SC-001 to SC-012 | Yes | as tasks.md Coverage | |

Requirements without a task: **none**. Tasks without a mapped requirement: **none** (T003, T069 to T075 are checks,
hand-offs or documents, each with trace IDs).

## Constitution alignment issues

- **P21** (1.5.0): not in the plan's Constitution Check and no task covers it (C1).
- **P10 answer-key rule** (1.6.0): the count-and-fail-on-zero rule is not in tasks (C2).
- P1 to P20: no conflict found between the plan's table and the tasks. P10's test-first and served-when-started rules
  are met (every test task comes before its build task; T063 and T064 cover the start path; T061 and T062 cover the probe).

## Unmapped tasks

None.

## Metrics

- Total requirements: 54 (FR 38, NFR 4, SC 12)
- Total tasks: 75
- Coverage % (requirements with ≥ 1 task): 100%
- Ambiguity count: 2
- Duplication count: 2
- Critical Issues Count: 2

## Next actions

CRITICAL issues exist. **Resolve them before `/speckit-implement`.**

1. C1 changes `plan.md`, which re-opens G3. Run `/speckit-plan` (revise) to add the P21 row and the screen, viewport,
   theme and state list against constitution 1.6.0. A person then re-approves G3.
2. Run `/speckit-tasks` (revise) to add the picture tasks (C1), the answer-key count rule and named cases (C2), the I3
   cases in T040, and the U1 list source. A person then reviews G4 again.
3. Then re-run `/speckit-analyze`.

Optional for the same pass: A2 (name the reading-level measure), I5 and D1 (plan text).

Would you like me to suggest concrete remediation edits for the top 5 issues? (Nothing will be applied without your approval.)

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/022-issues-positions-and-message/spec.md` | G2-approved | `a09a91dedfbf` |
| `specs/022-issues-positions-and-message/plan.md` | G3-approved | `c06d6ad4a925` |
| `specs/022-issues-positions-and-message/tasks.md` | G4 candidate | `c309a0041904` |
| `.specify/memory/constitution.md` | 1.6.0 (project G1, 8 Dec 2026) | `b181f3125d7d` |
| `governance/approvals/project/G1.yaml` | 2026-12-08 | not computed |
| `governance/approvals/022-issues-positions-and-message/G3.yaml` | 2026-12-15 | `4fb7b4ba94df` (from tasks.md) |
| `specs/022-issues-positions-and-message/test-strategy.md` | plan stage | read in part |
| `specs/022-issues-positions-and-message/contracts/issues-positions-ui.md` | G3 | `c7e0efc683b6` (G3 record) |
| `prompts/analyze-report.md` | unversioned | not computed |
