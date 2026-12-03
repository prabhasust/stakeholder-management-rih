# ADR-003 — A record's scope or sensitivity changes only through one bound store action, in one transaction

- **Status:** accepted at the pr gate on 2026-12-04 by the product owner, acting as architect under WVR-001 (pr feedback 2, decision 5); the scope change it decides is built in F-049 (CR-F006-04). Was: proposed (the architect accepts at G3; DEC-F006-04). Adds one CON-08 port operation and one Web API operation (overlay contract); a public interface change covered by the G3 change request. **[Confirm]** the bound-action shape against the vendor documentation before the first sandbox run.
- **Requirements driving it:** FR-013, FR-014; Story 3 scenarios 5 to 8; SC-008; D1; F-005 DEC-F005-06 (hand-off) and RS-13.
- **Context:** F-005 refuses every change of scope or sensitivity after creation (RS-13) and hands the design here. A permitted change must apply to the record, every child and every link "in one step ... nothing left half-changed", re-setting links by the F-005 rule (composite scope for a link whose person stays in the old scope). CON-08 offers single-record calls only (F-005 CHK042).
- **Options considered:**
  - **A. Bound action `srih_ChangeScopeAndSensitivity`** on the record, executed by the store in one transaction; returns the counts re-set. RS-13 still refuses a plain `PATCH`. Pros: atomic; the store enforces it for every writer. Cons: needs a custom action in the real solution.
  - **B. The BFF loops over children and links.** Cons: not atomic; a failure half way leaves a child more visible than its parent.
  - **C. Lift RS-13 for `PATCH`.** Cons: no cascade; breaks F-005's guarantee.
- **Decision:** A. The BFF decides AM-07 first (S&E lead, scopes, clearances, no parent, not a link) and logs the outcome; the store's action is restricted to the S&E lead's platform role and re-checks. The records mock implements it as RS-14. Moving documents is F-007.
- **Consequences:** "changes since a point" now shows records whose scope changed, as changed rows, in the store's order; a user who loses sight of a record no longer receives it (FR-008).
- **Reversal:** revert the merge; RS-13 alone remains, as in F-005.
- **Sources:** spec (`96fd3dc3aafd`); F-005 data model (`867e12f0f8bb`); M365 guardrails (`8e4df2fc3e55`).
