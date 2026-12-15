# Cost model (D13): SaaS Product Connector (F-041)

**Status**: Draft. No price is invented; finance confirms the class. **Cost owner**: `cost-owner` in `governance/standards/licence-consumption-register.yaml` 2.7.0.

| Line | Build | Run, year 1 to 3 | Why |
|---|---|---|---|
| Engineering (pair developer and coding agent) | Effort only (the tasks stage sizes it) | 0 | — |
| SaaS product licence or API tier | 0 | 0 | No product is named (SAAS-11 applies when one is); catalogue `release: none` |
| Azure resources | 0 | 0 | Simulated only; no resource added. Hosting of the BFF and background service is already LIC-007/LIC-008 (F-011); the routes and jobs add no resource |
| SaaS mock hosting | 0 | 0 in this build | Runs on workstation/CI; the shared mock hub is already a cost line (NFR-LIC-02, NFR open item N22) |
| Key vault entries (key, webhook secret) | 0 | 0 now | Created only when a product is named; a few secrets at standard key-vault pricing, priced then |
| AI usage | 0 | 0 | No AI runs |

**Proposed class**: build; no run line. **Usage caps**: the connector's own limiter (NFR-002). **Licence reuse**: none needed.

**Rollback cost**: reverting the merge commit; no data migration, no cloud resource to remove (see `plan.md` "Cost, run and support impact").

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
