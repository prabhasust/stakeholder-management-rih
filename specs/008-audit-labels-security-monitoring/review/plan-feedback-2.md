# plan gate feedback #2

Decisions by the product owner, who also holds the tech lead and security lead roles under WVR-001. Record each in the plan's decisions table with owner and date and make every design file agree.

Cursor for reading approval attempts and requests: the privileged access tool issues an opaque cursor. The hub stores the last cursor it was given and passes it back; no clock is compared. Change the since parameter of both operations in the mock contract, ADR-004, the connector specification and the mock specification, and add a test where an attempt stamped earlier than the last read is still listed.

Reason length: 500 characters stands. Add it to FR-002 and P-03 and to the decisions table, and keep the contract, the data model, the 413 rule and the test for the limit in line with it.

Apply every item under Worth fixing in reviews/plan-review.md: FR-003 says the privileged access tool logs each refused attempt, and the hub's visibility of it is Proposed in US1-5; FR-004 says access ends no later than 2M - 1 minutes after submission; remove unmatched from ElevationStep and keep it as an event only; mark P4 as passing when the architect adds the import rule, and list that rule in checklists/open-items.md for a person.

Regenerate the G3 pack and the checklists so hashes and counts match the current files.
