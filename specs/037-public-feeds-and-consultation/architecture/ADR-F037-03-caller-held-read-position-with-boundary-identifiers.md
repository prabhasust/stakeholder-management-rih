# ADR-F037-03: A caller-held read position with the identifiers at its boundary

**Status**: Proposed (architect, G3). **Date**: 2026-12-08. **Feature**: F-037. **Decision**: DEC-F037-03.

## Context

FR-001, FR-002 and FR-013 ask each feed read to return the point from which the next read continues, so that "a read from that point returns every later change once and nothing earlier", and a failed read leaves that point unchanged. CF-04 and FR-013 say the connector holds no state beyond tokens and that point, which it returns to its caller. SIM 5.4 gives only a time parameter (`changedSince`, `since`). A real public source will not issue a cursor of ours.

## Decision

- `ReadPosition { feed, organisationName?, since, seenAtSince[] }` (`data-model.md` §1.6) is returned with every successful read and handed back by the caller.
- The mock reads are inclusive (`>=`), sorted by time then `itemId`, and paged (`limit` ≤ 200, `hasMore`).
- The connector leaves out items whose `itemId` is in `seenAtSince`. The next position is the time of the last item returned plus the `itemId`s returned at exactly that time; when that time equals the old `since`, the old identifiers are kept as well. A read with no new item leaves the position as it was.
- **No progress**: the read fails with `bad_data` `no_progress`, position unchanged, when every element of a non-empty page is rejected, or when `hasMore` is true and the position would not change. The second case is what 200 or more items at one instant produce, because the inclusive read returns the same 200 again. The failure is visible, never a silent loss or an endless loop. The connector specification §10 records this limit.
- A failure returns no position (FR-013).

## Consequences

- Same-time items are neither lost nor repeated. A test plays two changes at one simulated time across two reads (T-POS-02).
- The connector stays stateless (ADR-F017-03 is the same pattern for the calendar connector).

## Alternatives considered

1. Exclusive time only: loses an item that arrives later at the same time as the last item read.
2. A mock-issued opaque cursor: not available from a real public source.
3. No paging: one reply could be unbounded (threat D-02).
