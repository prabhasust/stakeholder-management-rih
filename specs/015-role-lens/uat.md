<!-- id: D09 | version: 2.1.0 | owner: product-owner | stage: converge | status: draft -->
# User acceptance record — specs/015-role-lens/uat.md

**Draft by agent. Not runnable yet:** the screens these scenarios use (T012 to T037) are not built (see `implementation-notes.md`).
People run these in sandbox mode only after `/speckit-implement` completes T009 to T048. Scenarios are drawn from `spec.md`
acceptance scenarios; test data is the generated synthetic pack only (cases `RL-*` of FR-018).

## Scenarios
| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-01 | US1/AC1, AC3, AC5 | Network user | Open a records list; choose "Regulator"; then add a client role; then "All contexts" | Only records with those roles that the user may open; the choice is stated in words and marked beyond colour; "All contexts" clears it in one action | RL role cases, seeded users |
| UAT-02 | US1/AC7 | Network user | Choose a role; open another lens page | Same role still chosen until cleared or sign-out | RL role cases |
| UAT-03 | US2/AC2, AC3 | Network user | Choose a role whose only link is to a person in another scope; repeat on a Retail-facing record with a canary phrase | Record, canary and any count including it are not shown; nothing hints a hidden link exists | RL hidden-link and canary cases |
| UAT-04 | US2/AC1, AC4 | Any user | Choose a role, then "All contexts"; open by direct link a record without that role | Same list as no lens; direct link opens as normal | RL role cases |
| UAT-05 | US3/AC2, AC4, AC5 | Relationship owner | On a person page choose a role | Every linked-activity section filters; Roles seen unchanged; one-sentence "anyone held the chosen role" note shown | RL person cases |
| UAT-06 | US3/AC3, AC8 | Relationship owner | On an organisation page choose a role (301-person case; 101-record case) | "Incomplete" notice for over 300 people; first 100 shown all match the role and the page says so | `RL-VOLUME-PEOPLE`, `RL-VOLUME-RECORDS` |
| UAT-07 | US3/AC6, AC9 | Keyboard and screen-reader user, phone width | Use the pills by keyboard and screen reader on a narrow screen | All pills reachable, focus visible, chosen pill and "AI suggested" announced | RL role cases |
| UAT-08 | US4/AC1, AC2, AC4 | Draft owner | Try to save and confirm a draft with a role-less person; then with all roles | Refused with the exact messages in the spec; confirmed when conditions met | `RL-DRAFT-*` cases |
| UAT-09 | US4/AC3 | Draft owner | Confirm a draft holding a role-less link to a person the owner can no longer open | Same sentence as scenario 1, naming and counting nobody | `RL-DRAFT-HIDDEN-ROLELESS` |
| UAT-10 | US5/AC1 to AC3, AC5 | Draft owner | Open a draft with a pending suggestion; confirm it; change it; remove it | Mark with icon and words; role source "AI confirmed" or "User"; log entry shows outcome, who, when | RL suggestion cases |
| UAT-11 | US5/AC6, AC7 | Draft owner | Turn the "people" mode, "roles" mode and the AI switch Off, then On; open a suggestion for a person the owner may not open | Nothing of the suggestion shown when Off; hidden suggestion never named or counted | `RL-SETTINGS-TOGGLE`, hidden-suggestion case |
| UAT-12 | US1/AC9 | Network user | With the records service down, slow and throttled, choose a role | Plain "hub is busy" reply with next step; chosen role kept | Mock fault modes |

## Results (filled by the people who ran them)
| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|
| UAT-01 to UAT-12 | | | | not run | | |

## Sign-off
- Business owner (name, role, date):
- Accepted with conditions (list, owner, due):

Rules: a test report is not a sign-off; "not run" is never counted as pass; a failed scenario is a defect (B11) or a change request (F14).
