# Records mock (SYS-006): pointer to the approved specification

The approved text is `specs/005-record-store-connector-and/mock-specification.md` (FR-031, SIM-MCK-17). This file does not repeat it.
Test code; never deployed to a client (SIM-MCK-18, SIM-CON-10).

- Stands in for `SYS-006` Dataverse, for connector `CON-08`.
- Copies the Dataverse Web API slice in `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`, the file CON-08 also reads.
- Starts with `npm run start:local`, on the same run manager as the other mocks, from `data/synthetic/seeds/sys-006.json`. It refuses a seed built from another pack version (SYN-SEED-04).
- Describes itself: `createRecordStoreMock(...).describe()` gives its version, the contract version, every rule it applies (RS-01 to RS-14) and everything it leaves out (`description.ts`, tested by `tests/unit/records-mock-description.test.ts`).
- Access: RS-09 and RS-10 are a copy of the access rule, early warning only (NFR-INT-11). The seed names the two mock personas as viewers; which seeded user may read a row is the mock's rule (DEC-F005-16, decision 5).
- Files: `server.ts` (HTTPS loopback, TLS 1.2 or higher, mock tokens only), `operations.ts`, `lookups.ts`, `search.ts`, `odata-query.ts`, `store.ts`, `access-rules.ts` (RS-09, RS-10), `record-rules.ts` (RS-01 to RS-08, RS-11 to RS-13), `table-privileges.ts` (RS-14), `faults.ts`, `columns.ts`, `reply.ts`, `tls.ts`.

## Rules the mock applies (FR-032)

The same list is `RULES` in `description.ts`. A refusal of a write is a 400 whose message starts `SRIH:<rule>:<column>`; the connector reads it to name the field (ADR-001). Source: `data-model.md` section 5.

| Rule | What it does | Refusal | Source |
|---|---|---|---|
| RS-01 | A no-parent record needs scope and sensitivity; a reference row takes hub-wide and general | 400, column named | FR-014 a |
| RS-02 | A child takes its parent's scope and sensitivity; a differing value is refused | 400, column named | FR-014 b |
| RS-03 | A link takes the stricter sensitivity and the shared scope, or both scopes | 400, column named | FR-014 c, Q8 |
| RS-04 | A link has exactly one role, and the role's side matches the person's type | 400, `srih_role` | FR-016 |
| RS-05 | An interaction is confirmed only with its internal and (unless internal only) external person links | 400, `srih_status` | FR-017 |
| RS-06 | Required fields and values of the column's type, size and list; an internal person has one hub user | 400, column named | FR-025, FR-022 |
| RS-07 | A retired reference value is refused on a new record or link | 400, column named | FR-026 |
| RS-08 | An undeclared column (including `governmentid`, `birthdate`, `mobilephone`) or one the store sets is refused | 400, column named | FR-023 |
| RS-09 | A user sees a record only with its scope and clearance; otherwise 404 and left out of lists, search, count, feed and history | 404 | FR-029 |
| RS-10 | Opinion columns read as null without the column profile; an AI suggestion's value follows the class of its target field | null | FR-024, FR-029 |
| RS-11 | A change with an out-of-date version is refused; the earlier change stays | 412 | FR-043 |
| RS-12 | Archive hides a record from default lists and search; there is no restore | 400 on a restore | FR-003 |
| RS-13 | A change of scope or sensitivity after creation is refused from any writer | 400, column named | FR-014 d |
| RS-14 | On F-008's four tables (`srih_elevationrequests`, `srih_elevationsteps`, `srih_securityeventoutboxes`, `srih_readcursors`): audit tables take create and read only; the outbox changes `srih_status`, `srih_attempts`, `srih_nextattemptat`, `srih_lasterrorcategory`; the cursor table changes `srih_cursor`, `srih_updatedat`; no delete. These rows are hub-wide and restricted (scope rule `security`) | 403 | CR-F008-03; F-008 data-model.md section 2 |

Decisions the mock makes where the approved text is silent (**Proposal**; each is checked at the code gate): "internal only" (FS-DM-02) is read from the setting `interaction.internalOnlyTypes`, a comma list of interaction types, which no seeded row holds; the owning team is a fixed team for each scope and sensitivity pair; an AI suggestion names its target as `<table>:<id>` and its field by canonical name; the real store's codes and shapes for these are a [Confirm] item (DEC-F005-15).

## What it leaves out

The list is `LEFT_OUT` in `description.ts`, copied from section 6 of the approved specification, so a reader of the running mock sees the same list.
