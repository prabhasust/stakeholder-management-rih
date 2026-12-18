# Cost model (D13): Role lens (F-015)

**Cost owner**: the `cost-owner` role of `governance/standards/finops-cost-standard.md` (version 2.7.0). Who holds it
for the pilot is not named in an approved source read in this session: **ASSUMPTION** the product owner, under WVR-001;
the G3 approver confirms (DEC-F015-06). Finance confirms the build-or-run class.

| Line | Build (one-off) | Run (per year, × 3 years) | New licence? | Proposed class | Reason |
|---|---|---|---|---|---|
| Licences | 0 | 0 | No | — | No new product, connector tier or seat; Dataverse already holds links, roles and the suggestion table (F-005) |
| Azure resources | 0 | 0 | No | — | No new resource; the doors run in the existing backend-for-frontend (F-011) |
| Dataverse storage | 0 | 0 (within existing capacity) | No | — | One lookup column on an existing table; a few rows per suggestion |
| AI usage | 0 | 0 | No | — | No model is called by this feature; F-020 owns the cost of making suggestions |
| Store calls (API requests) | 0 | 0 additional charge | No | — | Within the existing request entitlement; budgets in `nfr-verification-plan.md` bound the extra reads |
| Engineering effort | the pair's time on this feature | support within the existing team | No | build: capitalisable effort, **finance confirms** | Not priced here: the cost standard says the plan never invents a price |

**Three-year total of new cash cost: 0**, for the reasons in each row. **Rollback** has no cost beyond reverting the
merge (plan "Cost, run and support impact").

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/finops-cost-standard.md` | 2.7.0 | `bdc75aea7663` |
