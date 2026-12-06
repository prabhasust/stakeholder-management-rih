# spec gate feedback #1

Decisions by the product owner, who also holds the security lead and compliance owner roles under WVR-001. Record each in spec.md as a decision with owner and date, and remove every NEEDS CLARIFICATION marker.

Q1: option A. Q2: option A. Q3: option A. Q4: option A. Q9: option A.

Q5: option A. Retention, legal hold and disposal go to a new feature the product owner adds at the next replanning. Record that as the carrier.

Q6: option A. Support roles are a list held as a setting; each names the scopes and sensitivity levels it opens. A role not on the list is refused.

Q7: option A. An approver is a member of an approver group named in a setting. A member of the support group can never approve. Write client approver, not the name of any client, everywhere in the spec.

Q8: option A. A request over the maximum is refused when submitted. The clock starts on approval: the elevation ends at approval plus the requested minutes. A request that is not approved within its requested duration lapses and gives no access. Make FR-004, the edge case and US1-7 agree with this.

Q10: option B. The retention period is a setting, seven years by default. Nobody can change or delete an entry (NFR-DAT-02). Only compliance reviewers read them.

Security class and connector targets: SYS-010, SYS-011 and SYS-012 are each an approved target for security-class data, as the integration catalogue lists. This is the compliance owner's decision on the conflict with the standard's handling table. List the standard's wording as an open item for a person to correct. Remove the statement that the monitoring tool is the one approved target.

Labels: a sensitivity or retention label on a document is general record metadata, visible to anyone who may see the record. Keep the security class for logs and elevation records only. Make FR-019 and FR-021 agree.

Access plants: 20 access plants in the audit and labels seed, as section 9.6 of the Synthetic Data Specification reads. Put the count in FR-036 and SC-007 and remove assumption A-04.

Coverage of NFR-SEC-A05 and NFR-RF-03: this feature covers support administrators. Mark both rows as covered in part. Environment administrators are carried by F-011 (access groups and just-in-time elevation in the hosting profile). List system administrators and shared-service administrators as an open item for the product owner at the next replanning.

Alert rules: where a rule needs a value the SIM 5.2 event format has no field for, carry it in the detail field. Do not add a field to the baseline format. Say which administrator each rule means.

Review fixes, all to be applied as the independent review describes:
1. Apply every other fix under Blocking and every item under Worth fixing in reviews/spec-review.md. In particular: label each proposal with an owner; the user identifier in a security event is not a work email; name F-003 as a dependency note.
2. Regenerate the G2 pack and the requirements checklist so hashes, counts and questions match the current files.
