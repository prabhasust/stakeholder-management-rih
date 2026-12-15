# ADR-F016-01 — Interaction and timeline doors in the backend-for-frontend, over F-006

**Status**: Proposed (architect decides at G3). **Source**: F-016 FR-001 to FR-035; IA-01; constitution P3, P4, P7.

## Context
The timeline joins interactions, links, people and organisations, applies the draft rule, the removal rule and the
per-person access rule, and must never send a hidden record to the browser (FR-010, FR-011). F-013's generic doors
cannot filter by person or organisation (`record-door-fields.ts:50-54`). F-014 built the first business-record write
doors over F-006 with `once()`, `If-Match` and change sets.

## Decision
One contract, `contracts/interaction-bff.openapi.yaml`: 6 read doors (`getTimeline`, `getTimelineFilterChoices`,
`getInteraction`, `listRemovedInteractions`, `listSourceDocuments`, `getInteractionSource`) and 6 write doors
(`createInteraction`, `updateInteraction`, `confirmInteraction`, `removeInteraction`, `restoreInteraction`,
`refuseHardDelete`), in `services/bff/src/api/interaction-doors.ts` and `interaction-write-doors.ts`, layered as
F-014 (BE-03): HTTP → `services/bff/src/interactions/` (domain, no vendor import) → F-006 `access-reads` /
`access-changes` → CON-08 as the user; the source door → the F-017 and F-007 gateways as the user. Every door follows
RDC-01 to RDC-13. Reused unchanged: F-014 `once()`, `keyOf`, `versionOf`, `problemOfWrite`, `IfMatch`,
`WriteResult`, `HubUserRef`, `ReferenceValueRef`; F-013 cursor and page size; F-006 `Problem`.

## Options considered
1. Generic F-013 doors plus web-side joins — the browser would receive links and people before the access rule per
   person is applied; fails FR-010. Rejected.
2. Extend F-014's register contract — mixes two features' doors; F-014 is merged and approved. Rejected.
3. **A feature contract over F-006 (chosen)** — the F-014 pattern.

## Consequences
Twelve new operations in `SERVED_CONTRACTS`, the door inventory and (reads) the access probe. Body limit for the two
form writes needs CR-F016-05.
