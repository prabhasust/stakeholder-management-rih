# CR-F024-05 — Capture (F-018): stored attachments carry their parent, file facts and both labels

**Status**: Proposed (G3; DEC-F024-09). **Owning feature**: F-018 (merged). **Additive.** **Source**: FS-DOC-04
(every document carries both labels); FS-CAP-09; FR-003, FR-013; research R-02, R-03.

## Change
`services/bff/src/capture/store-attachment.ts` `recordDocument` (**Observed** :27-48) also writes `parentTable`
`srih_interaction`, `parentRecord` (the interaction), `fileName`, `fileSize`, `labelState` and `retentionLabel`, and
passes `retentionLabelName` from `documents.retentionMapping` (interaction) in its F-007 store request (CR-F024-03 A).
With no mapping for interactions the attachment is stored with the sensitivity label only and `labelState`
`not_applied` (F-018's job has no user to refuse; the document page then offers "Try the label again"). The
`documents` association stays, for F-016 and F-018's own readers.

## Why
Without it, attachments would carry no retention label (FS-DOC-04) and would not appear in F-024's Documents tab,
which reads the parent column (one definition, ADR-F024-03).

## Tests
F-018's attachment tests extended: the record carries the parent and labels; the tab lists the attachment.

## Rollback
Revert; attachments again carry only the sensitivity label and are read as `not_applied`.
