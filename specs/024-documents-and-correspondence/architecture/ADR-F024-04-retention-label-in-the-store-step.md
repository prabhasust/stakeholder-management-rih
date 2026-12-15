# ADR-F024-04 — The retention label is applied in F-007's store step; a relabel operation for retries

**Status**: Proposed (G3). **Owner**: architect; compliance owner consulted. **Source**: FS-DOC-04; FR-003; spec A-05;
F-007 D1, FR-035; F-008 FR-018, FR-019, D-OD3-5; research R-04. **Change request**: CR-F024-03 (F-007).

## Context
F-007's store step applies only the sensitivity label (D1) through CON-12, whose `LabelChange` already carries a
retention label name. FR-003 requires both labels in that step and no label call from F-024. The hub keeps no file
copy, so a retry cannot store again.

## Decision
`StoreRequest.retentionLabelName` (optional) is sent in the same `applyLabels` call. New port operation
`relabelDocument(context, ref, {retentionLabelName})` applies the folder's sensitivity label and the retention label
again, as the user, returning `labelled` or `label_not_applied` with the failure category. F-008's rules stay the gate
(retention label on its list, never a record-declaring label, monthly cap). Port version 1.1.0.

## Consequences
Each upload and each retry is one metered sensitivity-label call (F-008 D-OD3-4, USD 0.00185, zero in simulated mode).
The documents mock needs no change (labels are the SYS-010 mock's); its "leaves out" text changes from "Retention labels
and holds (F-008)" to "Holds (F-008 D-Q5)".

## Alternatives
F-024 calling CON-12 (breaks D1); retry by re-store (needs bytes the hub does not keep).
