Blocked

# G4 pack — F-022 Issues, positions and message library — prepared by agent for human review

Approver: tech lead (held by the product owner under WVR-001). Nothing was committed or pushed. `spec.md` and every G3
file are unchanged by this stage.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/022-issues-positions-and-message/tasks.md` (75 tasks) | `c309a00419046e05ec25c5f68db3cddccb5d71fdcb95d3a533ea29bcf73baa5d` |
| `specs/022-issues-positions-and-message/traceability.md` (generated, stage tasks) | `40d43fedeeb498bbfac05ef3ae62d3d40109cd713db3b4ee35250b25f3980f7a` |

## 2. Summary in five lines

1. 75 tasks in 10 phases, ordered by dependency: contract check, shared changes (schemas, store rules, connector, access model), the pack (US6), issues (US1), library read (US2), approval (US3), review dates (US5), draft privacy (US4), cross-cutting checks, closing tasks.
2. Every CR of `change-requests.md` (CR-F022-01 to -12) has a test task before its build task; CR-F022-01 is split into three (rights; draft audience; Problem and log keys).
3. Every task names its trace IDs, its files and its test row of `test-strategy.md`; all 72 test ids of that file appear on a task (**Observed**, compared by id).
4. No task writes a human-owned file; the one CI addition goes to `pipeline/proposed/` (T069); the sandbox-only evidence is a hand-off note (T071).
5. Test data comes only from the generator (T020 to T025) before any story reads records.

## 3. Trace coverage

**Observed**: `python3 governance/scripts/check_traceability.py --feature 022 --stage tasks` → requirements without tasks: none; tasks without trace IDs: none; IDs in tasks not in spec: none; TRACEABILITY PASSED. `check_gate.py --feature 022 --gate G3` and `--baseline` → GATE CHECK PASSED. Not run: implement-stage test checks (no code exists yet).

## 4. Review results

`/speckit.analyze` ran on 2026-12-15: `governance/packs/022-issues-positions-and-message/analysis-report.md` (the same
text is in `specs/022-issues-positions-and-message/analysis.md`). **Critical Issues Count: 2**. Under the skill's rule, a
Critical finding blocks G4.

- **C1 (P21, constitution 1.5.0)**: the four new screens, the dialogs and the changed linked-records section have no
  picture-comparison task. The plan's Constitution Check lists neither P21 nor the screens, viewports, themes and states.
  The fix changes `plan.md`, so a person must re-approve G3.
- **C2 (P10 answer-key rule, constitution 1.6.0, which applies "from G4 tasks")**: no task asks a seeded-record test to
  count the answer-key cases it ran and fail on 0. Several test tasks write their expected values into the task text
  instead of naming answer-key cases.
- MEDIUM: I1 (the plan checks against constitution 1.4.0; tasks.md says 1.5.0; the branch has 1.6.0), I2 (the UI
  contract says `design/design-system.md` does not exist; it now does), I3 (the open-Draft path of Story 3 sc. 18 is
  untested in T040), U1 ("listed service identity" has no named list). Six LOW findings.
- Coverage: 54 of 54 requirements have tasks (100%); no unmapped tasks. No E-review ran at this stage.

## 5. Assumptions and open questions

- **ASSUMPTION**: tasks follow F-014's dependency order, not story numbers (US6 first, US5 before US4 because US4 builds on the position doors of US3).
- **PROPOSAL**: no cap on the task count (F-014's cap of 40 came from its own G3 record; F-022's G3 record sets none).
- **Open question 1 (owner: tech lead)**: the constitution on this branch is 1.5.0 (proposed 1.6.0 for F-041), but the G3 plan's constitution check cites 1.4.0 (`973481983343`; now `b181f3125d7d`). `check_gate.py` passes. Whether the 20-principle table still holds is for a person to confirm; no task changes for it.
- **Open question 2 (owner: coordinator)**: T003 requires F-051's finished branch to be merged here (G3 "Option A"). If it is not, T003 stops with a G01 note.
- Carried from G3, not decided by this stage: DEC-F022-05 (real-store mechanism), DEC-F022-11, OI-F022-01, PA-2, Spectral lint (T001 records `not run`).
- Spectral and gitleaks are not installed locally; T001, T070 and T074 record them as `not run`.

## 6. Changes since last approval

None to G3 files. T002, T003, T071 and T072 may edit plan documents during implement; G3 will then report STALE for them and a person re-approves at the code gate (AGENTS.md).

## 7. Agent self-check

Ran the Tasks list of `prompts/author-self-check.md` and fixed what it found: tests first (each test task precedes its build task, and says what a caller observes); no human-owned file written; each task names ids, files and test; commands use feature number `022`; task numbers in "Dependencies" and "Parallel examples" were checked against the list (T001 to T075, none beyond). No stop events. INJECTION-SUSPECT: none.

## 8. Recommendation

The agent's recommendation, not a decision: **do not approve G4 yet.** Revise the plan for C1 (P21 row and the
screen/state list), which needs G3 re-approval. Then revise tasks for C1, C2, I3 and U1, and re-run `/speckit.analyze`.
Open question 1 above is answered by the analysis: the 1.6.0 changes do affect this feature (C1, C2).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/022-issues-positions-and-message/spec.md` | G2 | `a09a91dedfbf` |
| `specs/022-issues-positions-and-message/plan.md` | G3 | `c06d6ad4a925` |
| `specs/022-issues-positions-and-message/test-strategy.md` | plan stage | `f3b43cf6e870` |
| `governance/approvals/022-issues-positions-and-message/G3.yaml` | 2026-12-15 | `4fb7b4ba94df` |
| `prompts/author-self-check.md` | unversioned | `1bc0523273b1` |
