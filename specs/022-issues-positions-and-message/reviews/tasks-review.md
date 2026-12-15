# Independent review: tasks gate

Pass: 1

Blocking findings: 2

Reviewed `tasks.md` (75 tasks) and `analysis.md` against E05 and the tasks/analyze items of `prompts/author-self-check.md`. Relied on the G3 record: `check_gate.py --feature 022 --gate G3` → GATE CHECK PASSED (**Observed**). G4 not checked (gate under review). Constitution on this branch is 1.6.0 (header L61), checked directly.

## Blocking
- `tasks.md` (whole file; Rules section L42–66; T034, T039, T049, T066) and `plan.md` Constitution Check: **P21 (constitution L216–237) is not met.** F-022 adds four screens, two dialogs and a version editor and changes F-014's linked-records section. P21 says a screen is built only when pictures of the started system, at the viewports, themes and named states the plan lists, are compared with `design/design-system.md`. The plan has no P21 row and lists no screens, viewports, themes or states (grep for P21, screenshot and viewport in plan.md: no hits). No task takes or compares pictures; T065 runs axe and keyboard checks only. The amendment log (L343) names G3 for the list and G5 for the evidence, so tasks written now would let a screen pass its tests with no picture check. I confirmed `analysis.md` C1. Fix: first revise `plan.md` to add the P21 row and the screens × viewports (1280, 1024, 375) × themes × named states list, and have a person re-approve G3. Then add a picture task per screen, after T064 so it runs on the started system (for example `tests/e2e/f022-screenshots.spec.ts`), and a comparison record in `implementation-notes.md`. Each difference must be fixed or recorded as a decision.
- `tasks.md` L51 and the seeded-record test tasks T026, T035, T040, T041, T042, T046, T050, T052, T053: **P10's answer-key rule (constitution L165–167, amended 1.6.0, whose gate is "G4 (tasks name the answer-key cases)") is not applied.** L51 says tests compare with the answer key. No task says the test counts the answer-key cases it ran and fails when the count is zero. Several tasks put expected values in the task text instead of naming answer-key cases: T041 (approval numbers, review date), T050 ("the retired one and the future-dated one do not"), T052 and T053 (who sees each draft), T042 (tamper outcomes) and T046 (step 7 end state). Fix: add the count-and-fail-on-zero rule to "Rules that apply to every task". Name the answer-key case kinds each listed test task reads. Confirms `analysis.md` C2.
- `analysis.md` L1 and L74: the analysis report itself says **Blocked** with 2 critical issues, and its own next actions are to revise the plan and tasks and re-run analyze. The tasks have not been revised since. The two blocking items above are those same two issues. A person must not approve G4 on a report that says Blocked. Fix: after the two fixes above, re-run analyze so it shows 0 critical.

## Worth fixing
- `tasks.md` L340 says constitution "1.5.0 on this branch" (it is 1.6.0), and `plan.md` L155 cites 1.4.0. Correct the Sources row and re-run the plan's Constitution Check against 1.6.0 (analysis I1).
- T040 (and test-strategy T-APR-10): `spec.md` Story 3 sc. 18 and plan DEC-F022-01 item 2 say a change of title, type or issue goes into an already-open Draft (owner or author only). T040 tests only the "new Draft" case and the In-review refusal. Add the open-Draft case and the refusal for a user who is neither owner nor author (analysis I3).
- T027 and T042 (also spec FR-009 and SC-004): "each listed service identity" has no named source. A test cannot cover every identity without the list. Name where the list lives (F-006's register or the role-rights copy) in both tasks (analysis U1).
- T065: "the screen words read at about Year 8" has no measure, so the check cannot fail repeatably. Name the measure or make it a manual G5 review item (analysis A2).
- `contracts/issues-positions-ui.md` L3–4 says no `design-system.md` exists. `design/design-system.md` exists. Re-check the UI contract against it as part of the P21 fix (analysis I2).
- `tasks.md` L10–12 and L40 say "Observed in this session" about earlier runs. Keep that label only for runs this session shows, or refresh the evidence when tasks are revised.

## Checked and found sound
- Test-first order: every build task has a test task with a lower number (Dependencies section agrees with the task list). Test tasks state what a caller observes (replies, refusals, counts), not "the function exists".
- E05 check 1: every FR, NFR and SC has a test task in the Coverage table; `traceability.md` reports 0 requirements without tasks and 0 unknown IDs.
- E05 checks 2, 3 and 4: no skipped or weakened tests. Unhappy paths are covered (faults, `log_unavailable`, `outcome_unknown`, 409 reasons, 412, input limits, no-delete). The refusal and the grant are both tested (T014, T040–T042, T053, T059).
- E05 check 5: connector contract, five fault types (T012), mode refusal outside simulated mode, request-id passthrough and the nothing-lost-on-failure cases are covered.
- E05 check 6: synthetic data only, built from the generator, with no hand-written fixtures (L52–54); safety check SAF-F022-01 in T020 and T022.
- E05 check 7: sandbox-only checks are listed in T071 for a person; no connector goes live.
- No task writes a human-owned file. CI is under `pipeline/proposed/` (T069), the plan documents T071 and T072 touch are listed for re-approval, and `tasks.md` is changed only by ticking boxes (L65). No new packages (L59).
- Each task names its requirement IDs, files and test. Commit format and parallel and dependency lists match the task numbers.
- Served-when-started (P10): T063, T064 and T004 cover the start path and probe.
- Assumed defaults for the approver: PA-1, PA-4, DEC-F022-12 and others are accepted in the G3 notes; none contradicts a source.
