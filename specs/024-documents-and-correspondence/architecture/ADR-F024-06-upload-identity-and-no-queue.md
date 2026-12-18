# ADR-F024-06 — One upload, one id: UUID v5 of user, parent, title and content; no queue

**Status**: Proposed (G3); the "no queue" part is **Decided** by the product owner (Q6, 10 Dec 2026, option A).
**Owner**: architect. **Source**: FR-005; SIM-MCK-05, SIM-CON-04; F-007 DEC-F007-06, Q3; FS D12; research R-05.

## Context
FR-005: two uploads are the same when they come from the same user for the same parent with the same title and file
content; one file and one record must result. Q6: when the store is down nothing is saved or queued.

## Decision
`hubDocumentId` = UUID v5 (fixed F-024 namespace) of `user oid | parentTable | parentRecord | title | SHA-256(bytes)`.
It is the Document id and F-007's file-name prefix. Store: exactly once by prefix (F-007). Record: the change set
creates the row with that id; a conflict is read back as the same upload. Store failure → 503 `store_unavailable`,
nothing saved. Record failure after store → 503 `record_not_saved`; a retry completes it with no second file.

## Consequences
No outbox, no copy. A file stored without its record (never retried) stays in its folder, labelled, outside the hub
(OI-F024-06, reported by F-033). Same title and bytes by the same user to the same record later is the same upload by
definition (the spec's rule); a user who wants a second copy changes the title.

## Alternatives
Random id (duplicates on retry); Idempotency-Key only (lost on restart; not the spec's rule); outbox (forbidden by Q6).
