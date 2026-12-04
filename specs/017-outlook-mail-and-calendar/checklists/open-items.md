# Open items at G3 — F-017

**Needs input.** `checklists/requirements.md` has 16 of 16 items ticked (**Observed**). The items below are decisions for people that the plan does not mark as satisfied. Each has options and a recommendation (the agent's, not a decision).

| ID | Item | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| OI-F017-01 | G2 note item 1: a heading in `spec.md` between the feedback 3 session and the Q1 to Q8 bullets | (a) add it now and re-approve the spec at G3 (the F-005/F-007 precedent); (b) drop the request | (a): a text-only change, re-approved with this gate | Product owner | G3 |
| OI-F017-02 | F-043's item S1 says it "must be settled before F-017 reaches G3". Q3 settles F-017's own targets; F-043 Story 3 scenario 3 loses its input (OI-09) | (a) the catalogue owner records acceptance of that loss now, leaving OI-09's choice for before F-018's spec gate; (b) hold G3 until OI-09 is decided | (a): F-017 builds to Q3 either way | Catalogue owner | This gate |
| OI-F017-03 | No on-behalf-of exchange exists (F-004), so no Microsoft connector can run in sandbox mode | (a) add it to F-004 or a small new feature at replanning; (b) a person supplies a delegated token by hand for sandbox runs | (a) | F-004 owner; security lead | Before the first sandbox run |
| DEC-F017-13 | Which "engagers" are halved for calendar opt-in | (a) the 20 seeded users with `personaKey` `engager` (10 / 10); (b) the 26 users holding the engager role; (c) the 8 cast engagers | (a): matches SIM §6.2's persona | Product owner | G3 |
| DEC-F017-19 | Attachment size ceiling | (a) none in F-017 (FR-004), F-018 decides storage; (b) a ceiling here, which changes FR-004 by change request | (a) | Architect | G3 |
| DEC-F017-20 | Delta token unknown at Outlook (410): residual risk C-03 | (a) accept: caller re-reads the window; (b) ask F-018 to also re-read a wider window | (a), confirmed in sandbox | Security lead | G3 |
| DEC-F017-11 | [Confirm] vendor facts | a person checks them before the first sandbox run | — | Architect | Before sandbox |
| P5 lint | Spectral not installed; contracts unlinted | (a) install (human-owned tooling) and lint; (b) accept the gap until G5 | (a) | Tech lead | By G5 |
| OI-01, OI-03, OI-04, OI-05, OI-07, OI-08, OI-09 | Spec open items (unchanged) | as spec | as spec | as spec | as spec |
