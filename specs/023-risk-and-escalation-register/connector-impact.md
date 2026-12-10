# Connector specification impact (D11) — F-023

**Ready for review.** No new connector or backend. CON-08 and the records mock change together (P18; CR-F023-01).
Live mode stays refused (decision 2); sandbox is run by a person. CON-04 (Teams) and CON-02 (Outlook mail) are **not
used**: F-032 delivers the notification (Q1).

| Connector | System | Mode in this build | Change | Mock change | Mock exists? | Contract file | Specification to update |
|---|---|---|---|---|---|---|---|
| CON-08 | SYS-006 Dataverse | simulated | CR-F023-01: risk `escalatedTo` as level, `escalatedBy`; rating read-only enforced; tables `srih_riskescalation`, `srih_escalationevent`, `srih_riskrelation` (entity sets, mapping, user lookups `actedBy`, `flaggedBy`, `escalatedBy`); no new port operation — `createRecord`, `readRecord`, `listRecords` (with `whereIn`), `updateRecord`, `archiveRecord`, `applyChangeSet` are reused; the risk doors do not use `searchRecords` (R-11) | columns; `PARENT_COLUMN` and `KIND_CLASS_OF_ENTITY_SET` entries for the three tables; RS-20 (rating); RS-21 in `table-privileges.ts` (append-only history and event); `SPEC.md` rows; `description.ts` `RULES` RS-20, RS-21 | Yes (F-005) | `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`, `record-store-port.md` | F-005 connector specification and `mocks/record-store/SPEC.md` |

## Service-identity uses (constitution P6)

**None new.** Every F-023 read and write, the escalation event included, is made as the signed-in user. Existing uses
(F-006 access-log append and count-only; F-014 directory sync; F-014 audit call context in CON-08 contract tests only)
are unchanged; TS-09 and TS-23 use the audit call context exactly as F-014's TS-15 does.

## Five fault modes per new operation shape (FR-025; SIM-MCK-05)

down; slow (10-second delay); throttled (HTTP 429); bad data; duplicate — for create, read, list (`whereIn`), update and
archive on the three new tables, the risk update with the new columns, and the escalate and clear change sets.
Expected: retry only on 429/503/504/time-out (IA-09), then the problem the door maps to a plain message; a change set is
never half applied. TS-31, TS-32.

## Simulated and sandbox parity (FR-025)

The CON-08 contract tests of TS-32 are written once and run in simulated mode by the agent; a person runs the same file
in sandbox mode (`sandbox-handoff.md`). The expected results are the same in both. **As built**: the records mock also
has one test-only control, `removeRow`, used to show a store with no matrix row; no door or connector call reaches it.

## Certification

No change to live-mode readiness; certification for live is a person's, in a client environment (NFR-INT-12).
