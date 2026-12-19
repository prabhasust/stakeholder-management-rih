# Independent review: spec gate

Blocking findings: 0

Pass: 4. Verdict: **Ready for human decision**. All eight items of `review/spec-feedback-3.md` are applied, and the edits broke nothing that blocks. Reviewed `spec.md` (SHA-256 `da35b4f06d32`), `clarifications-pending.md`, `review/spec-feedback-3.md` and the G2 pack (revision 4). `check_gate.py --gate G1` and `--baseline` passed in this review (**Observed**). The four hashes in pack section 1 match the files on disk (**Observed**). `spec.md` has 0 `[NEEDS CLARIFICATION]` markers (**Observed**). The data handling scope of the digest and notice (FR-016 to FR-018, Q1, Q8) is not delegated (FB3-7), so it is the owner's to approve; this review does not judge it for them.

## Blocking
None.

## Worth fixing
- **`spec.md` FR-017 ("What is overdue" and "What is next"), Story 6 scenario 3 and Edge case "A user opens the digest days after the notice".** "Next" is reviews due on the digest date or in the 7 days after it. "Overdue" is judged on the date the user opens the digest, because records are shown as they are now. A record due on the digest date (Monday) and opened on Wednesday is then both overdue and in "next", and only "none listed twice in one section" is ruled out. This changes what a test expects. Fix: say that a record in "overdue" is left out of "next", or that "overdue" is judged as at the digest date.
- **`spec.md` header (line 7) and "Sources used" (lines 604 to 651).** The status still says "revised after spec gate feedback 1". The sources table lists `reviews/spec-review.md` as "pass 1" and omits `spec-feedback-2.md` and `spec-feedback-3.md`, though FB2 and FB3 are cited throughout. Fix: update the status line and add the two feedback files.
- **Q9 (assumed - pending review), FR-009 and Story 3 scenario 10.** The default means an internal person marked Moved stays Moved, and stale, until another directory change arrives. If none arrives, it stays Moved with no way to clear it. This follows the FB3-4 ruling, so it is not a defect. The approver should know it when confirming Q9 (see the table below).
- **G2 pack section 4 and section 5.1.** Section 4 still says "Independent review pass 1: 5 blocking". Section 5.1 is headed "Assumed defaults" but its table holds only Q8, which is decided. Fix: update both lines; no spec change is needed.

## Earlier findings (pass 3 and feedback 3)
| Item | Result |
|---|---|
| Pass 3: recertified-then-edited not shown | **Fixed**: FR-017 display rule (a), (b), (c); Story 6 scenario 5a; a planted case in FR-025 |
| Pass 3: what moves `modifiedOn` | **Fixed**: OI-09 and A-16 give the scope exactly, and say a write outside the FR-017 definition produces no item of its own |
| Pass 3: old Q8 options | **Fixed**: the old options and recommended default are removed from `clarifications-pending.md` |
| FB3-4 steward exception | **Fixed**: FR-029, Story 3 scenario 10, Q3, Reviewer note 3 and OI-07 are consistent; F-014 FR-023 stands |
| FB3-5 OI-01 interim | **Fixed**: FR-003, Story 1 scenario 6, Story 4 scenario 5, SC-002 and the actors table agree |
| FB3-6 NFR-DAT-09 carriers | **Fixed**: OI-11 and the coverage row say "not confirmed" |
| FB3-7 not delegated | **Fixed**: stated in Decision FB3, the clarifications file and pack section 5 |
| FB3-8 files listed in pack section 7 | **Fixed**: the list matches `git status`. No human-owned file is changed by the run: the changes are under `specs/031-…` and `governance/packs/031-…` only (**Observed**) |

## Assumed defaults for the approver
| Default | What approving means |
|---|---|
| Q9: Moved stays until the directory next sets another status; no timer, no F-009 change | A Moved internal person stays flagged until the directory changes again. A timer or a clearing rule would need a change request against F-009 |
| A-15: the digest window includes both ends | Items at exactly 7 days back and at the digest time are in |
| A-16: the store sets `modifiedOn` on every write to the row | The plan confirms it; an edit to a hidden field on the row shows as **changed**, with no field name |

## Checked and found sound
- The counts agree: No steward 12 plus 3 ineligible gives Ming 10, Rui 5, Kai and Yumi 15; Reviews due 9 plus 4 plus 1 gives Ming 14, and the leads 14 overdue plus 1 due today. These match FR-025 and SC-002, SC-003.
- The notice job reads no business record and uses `identity.hubGroupRoles`; the digest is built as the signed-in user; the change history is not read (FR-016, FR-017, Q8).
- The notice text is fixed and holds `general` content only. Sending is F-032's; no outside recipient and no AI (FR-022, FR-023).
- Integration touchpoints use SYS and CON ids. Governance flags are answered, and each "yes" names its assessment.
- Every FR names a scenario; the coverage table gives a status and a carrier for each baseline id it claims.
- Not checked: the traceability script and the "Sources used" hashes other than the four in pack section 1.
