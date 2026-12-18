# CR-F025-01 — Access model (F-006): who creates an assessment; no edit or delete; F-025 surfaces

**Status**: Proposed (G3). **Owning feature**: F-006 (merged; owner: product owner, security lead consulted).
**Needed by**: FR-001, FR-004, FR-019; ADR-F025-02; research R-05. Decision: DEC-F025-01.

## Part A — `create` on `srih_assessment` needs `owned-stakeholder-assessment`

- `packages/access-model/role-rights.ts`: a per-table rule for `srih_assessment` (the table stays class `business`,
  `kind-classes.ts:22`): every role that holds `create` on business today (Engager, Relationship Owner, S&E Lead, Data
  Steward) may create an assessment **only** when the new condition `owned-stakeholder-assessment` holds. Approver,
  Executive, Compliance Reviewer, Hub Administrator and Support Administrator stay without create.
- `packages/access-model/decide-action.ts`: the condition is true when `RecordFacts.stakeholderOwners` (new optional
  fact: hub user ids of the stakeholder's current primary and secondary owners) holds the caller. A missing fact grants
  nothing (P7).
- `services/bff/src/access/record-facts.ts`: `assessmentFactsOf(reader, stakeholderId)` reads the stakeholder's
  `srih_relationshipassignment` rows **as the user** and keeps current `primary-owner` and `secondary` rows (F-014
  `currentAssignments`, reused). `steward` rows never count.

## Part B — no `edit` or `delete` on `srih_assessment` for any role

`role-rights.ts`: the per-table rule removes `edit` and `delete` (soft-delete and archive) on `srih_assessment` for
every role, Support Administrator while elevated included. `decideAction(user, "edit" | "delete", assessmentFacts)` is
refused with reason `not_allowed`.

## Part C — the mock's copy

`mocks/record-store/role-rights-copy.ts`: the same per-table rule, so the records mock's copy agrees (its parity test
with `role-rights.ts` must still pass).

## Part D — ring-fencing surfaces

`tests/security/ring-fencing-surfaces.ts`: the `builtBy` union gains `"F-025"`, and a new list `RELATIONSHIP_SURFACES`
holds the surfaces of `ring-fencing-residency.md`, as `LATER_SURFACES_RULE` (line 203) asks.

## Tests

TS-07 (create per persona and owner type), TS-08 (edit and delete refused for every persona), F-006's rights-table and
mock-parity tests updated for the new rule, TS-03 and TS-04 (surfaces).

## Not changed

The column profile itself (`access.columnProfileRoles`, F-006 Q3 placeholder) and `access.hiddenFields` are unchanged:
every assessment opinion field is already hidden from a non-holder (**Observed** `access-settings-seed.ts:51-55, 70`).
