# Cost model — F-004 Sign-in with Entra ID (D13)

**Cost owner**: cost owner (register `licence-consumption-register.yaml`). Prices and quantities are filled by
people; no price is estimated here (FO-05). Classes are **proposed**; finance confirms them.

## Summary

| | Pilot (MVP) | Year 1 | Year 3 | Three-year total |
|---|---|---|---|---|
| Build | Build effort only (unpriced; class build proposed) | — | — | Unpriced |
| Run | Zero new charge: nothing is hosted and no new licence is bought in F-004 | Zero new charge from F-004 | Zero new charge from F-004 | Zero new charge |

**Why the run cost is zero**: F-004 runs only on developer machines and CI runners in simulated mode. It adds
no Azure resource (hosting is F-011, LIC-007), no SaaS, no AI and no premium connector. The new npm packages
(ADR-001, ADR-004) carry no fee; their licences are named in the plan's "New packages and licences" and
checked against the allow list when the lock file is reviewed at G5 (DG-01, SC-22). The cost owner is the
tech lead; rolling the feature back is one revert and one regeneration run (plan "Rollback"), so a zero
run cost has no rollback cost either.

## Cost lines

| # | Item | Register ID | Held? | Quantity | Unit cost | Proposed class | F-004 adds a charge? |
|---|---|---|---|---|---|---|---|
| 1 | Microsoft 365 licences (E5 or E7) for hub users: sign-in | LIC-001 | to_confirm | Filled by cost owner | Filled by cost owner | run | No — existing line; sign-in uses the licence users already need |
| 2 | Identity features used: Entra ID groups, Conditional Access (MFA, device rules), sign-in logs (NFR-SEC-A13, NFR-LIC-02) | LIC-014 | to_confirm | Filled by cost owner | Filled by cost owner | run | No — Conditional Access needs Entra ID P1 or higher, normally included in E5/E7; the cost owner confirms the client's SKU (NFR open item N24, FS O22) |
| 3 | Simulation tenants Evo-Sim and Gov-Sim for sandbox runs by a person | LIC-009 | to_confirm | Filled by cost owner | Filled by cost owner | build | No — existing line; F-004 only uses the tenants when a person runs sandbox |
| 4 | Azure hosting for the backend and Key Vault | LIC-007 | no | n/a in F-004 | n/a | run | No — F-011 |
| 5 | Shared Australian mock host | LIC-008 | no | n/a in F-004 | n/a | build | No — F-011 |
| 6 | Coding agent use for building F-004 | LIC-012 | to_confirm | Filled by cost owner | Filled by cost owner | build | Existing line |
| 7 | Build effort (pair developer and agent) | — | — | Filled by tech lead | — | build | Build effort only |

## Options compared

| Option | Three-year cost difference | Chosen? |
|---|---|---|
| Token validation in the backend with `jose` (ADR-001) | No charge | Yes |
| Token validation in Azure API Management | Adds an APIM charge under LIC-007 when hosted | No |
| Directory read by CON-01 with an application permission | No charge | Yes |

## Rollback cost

One revert commit and one `npm run generate` run; no resource to delete (plan.md "Rollback").

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `governance/standards/finops-cost-standard.md` | 2.7.0 | `bdc75aea7663` |
| `specs/004-sign-in-with-entra/spec.md` | Revised at G3 feedback #1; pending re-approval at G3 | `e47ecd0ebdc5` |
