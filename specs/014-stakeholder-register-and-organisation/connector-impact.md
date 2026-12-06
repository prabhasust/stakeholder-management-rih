# Connector specification impact (D11) — F-014

**Ready for review.** No new connector or backend. Two existing connectors and their mocks change, each with its mock in
the same change (P18). Live mode stays refused (decision 2); sandbox is run by a person.

| Connector | System | Mode in this build | Change | Mock | Mock exists? | Contract file | Specification to update |
|---|---|---|---|---|---|---|---|
| CON-08 | SYS-006 Dataverse | simulated | CR-F014-01: `applyChangeSet`; history earlier/new values filled only for an `AuditCallContext` (contract tests only, never a user route; `unavailable` outside simulated mode; plan feedback 3); `listAbove`/`listUnder` (refused `unavailable` in sandbox and live until OI-F014-01 is confirmed); `whereIn`; organisation `verified`/`source`/`earlierName`/`nameChangedOn`; third service use `writeInternalPerson` with `DirectorySyncCallContext` | records mock: `$batch` change sets, audit values, hierarchy operators, `In`, persona `records-directory-sync` and rule RS-18; identity `records-audit` and rule RS-19 (`changes` to `records-audit` only, never to a persona) | Yes (F-005) | `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`, `record-store-port.md` | F-005 `connector-specification` and `mocks/record-store/SPEC.md` (RS-18 and RS-19 rows) |
| CON-01 | SYS-001 Entra ID | simulated | CR-F014-02: `businessPhones`, `department` in user reads | identity mock `USER_FIELDS` | Yes (F-004) | F-004 `connector-specification-con-01.md`, `identity-seed.schema.json` | as named |

## Service-identity uses (constitution P6)

| Use | Connector | Identity | Allowed | Refused | Listed in |
|---|---|---|---|---|---|
| Access-log append, count-only (existing) | CON-08 | F-006 service identity | as F-006 | as F-006 | F-006 plan |
| **Internal people (new)** | CON-08 | directory-sync identity | upsert by `hubUser` of a `contact` with `personType = internal`: create with the fixed values, or change directory fields only; no read | any read, every other table, external people, assignments, links, archive, delete, scope/level/type/pair change; any user token presenting it | SYS-006 `acts_as` (commit `8d1e204`); plan Constitution Check P6 |
| History values (new; not a service use and not a user route; plan feedback 3) | CON-08 | audit call context (`AuditCallContext`; `records-audit` in the mock), made only in CON-08 contract tests; simulated only, no credential in F-014 | `readChangeHistory` with `changes` | every other read, list, search and write; any user route or user token presenting it; any call outside simulated mode (`unavailable`) | CR-F014-01 part B; RS-19; TS-44 |
| Directory read (existing use, new fields) | CON-01 | the hub's app identity, `Directory.Read.All` | read users | any write | `graph-permission-register.yaml` (owner updates reason, OI-F014-02) |

## Five fault modes per new operation (FR-028; SIM-MCK-05)

down; slow (10-second delay); throttled (HTTP 429); bad data; duplicate — for `applyChangeSet`, `readChangeHistory`
(values), `listAbove`, `listUnder`, `listRecords` with `whereIn`, `writeInternalPerson`, and CON-01 `listUsers` with
the new fields. Expected: retry only on 429/503/504/time-out (IA-09), then the category the door maps to a plain
message; a change set is never half applied. TS-34, TS-35, TS-42.

## Certification

No change to live-mode readiness; certification for live is a person's, at a client environment (NFR-INT-12).
