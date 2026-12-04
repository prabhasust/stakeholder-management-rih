# plan gate feedback #1

Plan feedback 1 (coordinator agent, acting for the product owner under the overnight delegation of 4-5 December 2026). This is the written decision for the 3 blocking findings and every worth-fixing item in reviews/plan-review.md. This is the only plan reject: apply everything below in this round. Every choice keeps or strengthens a control; none adds a scope, service identity, data class, package or cost.

Blocking findings:
1. Naming a primary owner at create (FR-012 vs FR-014): decided as the reviewer recommends. Naming anyone other than oneself as primary owner at create needs the same "edit by scope" grant as changePrimaryOwner (FR-012 "assign"). A user without it (Engager, Relationship Owner) is refused with the same reason as changePrimaryOwner and becomes the primary owner only by naming themselves or no one. Record it as DEC-F014-12 (product owner, decided 5 Dec 2026) in plan "Decisions and waivers" and the Clarifications; apply it in data-model §5, the createPerson and createOrganisation descriptions, UI-04, and TS-18 (add the Relationship Owner case: names another user, refused).
2. Hidden organisation id from a request (existence and placement oracle): apply the reviewer's fix in full. Every organisation id taken from a request is first read as the user; a hidden id is treated exactly like an unknown id. The duplicate check does no "same organisation" matching for it and returns a reply identical to an unknown id; create and update person return a 400 naming `organisation` with the same body as a missing id. Correct D14 point 2, add the threat to T-03, and add the case to TS-12 and TS-24.
3. Change history class (`security`, shown to compliance reviewers only, v2.4.0) vs FR-021/FR-012/Story 3 sc. 9: the most restrictive option, (b). The raw history door stays `security` and is readable by the SRIH Compliance Reviewer only. FR-021, FR-012 and Story 3 sc. 9 are met from the owner-assignments table (ended assignments with their dates) and a stored earlier-name value held in F-014's own records at their own classes; if that needs a field, it goes in ADR-F014-06's schema change and its CR (no change to F-005's audit). Record the conflict and both options as an open item (G02) for the compliance owner, who may later choose (a) by change request. Update the contract's x-data-class values, P-04 and the data-model §1 note to match.

Worth fixing, decided:
4. PersonCreate: add personType (enum external, internal) and refuse internal with 403 `directory_owned`, as TS-14 and CR-F014-04 promise.
5. TreeView: add a total node cap (500) and a `truncated` flag; restate T-13 to match.
6. NFR-001: give the organisation page its own store-call budget and bound the roll-up (page the people, at most 100 per call, a fixed page count); if it cannot be bounded here, carry it to F-036 by name.
7. data-model §3: move the "Name mapping" paragraph below the table.
8. CR-F014-01 fallback: one fallback everywhere, the most restrictive: the tree and duplicate doors stay refused (503 with the standard body) until the vendor fact is confirmed; state it in CR-F014-01, ADR-F014-04, D14 point 5 and OI-F014-01.
9. threat-model: add the reference-value write threat row pointing to TS-29, and the input-id oracle row from decision 2.
10. P5: state in the plan that the contract has not yet been machine-parsed and that TS-01 (the first task) parses it and resolves every cross-file $ref; the tasks stage keeps TS-01 first.
11. UI-05: name the door and the field the user picker uses (a filter on personType internal returning the paired hubUser id); add hubUser to the card only for internal people.
12. addSecondaryOwner: remove 412 (no If-Match is taken).
13. steward_only: carry the confirm right through F-006's matrix by CR (no role-name check in code), listed with the other CRs.
14. research R-14 cites T-04; R-15 and spec A-01 agree on one count, taken from the seed.
15. DEC-F014-08 (duplicate-check timing residual): not accepted here; it is the security lead's call. Record it as an open item for the security lead, due before G5. DEC-F014-05, -07, -10 and -11 stand as proposed.
16. D14 confirmation (FR-020): the compliance owner's and security lead's; record it as an open item due before G5. It is not given by this decision.

Tasks stage, decided now so it does not stop: F-014 is a foundation feature that nine features wait on. Keep tasks to 40 or fewer, one CR per task, TS-01 first.

Anything else: apply the most restrictive option and record it as an assumption. Then rerun the self-check.
