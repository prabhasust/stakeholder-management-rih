# ADR-001 - Repository layout

- **Status:** proposed
- **Requirements:** FR-001, FR-002, NFR-ARC-03, NFR-ARC-06
- **Context:** Later features need stable work areas and dependency boundaries.
- **Options:** Approved SIM section 10.1 layout; application-only layout; separate repositories.
- **Decision:** Use the approved monorepo layout and existing dependency-cruiser rules.
- **Consequences:** Stable paths for later features; no external service in F-001.
- **Reversal:** Move directories through a reviewed change.
- **Sources:** Integration Simulation Specification v1.5 section 10.1; `.dependency-cruiser.cjs`.

## Implemented structure

The feature now contains placeholders in `apps/web/`, `services/bff/`, `services/background/`, `connectors/`, `mocks/`, `contracts/`, `infra/`, `data/`, and `tests/`. The placeholders are build-accepted and contain no business behavior or resource creation.
