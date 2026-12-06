# pr gate feedback #1

PR feedback 1 (product owner, also architect, security lead and tech lead under WVR-001). Not approved: the pr review has one blocking finding, and three requirement gaps must be fixed before merge. The coordinator observed: type-check, lint and build pass; 2,821 tests pass; residency and Graph scopes pass; traceability fails on 9 requirements.

Fix before merge:
1. Test-first (P10). Add one table to implementation-notes.md listing every task with no assertion-level red run: task, evidence kind (none, import-level or retroactive) and disposition. Decided: for the behaviour-critical tasks T063, T067 to T071, T089 and T104, break the implementation on purpose, run the test, record the assertion failure, restore the code and record the pass. Accepted as they stand, with their evidence kind recorded: T005 to T007, T041 to T048, T062, T064 to T066 and T093. Copy the table into the G6 pack.
2. Sensitivity of forwarded audit events (FR-016, FR-021). Do not forward any event labelled hub/general by default. forward-audit-events must supply a classifier that reads the referenced record's scope and sensitivity on the server through CON-08. When the record cannot be read or found, label the event with the most restrictive sensitivity and say so in the event detail code. Never fall back to general. Write the test first: a read of a restricted document reaches the monitoring mock labelled restricted, and an unknown record is labelled restricted.
3. Refusals are audited (FR-010). In elevation-routes.ts, readOne for another caller's request and endEarly for another caller's elevation must write access.denied with door and requestId. The reply stays the same 404. Test first.
4. Role identifier. Rename hub_admin to hub_administrator everywhere (AdminRole, staff persona, adminRole= detail value, the admin-restricted-read rule and its tests and documents). F-006 approved that identifier. Test that the rule fires for hub_administrator and support_admin.

Small fixes, also now:
5. F-005 contract record-store-webapi.openapi.yaml: the four entity sets are additive, so the version becomes 1.1.0. Update the test that pins it.
6. Look-then-write in the adapters. The records mock enforces the alternate key: a second create with the same key is refused as a duplicate. The adapters treat that refusal as "already written". Add the alternate-key step to infra/dataverse/proposed/srih-security-tables.md as required. Test two concurrent writers: exactly one row.
7. SYS-011 list routes send 503 while the mock is down, as the contract says. Adjust the tests.
8. BFF in-memory maps in elevation-routes.ts: drop entries older than their window. A replayed Idempotency-Key with a different body gets 409 with a problem detail. Declare the 409 in the contract and test it.
9. SIEM address: the setting holds the base address without a path. Fix the sample in threshold-rules.test.ts.

Accepted, record only:
- The 9 requirements no test cites (FS-ACC-07, FS-ACC-08, FS-DOC-04, NFR-DAT-04, NFR-INT-01, NFR-INT-02, NFR-RF-05, NFR-SEC-L04, NFR-SEC-S08) are accepted with the carriers in implementation-notes.md. The check stays failing, so say so in the G6 pack.
- The run-manager/status circular dependency is accepted and goes to the next replanning.
- Spectral and gitleaks are not installed: scan stays "not run", never ticked. The foundation secret-scan test is the evidence.
- Stale G2, G3 and G4 documents are re-approved at this gate. For each changed plan document (plan.md, research.md, threat-model.md, the two F-008 contracts and the F-005 contract), add one line to the G6 pack saying what changed and which decision required it.

No commits (the coordinator commits). Run type-check, lint, build, the full test suite, and check_residency.py, check_graph_scopes.py and check_traceability.py for 008 (they need: uv run --with pyyaml --with jsonschema). Refresh the G6 pack.
