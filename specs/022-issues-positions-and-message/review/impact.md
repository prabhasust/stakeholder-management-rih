# Impact of spec gate feedback #1 and #2 — F-022

No `plan.md`, contracts or `tasks.md` exist yet, so nothing downstream is invalidated. The plan must take in:

- The seven changes to earlier features listed in `spec.md` ("Changes to earlier features the plan must raise"), each with an ADR and a change request: F-006 rights and draft visibility, the F-005 schema and records mock, and the F-028 source check.
- New requirements FR-033 to FR-037 (rights on drafts, discard, existing routes, sensitivity badge, read and refusal logging).
- Position title, type and issue now change through versions once approved.
- Seed: exactly one position awaiting approval; further In review cases are created by tests (FR-030).

## Added by feedback #2

The plan must also take in:

- FR-038: the owner's return of a version In review whose approver is no longer eligible, with a required, audited reason (classified at the plan). A version In review is never discarded.
- No change to a position (scope, sensitivity, review date, links, owner) by a user who may not see its open version.
- A Discarded status on the position as well as the version, with its status filter.
- New answer-key and test cases in FR-029 and FR-030.

Updated with the spec: `clarifications-pending.md`, `checklists/requirements.md` (notes) and `governance/packs/022-issues-positions-and-message/G2-pack.md`.
