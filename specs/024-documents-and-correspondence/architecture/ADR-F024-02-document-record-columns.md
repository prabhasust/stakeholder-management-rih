# ADR-F024-02 — The Document record holds its parent, retention label, label state, file facts and removal

**Status**: Proposed (G3). **Owner**: architect; compliance owner consulted (DC-02). **Source**: spec A-03; FR-002,
FR-003, FR-014, FR-019, FR-020; research R-02. **Schema change**: yes (CR-F024-01 part A).

## Context
`srih_document` holds title, url, drive and item ids, type, sensitivity label and date (F-005). FS 5.2 lists no
retention label. The parent decides the folder (FS-ACC-07, F-007 FR-003) and the page must show the labels and say
"Label not applied" (FR-003).

## Decision
Add `parentTable`, `parentRecord` (set at create, never changed: RS-25), `retentionLabel`, `labelState`
(`applied` | `not_applied`; absent read as `not_applied`), `fileName`, `fileSize`, `removal`
(`soft-deleted` | `archived` | null, with `state = archived`, as interactions and commitments). All `general`
(labels are general metadata, F-008 D-LBL; DC-02 proposed classification, the compliance owner confirms).

## Consequences
The page needs no CON-12 call to show labels; the cascade can find a record's documents by parent (CR-F024-02 A).
Existing rows (the pack's two records and F-018's attachments) get the columns from the pack and from CR-F024-05.

## Alternatives
Parent as a link row (links need a person); labels read from CON-12 per view (slow, second truth); a label-state table.
