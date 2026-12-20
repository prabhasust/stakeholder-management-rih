# plan gate feedback #2

Plan gate decision for F-023, coordinator agent under DLG-001, 7 Dec 2026, about 20:20. **Not approved yet.** Revise the plan documents for the items below, then return to this gate.

## Blocking review findings: decisions (most restrictive option, no new grant where one can be avoided)
- **B1, link and relation rights:**
  - All four link and relation doors (`addRiskPersonLink`, `endRiskPersonLink`, `addRiskRelation`, `endRiskRelation`) are decided by **F-006 `edit` on the risk alone**, read as the user.
  - The store write then runs inside the logged change step, as F-014's change sets do.
  - No new grant. Remove the reliance on `create` on the link and on `delete` (archive) for ending.
  - Add TS-18 and TS-19 cases: an Engager who owns the risk adds and ends a link; an Engager who does not own it is refused.
- **B2, id binding:**
  - Every link or relation door requires `link.artefact = {id}`, or `relation.risk = {id}`, read as the user. Otherwise it answers the one 404.
  - Add the threat to `threat-model.md`, and a refusal test using a link on another risk and a link on an interaction.
- **B3, title search:** match `q` against the titles of the risks already read in `risk-lists.ts` (up to the 1,000 cap). Do not use `searchRecords`. Recount the store-call budget.
- **B4, role filter:** read links by `role` with `whereIn artefact` over the visible risk ids, 100 per call. Also set `complete: false` whenever any link read is cut off, and show that on screen. Recount the budget.
- **B5, clearing note:**
  - The backend masks `riskEscalation.note` whenever `risk.description` is hidden for the user.
  - Say, for sandbox, that the real store's column security must mirror this. List it as a sandbox item.
  - Add a test configuration that hides `risk.description`, and assert that the note is null and named.
- **B6, no matrix:**
  - `RiskSettingsView.matrix` is nullable.
  - When no matrix row exists, the register and form show a designed "The risk matrix is not set up yet. An administrator sets it." state, with no invented band.
  - Add the no-row case to TS-06.

## Worth fixing (all accepted)
- Complete CR-F023-01 and CR-F023-02 with the mock and contract changes the review lists:
  - `record-rules.ts` `PARENT_COLUMN`;
  - `role-rights-copy.ts` `KIND_CLASS_OF_ENTITY_SET`;
  - RS-21 in `table-privileges.ts`;
  - the F-005 Web API contract;
  - F-006 `data-model.md` section 3.
- TS-05: expect RS-08 for `srih_rating`, which is read-only.
- Clearing an escalation clears `escalatedTo`, `escalatedBy` and `escalatedOn`. The history stays in the escalation event log, so `data-model.md` §1.1 follows architecture §15.4 S4. The `level` filter matches only `escalated = true`.
- In `escalateRisk`, the version check (412) runs first. When nothing changed, `notified` is empty, `notNotifiedCount` is 0 and `noContactsSet` is false. State this in the contract.
- Make `data-model.md` §3 and the contract agree.
- Threat-model advisory: add the threat of a false history or event row written outside the doors, with OI-F023-05.

## Speed (owner's standing rule, WVR-PERF-01, recorded by the owner on 7 Dec)
- SC-007 and Story 2 scenario 7 keep their budget.
- In this feature, run quick checks only: a few loads of the register and the matrix at the budget, the store-call budgets and the planted-delay test.
- The 95% measure over many loads is done in the end-to-end performance pass.
- Name WVR-PERF-01 in "Complexity Tracking" and in DEC-F023-13. Do not write "no waiver requested".

## Decisions for the approver, taken now (DLG-001; logged for the owner)
- **DEC-F023-01:** CR-F023-01 approved, with the completions above. This is an additive schema change with an ADR. The architect re-checks at G5.
- **DEC-F023-02:** CR-F023-02 approved as proposed: `approve` on `risk-escalation` for **SRIH S&E Lead only**. This is an interim approval, flagged for the security lead's review at G5.
- **DEC-F023-05:** CR-F023-03 (F-014 "Open risks only") and CR-F023-04 (the F-010 navigation item, built) approved.
- **DEC-F023-07, pack version:** **the next free version at this feature's rebase**, not 2.11.0. F-051 takes 2.11.0 and F-016 takes 2.12.0. Every seed is re-derived, and the 18 existing risks are unchanged.
- **DEC-F023-08:** count correction SCH-01 accepted: 18 existing placeholder risks (36 seed rows), 59 in total. Approving G3 re-approves the spec as corrected.
- **D14 (OI-F023-03):** the same interim default as F-051, flagged for the compliance owner.

## Screens: the design foundation (owner, 7 Dec 2026)
The owner accepted F-051's design foundation. Before F-023's tasks are approved, the coordinator merges the base, with F-051, into this branch.
- Write into the plan that every F-023 screen composes the shared parts of `design/design-system.md`: §8 components, §13 rules, the §9 list pattern for the register, and the §12.1 record-page pattern for a risk's page.
- Also write that the feature registers Home's "Open risks" card (§10).
- No screen restyles a shared part.
- A browser review at 1440 × 900 and 390 × 844 comes before G5.
- Until the merge, name these parts in the plan. Do not invent local styling.


## Resume note (coordinator, after a planned pause)
The earlier revision round was stopped part-way on purpose (laptop power). Its part-done edits are still in the worktree (27 files, not committed). Check them against the items above, keep what is right, and finish the rest. Do not start from scratch.
