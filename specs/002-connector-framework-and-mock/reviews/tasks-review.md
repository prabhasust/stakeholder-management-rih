# Independent review: tasks gate

Blocking findings: 1

## Blocking
- `governance/approvals/002-connector-framework-and-mock/G3.yaml` and `specs/002-connector-framework-and-mock/plan.md`, `threat-model.md`: G3 is stale because the approved plan and threat model have changed after approval. Fix: re-approve G3 or raise and approve a change request for the exact changed artifact versions before treating G4 as ready.

## Worth fixing
- `specs/002-connector-framework-and-mock/tasks.md:Phase 4 and T036`: The task pack identifies mode-equivalence contract tests but does not name which tests a person must rerun in sandbox mode. Fix: add a closing task or explicit list naming the sandbox verification cases, while keeping live activation excluded from F-002.

## Checked and found sound
- `specs/002-connector-framework-and-mock/spec.md:FR-003` and `tasks.md:T007,T011,T033`: Signed-in and approved service identity, the connector decision boundary, and implementation ordering are now covered.
- `specs/002-connector-framework-and-mock/spec.md:FR-018` and `tasks.md:T036,T038-T039`: Simulated connector-to-mock reachability and unchanged caller contracts are covered before implementation.
- `specs/002-connector-framework-and-mock/spec.md:FR-002` and `tasks.md:T020-T022,T025-T032`: Named D11/catalogue timeout, retry, Retry-After and circuit-breaker fields have fixture-backed failing tests and implementation tasks.
- `specs/002-connector-framework-and-mock/tasks.md:T086`: The traceability command uses feature number `002` and stage `tasks`.
- `specs/002-connector-framework-and-mock/spec.md:FR-014` and `tasks.md:T048,T054,T076`: The simulated limitation is checked through status and quickstart output.
- `specs/002-connector-framework-and-mock/tasks.md:T042-T047,T052-T057`: Mock-control provider/consumer contracts, credential refusal, persona scope and run ownership have executable test and implementation tasks.
- `specs/002-connector-framework-and-mock/tasks.md:T062-T067`: Down, slow, throttled, bad-data and duplicate fault behavior has dedicated integration coverage.
- `specs/002-connector-framework-and-mock/tasks.md:T008,T014,T029,T070,T074-T075`: Data-class filtering, target-location refusal, synthetic-only data, mock/connector separation and real-data refusal are testable.
- `specs/002-connector-framework-and-mock/tasks.md:T068-T072,T080,T085`: Offline tenant-free startup, loopback readiness, the five-minute budget and failed/contract-mismatch behavior are testable.
- `governance/baseline/BASELINE-MANIFEST.md` and `governance/scripts/check_gate.py --baseline`: The baseline passed.
