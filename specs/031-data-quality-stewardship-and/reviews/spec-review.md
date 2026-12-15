# Independent review: spec gate

Blocking findings: 0

Pass: 3. Verdict: **Ready for human decision**. B6 and both pass 2 "worth fixing" items are fixed, and the fixes broke nothing that blocks. Reviewed `spec.md` (SHA-256 `a0cb593304b2`), `clarifications-pending.md` and the G2 pack against `review/spec-feedback-2.md`. `check_gate.py --gate G1` and `--baseline` passed in this review (**Observed**).

## Blocking
None.

## Worth fixing
- **`spec.md` FR-017, "recertified once" rule.** A record recertified and then edited in the same window shows only as **recertified**, so the edit is not shown. This follows the one-item-per-record choice, so it changes no build. Fix: say so in Story 6 scenario 5, or show both kinds.
- **`spec.md` FR-017 and OI-09.** `modifiedOn` moves on any write to a record, which may include writes that are not "an edit to a field, an owner or steward change, a recertification or a status change" (for example a link change). Fix: add to OI-09 that the plan confirms what moves `modifiedOn`, and that a write outside the FR-017 definition does not produce a **changed** item.
- **`clarifications-pending.md` Q8, lines 43 to 51.** The old question and options stay as a record; option A there says "use the entry a user may already receive" and permits "updated". The decision above them overrides this and the file says so. No action is needed unless the approver wants the old options removed.

## Earlier findings
| Finding | Result |
|---|---|
| B6 digest reads change history | **Fixed**: FR-017, FR-018, Q8, OI-09, the "Data and classification" rows and the G2 pack say the digest reads three dates from the records at their own class. F-014 DEC-F014-13, T-21, P-04 and OI-F014-08 are untouched. New fields are left to the plan with an ADR and a G3 change request. |
| Group-to-role mapping | **Fixed**: FR-016, Reviewer note 1 and OI-04 name `identity.hubGroupRoles`, bar the environment copy, and leave the read method to the plan. |
| Story 6 scenario 5 "updated" | **Fixed**: names confirmed, changed and recertified and bars "updated". |
| Pass 1 findings B1 to B5 and the rest | Fixed in pass 2; the pass 3 edits did not change them. |

## Assumed defaults for the approver
None. Q1 to Q8 are decided by feedback 1 and 2 (`assumed=0 open=0`).

## Checked and found sound
- The digest holds no history read, and no business-user route to history is added. FR-018 uses the same confirmed-on date.
- The notice job still reads no business record (FR-016); the digest is built as the signed-in user (FR-017, FR-019).
- Open items OI-04 and OI-09 hand the store and field decisions to the plan, each with an ADR and a G3 change request.
- The G2 pack's "what changed" list matches the spec edits.
- Not checked: the traceability script and the "Sources used" hashes.
