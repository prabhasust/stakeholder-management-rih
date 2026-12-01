# Phase 0 Research

## Decision 1: TypeScript shared framework

- **Decision:** **Proposal** — Use TypeScript strict mode for shared connector and mock code, consistent with F-001.
- **Rationale:** F-001 established TypeScript as the cross-area implementation direction.
- **Alternatives considered:** C#/.NET; rejected for F-002 because F-001 and the constitution-facing frontend use TypeScript.
- **Open:** Exact Node and compiler versions are NEEDS CLARIFICATION at G3.
- **Source:** P4 and P15; F-001 plan.

## Decision 2: In-process framework ports

- **Decision:** **Source** — Connector behavior is exposed behind a port; later adapters implement that port.
- **Rationale:** Vendor SDKs and vendor types stay outside shared and domain code.
- **Alternatives considered:** Vendor SDK calls from shared code; rejected by IA-02 and CF-04.
- **Source:** IA-02, CF-01 to CF-04.

## Decision 3: Separate mock process

- **Decision:** **Source** — Mock services are test-only processes under `mocks/shared/`, not product or package dependencies.
- **Alternatives considered:** Mocks embedded in connector packages; rejected by CF-17 and NFR-INT-10.
- **Source:** CF-17, NFR-INT-10.

## Decision 4: Live mode guard

- **Decision:** **Source** — Live mode is unavailable to developer and simulation code.
- **Alternatives considered:** A code-side live switch; rejected by NFR-INT-05 and FR-006.
- **Source:** NFR-INT-05, NFR-INT-12.

## Decision 5: Mock state

- **Decision:** **Approved decision D-04** — State is isolated per run and held in memory only.
- **Alternatives considered:** Persistent repository-local or platform-hosted state; rejected by D-04.
- **Source:** D-02 and D-04.

## Decision 6: Contract format

- **Decision:** **Source** — HTTP mock-control behavior uses OpenAPI 3.1.
- **Alternatives considered:** No contract for mock controls; rejected by API-01 and FR-007.
- **Source:** API-01 to API-14.

## Resolved unknowns

- Startup: five-minute readiness with no tenant and no internet (D-01).
- State: per-run isolation and selected-run reset (D-02).
- F-001: prerequisite satisfied (D-03).
- Mock state: in-memory only (D-04).
- Caller identity: fixed personas and synthetic scope/sensitivity (D-05).

## NEEDS CLARIFICATION

- Exact runtime and compiler package pins are owned by G3.
- The mock-control process runner and contract-test package are to be approved at G3.
- Shared Australian host selection and provisioning are deferred to F-011; they are not open decisions within F-002.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| F-002 spec | Draft, 2026-12-01 | `ea12fb441820` |
| F-001 plan | Draft | `85e9c1a6e136` |
| Integration architecture standard | v2.7.0 | `7b5197993ef7` |
| Connector framework standard | v2.7.0 | `9ec22835bc2e` |
| Technology radar | v2.7.0 | `9f509be5d13a` |
