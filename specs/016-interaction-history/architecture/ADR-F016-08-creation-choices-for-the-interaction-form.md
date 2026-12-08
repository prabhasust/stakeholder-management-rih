# ADR-F016-08 — The form learns the user's own teams and cleared levels from one added reply field

**Status**: Accepted at the PR gate (8 Dec 2026) and built; see CR-F016-08 "As built". **Source**: FR-013; task T057;
CR-F016-08.

## Context
The new-interaction form offers every team and every sensitivity level (**Observed**: `TEAM_CHOICES` and
`SENSITIVITY_CHOICES` in `InteractionForm.tsx`). No reply tells the browser which the user holds: F-006 `MyAccess` carries
roles, areas and actions only. The group-to-team and group-to-clearance mappings are backend settings, so the browser must
not work them out itself. The save door already refuses a team or level the user does not hold; this decision is about
what is offered, not about what is allowed.

CR-F016-07's approval does not cover T057.

## Decision (proposed)
Add an optional field to F-016's own `listInteractionTypes` reply:

`creationChoices: [{ team, sensitivities: [] }]`

One entry for each team the user may create in, with the levels the user is cleared for in that team. The backend takes
both from the signed-in user's access (`scopes`, `clearance`) with `packages/access-model`. The form offers only these;
without the field it behaves as it does now.

## Options considered
1. **The field above (proposed)**: F-016's own door, which the form already calls; no new door, no extra call.
2. Add teams and clearances to F-006 `MyAccess`: useful to F-014's forms too, but changes another feature's interface.
3. A new read door: a second call for a few values.
4. Decide in the browser from the token's group ids: the mappings are backend settings. Rejected.

## Consequences
A door named for types also carries a fact about the user. F-014's person and organisation forms keep their full lists.
