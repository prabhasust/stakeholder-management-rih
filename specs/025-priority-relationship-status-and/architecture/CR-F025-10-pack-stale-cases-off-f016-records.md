# CR-F025-10 — Pack change: the 74-day and draft-only cases move off F-016's records (the coordinator's "CR-F025-06")

**Status**: Proposed (pack change), for the code gate (G5). **Owning feature**: F-016 (its timeline tests and key; unchanged).
Decision: PR feedback 1, item 3, option (b). The feedback called this CR-F025-06; that number was already used (design system),
so this record is CR-F025-10.

## Change

F-025's stale-case interactions (ids from 9501) sat on 3008 (`ASM-STALE-74`) and 3029 (`ASM-DRAFT-ONLY`). F-016's key lists
person 3029 with no interactions and the organisation of 3008, so their timelines gained entries the key did not have. They now sit on
people F-016's key does not list and whose organisations it does not list:

| Case | Was | Now | Why this person |
|---|---|---|---|
| `ASM-STALE-74` | `5eed0002-…-3008` | `5eed0002-…-3034` | network scope, earlier last contact 162 days before T, so the planned 74 days is the last contact |
| `ASM-DRAFT-ONLY` | `5eed0002-…-3029` | `5eed0002-…-3026` | retail-facing scope (the case's owner is a retail owner), earlier last contact 187 days, older than the planned 90 |

`data/synthetic/config/relationship-plan.json` holds the two ids; `data/synthetic/relationship-layout.ts` no longer requires these
two cases to be never-contacted but requires their earlier contact to be older than the planned day (the other stale case and
`ASM-NEVER` still must be never-contacted). F-016's key is as generated; the pack was regenerated (`npm run generate`, 2.16.0
unchanged) and F-025's answer key follows.

Two shared test helpers read the large pack file again for every entry (`daysFromPackDay` in `tests/support/interaction-doors.ts`,
and the seed for each table in `tests/support/register-doors.ts`); with F-025's items the one test took 6.7 s against a limit of
5 s. Both now read once. No assertion changed.

Result (**Observed**): the five F-016 suites are unchanged and pass except the one that runs `f009-pack` inside it (see
`implementation-notes.md`, T103).
