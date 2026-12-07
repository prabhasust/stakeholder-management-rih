# Cost model (D13): F-022

**Status**: Draft for the cost owner (`cost-owner` in `licence-consumption-register.yaml`). Agents do not decide
accounting treatment (P14).

| Line | Build | Run (per year) | Three-year total | Reason |
|---|---|---|---|---|
| Engineering effort (pair) | People's time; not priced here | — | — | Build only |
| New licence or service | 0 | 0 | 0 | No new licence, service, SaaS product or AI usage. The tables exist in Dataverse (F-005); no new table (R-09) |
| Dataverse storage for issues, positions and versions | 0 in this build | 0 in this build | 0 in this build | Simulated only (baseline decision 2). Storage in a client environment falls under the existing Dataverse capacity line (NFR-CAP-01) and the year-3 volumes of SIM 6.4 (issues 400; positions and versions 300), sized at F-036 |
| Custom API and plug-in (DEC-F022-05) | 0 | 0 | 0 | Runs inside the existing Dataverse environment; no premium connector |
| AI usage | 0 | 0 | 0 | No AI runs in this feature; the coding agent's writing is LIC-012 build effort, quantity open as for every feature |

- **Proposed class** (finance confirms): build only.
- **Cost owner**: `cost-owner`.
- **Licence-consumption register**: no new entry needed (GTE-COST-01).
