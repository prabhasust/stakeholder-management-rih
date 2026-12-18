# ADR-F024-01 — Document doors over F-006, one contract

**Status**: Proposed (G3). **Owner**: architect. **Source**: FR-001 to FR-026; research R-01.

## Context
F-024 needs a record's Documents tab, a document page, open and download, writes (upload, change, hand over, links,
soft delete, archive, label retry) and a settings route for the hub administrator before F-034. F-013's generic record
doors are read-only and cannot store a file.

## Decision
One contract, `contracts/document-bff.openapi.yaml` (15 operations: 5 read, 10 write), served by `services/bff` in
`api/document-doors.ts` (reads), `api/document-write-doors.ts` (upload and changes), `api/document-link-doors.ts`
(links), `api/document-settings-doors.ts` (settings), over F-006's read and change sequences as the signed-in user.
Three path roots that cannot collide: `/api/v1/documents`, `/api/v1/record-documents/{table}/{recordId}`,
`/api/v1/document-settings`. Conventions reused: F-013 RDC-01 to RDC-13, F-014 `IfMatch`/`once()`, F-023's link-door
shape, F-006 `Problem` (no new problem type).

## Consequences
One place for every document rule; door inventory and access probe gain the five read doors. The upload door needs a
route body limit of 5,600,000 characters (base64 of 4 MB plus fields), set per route as F-018's capture doors do.

## Alternatives
Generic doors (read-only); one path root (collides with `{driveId}/{itemId}`); a separate upload service (a new
component and a second access path, P3/P7).
