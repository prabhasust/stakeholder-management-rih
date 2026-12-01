# Independent review: convergence gate

Pass: 1

Blocking findings: 5

## Blocking
- `governance/approvals/003-synthetic-data-pack-and/G5.yaml`: the G5 approval record is absent, so `check_gate.py --gate G5 --feature F-003 --no-chain` fails. Fix: obtain the G5 code-owner review and approval record before convergence is approved.
- `specs/003-synthetic-data-pack-and/tasks.md`, Phase 7 T060 and T062: the threat model's prompt-injection and source-trace thresholds are stated, but the dedicated executable assertions are absent. Fix: add tests that enforce the pass and fail criteria in `specs/003-synthetic-data-pack-and/threat-model.md`, then complete T060 and T062.
- `tests/integration/seed-ring-fencing.test.ts`, lines 5-8: the test proves permitted-viewer metadata only and performs no denied-view or credential rejection check. Fix: add explicit allowed and denied 401/403 assertions and obtain person-run sandbox evidence for real access enforcement.
- `specs/003-synthetic-data-pack-and/tasks.md`, T057 and T061: strict residency remains unresolved for 12 catalogue entries, and T057 is incomplete. The strict check observed 12 unrecorded locations and no region problem. Fix: follow the convergence feedback: remove T061, run residency in non-strict mode, record the 12 unrecorded catalogue entries as an open item for the product owner, and update T057.
- `specs/003-synthetic-data-pack-and/uat.md` and `governance/packs/003-synthetic-data-pack-and/G6-pack.md`: the convergence UAT scenarios and G6 evidence pack are absent. Fix: draft `uat.md` from the acceptance scenarios in `spec.md` and prepare the G6 pack for the human approvers.

## Worth fixing
- `specs/003-synthetic-data-pack-and/tasks.md`, T057 and Phase 7 T061, and `specs/003-synthetic-data-pack-and/review/convergence-feedback-1.md`, lines 1-3: the tasks still require strict residency and processing-location recording although the feedback explicitly requires non-strict residency and a human-owned open item. Fix: reconcile tasks.md with the approved feedback.
- `tests/integration/connector-seed-fault.test.ts`, lines 3-8: a fixed seed count is asserted instead of deriving targets and exclusions from the integration catalogue. Fix: derive count and SYS IDs from `governance/semantics/integration-catalogue.yaml`, with the approved SYS-011 and SYS-012 exceptions excluded.

## Checked and found sound
- Baseline verification passed: `python3 governance/scripts/check_gate.py --baseline` reported `GATE CHECK PASSED`.
- Graph scope validation passed with 0 problems.
- Test suite passed: 44 test files and 75 tests.
- Lint, type-check and build passed.
- FR-001 through FR-022 and FR-024 have implementation and tests; FR-021 is appropriately deferred.
- FR-023 has audit-completeness and answer-key isolation implementation and tests, although the dedicated prompt-injection and source-trace assertions remain a blocking gap.
- NFR-002, synthetic-package boundaries and answer-key isolation are covered by passing tests.
- NFR-003 is implemented as mock/static evidence; this review found no claim that it proves real access.
- SYS-011 and SYS-012 are excluded as approved scripted exceptions.
- No live connector, client tenant, external AI runtime or real person data was used.
- The build remains repository/static and simulated, so evidence for real access, Graph limits and ring-fencing certification still requires person-run sandbox evidence.
