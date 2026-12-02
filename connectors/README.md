# Connector Framework

The shared connector port provides caller-facing results, request correlation,
retry, timeout, circuit-breaker, data-class filtering and mode guards. Vendor
SDK imports and backend-specific adapters belong outside this framework.

## Connectors (F-008)

| Connector | Target | Specification | State |
|---|---|---|---|
| `security-monitoring` (CON-13) | SYS-011 | [`security-monitoring/SPEC.md`](security-monitoring/SPEC.md) | Built, simulated mode only |
| `privileged-access` (CON-14) | SYS-012 | [`privileged-access/SPEC.md`](privileged-access/SPEC.md) | Built, simulated mode only |
| `audit-labels` (CON-12) | SYS-010 | not written yet | **Held**, not built (OD-2, OD-3) |

Each connector is tested against its mock by the shared conformance tests
(`tests/support/conformance-targets.ts`). No connector is set to live.
`npm run start:local` does not yet mount the F-008 mocks.
