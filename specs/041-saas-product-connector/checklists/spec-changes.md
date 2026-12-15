# Spec changes after G2 — F-041 SaaS Product Connector

G2 was approved on 2026-12-05 against `spec.md` SHA-256 `f7b43612dfbd…` (`governance/approvals/041-saas-product-connector/G2.yaml`). Its notes ask the plan stage to apply three conditions as its first step. Every change to `spec.md` made after that approval is listed here. Nothing here is the agent's own decision: each row applies a G2 condition. Approving G3 re-approves the changed spec.

| # | G2 condition | Where in `spec.md` | Change | Loosens anything? |
|---|---|---|---|---|
| SCH-01 | (1) The mock records every field of every call it receives, including refused calls (SIM-MCK-10) | FR-019 | "record every field it receives" becomes "record every field of every call it receives, including calls it refuses, in a received-fields record tests can read" | No (adds an obligation) |
| SCH-02 | (1) as above | User Story 4 scenario 3 | Adds: "for every call it receives, including a call it refuses, the mock records every field of the call in its received-fields record"; adds SIM-MCK-10 to the sources | No |
| SCH-03 | (1) Story 1 scenarios 4 and 5 read "appears in the mock's received-fields record" | User Story 1 scenarios 4 and 5 | "reach the mock" / "arrives at the mock" become "appear(s) in the mock's received-fields record"; scenario 5 adds SIM-MCK-10 | No: the check now covers refused calls too |
| SCH-04 | (1) SC-002 reads the same | SC-002 | Same wording change; adds SIM-MCK-10 | No |
| SCH-05 | (2) "the reviewer decides" becomes "the approver confirms" | Assumptions A-06 (text) and "Assumptions and proposals" table row A-06 | States that the approver confirms A-06 as written (G2 record, 2026-12-05); table status "Assumption (confirmed at G2)", due "G2 (confirmed)" | No |
| SCH-06 | (3) Sources table to the latest review pass and hash | "Sources used" | `reviews/spec-review.md` row now "Pass 3 (latest)" `3e38c7999e0f`; G2 approval record added | No |
| SCH-07 | Follows from G2 | Header "Status" | "Draft, for review at G2" becomes "Approved at G2 … changed at the plan stage only to apply the three G2 conditions … re-approved at G3" | No |

Condition (2) also names `governance/packs/041-saas-product-connector/G2-pack.md` §5 and `review/impact.md`; both are changed the same way (not `spec.md`, listed for completeness). Condition (3) also names G2 pack §4, which now records review pass 3 and its hash.

No other change was made to `spec.md` at this stage.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/approvals/041-saas-product-connector/G2.yaml` | 2026-12-05 | see the G3 pack |
| `specs/041-saas-product-connector/spec.md` | G2-approved | `f7b43612dfbd` |
| `specs/041-saas-product-connector/reviews/spec-review.md` | Pass 3 | `3e38c7999e0f` |
