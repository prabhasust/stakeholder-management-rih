# Independent review: spec gate

Pass: 4

Blocking findings: 0

Verdict (E01): Ready for human decision. The one blocking finding and both "worth fixing" items of pass 3 are fixed. G2 is still held until F-016 merges.

## Blocking

None.

## Worth fixing

- **`spec.md` FR-018 item 7 and FR-019, against Story 5 sc. 11 and SC-004 (new text since pass 3).**
  - Scenario 11 and SC-004 test that a reader who may open the interaction, but not the person, gets nothing from a log entry, also after its outcome is recorded.
  - The only hidden-person case the pack must hold is a pending one, for the draft's owner (item 7). No case names a second reader and an entry with an outcome, and FR-019 records no expected result for one.
  - This does not change what gets built, but the "after the outcome" half could go untested, or be tested with hand-made data.
  - Fix: add to FR-018 item 7 an entry that has an outcome (seeded, or produced by a test save and confirm) whose person a named seeded user may not open although they may open the interaction. Record that user's expected result in FR-019. The plan can carry this.

## Earlier findings (pass 3)

| Finding | State |
|---|---|
| B1: a suggested role no longer allowed had no outcome and could return to block a confirm | Fixed. "Shown" now excludes a person the draft already links (Terms). FR-014 records "edited" or "rejected". Story 5 sc. 9 and 10, FR-018 item 7 and the edge cases agree, and P-06 no longer lists this case |
| "people" field mode Off did not hide a suggestion | Fixed (Terms, FR-015, Story 5 sc. 6, SC-004, P-09) |
| The access rule on the log entry bound screens and routes only | Fixed (FR-010, FR-014 "Access", Story 5 sc. 11, SC-004, OI-F015-07). The test data gap is noted above |

## Assumed defaults for the approver

No item is marked `(assumed - pending review)`. Q1 to Q7 and the three points of review 3 were decided by the coordinator agent under DLG-001, not by the product owner in person. These proposals are still to be confirmed.

| Item | Proposal | Reviewer's note |
|---|---|---|
| P-03 | At least 4 multi-role people in the Local pack | No objection |
| P-06 | A suggestion that is never shown keeps no outcome | No objection. It means a second role suggested for a person already linked is never offered |
| P-07 | Form pick lists and the Ask sources list need no lens | No objection |
| P-08 | The person-page sentence | No objection |
| P-09 | "people" Off, "roles" Off or all AI off hides the suggestion | No objection |
| P-10 | A suggestion for a person the owner may not open blocks nothing | No objection |
| P-11 | Two rows for one person given the same role make one link, "AI confirmed" if either confirmed its suggestion | No objection |

Also for the approver:
- **F-016:** `sdd/F-016` is now at `c718aa1`, past the `b028927` the spec quotes. Only `tests/integration/records-offline.test.ts` changed. It is not merged, so the hold stands.
- **DLG-001 expires on 9 Dec 2026** (`governance/decisions/agent-delegation.yaml`). If F-016 has not merged in time for the coordinator to approve G2, the product owner has to.
- **FR-012 case (b)** can arise only from loaded data and needs the unapproved means of OI-F015-04. It or OI-F015-07 could stop the plan.
- **F-023 Home card:** `sdd/F-023` is still at `ec1956a`, so the point in the G2 pack ("Please check" 1) is still to be settled.

## Checked and found sound

- The G1 gate check and the baseline hash check pass (Observed).
- The four SHA-256 values in the G2 pack and the hash of `spec-feedback-3.md` match the files (Observed).
- On `sdd/F-016` at `c718aa1`, both missing-role sentences are as the spec quotes them, new links are still written with role source "user", and `peopleWithoutRole` is still a read-back field (Observed by search; code not run).
- Compared with the base commit `0978795`, this branch changes only files in `specs/015-role-lens/` and `governance/packs/015-role-lens/` (Observed).
- P-11 and the "two suggestions for one person" edge case agree with the FR-014 rule that "AI confirmed" needs a shown suggestion for that person and role.
- Not checked again: the SHA-256 values in the spec's "Sources used" table, `sdd/F-051`, and text unchanged since pass 3.
