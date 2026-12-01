# Implementation Plan: Connector Framework and Mock Framework

**Branch**: `sdd/F-002` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-connector-framework-and-mock/spec.md`

## Summary

**Source:** F-002 FR-001 to FR-018. Add one shared, type-safe connector framework and one shared mock framework under the F-001 repository structure. The connector framework provides common outcomes, retry, timeout, circuit-breaker, correlation, data-class filtering and mode selection. The mock framework provides contract loading, isolated in-memory runs, synthetic seeds, reset, request metadata, fixed personas, five fault modes and one local start command. No backend-specific connector or mock is implemented.

**Assumption:** F-002 follows F-001's TypeScript strict-mode monorepo conventions and npm-style root commands. Exact runtime, compiler and package pins remain G3 decisions; no package is proposed until G3 approves it.

## Technical Context

**Language/Version:** TypeScript strict mode; Node.js runtime exact version to be pinned at G3.

**Primary Dependencies:** F-001 root tooling only. HTTP or process libraries, contract testing tools and mock runtime packages are to be selected from the technology radar at G3.

**Storage:** In-memory mock run state only. No database, cache, persistent seed store or business-record copy.

**Testing:** Unit tests for shared behavior; OpenAPI contract tests; mock fault and reset tests; simulated startup and offline tests; dependency-layer checks.

**Target Platform:** Developer workstation and the GitHub-hosted or approved Australian simulation runner.

**Project Type:** Shared library plus local mock process.

**Performance Goals:** All mocks ready within five minutes under D-01.

**Constraints:** Tenant-free and internet-free local startup; synthetic data only; no real credential; live mode unavailable outside a client environment; no mock deployable package.

**Scale/Scope:** Shared framework types and policies, generic mock-control contract and tests. No specific `SYS-*`, `CON-*`, mapping or credential policy.

## Constitution Check

- **P1 Traceability:** PASS. FR-001 to FR-018 and SC-001 to SC-005 map to plan sections and D05/D07.
- **P2 Readability:** PASS. Implementation follows the repository readability standard.
- **P3 Simplicity:** PASS. One shared implementation is planned; no parallel framework or backend-specific code.
- **P4 Boundaries:** PASS. Shared framework code stays behind a connector port.
- **P5 Contracts:** PASS with a generic mock-control OpenAPI contract.
- **P6 Identity/security:** PASS. No real secret or credential is stored in code or browser configuration.
- **P7 Access:** PASS as a mock early-warning copy; real evidence remains excluded by NFR-INT-11.
- **P8 Privacy/AI:** PASS. No AI behavior or real person data is introduced.
- **P9 Residency:** PASS for local state. F-002 provisions no shared host; Australian host selection and provisioning are deferred to F-011.
- **P10 Test first:** PASS. Tests and contracts are prerequisites.
- **P11 Reliability:** PASS. Retry, timeout, circuit breaker and no-loss behavior are in scope.
- **P12 Performance:** PASS for startup only; other targets are not binding.
- **P13 Accessibility:** NOT APPLICABLE. F-002 adds no user interface; it adds shared framework code and a local developer/test-control contract.
- **P14 Cost:** PASS against `cost-model.md`. F-002 is local-only; build effort and local runner costs are classes, not invented prices or accounting decisions.
- **P15 Approved technology:** PASS. The plan uses only F-001 root tooling and explicitly defers exact runtime, package and process runner choices to G3 approval.
- **P16 Client-neutral:** PASS. F-002 defines shared framework behavior without a tenant, client identifier or client-specific rule.
- **P17 Architecture artefacts:** PASS. F-002 keeps the architecture, ADRs and threat model under `specs/002-connector-framework-and-mock/` and T081-T082 update the feature evidence.
- **P18 Connectors/mocks:** PASS for framework scope; no backend-specific live or sandbox connector is added.
- **P19 Outbound sending:** PASS. F-002 has no outbound person or organisation sending; mock traffic is loopback-only and synthetic.
- **P20 Records:** PASS. No Dataverse, SharePoint or persistent duplicate store is added.

**Post-design re-check:** PASS, subject to G3 approval of runtime pins and the mock-control contract.

## Cross-feature dependencies

**F-001 — Repository Skeleton and Delivery Pipeline**

**Source:** F-001 plan and D-03. F-002 consumes the `connectors/`, `mocks/`, `contracts/`, `tests/` and `packages/` conventions, root quality commands and the delivery pipeline. F-002 needs no entity, API contract or data model from F-001.

**Missing dependency provision:** F-001 must expose a single mock-start command and include shared framework paths in lint, type-check and tests. Those are F-002 implementation additions, not edits to F-001.

## Project Structure

### Documentation (this feature)

```text
specs/002-connector-framework-and-mock/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── mock-control.openapi.yaml
├── architecture/
│   ├── architecture.md
│   ├── ADR-001-connector-port-and-modes.md
│   └── ADR-002-in-memory-mock-runs.md
├── threat-model.md
├── nfr-verification-plan.md
├── test-strategy.md
├── cost-model.md
└── ring-fencing-residency.md
```

### Source Code (repository root)

```text
connectors/
└── shared/
    ├── types.ts
    ├── result.ts
    ├── errors.ts
    ├── request-context.ts
    ├── retry.ts
    ├── circuit-breaker.ts
    ├── data-class-filter.ts
    └── mode.ts

