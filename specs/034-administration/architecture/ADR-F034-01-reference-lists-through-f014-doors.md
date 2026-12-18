# ADR-F034-01: The admin area keeps reference lists through F-014's doors, extended

**Status:** Proposed (G3). **Owner:** architect. **Date:** 2026-12-08.

## Context

FR-001 to FR-008 ask the hub administrator to add, rename, describe, order, re-parent, retire and reinstate the values of nine reference lists. A pick list must offer active values in set order.

**Observed:** F-014 already serves `listReferenceValues`, `addReferenceValue` and `changeReferenceValue` for five of the lists (`register-bff.openapi.yaml` 1.1.0, `services/bff/src/api/register-reference-doors.ts`). Each:
- decides with F-006 on the `configuration` class;
- takes Idempotency-Key and If-Match;
- is logged through `withChangeLogged`.

The roadmap describes F-034 as "the admin screens over F-014's two reference-value doors". Constitution P3 requires reuse of a merged definition, and a change request for any change to it.

## Decision

1. Extend F-014's doors through CR-06 (`contracts/cross-feature-deltas.md` D-06):
   - lists: `topic`, and with CR-03 (accepted) `interaction-type`, `status-rating` and `sentiment`;
   - the FS §5.2 fields;
   - reinstate (`active: true`);
   - set order and the `side` filter;
   - the refusal rules of `data-model.md` §7;
   - one new operation, `reorderReferenceValues`, which writes a list's order in one change set.
2. The admin area is a client of these doors. F-034 adds no second reference-value door.
3. A refusal carries F-006's problem type and `field` only, as F-014 does. The admin area turns the field into words (research R-14).
4. **Retired values go to the hub administrator only** (G02 option B, plan feedback 1; CR-13): `includeRetired=true` is 403 for anyone else. F-014's register filter takes retired roles from `retiredRolesSeen` on its own list reply, built with `roles-seen.ts`.
5. A new value of an ordered list goes last. A reorder writes the whole order in one change set of at most 200 writes (the limit is 10 today).

## Consequences

- One rule set and one log path for every reference value, whichever screen changes it.
- **F-014's contract goes to 1.2.0.** Two visible changes to its register filter: roles come in set order, and a retired role is offered only when someone on the shown page was seen in it. F-014's code owner reviews both.
- **Reorder is atomic:** a stale value refuses the whole reorder (412), so two administrators cannot interleave orders.
- **A list of more than 200 values cannot be reordered** here; the screen says so.

## Alternatives considered

- **New `/api/v1/admin/reference-lists/...` doors.** A second definition of the same rules, the same log path and the same retire meaning (P3).
- **Reorder by two PATCHes (swap).** Not atomic: a failure between the two leaves two values with the same order.

## Sources

Spec FR-001 to FR-008 (G2 `b3e4a85065f0`); `docs/roadmap.md` F-034 line; F-014 contract 1.1.0; constitution 1.4.0 P3.

Ready for review
