# Test Strategy

- Unit: placeholder modules and local-start aggregation.
- Contract: none; F-001 has no external interface.
- Simulation: none; no mock service or external system is implemented.
- End to end: fresh checkout runs build, lint, type-check, test and local start.
- Pipeline: push and pull-request triggers and independent job failures.
- Security: gitleaks and synthetic-data review.
- Not applicable: accessibility, performance, AI and ring-fencing of business records.

Tests are written first and names cite requirement IDs. No real personal or synthetic fixture data is used.

## Acceptance tests

- **CHK010/CHK011/CHK013:** From the repository root, run `start:local` with one successful and one failing runnable placeholder; verify it exits non-zero, attempts the remaining placeholders, and prints a success/failure summary for every placeholder to standard error.
- **CHK012:** F-001 has no timed startup acceptance test; a later feature that introduces a runnable process must add a readiness timeout test.
- **CHK019:** Execute pipeline test cases for success, failure, cancellation, timeout, skip and unable-to-start; verify that every non-success state is visible and is not reported as a successful run.
- **CHK020:** Configure build, lint, type-check and test as required merge checks; verify a merge is blocked for failed, cancelled, timed-out and unable-to-start checks.
- **CHK021:** Run a simulated fork pull request and verify all checks are secret-free and read-only, and no credential or external system is available.
- **CHK030:** F-001 has no runnable process lifecycle test. Coverage is deferred to the first feature that implements runnable placeholders.
- **CHK032:** Push or update a pull request repeatedly in quick succession; verify each event produces an independent run and no event is deduplicated.
