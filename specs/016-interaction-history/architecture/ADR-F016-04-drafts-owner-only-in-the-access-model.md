# ADR-F016-04 — Drafts visible only to their owner, decided in F-006 for every surface

**Status**: Proposed (needs the F-006 owner and the security lead; CR-F016-02 part A). **Source**: FR-007, FR-014,
FR-019, FR-020; FS-INT-06, BRU-03; constitution P7; DC-05.

## Context
`decideAction` has no interaction-draft rule (`decide-action.ts:65-67` covers only an approver's own position version).
F-014 already leaves every draft out of Roles seen and last contact (`linked-records.ts:70-76`), but F-013's generic
doors, the access probe and any later surface would still see drafts. An S&E Lead with `view` in scope must not see
another user's draft (Story 4 sc. 1, 7).

## Decision
In `packages/access-model` (F-006): for table `interaction` with `status = draft`, every action is decided only when
`responsiblePerson` is the user, for every role; otherwise the record is treated exactly as one the user may not open
(404, one body; not counted). A link whose artefact is an interaction the user may not open is dropped with it. F-006's
list step always sends `draftOwner: <hub user id>` on `interaction` reads (CON-08 part C), so the store returns
confirmed rows plus the user's own drafts and pages stay full; the second check per row still applies. The records
mock's copy is RS-20.

## Options considered
1. A check in F-016's doors only — other surfaces would leak drafts. Rejected (P7).
2. Hold drafts outside the store until confirmed — drafts are records (FS 5.2 `status`); a second home. Rejected (P20).
3. **Rule in F-006 + query filter + mock copy (chosen).**

## Consequences
Every existing and later surface gets the rule. The real store's own row security for drafts is not proven by the mock
(OI-F016-01: a person checks in sandbox whether Dataverse can also enforce it; the hub's enforcement is F-006 either
way).
