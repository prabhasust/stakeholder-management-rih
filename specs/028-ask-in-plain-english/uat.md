# User acceptance record — 028-ask-in-plain-english

Drafted by the converge agent from the spec's user stories. People run these; none has been run. Test data: the synthetic pack only (the four `ASSISTANT_TEST_USERS`).

## Scenarios
| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data |
|---|---|---|---|---|---|
| UAT-01 | US1, FR-001, FR-008 | Test user with access | Open the hub, press **Ask**, pick a suggested question | Answer with its label and sources; pane stays open when you change page | Pack question set |
| UAT-02 | US2, FR-016 | Test user without access to a record | Ask about a record they may not open | No content from that record appears; same wording as for a record that does not exist | Pack ring-fenced record |
| UAT-03 | US3 | Any test user | Ask an off-topic question, then ask for an opinion about a person | A fixed decline message, identical for everyone; not shown as an answer | Pack off-topic and opinion questions |
| UAT-04 | US4 | Test user in Teams | Press **Ask** in the Teams bar | Same pane and same result as in the hub | Pack questions |
| UAT-05 | US6, FR-018 | Operator | Switch AI off, then ask | The pane says AI is off; the rest of the hub keeps working | None |
| UAT-06 | US8 | Keyboard and screen-reader user | Open and close the pane at 375 px and at desktop width | Focus enters and returns; pane stops above the bottom bar | None |
| UAT-07 | NFR-ARC-01 | Test user | Ask, close the pane, reopen it, sign out | Question and answer are gone each time | None |

## Results (filled by the people who ran them)
| UAT ID | Run by | Date | Environment | Result | Evidence | Defect ID |
|---|---|---|---|---|---|---|
| UAT-01 to UAT-07 | | | | not run | | |

## Sign-off
- Business owner (name, role, date):
- Accepted with conditions (list, owner, due):
