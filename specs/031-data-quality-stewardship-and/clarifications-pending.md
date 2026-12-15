# Clarifications — F-031 Data quality, stewardship and weekly digest

Written at the specify stage on 2026-12-08 and updated the same day after spec gate feedback 1 (`review/spec-feedback-1.md`). Q1 to Q7 are **decided** by the product owner (acting also as security lead and, under the single-approver waiver, compliance owner). Q8 was raised while applying feedback 1 and is **decided** by spec gate feedback 2 (`review/spec-feedback-2.md`, B6, option 1).

## Q1 — How the digest reaches the user, and what a mail or Teams message may hold — DECIDED (FB1-B1, FB1-B2)

**Question**: FS-DQ-05 says the digest goes "by email or Teams". The digest would be written with no user present, which needs a read of business records that is not approved (SYS-006 lists one service use, the directory sync; NFR-SEC-A11, D19). Teams (SYS-003) may receive `general` only.

**Decision**: notice only, content built as the user. The scheduled job reads no business record. It only asks F-032 to send each recipient a notice that their weekly digest is ready, with a link and no record data or counts. The digest is built when the user opens it, as that user, and stays in the hub. Restricted and ring-fenced reads are logged as usual.

**Replaces**: the earlier default (the job writes each digest and hands over its text).

## Q2 — What the hub administrator sees of records without a steward — DECIDED, INTERIM (FB1-B3)

**Question**: FS-DQ-01 says "Records without a steward are listed for the hub administrator". F-006 FR-006 says the hub administrator "MUST receive no business record by any route by default".

**Decision**: option C. The administrator sees nothing of the list, not even a count, until the G02 report is decided. Data stewards and the S&E lead see the list for records they may open. The conflict itself is still open (OI-01, `review/G02-FS-DQ-01-vs-F006-FR-006.md`).

## Q3 — Who may be a steward, who assigns one, who recertifies; internal people — DECIDED (FB1 "Defaults", FB1-B4)

**Decision**: a steward holds SRIH Data Steward and may open the record; SRIH Data Steward or SRIH S&E Lead with update right by scope assigns; SRIH Data Steward with update right recertifies. Internal people have no steward, no review date, no contact-age stale rule, and are not counted in completeness or currency. They carry only Moved (an F-009 mover change) or Left (an F-009 leaver change). A rejoiner goes back to Active automatically; a data steward's recertify clears Moved.

## Q4 — Planted data in the Local pack — DECIDED (FB1 "Defaults")

**Decision**: the SYN §9.4 and §9.5 figures, including 14 unverified records and 6 stakeholders with no primary owner; "Commitments due this week" goes to F-021. Exact lines in FR-025.

## Q5 — Digest details the FS does not set — DECIDED (FB1 "Defaults")

**Decision**: stakeholders where the user is primary owner, secondary owner or steward; 7 days back and ahead; Canberra time; Monday and a Teams notice by default, user picks channel and weekday; "Nothing new this week"; no notice or digest for a user whose only roles are hub administrator, compliance reviewer or support administrator.

## Q6 — Review dates, period changes, completeness — DECIDED (FB1 "Defaults")

**Decision**: review dates on external people, organisations and positions only; a changed period applies the next time a date is set; completeness lists are settings seeded as FR-014.

## Q7 — What the digest holds — DECIDED (FB1-B5)

**Decision**: a change is an edit to a field, an owner or steward change, a recertification or a status change on a person or organisation record, from dates held on the records themselves, not from the change history (FB2-B6, which replaces "from the hub's change history"); changes to linked records are out. A new interaction is one confirmed in the window, dated by its own confirmed-on date. Commitments are left out until F-021 defines which statuses are open; no status values are invented.

## Q8 — What the digest may read to know what changed — DECIDED (FB2-B6, option 1)

**Decision**: the digest does not read the change history. It reads three dates from the records themselves, at each record's own class: when an interaction was confirmed, when the record was last changed (`modifiedOn` already exists) and when it was last recertified. Items show record, date and kind (confirmed, changed or recertified), never "updated", a value or a field name. The plan lists every new date field, each with an ADR and a G3 change request (OI-09). F-014 DEC-F014-13, T-21, P-04 and OI-F014-08 stand. The original question and options follow, kept as the record.

**Question**: The change history is class `security`, and F-014 DEC-F014-13 shows its values to the compliance reviewer only. A user's history entry holds action, user and time, with no values. What may the digest show?

**Why it matters**: Showing values or field names would give business users a read they do not have today, and could reveal an edit to a hidden field.

| Option | Answer | What it means |
|---|---|---|
| A | Record, date and kind of change; no value or field name. Use the entry a user may already receive. Name the kind only where it can be told from what the user may already open; otherwise "updated" | No new access right. Some items say only "updated" |
| B | Also show the changed field names (hidden fields left out) | More useful. Needs a new read right over `security` data and a compliance decision |
| C | Every change item says only "updated" | Simplest. Loses the kind that FB1-B5 lists |

**Recommended default**: A. It is the most useful option that adds no access right.

**What changes if another option is chosen**: B changes FR-017 and Story 6 scenario 5 and needs a change request against F-006 and F-014. C changes only the item wording.

---

assumed=0 open=0
