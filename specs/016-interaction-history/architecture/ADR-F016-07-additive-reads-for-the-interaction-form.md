# ADR-F016-07 — The form reads types, role sides and role-less people through additive replies

**Status**: Accepted with CR-F016-07 (coordinator decision, 7 Dec 2026, under DLG-001, G4 answer Q2). **Source**:
FR-013, FR-015, FR-021, FR-026; SC-009; Story 3 sc. 3; Story 4 sc. 4; Story 9 sc. 1 and 2; tasks T043, T044, T047, T053.

## Context
The form cannot do what the specification asks with the replies it has (**Observed**):
- no door lists the interaction types, so the form offers the six defaults only (T043);
- the reference-value list gives a role's name but not its side, so every role is offered for every person (T044);
- a draft's person with no role has no place in `InteractionView.people`, whose `roles` and `links` need at least one,
  so the form shows no row for them and a save drops them (T047).

## Decision
- One new read door, `GET /api/v1/interactions/types` (`listInteractionTypes`): the active types, code and name. A user
  who may change configuration (F-006 `edit` on a setting, which only the hub administrator holds) also gets
  `setting`: the whole stored list and its version, to send back to F-006's setting-change door. Nobody else gets it.
  F-006's `GET /api/v1/access/settings` stays at its seven settings.
- Optional `side` on F-014's `ReferenceValue`, given for the `role` list only.
- Optional `personType` on each of `InteractionView.people`, and optional `InteractionView.peopleWithoutRole`: the
  people on a link that has no role yet. `people` keeps its rule of at least one role.
- T053 (built by its own task) needs no contract change: the sentence naming the unmet confirm rule goes in the
  existing `Problem.detail`; `type` and `field` stay as they are.

## Options considered
1. Put the types in `InteractionView` — a new form has no interaction to read. Rejected.
2. Add the types to F-006's settings reply — that contract fixes seven settings and is for administrators. Rejected.
3. Let `people[].roles` and `links` be empty — loosens a rule a reader may rely on; CR condition "additive only".
   Rejected.
4. Offer every role and let the door refuse the wrong side — contradicts FR-015 ("offered or accepted"). Rejected.

## Consequences
The interaction contract has 13 operations (7 read). The new door reads no hub record, so an allowed call writes no
access-log entry (as any configuration read); a refusal is logged.
