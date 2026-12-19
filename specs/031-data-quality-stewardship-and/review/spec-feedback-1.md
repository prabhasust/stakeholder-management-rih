# spec gate feedback #1

Spec gate decision for F-031, pass 1 review, product owner (security lead and, under the single-approver waiver, compliance owner), 8 Dec 2026. **Not approved.** Revise `spec.md` and `clarifications-pending.md` for every item below, then return to this gate. Each choice is the more restrictive one, and none adds a new service use or access right.

## Product owner and security decisions
- **B1, the weekly digest with no user present: notice only, content built as the user.** The scheduled job reads **no business record**. It only asks F-032 to send each recipient a notice that their weekly digest is ready, with a link and no record data or counts. When the user opens the link, the digest is built **as that signed-in user**, with their own access, and restricted and ring-fenced reads are logged as usual (FS-ACC-08, NFR-SEC-L01). This keeps the catalogue's one service use (the directory sync) unchanged. State how FS-DQ-05's weekly delivery is met by the notice, and cite NFR-SEC-A11 and D19 in the coverage table. Say how the job knows who should get a notice without reading business records (for example, from the directory and role data only).
- **B2, Teams and mail content:** follows from B1. The notice holds no record data, so it is `general` and fits SYS-003 (Teams, `general` only). Add NFR-INT-08 to FR-022. The digest content stays in the hub.
- **B3, hub administrator interim: option C.** The administrator sees nothing of the "No steward" list until G02 is decided; data stewards and the S&E Lead see the list for records they may open. No counts over records the viewer may not open (F-014 FR-002). Correct the G02 draft: option A does change F-006.
- **B4, internal people: out of all of it.** Internal people have no steward, no review date, no contact-age stale rule, and are not counted in completeness or currency. They carry only the Moved or Left mark:
  - **Moved** is set by an F-009 mover change (a group or scope change).
  - **Left** is set by an F-009 leaver change.
  - A rejoiner goes back to Active automatically. A Moved mark is cleared when a data steward recertifies the person.
  - Update FR-025's counts so "exactly 12" holds with internal people excluded.

## Other blocking finding
- **B5, digest content.** Add a clarification with these defaults:
  - **A change** is an edit to a field, an owner or steward change, a recertification or a status change on a person or organisation record, taken from the hub's change history. Changes to linked records are out.
  - **A new interaction** is one confirmed in the window, dated by the change-history entry of its confirmation, not `occurredAt`.
  - **Commitments due and overdue** are left out of the digest until F-021 defines which statuses are open. Record the hand-off to F-021. Do not invent status values.

## Worth fixing (all accepted)
- NFR-DAT-09: mark it "covered in part", list what is dropped (a leaver's interactions, documents, open commitments, drafts; movers), and name a carrier for each part for the approver to confirm.
- Add SYN §9.4 "Unverified migrated records: 14" and §9.5 "Stakeholder with no primary owner: 6" to FR-025, or mark each out of scope with its carrier. "Commitments due this week" follows B5 (F-021).
- SC-002 and Story 2 scenario 2: name the steward and give the expected count per seeded user.
- Story 9 scenario 1: "every minimum in FR-025".
- Rewrite FR-014's field list by type.
- A record due today counts as due, not overdue, in the list, the flag and the digest. Correct FR-025's 9.
- Add scenarios for FR-006 (recertify from the record page; archived refused), FR-020 (start by `tick`), A-10 and A-11.
- Story 8 scenario 4: give the fixed wording for each section.
- List SYS-007 / CON-09 if the schedule uses F-012.
- OI-02: add F-031 as a dependency of F-032 (owner edits `features.yml`).

## Defaults
Q1 (F-032 sends; content per B1 and B2), Q3 (with B4), Q4 (with the added figures), Q5 (windows and Monday; Teams notice per B2) and Q6: accepted. Q2: replaced by option C above.
