# Contract — internal person status from the directory (FR-009, FR-029; ADR-F031-06; CR-F031-04 part A, CR-F031-05)

> **Not built in this build, 2026-12-15 (OI-F031-DEC01): no mover event.** The sync has no scope mapping, so a mover is
> never marked Moved. Only the Left event (leaver) and the Active event (rejoin) are built. FR-009's mover rule is
> partial and carried, not claimed. The text below is kept for the owner.

**Ready for review.** An addition to F-014's internal-people sync contract (`specs/014-stakeholder-register-and-organisation/
contracts/internal-people-sync.md`, IPS-01 to IPS-05, **Observed**), made by CR-F031-04 part A. No user calls this. It
runs in the backend-for-frontend with no user present, after each successful F-009 pick-up, as the listed
directory-sync identity. IPS-01 to IPS-05 stand; these rules are added.

## IPST-01 What the sync is given

F-009's `afterSuccessfulPickup` listener receives, additively (CR-F031-05), `{ previous: MembershipRecord, next:
MembershipRecord, changes: AccessChange[] }` for the run that just succeeded. Existing listeners ignore the argument.

## IPST-02 Status event per account (data-model.md §6)

For each directory object id in `previous` or `next`, at most one event:

| Event | Rule |
|---|---|
| `left` | a hub user in `previous` (enabled, at least one hub group) and, in `next`, disabled, in no hub group, or absent |
| `moved` | a hub user in both; the account lost every group mapped to one scope and holds a group mapped to another scope, by `identity.hubGroupScopes` read through the no-user settings read (CR-F031-01 option B). An added second scope, a clearance group or an acting-role group is not a move |
| `active` | not a hub user in `previous` (absent, disabled or no hub group) and a hub user in `next` (a join or a rejoin) |

No event → the write leaves `personStatus` out, so the status stays (Q9, assumed - pending review).

## IPST-03 What it writes

- The IPS-03 upsert keyed on `hubUser`, with `personStatus` added **only** on an event: `left`, `moved` or `active`.
- A `left` account is written (status only) even though IPS-02 no longer lists it as a hub user, so the internal person
  exists and shows Left; its links, history and records are untouched (F-009 FR-009, Story 3 scenario 7).
- RS-18 (mock) and the real store's role (OI-F014-04) are widened by exactly one column: `personStatus` on a row with
  `personType = internal`. Nothing else changes (no archive, no delete, no other column, no external person).
- A user token, any role included, is refused a `personStatus` change on an internal person (`directory_owned`,
  CR-F014-04, unchanged; FR-029).

## IPST-04 Failure

- Scope mapping unusable or the no-user read fails → no `moved` event this run (left and active still written: they
  need no mapping); one diagnostic line with the category; the next run judges from its own previous and next records,
  so a mover missed in a failed run is not marked later (Assumption; OI-F031-06).
- A write fails for one account → as IPS-04 (`failed`, written again on the next run only if the next run sees an
  event; the run result counts it).

## IPST-05 Evidence

Simulated: TS-12, TS-13 (`test-strategy.md`), with the pack's leaver, mover and rejoiner played into the identity mock.
Sandbox: the real store's role refuses every other column (a person; OI-F014-04).
