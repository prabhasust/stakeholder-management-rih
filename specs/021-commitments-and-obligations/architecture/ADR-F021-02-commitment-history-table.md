# ADR-F021-02 — Commitment history in its own child table

**Status**: Proposed (G3). **Owner**: architect; compliance owner consulted (the closure note's class). **Source**:
FR-005, FR-008, FR-009, FR-023, FR-029; Story 3 sc. 4; F-023 ADR-F023-03 (the same pattern); research R-07.

## Context
- The commitment page must show the change history of due date, owner and status (FR-023).
- After a reopen, the page must still show the closure note and who closed the commitment (FR-009).
- The store's change history is class `security`. It belongs to the compliance reviewer, and no business door returns
  it (F-014 DEC-F014-13; F-023 ADR-F023-03).

## Decision
A new table, `srih_commitmenthistory` (canonical `commitment-history`), is added by CR-F021-01 part C. Its fields:
- `commitment`;
- `field`: `due-date` | `owner` | `status`;
- `fromValue` and `toValue`;
- `closureNote`: class `sensitive`, set on a status row to `done` or `cancelled`;
- `actedBy` and `actedOn`.

How the table behaves:
- **Scope**: the scope rule is `child-of` the commitment (RS-02), so each row carries the commitment's scope and
  sensitivity.
- **Writing**: a row is written only in the same change set as the change it records.
- **No changes**: rows are created and read only.
  - In the mock this is new rule **RS-22**.
  - In the real store a person confirms, in sandbox, a security role with create and read only (OI-F021-03).
- **Access class**: table class `business` (CR-F021-02 B).
- **Masking**: the backend masks every history `closureNote` whenever the commitment's `description` is hidden from the
  viewer. This is F-023's B5 rule.

## Consequences
- The page reads one more list per commitment, and shows at most 200 rows.
- Changes to consulted, informed and links are recorded by F-006's change log (FR-029). The page does not show them.

## Alternatives
- **Fields on the commitment only**: these lose earlier closes and owners.
- **The change history**: wrong class, and not shown to users.
