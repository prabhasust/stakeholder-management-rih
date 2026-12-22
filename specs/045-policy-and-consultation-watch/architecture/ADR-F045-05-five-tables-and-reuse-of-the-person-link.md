# ADR-F045-05: Five new record-store tables; person links reuse `srih_link`; removal archives

**Status**: Proposed (architect, G3). **Date**: 2026-12-18. **Feature**: F-045. **Decision**: DEC-F045-10.
**Change requests**: CR-F045-01, CR-F045-02.

## Context

FR-002, FR-006 to FR-010 need stored watch items, issue and person links, decisions, receipts and a read position in
the hub's system of record (P20). AGENTS.md: a schema change needs an ADR and a G3 change request.

## Decision

- New tables `srih_watchitem`, `srih_watchitemissue`, `srih_watchdecision`, `srih_watchreceipt`,
  `srih_watchreadposition` (`data-model.md` §1; `contracts/record-store-f045-delta.md`), added by F-022's steps
  (canonical schema, `TABLE_NAMES`, scope rule, kind class, `SIMULATED_ONLY_TABLES`, mock rules, F-005 contract and
  seed schema).
- A watch link to a person is an `srih_link` row with artefact `watchitem:<id>`, so the existing role-side check and
  `link-stricter` scope rule apply (CR-F045-01 adds the artefact table and allows archiving such a link).
- Removing a link sets `state: archived`; nothing is deleted (BRU-10, FR-008). A watch item is never archived.

## Consequences

- All five tables answer `unavailable` outside simulated mode until the real Dataverse solution holds them
  (DEC-F005-02), as F-022's do.
- Additive only; no existing field changes (API-10).

## Alternatives considered

1. One generic link table for watch items: a second definition of a person link (P3).
2. Delete on unlink: loses the audit trail.
