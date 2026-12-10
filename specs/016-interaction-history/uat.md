# User acceptance record — F-016 interaction history

Drafted by the agent (D09) at convergence. **People run these; only the business owner signs.** Scenarios marked
"after T0nn" are expected to fail until that convergence task is built. Run in simulated mode with Local pack 2.8.0.
Test users and records are those of `data/synthetic/answer-key/interaction-answer-key.json` (synthetic only).

## Scenarios

| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-01 | Story 1; FR-001, FR-002, FR-005 | Engager | Open a person with many interactions; expand an entry; ask for more | Upcoming first, then History newest first; type, date, subject, status, people and role chips; no repeat | INT-2 cases |
| UAT-02 | Story 1 sc. 9; FR-010 | Engager with limited access | Open the interaction that also links a hidden person | Only the other people; no count or gap | INT-6-3 |
| UAT-03 | Story 2; FR-008 | S&E lead | Open a directorate | Interactions of its units too, each once | INT-3 cases |
| UAT-04 | Story 3; FR-013, FR-015 (after T057) | Engager | Log a call with one internal and one external person | Only fitting roles, teams and levels offered; saved as Draft at the Canberra time typed | Pack people |
| UAT-05 | Story 3 sc. 8; FR-016 | Executive | Open an interaction with notes and views | Both show "Hidden" | INT-8-2 |
| UAT-06 | Story 4; FR-020, FR-021 | Owner, then a colleague | Look for a draft; try to confirm each incomplete draft; confirm a complete one | Colleague sees nothing; each refusal names its rule | INT-7 cases |
| UAT-07 | Story 4 sc. 6; FR-019 (after T045) | S&E lead | Change type, people and topics of confirmed interactions | Rule always holds; retired values do not block the edit | Pack confirmed items |
| UAT-08 | Story 5; FR-012 | Engager | Filter by date, type, role, topic, person, owner, keyword | Right entries; filters stated in words; "Clear all" works | INT-9 cases |
| UAT-09 | Story 6; FR-023, FR-024 | Owner and a colleague | "View source" on email, document and gone sources | Header only for those allowed; plain refusal otherwise. Calendar events say they cannot be opened (DEC-F016-09) | FR-031 item 11 |
| UAT-10 | Story 7; FR-025 | Engager | Open an interaction page | No "Add commitment / issue / risk" until a later feature fills them | Any interaction |
| UAT-11 | Story 9; FR-026, FR-027 | Hub administrator, then Engager | Add a type and a topic; retire one of each | New ones pickable at once; retired ones shown on old records only | Setting `interaction.types` |
| UAT-12 | Story 11; FR-035 (after T064, T065) | S&E lead, Data Steward | Soft delete or archive, look everywhere including the direct link, restore | Gone from every view, then back intact | INT-14 cases |
| UAT-13 | Screens; NFR-002 | Product owner | View the timeline and interaction page at 1440×900 and 390×844 | Clear and usable; the owner's timeline pattern is applied later by F-051 (G4 answer Q6) | Any rich person |
| UAT-14 | Story 3 sc. 9; FR-017, FR-028 (after T063, T067, T068) | Two engagers | Both edit one interaction; save one after the other; the second presses Reload. Then save a very long subject | The first change is kept; the second user's typing is offered again; each message says what is really wrong | Any shared interaction |

## Results (filled by the people who ran them)

| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|

## Sign-off

- Business owner (name, role, date):
- Accepted with conditions (list, owner, due):

Rules: a test report is not a sign-off; "not run" is never counted as pass; a failed scenario is a defect (B11) or a
change request (F14).
