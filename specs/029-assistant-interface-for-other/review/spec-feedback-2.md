# spec gate feedback #2

Spec gate decision for F-029, pass 2 review, product owner (also security lead and compliance owner under WVR-001), 8 Dec 2026. **Not approved.** Fix the two blocking findings as decided below, apply the "worth fixing" items, then return to this gate.

## Blocking
- **B2, class of each source: a fixed list (product owner confirms).** Replace the "links or assigns a person" clause in FR-007 with one class per source type:
  - interaction, person, link and relationship assignment: `general-personal`;
  - assessment: `opinion`;
  - issue, position, position version and risk: at least `sensitive`;
  - organisation, commitment and document: their own sensitivity level;
  - **any type not listed: `restricted`.**

  A responsible-person field that is not sent does not count. Names that are sent are caught by the name check. Update SF1's B-cases, FR-017, Story 2 scenario 10 and SC-002 to match.
- **B7, the name check must not reveal hidden people, and runs as the user (P6, FS-ACC-04, NFR-RF-01).**
  - **Question and reply are both checked only against the people the asking user may open**, read as that user.
  - No wider read and no service-identity read for this check. Every source sent comes from records the user may open, so a hidden person's name cannot be in them.
  - Add a scenario: for a user who may not open a person, a question naming that person and a question naming an invented person give identical replies.
  - Replace "where the hub cannot tell whether words are a person's name, it treats them as one" with a testable rule: match a person's full name and recorded alternative names, ignoring case. State anything beyond that as a limit under OI-08.
  - Update Q7, Story 2 scenarios 8 and 11, and the SYS-006 row in Integration touchpoints ("Read as the user", with no wider read).

## Worth fixing
All of the pass 2 "worth fixing" items are accepted; apply them in this round.

## Tests (WVR-E2E-01)
Planning only; no test suites.
