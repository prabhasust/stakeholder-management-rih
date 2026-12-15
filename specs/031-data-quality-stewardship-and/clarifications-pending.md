# Clarifications — F-031 Data quality, stewardship and weekly digest

Written at the specify stage on 2026-12-08 and updated the same day after spec gate feedback 1 (`review/spec-feedback-1.md`). Q1 to Q7 are **decided** by the product owner (acting also as security lead and, under the single-approver waiver, compliance owner). Q8 was raised while applying feedback 1 and is **decided** by spec gate feedback 2 (`review/spec-feedback-2.md`, B6, option 1). Q9 was raised while applying feedback 3 (`review/spec-feedback-3.md`) and is **assumed - pending review**. The data handling of the digest and notice is not delegated (below).

## Q1 — How the digest reaches the user, and what a mail or Teams message may hold — DECIDED (FB1-B1, FB1-B2)

**Question**: FS-DQ-05 says the digest goes "by email or Teams". The digest would be written with no user present, which needs a read of business records that is not approved (SYS-006 lists one service use, the directory sync; NFR-SEC-A11, D19). Teams (SYS-003) may receive `general` only.

**Decision**: notice only, content built as the user. The scheduled job reads no business record. It only asks F-032 to send each recipient a notice that their weekly digest is ready, with a link and no record data or counts. The digest is built when the user opens it, as that user, and stays in the hub. Restricted and ring-fenced reads are logged as usual.

**Replaces**: the earlier default (the job writes each digest and hands over its text).

## Q2 — What the hub administrator sees of records without a steward — DECIDED, INTERIM (FB1-B3)

**Question**: FS-DQ-01 says "Records without a steward are listed for the hub administrator". F-006 FR-006 says the hub administrator "MUST receive no business record by any route by default".

**Decision**: option C. The administrator sees nothing of the list, not even a count, until the G02 report is decided (kept as the interim by feedback 3, FB3-5). Data stewards and the S&E lead see the list for records they may open. The conflict itself is still open (OI-01, `review/G02-FS-DQ-01-vs-F006-FR-006.md`).

## Q3 — Who may be a steward, who assigns one, who recertifies; internal people — DECIDED (FB1 "Defaults", FB1-B4)

**Decision**: a steward holds SRIH Data Steward and may open the record; SRIH Data Steward or SRIH S&E Lead with update right by scope assigns; SRIH Data Steward with update right recertifies. Internal people have no steward, no review date, no contact-age stale rule, and are not counted in completeness or currency. They carry only Moved (an F-009 mover change) or Left (an F-009 leaver change). A rejoiner goes back to Active automatically. **Changed by spec gate feedback 3 (FB3-4):** the earlier steward exception ("a data steward's recertify clears Moved") is **rejected**. No user changes an internal person; Moved is cleared only by F-009's directory pick-up (see Q9); F-014 FR-023 and SC-007 stand unchanged.

## Q4 — Planted data in the Local pack — DECIDED (FB1 "Defaults")

**Decision**: the SYN §9.4 and §9.5 figures, including 14 unverified records and 6 stakeholders with no primary owner; "Commitments due this week" goes to F-021. Exact lines in FR-025.

## Q5 — Digest details the FS does not set — DECIDED (FB1 "Defaults")

**Decision**: stakeholders where the user is primary owner, secondary owner or steward; 7 days back and ahead; Canberra time; Monday and a Teams notice by default, user picks channel and weekday; "Nothing new this week"; no notice or digest for a user whose only roles are hub administrator, compliance reviewer or support administrator.

## Q6 — Review dates, period changes, completeness — DECIDED (FB1 "Defaults")

**Decision**: review dates on external people, organisations and positions only; a changed period applies the next time a date is set; completeness lists are settings seeded as FR-014.

## Q7 — What the digest holds — DECIDED (FB1-B5)

**Decision**: a change is an edit to a field, an owner or steward change, a recertification or a status change on a person or organisation record, from dates held on the records themselves, not from the change history (FB2-B6, which replaces "from the hub's change history"); changes to linked records are out. A new interaction is one confirmed in the window, dated by its own confirmed-on date. Commitments are left out until F-021 defines which statuses are open; no status values are invented.

## Q8 — What the digest may read to know what changed — DECIDED (FB2-B6, option 1)

**Decision**: the digest does not read the change history. It reads three dates from the records themselves, at each record's own class: when an interaction was confirmed, when the record was last changed (`modifiedOn` already exists) and when it was last recertified. Items show record, date and kind (confirmed, changed or recertified), never "updated", a value or a field name. The plan lists every new date field, each with an ADR and a G3 change request (OI-09). F-014 DEC-F014-13, T-21, P-04 and OI-F014-08 stand. The exact display rule and the exact scope of `modifiedOn` are in FR-017 and OI-09 (FB3-1, FB3-2).

**Question**: The change history is class `security`, and F-014 DEC-F014-13 shows its values to the compliance reviewer only. What may the digest show to know what changed?

## Q9 — What clears Moved on an internal person — ASSUMED (pending review)

**Question**: With the steward exception rejected (FB3-4), no user clears Moved. No approved source says which F-009 change does.

**Options**: (1) Moved stays until the directory pick-up next sets another status: a further mover change sets Moved again, a leaver change sets Left, a rejoin from Left sets Active. (2) F-009 clears Moved after a set time. (3) F-009 clears Moved when the directory shows no group change since the mover change.

**Recommended default, applied (assumed - pending review)**: option 1. It adds no timer and no rule that F-009 does not have. The owner may choose another; a timer or a new clearing rule would need a change request against F-009.

## Not delegated (FB3-7)

The data handling scope of the digest and the notice (FR-016 to FR-018, Q1 and Q8) is **not delegated** under DLG-001 and stays with the owner. The coordinator's rulings in feedback 3 clarify wording only; the owner's decisions of feedback 1 (B1, B2, B5) and feedback 2 (B6) are recorded here as made, and approval of that scope is the owner's at G2.

---

assumed=1 open=0
