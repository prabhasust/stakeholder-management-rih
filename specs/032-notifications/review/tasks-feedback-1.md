# tasks gate feedback #1

F-032 tasks gate, round 1: rejected by claude-coordinator under DLG-001. The independent review found 5 blocking items, and analysis.md has 1 CRITICAL finding (C1, the same as blocking item 1). Fix all of them. Edit only tasks.md and analysis.md in this round. Do not edit plan.md, test-strategy.md or any other G3 plan document now; where a plan document must change, add a task that makes the change during implement, and list that file in the G5 pack as a plan document for re-approval. This keeps the approved G3 documents unchanged at this gate.

Blocking rulings:
1. P21 pictures (T074, T085, and T-PIC-01): T074 and T085's record step must cover all seven states in plan.md:134: loading, empty, unread, all read, error, capture summary shown, and risk escalation fixed. The pictures come from the system started by `npm run start:local`, in the light theme of design/design-system.md. Add a task that brings test-strategy.md:52 (T-PIC-01) into line during implement.
2. T055 and T056 against T064: split each test into two parts. The Phase 5 part covers the mock and the sending job; T064 records only these parts as passing at the end of Phase 5. The closing part covers the doors and one delivery of each of the 6 kinds; it runs after Phase 11 (in T108 or a new closing task), and the pass is recorded there. Do not wire any path by hand to make a test pass early.
3. OI-F032-SVC-OUTBOX (the notification-send job): the owner approved the SYS-006 lines in chat on 18 Dec ("Approve both": consulted users in the reminder read, and the notification delivery use). The catalogue record is being committed on the base by the owner. Keep T035/T107, T051, T053, T054, T056, T086, T090, T093, T096 and T104 as normal tests. Add one line to the hand-offs and to each of those tasks: they depend on the SYS-006 notification delivery line. If the line is not on the feature branch when a test runs, record that test as expected-blocked (as T097 is) and never count it as passing. G4 will not be approved until the line is on the base and merged into this branch.
4. plan.md:476: add an implement task that changes this line to "six operations on five paths", consistent with plan.md:46 and T080. List plan.md in the G5 pack as a plan document for re-approval.
5. CR-F032-03 (T099 and T100): add F-021's TS-15 and TS-16 answer-key expectations for consulted recipients, and the `readReminderConsulted` read in CON-08 in connectors/record-store/ (RS-23). Write the tests first and record a failing run before the build. Never weaken an F-021 test to make it pass.

Worth fixing (all ruled; do them in this round):
- Reminder time zone (T096, DEC-F032-10): the spec wins over the plan (A4 order of authority; spec A-02). T096 reads the hub's configured time zone setting. No client-specific place name in code (P16). Add an implement task that brings plan.md DEC-F032-10 and data-model.md lines 32 and 120 into line, listed for re-approval at G5.
- Probe doors (T044, T106): keep one registration, after T080. Remove it from T044.
- Use the spec's IDs BRU-08 and BRU-12 (not BRU-008, BRU-012).
- T111 and T112 write the same file: remove [P] from T112.
- Tags: T110 is tagged FR-027 and SIM-MCK-12; correct T120's tag; add FR-013 to T105, to match the coverage table.
- T084 and T114: fill in the file paths where the plan names them; where it does not, keep "to be found" and keep the G4 pack's disclosure.
- T097: state in tasks.md that FS-COM-02 stays expected-blocked until OI-F032-CONSULTED closes (it closes with the same SYS-006 record as item 3), and mark the coverage row "Covered (blocked until OI-F032-CONSULTED closes)".
- Sandbox tests (E05 check 7): add an implement task that marks the tests a person runs in sandbox in test-strategy.md.
- Regenerate analysis.md after the fixes; the count lines must match the findings table.

Size: 121 tasks is over MAX_TASKS 40. Keep the task list whole. Do not split stories into a follow-up feature in this round. The size decision is held for the owner and is recorded at the gate, not by you.

Test values: do not write any value that looks like a credential (no realistic tokens, keys, passwords or connection strings), even in tests or fixtures. Use obvious fakes such as "test-token-not-a-secret".
