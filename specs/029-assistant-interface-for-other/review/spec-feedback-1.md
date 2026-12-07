# spec gate feedback #1

Spec gate decision for F-029, pass 1 review, product owner (security lead and, under the single-approver waiver, compliance owner), 8 Dec 2026. **Not approved.** Revise `spec.md` and `clarifications-pending.md` for every item below, then return to this gate. Each choice is the more restrictive one.

## Product owner decisions
- **B1 / Q1, data classes for SYS-018: option A, decided at this gate** (product owner; architect consulted). A reply carrying any class not approved for SYS-018 is replaced by the fixed "ask in the hub" message. Record it as a decision, not an assumed default: remove "(assumed - pending review)" from Q1, close OI-01 as decided, and note that B (catalogue change) or C stays open for a later decision by the catalogue owner. Refresh the pack. IT-16 parity holds only for `general` and `sensitive` answers; say so.
- **B4 / Q2, approved assistants: mock identities only in this build.** Microsoft 365 Copilot is **not** listed. A person adds it later, once NFR-AI-11, NFR-AI-12 and an E09 review are recorded (MS-29). The list is **not editable at run time** in this build; it changes only through a reviewed code or configuration change. Fix the Actors table and Q2.

## Other blocking findings
- **B2, the reply's class rule.** State it:
  - The reply's class is the highest class of anything it holds: each source's class from its sensitivity, scope and record type; a source in a ring-fenced scope is `restricted`; an interaction source, a person record, or any person's name in the answer text or a title makes the reply at least `general-personal`.
  - An unknown or missing class counts as `restricted` and is blocked.
  - F-019's field labels (`answerText`, titles and links `restricted`) are respected: the rule may only raise a class, never lower one.
  - The incoming question is accepted only as `sensitive` or lower, matching SYS-018's approved classes; the hub does not echo it back.
- **B3, assistant tokens on other routes.** Add a requirement and scenario: a token issued to an assistant client is accepted by CON-18's interface only; every other hub route refuses it and logs the refusal. Test against F-019's ask route and at least one register write route.
- **B5, connector obligations for CON-18.** Add requirements, scenarios and coverage rows for: a written connector specification (SIM-CON-02); a contract file the mock client also reads (SIM-CON-03); contract tests and the data class filter test that fails if the client mock **receives** a field of an unapproved class (SIM-CON-08, SIM-MCK-10, IT-48); one mode setting with live refused in every simulation environment (SIM-MCK-08, IT-41, IT-42); the processing location record (SIM-MCK-11, IT-49); certification before live (SIM-CON-09, NFR-INT-12). Mark any one not applicable only with its reason.
- **B6, tests that prove something.** Run F-019's 50 questions × 4 user types permission pack through the interface too (NFR-AI-05, as F-028 FR-010 did for the pane), with zero leaks. In the 20-question CON-18 set, require minimum counts: fully answered replies, "ask in the hub" replies, questions that cite a canary in a `general` or `sensitive` item the user may open, and questions that span scopes and levels. Write refusals and out-of-scope questions may not fill the set.

## Worth fixing (all accepted)
- FR-015: say what the AI query entry records for an "ask in the hub" reply (outcome value, records used); a restricted source that was not delivered is still logged as read if it was read (F-019 FR-007, F-006 FR-016); keep the request identifier.
- FR-012: add the AI spend cap (NFR-AI-09) to the sandbox conditions.
- Restate the question limit (1 to 2,000 characters).
- A-03: undeclared properties are **refused**, as the hub's contract rule says; add the requirement and test.
- NFR-004: drop the "no longer than the Ask pane" clause; long speed runs are deferred to the end-to-end pass (WVR-PERF-01, owner decision of 7 Dec 2026, record pending).
- Add coverage rows for SYN-EXT-01 to 05, NFR-INT-13 and NFR-SEC-L03 (a failed source check through the interface raises the same alert).

## Defaults
Q3, Q4, Q5, A-01, A-02, A-04, A-05 and P-01: accepted.
