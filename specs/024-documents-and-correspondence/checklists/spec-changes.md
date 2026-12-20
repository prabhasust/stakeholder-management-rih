# Changes to `spec.md` at the plan stage — F-024

The G2-approved text is SHA-256 `45fc96181b30…` (`governance/approvals/024-documents-and-correspondence/G2.yaml`).
Each change below comes from the G2 record's note "Carried to the plan", which asks for them; none changes scope or adds
a requirement. Approving G3 re-approves the spec as changed. Changed text SHA-256 `db7bce26723d…` (**Observed**).

| ID | Where | Before | After | Why |
|---|---|---|---|---|
| SCH-01 | FR-009, first bullet | "A person is not a further record. A link to a person follows FR-010 (a role) and also this rule: …" | "A person is a parent kind (FR-001), but after upload a person is linked only as a person with a role (FR-010), never as a further record. The kinds of further record are organisation, interaction, commitment, risk, issue and position. A link to a person follows FR-010 (a role) and also this rule: …" | G2 note: make FR-001 and FR-009 say one rule for a person link (review pass 2, worth fixing 1) |
| SCH-02 | Story 3, new scenario 8 | — | a person in another scope or at another sensitivity level than the document is refused with the same message as a record of another access level | G2 note: an acceptance scenario for the person-link rule (review pass 2, worth fixing 2) |
| SCH-03 | FR-027 items 4 and 6 | item 4 "every other kind in FR-001"; item 6 without a person at another level | item 4 names the six further kinds and says a person is linked with a role under item 6; item 6 adds "a person in another scope or at another sensitivity level than the document (Story 3 scenario 8)" | G2 note: a pack input for the person-link rule, and person out of `DOC-MULTI`'s further kinds |

Not changed: the IT-122 note (Scope coverage row and Story 1 scenario 7) already says the baseline still says
"queued" until the product owner raises, and the baseline owner accepts, the change request. The G3 pack repeats it.
