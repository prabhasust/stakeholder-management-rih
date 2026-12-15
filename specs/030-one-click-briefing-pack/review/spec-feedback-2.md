# spec gate feedback #2

Spec gate decision for F-030, spec review pass 2, product owner (also security lead and compliance owner under WVR-001), 8 Dec 2026. **Not approved.** Fix the two blocking findings as decided below, apply every "worth fixing" item, then return to this gate.

## Blocking
- **N1, the AI log can reveal restricted records: option (a), the most restrictive.**
  - An AI line is shown, and its log entry written, only when every source it cites is no more restricted than the log's target, in scope and in sensitivity level.
  - Otherwise the line is left out, as a source that fails FR-010 is, and no log entry holds that source's identifier.
  - Decision B4 stands: the target is the subject.
  - Update FR-012, RN-5 and G2 pack section 3 row 5 to say so.
  - Add a scenario: a General person whose summary would cite a Sensitive interaction. The line is left out, and a colleague cleared only to General finds no trace of that interaction in the AI log.
- **N2, Relationship history without AI: lines from records.** When no AI line is shown (Executive or Approver, AI off or set to Off, assistant down, or every line left out by N1), the section shows "From records" lines built from the same interactions the reader may open in the time frame:
  - first and latest contact;
  - count by interaction type.

  Counts are taken after access filtering, so no number hints at a hidden interaction. "None recorded" appears only when the reader may open no interaction in the time frame. Add a scenario for each cause and an expected result in the answer key (FR-027).

## Worth fixing: all accepted
- **Story 2:** remove "and their organisations" from the narrative; the FR-006 meeting column stays as it is.
- **FR-018 and FR-020:**
  - The hub's service, not the browser, decides that a pack is Reviewed and that every AI line in the file was confirmed, and prints the reviewer and the date.
  - Say that AI wording comes from the browser only as the confirmed text of lines the service produced.
  - Add a direct-call scenario: exporting an unreviewed pack is refused.
- **FS-BRF-06:** mark the coverage row Partial. Executives and Approvers hold the export right but cannot export (B1(b) with Q2), as RN-4 says. Do not add a records-only export option in this feature; list it as an open item for a later decision.

## Assumed defaults: confirmed
- **Q7:** saving stays dropped.
- **Q8:** organisation and issue packs use direct links only. State in the spec that an organisation pack will be nearly empty, because no field links an artefact to an organisation.
- **Q9:** a record with no responsible person is not an Engager's "own". State in the spec that an Engager's exportable pack will usually be thin.
- **Q10:** no AI lines for Executive or Approver. They get the "From records" history from N2.
- **A-11** (the FR-006 table) and **A-07** (the status point for column-profile holders): confirmed as written.

## Tests (WVR-E2E-01)
Planning only; no test suites.
