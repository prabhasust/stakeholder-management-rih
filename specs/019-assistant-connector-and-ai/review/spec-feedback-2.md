# spec gate feedback #2

Spec feedback 1 (coordinator agent, acting for the product owner under the overnight delegation of 4 December 2026). This is the written decision for Q1 to Q6, OI-03 and every finding in reviews/spec-review.md. Revise spec.md so that no [NEEDS CLARIFICATION] marker, no "assumed - pending review" line and no open item due at G2 is left. This is the only spec reject: apply everything below in this round. Every choice below keeps or strengthens a control; none adds a data class, cost or scope.

Blocking findings:
1. Q4 (AI spend cap, NFR-AI-09, IT-76): not built in F-019; it is outside the brief (FS §6.15). Record it as an open item for the product owner and cost owner, with a roadmap line naming a carrier, and remove FR-020's spend-cap text and Story 3 scenarios 8 and 9 (or reword them to what FS §6.15 asks).
2. OI-03 (opinion-class parts through SYS-009): the most restrictive option. The assistant never returns hidden-field (opinion-class) content: notes, sentiment and stakeholder views are left out of what SYS-009 is given and of every answer, for every user, because the catalogue lists no opinion class for SYS-009. Widening this needs the catalogue owner and the compliance owner later. Change Story 2 scenario 3, FR-005, FR-025, the SYS-009 touchpoint row and the "Answer text" data row to match, and add a test that an answer never contains a seeded opinion value.
3. Q3 (the four users of the 50-question permission test): take the reviewer's stronger set. Replace user (1) with the seeded Network engager cleared to Sensitive who holds the column profile, so the test crosses General/Sensitive, Sensitive/Ministerial - restricted and the scope boundary. Keep the other three.

Worth fixing, decided:
4. NFR-PERF-05: restate as "within 30 seconds for 90% of questions" [Proposed], with the measurement labelled Proposal; no hard limit on every question.
5. Write attempts (SYN §9.6, SIM IT-119): each is refused at MVP; Story 4 scenario 18 and FR-029/FR-030 expect a refusal.
6. Fault fixtures sit outside the question set's volume counts (SYN §9.6, SYN-CHK-19).
7. FR-004 / NFR-SEC-L03: the "AI permission test failure" alert is raised only when an answer is withheld for an access reason (scope, sensitivity, column profile). A web-page source or a draft or unverified record is withheld and logged without that alert.
8. NFR-AI-13 (90-day retention of question and answer text): carried by F-028; add a roadmap line saying so.
9. A-01 / OI-06: add F-043 (scenario engine, fault modes, Retail-side probe) and F-009 to the reused features.
10. Access plant ACCESS-019: use seeded hub users from the pack, not mock personas, for every access check in this feature.
11. Story 2 scenario 2: replace "its log entry shown to them" with "nothing in the reply or its timing shows it".
12. A-05, A-06 and P-03: list them in clarifications-pending.md's defaults table; they stand as written.
13. Q1, Q2, Q5 and Q6: the recommended defaults stand as decided.

Anything else: apply the most restrictive option and record it as an assumption. Then rerun the self-check.
