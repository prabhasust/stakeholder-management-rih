# spec gate feedback #1

Decisions by the product owner, who also holds the security lead and compliance owner roles under WVR-001. Record each in spec.md as a decision with owner and date, and remove every NEEDS CLARIFICATION marker.

Q1: option B, with a minimum. The records seed holds at least one canary in each record kind at the most restricted sensitivity level and in each ring-fenced scope. The canary test fails when the seed holds fewer.

Q2: option A. Archive only. Q3: option A. Keyword search here; search by meaning is carried by F-028. Q5: option A. A change based on an out-of-date copy is refused with conflict.

Q4, widened: the record store (SYS-006) is the system of record and is an approved target for every data class the hub holds, public, opinion and restricted included. This is the compliance owner's decision. The catalogue entry is a human-owned file: list the change as an open item for a person to make before G3. Keep the rule that no other connector target receives opinion or restricted data without its own decision.

Change kept when the store is slow or down: no queue and no copy (D12 holds). The change is not saved, the caller gets unavailable or timed out and is never told it was saved, and the screen keeps the input (F-013). Reword Story 5 scenarios 2 and 3 and SC-004 to this outcome.

Scope and sensitivity: every record carries a scope and a sensitivity level from creation (FS-ACC-03, FS-ACC-04, DC-01). Widen FR-014 to every record. A record that belongs to a parent, such as a link or a position version, is created with its parent's scope and sensitivity.

Classification: the responsible person is general-personal. Scope and sensitivity labels are general record metadata. Keep the security class for the change history only.

Default settings: add the tenth FS section 5.4 setting, the stakeholder group live at MVP, to Story 2 scenario 13 as the Functional Specification gives it.

Review fixes, all to be applied as the independent review describes:
1. Apply every item under Worth fixing in reviews/spec-review.md. In particular: every existing seed is re-derived from the new pack version in the same change, with an acceptance check; every key field of FS section 5.2 has a data class or is listed to classify before G3 with an owner.
2. Regenerate the G2 pack and the requirements checklist so hashes, counts and questions match the current files.
