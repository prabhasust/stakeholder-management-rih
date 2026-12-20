Ready for review

# G2 pack — F-035 Activity feed and light social features — prepared by agent for human review

This pack is addressed to the product owner. Under waiver WVR-001 the product owner also acts as security lead and architect. Q4 and Q5 also need the compliance owner's view.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/035-activity-feed-and-light/spec.md` | `eb18ffd30520eaab399869a6d22668cbfe057d832ac9fe6aa8dd9bc6175db285` |
| `specs/035-activity-feed-and-light/checklists/requirements.md` | `9ebeb25e3a3f9e8599eddb47e1508ccb3e585b329f7da8bcd738008a3d0747b3` |
| `specs/035-activity-feed-and-light/clarifications-pending.md` | `4056cbb93daec3b81f0b8465f2e07f670aff3be3392e333e8cb831638217479e` |
| `.specify/feature.json` | `7740d2d41e544a487b0822bddd400b250ea54f9055e50fab4960a2d1560c5d75` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- FS 6.20 (FS-SOC-01 to 06) and screen S21. It adds an activity feed of the last 30 days of changes to the stakeholders, issues and commitments a user follows or owns, plus mentions sent to them. The feed has filters for Followed, Owned and Mentioned, and an "Activity" tab on each record page. The spec has 7 stories, 32 FRs, 3 NFRs and 10 SCs.
- A user can follow and stop following a person, organisation or issue. Following grants no access. A follow of a record the user may not open is refused as if the record did not exist.
- A mention names 1 to 10 colleagues and carries no free text. The notice reaches a colleague's feed within 5 minutes, and only if they may open the record. Otherwise the author is told it cannot be sent. Nothing goes by Teams or mail; that is F-032.
- "Noted" is recorded against the user, record and item. Only the author sees who noted it. "Noted" and "Follow" are the only acknowledgements: no reactions, emoji, comments or replies.
- No surface shows an opinion field or a sensitive field's text, to anyone. Every item carries the sensitivity badge, and nothing can be shared, embedded or posted outside the hub (IT-127). The pack generator and answer key are extended with every case in FR-029, because the pack has no follows, mentions or marks today (SYN 12.2 has no FS-SOC row).

## 3. Trace coverage

**Observed**: every baseline id cited in `spec.md` has a row in its Scope coverage table, and each covered row names a requirement and a scenario.

| Status | IDs |
|---|---|
| Covered | FS-SOC-01 to 06; FS 6.20; FS 9.4 S21; FS 9.3, 9.5 to 9.8; FS 2.2; FS 5.2, FS-DM-08, FS-DM-09; FS-INT-06, BRU-02, BRU-03; FS section 4, FS-ACC-03, 04, 05, 08; D12, D20, BRU-12; BI-04, BI-15, BI-17, BI-19; design reference §1.2, §1.3, §1.5, §2; F-051 first spec FR-008, 010, 011, 013, 020 (moved to F-035); NFR-UX-01, 03 to 07, 09, 10; NFR-PRV-04, 06; NFR-INT-09 to 11, 13; NFR-RF-01; NFR-SEC-D07, D08; SIM 3.2; SIM-CON-08; SIM-MCK-05, 15, 16; SIM-DAT-01 to 06, 10; IT-30, 34, 109, 115, 121, 127; SYN 12.2, 9.1, 9.6; SYN-PRN-07; SYN-KEY-01, 04, 06; SYN-SEED-01 to 04; SYN-CHK-02, 08, 11, 15, 16; SYN-TIM-01; SYN-SAF-01, 06, 09; SYN-GEN-03, 06; DC-01, 05, 08, 11, 14; constitution P10 |
| Covered in part | FS-COM-01, FS-COM-03, FS-POS-01, FS-REG-01, FS-REG-06 (the change kinds only); F-051 first spec FR-009 (mentions list only); NFR-PERF-02, NFR-PERF-08 (load test: F-036) |
| Deferred to plan | DC-02, DC-10 (classify each new field; add the new tables to the NFR-PRV-05 procedure) |
| Out of scope | FS 6.17, FS-NOT-01 to 07 (F-032); FS-DQ-05 (F-031); F-051 first spec FR-012, FR-014 and its Q3, Q4 (Q1); NFR-PERF-01, NFR-PRV-01 (F-036) |
| Noted | O16 (client confirmation of FS 6.20 by G7; A-04) |

## 4. Review results

- **Observed**: the requirements checklist has 16 of 16 items ticked after two iterations. The iteration 1 findings and fixes are in its Notes.
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 19 lines tagged "assumed - pending review". `clarifications-pending.md` ends `assumed=5 open=0`.
- **Not run**: no independent E-review. `check_traceability.py` offers only the tasks, implement and converge stages, so it does not apply at specify.

## 5. Assumptions and open questions

**Defaults applied, pending your decision** (each is in `clarifications-pending.md`, with its options):

