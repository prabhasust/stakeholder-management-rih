# Cost model (D13) — F-035

**Ready for review.** Cost owner: **product owner**. The agent does not decide accounting treatment (P14).

| Line | Build | Run (per year) | Three-year total | Reason |
|---|---|---|---|---|
| New licence | 0 | 0 | 0 | No new licence or SaaS: the four tables are in the existing Dataverse environment (SYS-006, F-005) |
| New cloud resource | 0 | 0 | 0 | Nothing deployed by this feature; hosting is F-011; the doors run inside the existing backend |
| Dataverse capacity | 4 new tables | 0 (no capacity added beyond the existing environment) | 0 | Stated as zero: the tables sit in the client's existing Dataverse environment and no add-on capacity is bought by this feature. Rows grow by one per change (up to 80 for one 40-link confirmation), follow, mention recipient and mark; year-3 volumes are sized by F-036, which owns any capacity cost |
| Teams / mail (CON-04, CON-02) | 0 | 0 | 0 | not used by F-035 (mention delivery is F-032's) |
| AI | 0 | 0 | 0 | no AI behaviour in the hub |
| Build effort | engineering time, no money line from this feature | 0 | 0 | The effort figure is set by the product owner (cost owner) at G4 from the task count in `tasks.md` (not yet written); the agent gives no price. The feature adds no licence or resource, so the money cost is 0 |

**Proposed build-or-run class** (finance confirms): build — feature development; run — licence reuse and platform
hosting (F-011).
