# ADR-F016-02 — One timeline building block with registered entry kinds and keyset paging

**Status**: Proposed. **Source**: FR-001 to FR-004, FR-006; Story 8; `features.yml` F-016 and F-013 entries;
constitution P3; DC-05.

## Context
F-021 (commitments), F-018 (capture) and F-035 (activity feed) need the same timeline: two groups, one entry layout,
one access behaviour, exact paging. Each adding its own would break "one definition" (P3) and "one access rule on
every surface" (DC-05).

## Decision
- Backend registry `services/bff/src/timeline/entry-kinds.ts` (`TimelineEntryKind`, `registerTimelineEntryKind`);
  one door `getTimeline` merges kinds by the sort key `(groupRank, dateKey, subjectKey, id)` and pages with a keyset
  carried in F-013's signed cursor (research R-02).
- Web block `apps/web/src/shared/timeline/` (`Timeline`, `TimelineEntry`, `TimelineFilters`,
  `entry-kind-display.ts`, `timeline-place.ts`), shown through F-013's record-page `timeline` slot.
- A kind states each entry's group and whether it is a system entry; the block never decides that.
- Contract: `contracts/timeline-building-block.md` TB-01 to TB-04.

## Options considered
1. Per-kind doors merged in the browser — no exact paging across kinds; access steps repeated per kind. Rejected.
2. A stored "timeline" table written by each feature — a second copy of every record, its access rule and its
   deletions. Rejected (P3, P20).
3. **Registry + keyset merge (chosen).**

## Consequences
A later kind is a registration plus a display entry, with no change to the block (SC-008, tested with a test-only
commitment kind). Keyset needs CON-08's `after` and two-field `orderBy` (CR-F016-01 part C).
