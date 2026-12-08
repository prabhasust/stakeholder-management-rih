# Connector Framework

The shared connector port provides caller-facing results, request correlation,
retry, timeout, circuit-breaker, data-class filtering and mode guards. Vendor
SDK imports and backend-specific adapters belong outside this framework.

No specific backend or live target is implemented by F-002.

## Connector inventory

| Connector | Target | Acts as | Permission | Why no user is present | Specification |
|---|---|---|---|---|---|
| `CON-01` (`entra-directory/`) | `SYS-001` Microsoft Entra ID, Graph v1.0 directory reads | The service (`identity.kind: "service"`) | `Directory.Read.All`, application type, read-only (ADR-003, DG-02) | Directory changes are picked up on a schedule, so no user is present (SIM 3.2, SIM-CON-06) | [connector-specification-con-01.md](../specs/004-sign-in-with-entra/connector-specification-con-01.md) |

## Connectors (F-008)

| Connector | Target | Specification | State |
|---|---|---|---|
| `security-monitoring` (CON-13) | SYS-011 | [`security-monitoring/SPEC.md`](security-monitoring/SPEC.md) | Built, simulated mode only |
| `privileged-access` (CON-14) | SYS-012 | [`privileged-access/SPEC.md`](privileged-access/SPEC.md) | Built, simulated mode only |
| `audit-labels` (CON-12) | SYS-010 | not written yet | **Held**, not built (OD-2, OD-3) |

Each connector is tested against its mock by the shared conformance tests
(`tests/support/conformance-targets.ts`). No connector is set to live.
`npm run start:local` does not yet mount the F-008 mocks.

## Connectors (F-040)

| Connector | Target | Specification | State |
|---|---|---|---|
| `azure-integration` (CON-22) | SYS-020, acting as its own service identity | [`azure-integration/SPEC.md`](azure-integration/SPEC.md) | Built, simulated mode only; sends nothing until a data class is recorded for SYS-020 |
