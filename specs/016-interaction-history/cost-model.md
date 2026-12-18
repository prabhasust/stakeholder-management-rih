# Cost model (D13) — F-016

**Ready for review.** Cost owner: product owner. Finance confirms the class.

| Line | Build | Run (per year) | 3-year total | Why |
|---|---|---|---|---|
| New licence | 0 | 0 | 0 | No new product or licence type: Dataverse, Outlook and SharePoint are already in the build (catalogue SYS-006, SYS-002, SYS-021, SYS-004) |
| New cloud resource | 0 | 0 | 0 | No new resource; the doors run in the existing backend (hosting F-011) |
| Usage charges | 0 | 0 (within existing capacity) | 0 | Store calls per page within the NFR plan budgets; Graph calls are per user click ("View source"), not background; Dataverse request use is reported in F-036 |
| Build effort | team time (not priced here; no rate is approved in the baseline) | — | — | Feature development |
| Support | — | existing support model | — | Backend logs carry the request id; access log as F-006 |

**Proposed class**: build — feature development (capital or operating per finance); run — licence reuse and hosting
already counted at F-011. **Rollback cost**: revert commits and regenerate pack 2.7.0; no data migration.

## Sources used

As `plan.md` "Sources used".
