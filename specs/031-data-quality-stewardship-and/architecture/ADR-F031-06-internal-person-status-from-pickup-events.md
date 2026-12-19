# ADR-F031-06 — An internal person's status is written from the pick-up's leaver, mover and join events

**Status**: Proposed (architect; security lead consulted). **Date**: 2026-12-15. **Feature**: F-031. **Resolves**: spec
OI-07 (the sync's own write).

## Context

FR-009, FR-029, Q9: the directory pick-up marks an internal person Left (leaver), Moved (mover) or Active (rejoin); no
user may change it. F-014's internal-people sync writes six directory fields only, skips leavers, and runs after each
successful F-009 pick-up through `afterSuccessfulPickup(listener)` with no arguments (**Observed**). The spec's
OI-07 asks whether the sync's own write of the mark needs a change request against F-014: it does, because IPS-03 and
RS-18 forbid every other column.

## Decision

- F-009's listener also receives `{ previous, next, changes }` of the run (CR-F031-05, additive).
- The sync derives at most one event per account (`left`, `moved`, `active`; contract `internal-person-status.md`) and
  adds `personStatus` to its upsert only on an event; otherwise the status is left as it is (Q9 option 1).
- RS-18 and the real store's role allow `personStatus` on internal people and nothing more (CR-F031-04 part A).
- The mover rule reads `identity.hubGroupScopes` through the no-user settings read (CR-F031-01 option B).

## Consequences

- F-014 FR-023 and SC-007 stand: users are still refused (`directory_owned`).
- A mover split over two pick-ups is not marked (OI-F031-06, Assumption).
- Under CR-F031-01 option A there is no scope mapping with no user, so `moved` is never written (FR-009 in part).

## Alternatives rejected

A user-cleared Moved (rejected by FB3-4); a timer that clears Moved (Q9 option 2, a new F-009 rule).
