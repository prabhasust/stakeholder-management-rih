# CR-F024-02 — Access model (F-006): the cascade follows the parent; classes for the new tables; registries

**Status**: Proposed (G3; DEC-F024-02). **Owning feature**: F-006 (merged); F-043 for the probe registry. **Source**:
FR-012, FR-020, FR-022; FS-ACC-07; research R-10, R-11.

## Part A — The documents that move with a record are those whose parent is the record (R-11)
- **Observed**: `mocks/record-store/scope-change.ts:139` `linkedDocumentIdsOf` follows `srih_link` rows whose person is
  the record. Under F-024 a person link carries a role and is not the parent, so a linked person's scope change would
  move a document stored with another record (breaks FR-020 and FS-ACC-07).
- Change: `linkedDocumentIdsOf` (and F-006's matching rule text, data-model section 13) selects
  `srih_documents` with `srih_parentrecord` = the record. Documents with no `parentRecord` (rows written before
  CR-F024-05) keep today's person-link selection, so nothing earlier changes behaviour.
- The real store: the same rule in F-006's cascade description; a person confirms it in sandbox (OI-F024-04).

## Part B — Classes for the new tables
`packages/access-model/kind-classes.ts`: `srih_documentlink: "business"`, `srih_documenthistory: "business"`. Without a
class no right applies (fail closed, P7).

## Part C — Registries
- `tests/security/ring-fencing-surfaces.ts`: a list `DOCUMENT_SURFACES` with `builtBy: "F-024"` naming the Documents tab,
  document page, history, content (open and download), the `editAddress`, settings, and each incoming-link landing.
- `mocks/ring-fence-probe/door-registry.ts` (F-043 extension point): read door ids `document-tab`, `document-one`,
  `document-history`, `document-settings` under `records-interface`, and `document-content` under
  `documents-interface`, beside `document-door-run.ts`.

## Tests
TS-24 (cascade by parent; a linked person's change moves nothing), TS-03 (probe), TS-04 (sweep).

## Rollback
Revert; the selection returns to person links.
