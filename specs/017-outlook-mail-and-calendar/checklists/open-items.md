# Open items at G3 — F-017

**Needs input.** `checklists/requirements.md` has 16 of 16 items ticked (**Observed**). Plan feedback 2 (2026-12-05, coordinator agent for the product owner under the delegation of 5 December 2026) decided the items in the first table; they are recorded here so the approver sees what was decided and what still needs a person. The second table lists what is still open. Each open item has options and a recommendation (the agent's, not a decision).

## Decided at plan feedback 2

| ID | Item | Decision | Owner | What still needs a person |
|---|---|---|---|---|
| OI-F017-01 | G2 note item 1: a heading in `spec.md` between the feedback 3 session and the Q1 to Q8 bullets | Added; G3 re-approves the spec (decision 8) | Product owner | Re-approve the spec with G3 |
| OI-F017-02 | F-043's item S1 ("settled before F-017 reaches G3"); Q3 leaves F-043 Story 3 scenario 3 without input | Stays with the catalogue owner as part of OI-09 (decision 9) | Catalogue owner | OI-09, before F-018's spec gate |
| DEC-F017-13 | Which "engagers" are halved for calendar opt-in | The 20 seeded users with `personaKey` `engager`, 10 opted in and 10 not (decision 10) | Product owner | None |
| DEC-F017-19 | Attachment ceiling | `readAttachment` refuses content above a ceiling, `bad_data` `attachment_too_large`, nothing returned; tested by T-ATT-03 (decision 6). Value **Proposal** 4,194,304 bytes (CON-05's document ceiling; no approved source gives one) | Architect | Confirm or change the value before G5 |
| DEC-F017-20 | Delta token unknown at Outlook (410) | Nothing passed on; the caller re-reads the window; tested by T-CHG-03 (decision 11) | Security lead | Accept residual C-03 before G5 |
| DEC-F017-21 | Deletions and the privacy skip | A `removed` change bypasses the skip with `eventRef` and `changeType` only; every other missing or unknown marking is skipped (decision 2) | Security lead | Confirm before G5 |
| DEC-F017-22 | `takeNotification` with several subscriptions in one body | Per-subscription `lookup`; each entry checked on its own; refused entries counted (decision 1) | Architect | None |
| P5 parse | Contract files not parsed | The first task of the tasks stage (T-CTR-00) parses all four files and fixes any error first (decision 3) | Tech lead | None at G3 |

## Still open

| ID | Item | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| OI-F017-03 | No on-behalf-of exchange exists (F-004), so no Microsoft connector can run in sandbox mode | (a) add it to F-004 or a small new feature at replanning; (b) a person supplies a delegated token by hand for sandbox runs | (a) | F-004 owner; security lead | Before the first sandbox run |
| DEC-F017-11 | [Confirm] vendor facts | a person checks them before the first sandbox run | — | Architect | Before sandbox |
| P5 lint | Spectral not installed; contracts unlinted (parse is covered by T-CTR-00) | (a) install (human-owned tooling) and lint; (b) accept the gap until G5 | (a) | Tech lead | By G5 |
| OI-01, OI-03, OI-04, OI-05, OI-07, OI-08, OI-09 | Spec open items (unchanged) | as spec | as spec | as spec | as spec |
