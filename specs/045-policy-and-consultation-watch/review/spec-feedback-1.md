# spec gate feedback #1

F-045 spec gate: rejected by the coordinator under DLG-001 (most restrictive option at every crossroads). Fix the spec as ruled below and send it back. Do not start the plan.

RULING 1 (blocking finding, NFR-SEC-A11; security and data handling, so the most restrictive interim applies and an open item goes to the product owner):
- Link suggestions (FR-006) are worked out on behalf of the viewing user, with that user's own access, at the moment they open a watch item or the watch list. No identity with no user present reads people or issues for this feature. Rewrite FR-006, the "Watch read (service identity)" row in Actors and access, the SYS-006 / CON-08 touchpoint row, FR-014 and the answer-key design to match. A user sees a suggestion only for a person or Open issue they may open, in the item's scope.
- Because suggestions are worked out per viewer, "raised once" no longer applies as a stored event. State what is stored instead: a suggestion a user accepts becomes a link (audited, with that user as who); a suggestion a user rejects is remembered for the item, so it is not shown again to anyone (audited, with that user as who). Say so in FR-006, FR-014 and the edge cases.
- The watch read that runs with no user present may only do three things: read CON-15 and CON-16, store watch items (public data only: publishing organisation, title, dates, status, source address), and store a receipt's public status. It reads no person, no issue and no other hub record, and it writes nothing else. Write this as its least permission in Actors and access.
- That no-user write is still a service use that NFR-SEC-A11 says must be listed in the catalogue, and SYS-006 `acts_as` lists only two today. In the SYS-006 touchpoint row write "not yet listed: open item OI-F045-SVC". Add OI-F045-SVC to the open items: "List the F-045 watch read as a third no-user service use of SYS-006, limited to storing public watch items and receipt status. Owners: Catalogue owner and security lead. Due: before the plan gate." The plan gate will not pass while it is open.

RULING 2 (Hub Administrator source setting, FR-013, NFR-INT-04): until a recorded approval exists for a real source, only the simulation's two mocks (the feeds mock and the portal mock from F-037) may be on the approved source list. Adding any other source is refused with a plain-English message and logged. Say this in the Hub Administrator row and FR-013, add an acceptance scenario for the refusal, and record "approval of real sources" as an open item owned by the client (SIM Q7).

RULING 3 (FR-006 re-check, Q2): no re-check. A person or issue added later is linked by hand (FR-008). Say this is intended, and add an edge case and an answer-key case for it.

RULING 4 (the review's other points; fix all of them):
- SYS-023 touchpoint and Data and classification: the catalogue's SYS-023 `data_classes` is `["public"]` only. Record the `general` receipt status (F-037 Q3) as a point for the Catalogue owner next to OI-04. Make no new decision about it here.
- FR-010 and US3: add an input rule for the receipt identifier. Take its form, length and characters from F-037's CON-16 contract. Refuse anything else before any call, including a pasted name or other hub text. Add an acceptance scenario for a refused identifier.
- US3-1: label the receipt status differently from a consultation's status on screen, for example "Submission: Closed".
- Governance flags: keep REG-004 "to confirm", and make the privacy-impact run (P-03) a named item for the plan gate, not only a proposal.

RULING 5 (Q1 to Q5): the recorded defaults stand. They are restrictive and weaken no control: Q1 receipt and status only, no tracker; Q2 a fixed rule, no AI; Q3 scope and sensitivity per source (Network, General); Q4 the S&E Lead and the Data Steward act; Q5 once a day, as a setting. OI-02 (consultations read through CON-15, not CON-16) stays open with its owners. Do not settle it in this feature.

Keep: everything the review listed as checked and sound, the coverage table, and test data from the pack generator and answer key only.

Test values: no credential-like values anywhere in the spec, fixtures or tests. Use obvious fakes such as "test-token-not-a-secret".
