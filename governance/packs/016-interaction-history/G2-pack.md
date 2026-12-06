Ready for review

# G2 pack — F-016 Interaction history — prepared by agent for human review

Addressed to the product owner (also security lead and architect under waiver WVR-001).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/016-interaction-history/spec.md` | `5e899892bce670730a75ca930dffe2db30ae3305f1383a8c24b6d8211fa0b400` |
| `specs/016-interaction-history/checklists/requirements.md` | `1ae946251f0ac7cfaf037691ff79e2ca221adc5293025397b3fd6106161a15ed` |
| `specs/016-interaction-history/clarifications-pending.md` | `5b691dd5f0d1789392ee58a3918a95a617ed5954e672977a4095a99991cec854` |
| `.specify/feature.json` | `9de0aee76046bb68c68224111194d0caf4dc784a25b457f018748ac42e926627` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- Interaction history (FS 6.3, FS-INT-01 to 06): log an interaction by hand, keep it a private Draft until its owner confirms it, and see every confirmed interaction on a person's or organisation's timeline. Organisations include their units. The spec has 11 stories, 35 FRs, 3 NFRs and 13 SCs.
- The shared timeline building block that F-013 handed over: "Upcoming and overdue" first, then "History", newest first. Each entry shows a type icon, date, subject, people and role chips, and a status pill. It sits in the record page's timeline slot, and later features add their own entry kinds without changing it.
- Filters: date, type, role (FS-DM-05), topic, person, owner and keyword, stated in words. Notes and stakeholder views are opinion fields: masked, and never shown in an entry, a filter or a log. "View source" opens the original email, event or document as the user, through CON-02, CON-03 or CON-05.
- Access: every surface is worked out only over records the user may open. Hidden people leave no count or gap. Restricted and opinion reads are logged and fail closed.
- The pack generator and answer key gain the 13 case groups of FR-031. Today's records seed has 171 interactions but only 44 links, so FR-030 gives every confirmed interaction its links. Earlier features' answer keys are regenerated and their tests must still pass.

## 3. Trace coverage

**Observed**: every baseline id cited in `spec.md` has a row in its Scope coverage table.

| Status | IDs |
|---|---|
| Covered | FS-INT-01, 04, 05; FS-REG-09 (timeline); FS-DM-01 to 04, 08; FS 2.2; FS 5.1, 5.2; FS 9.2, 9.3, 9.5 to 9.8; FS 12 (BR-09); D9, D12; FS-ADM-02, BRU-03, 09, 10; NFR-UX-01, 02, 04, 05, 06, 09, 10; NFR-SEC-D03, D06, D07; NFR-PRV-03, 04; NFR-CAP-03; NFR-RF-01; NFR-INT-09 to 11; SIM-CON-04, 08; SIM-MCK-05, 15, 16; SIM-DAT-01 to 03, 06, 08, 10; IT-30, 109, 115, 121; SYN-PRN-04, 07; SYN-TIM-01; SYN 5.2, 7.4, SYN-ORG-04; SYN-KEY-01, 02, 04, 06; SYN-SEED-01 to 04; SYN-CHK-02, 04, 08, 11, 15, 16; SYN-SAF-01, 06, 09, 10; SYN-GEN-03, 06; BI-01; constitution P3, P10, P11; DC-01, 05, 07, 08; F-013 handover |
| Covered in part | FS-INT-02 (reports: F-027); FS-INT-03 (records and forms: F-021 to F-023); FS-INT-06 (reports F-027, AI F-028); FS-DM-05, FS-ROL-01, 02, 04 (F-015 for other views); FS-DM-06; FS section 4, FS-ACC-01 to 05, 08 (F-006); FS 9.4 S4 to S7; BRU-14; NFR-PERF-02, 03, 10 (F-036); NFR-DAT-01, 06; SYN 8.4, 9.1, 9.3, 9.6, 12.2 (Pilot pack); design reference §1.2, §1.3, §3, §4 |
| Out of scope | FS-REG-07 (F-014); FS-ADM-01 (F-034); BRU-06 (F-028); NFR-PERF-01, 09 (F-036) |

## 4. Review results

- **Observed**: in the requirements checklist, 16 of 16 items are ticked.
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 20 lines marked "assumed - pending review" (the six Q1 to Q6 defaults, where they are applied). `clarifications-pending.md` ends `assumed=6 open=0`.
- **Not run**: no independent review (E-review) yet, and no traceability script.

## 5. Assumptions and open questions

**Assumed defaults (pending your review).** None of these is a person's decision.

| Question | Default applied | Why | If you pick another option |
|---|---|---|---|
| Q1: What goes into "Upcoming and overdue"? | A: any entry kind says which of its entries are upcoming or overdue. An interaction dated after now is upcoming and is never overdue. Overdue commitments come from F-021 | Stays within FS-INT-04 and the brief, and does not overlap F-021 | B: this feature also shows commitments. C: the user's upcoming calendar events, which needs CON-03, D12 and D14 |
| Q2: How is FS-INT-03 met? | A: three action places on the interaction page, filled by F-021, F-022 and F-023, each handed the interaction and its people with their roles | Does not build those features' records early | B: simple forms built here. C: left wholly to those features |
| Q3: Does the timeline show system entries? | A: the block shows them differently from person-written entries; this feature adds none | No new use of owner history (DEC-F014-13) | B: add "created" and "owner changed" entries, which widens D14 |
| Q4: Who may change a confirmed interaction? | A: users whose FS 2.2 update right covers it. It stays Confirmed and the rules still hold. Every change is audited, and it never goes back to Draft | Follows FS 2.2 and NFR-SEC-D06 | B: locked after confirmation. C: a change returns it to Draft |
| Q5: Which interactions make up an organisation's timeline? | A: interactions linked to people of the organisation and of any unit below it, over the hierarchy the user can see, each once | Same rule as F-014 A-06 | B: the organisation's own people only, with units added by choice |
| Q6: What does FS 2.2's "Owned stakeholders" update right cover for a Relationship Owner? | A: interactions linked to a stakeholder they own, plus interactions they own | Follows the FS 2.2 wording | B: only interactions they own |

**Assumptions** A-01 to A-07 are in `spec.md`. Check these in particular:
- **A-03**: topics on an interaction need a schema change. F-005's interaction schema has no topic field, so the plan raises an ADR and a change request against F-005.
- **A-05**: the text of F-013 Story 5 and FR-029 approved at G2 (spec `169a5981ac32`) is not in this checkout. The timeline requirements are rebuilt from FS 9.4 S7, FS-INT-04, design reference §1.3 and the F-013 review item. Please compare them with the approved text.
- **A-07**: not in this feature: the composer and "add a note" (F-051, F-035), tasks (no task record), sentiment (F-020, F-025) and capture (F-018).

**Proposals** are labelled inline in the spec (listed in its "Assumptions and proposals" table). One to check: FR-014 lets an SRIH Relationship Owner update the interactions they own, reading FS 2.2's "Owned stakeholders" right that way.

**Assessments triggered before G3:**
- ring-fencing and residency (D14) for the timelines, filters, interaction page, people search and "View source";
- privacy and automated-decision (D12) for notes, stakeholder views and the assembled history of a person;
- connector and mock specification updates (D11) for CON-08, CON-02, CON-03 and CON-05;
- field classification (D06) for topics;
- an E09 check on agent-written pack text under WVR-002;
- cost model (D13): zero, with the reason.

**Regulatory rows for the compliance owner**: REG-001, 002, 003, 004 and 007.

## 6. Changes since last approval

Spec review pass 1 (`specs/016-interaction-history/review/spec-feedback-1.md`) applied; impact in `specs/016-interaction-history/review/impact.md`. `reviews/spec-review.md` describes the earlier hash and needs a new pass.

- **Blocking, fixed**: A-06, Story 3 scenario 10, FR-014 and the BRU-10 row now match FS 2.2 and BRU-10. New FR-035 and Story 11 (S&E Lead soft delete, Data Steward archive; each audited and restorable by the same role; gone from every view but kept in the change history; a draft only by its owner; no hard delete), SC-013, and FR-031 item 14 with answer-key rows (FR-032).
- **Decided fixes**: Q6 added ("Owned stakeholders" read as interactions of stakeholders the Relationship Owner owns; default A, other option the narrower reading). Draft owner-only read and update sentence in FR-014, FR-019, FR-020 and Story 4 scenario 7. A future-dated draft shows in "Upcoming and overdue" for its owner only (FR-009, Story 8 scenario 3, FR-031 item 10). Story 8 checked: the pack already holds 3 overdue commitments (**Observed**, `sys-006.json`), so none was added. "Access probe", "canary sweep" and "one start command" are listed as proposed glossary terms.
- **No change**: A-05 (you compare the rebuilt F-013 timeline text at G2).
- **Proposal to check**: how a role finds an archived or soft-deleted interaction to restore (FR-035).

## 7. Agent self-check

- A1, A4 and A6 were followed. Gate check G0 and G1 passed; baseline hashes matched (`check_gate.py --baseline`). No human-owned file was edited. Files written: `.specify/feature.json`, `specs/016-interaction-history/spec.md`, `clarifications-pending.md`, `checklists/requirements.md` and this pack.
- The feature folder was made by hand, as the skill's step 3 describes, because running `create-new-feature.sh` needed approval. The branch stays `sdd/F-016`.
- The specify list in `prompts/author-self-check.md` was applied:
  - a coverage row for every cited id;
  - numbers restated (25 and 100 per page, 3 s and 5 s at 95%, 10-second delay, HTTP 429, 768 px, 5% reconciliation, 10, 40 and 150);
  - every FR has a scenario or an SC;
  - touchpoints named by `SYS-` and `CON-` ids;
  - the AI flag is Yes, with E09;
  - open questions carry defaults;
  - the manifest's decisions table is applied.
- Agent context update: none needed (`AGENTS.md` and `CLAUDE.md` are not ours to write).
- Stop events: none. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Confirm or change Q6 (Q1 to Q5 were accepted at review pass 1). Check A-03 and A-05 in particular: compare the timeline requirements with the F-013 Story 5 text you approved. Then approve G2. An independent spec review (E-review) before approval would match the earlier features.

Waiting for human decision on G2.
