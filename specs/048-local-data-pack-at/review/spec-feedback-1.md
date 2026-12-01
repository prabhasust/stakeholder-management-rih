# spec gate feedback #1

Decisions by the product owner, who also holds the security lead and compliance owner roles under WVR-001. Record each in spec.md as a decision with owner and date, and remove every NEEDS CLARIFICATION marker.

Q1: option A with a floor. Each share is within 5 percentage points of its target, and any share whose target is above zero has at least one item. Volume counts are within 5% of the count. Plant counts from section 9.6 are reconciled exactly, with no tolerance.

Q2: option A. Q3: option A. Q4: option A. Write the forms into FR-010 and FR-011 as a closed list.

Q5: option B. A match counts against any organisation on the list.

Q6: decide at F-036. The committed pack and every automated run use the test list.

Q7: a supplied list may be used only on the data designer's own machine, never in a shared or hosted environment and never in a pipeline. Keep the Q7 wording in FR-015 as this decision.

Q8: a supplied list is treated as personal information of real people and is never stored by the build.

Q9: option C. Decide at F-036 together with A-03. Nothing is built for it now. Record it as an open item with that owner and gate.

Q10: option A. Q11: option A. Q12: option A.

Q13: option B. Test-list entries name a fictional organisation used only by the screening tests, never a section 4.2 organisation and never Evoenergy. No committed file pairs a name with a real organisation under the label office-holder.

Screening scope: screening covers every invented person in the pack, the simulated Evoenergy accounts of section 4.4 included (SYN-SAF-01, SYN-SAF-02). Say so in FR-008 to FR-011 and FR-014, and remove the wording that treats an organisation outside section 4.2 as anomalous.

Clearance: in this feature no pack ever reports itself cleared. Clearance is recorded and checked at F-036 (manifest decisions 4 and 5). Make FR-017, SC-006 and Story 4 scenario 4 agree.

Review fixes, all to be applied as the independent review describes:
1. Apply every item under Worth fixing in reviews/spec-review.md. In particular: at least one access plant in each Microsoft mock, 20 in total; IT-101 limited to the mocks that exist, with full coverage carried by F-036; the test-list build records at least one rejection for each reason.
2. Regenerate the G2 pack and the requirements checklist so hashes, counts and questions match the current files.
