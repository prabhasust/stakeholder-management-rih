# Feature Architecture: Connector Framework and Mock Framework

## 1. Goals and scope

**Source:** F-002. Provide shared connector behavior and shared mock infrastructure. No external backend, business entity or live target is added.

## 2. Constraints

| Constraint | Source |
|---|---|
| TypeScript strict mode and F-001 layout | P4, P15, F-001 plan |
| Mock state synthetic and in memory | D-04, SIM-PRN-01 |
| No live mode outside a client environment | NFR-INT-05, FR-006 |
| No mock deployed or importing product code | CF-17, NFR-INT-10 |
| Australian residency for deployed simulation | NFR-ARC-02 |

## 3. Context

```mermaid
flowchart LR
  Developer["Developer / test runner"] --> MockControl["Mock-control contract"]
  MockControl --> MockFramework["Mock framework"]
  MockFramework --> MockRun["Isolated in-memory mock run"]
  ConnectorFramework["Shared connector framework"] --> LaterAdapter["Future backend adapter"]
  LaterAdapter -. prohibited in F-002 .-> External["External system"]
```

**Assumption:** The external-system path is a future dependency, not a F-002 implementation or external call.

## 4. Containers

| Container | Purpose | Technology | Processing location | Owner |
|---|---|---|---|---|
| connectors/shared | Port, outcomes, retry, filter and mode behavior | TypeScript proposed | Developer/approved service host | Tech lead |
| mocks/shared | Contract loading, runs, seeds, personas, faults and status | TypeScript proposed | Developer workstation; shared host deferred to F-011 | QA lead |
| mock-control | Internal OpenAPI interface | HTTP process, exact runtime G3 | Local loopback only | Architect |

## 5. Integration decisions

No catalogue system is used. A later D11 connector is the adapter. The mock address is environment setting data, not a branch in shared code.

## 6. Sequence diagram

```mermaid
sequenceDiagram
  participant T as Test runner
  participant C as Shared connector
  participant M as Mock run
  T->>C: call with request identifier
  C->>C: classify fields and apply limits
  C->>M: contract operation in simulated mode
  M-->>C: response or fault
  C-->>T: shared result/error and payload-free diagnostics
```

Retry and throttle path:

```mermaid
sequenceDiagram
  participant C as Shared connector
  participant M as Mock run
  C->>M: call
  M-->>C: HTTP 429 with retry guidance
  C->>C: bounded back-off
  C->>M: retry
  M-->>C: 200 or unavailable
  C-->>C: emit outcome and correlation
```

## 7. Data flow

| Flow | From to | Data classes | Boundary | Control |
|---|---|---|---|---|
| Mock control | test runner to local process | security metadata | developer local | mock-only token and loopback |
| Mock seed | seed loader to run state | synthetic target classes | process memory | no persistence |
| Request log | mock run to test reader | security metadata only | process memory | names/classes only |
| Connector call | connector framework to later adapter | target-approved classes | connector port | filter and residency check |

## 8. Access model

Fixed mock personas carry synthetic scope and sensitivity in a mock-only token. The mock applies a copy of represented access rules for early warning only. Real access-rule evidence comes from sandbox or client services under NFR-INT-11.

## 9. Deployment

Local mock suite: tenant-free, internet-free, in-memory. F-002 does not provision a shared simulation host; F-011 selects and approves the Australian region and release evidence. No live configuration is part of F-002.

## 10. Quality

The five-minute startup, reset isolation, live refusal, fault and payload-free logging behaviors are covered by D05/D07. No performance or security target beyond the approved startup threshold is invented.

## 11. Decisions

| ADR | Decision | Status |
|---|---|---|
| ADR-001 | Shared connector port and central mode guard | Proposed |
| ADR-002 | Isolated in-memory mock runs | Proposed |

## 12. Implementation boundaries

The implementation contains shared TypeScript exports only. It has no vendor
SDK, real target, live configuration, real credential or persistent state.
The mock-control service is loopback HTTP and the mock suite is test-only.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| F-002 spec | Draft, 2026-12-01 | `ea12fb441820` |
| F-001 architecture | Draft | `85e9c1a6e136` |
| Integration architecture standard | v2.7.0 | `7b5197993ef7` |
| Connector framework standard | v2.7.0 | `9ec22835bc2e` |
