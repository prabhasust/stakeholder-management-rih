# tasks gate feedback #1

Tasks feedback 1 (coordinator agent under DLG-001 and the product owner's batch instruction of 5 Dec 2026). This decides the blocking finding and every worth-fixing item in reviews/tasks-review.md. Apply all of it in this round; keep 40 tasks or fewer.

Blocking, decided:
1. T002 must not edit spec.md (it would make G2 stale for every later stage). Remove the spec.md edit from T002. Record the Story 1 scenario 8 wording ("when the listed size is already above the ceiling") in implementation-notes.md as a pending spec change, for re-approval of spec.md at the code gate (G5). T002 keeps only its non-spec edits (plan header and G2 note wording).

Worth fixing, decided:
2. T022 and T025 are not [P]: T025 runs after T022 (shared test file and harness). Update "Parallel opportunities".
3. T023 and T026 add a health() stub that returns unavailable; T033's T-HLT-01 then replaces it.
4. T001: fix only syntax or schema errors that stop a file parsing. Any change to an operation, field or response of an approved contract is a stop: record it in implementation-notes.md and stop that task.
5. T038 records FR-019 / US7-s5 as Partial; the web-app hop is carried by F-018.
6. Add the missing scenario IDs: US7-s1, s2, s3, s9 on T007; US7-s8 on T006 and T001; US7-s4 on T038.
7. T010 reads the opted-in counts from T004's recorded value or the answer-key summary; T020 checks the summary matches the seeds.
8. T012: state that OM-07's refusal is tested in T014 and its grant through mail.send, and add the missing OM-04 refusal case.
9. T003 refreshes the spec.md row in test-strategy.md "Sources used" to the approved hash.
10. Pack version (analysis R1): decided "next minor at merge" (DEC-F017-14); the implementer re-runs T004's base reads before T016.
11. I2 and I3 are accepted as decided design (recorded in the G4 approval): the calendar port has 10 operations (answerAddressCheck added), and removeSubscription and answerAddressCheck carry no opt-in state.
12. P-T1 / DEC-F017-23: the 1,000 ms per-lookup limit stands as a Proposal; the architect confirms it before G5.

Anything else: apply the most restrictive option and record it as an assumption. Then rerun the self-check.