mocks/
└── shared/
    ├── contract-loader.ts
    ├── run-manager.ts
    ├── seed-loader.ts
    ├── persona.ts
    ├── fault-modes.ts
    ├── request-log.ts
    └── status.ts

contracts/
└── mock-control/

tests/
├── contract/
├── integration/
└── unit/

packages/
└── canonical-model/
```

**Structure Decision:** Extend F-001. `connectors/shared/` owns reusable port behavior; it never imports a vendor SDK or mock package. `mocks/shared/` owns test-only behavior and is excluded from product builds. Later features add backend folders beside this framework rather than copying it.

## Integration decisions

**Source:** IA-01. F-002 has no external or catalogue-backed integration touchpoint.

| Touchpoint | Target (SYS ID) | Pattern | Why (IA-01) | Contract |
|---|---|---|---|---|
| None | N/A | N/A | FR-001 to FR-018 define framework behavior only; no backend is in scope | mock-control OpenAPI |

**Proposal:** The mock-control HTTP interface is local test infrastructure, not a hub business API. No direct call is allowed or listed. No Graph scope or real credential is introduced.

Later backend-specific features must fill D11 and D15 and add approved catalogue entries before implementation.

## Architecture boundaries

- `connectors/shared/` defines interfaces and canonical framework types.
- Vendor SDK imports belong in `connectors/<system>/`, not here.
- `mocks/shared/` is test code, has no persistent storage and is never imported by `apps/` or `services/`.
- `connectors/shared/` never imports `mocks/shared/`.
- Live mode is configuration-only in a client environment and cannot be enabled by shared code.

## Developer and mock commands

| Task | Command | Result |
|---|---|---|
| Start mocks | one F-001/F-002 root command, exact name pinned at G3 | Wait until ready or five minutes; exit unsuccessful on failure |
| Reset one mock run | mock-control contract operation | Reset only that run to its seed |
| Set fault mode | mock-control contract operation | Apply one of five fault modes to one run |

**Assumption:** The exact command name and mock process runner are G3 choices. D-01 is binding for no-tenant, no-internet startup and five-minute readiness.

## Data model

**Source:** F-002. No persistent business entity is introduced. Key objects are `ConnectorCall`, `ConnectorResult`, `ConnectorError`, `ConnectorMode`, `RequestIdentifier`, `MockRun`, `MockSeed`, `MockPersona`, `MockRequestLog`, `FaultMode` and `ModeSelection`.

See `data-model.md`.

## Reliability and failure behavior

- Throttled responses follow `Retry-After`.
- Retry applies only to timeout and eligible transient unavailable/throttled responses, with bounded back-off and a fixed attempt cap.
- Circuit-breaker open period comes from a later D11 connector specification or approved catalogue field.
- Duplicate delivery is handled by idempotency at the receiving flow.
- A mock unavailable or contract mismatch must not report ready.

## Checklist resolution decisions

**Source:** F-002 spec and checklist review. These decisions clarify the shared framework without implementing a backend.

### Connector and mock behavior

- Connector caller paths cover health, capabilities, operations and outcomes. Shared errors map to the nine FR-001 categories; vendor text is diagnostic text only and is never returned as the caller-facing meaning.
- Retry eligibility is the timeout and transient unavailable/throttled categories. `unauthorised`, `forbidden`, `not_found`, `bad_data` and ordinary `conflict` responses are not retried. `duplicate` does not trigger retry.
- Timeout, retry limit, back-off and circuit-breaker values come only from the named D11 fields or catalogue equivalent in FR-002. Missing values prevent the connector from claiming a verified target behavior.
- Partial calls drop omitted fields named by the data-class filter; no partially delivered result is silently reported as a complete result. A target-location or data-class refusal is a clear shared failure and no item is lost.
- Connector diagnostics contain target, operation, outcome, duration, retry count and omitted field names only. Payload values, credentials and personal information are excluded.
- The mock request log has the same metadata boundary. Run and log destruction occurs when the mock run ends; no persistent log or state is retained.
- The mock-control contract must be versioned and backward-compatible. Additive optional fields and operations require a new contract test but no package break. Breaking changes require a new major contract version and an approved change request before implementation.

### Mock lifecycle and startup

- `MockRun` lifecycle is `created -> ready -> fault-active -> reset -> ready -> ended`. A failed start or contract mismatch produces `failed` and never `ready`.
- A fault is selected for one run and may be cleared to `none` by the same run. `down`, `slow`, `throttled`, `bad_data` and `duplicate` do not affect other runs.
- Reset is valid for `ready` and `fault-active` runs and restores only that run to its seed. Process restart ends all runs and destroys their in-memory state.
- Startup begins when the single root command invokes the suite and completes when every mock process passes contract load and health checks. Any failure or five-minute timeout exits unsuccessfully and no ready result is emitted.
- Loopback-only test traffic is allowed. An external network call or tenant sign-in is not required. The local package cache may be used only when dependency installation is already approved and offline execution is proven.

### Mock parity and evidence

- Simulated and sandbox parity is measured over contract shape, operation outcomes, diagnostics and the fixed fault suite. Mock-only behavior is not evidence for real platform access, report security or AI behavior.
- F-002 delivers only the self-contained local mock suite. The suite is structured for later deployment as one service, but it does not provision or select a shared Australian host.
- The shared Australian mock host is out of scope for F-002 and is delivered by F-011. F-011 carries SIM-MCK-02, SIM-TEN-08 and NFR-ARC-02 and requires compliance-owner approval and release evidence.
- Local mock suite and a later shared simulation suite expose the same caller-facing mock-control contract. Environment-specific addresses are configuration only and do not change operation names or response meanings.

### Mock-control contract

**Product-owner decisions from the plan gate**

- **CHK021 A — Processing location:** Unknown or missing target processing location refuses the target; it is not deferral or a live transfer. The target's D11 or catalogue record supplies the location.
- **CHK022 A — Request identifier:** Use UUID v4 for the request identifier, with the caller-supplied correlation identifier propagated where supplied. A collision is detected and refused rather than reused.
- **CHK025 C — Live activation:** The named person and approval record are supplied by the later D11 certification record. Live activation requires the named authority's approvals and the evidence required by NFR-INT-02.
- **CHK029 A — Failed-run lifecycle:** Failed and partially created runs cannot reset; process exit destroys them and no failed run remains ready or reusable.
- **CHK030 A — Request logs:** Payload-free request logs are destroyed immediately when their mock run ends.
- **CHK033 C — Throttled wait:** Retry-After seconds and HTTP-date forms are both accepted. For each accepted response, the framework uses the greater of the parsed wait and the bounded back-off value.
- **CHK035 C — Mock credentials:** The framework generates an opaque credential for each run, with run-bound expiry. Its issuer is the local mock service or an approved mock fixture issuer; it is valid only against that run and mock service.
- **CHK036 A — Synthetic credential format:** Real-looking values are not allowed. Mock credentials use an obviously reserved mock prefix and are rejected outside the mock service.
- **CHK037 A — Personas:** Fixed persona names, scope and sensitivity come from the approved synthetic seed pack, not from framework defaults.
- **CHK043 A — Offline startup:** Loopback traffic and pre-populated, already-approved dependency caches are permitted. The test may use no external network.
- **CHK046 B — Shared host scope:** F-002 delivers and tests only the local mock suite. A shared service remains deployable as one service, but host selection and provisioning are deferred to F-011.
- **CHK048 A — Rate limits:** Each backend's D11 connector specification supplies requests, unit and enforcement behavior. The framework invents no target default.
- **CHK057 A — Shared-host release:** CHK046 host approval belongs to F-011: the compliance owner approves the Australian region at G3, and G6 verifies release evidence.
- **CHK059 A — Proposed glossary additions:** The seven implementation terms below are proposed additions for person approval, with definitions taken from the simulation specification and connector standard.

| Proposed glossary term | Proposed definition source |
|---|---|
| Connector | Connector framework and adapter definition in the connector standard |
| Mock service | Synthetic test service definition in the integration simulation specification |
| Mode | Simulated, sandbox or live mode definition in the connector standard |
| Request identifier | End-to-end call identifier definition in the connector standard |
| Mock token | Run-bound synthetic persona credential in the integration simulation specification |
| Mock seed | Synthetic seed-data definition in the integration simulation specification |
| Fault mode | One of the five fixed mock fault definitions in the integration simulation specification |

**Mock-control test obligations**

- Create, reset, fault and status operations enforce authentication, persona scope and run ownership.
- Wrong persona, wrong run, unauthenticated and real-credential attempts return 401 or 403 and cause no state change.
- Input length limits are contract-tested for every operation parameter and request body.
- Rate-limit responses use HTTP 429 and `Retry-After` for every operation.

## Observability

**Source:** CF-11, IA-15, QP-24 to QP-26. Every call carries one correlation/request identifier. Traces and logs record target, operation, outcome, duration and retry count only. Payload values, credentials and personal information are excluded.

## Data classification and residency

**Source:** D-04 and D-05. Mock state and seeds exist in memory only. Mock personas carry mock-only identity plus synthetic scope and sensitivity. A later target's approved data-class list controls accepted fields.

F-002 does not provision a shared mock host. F-011 carries FR-017 forward and must obtain compliance-owner approval for the Australian region at G3 and G6 release evidence.

## Requirements traceability

| Plan section | Requirement IDs |
|---|---|
| Connector behavior and boundaries | FR-001, FR-002, FR-003, FR-004, FR-005 |
| Connector modes | FR-006, SC-004 |
| Mock contract and state | FR-007, FR-008, SC-002 |
| Fault modes | FR-009, SC-001, SC-002 |
| Credentials and personas | FR-010, FR-011, SC-005 |
| Mock startup | FR-012, FR-017, FR-018, SC-003 |
| Mock separation | FR-013 |
| Simulation limits and parity | FR-014 |
| Status and access view | FR-015 |
| Target limits and location | FR-016 |

## Complexity Tracking

No constitution exception is proposed. Open G3 choices are the exact runtime/package pins and mock process runner. Australian shared-host selection is deferred to F-011.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| F-002 spec | Feedback-applied draft, 2026-12-01 | `2f74236774ef` |
| F-001 plan | Draft | `85e9c1a6e136` |
| NFR spec | v1.5 | `aa7beebf95af` |
| Integration simulation spec | v1.5 | `8c40d051c99b` |
| Connector framework standard | v2.7.0 | `9ec22835bc2e` |
| Integration architecture standard | v2.7.0 | `7b5197993ef7` |
| Technology radar | v2.7.0 | `9f509be5d13a` |
