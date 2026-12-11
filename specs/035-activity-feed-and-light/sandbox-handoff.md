# F-035 sandbox hand-off

**Ready for review.** For a person. The agent runs none of this and signs in to no tenant. Mock results are early warning, not proof (AGENTS.md). Target: the **UST sandbox**, the UST tenant's record store, never a client environment. Mode: `sandbox`; the record-store connector's address is set by the person who runs it, as for F-014 and F-025. Residency: the sandbox must be in Australia.

Source: tasks.md T075, OI-F035-02, OI-F035-06, NFR-INT-11.

| # | What to check | Command | Expected result |
|---|---|---|---|
| 1 | The four tables exist: `srih_activities`, `srih_follows`, `srih_mentions`, `srih_notedmarks` (CR-F035-01) | `npm test -- tests/contract/record-store-f035.test.ts` with the connector in sandbox mode | The create, read and list cases pass for each table. A missing table fails the first create of that table. |
| 2 | Party-only row security holds: a follow, a mention and a noted mark are seen only by the users they name (RS-26) | the same file | The case "a row is seen only by the users it names" passes: another user's read returns nothing, not an error that names the row. |
| 3 | `srih_activities` and `srih_mentions` refuse update and delete for every user, a hub administrator included (RS-25) | the same file | The update and archive cases are refused for every persona; a follow and a noted mark change only for their party. |
| 4 | Change history carries a create entry for each of the four tables, and a mention's not-sent outcome has none (it is in F-006's access log) | `npm test -- tests/contract/record-store-f035-history.test.ts` in sandbox mode | The file passes; each created row has one history entry written as the user. |
| 5 | The entry written as the user (DEC-F035-05 option a) works with the sandbox's row security: a user with no create right on `srih_activities` is refused | the first file, "create" cases | The refusal matches the mock's. Note any difference for the security lead (T-17). |
| 6 | Parity: compare the sandbox results with the simulated run of the same two files | run both files in simulated mode first, then sandbox | The same cases pass. Record each difference in `implementation-notes.md` (a person writes it). |

Do not set any connector to `live`. Do not run these in a client tenant.

## Sources used
| Path | Version | Hash |
|---|---|---|
| `specs/035-activity-feed-and-light/tasks.md` (T075) | as in the feature folder | not computed |
