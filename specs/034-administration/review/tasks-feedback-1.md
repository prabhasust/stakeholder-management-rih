# tasks gate feedback #1

Tasks gate decision for F-034, pass 1 review, product owner (also security lead under WVR-001), 8 Dec 2026. **Not approved.** Fix the three blocking findings as the reviewer proposes, apply the "worth fixing" items, then return to this gate.

## Blocking
- **B1, test rules: take the base and use WVR-E2E-01.** First merge `chore/sdd-factory-setup` into this branch: commit the plan-stage files first, then merge. `docs/architecture/architecture.md` will conflict: keep every section, F-034's under the next free number. Then replace the `[NEEDS CLARIFICATION]` marker, its ASSUMPTION and the "Running tests" rule with WVR-E2E-01's rules:
  - every round: `npx vitest run --changed chore/sdd-factory-setup`, F-034's browser specs and the seven-file smoke set;
  - **plus the access, ring-fence and security tests in full**, because F-034 changes `packages/access-model/`, `services/bff/src/api/` and a mock's access rules.

  T040 names the waiver and says which tests ran.
- **B2, speed checks that stay inside the feature (WVR-PERF-01).** Add a planted-delay case to T039, so T-ASPD-01 is shown able to fail. Add store-call budget assertions to T030, T033 and T025, before T031, T034 and T026: at most 12 `$count` calls per usage or measures page, and at most three reference reads per record request. Threat D-34-01 then has its test.
- **B3, the retired-role filter must not reveal a hidden link (T-AREF-12; threat I-34-09).** In T014 and T015, require a retired role carried only on an interaction that one named seeded engager cannot open and another can, with both outcomes in the answer key. In T025, assert that it is absent for the first engager and offered to the second.

## Worth fixing
All of the pass 1 "worth fixing" items are accepted; apply them in this round.

## Tests (WVR-E2E-01)
This round is planning only and runs no test suites.
