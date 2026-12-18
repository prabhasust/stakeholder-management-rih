# Cost model (D13): F-039

**Needs input** (LIC-013 quantity and unit cost belong to the cost owner). Drafted 2026-12-18. This is not accounting advice; finance confirms every class.

## 1. Summary

| | Pilot (MVP) | Year 1 | Year 3 | Three-year total |
|---|---|---|---|---|
| Build | Engineering effort only (not priced here; delivery plan) | — | — | Engineering effort only |
| Run | **0** | **0** | **0** | **0** |
| Total | Effort only | 0 | 0 | Effort only |

**Why run is zero**: simulated mode uses no tenant, licence or Azure resource. The mocks run on loopback on a workstation or CI runner. Live is out of scope (NFR-INT-02), so no production run cost arises from F-039. The handed-on store is in memory.

New licence types needed: ☑ None. Sandbox use draws on the existing register line LIC-013 (Dynamics 365, Power Pages and Azure integration services, sandbox only, `held: to_confirm`).

## 2. Cost lines

| # | Item | Register ID | Quantity (source) | Unit cost | Monthly | Proposed class | Tag | Core or client |
|---|---|---|---|---|---|---|---|---|
| 1 | Simulated suite (CI minutes for about 60 added tests) | Existing CI | Within the current CI allowance (**Assumption**) | — | 0 | build | maintenance | Core |
| 2 | Dynamics 365 trial or developer licence in Evo-Sim, for CON-19 sandbox only | LIC-013 | 1 environment, only if UST takes it (SIM A9, Q12; spec D-01) | `<cost owner>` | `<cost owner>` | build | licence | Core |
| 3 | Power Pages site in Evo-Sim, for CON-21 sandbox | LIC-013 | 1 site (SIM 4.2) | `<cost owner>` | `<cost owner>` | build | licence | Core |
| 4 | Power Apps use in Evo-Sim, for CON-20 sandbox (a custom connector is premium) | LIC-002 / LIC-013 [cost owner to say which] | 1 test app, a few test users | `<cost owner>` | `<cost owner>` | build | licence | Core |

Lines 2 to 4 arise only when a person runs sandbox mode. They are priced by the cost owner before a person creates them; no figure is guessed here.

## 3. Options compared

| Option | Three-year cost | Other differences | Chosen? Why |
|---|---|---|---|
| Sandbox for CON-19 in Evo-Sim with a licence | Line 2 | Earlier parity evidence | Decided by UST (Q12), not here |
| No CON-19 sandbox; prove it in the client's Test environment | 0 for UST | Evidence later (SIM-SBX-03) | Recorded as the fallback (FR-035) |

## 4. Guardrails the estimate relies on

| Guardrail | Value | Source |
|---|---|---|
| Environment budget and alerts | Evo-Sim budget, set by the cost owner | FO-09 |
| AI cap and alerts | Not applicable (no AI) | NFR-AI-09 |
| Capacity alerts | Not applicable (no hosted component added) | NFR-CAP-02 |

## 5. Assumptions and open questions

| Item | Owner | Due |
|---|---|---|
| Unit costs and quantity for LIC-013 lines 2 to 4 | Cost owner (`cost-owner` in `licence-consumption-register.yaml`) | Before a person creates the sandbox resources |
| Whether line 4 is LIC-002 or LIC-013 | Cost owner | As above |

**Rollback cost**: zero. A revert removes code, mocks and seeds only (plan "Cost, run and support impact").

## 6. Classification (finance only)

| Line | Accounting class | Regulatory treatment | Decided by | Date |
|---|---|---|---|---|
