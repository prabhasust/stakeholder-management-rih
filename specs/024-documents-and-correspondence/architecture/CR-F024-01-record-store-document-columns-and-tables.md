# CR-F024-01 — Record store (F-005): document columns, link and history tables, topics association

**Status**: Proposed (G3; DEC-F024-01). **Owning feature**: F-005 (merged). **Additive.** Connector and mock change
together (P18). **Source**: ADR-F024-02, ADR-F024-03, ADR-F024-05; research R-02, R-03, R-09.

## Part A — Document columns (ADR-F024-02)
- `packages/canonical-model/schemas/document.schema.json` gains `parentTable` (enum `contact`, `account`,
  `srih_interaction`, `srih_commitment`, `srih_risk`, `srih_issue`, `srih_position`), `parentRecord` (uuid),
  `retentionLabel` (≤ 100), `labelState` (enum `applied`, `not_applied`), `fileName` (≤ 120), `fileSize` (integer 1 to
  4,194,304), `removal` (enum `soft-deleted`, `archived`, null); all `x-data-class: general`. `x-required-on-create`
  unchanged (F-018's attachment writes stay valid until CR-F024-05).
- `packages/canonical-model/types.ts` (`Document` type, `TABLE_FIELDS.document`), `connectors/record-store/mapping.ts`
  (columns; `TABLES_WITH_REMOVAL` gains `document`), `specs/005-…/contracts/record-store-webapi.openapi.yaml`
  (`srih_documents` schema), `mocks/record-store/columns.ts`.
- New mock rule **RS-25**: an update of `srih_documents` that changes `srih_parenttable` or `srih_parentrecord` is
  refused `bad_data` naming the column (set at create only).

## Part B — Two new tables (ADR-F024-03, ADR-F024-05)
- `document-link.schema.json` (`x-table: srih_documentlink`, `x-scope-rule: child-of:srih_document`, required
  `document`, `linkedTable`, `linkedRecord`; `linkedTable` enum `account`, `srih_interaction`, `srih_commitment`,
  `srih_risk`, `srih_issue`, `srih_position`).
- `document-history.schema.json` (`x-table: srih_documenthistory`, `child-of:srih_document`, required `document`,
  `action`, `actedBy`, `actedOn`; fields of `data-model.md` §5).
- `TABLE_NAMES`, `TABLE_FIELDS`, `table-rules.ts`, mapping, Web API contract and mock columns follow.
- New mock rule **RS-26**: a create of `srih_documentlinks` whose linked record's scope or sensitivity differs from
  the document's is refused `bad_data` naming `srih_linkedrecord` (store copy of Q3; early warning only).
- New mock rule **RS-27**: update or delete of `srih_documenthistories` is refused (created and read only); RS-12's
  archive is the only end of a `srih_documentlinks` row.

## Part C — Topics association
- `ASSOCIATIONS` in `connectors/record-store/mapping.ts` gains `documentTopics: { table: "document", navigation:
  "srih_document_topic", targetSet: "srih_topics" }`; `Relationship` in `port.ts` gains `"documentTopics"`.
- `ListOptions.expandTopics` and `relatedTo` are widened from "interaction only" to interaction and document (the
  document expands `documentTopics`).
- The records mock serves the new relationship with the same rules as `srih_interaction_topic`.

## Tests (the tasks stage writes them first)
Contract tests for each column and table in simulated mode with the five fault modes; RS-25, RS-26, RS-27 refusals; a
create with `parentTable` outside the enum is `bad_data`; F-016's and F-018's existing contract tests still pass.

## Rollback
Revert the commit; no stored data outside the pack uses the columns (simulated only).
