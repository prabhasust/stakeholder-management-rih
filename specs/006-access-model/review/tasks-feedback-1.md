# tasks gate feedback #1

Tasks feedback 1 (product owner, also security lead, tech lead, architect and compliance owner under WVR-001). Not approved: four blocking findings remain. Decisions below; fix tasks.md (and the plan or spec lines named) and refresh the G4 pack. Plan and spec lines changed here are re-approved at this gate.

0. C1 is resolved. The coordinator merged the base branch into sdd/F-006 (cc39da7). Constitution 1.2.0 is now in force on this branch, approved at G1 on 2026-12-03 (governance/approvals/project/G1.yaml). P6 now allows the create-only service identity for access-log entries and count-only queries. Re-run analyze and cite 1.2.0 in the P6 row and in T002 and T103. F-008 is merged on this branch too: use its real code, not assumptions (A-10 no longer applies).
1. F-005 tests (access-plants.test.ts, records-mock-access-decision.test.ts): name both files in a task. Rewrite their two-persona assertions to the seeded-user model on purpose, and record it in implementation-notes.md as a planned change. Every rewritten assertion keeps a grant case and a refusal case, so nothing is weakened. Drop "F-003 and F-005 generator tests unchanged" from T035 where it is no longer true.
2. Repair event: do not add a SIM 5.2 type. Send the repair as admin.action with the detail repair=restore or repair=map-repair-group. The hub log entry stays access.repair. Fix data-model, T013, T066 and T076, and make sure SC-016 still counts four types.
3. FR-009 owner: the records mock exposes each record's owning team. T055 asserts that each record's owner is the owning team for its scope and level, with a refusal case (a record owned by the wrong team is flagged). Add "record owner = owning team" to the sandbox hand-off.
4. DEC-F006-10 is approved here: add the optional property identity.repairAdministratorGroupId to F-004's environment-profile.schema.json as an additive minor change. F-010 (ahead of this feature) moves that schema to 1.1.0; F-006 takes the next minor (1.2.0). If F-010 has not merged when T073 runs, edit in place, state 1.2.0, and the coordinator reconciles at merge. Record the decision in plan.md and in the G4 pack.

Also now (worth fixing):
5. T024: state the exact entry count read from sys-001.json, say whether the two board-report-reader accounts are inside the 43 hub_user_active, and do not double-count them.
6. T100: first run it with a fixture that makes one outbound call and see it fail, as T099 does.
7. T092 / FR-036: F-008 is merged, so use its rule: only the requester ends their own elevation. Assert that every other role is refused.
8. Fault modes: add countRecords timeout and throttled cases through the impact route (T010). Add changeScopeAndSensitivity timeout and throttled cases (T068): it is not retried, and the outcome is reported as unknown.
9. SC-016's F-008 clause: F-008 already uses the F-006 role ids (merged). Cite that in T111 as evidence; no new work.
10. T069 also plants a column-profile difference. T099 notes that the 11th refusal reason is not_found (R-13). T004 also refuses node:tls, undici and global fetch.
11. Defaults Q1 to Q9 are confirmed as applied.
