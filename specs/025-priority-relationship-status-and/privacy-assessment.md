# Privacy and automated-decision assessment (D12) — F-025

**Ready for review.** Drafted by the agent; the compliance owner decides (GTE-PRV-01). The spec's governance flag
"scores, ranks, profiles or records opinion about a person" is **Yes**: assessments record opinion about named people,
the priority order ranks them, and the heat map profiles organisations by their people's status. **Automated-decision
relevant** (DC-09: "priority score, sentiment, heat map"). REG-003 and REG-004 are possible rows; the compliance owner
decides applicability.

| ID | Question | Finding | Decision needed |
|---|---|---|---|
| P-01 | Is opinion about a person recorded? | **Yes.** Relationship status, sentiment, four scores and a free-text comment about a named stakeholder, by a relationship owner. Every field is class `opinion`, column-secured (F-005 schema), hidden from non-holders (F-006). The form shows the BRU-14 reminder (M-01). Append-only; history kept | Compliance owner notes the purpose (relationship management, work context) — OI-F025-01 |
| P-02 | Is a person scored or ranked? | **Yes, ranked; not shown as a score.** The hub works out a weighted average of four human-entered scores to order the priority list (FS-PRI-02). No number, grade or tier is shown (Q3); a position is shown to column-profile holders only. No decision about the person is made by the hub: the list is an aid to where an owner spends time; nothing is sent, no access or treatment changes | **Compliance owner decides Q3 and Q2** (G2 approval note: not delegated). Until then the restrictive interim stands: no score shown, opinion-derived views to holders only — OI-F025-01 |
| P-03 | Are the 1-to-5 values shown? | Yes, in four places only: the form, the latest assessment and history sections, the map's axes and sizes, the map's table (FR-020). They are what the owner typed, not a computed score. The spec review asked that D12 decide this point next to Q3 | Compliance owner confirms the four places — OI-F025-01 |
| P-04 | Is a person profiled? | The heat map counts people by status per organisation, to column-profile holders only. The needs-attention list flags by status (holders) or by days since contact (everyone who may open the stakeholder) | Compliance owner: REG-004 applicability (To confirm) — OI-F025-01 |
| P-05 | New personal data | None new: the assessment table exists (F-005). New settings hold no personal data | None |
| P-06 | Who sees it | holders of the column profile (F-006 placeholder: Engager, Relationship Owner, S&E Lead; A-06), only for stakeholders they may open; executives and approvers see "Hidden" | Compliance owner: the profile holders (F-006 Q3, FS O3) |
| P-07 | Leaves the organisation? | No. Nothing is sent; the Home row is inside the hub (P19) | None |
| P-08 | Retention and correction | Assessments are kept (append-only); change history ≥ 7 years (F-005, F-006, F-008). Correcting a wrong assessment about a named person on a privacy request (NFR-PRV-05) has **no path in F-025**; the feature that carries it is not named (spec P-02) | Product owner names the carrier (P-02); compliance owner notes REG-007 (history as evidence, To confirm) |
| P-09 | AI | No AI runs in the hub or a mock; the AI health score (FS-R2-09) is not built. The coding agent writes the pack's invented comments under WVR-002, logged in the writing audit and screened (FR-028) | E09 check: the plan's provision now (R-17, TS-34); the text at G5 — OI-F025-05 |
| P-10 | Signed privacy review before pilot | NFR-PRV-01 | F-036 (carried) |
