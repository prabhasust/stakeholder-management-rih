# Connector specification impact (D11) — F-025

**Ready for review.** No new connector or backend. CON-08 and the records mock change together (P18; CR-F025-02).
Live mode stays refused (decision 2); sandbox is run by a person. CON-10 (Power BI) is **not used** by F-025 (F-027).

| Connector | System | Mode in this build | Change | Mock change | Mock exists? | Contract file | Specification to update |
|---|---|---|---|---|---|---|---|
| CON-08 | SYS-006 Dataverse | simulated | none to the port: `createRecord` (with `callerId`), `readRecord`, `listRecords` (with `whereIn`, `where`, `fields`), `updateRecord` and `createRecord` on `srih_setting` are reused; `priorityScore` stays read-only and unwritten; the duplicate-id conflict on create is mapped so the door can read back (R-06) | RS-22: `srih_assessments` create and read only (`table-privileges.ts`, `SPEC.md`, `description.ts`); duplicate id on create answers conflict if it does not already | Yes (F-005) | `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`, `record-store-port.md` | F-005 connector specification (note on `srih_assessments`) and `mocks/record-store/SPEC.md` |

## Service-identity uses (constitution P6)

**None new.** Every F-025 read and write is made as the signed-in user. Existing uses (F-006 access-log append and
count-only; F-014 directory sync; the audit call context in CON-08 contract tests only) are unchanged; TS-28 uses the
audit call context exactly as F-014's TS-15 and F-023's TS-23 do.

## Five fault modes per operation shape (FR-023; SIM-MCK-05)

down; slow (10-second delay); throttled (HTTP 429); bad data; duplicate — for create, read and list (`whereIn`) on
`srih_assessments`, the refused update and archive, and create and update on `srih_setting`. Expected: retry only on
429/503/504/time-out, then the problem the door maps to F-013's plain words; nothing half written. TS-26, TS-27.

## Simulated and sandbox parity (FR-023)

The CON-08 contract tests of TS-27 are written once and run in simulated mode by the agent; a person runs the same file
in sandbox mode (`quickstart.md`). Expected results are the same in both. Sandbox items for a person: OI-F025-02
(store role: create only for owners, no update or delete; column security on the eight opinion columns).

## Certification

No change to live-mode readiness; certification for live is a person's, in a client environment (NFR-INT-12).

## As built (T094)

No new connector, operation or backend. F-025 uses the F-006 access reads and changes over CON-08 as the user, as planned. Store calls per door are counted in tests/system/relationship-budgets.test.ts; listNeedsAttention is over its budget (see implementation-notes.md, T090).
