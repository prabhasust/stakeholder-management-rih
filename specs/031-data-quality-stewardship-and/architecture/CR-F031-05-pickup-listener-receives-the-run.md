# CR-F031-05 — F-009 directory pick-up: the success listener receives the run

**Status**: Proposed; approver the architect (F-009 owner) (DEC-F031-05). **Owner feature**: F-009 (merged). Additive.

## Change

`services/bff/src/directory-access/directory-pickup.ts`: `afterSuccessfulPickup(listener)` calls each listener with one
argument `{ previous: MembershipRecord; next: MembershipRecord; changes: AccessChange[] }` (the record before this run,
the record it just wrote, and the run's `PickupRunResult.changes`). Existing listeners (usage marks, internal-people
sync wiring) take no argument and are unchanged. Still called without waiting, after the record is replaced.

## Why

The internal-people sync needs to know who left, moved or joined in this run (ADR-F031-06). The membership record
alone holds only the present; the change list alone does not show a user who was absent before.

## Not changed

When the pick-up runs, what it reads, the one-hour rule, access-change events and the security outbox.

**Evidence**: TS-12 (the listener gets the run; an existing listener still runs).
