# Independent review: spec gate

Pass: 2

Blocking findings: 1

Reviewed `spec.md` as revised after spec feedback 1, against E01, `prompts/author-self-check.md`, and the pass 1 review. I did not run the G2 check. The G2 pack's hashes for `spec.md` and `clarifications-pending.md` match the files (re-hashed), and its count of 22 `(assumed - pending review)` lines and 0 `[NEEDS CLARIFICATION]` markers matches `spec.md`.

## Earlier findings (pass 1)
| Finding | Status |
|---|---|
| Blocking: no-user service reads people and issues, SYS-006 use not listed | Fixed. FR-001 and FR-006 now work suggestions out per viewing user. The SYS-006 row says "not yet listed" and OI-F045-SVC names owners and the due point (before the plan gate). See the new blocking finding below for what the fix left unclear. |
| FR-006 no re-check | Fixed. FR-006, US2-10, an edge case and FR-022 (later-added person and issue) cover it. |
| Hub Administrator and approved sources | Fixed. FR-013, US4-10 and OI-F045-SRC state that only the two mocks may be listed. |
| SYS-023 `general` class | Fixed. Recorded next to OI-04 and in Data and classification. No new decision made. |
| Receipt identifier input rule | Fixed. FR-010 and US3-6 give `RCPT-` plus 8 capital letters or digits and refuse before any call. FR-022 lists the bad forms. |
| "Submission: Closed" label | Fixed. US3-1 and FR-010. |
| P-03 as a named plan-gate item, REG-004 "to confirm" | Fixed. Governance flags and the assumptions table. |

## Blocking
- `spec.md` FR-001 and the Actors and access row "Watch read (service identity)", with US2-9 and SC-002: The watch read is said to read "no person, no issue and no other hub record", yet FR-010 has it refresh each recorded receipt on every read. To do that it must read the receipt identifiers users recorded (a hub record, classed `general`, FR-010 and Data and classification). It must also read the stored watch items to match items across reads (FR-002) and to see which consultations hold receipts, and it must read and write its own read position. None of these reads is in the "three jobs" or in the least permission. OI-F045-SVC asks the Catalogue owner and security lead to list a permission "limited to storing public watch items and receipt status". They would list a permission that is too narrow for what FR-010 requires. A person must decide what this identity may read. Fix: state the exact read set in FR-001, the Actors row and the SYS-006 row: its own watch items, its own read position, and the recorded receipt identifiers on watch items. Keep the ban on people, issues and links. Reword US2-9 and SC-002 to test that exact set. Carry the same set into OI-F045-SVC's wording.

## Worth fixing
- `spec.md` US2-3 and FR-007: a rejection is remembered "for that watch item and that issue or person" and hides the suggestion from everyone. A rejection by a user who may open a restricted issue therefore also changes what other users see. It leaks nothing, but the pair-wide effect is only a Proposal (P-01). It is acceptable, and the approver should confirm it knowingly.
- `spec.md` Edge cases: "Two users accept or reject the same suggestion at once" has no acceptance scenario or FR-022 case. Add a test case.
- `spec.md` FR-014 says an accepted suggestion and a link are audited, but FR-013's refusal of a non-mock source is "logged", while US4-5 says "logged" too. Say whether these logs are audit records (who, when, what) so tests can find them.

## Checked and found sound
- Coverage table: unchanged in structure, every row has a requirement and a scenario or a reason and carrier. New rows for NFR-SEC-A11 are "covered in part" with OI-F045-SVC named.
- Numbers restated where used: 21 days, 8 months, 10-second delay, HTTP 429, 5%, 10/40/150, 13-character receipt form.
- Decisions applied: F-037 Q1, Q2, Q5; manifest decisions 2 and 4; OI-02 left open with owners and not settled here.
- Suggestions are not stored as events. FR-006, FR-014, Key Entities and the edge cases agree on what is stored: an accepted link, a remembered rejection.
- No technology chosen, no AI (flag No with reason and consequence), nothing lodged at a portal, no live mode. Test data from the pack generator and answer key only, with a concrete FR-022 list and no credential-like values.

## Assumed defaults for the approver
| Question | Default applied | Contradicts a source, weakens a control or adds scope? |
|---|---|---|
| Q1 CON-16 reads only a hand-recorded receipt | Receipt and status, no tracker | No |
| Q2 Fixed organisation rule, per viewer, no AI | Rule-based suggestions | No. REG-004 stays with the compliance owner |
| Q3 Scope and sensitivity per source (Network, General) | Restrictive | No |
| Q4 S&E Lead and Data Steward act | Narrowest useful group | No |
| Q5 Once a day, as a setting | Proposal | No |
