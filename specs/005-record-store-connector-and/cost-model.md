# Cost model — F-005 (D13)

**Status**: Ready for review (G3). No price is estimated by the agent (FO-03); quantities and prices for register lines are filled by people from the licence review.

## 1. Summary

| | Pilot (MVP) | Year 1 | Year 3 | Three-year total |
|---|---|---|---|---|
| Build | Engineering effort only (pair time and coding-agent usage, LIC-012); no purchased item | 0 further | 0 further | Effort only |
| Run | 0 — simulated mode runs on developer machines and the existing CI runner; sandbox uses the existing UST simulation tenant (LIC-009) | 0 added by F-005 | 0 added by F-005 | 0 added by F-005 |
| Total | Effort only | 0 added | 0 added | Effort only |

Why zero run cost: F-005 provisions nothing. The client-environment costs of keeping records in Dataverse already exist in the register as LIC-002 (Power Apps premium use for Dataverse) and LIC-003 (Dataverse capacity), both `to_confirm`. F-005 does not change their quantity: the tables are not created until DEC-F005-02 places the real solution, and that work will size LIC-003 against year-3 volumes and seven-year audit (NFR-CAP-01).

## 2. Cost lines

| # | Item | Register ID | Quantity (source) | Unit cost | Monthly | Proposed class (build / run) | Tag | Core or client |
|---|---|---|---|---|---|---|---|---|
| 1 | Coding-agent and model use for building F-005 | LIC-012 | Per session (FO-17) | From register | — | build | new capability | Core |
| 2 | CI minutes for the added suites | Existing runner | Within current allowance (Assumption, tech lead to confirm) | — | — | build | maintenance | Core |
| 3 | UST simulation tenant for the sandbox run (person) | LIC-009 | Existing | From register | — | build | usage | Core |
| 4 | Dataverse use at a client (not created by F-005) | LIC-002, LIC-003 | Sized when DEC-F005-02 is built | From register | — | run | licence | Client |
| 5 | Three npm packages (ADR-003) | None (open-source, no charge) | — | 0 | 0 | build | maintenance | Core |

## 3. Options compared

| Option | Three-year cost | Other differences | Chosen? Why |
|---|---|---|---|
| Records mock copying the Web API (ADR-002) | Effort only | Parity with sandbox; more mock code | Yes: SIM-M365-01 |
| Develop against the UST sandbox only | LIC-009 usage plus tenant time for every test run | Breaks "no tenant" (NFR-INT-09); agents may not sign in (MS-03) | No |

## 4. Guardrails the estimate relies on

| Guardrail | Value | Source |
|---|---|---|
| Environment budget and alerts | Not applicable: no environment created | FO-09 |
| AI cap and alerts | Not applicable: no AI in the hub | NFR-AI-09 |
| Capacity alerts | Not applicable until the real tables exist | NFR-CAP-02 |

## 5. Assumptions and open questions

| Item | Owner | Due |
|---|---|---|
| CI minutes stay within the current allowance with the added suites | Tech lead | G5 |
| LIC-003 sizing happens with the real solution, which a new backlog feature builds before the first sandbox run (DEC-F005-02, decided option A, 2026-12-01) | Cost owner | When that feature is planned |
| The three approved packages (`yaml` ISC, `ajv` MIT, `ajv-formats` MIT; DEC-F005-07) carry no licence fee: run cost stays zero | Tech lead | Lock file review at G5 |

## 6. Classification (finance only)

_Not filled by the agent._

**Cost owner**: `cost-owner` in `governance/standards/licence-consumption-register.yaml`.

**Rollback cost**: none beyond effort; reverting the merge removes everything F-005 adds (plan.md, Rollback).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `governance/standards/finops-cost-standard.md` | Unversioned | `bdc75aea7663` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
