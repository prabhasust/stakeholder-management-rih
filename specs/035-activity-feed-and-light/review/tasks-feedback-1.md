# tasks gate feedback #1

G4 (tasks) returned for F-035 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001, 10 Dec 2026. Tasks review pass 1: 2 blocking; analysis 0 critical. Change only tasks.md (and analysis.md if re-run). Coordinator decisions:

1. Kept reply after lost access (C1, T033): add a failing-test clause to T044, T057 and T062: send the write, remove the caller access, send the same key again; expect the one 404 body, an access-log entry and no kept reply.
2. Mention outcomes (I1, FR-023, Story 6 sc. 8, SC-007): the approved spec outranks the plan (A4 order). Every mention, with each colleague outcome sent or not sent, is written to the change history as the spec says, and the not-sent outcome is also kept in the F-006 access log. T007, T030 and T057 assert the change-history entry for a not-sent outcome. Record this in tasks.md as a coordinator decision; the data-model 3 and R-15 lines are corrected at the code gate.
3. DEC-F035-04 (G1): CR-F035-06 is accepted as written (option a) by the coordinator as product owner delegate. T004 records this and does not stop.
4. DEC-F035-05 (C2): the writer identity of the activity table belongs to the security lead, which is not delegated. Interim: option (a), the table written as the user in the change set, as the plan says; it adds no new identity or privilege. The security lead confirms at the code gate; if (b) is chosen, T009, T018, T034, T037 and T038 change. Say this in the DEC row.
5. Also fix: T046 and T058 use Follow and Mention on feed items (G2); T036 checks the header notifications control stays absent (G4); a leaver-author FEED-1 case in T021 and T035 (G3); the DEC-F035-05 row names T017, T018, T034, T037, T038 (I2); T075 names the UST sandbox as the target.

Change nothing else.
