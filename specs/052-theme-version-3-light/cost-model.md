# Cost model (D13): F-052 Theme version 3

**Stage**: plan | **Date**: 2026-12-08 | **Cost owner**: product owner | **Proposed class**: engineering effort as build (finance confirms; the agent does not decide accounting treatment, P14)

| Item | Build | Run per year | Three-year total | Reason |
|---|---|---|---|---|
| New licence, SaaS tier or premium connector | 0 | 0 | 0 | none added (spec governance flags) |
| New Azure resource or region | 0 | 0 | 0 | none added; the web app's hosting is F-011's, unchanged |
| AI usage | 0 | 0 | 0 | no AI behaviour |
| Fonts or font services | 0 | 0 | 0 | system fonts only (FR-002) |
| New package | 0 | 0 | 0 | no new dependency (`features.yml` F-052) |
| Engineering effort | the planned tasks (`plan.md`) | 0 | effort only | values, CSS and tests in the existing repository |

**Zero, with the reason**: F-052 changes token values, CSS and tests in existing code. It adds no service, licence, resource,
request or stored data, so its run cost is zero.

**Rollback cost**: a revert of the F-052 merge and one CI run. No data migration.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/finops-cost-standard.md` | as in repo | `bdc75aea7663` |
| `specs/052-theme-version-3-light/spec.md` | G2 approved | `fef2170da7a6` |
