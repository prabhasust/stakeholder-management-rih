# CR-F024-03 — Document store connector (F-007, CON-05): retention label in the store step, relabel, type codes

**Status**: Proposed (G3; DEC-F024-03). **Owning feature**: F-007 (merged). **Additive**; port 1.0.0 → 1.1.0.
**Source**: FR-003, FR-008; spec A-05; ADR-F024-04; research R-04.

## Part A — `StoreRequest.retentionLabelName`
`connectors/document-store/port.ts`: optional `retentionLabelName?: string` (1 to 100). `storeDocument` step 5 sends it
with the sensitivity label in the one CON-12 `applyLabels` call (`LabelChange` already has both fields). A refusal or
failure of either label is `stored_label_not_applied` with `labelFailure`; the file stays stored (FR-035 unchanged).
`contracts/document-store-port.md` and `connector-specification.md` §§ on store follow.

## Part B — `relabelDocument(context, ref, {retentionLabelName})`
New port operation in `DOCUMENT_STORE_OPERATIONS`: as the user, opens the item's folder (DS-04), applies the folder
level's sensitivity label and the given retention label through CON-12, returns
`{outcome: "labelled" | "label_not_applied", labelFailure?}`. No other change to the file. Contract tests and five
fault tests in simulated mode (the documents mock serves the folder read; the labels mock serves the label call).

## Part C — Document type codes are the hub's setting
`checkStoreRequest` stops refusing types outside the fixed `DOCUMENT_TYPES` (**Observed**
`document-store-connector.ts:47-50, 612`) and accepts any `^[a-z][a-z0-9-]{0,99}$`. `DOCUMENT_TYPES` stays exported for
the seed generator only. The backend checks the type against `documents.types` (FR-007, FR-008).

## Part D — Mock description
`mocks/document-store/description.ts` "leaves out": "Retention labels and holds (F-008)" becomes "Holds (F-008 D-Q5)";
retention labels are applied by the SYS-010 mock through the store step.

## Tests
T-STO-01 extended (both labels on the file through the labels mock's read back); relabel contract and fault tests;
a type code not in the old list is stored; F-018's capture tests still pass.

## Rollback
Revert; callers that send `retentionLabelName` must be reverted first (F-024 doors, CR-F024-05).
