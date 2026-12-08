# Cost model (D13) — F-023

**Ready for review.** Cost owner: **product owner**. The agent does not decide accounting treatment (P14).

| Line | Build | Run (per year) | Three-year total | Reason |
|---|---|---|---|---|
| New licence | 0 | 0 | 0 | No new licence or SaaS: risks, history, events and relations are Dataverse tables in the client's existing environment (F-005) |
| New cloud resource | 0 | 0 | 0 | Nothing deployed by this feature; hosting is F-011; the doors run inside the existing backend |
| Dataverse capacity | 0 new | within the client's existing capacity | not separately priced | three small tables; rows grow with escalations (at most two rows per escalation); year-3 volumes are sized by F-036 |
| Messaging (Teams, mail) | 0 | 0 | 0 | not used by F-023; F-032 delivers (Q1) |
| AI | 0 | 0 | 0 | no AI behaviour |
| Build effort | feature development (engineering time) | — | — | effort estimate is set at G4 from `tasks.md` |

**Proposed build-or-run class** (finance confirms): build — feature development; run — licence reuse and platform
hosting (F-011).
