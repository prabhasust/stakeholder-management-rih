# Cost model (D13) — F-021

**Ready for review.** Cost owner: **product owner**. The agent does not decide accounting treatment (P14). Every zero
below is a stated zero with its reason, not an unknown.

| Line | Build | Run (per year) | Three-year total | Reason |
|---|---|---|---|---|
| New licence | 0 | 0 | 0 | No new licence or SaaS. Commitments, links, consulted and informed users, and the new history table are Dataverse tables in the client's existing environment (F-005) |
| New cloud resource | 0 | 0 | 0 | Nothing is deployed by this feature. The doors run inside the existing backend-for-frontend, and the reminder check inside the existing background service; hosting is F-011 |
| Dataverse capacity | 0 new | within the client's existing capacity | not separately priced | One small table (`commitment-history`, a few rows per commitment) and four fields. Year-3 volumes (3,000 commitments, SIM 6.4) are sized by F-036 |
| Messaging (Teams, mail) | 0 | 0 | 0 | Not used by F-021. F-032 sends reminders (Q1; G2 condition 5) |
| AI | 0 | 0 | 0 | No AI behaviour in the hub. Pack text is written by the coding agent at build time under WVR-002 |
| Background job runs | 0 | 0 | 0 | The `commitment-reminders-check` job runs in the existing background service with no new resource. Its schedule is F-032's |
| Build effort | feature development (engineering time) | — | — | The effort estimate is set at G4 from `tasks.md` |

**Proposed build-or-run class** (finance confirms): build is feature development; run is licence reuse and platform
hosting (F-011).

**Rollback cost**: engineering time only. Rollback means reverting the merge commits and regenerating the earlier pack
version. No data migration is needed: there are no client records, and the new fields and table hold only pack rows.
There is no licence or resource to cancel.

## Sources used

As `plan.md` "Sources used".
