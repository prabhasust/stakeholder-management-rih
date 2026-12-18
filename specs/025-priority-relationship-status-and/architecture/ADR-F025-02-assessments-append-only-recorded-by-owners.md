# ADR-F025-02 — Assessments are append-only and recorded only by a current owner holding the column profile

**Status**: Proposed (G3). **Owner**: architect; security lead consulted. **Source**: FR-001, FR-003, FR-004, FR-006;
Q1; FS-PRI-01 ("earlier rows are kept"); research R-05, R-06.

## Context
F-006's rights table today (**Observed**, `packages/access-model/role-rights.ts:39-118`) lets a Relationship Owner
create any business record, never lets an Engager create an assessment (the `own` condition needs a
`responsiblePerson`, which an assessment has no column for), and lets an S&E Lead and a Data Steward delete business
records. Neither the store nor the records mock stops an update or archive of an assessment (**Observed**,
`mocks/record-store/table-privileges.ts:29-38` covers only F-023's two tables).

## Decision
- **Who records** (two checks, both needed):
  - F-006 `create` on `srih_assessment` needs the new condition `owned-stakeholder-assessment`: the caller is a current
    primary or secondary owner of the stakeholder (CR-F025-01 part A). The facts carry `stakeholderOwners`, read as the
    user from `srih_relationshipassignment` with F-014's `currentAssignments`. A `steward` assignment never counts.
  - F-025's `assessment-rules.ts` asks that `hiddenFieldsOf(user, "assessment")` is empty (the column profile, F-006
    FR-010). It names no role.
  - Refusal of either: 403 `assessment_not_allowed`, one reason for both.
- **Append-only**: F-006 refuses `edit` and `delete` on `srih_assessment` for every role (CR-F025-01 part B); the
  records mock refuses update and archive of `srih_assessments` (RS-22, CR-F025-02); the hub has no change path, and
  `refuseAssessmentChange` / `refuseAssessmentDelete` answer every attempt with 403 `assessments_are_kept`.
- **Exactly one per save**: kept reply for the `Idempotency-Key`, and the record id is a UUID v5 of (stakeholder,
  caller, key); a repeat after a restart meets the existing id and is read back (R-06).
- `assessedBy`, `assessedOn`, scope and sensitivity are never request properties (FR-003).

## Consequences
- The real Dataverse security role must also give create-and-read only on `srih_assessment` and create only for owners;
  this is a sandbox item for a person (OI-F025-02). Until then, simulated evidence is early warning only (NFR-003).
- A correction of a wrong assessment (NFR-PRV-05) needs a later feature's privacy-request path; F-025 has none
  (spec P-02).

## Alternatives
- A role-name check in F-025 (a second rights table, P3).
- Reuse F-014's `owned-stakeholder` (primary owner only, by `responsiblePerson`; refuses secondary owners, against Q1).
- Refuse in F-025 only (other doors and the store would still allow change and delete).
