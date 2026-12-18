# CR-F035-01 — Record store (F-005): four new tables and two mock rules

- **Raised by** the F-035 plan session (agent), 10 Dec 2026. Owner of the changed artifacts: architect (F-005 owner).
- **What changes** (ADR-F035-02, ADR-F035-03; `data-model.md` §1):
  - **A. Canonical model**: new schemas `activity.schema.json`, `follow.schema.json`, `mention.schema.json`,
    `noted-mark.schema.json` in `packages/canonical-model/schemas/` (each field with `x-data-class` as data-model §1;
    `follow`, `mention`, `noted-mark` declare `x-party-columns`); `types.ts` interfaces, `TableTypes`, a new
    `ACTIVITY_TABLE_NAMES` list and `TABLE_FIELDS`; `table-rules.ts` `child-of` for each (`parentField: record`,
    `parentTables` per data-model).
  - **B. Store contract**: `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` `Record` oneOf
    and `x-schema-by-entity-set` gain `srih_activities`, `srih_follows`, `srih_mentions`, `srih_notedmarks`;
    `records-seed.schema.json` entity-set enum. `mapping.ts` reads them from the contract (no list of its own, **Observed**).
  - **C. Records mock**: `record-rules.ts` parent binds; `table-privileges.ts` `APPEND_ONLY_TABLES` gains `srih_activities`
    and `srih_mentions`; `UPDATABLE_COLUMNS` for `srih_follows` (`following`, `since`, `stoppedOn`) and `srih_notedmarks`
    (`noted`, `notedOn`), by a party only; `role-rights-copy.ts` `KIND_CLASS_OF_ENTITY_SET`; `description.ts`; `SPEC.md`.
    **RS-25** (activity and mention rows are create and read only) and **RS-26** (party-only rows: a row of a table
    with party columns is returned only to a caller named in one of them, within scope and clearance; only a party may
    update it). The highest rule in use is RS-24 (F-025), **Observed** `mocks/record-store/SPEC.md:43`.
  - **D. Pack routing**: `data/synthetic/hub-records.ts` `KIND_CODES`, `ENTITY_SETS`, `ID_COLUMNS` (next GUID codes after
    `0019`); `config/seed-routing.json` rule R10 gains the four kinds; `data/synthetic/types.ts`.
  - **E. Tests**: `tests/unit/record-store-mapping.test.ts`, `tests/security/access-mock-parity.test.ts` gain the tables.
- **Why:** FR-026 (follows, mentions and marks in SYS-006); FR-003 (activity entries); research R-01, R-04.
- **Impact:** scope — none outside F-035; design — additive (no existing table, column or rule changes); tests — CON-08
  contract and fault tests per new table (TS-21); cost — none; schedule — part of F-035's tasks; risk — low (additive).
  Existing consumers are unaffected: no existing schema changes.
- **Gates to re-approve:** none for F-005 (additive; recorded here and approved at F-035 G3 by the F-005 owner,
  DEC-F035-01).
- **Decision:** pending (architect, at G3).
