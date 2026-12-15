# Quickstart — validating F-021 (simulated mode)

**Prerequisites**: Node.js 24.18.0, npm 11.16.0, this branch, no tenant and no internet. Contracts are in `contracts/`,
the data model in `data-model.md`, and the tests in `test-strategy.md`. The pack is version 2.15.0, with
T = 2026-12-01 (a Tuesday).

## 1. Build the pack and check it

```bash
npm ci
npm run generate      # pack 2.15.0 with the F-021 cases (FR-032) and the commitment answer key (FR-033)
npm run validate
npm run reconcile     # Local pack counts within 5%; 3 of the 20 plan commitments overdue by due date
```

Expected (TS-30, TS-31):
- `data/synthetic/answer-key/commitment-answer-key.json` is written before the items (generation log order).
- The records seed holds 98 commitments: 34 earlier and 64 new.
- No commitment is stored with the status "overdue".
- `commitment.reminders` holds `{"offsetsDays":[-7,-1,0],"overdueEveryDays":7}` (`data-model.md` §1.4).

## 2. Run the checks

```bash
npm run build && npm run lint && npm run type-check
npm test -- tests/contract/commitment-bff-contract.test.ts     # TS-01, first
npm test -- tests/unit/commitment- tests/system/commitment- tests/security/commitment- tests/contract/record-store-f021
npm test -- tests/integration/commitment-
npm test -- tests/system/access-probe-commitments.test.ts     # TS-03
npx vitest run tests/security/foundation-scan.test.ts && gitleaks detect --source . --config .gitleaks.toml --no-banner
npm run generate:api-types   # includes commitment-bff.openapi.yaml -> apps/web/src/features/commitments/commitment-types.ts
```

Each answer-key test prints the number of cases it ran. A count of 0 is a failure (P10).

## 3. See it working

```bash
npm run start:local
```

Scenarios, with what you should see:

1. **List** (TS-19): sign in as the seeded engager who owns the reminder ladder and open `/my-commitments`. "Overdue"
   comes first with `COM-OVD-14`, `COM-OVD-7` and `COM-OVD-1` (oldest due date first), then "Due soon" with
   `COM-DUE-0`, `COM-DUE-P1` and `COM-DUE-P7`. `COM-DUE-P8` is in neither group. Each overdue row shows the overdue
   icon and the word "Overdue".
2. **Board** (TS-21): choose "Show as board". There are four columns, Open, In progress, Overdue and Done.
   `COM-OVD-INPROG` is in Overdue with an "In progress" pill. Move `COM-DUE-P7` to Done with "Move to…": the closure
   note dialog opens, and saving without a note shows "Add a closure note to say what was done." Signed in as the
   owner of `COM-PAGE-01` to `COM-PAGE-26`, the Open column shows 25 cards and "Show all <n> in the table".
3. **Page** (TS-23): open `COM-RACI`. The header shows due date, status, owner and "Made to". The People section lists
   two consulted and two informed users. The History section lists its changes.
4. **From an interaction** (TS-07): open the storyline C meeting that holds `COM-C6-1` to `COM-C6-3` and choose "Add
   commitment". The form opens with the meeting as its source and its people linked with their roles.
5. **Access** (TS-04): sign in as a Network user and open `COM-CANARY` by its link. The page says the record cannot
   be found, and no list, count or search shows it.
6. **Home** (TS-29): sign in as the seeded S&E lead. The hero line says "6 commitments due this week". The "Due soon"
   card lists the overdue ones first. The "Check commitments" tile opens the list.
7. **Person page** (TS-25): open a person linked to `COM-ROLES`. The commitments list shows it with its due date. The
   "Commitments" tab and the "Next steps" link open the open commitments.

Then run `npm run test:e2e -- commitment-` and `npm run test:perf:commitments` (TS-21 to TS-36).

## 4. Reminder answer (TS-15 to TS-18)

`npm test -- tests/unit/commitment-due-reminders.test.ts tests/integration/commitment-reminders-key.test.ts` compares
every date from T−1 to T+21 under the three schedule configurations with the key. At T you should see:
- `COM-DUE-P7` "due in 7 days";
- `COM-DUE-P1` "due tomorrow";
- `COM-DUE-0` "due today";
- `COM-OVD-7` and `COM-OVD-14` "overdue", each to the owner and the informed user;
- `COM-REM-SENSITIVE` and `COM-REM-RESTRICTED` with reference and link only: no kind, no days, no title (`contracts/commitment-reminders.md` R-5).

The read by the background service through the started system (TS-18) runs only after the owner lists the DEC-F021-01
use (option A, narrowed) in the catalogue.

## 5. Sandbox (a person, not the agent)

Run `tests/contract/record-store-f021.test.ts` and `tests/system/commitment-history.test.ts` with the sandbox settings
against the UST tenant (TS-05, TS-27, TS-33), and confirm:

- OI-F021-03: the security role on `srih_commitmenthistory` is create and read only.
- OI-F021-06: column security on the history closure note mirrors the commitment description's.
- DEC-F021-01, once decided: the listed reminder read works for the background service's identity only.

Record the results in the G5 pack.

## Sources used

As `plan.md` "Sources used".
