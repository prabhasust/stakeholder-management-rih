# Sandbox hand-off — F-021 Commitments and obligations

**Needs input** (a person runs these; the agent never signs in to a tenant). Mock results are **early warning, never proof**
(AGENTS.md "Connectors and mock services"; NFR-INT-11). Each check below names its command, what to look for and who runs it.
Record each result in the G5 pack.

## How to run

Run in sandbox mode (the UST tenant or a vendor test system) with the sandbox settings, not the simulated ones. The simulated run
of each command (`npm test -- <file>`) passes in this branch and is only the early warning for the sandbox run.

| # | Check | Command | What to look for | Who runs | Open item |
|---|---|---|---|---|---|
| 1 | **TS-05** record-store operations F-021 adds or uses in a new shape: the status enum, removal and restore, the history rows, `listRelated` and associate for consulted and informed, change sets | `npm test -- tests/contract/record-store-f021.test.ts` with the sandbox settings | Every case passes against the real store. A `status` outside the four values is refused; a create without `dueDate` or `status` is refused; `removal` is set and cleared with `state`; a removed commitment can be restored | person running sandbox, with the architect | — |
| 2 | **TS-27** every write kind writes one F-006 change-log entry, and a due-date, owner or status change writes a history row; opening a restricted commitment writes a read entry | `npm test -- tests/system/commitment-history.test.ts` with the sandbox settings | One change-log entry for each create, change, close, reopen, remove, restore, link and consulted-or-informed change; a history row for each due-date, owner and status change; the read entry for `COM-RESTRICTED` | person running sandbox, with the security lead | — |
| 3 | **TS-33** each record-store operation under each of the five fault modes | `npm test -- tests/contract/record-store-f021.test.ts tests/system/commitment-faults.test.ts` with the sandbox settings | The same replies as the mock gives: 429 with Retry-After, 503 unavailable, 503 outcome_unknown on a slow write, nothing half written. Slow cases wait about 10 seconds each | person running sandbox | — |
| 4 | **RS-22 append-only** `srih_commitmenthistory` allows create and read, and no update or delete | Create a history row as a normal user, then try to update and to archive it | The store refuses the update and the archive; the create and the read succeed | person running sandbox, with the security lead | **OI-F021-03**; the entity set name `srih_commitmenthistories` is an ASSUMPTION (T005) to confirm |
| 5 | **Column security on the history note**: the history `closureNote` is masked for a user who may not read the commitment's `description` | Read a history row as such a user | The note is masked as the description is (OI-F021-06). The mock cannot show this: the seeded `access.hiddenFields` does not name a commitment field (T108) | person running sandbox, with the security lead | **OI-F021-06** |
| 6 | **Store roles for consulted and informed**: a user's store role lets them associate and disassociate the two lists only on commitments they may edit | As a user who may edit, then one who may not, change a commitment's consulted and informed lists | Allowed for the first and refused for the second | person running sandbox, with the architect | **OI-F021-02** |
| 7 | **The listed reminder read**: a store security role for the background service's identity gives only the listed columns, and the read answers for that identity only | Run the reminder check through job control (`runbook.md` step 2) and read the run's record | The run succeeds with counts only; a read with any other identity is refused; no column outside the listing is returned | person running sandbox, with the security lead | **OI-F021-01**, DEC-F021-01 |
| 8 | **Named users' groups for the background reader**: the reminder reader resolves a named owner's groups as the hub does | As check 7, with owners who are in different groups | Reminders are drawn only for owners who may open the commitment | person running sandbox | see the notes ("named users' groups for the background reader") |

## What stays open until a person has run these

OI-F021-01, OI-F021-02, OI-F021-03 and OI-F021-06 stay **Open** in `plan.md` until the results are in the G5 pack. Nothing in
this branch claims them as proved.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/021-commitments-and-obligations/quickstart.md` §5 | as in the branch | not computed |
| `specs/021-commitments-and-obligations/test-strategy.md` TS-05, TS-27, TS-33 | as in the branch | not computed |
| `specs/021-commitments-and-obligations/plan.md` OI-F021-01 to -06 | as in the branch | not computed |
