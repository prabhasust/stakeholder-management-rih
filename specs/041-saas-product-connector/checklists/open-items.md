# Open items at G3 — F-041

**Needs input.** `checklists/requirements.md` has no unticked item. `checklists/plan.md` has the open items below. Each has options and a recommendation (the agent's, not a decision). Owners are roles; under WVR-001 the product owner holds them.

## Due before G3 (plan feedback 1: the gate does not pass until each is recorded, or its due gate is moved in writing)

| ID | Item | Options | Recommendation | Owner |
|---|---|---|---|---|
| OPEN-01 (OI-01, CHK009) | SYS-017's approved data classes; class of the linked stakeholder reference and whether it may be sent | (a) keep `data_classes: []` and move the due gate to the feature that names a product; (b) record `general` now | (a): nothing can leave, and no product is named | Architect; compliance owner |
| OPEN-02 (OI-02, CHK028) | SYS-017's processing location is a placeholder | (a) move the due gate to "before any sandbox run"; (b) record a location now | (a): sandbox and live stay disabled; there is no product to locate | Architect; compliance owner |
| OPEN-03 (CHK029) | REG-001, 002, 003, 009 applicability for this feature | (a) record that the product-wide rows of `domain-overlay-applicability.md` apply to F-041 (ring-fencing, sovereignty, privacy by design: Applies; REG-009: never); (b) assess each again for this feature | (a) | Compliance owner |
| OPEN-04 (DC-02, CHK030) | Approve the spec's "Data and classification" classes | (a) approve as proposed, with DEC-F041-16's order; (b) change a class | (a) | Compliance owner |
| OPEN-05 (CHK031) | E09 review not run | (a) run it at the next review pass; (b) move its due gate | (a), as plan feedback 1 says | Reviewer |

## Other open items

| ID | Item | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| OPEN-06 (DEC-F041-05, CHK008) | What a send is made from (FS O19) | (a) keep the refusing reader until a feature says what SaaS data is for; (b) choose a record type now | (a), accepted by plan feedback 1 | Product owner | That feature's G2 |
| OPEN-07 (CHK016) | SC-011 says every probe run reports the door tested; with no backend it reports "not run" | (a) accept the design and reword SC-011 at the next spec change; (b) make the plain run start a system | (a): plan feedback 1 asks for "not run" | Product owner | G3 |
| OPEN-08 (DEC-F041-17, CHK017) | The SaaS alert adds the item ref to F-012 FR-005's list | (a) accept for the two SaaS jobs; (b) amend F-012's spec for all jobs; (c) drop the item ref (against plan feedback 1) | (a) | Product owner | G3 |
| OPEN-09 (CHK032) | Spectral is not installed; contracts are not linted (parse is T-CTR-00) | (a) install it (human-owned tooling) and lint; (b) accept the gap until G5 | (a) | Tech lead | By G5 |
| OPEN-10 (DEC-F041-15, -16) | Two proposals: a discarded read-back records no outcome; the class order | Approving G3 confirms them, or change them | Confirm | Product owner; compliance owner | G3 |
| OPEN-11 (retry limit) | An outage over three job runs holds sends aside until support sends them back | (a) accept (limit 2, test-only); (b) give the jobs their own, larger limit (no source gives a value) | (a); the real value comes with a named product | Product owner | G3 |
| OI-04 | Spec open item, unchanged | as spec | as spec | as spec | as spec |

OI-03 is closed by DEC-F041-12 (plan feedback 1). `spec.md` still lists it as open and still reads "Default Q8"; it is not edited at the plan gate.
