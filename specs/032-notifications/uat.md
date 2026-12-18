<!-- D09 | drafted by the convergence assessor (B09), 2026-12-18 | status: draft, not run -->
# User acceptance record — `specs/032-notifications/uat.md`

**Needs input.** The agent drafted these scenarios from the stories and tests in `tasks.md` (story ids US1 to US10, test ids T-*). People run them and record the results. Only the business owner signs. At the time of drafting only T001 to T016 are built, so **no scenario can be run yet**; run them after the Convergence phase (T129 to T134) and T017 to T128 are done.

**Mode.** **S** = can run in simulated mode against the mocks (early warning only, NFR-INT-11). **SB** = proves access rules, Teams limits or real delivery, so the evidence counts only from sandbox mode on the UST tenant, run by a person (`connectors/teams/SANDBOX-HANDOFF.md`, T070). Scenarios that depend on the SYS-006 notification delivery line stay expected-blocked until it is on this branch.

## Scenarios

| UAT ID | Story / IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-032-01 (S, SB) | US1, FR-002, FR-007, FS-NOT-01 | Seeded commitment owner | Advance the simulated clock across 7 days, 1 day and the day of a due date | One in-hub entry and one Teams message "Commitment reminder" per step at 09:00 (hub time zone), within 5 minutes; no title in the message | Answer-key commitments, pack 2.32.0 |
| UAT-032-02 (S) | US1, FR-002 | Owner and informed users | Leave a commitment overdue; advance to due+1, +8, +15; then mark another Done | Weekly reminders to owner and informed users; none after Done or Cancelled; a restart sends nothing twice | Overdue and closed answer-key commitments |
| UAT-032-03 (S, SB) | US2, FR-003, FS-NOT-02, FS-NOT-03 | Author, named approver, owner | Submit, approve and return a position | Approver hears "Position waiting for approval"; author and owner hear "Position approved" or "Position returned"; the return comment is in neither entry nor message | Pack positions |
| UAT-032-04 (S, SB) | US3, FR-004, FS-NOT-04 | Two escalation contacts, one with every choice off | Escalate a risk; escalate it again at the same level; then to Board | Both contacts get entry and Teams message; the same level notifies nobody; a contact who may not open the risk gets nothing and the person who set the flag is told one could not be notified | Seeded risks, contact list setting |
| UAT-032-05 (S, SB) | US3, FR-010 | Escalation contact | Escalate a restricted risk | An in-hub entry only; no Teams message | Restricted pack risk |
| UAT-032-06 (S) | US4, FR-005, FS-NOT-07 | Old and new primary owner | Change a primary owner; then a secondary owner | Old and new owner each hear "Relationship owner changed"; the secondary change sends nothing | Pack relationship |
| UAT-032-07 (S) | US6, FR-006, FS-NOT-06 | User with 3 capture items waiting | Open the notifications control | One summary entry with the number 3 and a link to the capture inbox; none stored or sent to Teams; 0 waiting gives no entry | Seeded capture items |
| UAT-032-08 (S) | US6, FR-014, FR-047 | Seeded user and a second user | Open the header list; mark one and then all read; request another user's list | Newest first with unread count; the other user's list is refused and security-logged with no content | Seeded notifications |
| UAT-032-09 (S) | US6, FR-015, FR-016 | Seeded user | Turn Teams off for commitment reminders; try to turn off risk escalation | The next reminder reaches the list only; risk escalation is refused with the reason | Profile section |
| UAT-032-10 (S, SB) | US5, FR-009, FR-010, FR-011, FR-012 | Entitled and non-entitled hub users, an outside address | Raise each event with a mixed recipient list | Only entitled hub users are notified; the outside address is counted, never named; Teams messages hold only the kind words and the list link; a lost access shows the usual no-access answer | Placeholder scopes |
| UAT-032-11 (S, SB) | US5, FR-010, FR-046 | Seeded user | Reclassify a record to restricted, or move it to a ring-fenced scope, before and after sending | Before the send: no Teams message and the entry stays; after: nothing further reaches Teams | Plants |
| UAT-032-12 (S) | US7, FR-018 to FR-021, FR-042, FR-045 | Hub administrator | Switch the Teams mock to down, slow, throttled, bad data and duplicate | Down: held aside with a reason and the in-hub entry exists; unknown outcome: held aside, never resent; throttled: waits then sends or reports `throttled`; send-back by an administrator re-checks access | Mock fault modes |
| UAT-032-13 (S) | US8, FR-030 to FR-038 | Developer | Run `npm run start:local` with no network; read the mock's description and status view; reset | The Teams mock is ready within 5 minutes with the 2.32.0 seed; the status view shows counts only | Pack 2.32.0 |
| UAT-032-14 (S) | US9, FR-039 | Developer | Run the connector tests and read the answer key | Every seed item has an entry naming backend, recipient and expected result | Answer key |
| UAT-032-15 (S, SB) | US10, FR-024 to FR-029 | Developer, then a person in sandbox | Set mode `live`, then a location outside Australia; send a field of each of the seven data classes | Live and non-Australian refused; only `general` plus the recipient id is sent and the drop is logged. SB: rerun the contract tests against the UST tenant | Environment settings |
| UAT-032-16 (SB) | NFR-001, NFR-PERF-08 | Seeded users | Deliver one notification of each of the 6 kinds in sandbox | In-hub entry and Teams message each within 5 minutes | Sandbox tenant (OI-01, OI-02, OI-03 closed first) |

## Results (filled by the people who ran them)

| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|

## Sign-off

- Business owner (name, role, date):
