# convergence gate feedback #4

Convergence feedback 3 (product owner, also architect and security lead under WVR-001). Not approved: T104 to T107 and T124 are open.

1. CR-F008-03 is approved. F-008 carries the four Dataverse tables (srih_elevationrequest, srih_elevationstep, srih_securityeventoutbox, srih_readcursor) as data-model.md section 2 defines them. Add them to the records mock (CON-08, mocks/record-store) and its contract the same way F-005 defines its tables, with the same access rules (the hub service may create, read and update as the CR says; no delete). F-005 is closed, so its G3 is not reopened; the change is recorded in F-008's plan and re-approved at the code gate. Write the decision line in change-requests.md.
2. Build T104 to T107 test first: write T104, record it failing, then T105 to T107 until it passes. Then T124 (fill the adapter rows held in T117, T118 and T122).
3. Role identifiers: F-006's spec is approved with the identifiers engager, relationship_owner, se_lead, approver, data_steward, executive, hub_administrator, compliance_reviewer, support_admin. Replace the placeholders ust_support_admin and compliance_reviewer in the elevation routes, staff accounts, tests and documents with support_admin and compliance_reviewer.
4. Traceability: for each of the 10 requirements no test cites, either cite it from the test that really covers it, or record in implementation-notes.md how it is evidenced (document, script or a later feature). Do not add citations to tests that do not cover them.
5. Commits: follow the apply-feedback prompt (no commits); the coordinator commits the working tree.
6. Checks: build, test, lint, type-check, check_residency.py, check_graph_scopes.py and check_traceability.py for 008. Spectral is not installed; say so. Refresh the G6 pack.
