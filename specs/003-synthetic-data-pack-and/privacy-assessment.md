# F-003 Privacy and Automated-Decision Assessment

## 1. Feature and purpose

F-003 generates synthetic people and opinion fields for testing. Requirement IDs: FR-005, FR-011 to FR-012, FR-022 to FR-023, SYN-SAF-08.

## 2. Information about people

| Field | About whom | Data class | Work-related only? | Source |
|---|---|---|---|---|
| Invented name, position, work role | Synthetic person | general-personal | Yes | SYN-PPL-01 to SYN-PPL-06 |
| Invented sentiment or stakeholder opinion | Synthetic person | opinion | Yes, professional language | SYN-SAF-08 |
| Responsible person and permitted viewers | Synthetic seed metadata | security / item class | Test metadata | SYN-SEED-02 |

No real person or prohibited identifier is generated.

## 3. Who sees it

Seed metadata is repository/test-only. It is not a runtime access grant and must not appear in client-facing product surfaces.

## 4. Where it goes

| Store, service or model | Processing location | Retention |
|---|---|---|
| Repository pack and seed files | Developer workstation or CI runner | Repository lifecycle |
| F-002 in-memory mock run | Developer workstation or CI runner | Mock run lifetime |
| Approved data-writing AI, if later selected | Australia only after approval | Per approved AI record policy |

## 5. Automated-decision relevance

**Yes, by declaration scope:** F-003 may record synthetic sentiment or opinion fields for invented people. It does not score or decide on real people.

| Question | Answer |
|---|---|
| What is produced | Synthetic opinion and stakeholder relation fixtures |
| Inputs | Fixed pack plan, synthetic profiles and world facts |
| Logic | Rule-based or reviewer-approved scripted content; no real-person inference |
| Confirmation | Data and domain reviewers approve pack before showcase |
| Human confirmation | No AI or generated opinion is applied to real people |
| Explanation/correction | Pack item has source, answer-key record and review trace |

## 6. Rights and notice

No real person data is collected. The pack is test-only and cannot drive a person record, entitlement or notice update.

## 7. Open questions

| Question | Owner | Answer | Date |
|---|---|---|---|
| Which exact regulatory obligations apply to synthetic showcase opinion content? | Compliance owner | Not decided | G3 |
| Is an external data-writing AI needed or approved? | AI owner | Not approved | G3 |

## 8. Decision

**D12 plan assessment:** Synthetic opinion fields are about invented people, not real persons. The controls are inventoried and no automated decision is made about a real person. Named-person review is required before opinion or writing output is used or stored. The compliance owner must decide residual applicability at G3; this plan makes no approval claim.

**Implementation reconciliation:** Generated answer-key and writing-audit files remain under
`data/synthetic/answer-key/` and are test/reviewer-only. Static mock seeds carry scope and sensitivity
metadata; F-002's run-bound mock credentials remain the only runtime access mechanism.
