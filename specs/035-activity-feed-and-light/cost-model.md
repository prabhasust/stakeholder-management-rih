# Cost model (D13) — F-035

**Ready for review.** Cost owner: **product owner**. The agent does not decide accounting treatment (P14).

| Line | Build | Run (per year) | Three-year total | Reason |
|---|---|---|---|---|
| New licence | 0 | 0 | 0 | No new licence or SaaS: the four tables are in the existing Dataverse environment (SYS-006, F-005) |
| New cloud resource | 0 | 0 | 0 | Nothing deployed by this feature; hosting is F-011; the doors run inside the existing backend |
| Dataverse capacity | 4 new tables | within the client's existing capacity | not separately priced | rows grow by one per change, follow, mention recipient and mark; year-3 volumes are sized by F-036 |
| Teams / mail (CON-04, CON-02) | 0 | 0 | 0 | not used by F-035 (mention delivery is F-032's) |
| AI | 0 | 0 | 0 | no AI behaviour in the hub |
| Build effort | feature development (engineering time) | — | — | estimate set at G4 from `tasks.md` |

**Proposed build-or-run class** (finance confirms): build — feature development; run — licence reuse and platform
hosting (F-011).
