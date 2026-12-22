# Independent review: spec gate

Pass: 3

Blocking findings: 0

Reviewed `spec.md` as revised after spec feedback 2, against E01, `prompts/author-self-check.md`, `review/spec-feedback-2.md` and the pass 2 review. I did not run the G2 check. `spec.md` has 22 `(assumed - pending review)` lines and 0 `[NEEDS CLARIFICATION]` markers (Observed by count). I did not re-hash the G2 pack, so the pack must be rebuilt from the files as they now stand.

## Earlier findings (pass 2)
| Finding | Status |
|---|---|
| Blocking: the no-user watch read's read set did not match FR-010 | Fixed. Receipt refresh moved to the viewing user (FR-010, US3-1, US3-4, US3-7, US4-6, FR-012). The same exact set (reads CON-15, its own watch items and read position; writes watch items and read position only; no receipt, person, issue, link or CON-16) appears in the decisions, FR-001, the Actors row, the SYS-006 touchpoint row, the NFR-SEC-A11 rows, the coverage row and OI-F045-SVC. OI-F045-SVC keeps its owners, "before the plan gate" and "will not pass while it is open". US2-9 and SC-002 test that set, and US3-7 shows a refresh happens only when a user opens it. |
| Worth fixing: pair-wide effect of a rejection is only a Proposal | Fixed. Marked a Proposal for the approver in US2-3, FR-007 and P-01. |
| Worth fixing: two users deciding at once | Fixed. US2-11, the edge case, the FR-014 "takes effect once" clause and an FR-022 case. |
| Worth fixing: are the logs audit records? | Fixed. FR-014 and US4-5 and US4-10 name the refusal log, accepted-link, rejected-suggestion and receipt records as audit records (who, when, what). |

## Blocking
None. The fixes did not break anything I could find: the new text agrees across the decisions, FR-001, FR-010, US2-9, US3-7, SC-002, the Actors table and the touchpoint rows.

## Worth fixing
- `spec.md` FR-010, FR-014 and the Actors rows: a refresh is triggered by any user who may open the consultation, including read-only roles (Executive, Engager; Q4). FR-014 says "receipt status stored by a refresh", so a read-only user's page open writes a stored status, and FR-010 says the last known status is kept, which implies it is stored. The spec does not say whether a read-only user's open stores the status or only shows it, nor who may see the receipt identifier itself. This changes nothing that is built wrongly, but the approver should know a read-only role causes a write. Fix: state in FR-010 whether the refresh result is stored when a read-only user opens it, and who may see the identifier.
- `spec.md` FR-010 and US3-4: "or the watch list row that shows it" means opening the list may trigger one CON-16 read per consultation row that holds a receipt, with no limit. Fix: say whether the list refreshes every such row or only the rows in view, and what the user sees while rows are pending.
- `spec.md` US2-3 and P-01: because a rejection hides a pair from everyone, a user with a narrower view can hide a suggestion that a user with wider access never gets to see. This is the Proposal the approver is asked to confirm. No change needed.

## Checked and found sound
- Coverage table: every row names a requirement and scenario or a reason and carrier; NFR-SEC-A11 is "covered in part" with OI-F045-SVC named.
- Numbers restated where used: 21 days, 8 months, 10-second delay, HTTP 429, 5%, 10/40/150, the 13-character `RCPT-` form.
- Decisions applied: F-037 Q1, Q2, Q5; manifest decisions 2 and 4; OI-02 left open with its owners.
- Integration touchpoints named by SYS and CON ID. SYS-006 `acts_as` in the Catalogue lists two no-user uses (Observed), so "not yet listed" is true.
- No technology chosen, no AI (flag No with reason and consequence), nothing lodged at a portal, no live mode, no credential-like values. Test data from the pack generator and answer key only, with a concrete FR-022 list.

## Assumed defaults for the approver
| Question | Default applied | Contradicts a source, weakens a control or adds scope? |
|---|---|---|
| Q1 CON-16 reads only a hand-recorded receipt, for the viewing user | Receipt and status, no tracker | No |
| Q2 Fixed organisation rule, per viewer, no AI | Rule-based suggestions | No. REG-004 stays with the compliance owner |
| Q3 Scope and sensitivity per source (Network, General) | Restrictive | No |
| Q4 S&E Lead and Data Steward act | Narrowest useful group | No |
| Q5 Once a day, as a setting | Proposal | No |
