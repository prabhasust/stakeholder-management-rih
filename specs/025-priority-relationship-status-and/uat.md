<!-- id: D09 | version: 2.1.0 | stage: converge | status: draft (agent-drafted; people run and sign) -->
# User acceptance record — F-025 Priority, relationship status and heat map

The agent drafted these scenarios from the acceptance scenarios in `spec.md`. People run them and record the results. Only the business owner signs. Test data: generated pack 2.16.0 only; no real people or records. Run in the simulated system (`npm run start:local`) first; the scenarios marked **sandbox** are run by a person on the UST tenant, because access, opinion-field security and report security count only from real services (NFR-INT-11).

## Scenarios
| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-01 | US1/AC1, AC2, FR-001 | Relationship owner holding the column profile | Open a stakeholder you own, open the assessment form, fill every field, save | Reminder about professional, factual wording is shown; new assessment saved with you as assessor and the save time | A person in the answer key with the owner as primary owner |
| UAT-02 | US1/AC3 | Same | Enter power 6, leave status empty, enter a 4,001-character comment; save | Refused with a message naming each field; nothing saved | Same |
| UAT-03 | US1/AC4 | Same | Try to change or delete a saved assessment | Refused in plain English: a new assessment records a change | Same |
| UAT-04 | US1/AC6, AC7 | S&E lead who is not an owner; an owner without the column profile | Try to save an assessment | Both refused with the same plain message saying who can record one; nothing saved | Answer-key users for each case |
| UAT-05 | US1/AC8 | Relationship owner | With the records mock set to down, slow, throttled and bad data in turn, save an assessment | Plain-English "busy / did not complete" message and what to do; what you typed is kept | Mock fault switches |
| UAT-06 | US2/AC1–AC4 | User with the column profile | Open a stakeholder page | Status pill reads "Owner-assessed: <status>"; Latest assessment and Assessment history show; trend line has a table twin; a stakeholder with none says so | Stakeholders with 0, 1 and 3+ assessments |
| UAT-07 | US2/AC5 | Same | Open the pack's cooling relationship | Trend shows Strong, Steady, Cooling, with the change about 7 months before T | The cooling case in the answer key |
| UAT-08 | US2/AC6 | Same | Open the stakeholder list; use the status filter | Chip with icon and word on each card ("Not assessed" where none); filter lists only matching people | Pack 2.16.0 |
| UAT-09 | US3/AC1–AC3 | Same; then hub administrator | Open the priority list; as administrator change the weights; as another user try to change them | Order follows score, ties by name; new weights apply with no release; other user and all-zero weights refused | Pack 2.16.0 |
| UAT-10 | US3/AC4–AC7 | Same | Open the map; select a point by mouse and by keyboard; use the table twin; filter | Points by power and interest, size by urgency with a legend in words; shared points list their people; counts match | Stakeholders sharing a power/interest point |
| UAT-11 | US4/AC1–AC4 | Same | Open the heat map; filter by role and owner; choose a cell | Rows per organisation, five columns, counts in words; cell lists people who open their pages; grid has a table twin | Pack 2.16.0 |
| UAT-12 | US5/AC1–AC4 | User with the column profile; hub administrator | Open needs attention and Home; change thresholds as administrator | At-risk and 60-day cases listed with reasons; drafts do not count; Home row shows own first and links to the list; thresholds apply with no release | The stale-case interactions (ids from 9501) |
| UAT-13 | US5/AC5, US6/AC1–AC2 | User without the column profile | Open a person page, the priority list, map, heat map, needs attention | "Hidden" with a lock; each screen says access is needed, with no count, name or order; only the no-interaction reason is used | Answer-key user without the profile |
| UAT-14 | US6/AC3–AC4 | Network user; user not cleared for Ministerial – restricted | Open every screen and follow a direct link to a Retail-facing and a restricted person | Nothing listed, counted or placed; the link gives the same message as a record that does not exist | Retail-facing and restricted canaries |
| UAT-15 | US6/AC5–AC6, FR-008 | Compliance reviewer | After the above, read the access log and change history | One entry per request: user, time, field names, count, no value; no value in any feed, notice or log line; each assessment and each settings change shows who and when | Log from the run |
| UAT-16 | FR-024, US3/AC10–AC11 | Any, plus a keyboard-only and a screen-reader user | Walk every F-025 screen at 1200+, 768–1199 and under 768 px, in light and dark | Theme v3, no overflow sideways, visible focus, tables first under 768 px, meaning never by colour alone | Screenshots in `evidence/screenshots/` |
| UAT-17 | US1–US6 access rules, **sandbox** | Product owner and security lead | Repeat UAT-04, UAT-13 and UAT-14 on the UST tenant with real roles | Same refusals and hidden states as the simulated run | Synthetic records in the sandbox |

## Results (filled by the people who ran them)
| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|
| UAT-01 to UAT-17 | | | | not run | | |

## Sign-off
- Business owner (name, role, date):
- Accepted with conditions (list, owner, due):

Rules: a test report is not a sign-off; "not run" is never counted as pass; a failed scenario is a defect (B11) or a change request (F14).

## Sources used
| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/025-priority-relationship-status-and/spec.md` | working tree, branch `sdd/F-025` | not computed |
| `governance/templates/D09-uat-acceptance-record.md` | 2.1.0 | not computed |
