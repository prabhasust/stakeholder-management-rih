# Connector specification impact (D11) — F-035

**Ready for review.** No new connector or backend. CON-08 and the records mock change together (P18; CR-F035-01). Live
mode stays refused (decision 2); sandbox is run by a person. CON-02 (mail) and CON-04 (Teams) are **not used** by F-035:
mention delivery by Teams or mail is F-032's (Q3).

| Connector | System | Mode in this build | Change | Mock change | Mock exists? | Contract file | Specification to update |
|---|---|---|---|---|---|---|---|
| CON-08 | SYS-006 Dataverse | simulated | no new port operation: `createRecord` (with `callerId`), `readRecord`, `listRecords` (`where`, `whereIn`, `orderBy` + `after`, `fields`), `updateRecord`, `applyChangeSet` reused on four new tables (`srih_activities`, `srih_follows`, `srih_mentions`, `srih_notedmarks`) | new tables; RS-25 (activity and mention create and read only); RS-26 (party-only rows; party-only updates) — `table-privileges.ts`, `role-rights-copy.ts`, `record-rules.ts`, `SPEC.md`, `description.ts` | Yes (F-005) | `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`, `record-store-port.md` | F-005 connector specification (the four tables) and `mocks/record-store/SPEC.md` (D15: RS-25, RS-26) |
| CON-02 | SYS-002 Outlook mail | — | not used | — | — | — | none |
| CON-04 | SYS-003 Microsoft Teams | — | not used | — | — | — | none |

## Service-identity uses (constitution P6)

**None new.** Every F-035 read and write is made as the signed-in user, activity entries included (ADR-F035-02 option 1).
Existing uses are unchanged: F-006's access-log append (not-sent mention outcomes are logged through it, as every refusal
is) and the audit call context in CON-08 contract tests only (TS-15, as F-014 TS-15 and F-025 TS-28).

## Five fault modes per operation shape (FR-026; SIM-MCK-05)

down; slow (10-second delay); throttled (HTTP 429); bad data; duplicate — for create, read, list (`whereIn`, keyset) and
party update on the four tables, the refused update and archive on `srih_activities` and `srih_mentions`, and the change
sets that now carry an entry. Expected: retry only on 429/503/504/time-out, then the problem the door maps to F-013's
plain words; nothing half written. TS-20, TS-21.

## Simulated and sandbox parity (FR-026)

The CON-08 contract tests of TS-21 are written once and run in simulated mode by the agent; a person runs the same file in
sandbox mode (`quickstart.md`). Expected results are the same in both. Sandbox items for a person: OI-F035-02 (tables
created; row security for party-only rows; no update or delete on `srih_activities` and `srih_mentions`).

## Certification

No change to live-mode readiness; certification for live is a person's, in a client environment (NFR-INT-12).

## As built (T081, 11 Dec 2026)

- **Observed:** no CON-08 port operation was added; the four tables are read and written through the operations in the table above, and the
  contract file gained the four table schemas (T001, T009; listed in `implementation-notes.md`, "Plan documents updated").
- **Observed:** CON-02 and CON-04 are not called by any F-035 code; `tests/integration/activity-nothing-leaves.test.ts` and
  `tests/integration/activity-offline.test.ts` pass (no outside call; loopback only).
- Unchanged: live mode stays refused; sandbox items for a person (OI-F035-02) are still open.
