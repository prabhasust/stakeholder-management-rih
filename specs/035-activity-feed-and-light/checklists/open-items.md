# Open items — F-035 plan

**Ready for review.** Each item has options and a recommendation. None is marked as satisfied.

| ID | Item | Options | Recommendation | Owner | By |
|---|---|---|---|---|---|
| DEC-F035-01 | Approve CR-F035-01 (F-005: four tables, RS-25, RS-26) and CR-F035-02 (F-006: party-only rule, rights, surfaces, probe) | (a) approve; (b) approve with the party-only rule limited to the new tables; (c) reject | (a) | architect (F-005); product owner as F-006 owner; security lead | G3 |
| DEC-F035-02 | Approve CR-F035-03 (activity entries written by F-014, F-016, F-018, F-021 doors) | (a) approve; (b) reject — the feed then lists only commitment history and overdue | (a) | product owner | G3 |
| DEC-F035-03 | Approve CR-F035-04 (record pages: registered tabs and header actions) and CR-F035-05 (navigation item; notice paragraph) | (a) approve; (b) F-035 edits each page directly (no registry) | (a) | architect; product owner | G3 |
| DEC-F035-04 | Approve CR-F035-06 (design reference: feed card, system entry, noted toggle, colleague picker) | (a) accept as written; (b) change and accept | (a), before G4 (OI-F035-03) | product owner | before G4 |
| DEC-F035-05 | The `activity` table (a fourth table in SYS-006 under FS 6.20, beyond G2 note 3's three) and its writer | (a) table written as the user in the change set (ADR-F035-02 option 1); (b) table written by a listed create-only service identity (option 2); (c) no table — the feed shows commitment history and overdue only | (a); (b) if the security lead requires a writer users cannot imitate | product owner; security lead | G3 |
| DEC-F035-06 | Limits (**Proposal**): window as Canberra calendar days (G2 note 2); ≤ 500 followed and ≤ 500 owned records per feed (`complete: false` beyond); page size default 20 (max 100); picker search 2 to 100 characters, ≤ 20 results; "Noted by" ≤ 50 names | (a) as proposed; (b) other numbers | (a) | product owner | G3 |
| DEC-F035-07 | Wording: `activity-screens-ui.md` UI-04, UI-07, UI-08 | (a) as proposed; (b) edit | (a) | product owner | G3 |
| DEC-F035-08 | Pack version: next free minor at this feature's rebase (2.18.0 now); every seed re-derived; earlier items unchanged | (a) as proposed | (a) | synthetic-data owner | G3 |
| DEC-F035-09 | A new confirmed interaction gives an entry on each linked person **and** each person's current organisation (R-03) | (a) persons and their organisations; (b) persons only | (a) | product owner | G3 |
| DEC-F035-10 | Speed: NFR-001 keeps its budget; quick checks only here; the 95% measure in the end-to-end pass | waiver WVR-PERF-01 | applied | product owner | **Decided** (waiver approved 9 Dec 2026) |
| OI-F035-01 | D12 (G2 note 1): staff-behaviour records; Q5 (author sees names and dates); notice words | confirm; or restrict further (author sees a count only, or nothing) | confirm; **restrictive interim stands** until decided | compliance owner | before G7 |
| OI-F035-02 | Sandbox: tables created; party-only row security; append-only on `srih_activities`, `srih_mentions` | — | a person, at the first sandbox run | architect; security lead | first sandbox run |
| OI-F035-03 | CR-F035-06 patterns accepted into `design/design-system.md` | — | accept before tasks are approved | product owner | before G4 |
| OI-F035-04 | DC-10: the four tables in the NFR-PRV-05 procedure; retention of a leaver's follows and marks | keep as the record; remove after leaving | name the carrier and decide | compliance owner | before G7 |
| OI-F035-05 | E09: agent-written pack plan text logged in the writing audit and screened | — | provision checked at G3 (R-18, TS-28); text at G5 | reviewer | G3, G5 |
| OI-F035-06 | D14 confirmation that the seven surfaces meet FS-ACC-03 to 05 | — | interim as F-025's; not recorded as confirmed | compliance owner; security lead | before G7 |
| OI-F035-07 | Handed over: F-022 calls `activityWriteOf` from its issue doors and shows the "Activity" tab and "Follow" on its issue page; F-031 and F-032 build feed text with `feed-words.ts` | — | add to those features' plans | product owner | their G3 |
| OI-F035-08 | Spec text at the next edit: Story 4 sc. 3 "who may still open the record" (G2 note 4); the FR-004 repeat (G2 note 5) | — | apply at the next spec edit; the plan already follows them | product owner | next spec edit |
| OI-F035-09 | Proposed glossary terms: activity feed, activity entry, feed item, follow, mention, noted mark, system entry, colleague | — | G7 batch | glossary owner | G7 |
| OI-F035-11 | R-03: an interaction with many links needs more than 60 writes, so its entries go in a second change set; if that set fails, the interaction is saved without its entries (entry and change are then not all or nothing) | (a) accept, and log the missing entries for support; (b) limit entries to persons only (DEC-F035-09 b) so one set always fits; (c) retry the second set with the same ids | (c), with (a) as the fallback | architect | G3 |
| OI-F035-10 | P-04 (spec): roadmap brief of F-035 names the feed-family parts it takes; the feature for the composer and threaded notes | — | product owner updates `features.yml` | product owner | open |
