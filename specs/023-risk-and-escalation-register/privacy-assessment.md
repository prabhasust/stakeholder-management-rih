# Privacy and automated-decision assessment (D12) — F-023

**Ready for review.** Drafted by the agent; the compliance owner decides (GTE-PRV-01). Spec governance flag "scores,
ranks, profiles or records opinion about a person": Yes, to be confirmed or ruled out here.

| ID | Question | Finding | Decision needed |
|---|---|---|---|
| P-01 | Does the rating score or profile a person? | **Inferred: no.** The rating is likelihood × consequence of a *risk*, set by a person's choice of two numbers; no automated decision; nothing is worked out about a stakeholder. Controls that keep it so: the word "rating", a band or a number is never shown beside a person, organisation or relationship (FR-022; TS-24, TS-25); person and organisation pages list risks with title, status and date only (CR-F023-03) | Compliance owner confirms "not profiling" (REG-004, To confirm) — OI-F023-04 |
| P-02 | Opinion about a person? | No opinion field is added. Description, actions and the clearing note are free text of class `sensitive`, work context; the clearing note is prompted as "why the escalation is cleared" and is masked whenever the risk's description is hidden from the user (TS-22) | Security lead: sandbox column security (OI-F023-10) |
| P-03 | New personal data | `escalatedBy`, `actedBy`, `flaggedBy`, `recipients`, contacts setting: hub users' ids, class `general-personal`, work role only (DC-02) | None |
| P-04 | Who sees it | users who may open the risk (F-006); contacts listed to the hub administrator only; the event is returned by no door (E-4) | None |
| P-05 | Leaves the organisation? | No. F-032 delivers to hub users only (Q1); P19 | None |
| P-06 | Retention | change history ≥ 7 years (F-006, F-008); history and event rows are business records with no deletion (RS-12, RS-21) | Compliance owner notes REG-007 (escalation history as evidence, To confirm) — OI-F023-04 |
| P-07 | AI | No AI runs in the hub or a mock. The coding agent writes pack text under WVR-002, logged and screened (FR-029) | E09 check before G3 of the plan's provision (spec governance flag), and of the text itself at G5, when it exists — OI-F023-06 |