| Question | Default applied | Why | What changes if you pick another option |
|---|---|---|---|
| Q1 Which parts of the feed family moved from F-051? | A: only what FS-SOC and S21 need: feed card, "Noted" and "Follow" only, system entry, no hidden fields, internal only, trust strip, mention picker. No composer, threaded notes, previews, captured-item label or conversation list. Home "Recent changes" row left empty | F-035's brief names only FS 6.20 and S21. `moved-out.md` says the roadmap brief has not been updated | B: also fill the Home row (one surface, one scenario). C: the whole family, with stored free-text notes; needs the brief changed and likely a split |
| Q2 What does a mention carry? | A: no free text. The hub writes "<author> mentioned you on <record name>" | Stores nothing written about people; keeps opinion out by design | B: a short message, which needs a data class, a column-security decision and screened pack text. C: depends on the composer (Q1 C) |
| Q3 How is a mention delivered, with F-032 not built? | A: inside the hub only, in the colleague's feed under "Mentioned" within 5 minutes. No Teams or mail | Meets "notified" with nothing leaving the hub. Teams and mail belong to F-032 | B: Teams through CON-04 now (a new touchpoint, a D11 update and a mock seed). C: no notice, leaving FS-SOC-03 partly uncovered |
| Q4 Which changes, and how are fields treated? | A: the change kinds of FR-003 only. `general` fields shown; a `sensitive` field is named but its text is not shown; `opinion` fields are never named or shown, to anyone | The most restrictive reading of FS-SOC-05, and the simplest to test | B: show sensitive text such as a summary to users who may open the record. C: every field change with old and new values |
| Q5 Who sees noted marks? | A: the author sees who noted it and when; others see only their own mark | The least exposure of staff reading behaviour that meets FS-SOC-04 | B: everyone who may open the record sees the marks. C: the author sees a count only |

**Proposals, not decided by anyone yet** (each fills a gap that no source settles; approving G2 accepts them):

| Proposal | Where |
|---|---|
| Feed window of 30 days; empty-state words; "Activity feed" under My work | FR-001, Story 1 sc. 3, 5, 8 (P-01) |
| Up to 10 colleagues per mention; no self-mention; the "cannot be sent" message gives no reason | FR-015, FR-016 (P-01, P-03) |
| Any role that may open a record may follow, mention and mark noted on it, with no update right | Actors and access (P-02) |
| A follow is kept, but gives nothing, while access is lost | FR-013 (P-03) |
| A user's own change reads "You" with no "Noted"; a noted mark can be taken away | FR-007, FR-019 |
| The badge shows the higher level when an item names two records | FR-011 |
| Drafts are not in the feed, even for their owner | FR-009 |
| Follows, mentions and marks take their record's scope and sensitivity; class general-personal | FR-031, Data and classification |
| Performance measured in the simulated pipeline | NFR-001 |

**Assumptions** A-01 to A-06 are in `spec.md`. Check in particular:
- **A-02**: FS 6.20 says "no new place where data is stored". This spec reads that as "held in the record store (SYS-006)". The new tables are a schema change and need an ADR, a G3 change request and a classification of each new field (DC-02) at plan.
- **A-03**: the issue page is F-022's and is not merged. Until it is, issues are followed from their feed items.
- **A-05**: no feed surface shows hidden fields, even to column-profile holders.

**Proposal for the product owner**:
- **P-04**: update F-035's `features.yml` brief to name the feed-family parts it takes, as `specs/051-design-system-families-for/review/moved-out.md` asks. Also name the feature that will carry the composer and threaded notes. Owner: product owner; due at G2.

**Glossary**: activity feed, feed item, follow, mention, noted mark, system entry and colleague are proposed for the glossary. The glossary owner decides.

**Assessments triggered before G3:**
- ring-fencing and residency (D14), for the feed page, the "Activity" tab, the "Following" list, the picker's messages, the mention notices and "Noted by";
- CON-08 and records mock specification updates (D11);
- an E09 check of agent-written generator configuration (WVR-002);
- the cost model (D13): zero, with the reason.

No privacy and automated-decision assessment (D12) is triggered: nothing is scored, ranked or recorded as opinion. The feature does record what staff follow, mention and read. The compliance owner may want that in the NFR-PRV-01 review.

**Regulatory rows for the compliance owner**: REG-001, REG-002 and REG-003.

## 6. Changes since last approval

None. This is the first G2 pack for F-035.

## 7. Agent self-check

- **Gate check (Observed)**: G0 and G1 were checked with `check_gate.py --gate G0 --gate G1` before the core step (the mandatory `before_specify` hook, govgates check). It printed "GATE CHECK PASSED", with the single-approver waiver WVR-001 noted. The baseline hashes were checked with `--baseline`: passed.
- **Feature folder created by hand**: the Spec Kit script `create-new-feature.sh --number 35 --short-name activity-feed-and-light` needed approval in this session and was not run. Its steps were done by hand with the same result: the folder `specs/035-activity-feed-and-light/`, the spec from the template, and `.specify/feature.json`. No branch was created; the run is on `sdd/F-035`.
- **Self-check applied**: the specify list of `prompts/author-self-check.md` was applied. Its fixes are in the checklist Notes. Every cited SIM and SYN id was confirmed to exist in the baseline.
- **No agent context file updated**: no Spec Kit step asked for one, and none was edited.
- No human-owned file was edited. There was no stop event. **INJECTION-SUSPECT**: none.

## 8. Recommendation

**Agent's recommendation, not a decision**: approve G2 if the defaults for Q1 to Q5 and the Proposals in section 5 are acceptable. Q1 (scope) and Q4 (what the feed shows) have the most effect. An independent spec review (E-review) is optional; this feature records staff activity but does not score people.

Waiting for human decision on G2.
