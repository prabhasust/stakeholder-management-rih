Ready for review

# G2 pack — F-023 Risk and escalation register — prepared by agent for human review

Addressed to the product owner (also security lead and architect under waiver WVR-001).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/023-risk-and-escalation-register/spec.md` | `fccc837d652e11fd38dd5b179965d32be4d870222b0be687b2a0a1a2b8044798` |
| `specs/023-risk-and-escalation-register/checklists/requirements.md` | `5eaf9dc330f2385feaa4e8b0221fa6ea1b6de8e834125c6c49e544f436d6708f` |
| `specs/023-risk-and-escalation-register/clarifications-pending.md` | `bc2beeee54ac3ac317319a3d7f0def70ed8bbcf07786980ff157a5d2d1851af6` |
| `.specify/feature.json` | `587f2c9e5a114b5529529cbfbad15506888cc284260b7c5747ed87502ebe3f2e` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- The risk register of FS 6.8 (FS-RSK-01 to 04): record a risk with category, likelihood, consequence, owner and actions; the hub works out the rating (likelihood × consequence) and shows the band, and its green, amber or red colour level, from a configurable matrix. 7 stories, 31 FRs, 3 NFRs, 11 SCs.
- Register as a table and as a 5 × 5 matrix (with a keyboard table twin), filters including the role filter of FS-DM-05, and a risk page with four header facts.
- Escalation to ELT or Board by the risk owner or an S&E lead only; records who, when and level; cleared only with a note; an escalated risk cannot be closed; an escalated-risks list feeds the executive dashboard (F-027).
- Each escalation records one event naming only contacts who may open the risk, with no description or actions; delivery in Teams and email within 5 minutes is F-032 (Q1 default).
- The pack generator and answer key are extended with every risk case (FR-026): 25 matrix risks (one per cell) plus 16 named additional risks (3 escalated, the B7 "ready to escalate" risk, canary and the rest), on top of the 36 existing placeholders: 77 in all, by script on the Local pack.

## 3. Trace coverage

**Observed**: every baseline id cited in `spec.md` has a row in its Scope coverage table.

| Status | IDs |
|---|---|
| Covered | FS-RSK-01, FS-RSK-04; FS 6.8; FS 9.4 S11; FS 9.3, 9.5 to 9.7; FS 5.2; FS 2.2, FS-ACC-01 to 04, FS-ACC-08; FS-DM-01, 04, 05, 08; BRU-10; BI-01; design reference section 5; NFR-UX-01, 03, 04, 05, 06, 09, 10; NFR-SEC-D03, D07; NFR-DAT-06; NFR-RF-01; NFR-INT-09 to 11; SIM 3.2; SIM-CON-04, 08; SIM-MCK-05, 15, 16; SIM-DAT-01 to 03, 06, 08, 10; IT-30, IT-109, IT-115, IT-121; SYN 12.2 (FS-RSK), SYN 12.1 step 8, SYN 9.1, 9.4, 9.6, SYN 6.2 (B5, B7); SYN-PRN-04, 07; SYN-KEY-01, 04, 06; SYN-SEED-01 to 04; SYN-CHK-02, 04, 08, 11, 15, 16; SYN-SAF-01, 06, 09, 10; SYN-GEN-03, 06; SYN-TIM-01; constitution P10 |
| Covered in part | FS-RSK-02 (dashboard: F-027); FS-RSK-03 (delivery: F-032, Q1); FS 8.5; FS-NOT-04 and FS 6.17 mute rule (F-032); FS-ROL-01 (F-015); FS-REG-09 (F-014); FS-INT-03 (F-016); FS-ADM-01, 02, BRU-09 (F-034); FS 12 BR-15, BR-17; NFR-PERF-02, 03 (load test: F-036); NFR-DAT-01; NFR-DAT-10 (F-028); SIM 6.4; SIM section 8 step 8, IT-14 (F-032, F-027, F-036) |
| Out of scope | FS-R2-02 (Release 2); FS-POS-02 (F-022); FS-SOC-03 (F-035); FS-RPT-01 (F-027); NFR-PERF-01 (F-036); NFR-DAT-09 (F-031); SYN 9.2 (Pilot pack) |

## 4. Review results

- **Observed**: in the requirements checklist, 16 of 16 items are ticked after two iterations (iteration 1 findings and fixes are in its Notes).
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 0 lines tagged "pending review". `clarifications-pending.md` ends `assumed=0 accepted=5 open=0`.
- **Independent review pass 1** (`reviews/spec-review.md` at commit `a5fd405`): 0 blocking; 7 worth fixing (new or total risk count; room for the extra cases; view-only owners; retry and level-change events; empty description and actions; escalated-first order; glossary terms). Answered by spec feedback 1. The glossary terms stay open with the glossary owner.
- **Independent review pass 2** (`reviews/spec-review.md`, current): 3 blocking (4 escalated risks in the seed, not 3; settings screens claimed by both F-023 and F-034; nothing deciding a matrix cell's colour) and 7 worth fixing (Home card size; unconditional card scenario; untestable "Hidden" fact; missing "rating" word rule; FR-020 count wording; assumption tags; this section). All were decided in spec feedback 2 and applied. **No independent review has run since those edits.**
- **Not run**: no traceability script.

## 5. Assumptions and open questions

**Accepted at spec feedback 1 (7 Dec 2026)**: Q1 option B and Q2 to Q5 option A, as written. Table kept for the record:

| Question | Default applied | Why | What changes if you pick another option |
|---|---|---|---|
| Q1 Who delivers the escalation notification? | B: F-023 records the event and recipients; F-032 delivers in Teams and email within 5 minutes | No human-owned file changes (no send permission exists; F-017 Q4); one owner for notifications | A: CON-04, mail send, a permission request and an ADR come into F-023 |
| Q2 Who are the escalation contacts? | A: one list of hub users per level, set by the hub administrator; contacts who may not open the risk get nothing; escalator told a count, no names | Reveals nothing about records or clearances; same rule as FS-SOC-03 | B: names shown to the escalator; C: picker each time, no setting |
| Q3 What does the configurable matrix decide? | A: rating = L × C (1 to 25); matrix gives each cell a band; no bands invented; client supplies them (P-01) | Literal reading of FS-RSK-01; matches the F-005 schema | B: matrix sets numbers too (may need an ADR) |
| Q4 Risk statuses | A: Open, Closed; "open" = Open; escalated risks cannot close until cleared with a note | Fewest invented values; keeps FS 8.5's note | B: longer admin-managed list; C: closing clears the flag |
| Q5 Header "Next review date" | A: not added; fourth fact = escalation | The design reference says the specification wins; FS 5.2 has no such field | B: new field, setting, ADR and G3 change request |

**Proposals added after feedback 2, not decided by anyone yet** (each fills a gap no source or feedback settles; approving G2 accepts them):

| Proposal | Where |
|---|---|
| A closed risk cannot be escalated | FR-010 |
| An escalated risk cannot be soft deleted or archived until cleared with a note | FR-009 |
| Choosing the level a risk already has records no event | FR-013 |
| A cell with no band shows "No band set" in the neutral card colour; a matrix change leaving a band without a colour level is refused | FR-004 |
| Matrix follows the table's filters; likelihood across, consequence up | FR-020 |
| A crowded cell shows the first page and links to the table | Edge cases |
| If F-051 is still not on the base before G5, screens stay on F-050 parts and the G5 pack says so | FR-030 |

**Assumptions** A-01 to A-07 are in `spec.md`. Check in particular:
- **A-07**: the matrix setting value is text of at most 4,000 characters; if it cannot hold the colour levels, the plan raises a change request at G3.
- **A-03**: "escalated to" is a level (ELT or Board), but the F-005 schema types it as an identifier of class general-personal; the plan reconciles it.
- **A-04**: FS-RSK-02 needs "who" flagged, and FS 8.5 a clearing note; FS 5.2 has no column for either, and the change history is shown only to compliance reviewers (F-014 DEC-F014-13). The plan decides where they are held.
- **A-05**: FS 5.2 has no way to connect a risk to an issue or an interaction; the plan decides.

**Proposal P-01**: the client supplies the matrix bands; add an open item for the client. Owner: product owner; due before F-036.

**Assessments triggered before G3:** ring-fencing and residency (D14), including the escalation event; privacy and automated-decision (D12); CON-08 and records mock specification updates (D11); E09 check for agent-written pack content (WVR-002); cost model (D13), zero with the reason.

**Regulatory rows for the compliance owner**: REG-001, 003, 004 and 007.

## 6. Changes since last approval

Round 3, after `review/spec-feedback-2.md`: `RSK-TWICE` ends cleared, so the seed holds exactly 3 escalated risks; matrix and contacts settings screens removed from F-023 (F-034, bound by the theme rule); colour level per band (FR-004, FR-026, FR-027); 5 × 5 Home card; card scenario and SC-011 conditional on F-051; "Hidden" clause dropped from the risk header; "rating" word rule (FR-022); FR-020 count wording; Q1 to Q5 marked accepted. The author self-check also added scenarios for NFR-001 and NFR-002, restated contrast, width and retention numbers (NFR-UX-03 added), and made the Proposals listed in section 5. The earlier FR-026 Reviewer note is removed: feedback 1 and 2 settle it.

Round 2, after `review/spec-feedback-1.md` (0 blocking findings). Changes: theme requirement FR-030 and SC-010; Home "Open risks" card FR-031 and SC-011; highlights panel with "Hidden" and related-list counts (FR-008, FR-020, Story 6); FR-026 totals (25 + 16 = 41 new risks, 77 with the 36 placeholders); FR-007 owner rule; FR-013 retry and level change (Story 3 sc. 10); Story 1 sc. 9 (empty description and actions); Q1 to Q5 recorded as accepted; coverage table and Sources used extended with the F-051 target and moved-out note. Detail: `review/impact.md`.

## 7. Agent self-check

- G0 and G1 checked with `check_gate.py --gate G1` before the core step: **Observed** "GATE CHECK PASSED" (single-approver waiver WVR-001 noted). Baseline hashes checked with `--baseline`: passed.
- The Spec Kit script `create-new-feature.sh` was not run (permission refused in this session); its three steps (folder, template, `.specify/feature.json`) were done by hand with the same result. No branch was created; the run is on `sdd/F-023`.
- The specify list of `prompts/author-self-check.md` was applied; fixes are in the checklist Notes.
- No human-owned file was edited. No stop event. **INJECTION-SUSPECT**: none.

## 8. Recommendation

**Agent's recommendation, not a decision**: approve G2 if the changes above answer the feedback and the Proposals in section 5 are acceptable.

Waiting for human decision on G2.
