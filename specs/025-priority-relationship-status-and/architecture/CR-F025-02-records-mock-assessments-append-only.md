# CR-F025-02 — Records mock and CON-08 (F-005): assessments are create and read only (RS-22)

**Status**: Proposed (G3). **Owning feature**: F-005 (merged; owner: architect, under WVR-001). **Needed by**: FR-004,
FR-006, FR-023; ADR-F025-02. Decision: DEC-F025-01.

## Change

- `mocks/record-store/table-privileges.ts`: `srih_assessments` joins the append-only tables (create and read only):
  update and archive are refused with 403, as RS-21 does for F-023's tables (**Observed** lines 29-38).
- New mock rule id **RS-22** ("assessments are append-only"), the next free id (**Observed**: the highest in use is
  RS-21). Rows added to `mocks/record-store/SPEC.md` and to `description.ts` `RULES`.
- A create with a record id that already exists answers the store's conflict (409/412 as the mock does today for a
  duplicate id); the connector maps it so the door can read the row back (R-06). If the mock does not do this today,
  this CR adds it, with its contract test (TS-27).
- F-005's Web API contract (`record-store-webapi.openapi.yaml`) gains a note on `srih_assessments`: PATCH and DELETE
  refused (403) by the hub's store role (sandbox item OI-F025-02).
- No new port operation, no schema change, no new column. `priorityScore` stays read-only and unwritten (ADR-F025-03).

## Noted, not changed here

The mock's SPEC.md uses RS-20 and RS-21 twice each and RS-14 clashes (**Observed**, SPEC.md:41, 42, 45, 56, 61);
`description.ts` and SPEC.md disagree on the list. F-025 takes RS-22, which is used nowhere, and does not renumber
others' rules (that is a decision for the F-005 owner, already on the roadmap per constitution 1.4.0's report).

## Tests

TS-27 (CON-08 contract tests for assessment create, read, list with `whereIn`, and the refused update and archive, each
with the five fault modes), TS-08.
