# ADR-F024-05 — Document history table

**Status**: Proposed (G3). **Owner**: architect; compliance owner consulted. **Source**: FR-021; FS-ACC-08;
NFR-DAT-01; research R-09. **Schema change**: yes (CR-F024-01 part B).

## Context
The document page shows a history with who, when and earlier and new values. F-006's access log is class `report`
(compliance reviewers only) and cannot feed a page.

## Decision
New child table `srih_documenthistory` (created and read, never changed or deleted; RS-26), written in the same change
set as each change: upload, field change (one row per field), link, unlink, person link and unlink, hand over, soft
delete, archive, label retry. Values are ids or plain values, never file content. Rows naming a record or person the
user may not open are not shown or counted. Class `business` (CR-F024-02 B). Kept at least seven years (never
deleted; retention F-006, F-008).

## Consequences
One extra write per change in an all-or-nothing change set; one read per page view.

## Alternatives
Access log (wrong class); CON-08 change history (audit call context only); F-021's commitment history (other table).
