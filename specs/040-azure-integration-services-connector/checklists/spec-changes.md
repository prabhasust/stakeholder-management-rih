# Changes to `spec.md` made at the plan gate (F-040)

**Needs input**: the product owner re-approves the spec at G2. Base: the G2-approved spec `a152ad182385`. Source of every change: `review/plan-feedback-1.md` (8 December 2026).

| # | Where | Change | Why |
|---|---|---|---|
| 1 | Status line; new "Plan-gate answers" paragraph; Clarifications Q1, Q3, Q6 | Records OI-04 (`general` only), OI-05 (option (c)) and the new count | Compliance answers |
| 2 | FR-009; edge case; Story 4 scenarios 7 and 8; Actors, Data and classification, Governance flags | The record rule is now "outside every ring-fenced scope", General or Sensitive (was Network). The connector also refuses such a publish or workflow call | OI-05 (c) |
| 3 | FR-023 | The generator adds hub-wide synthetic records with submit, decide and escalation events; SYN §9 volumes unchanged | OI-05 (c) leaves no eligible commitment or position |
| 4 | FR-025; SC-006; coverage rows for SYN §8.3 and SYN-CHK-08 | Exactly 18 messages (was 95 to 105), at least one of each event kind, plus the 2 fixtures. This departs from the pilot volume of 100 that SYN §8.3 marks [Proposed] | What the added records give |
| 5 | FR-024; Story 4 scenario 17; P-01 | Pack version is the next free minor at merge (was the minor above the base at plan start) | DEC-F040-01 |
| 6 | FR-004; Story 2 scenario 1; Story 5 scenario 3; SC-002 | While no class is approved, a malformed message is reported and given back, not moved; the service holds it aside as "too many deliveries" | B3; FR-007 unchanged in behaviour |
| 7 | Story 5 scenario 2 | In a sandbox with duplicate detection on, no second copy exists to report | B5 |
| 8 | FR-007; OI-04, OI-05 rows; Story 1 independent test; SC-001; coverage and touchpoint notes; Sources | Wording of the open items replaced by the answers; no change of behaviour | Answers recorded |
