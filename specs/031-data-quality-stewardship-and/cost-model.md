# Cost model (D13) — F-031 Data quality, stewardship and weekly digest

**Ready for review.** Drafted by the agent; finance confirms the classes. No price is invented.

| Line | Build cost | Run cost (per year, three years) | Why | Proposed class |
|---|---|---|---|---|
| New licence | 0 | 0 | No new licence type; existing Dataverse tables plus one small table under existing hub user licences (F-005) | — |
| New Azure resource | 0 | 0 | Doors in the existing backend, the job in the existing background service, screens in the existing web app (F-011 hosts all) | — |
| Premium connector or SaaS | 0 | 0 | None | — |
| AI usage | 0 | 0 | No AI (FR-023) | — |
| Dataverse capacity | 0 | 0 at pilot scale | One row per user (`srih_digestchoice`) and five optional columns; within existing capacity | run: licence reuse |
| Store requests | 0 extra licence cost | within existing API limits | Per-request working out (ADR-F031-03) and a 5-minute job reading four setting rows and the choice rows (option B) | run: hosting (F-011) |
| Sending notices | 0 here | F-032's | F-031 only requests | — |
| Build effort | feature development (team time) | — | One feature in the existing stack | build: feature development |

**Three-year total of new cost**: 0, because nothing new is licensed, hosted or metered. **Cost owner**: product owner.
Under CR-F031-01 option A a new store for the copies would add a hosted resource with its own cost line (not costed; it
would be F-011's).

**Rollback**: revert the merge commits (the CRs with them) and regenerate the pack (`npm run generate` → 2.30.0). The new
columns are optional; the `srih_digestchoice` table can stay empty. No tenant change, data migration or resource to
remove.

## Sources used

As `plan.md` "Sources used".
