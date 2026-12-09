# CR-F016-08 — The user's own teams and cleared levels for the new-interaction form

**Status**: Accepted at the PR gate, pass 1 (`review/pr-feedback-1.md` item 5, coordinator agent under DLG-001,
8 Dec 2026), and built. Decision record: ADR-F016-08.

**As built**: `creationChoices` is required (empty when the user may not create), and the same reply carries
`hiddenFields`, the caller's hidden text fields, so the form never offers a field the create door now refuses (item 1).
`hiddenFields` was not in the proposal; confirm it at G5.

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
