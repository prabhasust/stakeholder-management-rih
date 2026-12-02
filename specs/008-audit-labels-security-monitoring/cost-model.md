# Cost model — F-008

**Status:** Ready for review (G3). Drafted by the agent; the cost owner (the product owner in this build) accepts. Unit costs in `licence-consumption-register.yaml` are blank (`<...>`), so no amount is guessed; each blank is a question below. This is not accounting advice.

## 1. Summary

| | Pilot (MVP) | Year 1 | Year 3 | Three-year total |
|---|---|---|---|---|
| Build | Pair and agent effort only; no paid service (all local, simulated). Cash cost of services: **0**, because nothing is hosted or licensed for this feature in this build | — | — | Effort only |
| Run | **0** in this build (no deployment, decision 6; nothing is hosted until F-011) | Lines 3 to 7 when hosted; amounts unknown (Q-1, Q-2, Q-4); line 7 is USD 0.00185 per label application (Q-3 answered), at most that times the monthly cap | as Year 1, plus capacity growth | Not computable until Q-1, Q-2 and Q-4 are answered |
| Total | 0 cash | unknown | unknown | unknown — not "zero"; blocked on register prices |

New licence types needed: **None** proposed. Lines 3 to 6 reuse existing register lines; line 7 (metered Graph API) is a confirmed usage charge, USD 0.00185 per label application, paid by the client in sandbox and live and zero in simulated mode (Q-3 answered).

## 2. Cost lines

| # | Item | Register ID | Quantity (source) | Unit cost | Monthly | Proposed class | Tag | Core or client |
|---|---|---|---|---|---|---|---|---|
| 1 | Build effort: connectors, mocks, rules, generator, tests | LIC-012 (coding agents) | One feature | `<...>` | — | build | new capability | core |
| 2 | Local and CI runs of the simulated suite | none (existing runner) | Every change | 0 (existing free runner) | 0 | build | maintenance | core |
| 3 | Dataverse capacity for four `security` tables (the fourth holds two cursor rows, so it adds no measurable capacity), seven years | LIC-003 | Elevations and events per month: no baseline figure (Q-1) | `<...>` | `<...>` | run | cloud configuration | client |
| 4 | Microsoft 365 audit and Purview label features | LIC-001, LIC-014 | Hub users (NFR 3.1) | `<...>` | `<...>` | run | licence | client |
| 5 | Compute for the jobs and BFF routes | LIC-007 | Shares the hub's services (F-011) | `<...>` | `<...>` | run | cloud configuration | client |
| 6 | Shared mock host for simulation | LIC-008 | One per simulation environment (F-011) | `<...>` | `<...>` | build | cloud configuration | core |
| 7 | Metered Graph API `assignSensitivityLabel`, for applying sensitivity labels (confirmed against Microsoft's documentation, OD-3 decision 4) | not in register | Label applications per month (F-007, F-024); a monthly call cap is a setting a person sets | **USD 0.00185 per call** (Microsoft's metered API list, 2026-12-03); **0 in simulated mode** | 0.00185 × calls in the month, at most 0.00185 × the cap; sandbox and live only. Needs an Azure subscription linked to the app (set-up step for a person) | run | usage | client (paid by the client in sandbox and live) |

The security monitoring and privileged access products (SYS-011, SYS-012) are the client's own; the hub adds no licence for them (spec governance flags).

## 3. Options compared

| Option | Three-year cost | Other differences | Chosen? Why |
|---|---|---|---|
| Outbox in Dataverse (ADR-001, ADR-004) | Line 3 only | No new service | Yes: no new licence or service |
| Azure Service Bus queue | Line 3 plus a messaging service (radar `trial`) | New service to run | No: adds cost and a component with no requirement |

## 4. Guardrails the estimate relies on

| Guardrail | Value | Source |
|---|---|---|
| Environment budget and alerts | Set by F-011 per profile | FO-09 |
| AI cap and alerts | Not applicable: no AI usage | NFR-AI-09 |
| Capacity alerts | Dataverse capacity alert includes the four tables | NFR-CAP-02 |

## 5. Assumptions and open questions

| Item | Owner | Due |
|---|---|---|
| Q-1 Expected elevations, security events and audit events per month, to size line 3 | Product owner with the client's security team | G6 |
| Q-2 Unit prices for LIC-001, LIC-003, LIC-007, LIC-008, LIC-014 | Cost owner | Before release (G7) |
| ~~Q-3 Whether `assignSensitivityLabel` is a metered Graph API and its price (OD-3)~~ **Answered 2026-12-03 (convergence feedback 1, decision 4):** it is metered at USD 0.00185 per call; the client pays it in sandbox and live; it is zero in simulated mode; a monthly call cap is a setting. Source: Microsoft's metered API list, checked by a person. Remaining: a person links the Azure subscription and completes Microsoft's protected-API validation in the sandbox set-up; the cap value is set with the client | Cost owner (product owner under WVR-001) | Answered; sandbox set-up before the sandbox run |
| Q-4 Whether the client's E5/E7 SKU includes the audit and label features (LIC-014 `to_confirm`) | Client licensing contact | G7 |

**Rollback cost:** none in this build (revert and regenerate). After go-live, records must be kept for their retention period, so the Dataverse line continues even if the feature is withdrawn.

## 6. Classification (finance only)

Left blank for finance.

## 7. Check at implement (T116)

**Observed:** `git diff package.json package-lock.json` is empty and `git status` shows no change to either file, to `infra/main.bicep` or to any pipeline file. This run added no dependency, licence, Azure resource or SaaS tier. The jobs, BFF routes and mocks use Node built-ins and packages already pinned. Lines 1 to 6 and questions Q-1, Q-2 and Q-4 are unchanged; no price was added to a register line. **Convergence feedback 1 (2026-12-03):** line 7 now carries the confirmed USD 0.00185 per call and Q-3 is answered; the build adds no dependency or licence for it (the call cap and the per-call figure are settings and a constant in the connector's `limits.ts`, zero in simulated mode). The four Dataverse tables and role in `infra/dataverse/proposed/srih-security-tables.md` are a proposal for a person to apply and cost nothing until applied (line 3).
