# Records mock (SYS-006): pointer to the approved specification

The approved text is `specs/005-record-store-connector-and/mock-specification.md` (FR-031, SIM-MCK-17). This file does not repeat it.
Test code; never deployed to a client (SIM-MCK-18, SIM-CON-10).

- Stands in for `SYS-006` Dataverse, for connector `CON-08`.
- Copies the Dataverse Web API slice in `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`, the file CON-08 also reads.
- Starts with `npm run start:local`, on the same run manager as the other mocks, from `data/synthetic/seeds/sys-006.json`. It refuses a seed built from another pack version (SYN-SEED-04).
- Describes itself: `createRecordStoreMock(...).describe()` gives its version, the contract version, every rule it applies (RS-01 to RS-13) and everything it leaves out (`description.ts`, tested by `tests/unit/records-mock-description.test.ts`).
- Access: RS-09 and RS-10 are a copy of the access rule, early warning only (NFR-INT-11). The seed names the two mock personas as viewers; which seeded user may read a row is the mock's rule (DEC-F005-16, decision 5).
- Files: `server.ts` (HTTPS loopback, TLS 1.2 or higher, mock tokens only), `operations.ts`, `lookups.ts`, `search.ts`, `odata-query.ts`, `store.ts`, `access-rules.ts`, `faults.ts`, `columns.ts`, `reply.ts`, `tls.ts`.

## What it leaves out

The list is `LEFT_OUT` in `description.ts`, copied from section 6 of the approved specification, so a reader of the running mock sees the same list.
