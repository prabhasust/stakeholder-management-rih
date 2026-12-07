# Independent review: spec gate

Pass: 1

Blocking findings: 4

## Blocking

- **B1. `spec.md` FR-014 (with FR-011, FR-019, Story 2 sc. 5, SC-006): a position's status gives away hidden drafts and hides approved wording.** "A position's status MUST be the status of its newest version, or Retired." A position with approved v3 and a private Draft v4 is therefore "Draft". Everyone who may open it sees "Draft" on the card, which tells them a draft exists. It also drops out of the "Approved" status filter while it still has current approved wording. The same sentence list says versions move "only" Draft → In review → Approved, which contradicts the return to Draft in FR-017. Fix: say what status each viewer sees and filters on. For example, a position with a current approved version is "Approved" to everyone, and only the people FR-019 allows also see "new version in Draft" or "in review". Add In review → Draft (return) to the allowed moves, and add a scenario for the card and filter as an outsider.

- **B2. `spec.md` FR-013, FR-016, Story 3 sc. 5: an approver who is not named can name themselves and then approve.** FR-013 lets any "user who may update the position" change the named approver, "including while a version is In review". The access model already gives every SRIH Approver in scope the edit right on a position in review (`packages/access-model/role-rights.ts:59`, `decide-action.ts:81`). So the second approver whom sc. 5 refuses can first rename the approver to themselves. This defeats "Only the approver can approve" (FS-POS-04) and the Q1 default. The same right would let them retire the position, change its review date or link people to it. Fix: state what the approver's update right allows (the decision only, per Q3). State who may name or change the approver, and that nobody may name themselves. Add refusal scenarios and answer-key cases.

- **B3. `spec.md` FR-015 to FR-017, FR-020, Q3, Edge Cases: wording is not frozen while In review.** Only the approver is barred from changing it (FR-016), and FR-020 protects approved versions only. Nothing stops the owner, an author, an S&E lead, a data steward or another approver changing the text after submission. The approver could then approve wording they did not read. The edge case ("the approver returns it, the author fixes it") assumes a freeze that no requirement states. Fix: a version In review MUST NOT be changed by anyone, by any route, and an approval applies to exactly the text that was submitted. Add a scenario and a test.

- **B4. `spec.md` FR-013, FR-015, FR-019, FR-021, P-01, Actors and access: draft privacy and the rights to act on a draft do not fit together. A person must decide these.**
  - *Choosing an approver.* The approver must be someone who "may open the position". Under FR-019 a never-approved Draft is opened only by its owner and authors, who may not approve it. Read literally, no new position can ever get an eligible approver. Say that eligibility means scope and clearance, whatever the draft rule says.
  - *Acting unseen.* Anyone with the update right (S&E lead, data steward) may submit, retire or rename the approver of a draft they are not allowed to see.
  - *Relationship Owner.* This role may create a position but may edit only people and organisations they own (`role-rights.ts:42-43`). Their draft is visible to them, but they can never change or submit it.
  - *Stuck drafts.* If the owner and authors leave, nobody can see the draft. There is one open version at most (P-01), no discard (FR-009) and no change of owner, so the position can never get a new version. Another user who tries to edit it is refused, which also reveals the hidden draft.

  Fix: state who may edit, submit and retire in terms of both the role right and draft visibility. Give a way out of a stuck draft (change of owner, or an audited discard or takeover). Say what a user is told when a hidden draft blocks their edit.

## Worth fixing

