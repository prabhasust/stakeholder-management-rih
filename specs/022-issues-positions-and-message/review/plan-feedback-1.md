# plan gate feedback #1

Plan gate decision for F-022, pass 1 review, coordinator agent under DLG-001, 8 Dec 2026. **Not approved.** Revise the plan for every item below, then return to this gate. Each choice is the more restrictive one; anything touching a security control, data handling or a human-owned file is raised for a person, not decided here.

## Blocking findings
- **B1, interaction to issue relation:** design it as a schema change with an ADR, a change request, mock rules, the access rule for the relation row (the stricter of the interaction and the issue) and seed data. Carry it through the data model, contract and threat model. Do not reuse person links.
- **B2, version rights:** decisions on a version take owner, named approver and position status from the **parent position**. Add this to CR-F022-01 and add an Engager case to the tests (create, edit, submit, discard own draft).
- **B3, contract YAML:** move the two lines into `description` and parse the file before returning (the first task may not be the first parse).
- **B4, store rules protect approval:** list each allowed status transition, who may make it and which columns it may change. Refuse everything else, on versions and on the position's approved facts (`title`, `positionType`, `issue`, `currentApprovedVersion`, `status`, `approver`). Approval checks in the store that the caller is the named approver, is not an author, and that the version was In review. Add the mock's copy of the own-draft rule (A-04). If this needs approval to be a store action, say so in ADR-F022-04. Add the threats. T-TAMPER-01 must pass through the connector directly. Store-side rules follow DEC-F016-CR09's conditions (narrowest rule, every call logged, security lead review of the real-store rule, sandbox test before live).
- **B5, return by an approver who is also an author:** return has its own condition that skips the own-draft step. Test it.
- **B6, new draft on a discarded never-approved position:** allowed for the owner when no version is open. Define the starting content (the last discarded version's content) and the number (next number).
- **B7, linking a position to an issue:** state the behaviour, reply and refusal for each state. Never-approved: the link goes into the open Draft's proposed issue and shows on the issue page only to those who may see the draft. Approved with no open version: refused; a new version is needed. Open Draft: into the Draft. In review: refused (`version_locked`). Retired: refused.
- **B8, blind discard:** after a blocked action, an S&E Lead with the scope and clearance learns only whether a discard is possible ("This change in progress can be set aside"), never the version's status. `discard-unseen` is never in `allowedActions` on a page read; it reaches the screen only in the reply to a blocked action.
- **B9, raising an issue from a large meeting:** write the links in several change sets. Define the partial-failure result: the issue exists, the reply lists which people were not linked, and the user can retry linking them. Test more than nine people.
- **B10, DEC-F022-01 item 2:** limit the sentence to title, type and issue against the version. The other position changes stay as FR-033 gives them.

## Worth fixing (all accepted)
- Rename the new rule `SCK-08` everywhere.
- Correct the masking text in the plan, threat model and privacy assessment: F-006 masks only the fields in `access.hiddenFields`. Say what protects `stateOfPlay`, `body` and `returnComment`.
- `returnComment`: keep each return reason in an audited record (FR-038) and clear the field on resubmit.
- Extend RS-20 to person links of a never-approved position and the change feed; add them to T-DRF-04.
- RS-21's locked-version rule excepts the scope and sensitivity cascade (FR-020).
- Cards, filters and search use the open version's values for its audience.
- Add search of `proposedTitle` (FR-011, R-10).
- Define the reply when a return removes the approver's sight of a never-approved position.
- Add `returnedBy` and `returnedOn` to `OpenVersionView`.
- One reason code for an In review content edit (`version_locked`); state 403 for no approve right and 409 `not_named_approver` for a holder of the right who is not named.
- Order of checks: role right first, then the open-version block, also inside `srih_PositionOpenVersionState`.
- Add `access-logging-steps.ts` to a change request for `positionEvent`.
- Say how per-viewer filters work with paging.
- DEC-F022-05: refuse draft reads and writes outside simulated mode too, until RS-20 and RS-21 exist in the real store.
- Say what T-CON-03 compares.

## Defaults
- Q7, Q8 (with R-22-02 stated), A-09, DEC-F022-03, DEC-F022-07, DEC-F022-09: accepted. DEC-F022-01 items 1 and 3: accepted; item 2 as B10.
- **PA-1** (state of play is work information, not opinion): **not decided here**; compliance owner. Interim: treat it as `sensitive`.
- Run E09, E04, E12, E13 and E14 at the next review pass (E09 is due before G3).
- WVR-PERF-01: owner decision of 7 Dec 2026, record pending.
- Option A applies at the tasks gate: the coordinator merges F-051's finished branch in before G4.
