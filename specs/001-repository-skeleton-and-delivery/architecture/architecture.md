# Architecture

## 1. Goals and scope

F-001 creates a working repository foundation. It excludes business behavior, external systems, real connectors, Azure resources and deployment.

## 2. Constraints

| Constraint | Source |
|---|---|
| No live external system or tenant | FR-006 |
| Browser/server boundaries | `.dependency-cruiser.cjs`, FE-02, BE-03 |
| Mock code never ships | NFR-INT-10 |
| No hub data outside Australia | NFR-ARC-02 |

## 3. Context

```mermaid
flowchart LR
  Developer["Developer"] --> Repository["SRIH repository"]
  Contributor["Contributor"] --> Repository
  Repository --> LocalPlaceholders["Local placeholders"]
  Repository --> CIRunner["CI runner"]
```

No external system is part of F-001.

## 4. Containers

| Container | Purpose | Technology | Processing location | Owner |
|---|---|---|---|---|
| apps/web | Future browser placeholder | React/TypeScript proposed | Developer local | Frontend owner |
| services/bff | Future BFF placeholder | Runtime proposed at G3 | Developer local | Backend owner |
| services/background | Future background placeholder | Runtime proposed at G3 | Developer local | Backend owner |
| connectors | Future adapters | Not running | N/A | Architect |
| mocks | Future stand-ins | Not running | Developer local/CI | QA lead |

## 5. Components

F-001 adds no business component. Root commands aggregate placeholder validation and local startup.

## 6. Integration decisions

No direct call, BFF call or connector call is approved.

## 7. Data flow

No business data crosses a trust boundary.

## 8. Deployment

No deployment or infrastructure is planned.

## 9. Quality

Build, lint, type-check and test run locally and in CI. Local start continues after a failure and reports failure overall.

## 10. Decisions

| ADR | Decision | Status |
|---|---|---|
| ADR-001 | Repository layout follows SIM 10.1 | Proposed |
| ADR-002 | Root tooling pinned at G3 | Proposed |
