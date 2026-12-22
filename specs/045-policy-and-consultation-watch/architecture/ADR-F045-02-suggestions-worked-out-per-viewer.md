# ADR-F045-02: Suggestions are worked out per viewer on read; only decisions are stored, one per pair

**Status**: Proposed (architect, G3; product owner confirms P-01 rejection effect). **Date**: 2026-12-18.
**Feature**: F-045. **Decisions**: DEC-F045-02, DEC-F045-05, DEC-F045-09, DEC-F045-13.

## Context

FR-006 and spec feedback 1 ruling 1: a suggestion is worked out for the viewing user with that user's access when they
open the item; it is not stored; an accepted one becomes a link; a rejected one is remembered and hidden from everyone.
US2-11: two users deciding at once, exactly one decision takes effect.

## Decision

- The BFF runs the rule of `data-model.md` §3 as the caller on `getWatchItem` and, batched per page, on
  `listWatchItems`. Nothing is written by a read.
- `srih_watchdecision` holds one row per (watch item, target kind, target), unique in the store (RS-W4). Accept
  writes the decision then the link; reject writes the decision only. The second writer gets 412 from the store,
  mapped to 409 `already_decided` with the role and outcome of the first.
- A decided pair (any outcome) is never suggested again to anyone (P-01 Proposal, DEC-F045-05). A hand link is still
  possible.
- At accept time the rule is evaluated again for the caller; a target that no longer qualifies is 409 `not_suggested`.

## Consequences

- Two users can see different suggestion lists (spec edge case). A user with a narrower view can reject a pair a
  wider user never saw (spec review point 3); this is P-01 for the approver.
- Store reads per open are fixed per page (`nfr-verification-plan.md`).

## Alternatives considered

1. Suggestions computed by a job and stored: forbidden (FR-006, NFR-SEC-A11).
2. Separate accept and reject tables: no shared unique key, so both could win.
3. A lock in the BFF: does not hold across BFF instances.
