# Independent review: spec gate

Pass: 1

Blocking findings: 0

Gates before G2 (G0, G1): `check_gate.py --gate G1` passed and `--baseline` passed in this session. I relied on those records. Files reviewed: `spec.md`, `clarifications-pending.md`, `checklists/requirements.md`, the G2 pack. Review prompt E01 and `prompts/author-self-check.md` (specify list) were applied.

## Blocking
None.

## Worth fixing
- `spec.md` FR-026 item 2 and Assumption A-01: The spec asks for "at least 25 risks" with one in every one of the 25 cells (SIM 6.4: "Risks: 25, 3 escalated"). The records seed already holds 36 placeholder risks, which FR-026 forbids changing, all at likelihood 3 and consequence 3. The result is 36 or more risks, not 25, and cell (3,3) holds many. The spec does not say whether "25" means the new risks or the total. FS-ACC and SC-002 answer-key counts depend on this. Fix: add one sentence to FR-026 item 2 saying the 25 are in addition to the 36 placeholders (or how the two sets combine), and that the SIM 6.4 "25" is met by the new set.
- `spec.md` FR-026 items 2 to 8 vs "25 risks": the cases needed (3 escalated, 1 cleared, 1 escalated twice, closed, soft-deleted, archived, retired category, owner changed, one owned and one not-owned per seeded role, canary) will not all fit in 25 with one per cell. "At least" covers this, but the plan will need a count. Fix: state a minimum total, or say the extra cases may be additional risks.
- `spec.md` Story 3 sc. 2 and FR-010 ("Every other user MUST be refused, whatever their update rights") vs Story 4 sc. 6 and FR-009: SRIH Executive and SRIH Approver have no update right, and an owner must be a hub user who may open the risk (FR-007). The spec does not say whether an Executive can be named owner and so escalate. This is a testable edge. Fix: add an edge case or one line in FR-007 saying whether view-only roles can be owners (a decision for the person, or a stated default).
- `spec.md` Edge Cases / FR-013: an escalation re-saved by a retry (FR-005) and a second escalation to the other level both record events; the "exactly one event" wording in Story 3 sc. 8 covers only the simultaneous case. Fix: say in FR-013 that a retried save records one event and a level change records a new one (already implied by the Edge Case; make it a requirement).
- `spec.md` FR-001 vs Story 1 sc. 1: the scenario lists description and actions as saved fields while FR-001 allows them empty. Not wrong, but a test for "saved with all fields" and one for "saved with empty actions" are both needed. Fix: add an empty-actions scenario or note it in Story 1 sc. 5.
- `spec.md` FR-020: "escalated risks first" is a **Proposal** but also appears as the expected row order in Story 2 sc. 1, which the answer key will assert. Fine as labelled; the approver should know it fixes the order. Included in the table below.
- Glossary: risk, rating band, escalation, escalation event, escalation contacts are listed as proposed terms (not in the approved glossary). Correctly labelled; the glossary owner needs to add them before G3. No action in the spec.

## Assumed defaults for the approver

| Question | Default applied | Contradicts a source or weakens a control? |
|---|---|---|
| Q1 Delivery of the Teams and email notification is F-032, not F-023 | B | No. FS-RSK-03 is covered in part and passed to F-032 (FS 6.17 is in the F-032 brief in `features.yml`). Showcase step 8 is complete only when F-032 merges. |
| Q2 Contacts are a per-level list of hub users set by the administrator; the escalator gets a count, no names | A | No. It is the most restrictive option and matches FS-ACC-03, FS-ACC-04. |
| Q3 Rating is likelihood × consequence; the matrix gives bands; the client supplies bands | A | No. Matches FS-RSK-01 and the F-005 schema. |
| Q4 Statuses are Open and Closed; an escalated risk cannot be closed | A | No. Keeps FS 8.5 step 3. |
| Q5 No "next review date"; the fourth header fact is escalation | A | No. The design reference says the specification wins. |
| FR-020 order: escalated first | Proposal | No. |
| FR-011 who may clear: same users as who may escalate | Proposal | No. |

## Checked and found sound
- **Coverage (check 1):** every baseline id cited in the spec has a row in Scope coverage with a status, the covering requirement and scenario, and the carrying feature for out-of-scope parts. FS-RSK-01 to 04 are traced (FR-001 to FR-018). Spot-checked against `governance/baseline/functional-spec.md` lines 316 to 319 (FS-RSK rows), 529 to 534 (FS 8.5), 84 to 96 (FS 2.2 rights) and 176 (the risk table): the text the spec quotes matches. Nothing invented was found; inventions are labelled **Proposal**.
- **Numbers restated:** 1 to 5, 1 to 25, 25 cells, 5 minutes, 3 seconds, 5 seconds, 10-second delay, HTTP 429, 5% reconcile, 7 days, 3 escalated, four header facts: all appear in the requirement that depends on them.
- **Testable scenarios (check 2):** every story has an acceptance scenario with an observable outcome and an Independent Test; edge cases cover empty contacts, re-escalation, raised sensitivity, a missing matrix cell, mock faults, and links to unreadable records.
- **No technology choice (check 3):** the spec names catalogue ids and the project start command, but no framework, library or schema design. Where the data shape is open (A-03 to A-05) it is left to the plan.
- **Assumptions labelled and owned (check 4):** A-01 to A-06 and P-01 each have an owner and due gate. `clarifications-pending.md` ends `assumed=5 open=0`; `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 26 "assumed - pending review" lines, each from Q1 to Q5 (counted).
- **Scope (check 5):** FS-R2-02 (Release 2 alerts), the executive dashboard, notification delivery, admin screens and the issue page are placed in named features.
- **Actors, data classes, touchpoints (check 7):** the Actors table follows FS 2.2; the Data table gives a class per entity and flags the classes still to be set at plan (escalated to, who flagged, clearing note); SYS-006/CON-08 is named, and SYS-003, SYS-002 and SYS-008 are listed as not used.
- **Governance flags (checks 8 and 9):** all answered. The AI flag is Yes and names the E09 assessment for agent-written pack content (WVR-002); the privacy flag is Yes and names D12; ring-fencing is Yes and names D14. No flag decides whether a legal obligation applies (the regulatory rows are marked for the compliance owner). The spec sends nothing outside the organisation: escalation contacts are hub users and delivery is F-032. No customer CRM, media tool or external portal is introduced.
- **Baseline decisions:** all six are applied or marked not applicable.
- **Pack matches the files:** SHA-256 of `spec.md`, `checklists/requirements.md`, `clarifications-pending.md` and `.specify/feature.json` recomputed in this session; all four match the G2 pack's section 1. The pack's own statement that no independent review had run is now out of date; this file is that review.
- **Human-owned files:** `git status` at the start of the run showed only the new feature and pack folders; no human-owned file was changed by the run.
