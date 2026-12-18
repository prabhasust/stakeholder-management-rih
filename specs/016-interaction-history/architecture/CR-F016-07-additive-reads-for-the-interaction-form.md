# CR-F016-07 — Additive reads for the interaction form (F-016 and F-014 contracts)

**Status**: Approved with conditions (coordinator decision, 7 Dec 2026, under DLG-001, G4 answer Q2): additive only,
at most one new read door, no existing request changed, no new dependency or service. Decision record: ADR-F016-07.

**Context**: tasks T043, T044, T047 and T053 need facts no reply carries.

**Change** (nothing is removed or renamed; no request changes):

| For | Contract | Change |
|---|---|---|
| T043 | `interaction-bff.openapi.yaml` | New read `listInteractionTypes`, `GET /api/v1/interactions/types`: `types` (active, code and name); `setting` (version and whole list) only for a user who may change configuration |
| T044 | F-014 `register-bff.openapi.yaml` | `ReferenceValue.side`, optional, `role` list only |
| T044, T047 | `interaction-bff.openapi.yaml` | `InteractionView.people[].personType` and `InteractionView.peopleWithoutRole`, both optional |
| T047 | `interaction-bff.openapi.yaml` | Description of `EntryPerson.roles`: it may be empty only for a draft's person with no role yet; saving a confirmed interaction needs a role for every person |
| T053 | none | The refusal says which rule is not met (missing role, no internal person, no external person) as a fixed sentence in the existing `Problem.detail`. `type` stays `bad_request` and `field` stays `people`. Built by T053, not here |

**Access**: `listInteractionTypes` needs F-006 `view` on a setting; `setting` needs `edit`. People in both new fields are
only those the user may open, on links the user may open (FR-010).

**Tests**: `tests/system/interaction-type-list.test.ts`, `tests/unit/interaction-form.test.tsx`; the door is in the
served-contract inventory, the access probe, the request-id test and the ring-fencing surface list.
