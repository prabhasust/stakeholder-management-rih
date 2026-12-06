# Cost model (D13): Web App Shell (F-010)

Labels: **Proposal**. No price is invented; finance confirms the build-or-run class.

| Line | Build cost class | Run cost class | Three-year cost | Reason |
|---|---|---|---|---|
| New packages | None | None | $0 | No package added (ADR-F010-03, ADR-F010-04) |
| New licence | None | None | $0 | Uses React, Vite, MSAL, Playwright, axe already installed by F-004 |
| Azure resources | None | None | $0 | The shell is static files served by F-011's web host; no new resource, no new store |
| Backend compute | None | Negligible | $0 extra | `/api/me` adds a lookup in memory; no new endpoint. Calls at sign-in and at most once a minute on window focus (plan "Opening"), so no added load worth pricing |
| Microsoft 365 / Teams | None | None | $0 | The Teams package is F-018's; no new licence type |
| AI usage | None | None | $0 | No AI in the shell |
| CI time | Engineering time | CI minutes for the added e2e, accessibility and performance runs | Not priced here: CI minutes are F-001's pipeline cost; the added run is one sign-in per seeded account (about 45) plus the page matrix | Cost owner: tech lead |
| Build effort | Engineering time (pair) | — | Counted in the delivery plan, not here | Product owner |

- **Cost owner**: tech lead.
- **Proposed build-or-run class**: build (engineering time only); finance confirms.
- **Rollback cost**: one revert of the merge commit. No regeneration run and no new review are needed, because the
  restored seed is the pack 2.2.0 / GEN-003 seed whose review record still matches its hash (`plan.md`
  "Rollback"; `docs/architecture/architecture.md` F-010 section).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/010-web-app-shell/spec.md` | G2-approved | `f8d8e959c8ae` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
