# Independent review: plan gate

Blocking findings: 2

## Blocking
- `specs/002-connector-framework-and-mock/plan.md`, Constitution Check: The check omits P15 and P17. P15 requires approved technology only, and P17 requires current architecture evidence. Fix: add explicit P15 and P17 entries with the technology-radar/ADR evidence and the updated system architecture document.
- `specs/002-connector-framework-and-mock/threat-model.md`, Privacy threats: The model gives only a residual-risk statement and does not provide the LINDDUN privacy-threat treatment required for a feature introducing new data flows and trust boundaries. Fix: add an explicit LINDDUN table covering synthetic-state storage, mock-control inputs, status/log surfaces and persona/seed flows, with controls and tests.

## Worth fixing
- `specs/002-connector-framework-and-mock/threat-model.md`, Sources used: The architecture source is cited as “Plan-review draft” and has no exact approved hash. Fix: cite the exact source version and hash used for architecture evidence.
- `specs/002-connector-framework-and-mock/cost-model.md`, sections 1-2: Build effort and tooling quantities remain unknown, so the cost owner cannot demonstrate that the feature stays within budget. Fix: record at least the build effort class and tooling/licence decision at G3, or an explicit owner-approved zero-cost determination.
- `specs/002-connector-framework-and-mock/nfr-verification-plan.md`, NFR-ARC-02: The local runner location is not tied to an enforceable Australian residency record. Fix: name the approved Australian runner evidence and the exact residency check applied to each execution environment.

## Checked and found sound
- G2 for `002-connector-framework-and-mock` is stale because `spec.md` changed after approval; this is expected at the plan gate, and the plan was reviewed against `spec.md` as it now stands. `check_gate.py --baseline` passed.
- `specs/002-connector-framework-and-mock/checklists/spec-changes.md`, Plan feedback #2: FR-017 was scoped to a self-contained local mock suite, with the shared Australian host deferred to F-011.
- `specs/002-connector-framework-and-mock/architecture/ADR-001-connector-port-and-modes.md` and `ADR-002-in-memory-mock-runs.md`: Both present real alternatives and reversal conditions.
- FR-001 to FR-018 have traceability coverage across the plan, data model, architecture, verification and test artifacts.
- No external catalogue touchpoint, direct call or live backend is added; the mock-control contract is loopback test infrastructure.
- Conceptual, container and sequence views exist in `specs/002-connector-framework-and-mock/architecture/architecture.md` and `docs/architecture/architecture.md`.
- F-002 keeps mock state in memory, uses synthetic-only personas and seeds, and excludes persistent stores and business-record copies.
- The plan keeps real credentials, browser secrets, application-only Graph permissions and mock deployment out of scope.
- `specs/002-connector-framework-and-mock/threat-model.md`, TM-01 to TM-14: Credential, live-mode, data-class, telemetry, mock isolation, mock-token, status and mock-control authorisation threats are covered with testable controls.
- `specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml`: Authentication, run ownership, input limits, 401/403, 429 and Retry-After behavior cover the mock-control operations.
- `specs/002-connector-framework-and-mock/test-strategy.md` and `nfr-verification-plan.md`: Startup, isolation, faults, retry, data filtering, residency, mock separation and offline execution have evidence plans.
