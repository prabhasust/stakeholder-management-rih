# spec gate feedback #2

Spec feedback 1 (coordinator agent, acting for the product owner under the overnight delegation of 4 December 2026). This is the written decision for Q1 to Q8 and every finding in reviews/spec-review.md. Revise spec.md so that no [NEEDS CLARIFICATION] marker and no "assumed - pending review" line is left. This is the only spec reject: apply everything below in this round. Every choice below is the most restrictive one; it adds no credential, scope, service identity or data class. The product owner and security lead may widen it later by change request.

Blocking findings:
1. Q2 (background calendar reads): neither option in the conflict is taken. F-017 makes no calendar read while the user is not signed in: no service identity, no standing delegated grant, no offline token held for any user. Calendar reads happen only in a signed-in user's own session, with their delegated token, for that user's own calendar (NFR-SEC-A07, MS-07, the permission register). Record the D12/D19/NFR-SEC-A11 versus NFR-SEC-A07/register/SIM §3.2 conflict as an open item with both texts and their IDs, owned by the security lead, due before any feature adds matching with no user present (F-018 / FS-CAP-03). Remove D19 and D12 as sources for "never a service identity"; mark the D19 coverage row Partial with the open item as its reason. Change FR-005, Story 2 scenario 5, Story 3 scenario 6 and the "delegated access has lapsed" edge case to match.
2. CF-04 (FR-009, FR-010, Story 3 scenarios 2 and 6, SC-004): the connector stays stateless. The calling service (F-018, through F-012's background service where it runs scheduled work) holds the subscription records, their client state values and the stopped-user list, and passes the expected client state and the user's opt-in state to the connector on each call or notification. The connector checks only against what its caller supplies. Reword those requirements and scenarios so each is observable at the connector.
3. Q3 (data classes above the catalogue): no. The mail and calendar targets carry only the classes the catalogue and the permission register list (for Calendars.Read: general-personal). The pack generates nothing above them; remove the "not checked" wording and check every seed item against those classes.

Worth fixing, decided:
4. FR-035 and Story 4 scenario 13: exactly half of the pack's engagers are opted in to calendar matching and half not (SIM §6.2); the scenario asserts that count from the answer key.
5. Coverage row IT-109: it is the model for the access-plant tests only (SYN §9.6), not a mail or calendar test. Say so, and cite the mail and calendar IT ids for coverage.
6. Q8 (throttling limits): the mocks use limits from the approved SIM spec; where SIM gives none, the value is labelled Proposal with its reason. Microsoft's documentation is not cited as a source.
7. Story 3 scenario 6: reword as the caller's behaviour (F-018), as decided in 2.
8. Data and classification, calendar event row: basis "permission register (Calendars.Read: general-personal)", matching decision 3.
9. Q1 and Q4 to Q7: the recommended defaults stand as decided (Q4: no notification-send operation in F-017).

Anything else: apply the most restrictive option and record it as an assumption. Then rerun the self-check.
