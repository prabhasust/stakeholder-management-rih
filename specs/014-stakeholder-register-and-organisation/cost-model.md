# Cost model (D13) — F-014

**Ready for review.** Cost owner: **product owner**. The agent does not decide accounting treatment (P14).

| Line | Build | Run (per year) | Three-year total | Reason |
|---|---|---|---|---|
| New licence | 0 | 0 | 0 | No new licence or SaaS: people, organisations, assignments and categories are in Dataverse tables F-005 already defined |
| New cloud resource | 0 | 0 | 0 | Nothing deployed by this feature; hosting is F-011; the sync runs inside the existing backend |
| Dataverse capacity | 0 new | within the client's existing capacity | not separately priced | rows: Local pack scale in simulated mode; year-3 volumes (5,000 people, 800 organisations) are sized by F-036; requests counted in TS-39 |
| Microsoft Graph | 0 | 0 | 0 | existing application permission; one paged user read per sync run |
| AI | 0 | 0 | 0 | no AI behaviour |
| Build effort | feature development (engineering time) | — | — | effort estimate is set at G4 from `tasks.md` |

**Proposed build-or-run class** (finance confirms): build — feature development; run — licence reuse and platform
hosting (F-011).
