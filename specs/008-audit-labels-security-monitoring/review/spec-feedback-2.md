# spec gate feedback #2

Decisions by the product owner, who also holds the security lead and compliance owner roles under WVR-001. Record each in spec.md as a decision with owner and date, and remove both NEEDS CLARIFICATION markers.

Q11: option A. The hub sends every elevation step to the monitoring tool through CON-13, from its own record and what it reads through CON-14. The privileged access mock does not send to the monitoring mock. The rule that the client's tool must not also forward the same events, or that a dedupe rule is needed, goes in the CON-14 connector specification.

OI-3: option A. The label identifier is general, and SYS-010 is an approved target for it. The catalogue change is a person's edit to a human-owned file, to be made before G3; list it as an open item. FR-019 and FR-027 then agree. Correct section 8 of the pack, which says Q11 is the only item that changes what this feature builds.

Approval rules are enforced by the hub, not only trusted from the tool. When the hub reads an approval through CON-14, it gives access only if the approver is a member of the approver group, is not a member of the support group, and the approval arrived before the request lapsed. Any other approval gives no access and is recorded as a security event. Add this to FR-003 and FR-004, make the hub's check (FR-001) depend on it, and make US1-5, US1-13 and US1-15 test the hub's refusal, not only the mock's.

Also: add a line to review/impact.md so the brief of F-006 carries the convention that a record.read event puts the actor's administrator role in detail.

Regenerate the G2 pack and the requirements checklist so they match the current files.
