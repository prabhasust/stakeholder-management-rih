# tasks gate feedback #1

G4 (tasks) returned for one revision for F-026 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001, 10 Dec 2026.

Blocking (review pass 1):
1. T028: FR-011 and threat T-10 refuse three roles (hub administrator, compliance reviewer, UST support administrator). Test all three, not admin only, so SC-006 and the refusal half of the access rule are proved for each.
2. TS-01: no task checks that every reply of TS-02 to TS-15 validates against its schema with undeclared properties refused. Add that check to the door tests (or one task that runs it over every door reply), green before the board and list are built.

Also fix (Worth fixing of the review):
3. Add tasks for the two e2e specs test-strategy.md names (accountability-states.spec.ts, accountability-open-record.spec.ts) to T030 and T029.
4. T020: add the hidden direct read check: GET for a hidden id (for example ACV-CANARY as engagerGeneral) answers the same as GET for a random id (FR-010).
5. Make T020 and T026 agree on when T020 is green (T026).
6. T008 and T051: define logged as every restricted row the store returned for that request, as R-11 says.
7. Tag other features requirement ids with their feature (for example F-050 FR-030), so a commit never cites an FR F-026 does not have.
8. T044: put the paired column totals in the answer key (existing views entries in T008), as the G3 note asked.
9. T001: say a contract fix is listed and re-approved at the code gate.
10. NFR-002: add a reading-level check of accountability-messages.ts, or list it as a code gate review item.
11. T059: a threat with no run test is reported as not run.
