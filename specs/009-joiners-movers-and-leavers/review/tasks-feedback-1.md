# tasks gate feedback #1

Tasks feedback 1 (product owner, also security lead and architect under WVR-001). Not approved: the three blocking findings of reviews/tasks-review.md pass 1 are real gaps (one weakens security logging; two leave success criteria untested). Every decision is made below, so this is one pass: apply it all, in the foreground (never a background subagent), keep tasks.md within 60 tasks (extend existing tasks; add a task only if there is no fitting one), and stop at G4 again.

Blocking, decided:
1. T016 (FR-015, SC-012, CON-01 delta section 7): run the five SIM-MCK-05 fault cases for BOTH listGroupMemberAccounts and getUserAccount. For getUserAccount: down -> unavailable after 1 + 3 requests; throttled -> waits at least Retry-After; bad_data -> 1 request, not retried; slow -> succeeds; duplicate -> one account; 404 -> not_found, not retried. Split throttled into two cases for both reads: 429 within retryLimit -> success; beyond -> throttled.
2. T046, T048, T052 (SC-009, FR-019 item 10): T046 runs every-change-kind.yaml AND every elevation file through the engine and asserts 100% actual = expected in each run report. T052 names the never-approved elevation scenario as ELV-01's source (0 records, 0 CON-05 calls). Drop [P] on T052 (it depends on T048).
3. T025 and T029 (FR-011 sentence 4, NFR-SEC-L01): assert that each refusal (membership_unconfirmed, account_disabled, token_predates_change, and the 503 outcome) writes exactly one F-004 FR-011 log entry with the data-model section 3 reason and the request identifier, and no name, address or token. The 503 path is new code beyond F-004's AuthOutcome (401 | 403); test it directly.

Worth fixing, decided (apply in this pass):
4. T015: the request identifier reaches CON-01 diagnostics and the identity mock log as client-request-id for both new reads.
5. T056: copy the connector and mock delta rows into the F-004 files as the deltas say.
6. T007 GEN-03: assert seededBackends holds SYS-001 on change entries and SYS-012 on elevation entries (FR-021).
7. Task-format note: record each first failing run (command and failure) in implementation-notes.md as Observed evidence (P10).
8. T028 ROLE-01: name the pack user and answer-key entry it uses (an acting_role change if the pack has no lasting role-group change).
9. T001: add to the preconditions services/background/src/adapters/access-decision-source.ts, F-006's ring-fencing-surfaces.ts and tests/security/access-ring-fencing-pack.test.ts (they arrive when the coordinator merges F-006 into this branch before implement, DEC-F009-06).
10. Coverage row FR-019: add T046. T005: cite the baseUrl pattern in contracts/environment-profile-directory-pickup.schema.json instead of "any other host pattern".

Decided: SC-007 and FR-025 "exactly one" mean exactly one per replica when hosted (the G3 replica decision); the single-replica suite asserts exactly one. Record this as a spec change for the next revision in spec-changes.md; no task change.

Carried at the plan gate and still binding: the four plan-document fixes of the plan approval (relay token source, 400 on two relay routes, data-model section order, disabled-account notes) are in T002 and T003 (Observed by the coordinator); keep them.
