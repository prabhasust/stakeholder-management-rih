# Connector Framework

The shared connector port provides caller-facing results, request correlation,
retry, timeout, circuit-breaker, data-class filtering and mode guards. Vendor
SDK imports and backend-specific adapters belong outside this framework.

No specific backend or live target is implemented by F-002.

## Connector inventory

| Connector | Target | Acts as | Permission | Why no user is present | Specification |
|---|---|---|---|---|---|
| `CON-01` (`entra-directory/`) | `SYS-001` Microsoft Entra ID, Graph v1.0 directory reads | The service (`identity.kind: "service"`) | `Directory.Read.All`, application type, read-only (ADR-003, DG-02) | Directory changes are picked up on a schedule, so no user is present (SIM 3.2, SIM-CON-06) | [connector-specification-con-01.md](../specs/004-sign-in-with-entra/connector-specification-con-01.md) |
