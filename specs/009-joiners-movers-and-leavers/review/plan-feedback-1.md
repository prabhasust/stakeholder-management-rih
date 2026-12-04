# plan gate feedback #1

Plan feedback 1 (product owner, also security lead and architect under WVR-001). Not approved: the three blocking findings in reviews/plan-review.md pass 1 each let a leaver keep access beyond the hour. Every decision is made below, so this is one pass: apply it all, in the foreground (never a background subagent), and stop at G3 again.

Blocking, decided:
1. Membership age (FR-007, FR-010, NFR-001). readAt and lastSuccessAt are the moment the run STARTED, before the first group request. Rule 1 refuses when now - readAt >= membershipMaxAgeMinutes. Update data-model sections 1, 3 and 6, the port and Sequence 1, and add a test: a throttled run spanning several simulated minutes, then failures, is refused at run start + max age.
2. DEC-F009-04: option (b). Job-control actions (F-012 manual trigger, send back, discard) are confirmed against the membership record by routing them through the backend, like every other request. No waiver, no spec change. Update the P7 row (no DEC-F009-04 condition), ring-fencing-residency.md rows 15 and 18, and add a test: an administrator leaver's old token is refused on a job action after the hour.
3. Late pick-up event when the pick-up has stopped (FR-025, Story 4 scenario 6, T-14). The health check runs on its own timer on the hub clock, independent of the pick-up loop, and is registered as an engine job trigger directory-pickup-health (startable on demand, FR-013). Add a test with the pick-up stopped (stop() called, and a run that never returns): exactly 1 flow.failed and 1 Flow failure alert at 30 simulated minutes, before the first 503 at 60. HLT-01 and HLT-02 cover both down and stopped.

Worth fixing, decided (apply in this pass):
4. More than one replica: key flow.failed on the schedule slot of the last success (shared by every replica). For permission.change, accept and document that two replicas may each send one event for the same change; the event carries user, group and direction so a reader can match them, and none is ever missed. State whether F-008's hosted outbox is shared; add an EVT-03 case where replicas see the change in different slots and assert at least one and at most one per replica.
5. DEC-F009-03: option (a), accepted by me as security lead, with the frequency stated: the hosted profile scales to zero overnight, so changes made overnight are not logged by the hub every working day; the directory audit holds them. Put that in DEC-F009-03 and T-13 (likelihood H).
6. Disabled account with no group left: keep disabled accounts in the record so A-04's 401 not_signed_in applies; test it.
7. Support access on documents: add F-007's documents gateway to the source tree and a documents case to TS-F009-ELV-01 and ELV-02 (FR-026).
8. Retry rule: retry only timeout, unavailable and throttled (time-out, 429, 503, 504); 502 bad_data is reported, not retried. Make the profile schema description, the port and the CON-01 delta agree.
9. test-strategy.md IT-24 row: write it as SIM section 9 does: both suites; the sandbox result cannot exist in this build because SYS-012 has sandbox: none.
10. 503 message: use "We can't confirm your access right now. Try again in a few minutes." (plain English, FR-010).

Confirmed as recommended: DEC-F009-01 (15, 60, 30, 20, 3), DEC-F009-02 (full read, ADR-003), DEC-F009-05 option (a) (nested groups refused; the client's identity team is told), DEC-F009-06 (the coordinator merges F-006 and F-007 into sdd/F-009 before implement), DEC-F009-07 and DEC-F009-08 as conditions.

Carried, not blockers: contract parse and Spectral lint, to G7 with the product CI as for F-006, F-007 and F-010 (parse the JSON and YAML contracts yourself with node in this pass and record the result); the checklist stage is skipped by product-owner decision (speed-up D, 2026-12-03); P-04 Graph permission register used_by entry is for its human owner.

Keep tasks.md within about 60 tasks when the tasks stage comes; if it would be larger, say which stories split into a follow-up feature.
