# tasks gate feedback #2

Tasks feedback 1 (product owner, also security lead and architect under WVR-001). Not approved: two blocking findings and the CRITICAL C1. Decisions below. Plan documents and spec lines that change because of them are re-approved at this gate; list each change in checklists/spec-changes.md and in the G4 pack.

Note: the coordinator has merged the base branch, F-008 included, into sdd/F-007 (64b5000). T002's stop condition is now met: record F-008's real audit mock shape, and let T019 count the seed files in data/synthetic/seeds/ rather than use a literal.

1. C1, decided by the order of authority: the baseline wins. The cross-scope move removes the old item as the signed-in user, never as the service. The service identity stays limited to folder set-up, as integration-simulation-spec 3.2, SIM-CON-06, NFR-SEC-A11 and the SYS-004 catalogue row say. A user who cannot delete in the old folder cannot move the file out of it: the move is refused before the copy with a clear "not permitted" answer, and no copy is made. Keep the hubDocumentId prefix check as a second guard. Update spec FR-006/FR-008 and clarification D3, ADR-003, the plan P6 row, the port contract and threat model, and tasks T053, T058, T062, T064 and T078. Add failing tests: a user without delete in the old folder is refused before any copy, and the service identity is never used for a removal. No baseline change request is needed.
2. Audit for documents (T071, T075, FR-034, FS-ACC-08): decided. The documents mock records an audit event in the SYS-010 mock's per-run store, through the shared mock run, for every read, write, move and label change, with the request id. This mirrors SharePoint feeding the Microsoft 365 audit log. Add it to mock-specification.md, use the event shape F-008's merged SYS-010 mock already defines, and add a build task before T071. T071 then reads the event through CON-12. Remove "fix the gateway wiring if T071 fails".
3. Contract lint: Spectral is not installed. Its deadline moves to G5; record that in plan P5 and the G4 pack.
4. Confirm by hash in the G4 pack: test-strategy.md, connector-specification.md, mock-specification.md, ring-fencing-residency.md, nfr-verification-plan.md, privacy-assessment.md and ADR-001 to ADR-004.
5. SC-013 ("zero label calls by F-018 or F-024") goes into T089 as a hand-off check.
6. Story 4 scenario 20: the mock sends no change notifications (DEC-F007-09). Reword the line in the spec.
7. T006: state that the TLS 1.1 refusal case goes green only once T045 exists, or move it to Phase 5.
8. Add first-failing-run rows for T009, T046, T047 and T048 that point to the tests that cover them.
9. The held-move field names follow F-006's approved plan (DEC-F006-21, srih_incompletemove).

Run the analyze checks again and refresh the G4 pack.
