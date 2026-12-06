# Connector impact (D11): F-051

| System | Connector | Mock | Change | Reason |
|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | records mock | **None** | The quick-view drawer uses F-013's `GET /api/v1/records/{table}/{id}?fields=` and F-014's `view=card`, both existing doors calling existing port operations as the user. No new operation, field, mapping, error or mode |
| Any other catalogue system | — | — | None | Not touched. The capture inbox count and Ask are registered later by F-018 and F-028 with their own connectors |

No connector specification change, no new mock rule, no sandbox step. Simulated mode only. Live is refused as before (baseline decision 2).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | as in repo (SYS-006, CON-08) | `1b2e5801a998` |
| `specs/051-design-system-families-for/spec.md` | G2-approved | `e8e1218eda3d` |
