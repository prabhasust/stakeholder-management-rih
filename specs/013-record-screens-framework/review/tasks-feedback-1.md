# tasks gate feedback #1

Tasks feedback 1 (product owner, also architect, tech lead and security lead under WVR-001). Not approved: the three blocking findings of reviews/tasks-review.md pass 1 are real (two tasks cannot pass in order; a save fault mode and a threat-model control have no test). Every decision is made below, so this is one pass: apply it all in the foreground (never a background subagent), keep tasks.md within 40 tasks (extend existing tasks), and stop at G4 again.

Analyze (W1, stop note 2026-12-04-013-analyze-g2-g3-stale.md): option 2. The G2 and G3 STALE results are expected: they come from the changes the G2 and G3 approvals told you to make, and this gate re-approves them. Run /speckit.analyze on the current files and write analysis.md; do not stop on those STALE results.

Blocking, decided:
1. Order: T029 says "T028 passes except the TS-17 direct door call, which passes at T031"; add that call to T031's done line. T027 says "the list part of T026 passes"; T029 says "the record-page part of T026 passes".
2. T030 (TS-25, SC-005, FR-025): add the records mock down and bad-data modes. For each mode assert the message from record-door-conventions.md, the input kept on screen, the record unchanged in the mock, and no "Saved".
3. T017 (T-16 control): for each of the three read doors, one over-limit call per limit (pageSize 101, more than 30 fields, more than 5 filters, a body over 4,000 characters, a search past 10,000) -> 400 bad_request naming the field with no store call in the mock log; and a flood -> 429 with Retry-After.

Worth fixing, decided:
4. W2: T001 also asserts that F-006's scope-change door replies with type urn:srih:problem:outcome_unknown for a slow or throttled scope change (failing first). T002 updates the expected type in the skipped test at tests/integration/access-scope-change.test.ts:282-292 (CR-F013-02 part B); note the existing describe.skip in implementation-notes.md. Correct A-T2 in the G4 pack.
5. W3: T016 asserts a read door returns only the fields asked for (FR-032); T024 asserts the list asks the backend only for the columns it shows (FR-008, NFR-PERF-10).
6. Any other worth-fixing item in the review: apply it if it is a test assertion or a task-text fix; otherwise list it in implementation-notes.md for the code gate.
