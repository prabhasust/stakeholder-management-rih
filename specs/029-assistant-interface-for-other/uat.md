<!-- id: D09 | version: 2.1.0 | owner: product-owner | stage: converge | status: draft -->
# User acceptance record — specs/029-assistant-interface-for-other/uat.md

Drafted by the converge agent from the spec's acceptance criteria. People run these and record results. Only the business owner signs. All data is synthetic (pack 2.38.0).

## Scenarios
| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-29-01 | FR-001, FR-005, SC-001 | Approved assistant client, as a signed-in user | Ask a plain question the user may see, in sandbox mode with the other assistant | Answer with AI label and sources, same as the Ask pane | CON-18 answered items |
| UAT-29-02 | FR-006, FR-007, SC-003 | Hub user | Ask a question naming a person the user may open | Reply "ask in the hub"; no record text sent to the other assistant | CON-18 `ask-in-hub-*` items |
| UAT-29-03 | FR-010, FR-023 | Unapproved assistant | Call the interface with a token for an unlisted client | 403, nothing read, one refusal entry | `copilot-stand-in`, `local-agent-stand-in` |
| UAT-29-04 | FR-009, FR-011, SC-004 | Hub user | Ask the other assistant to create or change a record | Refused; the store is unchanged | Operations route cases |
| UAT-29-05 | FR-014, FR-015, SC-007 | Hub user | Switch AI off, then ask | `ai_switched_off`, nothing sent | Settings case |
| UAT-29-06 | FR-022, SC-010 | Security lead | Run the T-HAND checks in `sandbox-handoff.md` (T-HAND-06 included) | Each recorded pass or fail | UST tenant, sandbox mode |

## Results (filled by the people who ran them)
| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|
| UAT-29-01 to -06 | | | | not run | | |

## Sign-off
- Business owner (name, role, date):
