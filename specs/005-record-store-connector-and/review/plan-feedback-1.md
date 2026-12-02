# plan gate feedback #1

Decisions by the product owner, who also holds the tech lead, architect, security lead and compliance owner roles under WVR-001. Record each in the plan's decisions table with owner and date, tick the checklist item it settles, and make every design file agree. Where a decision changes the spec, change spec.md, list it in checklists/spec-changes.md, and cite the current spec hash everywhere; the spec is re-approved at this gate.

Blocking finding, CHK020 and DEC-F005-06: option B. F-005 refuses any change to a record's scope or sensitivity after creation; F-006 designs who may change them and the cascade. Add the refusal rule to the data model and the mock rules, a row in the threat model and a test, so the statement that a child is never more visible than its parent is true of what is built. CHK022 follows: no record leaves a scope, so only archived records appear as changed.

CHK002 and DEC-F005-01: option A. Reference rows carry the scope hub-wide; state it in FR-014.
CHK003: option A. A field's class is fixed; record sensitivity decides only who may open the record. Amend the spec row.
CHK014: option A. F-005 has no call with no user present.
CHK015: option A, with the limit in the connector specification and F-013 told to prevent a double submit.
CHK032 and DEC-F005-10: option A. Reword SC-004: never reported saved unless saved, and never saved twice.
CHK046, CHK033 and DEC-F005-03: the nine fields are classified as research R-11 recommends. This is the compliance owner's decision under DC-02. Put them in the contract, mapping and seed, and place the commitment and issue canaries.
CHK005: option A. An assessment is a child of its stakeholder; edit Story 2 scenario 14.
CHK007: option A. CHK008: option A. CHK011: option A. CHK017: option A. CHK018: option A. CHK023: option A. CHK042: option A.
CHK038 and DEC-F005-05: option A. If no value exists in the catalogue by G4, Story 6 scenario 10 and P-RATE-01 move to F-036.
CHK047 and DEC-F005-02: option A, a new backlog feature before the first sandbox run. CHK048 and DEC-F005-12: option A. CHK049: noted. List all three for the product owner at the next replanning.
CHK050 and DEC-F005-15: option A. A person confirms the Dataverse facts against the vendor's documentation before G4; until then each stays marked Confirm in the connector specification.
CHK051: option A. The glossary owner aligns interaction_status to the Functional Specification values; list it as an open item before G5.

DEC-F005-04: accepted as research R-16 recommends. The standard Contact table's prohibited-data columns are not mapped and cannot be read or written through the connector; securing them in the real store belongs to the new Dataverse feature.
DEC-F005-07: the three packages are approved; name each with its licence, pinned exactly at install, lock file reviewed at G5.
DEC-F005-08: hand-written types with the schema-equality test.
DEC-F005-09: approved. The import rule is changed on the base branch so a connector may import connectors/shared/.
DEC-F005-11: accepted for the local mock only; no certificate or key is committed.
DEC-F005-13: accepted, labelled early warning.
DEC-F005-14: the base branch already lists public for SYS-006. The feature branch takes the base branch before implement; keep it a stop condition for implement.

Review fixes: apply every item under Worth fixing in reviews/plan-review.md. In particular: tests for the change history and the search count of a hidden record; the contract states the answer for the history of a hidden or missing record; remove the delete operation from the mock if no test needs it.

Regenerate the G3 pack and the checklists so hashes, counts and the list of open items match the current files.
