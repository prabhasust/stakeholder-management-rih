# ADR-F021-01 — Commitment doors over F-006, in their own contract

**Status**: Proposed (G3). **Owner**: architect. **Source**: FR-001 to FR-031, FR-035; F-013 record-door conventions
RDC-01 to RDC-13; F-023 ADR-F023-01 (the same choice for risks); research R-01.

## Context
Commitments need things that F-013's generic record doors do not give:
- the owner and naming rules;
- the close and cancel rules;
- worked-out overdue and due-soon groups;
- a board of four columns;
- the header's fourth fact;
- a Home summary;
- removal and restore.

Every surface must count only records the user may open (FR-027).

## Decision
There is one contract, `contracts/commitment-bff.openapi.yaml`, with **15 operations**:
- **5 reads**: `listCommitments`, `getCommitmentBoard`, `getMyCommitmentsSummary`, `listRemovedCommitments` and
  `getCommitment`.
- **10 writes**: `createCommitment`, `updateCommitment`, `deleteCommitment` (always refused), `changeCommitmentStatus`,
  `changeCommitmentOwner`, `changeConsultedAndInformed`, `addCommitmentPersonLink`, `endCommitmentPersonLink`,
  `removeCommitment` and `restoreCommitment`.

The doors are served by `services/bff` under `/api/v1/commitments` (CR-F021-07). Each door runs F-006's read or change
sequence as the signed-in user: decide, log, then call the store through CON-08.

Lists and the board read at most **1,000** commitments as the user. Order, pinned groups, columns, the title match and
every total are then worked out over the rows returned. `complete: false` says when the cap or a link read cut the
answer short.

Domain code lives in `services/bff/src/commitments/`. The HTTP handling and input limits live in
`services/bff/src/api/commitment-*.ts`.

## Consequences
- No store aggregate and no service-identity count is used, so no count can include a hidden record.
- Lists beyond 1,000 commitments are F-036's (load).
- The doors reuse definitions from other features:
  - F-006 `Problem` kinds; no new problem type is added;
  - F-013 `Cursor` and `PageSize`;
  - F-014 `IfMatch` and `HubUserRef`;
  - F-016 `Removal` and `PersonRef`;
  - F-023 `RoleRef`.

## Alternatives
- **F-013 generic doors**: these are read-only and have no rules for status, owner or the board.
- **Store-side counts**: CON-08 has no aggregate operation, and a count run as a service would break P6.
