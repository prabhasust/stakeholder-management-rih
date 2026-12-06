# ADR-002 — Backend mocks as routes on the F-002 mock server, with seedless runs

- **Status:** proposed
- **Requirements driving it:** FR-028, FR-029, FR-031, FR-032, FR-034; SIM-MCK-01, SIM-MCK-03, SIM-MCK-06, SIM-MCK-14; Synthetic Data Specification v1.3 §8.3
- **Context:** F-002 built one loopback mock-control server with isolated runs, run-bound mock tokens, five fault modes and a request log, but no backend-specific routes. F-008 builds the first three backend mocks. Two of them have no seed, and F-002's run creation requires one.
- **Options considered:**
  1. **Mount route modules on the F-002 server under `/v1/mock-runs/{runId}/<prefix>`** through a new `mocks/shared/backend-router.ts`, plus an additive `POST /v1/seedless-mock-runs` for `sys-011` and `sys-012`. Pros: one start command, run isolation and tokens reused, address is a setting. Cons: touches a shared F-002 module (additive only).
  2. **One process per mock.** Pros: independent. Cons: three more ports and readiness checks; duplicates token and fault handling.
  3. **A generic OpenAPI stub server.** Cons: cannot run alert or approval rules; new dependency.
- **Decision:** Option 1. Each mock's base address is the connector address setting. Each mock keeps its state in the run, resets with `POST <prefix>/reset`, and records every field it receives. F-002's contract and existing behaviour are unchanged.
- **Consequences:** Security: mock tokens stay run-bound; product code still cannot import `mocks/` (dependency-cruiser). Run: one process. Later Microsoft mocks reuse the router.
- **Reversal:** move a route module into its own process; the connector only changes its address setting.
- **Sources:** F-002 plan and `mocks/shared/*`; SIM v1.5 section 5.1; Synthetic Data Specification v1.3 §8.3.
