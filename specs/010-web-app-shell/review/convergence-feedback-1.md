# convergence gate feedback #1

Convergence feedback 1 (product owner, also tech lead and security lead under WVR-001). Not approved yet: 14 original tasks are open because they wait for H2, and converge added T108 to T112. Every decision is below. Build the rest test first, then refresh the G6 pack.

1. H2 is done: governance/approvals/004-sign-in-with-entra/directory-review-GEN-005.yaml exists (outcome approved, seedSha256 7302ecfc…0423). Record its hash in generation-log.json (review.outcome approved, recordSha256), then build T042, T045, T046, T053, T068, T075, T079, T084, T088, T094 and T107.
2. G02 (T109), decided: the board reader is a hub_user_active account whose outcome is not_allowed. Amend F-004's identity-answer-key.schema.json as an additive change: hub_user_active allows signed_in, or not_allowed when the account holds no sign-in role. Bump its minor version and add a test for each case. Do not weaken the existing tests; fix the two failing F-004 tests to the new rule. F-004's G3 for that file is re-approved at this feature's code gate.
3. FR-012 at opening (T108), decided: F-004's sign-in message is acceptable when the backend is down at opening, because it is accurate and no change request is needed. T108 takes the "acceptable" branch: record it, and make T079 test the hub-unavailable message for a backend that goes down after sign-in.
4. T111, decided: accept the PROPOSAL. When the web mode and the backend's mode disagree, the strip says "unknown" (fail-safe; it never names live wrongly). Record it as accepted.
5. T112, decided: keep frame-ancestors on the dev server too, for parity with preview, so the header test runs in both. Record the reason in implementation-notes.md and the H6 hand-off.
6. T110: build as written.
7. T064 and T069 with other profiles: the coordinator runs the SRIH_PROFILE e2e commands at the code gate if your permission policy refuses them. List the exact commands in implementation-notes.md.
8. records-seed-version.test.ts failed once with a DNS lookup error in the coordinator's run. Check that it makes no network call (P-offline). If it does, that is a defect to fix; if not, record it as an environment flake.

No commits (the coordinator commits). Run build, test, lint, type-check, check_residency.py, check_graph_scopes.py and check_traceability.py for 010 (uv run --with pyyaml --with jsonschema).
