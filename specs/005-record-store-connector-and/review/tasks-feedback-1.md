# tasks gate feedback #1

Decisions by the product owner, who also holds the tech lead and architect roles under WVR-001.

DEC-F005-05, request limit: the catalogue has no limit for SYS-006, so Story 6 scenario 10 and P-RATE-01 move to F-036. T086 builds only the limiter and its unit tests, with a test-only limit from a fixture. Remove every "if no value by G4" wording.

DEC-F005-15, the seven vendor facts marked Confirm: they are confirmed against the vendor's documentation before the first sandbox run, not before G4. This replaces the earlier decision. The records mock is built to the shapes the connector specification states; each fact stays marked Confirm there, and T085 lists them as checks for the person who runs sandbox mode.

Base branch: the base branch has been merged into this feature branch by a person, so the three packages of T003 are already installed with the pins the plan names. T003 does not install: it runs npm ci, confirms the three packages and their versions, and confirms npm run build exits 0.

Task fixes:
1. T016 asserts that the count of seed items per table equals the pack's count per table, fault fixtures excluded, in both directions; a short seed fails it. It also asserts that every new hub-record text item has a writing-audit entry.
2. Ordering: move T055 before T054 and make T054 depend on it; say that the T-OPS-10 part of T043 passes after T066.
3. T057 reads a hub-wide reference row as every seeded user, including the support administrator with no scope. Note in implementation-notes.md that writing reference rows belongs to F-006 and F-034.
4. T078 adds a case where the connector refuses a server that offers only TLS 1.1, or tests the minimum TLS setting it relies on.
5. T077 uses the wording of connector-specification section 6: 500 ms doubling with jitter.
6. Correct the stale text: the current spec hash in plan.md, and the statements that the catalogue change and the import rule are missing.

Apply every other item under Worth fixing in reviews/tasks-review.md and the findings of analysis.md.

Regenerate analysis.md and the G4 pack so hashes and counts match the current files.
