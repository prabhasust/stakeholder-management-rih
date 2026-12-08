# Cost model (D13): Administration (F-034)

**Needs input** (cost owner, for the coding-agent quantity only). No price is invented: every unit cost is `<...>`, as in the licence register. Accounting treatment is finance's. Tags are FO-06's. Lines are split into **core** (client-neutral product) and **client-specific** (P16).

## A. Build stage: zero apart from people's time

| Item | Core or client | FO-06 tag | Class (proposed) | Cost | Note |
|---|---|---|---|---|---|
| Engineering effort (admin area, doors, catalogue, CR edits, generator, tests) | core | new capability | build | a person's time; not priced here | Within the coordinator's 40-task cap (DEC-F034-18) |
| New packages | core | — | — | **0** | No package is added: React, Vitest, Testing Library, Playwright, axe, `yaml` and `ajv` are already pinned (**Observed** `package.json`) |
| Coding agent and models used to build F-034 (LIC-012, FO-17) | core | usage | build | quantity `<seats or tokens>` **left open**; unit cost `<...>` | Not zero: unknown. The cost owner fills it from the licence review |
| Simulation tenant use | client-specific | usage | — | **0** | No sandbox run by the agent |

Build cost to a client environment: **zero**. No resource, licence or store is created.

## B. Run stage

| Item | Core or client | FO-06 tag | Licence (register) | Pilot | Year 1 | Year 3 | Unit cost | Why |
|---|---|---|---|---|---|---|---|---|
| Four new Dataverse tables and two log columns | client-specific | usage | LIC-003 "Dataverse capacity (database, file, log)", `held: to_confirm` | rows: weekly activity ≤ 2 × pilot users × weeks; results ≈ a few a month; types and scale values < 50 | same order | same order | `<...>` | Tiny next to the business tables. Sized under NFR-CAP-01 with the rest of the store. No new licence type |
| Count queries from the usage and measures pages | core | configuration of a cloud service | LIC-007 Azure hosting (existing BFF) | **0 additional** | 0 | 0 | — | Runs in the existing backend; at most 12 `$count` calls per page view |
| Usage marks on `/api/me` and in the directory pick-up | core | configuration of a cloud service | LIC-007, LIC-003 | **0 additional** licence | 0 | 0 | — | At most two creates per user per week (duplicates after a restart are refused by the store and ignored) |

**Three-year run cost attributable to F-034 as built: zero.** Simulated mode uses no tenant or licence. In a client environment the only usage is Dataverse capacity under LIC-003, already held for the hub's store, with quantities too small to change its tier. This is a reasoned zero, not an unknown; the cost owner confirms it. **New licence types: none.**

## C. Not in F-034: the AI spend cap

F-019 and the roadmap name F-034 as the **proposed** carrier of the AI spend cap (NFR-AI-09, IT-76: monthly metering, alerts at 70% and 90%, pause at the cap). **F-034's G2-approved spec does not include it.**
- This plan builds nothing for it and does not claim it.
- It is decision DEC-F034-14 for the product owner at the next replanning.
- Until a carrier builds it, the assistant cannot leave simulated mode (F-019 A-11).

## D. Owner and rollback

- **Cost owner:** `cost-owner` in `governance/standards/licence-consumption-register.yaml`.
- **Proposed class:** build only. There is no run line beyond existing LIC-003 capacity.
- **Rollback cost:** zero in this build: no resource or licence to undo (plan "Rollback").

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/licence-consumption-register.yaml` (LIC-003, LIC-007, LIC-012) | 2.7.0 | `edae012c8463` |
| `governance/standards/finops-cost-standard.md` (FO-05, FO-06, FO-17) | 2.7.0 | `bdc75aea7663` |
| `specs/019-assistant-connector-and-ai/spec.md` (NFR-AI-09 row, OI-09) | merged F-019 | `8ab43460ad0d` |
