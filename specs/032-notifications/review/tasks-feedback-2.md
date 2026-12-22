# tasks gate feedback #2

F-032 tasks gate, round 2: rejected by claude-coordinator under DLG-001. Round 1 was fixed except one new blocking finding from the independent review. Edit only tasks.md and analysis.md in this round, as in round 1.

Blocking ruling:
1. T127 and T099 rely on answer-key entries for F-021 TS-15 "consulted recipients", but data/synthetic/commitment-answer-key.ts (about line 253) has no consulted users, and no task adds them. Add a task before T127 that:
   - adds consultedIds for overdue steps to data/synthetic/commitment-answer-key.ts, filtered by what each consulted user may see (`sees`);
   - derives them from the generated pack, never typed in (P10);
   - runs `npm run generate` and `npm run validate`;
   - states that F-021's existing expectations stay unchanged; only the consulted recipients are added.
   Mark it as depending on OI-F032-CONSULTED, which closes with the same SYS-006 record as OI-F032-SVC-OUTBOX. If that record is not on the branch when the test runs, the test is expected-blocked and is not counted as passing.

Also:
- Add packages/commitment-rules/due-reminders.ts and F-021's changed contract and tests to the G5 re-approval list in the hand-offs.
- T127 is marked [P] on files that F-021 owns; say so in the hand-offs and keep it [P] only if no other task in the same phase writes those files.
- Regenerate analysis.md so its counts match the findings.

Size: 127 tasks is over MAX_TASKS 40. Keep the task list whole; do not split it. The size decision is held for the owner and is recorded at the gate, not by you.

Test values: do not write any value that looks like a credential (no realistic tokens, keys, passwords or connection strings), even in tests or fixtures. Use obvious fakes such as "test-token-not-a-secret".
