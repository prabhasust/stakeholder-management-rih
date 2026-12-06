# Connector impact (D11): F-050

| System | Connector | Mock | Change | Reason |
|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | records mock | **None** | Trust facts are worked out from fields the backend already reads (scope, sensitivity, personType, verified, sourceType). The card view calls existing port operations (read by id, list assignments, `listAbove`) as the user. No new operation, field, mapping, error or mode |
| Any other catalogue system | — | — | None | Not touched |

No connector specification change, no new mock rule, no sandbox step. Simulated mode only; live refused as before
(decision 2). The card view's `listAbove` call is the one F-014's person page already makes, with the same fallback
outside simulated mode until OI-F014-01 closes (F-014 ADR-F014-04): the card then answers 503 with the standard body
and shows the error state.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | as in repo (SYS-006, CON-08) | `1b2e5801a998` |
| `specs/014-stakeholder-register-and-organisation/plan.md` | F-014 (ADR-F014-04, OI-F014-01) | `cfc6ea22e2c1` |
