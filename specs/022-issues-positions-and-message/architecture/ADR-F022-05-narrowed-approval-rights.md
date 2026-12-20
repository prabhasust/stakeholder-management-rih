# ADR-F022-05 — Narrowed approval and creation rights in the access model

**Status**: Proposed (G3); built in simulated mode (T072), awaiting G5, where a person decides it. **Owner**: architect; security lead (separation of duties). **Source**: FR-010, FR-016, FR-033, FR-038; A-04; BRU-05; NFR-SEC-A03; spec "Changes to earlier features" items 1 to 4; research R-07, R-08.

## Context
F-006 today: the own-draft refusal bars only `submittedBy`; SRIH Approver holds `edit` on any position or version
`in-review`; a relationship owner may create any business record (**Observed**, `decide-action.ts`, `role-rights.ts`).
The spec requires: every author barred; the approver right allows approve and return only, and only to the named,
eligible approver; no position or version created by a relationship owner; changes refused while a hidden version is
open; the owner's return when the approver is not eligible.

## Decision
In `packages/access-model`: `RecordFacts` gains `authors`, `audience`, `namedApprover`, `positionStatus`; the
own-draft step tests `authors.includes(user)` and applies to **`approve` only**; the approver grant becomes `approve`
on `position-version` with condition `named-approver`, and no `edit`; returning is decided by `decideReturn` (that same
right, without the own-draft step), so a named approver who is also an author may return but not approve. No `return`
value joins the published `Action` list, and a return logs as action `approve` (plan gate feedback 2;
`data-model.md` §1.7). The relationship owner's `create` grant leaves out
`POSITION_TABLES`; a `draft_audience` step (ADR-F022-02). **A version has no owner of its own**: decisions on a version
take the owner (`responsiblePerson`), the named approver and the position status from the **parent position**, so an
Engager creates, edits, submits and discards drafts on a position they own. Approver eligibility (role, scope,
clearance) is worked out in the backend from F-009's confirmed membership (`groupsOfNamedUser`, reused from F-014) and
F-006's `canSee`. Submit, edit, discard, retire and the owner's return use `edit`. The records mock keeps its own
reading of these rights; T-CON-03 compares the two.

## Options
1. **Change F-006's one rule set (chosen)**: one definition (P3), used by every route.
2. Extra checks only in F-022's doors: the approver could still edit In review rows through generic doors.
3. A seventh access-model action `return`: changes F-006's published `Action` schema, the allowed areas and the log
   mapping for one door; rejected at the plan gate (feedback 2).

## Consequences
Earlier tests that expect the approver to edit In review rows change (`data-model.md` §8). OI-F022-01 (should a
relationship owner create positions?) stays with the product owner. Needs CR-F022-01.
