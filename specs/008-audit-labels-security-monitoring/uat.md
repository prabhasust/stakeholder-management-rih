<!-- id: D09 | version: 2.1.0 | owner: product-owner | stage: converge | status: draft -->
# User acceptance record — `specs/008-audit-labels-security-monitoring/uat.md`

**Ready for review.** Drafted by the agent from the spec's acceptance scenarios. People run them and record the results. Only the business owner signs. All scenarios start in **simulated** mode. Scenarios marked **Sandbox** need a person and the UST tenant or a vendor test system; a simulated pass is early warning only (NFR-INT-11). UAT-011 to UAT-013 cannot be run until the held tasks are built (T086 to T096, T098 to T102, T112).

## Scenarios
| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-001 | US1/AC1, AC2, FR-001, FR-002 | UST support administrator (pack cast) | Check for an active elevation with none approved. Then request an elevation with a listed role, a reason and a duration within the maximum. | First answer is no. The request waits for approval, gives no access, and one event reaches the monitoring mock. | Pack support administrators; simulated approver |
| UAT-002 | US1/AC3, AC12, AC14, FR-002, FR-004 | UST support administrator | Submit a request with no reason, one with a 501-character reason, one for a role not on the list, one for the maximum plus 1 minute, and one for exactly the maximum. | Each bad request is refused at submission, and the reason is given (the maximum is named for the duration case). Nothing is recorded for the 501-character reason. Exactly the maximum is accepted. Each refusal is logged. | Elevation inputs built from the pack |
| UAT-003 | US1/AC4, AC5, AC13, FR-003, FR-006 | Client approver (simulated) | Approve a request as a member of the approver group. Then try to approve as the requester, as a support-group member and as someone outside the approver group. Then set the mock to let a non-approver through. | The valid approval starts the elevation and a privilege-elevated event is sent. Each other attempt is refused and logged. When the mock lets one through, the hub refuses it and its check answers no. | Pack approver and support personas |
| UAT-004 | US1/AC7, AC8, AC9, AC10, AC15, FR-005 | UST support administrator; compliance reviewer | Play: no approval until the window ends; approval at minute 50, 60 and 61 of a 60-minute request; expiry; expiry with removal failing; early end. | A late approval is refused. Access ends at the hub's own approved end even when removal fails. Each end is logged and shown on the monitoring mock's status page. | Pack personas; mock fault modes |
| UAT-005 | US1/AC11, AC17, FR-008 | Compliance reviewer | Ask for the access report for a period that includes refused, lapsed and over-maximum requests. As a hub administrator, try to change or delete an elevation entry. As a non-reviewer, ask for the report. | Every elevation is listed with requester, approver, role, scopes and levels, reason, durations, start and end. Change and delete are refused and logged. The non-reviewer is refused. Retention reads seven years by default. | Elevations played in UAT-001 to UAT-004 |
| UAT-006 | US2/AC1, AC2, AC3, FR-009 to FR-012 | Client security analyst | Send one event of each of the ten types. Send events about restricted records. Take the monitoring mock down for 30 minutes during sends, then bring it back. | 10 of 10 types arrive once, with every field. Events hold identifiers and access metadata only. After recovery, received equals sent. | Pack-built security events |
| UAT-007 | US2/AC4, AC5, AC6, AC7, AC12, FR-013 | Client security analyst | Throttle the mock (429 with a retry time). Send the positive and negative cases of each of the six alert rules, including 500 and 501 export rows and 4 and 5 denials in 10 minutes. | The connector waits at least the retry time. Each rule alerts on its positive case only. | Pack-built event sequences |
| UAT-008 | US2/AC8, AC9, FR-014, FR-015 | Tester | Raise an alert. Search received events by type, user and time window. List alerts. Open the status page. | The alert record names the rule and its events. Searches return exactly the matches. The status page shows the security-channel message. | Events from UAT-007 |
| UAT-009 | US2/AC10, US4/AC9, FR-024, FR-027 | Developer | Record the monitoring tool's location as outside Australia and try to enable it. Set any connector's mode to live in a simulation environment. | Both are refused. | Settings only |
| UAT-010 | US4/AC11, AC12, AC10, FR-027, FR-028 | Developer | Send a field the target is not approved for. Present a real-looking token to each mock. Send a call with a request identifier. | The field is not sent, and the mock's received-fields record confirms it. Each mock refuses the token. The identifier appears in the mock's request log. | Mock tokens; pack data |
| UAT-011 | US3/AC1 to AC8, FR-016 to FR-021, SC-005 | Compliance reviewer; tester | Read audit events through CON-12. Apply and read labels as the signed-in user, including a label that is on neither list, and an apply with no user token. Read as a permitted and a non-permitted caller. Throttle and duplicate. Apply labels past the monthly cap. | The 16 audit events (`AUDIT-001` to `AUDIT-016`, counts read from the pack) match the answer key. The label that is on neither list is refused before any call and labels stay the same. A retention label that declares a record is refused when settings load; the hub applies no record label. An apply with no user token is refused before any call. A call over the monthly cap (default 1000) is refused before it is sent. Only the permitted caller sees the 1 access plant. Each event is taken once. Each forwarded event reaches the monitoring mock once. Runnable now in simulation (T086 to T096 are built). | SYS-010 seed from the pack |
| UAT-012 | US4/AC1, SC-006 | Developer | On a machine with no network, run the one start command. | The control server and all three mocks print ready within five minutes. Runnable now: T098, T099 and T112 are done; the measured start was 0.1 s with 31 lines. | None |
| UAT-013 | US3/AC9 (sandbox), US4/AC14, FR-024, SC-005, NFR-004 | Connector engineer (person) | **Sandbox.** Run the CON-12 contract tests against the UST tenant (`sandbox-handoff.md`). | Same results as simulated. **Held for a person: approve the CON-12 register entries (OD-2), then run it against the UST tenant with a signed-in user for the label calls (`sandbox-handoff.md`).** | UST tenant test data |
| UAT-014 | US1/AC5, AC13, AC17, NFR-RF-03, NFR-DAT-02 | Security lead (person) | **Sandbox / F-009.** Check the access rules against the real privileged access tool and real Dataverse roles. | No standing access; the audit tables refuse edit and delete. **Held for F-009 and for the Dataverse adapters (T104 to T107, T124), which wait on CR-F008-03: the four tables are not yet in CON-08.** | Client test environment |

## Results (filled by the people who ran them)
| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|
| UAT-001 to UAT-014 | | | | not run | | |

## Sign-off
- Business owner (name, role, date):
- Accepted with conditions (list, owner, due):

Rules: a test report is not a sign-off; "not run" is never counted as pass; a failed scenario is a defect (B11) or a change request (F14).

## Sources used
| Path | Version | Hash (12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/spec.md` | G2 approved | `a94371522242` |
| `specs/008-audit-labels-security-monitoring/tasks.md` | G4 approved, ticks only changed | `c69ca8c18698` |
| `governance/templates/D09-uat-acceptance-record.md` | 2.1.0 | not hashed |
