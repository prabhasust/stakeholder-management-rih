# CR-F016-08 — The user's own teams and cleared levels for the new-interaction form

**Status**: Proposed. Needs approval before T057 is built. Decision record: ADR-F016-08.

**Context**: task T057 (FR-013) needs facts no reply carries.

**Change** (additive; nothing is removed, renamed or added to a request):

| For | Contract | Change |
|---|---|---|
| T057 | `interaction-bff.openapi.yaml` `listInteractionTypes` | Optional `creationChoices`: a list of `{ team, sensitivities }` for the signed-in user only |

**Access**: the door's rule is unchanged. The field describes only the caller's own teams and clearance. The save door
still decides every create.

**Tests when built**: `tests/system/interaction-type-list.test.ts` (each seeded role gets only its own teams and levels),
`tests/unit/interaction-form.test.tsx` (the form offers only those).

**Not covered**: a new dependency, service or data store (none).