- `spec.md` A-01, A-04, Key Entities: the "own-draft refusal from F-006" bars only the **submitter** (`decide-action.ts:64-66`), not authors. No author or created-by field exists (`position-version.schema.json`; `BASE_FIELDS` in `types.ts`). So FR-016 needs a change to F-006's rule, to the records mock's copy and to the schema; the new field is required, not "if the plan needs them". Say so, so the plan raises the ADR and change request.
- `spec.md` FR-007, FR-018, FR-019 and the FS-POS-06 coverage row: draft privacy must also hold on routes that already exist, and FR-007 covers only what "this feature adds". These include the generic record reads, record search over version wording (`mocks/record-store/search.ts:23`), the change feed and the Ask pane. F-028 is merged, so "use in AI answers: F-028" leaves no one to do new work. `services/bff/src/assistant/source-check.ts:58-71` accepts a `position` source whatever its status. It accepts a version while `currentApprovedVersion` points at it, so retiring must clear that field. Require both, with a test through the Ask pane.
- `spec.md` FR-014, FR-021: say from which states a position may be retired (FS-POS-04 shows Approved → Retired), what happens to an open Draft or In review version, and who sees a retired position that was never approved.
- `spec.md` FR-020, Story 3 sc. 7: "any of its details" cannot be changed. F-006 lets a position's scope or sensitivity be changed, and versions follow their parent. Say whether reclassification is still allowed. Also say whether the title, type and issue of an approved position may be changed without approval, because briefs and the library show them.
- `spec.md` FR-004, FR-012, FR-025, NFR-002: no requirement asks for the sensitivity badge on the new issue and position pages and cards (FS 9.3 and 9.5; NFR-UX-04 names sensitivity). The coverage table claims FS 9.5 as covered. Add it.
- `spec.md` FR-024 and the FS-ACC-08 row: only changes are audited. State that reads of restricted and ring-fenced issues and positions are logged on every new route (FS-ACC-08; F-006 FR-016), and that refused approval and tamper attempts are logged.
- `spec.md` coverage table: FS-DQ-01 (every issue and position has a named steward) is missing, and neither schema has a steward field. FS-POS-07 also flags overdue reviews to the steward. Add the row and name F-031 as the carrier. Add FS-ADM-01 (review periods managed by the administrator, F-034).
- `spec.md` acceptance scenarios: FR-009 (no delete) and FR-013 (refusing an ineligible approver, changing the approver) have no scenario. The author self-check asks for one per requirement.
- `spec.md` FR-027, Story 3 sc. 9: showcase step 7 is "submit, approve, version locked" (SIM 8), but v4 is seeded already In review, so only approve is played. Say how submit is shown.
- `spec.md` FR-030 items 4 and 5: these seed two versions In review. SYN 9.4 gives "Positions in review: 1 awaiting approval" for the state at T. Say how the extra test case is kept apart from that count, or record the difference.

## Checked and found sound

- `check_gate.py --gate G1` and `--baseline` pass. The `spec.md` hash matches the G2 pack (the other hashes in the pack were not re-checked).
- FS-POS-01 to FS-POS-08 and FS 8.3 are each carried into a requirement. Gaps are the ones listed above.
- The targets of 3 s and 5 s at 95% match NFR-PERF-02 and 03. The 3-month review period matches FS 5.4, and the setting exists in the seed (`data/synthetic/hub-records.ts:227`).
- Out of scope is clear (Release 2 approval routing, message guard, notifications, load tests). Nothing sends anything outside the organisation, and no customer CRM, media or portal function is added.
- Integration touchpoints name SYS-006 and CON-08. The governance flags are answered, and each "yes" names its assessment or review.
- Terms not in the approved glossary are listed as proposed. There are no `[NEEDS CLARIFICATION]` markers, and no technology choice is made in the requirements.
- A-06 states truthfully that the speed waiver is not yet recorded, and gives the fallback.

## Assumed defaults for the approver

| Item | Default | Reviewer note |
|---|---|---|
| Q1 | One approver named on each position | Sound only once B2 is fixed |
| Q2 | Draft seen by owner and authors; In review also by the named approver | Consistent with BRU-03; see B1 and B4 |
| Q3 | Approver decides and does not edit | Sound; needs the freeze in B3 |
| Q4 | Issue status is Open or Closed | No concern |
| Q5 | Anyone who may update retires; final | See B2 and B4 for who that includes (any approver while In review, any data steward) |
| A-04 | Every author is barred from approving | Sound; stricter than what is built today |
