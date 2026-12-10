# Cost model (D13) — F-026 Accountability view

**Ready for review.** Drafted by the agent; finance confirms the classes. No price is invented.

| Line | Build cost | Run cost (per year, three years) | Why | Proposed class |
|---|---|---|---|---|
| New licence | 0 | 0 | No new licence type: the view reads existing Dataverse tables under existing hub user licences (F-005) | — |
| New Azure resource | 0 | 0 | No new resource: the doors run in the existing backend-for-frontend, the screens in the existing web app (F-011 hosts both) | — |
| Premium connector or SaaS | 0 | 0 | None used | — |
| AI usage | 0 | 0 | No AI runs in the hub or a mock (spec governance flags) | — |
| Dataverse capacity | 0 | 0 | No table, column or row added in a real store; the 22 pack items are synthetic test data, loaded only into the records mock | — |
| Store requests | 0 extra licence cost | within existing API limits | Up to 30 table pages plus filter reads per view request (data-model §8); counted against the existing service protection limits, not a charge | run: hosting (F-011) |
| Build effort | feature development (team time) | — | One feature's build in the existing stack | build: feature development |

**Three-year total of new cost**: 0, because nothing new is licensed, hosted or metered. **Cost owner**: product owner.

**Rollback cost**: revert the merge and regenerate the pack (`npm run generate`); no data migration and no resource to
remove.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/026-accountability-view/spec.md` (governance flags: no licence, service or usage charge) | G2-approved | `8278dd7878a7` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
