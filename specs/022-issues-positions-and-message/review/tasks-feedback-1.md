# tasks gate feedback #1

Revise the F-022 plan and tasks, then re-run analyze. Do not edit any human-owned file. All paths are under `specs/022-issues-positions-and-message/` unless noted.

1. **`plan.md`: P21 (review finding 1, analysis C1).**
   - Add a P21 row to the Constitution Check.
   - List every screen, with its viewports (1280, 1024, 375), themes and named states. The screens are the four new ones, the two dialogs, the version editor and the changed F-014 linked-records section.
   - Re-check `contracts/issues-positions-ui.md` L3–4 against `design/design-system.md`, which exists (analysis I2).
   - Re-run the Constitution Check against constitution 1.6.0. `plan.md` L155 cites 1.4.0.
   - List `plan.md` as a G3 document that needs re-approval. A person or the delegate does that, not you.
2. **`tasks.md`: picture tasks (finding 1).**
   - After T064, add one picture task per screen, for example `tests/e2e/f022-screenshots.spec.ts`. It must run on the started system.
   - Add a task that records the comparison with `design/design-system.md` in `implementation-notes.md`. Each difference is fixed or recorded as a decision.
3. **`tasks.md`: P10 answer-key rule (finding 2, analysis C2).**
   - Add this to "Rules that apply to every task" (near L51): the test counts the answer-key cases it ran and fails when the count is zero.
   - Name the answer-key case kinds that T026, T035, T040, T041, T042, T046, T050, T052 and T053 read.
   - Move the expected values out of the task text and into answer-key cases. This covers T041 (approval numbers, review date), T042 (tamper outcomes), T046 (step 7 end state), T050 (retired and future-dated), and T052 and T053 (who sees each draft).
4. **`tasks.md`: 75 tasks (blocking check).**
   - The limit is 40. Coordinator ruling (DLG-001, most restrictive): do NOT split stories into a follow-up feature and do not drop scope;
     moving scope is the owner's decision. Merge tasks that can be merged without losing any FR, NFR or SC coverage or the
     tests-first order. If the count cannot reach 40 that way, keep the full set and record the count, with the reason, in
     `implementation-notes.md` as an open item for the owner.
   - Update the Coverage table and `traceability.md` so no FR, NFR or SC is left without a task.
5. **`analysis.md`.** Re-run analyze after the changes. It must show 0 critical issues and must not say Blocked.
6. **Worth fixing, in the same pass.**
   - L340: the constitution is 1.6.0, not 1.5.0 (analysis I1).
   - T040: add the open-Draft case and the refusal for a user who is neither owner nor author (analysis I3).
   - T027 and T042: name where the list of service identities lives (F-006 register or the role-rights copy) (analysis U1).
   - T065: name the "Year 8" reading measure, or make it a manual G5 review item (analysis A2).
   - L10–12 and L40: use "Observed in this session" only for runs made this session, or refresh the evidence.
   - Change `tasks.md` only to add or revise tasks. Put any other notes in `implementation-notes.md`.
