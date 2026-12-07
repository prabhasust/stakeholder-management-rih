Ready for review

# G2 pack — F-050 Design system and modern UI theme — prepared by agent for human review (round 2)

Addressed to the product owner (also security lead and architect under waiver WVR-001).
F-014 has merged (`9362072`), so the plan can start as soon as G2 is approved. The coordinator's change request
draft and design impression for this feature are in `governance/packs/050-design-system/`.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/050-design-system-and-modern/spec.md` | `4a1df4f60cc9304e05f4a019b52215b968aef0b0c0d4a600cdebc63d89d8358e` |
| `specs/050-design-system-and-modern/checklists/requirements.md` | `d24f97658c42011c5200017067a9522ec74495cffd2965570fbc485067eae477` |
| `specs/050-design-system-and-modern/clarifications-pending.md` | `24fdde595ec8fb3b925dc11ff96d3265b3cb6fa82f429044182d84a64c6cf4ac` |
| `.specify/feature.json` | `25defba65fd9bedd1cde97d63a6eb08530b19850e130218f89850aad20f2afd7` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- One common "calm authority" theme: three token tiers, a type scale with fixed-width numerals, 3 elevation levels, radius, motion that honours reduced motion, a comfortable or compact density, a focus ring and chart palettes. Light, dark and contrast sets are kept, every value is still a placeholder, and the contrast report checks every pair.
- Shared primitives, and the hub's signature **trust strip**: sensitivity, who can see it (plain words, never the scope), where it came from, and whether it is AI-suggested or confirmed by a person, in the same place on every record and feed item.
- Three families: the **people directory** (profile band, Roles seen chips, an interactive organisation chart with a list view, a grid or table, preview cards), the **work record** (at most four header facts, one primary action, a board, a 5×5 risk matrix, a quick view, overdue and due-soon items pinned) and the **light social feed** (feed cards, a composer, "Noted" and "Follow" only, no emoji).
- Applied to the merged F-010, F-013 and F-014 screens with **no behaviour change**. The work record and feed families are proved on a living style guide (synthetic data, not reachable in live mode) until their features are built.
- Evidence for G5: the contrast report, accessibility checks, performance budgets and before-and-after screenshots. Test data is extended by the generator and answer key. Every pattern of the product owner's design impression 1 (title row, chips, quick links, profile card, count tiles, grouped sections with trend chart, tabs, assistant look, conversation list, dashboard style, and the "not to take" list) is a requirement with a scenario in Story 10. The spec has 10 stories, 63 FRs, 3 NFRs and 15 SCs.

## 3. Trace coverage

**Observed**: every baseline ID cited in `spec.md` has a row in its Scope coverage table.

| Status | IDs |
|---|---|
| Covered | Design impression 1 rows 1 to 7, 9, 10 and "not to take" (FR-053 to FR-059, FR-061 to FR-063); row 8 in part (look only, FR-060; behaviour F-019, F-028); FS §9.2, §9.4 S3 to S5, §9.5, §9.6, §9.7; FS §2.2; FS 5.2 (parts), 5.4; FS-ACC-02 to 05; FS-REG-01, 04, 07, 10; D2, BRU-01, BRU-02, BRU-12, BRU-14; NFR-UX-01 to 07, 09, 10; NFR-AI-06; NFR-PRV-04; NFR-SEC-D07, D08; NFR-INT-09, 10; SIM-PRN-08; SIM-DAT-01 to 03; SYN-KEY-01, 04, 06; SYN-SAF-01, 06, 09, 10; SYN-GEN-03, 06; SYN-TIM-01; SYN-SEED-01; SYN-PRN-07; BI-02, BI-04, BI-17; design reference §1.1 to §1.5, §2, §3, §5; FE-12 to 16, 19 to 22, 25 to 35 |
| Covered in part | FS §9.1 (brand values: design lead); FS §9.3 (Ask content and search: F-028; capture count: F-018; notifications: F-032; role filter: F-015); FS §9.4 S2, S6 to S12, S21 (screens: F-016, F-018, F-021 to F-023, F-026, F-035); FS §9.8 (Power BI: F-027); FS-COM-03, 05, FS-NOT-01 (F-021, F-032); FS-RSK-01 (F-023); FS-SOC-01 to 06 (F-035); NFR-PERF-02, 11 (load test: F-036) |
| Out of scope | FS §9.4 S1, S13 to S20 (their features); FS-RPT-06 (F-027, Q3); design reference §1.6 stakeholder map (F-025) |

## 4. Review results

- **Observed**: in the requirements checklist, 16 of 16 items are ticked (after one fix round, recorded in its notes).
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 17 lines marked "assumed - pending review" (5 questions, each applied in several places). `clarifications-pending.md` ends `assumed=5 open=0`.
- **Observed**: `check_gate.py --gate G1` and `--baseline` passed at the start of this session.
- **Not run**: no independent review and no traceability script yet.

## 5. Assumptions and open questions

**Starting decisions to confirm** (yours and the coordinator's, 6 Dec 2026):

| # | Decision | Proposal beside it |
|---|---|---|
| D-01 | Primary buttons in capitals through `button.primary.case` (FS §9.2) | P-01: sentence case as the default |
| D-02 | System font stack; no font file or dependency | P-02: a self-hosted open-licence typeface, with its licence recorded |
| D-03 | Avatars show initials only; no photos | — |
| D-04 | The token contract change goes through an ADR and a G3 change request | — |

**Assumed defaults (pending your review)**: none of these is a person's decision yet.

| Question | Default applied | Why | If you pick another option |
|---|---|---|---|
| Q1 Who-can-see words | A client setting gives a phrase for each ring fence and level, with a fixed fallback; never "scope", a code or a person's name | Client-neutral, names nobody, and is a setting | B: level-only words, no setting. C: out of scope |
| Q2 Style guide access | Any signed-in user, by address only, not in live mode | Keeps synthetic content out of live use | B: a navigation item (F-010 setting changes). C: available in live mode (not recommended) |
| Q3 Saved list views | Look and place only; F-027 fills them (FS-RPT-06) | No new data, as the brief says | B: new stored data, a door and an ADR |
| Q4 Density | Comfortable by default; the user switches in the user menu; kept for the session | Nothing stored, same as F-010 FR-023 | B: a client setting. C: a stored preference |
| Q5 Command bar | Joins the existing pages, record actions and quick create; record search is F-028 | No new search behaviour | B: record search now, with its own ring-fence tests |

**Assumptions** A-01 to A-05 are in `spec.md`. Check these in particular:
- **A-03**: "Due soon" means due within 7 days (the first reminder in FS 5.4).
- **A-04**: the work record and feed families are proved on the style guide only, until their features are built.
- **A-05**: the plan confirms whether the record's ring fence reaches the web app. If it does not, Q1 A needs an ADR.

**Proposals**: P-01, P-02 (above), P-03 (8 categorical colours and a 5-step sequential palette), and two layout Proposals: deep chart levels start collapsed, and boards, matrices and charts open as tables on a phone.

**Assessments triggered before G3**: ring-fencing and residency (D14), covering the preview card, quick view and trust strip; privacy and automated decisions (D12), to confirm or rule out the preview card and sentiment pattern; an E09 check of agent-written sample content (WVR-002); the cost model (D13), stated as zero with the reason; and an ADR for the token contract (D-04).

**Regulatory rows for the compliance owner**: REG-001, REG-003 and REG-004 (To confirm).

## 6. Changes since last approval

Round 2 answers spec feedback 1 (0 blocking; Q1 to Q5 accepted, D-01 to D-04 stand, P-01 and P-02 stay open for the product owner). Added Story 10 (11 scenarios), FR-053 to FR-063 and SC-015, one per row of design impression 1 plus the "not to take" list, each placed in its family. Extended FR-045 (style guide), FR-046 (a screenshot per pattern), FR-050 (pack cases), FR-051 (answer key), Out of scope and the coverage table. Reviewer note: the feedback skipped table row 5 (tabs); added as FR-059. Effect on later artifacts: `specs/050-design-system-and-modern/review/impact.md`. There is no earlier approval.

## 7. Agent self-check

- A1, A4 and A6 were followed. No human-owned file was edited. Files written: `spec.md`, `clarifications-pending.md`, `checklists/requirements.md`, `.specify/feature.json` and this pack.
- The specify list in `prompts/author-self-check.md` was applied:
  - coverage rows for every cited ID;
  - baseline numbers restated (4.5:1 and 3:1, 14 to 16 px, 8 px, 3 levels, 7 days, 5×5, 1200 and 768 px, 3 s for 95%, 2.5 s, 200 ms, 0.1);
  - every FR has a scenario or an SC;
  - touchpoints named by `SYS-006`/`CON-08`;
  - the AI flag is Yes, with E09;
  - every open question has a default in `clarifications-pending.md`;
  - the manifest's decisions table is applied.
- The client is not named, and no brand value is taken from FS §9.1's reference site (FS §9.1 caution 2; design reference §2).
- The `before_specify` hook (`speckit.govgates.check`) ran and passed. No branch was created: the driver had already checked out `sdd/F-050`.
- Agent context file update: skipped (AGENTS.md rule: never ours to write).
- Stop events: none. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Confirm D-01 to D-04 and decide P-01 and P-02. Confirm or change Q1 to Q5, giving Q1 the most attention because it decides what the trust strip says about access. Then approve G2.

Waiting for human decision on G2.
