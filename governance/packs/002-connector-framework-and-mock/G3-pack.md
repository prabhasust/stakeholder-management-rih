# Ready for review — F-002 Gate G3 Pack

## Feature

F-002 — Connector Framework and Mock Framework

## Approval requested

Approve the plan, contracts and governance artifacts for G3, before task and implementation stages.

## Artifacts

- `specs/002-connector-framework-and-mock/spec.md`
- `specs/002-connector-framework-and-mock/plan.md`
- `specs/002-connector-framework-and-mock/research.md`
- `specs/002-connector-framework-and-mock/data-model.md`
- `specs/002-connector-framework-and-mock/quickstart.md`
- `specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml`
- `specs/002-connector-framework-and-mock/architecture/architecture.md`
- `specs/002-connector-framework-and-mock/threat-model.md`
- `specs/002-connector-framework-and-mock/nfr-verification-plan.md`
- `specs/002-connector-framework-and-mock/test-strategy.md`
- `specs/002-connector-framework-and-mock/cost-model.md`
- `specs/002-connector-framework-and-mock/ring-fencing-residency.md`

## Baseline and gate evidence

- G2 check: passed.
- Baseline hash check: passed.
- F-001 dependency: complete and merged.
- F-002 clarifications D-01 to D-05: approved in spec.

## Traceability

FR-001 to FR-018 are mapped in `plan.md` and the test strategy. SC-001 to SC-005 are represented in startup, fault, live-mode and credential evidence.

## Open G3 decisions

1. Exact Node/TypeScript/runtime/package pins.
2. Exact local mock process runner and contract-test package.
3. Whether a shared mock simulation host is required and its approved Australian region.
4. Cost model quantities and unit costs.
5. Product term approval for the proposed connector and mock terms.

## Review findings

- No external catalogue touchpoint or direct call is planned.
- No live target, real credential or real data is in scope.
- Mock evidence is not used for access, AI or report-security conclusions.
- Threat and ring-fencing drafts identify refusal tests and unresolved hosting.

## Artifact hashes

| Artifact | SHA-256 |
|---|---|
| `specs/002-connector-framework-and-mock/plan.md` | `c6bd4b11002ab490d6201090a3927a53a3cd48231822aba1a61eb21a36f05c2b` |
| `specs/002-connector-framework-and-mock/research.md` | `5cd3edff60211ad5d1d0b1b70b629380541eabff7021434329f80596145587f4` |
| `specs/002-connector-framework-and-mock/data-model.md` | `2ce5f08280b4f1a346a5f2ce9479691842c00d2112ae0f80eb5c8e3e088e6eb9` |
| `specs/002-connector-framework-and-mock/quickstart.md` | `92efc31066db216827d1bd3f9928dbc481370f9e7d415ea8f059b7432f9c1bb7` |
| `specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml` | `a2b68142e4cb1dfd958d6124d2004e765192d2942438559edb51f88aea56152b` |
| `specs/002-connector-framework-and-mock/architecture/architecture.md` | `c867fcbb755e8835d8e7e6c6d4171809d550832ea31fcaf499667224d02a4c43` |
| `specs/002-connector-framework-and-mock/threat-model.md` | `7bae66574e56716ffede5995e31ce71f5dea1d4c502c94c8b2d08a315ba634b4` |
| `specs/002-connector-framework-and-mock/nfr-verification-plan.md` | `5261a15ba99db40f049a7990df1d84da35c13285e01359a34a291bf044cd5e20` |
| `specs/002-connector-framework-and-mock/test-strategy.md` | `397841fdff9aa47c3ec1b74969dfb261ce89d06befc6d7a3e556f09bbafa565d` |
| `specs/002-connector-framework-and-mock/cost-model.md` | `421d372754fd84ed2feef40bcde6db144b8fb8741ea04f4cc0d9378707336195` |
| `specs/002-connector-framework-and-mock/ring-fencing-residency.md` | `a13f0ec400c16ab1dc2c7e8d4166348cbd468c81554ef7892392036e473bf9ec` |

## Recommended next step

Run `/speckit.checklist`, then hold G3 review.

Waiting for human decision on G3.
