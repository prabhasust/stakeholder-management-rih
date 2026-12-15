# tasks gate feedback #2

Coordinator under DLG-001 (most restrictive). Not approved. Fix these, so that only the owner's scope choice is left at the next tasks gate. All paths under specs/022-issues-positions-and-message/. Do not edit any human-owned file.

1. Picture widths (OI-F022-TASKS-03): use the design-system section 11 widths, 1440, 1024 and 390, in plan.md P21, contracts/issues-positions-ui.md and every picture task. Record the change in implementation-notes.md.
2. plan.md P21 row: say "pending G3 re-approval" for the screen list, not "PASS at plan".
3. T076 to T084: remove [P] from tasks that edit the same file, and make each one name the test that must fail first.
4. T066 and T068: add the step that re-runs the screenshots and updates the T085 table.
5. T021: name its contract-file route, and say which T020 tests wait for T021.
6. Re-run analyze; it must show 0 critical issues.

Not to be changed in this revise (owner decision): the task count. Do not split stories into a follow-up feature and do not drop scope. Keep the full set and keep OI-F022-TASKS-01 open for the owner, who either accepts the count or chooses the scope to move.
