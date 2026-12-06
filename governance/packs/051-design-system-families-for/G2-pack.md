Ready for review

# G2 pack — F-051 Design system families for work items and the feed — prepared by agent for human review

Addressed to the product owner (also security lead and architect under waiver WVR-001).
F-050 has merged (`a227fd7`), so the plan can start once G2 is approved.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/051-design-system-families-for/spec.md` | `e8e1218eda3dca3c2985d77f6b281eafe2c31d8a24507ec7167e6af5d8008dce` |
| `specs/051-design-system-families-for/checklists/requirements.md` | `b9623a64d29f2f2e218f3dcc3656903100d5392b6cee790505295e8028f15de3` |
| `specs/051-design-system-families-for/clarifications-pending.md` | `6ca470cd44f1ae8586ece953e007aee335ccddc500901e86ae83b2ce0b77eb8c` |
| `.specify/feature.json` | `dca98684581de18e050666b762076399e78887ef852a72e53003ae78af464765` |

These hashes are from `shasum -a 256`, taken after the last edit to each file in the feedback round. They have not been re-taken with `check_gate.py --hash` (not run); the pack step should do that.

## 2. Summary in six lines

- **New after spec feedback 1: Story 0, "The shell and Home look modern" (FR-032 to FR-045), built first.** It carries the product owner's decisions of 7 Dec 2026: buttons, tabs and menu items in sentence case; a refined system font stack and type scale as tokens; a slim header with an original product mark, an initials-avatar user menu and a search entry that opens the command bar; a designed sign-in page; and a "My work" Home (greeting, four role-gated tiles, three card rows that stay empty until a feature registers a Home card, help strip). Before and after screenshots of four screens in three sets are compared with F-050's evidence (SC-012). Every Story 0 task goes in the first phase and the build stops after it.
- The second half of F-050's G2-approved spec (Stories 4 to 7), restated in F-051's own numbers. A mapping table in the spec links each F-051 id to the F-050 id it carries. Nothing those requirements ask for has changed.
- **Work record family** (FR-001 to FR-007): at most four header facts, one primary action, related-list counts, saved-views slot (filled by F-027), a board and a 5×5 risk matrix, each with a table twin, a quick-view drawer, and overdue then due-soon (0 to 7 days) items pinned first.
- **Light social feed family** (FR-008 to FR-014): feed cards, a composer with mentions, attachments, email previews and one-level notes, "Noted" and "Follow" only, system entries, AI labels on captured items, no hidden fields, and F-050's conversation list reused.
- **Keyboard shell** (FR-015 to FR-019): the Ctrl-K "Search and create" bar, collapsible navigation groups, the Ask pane frame (off until F-028), responsive layouts and reduced motion. **Adoption** (FR-021 to FR-023): F-013 framework components, an adoption guide for S1 to S21, and style-guide sections.
- Proof as in F-050 (contrast, accessibility, performance, screenshots, earlier suites unchanged), backend refusal tests for command-bar entries and board moves (FR-028), and pack extensions with answer-key entries (FR-029 to FR-031). The spec has 7 stories (0 to 6), 45 FRs, 3 NFRs and 15 SCs.

## 3. Trace coverage

**Observed**: every baseline ID cited in `spec.md` has a row in its Scope coverage table. Every row names the FR and the scenario that covers it.

| Status | IDs |
|---|---|
| Covered (Story 0) | FS §9.3 header row; FS §9.4 S1 (page of the shell; rows empty until features register cards); design reference §1.1 |
| Out of scope (new) | NFR-DAT-10 keyword search half: not added, by coordinator decision (new backend door; carrier open with the product owner) |
| Covered | FS §9.4 S6 to S12, S21 (patterns), S1 to S21 (adoption guide); FS §2.2; FS §9.1 caution 2; FS §9.5, §9.6; FS 5.2 (position, risk fields), 5.4 (reminder, sentiment); FS-ACC-02, 03, 05; FS-POS-07; D2; NFR-UX-01, 03 to 07, 09, 10; NFR-SEC-D07; NFR-INT-09, 10; SIM-PRN-08; SIM-DAT-01 to 03; SYN-KEY, SYN-SAF, SYN-GEN, SYN-TIM, SYN-SEED, SYN-PRN rows; BI-02; design reference §1.1 to §1.3, §1.5, §2, §5; FE-12, 14 to 16, 19 to 22, 26, 31 to 35 |
| Covered for look or display only | FS-COM-03, 05, FS-NOT-01 (behaviour: F-021, F-032); FS-RSK-01 (rating rule: F-023); FS-SOC-01 to 06 (behaviour: F-035); BRU-02 (confirm: F-018, F-020); BRU-12 (feed); NFR-AI-06; NFR-PRV-04; NFR-SEC-D08 |
| Covered in part | FS §9.3 (Ask content and record search: F-028); FS §9.4 S2 (inbox: F-018); FS §9.7 (shell widths: F-050); FS §9.8 (F-027); BRU-14 (F-025's form, A-05); NFR-PERF-02, 11 (load test: F-036) |
| Out of scope | FS-RPT-06 (place only; F-027) |

## 4. Review results

- **Observed**: the requirements checklist has 16 of 16 items ticked, after three fix rounds recorded in its notes.
- **Observed** (grep, after feedback 1): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 17 lines marked "assumed - pending review" (7 questions, each applied in more than one place). `clarifications-pending.md` ends `assumed=7 open=0`.
- **Earlier observation, not repeated in the feedback round**: `check_gate.py --gate G0 --gate G1` and `--baseline` passed at the start of the first specify session. They were not re-run after feedback 1.
- **Observed**: the client is not named in the spec. The baseline's BRU-12 text names the client, and the spec rewords it as "outside the hub".
- **Not run**: no independent review and no traceability script yet.

## 5. Assumptions and open questions

**Assumed defaults (pending your review)**: none of these is a person's decision yet.

| Question | Default applied | Why | If you pick another option |
|---|---|---|---|
| Q1 Position header facts (F-050 analysis C4) | Status, Owner, Issue it belongs to, Next review date | All are FS 5.2 position fields, on the S10 card; FS-POS-07 | B: Approver in place of Issue. C: no panel until F-022 (FR-001 untestable for positions) |
| Q2 The word "rating" (F-050 analysis C5) | Only as a risk's rating (header fact, matrix, risk table); never beside a person or relationship | Keeps FS-RSK-01 wording and F-050's no-score ban | B: "Risk level" everywhere |
| Q3 Threaded note depth | One level, oldest first, with a count; no reply to a note | Most restrictive, easiest for keyboard and screen reader | B: two levels. C: unlimited (not recommended) |
| Q4 BRU-14 reminder | In the composer each time it is open: "Keep what you write about people professional and factual." F-025's form is F-025's | Covers every place F-051 lets a person write about people | B: only with a sentiment field. C: not in F-051 |
| Q5 Board column overflow | First page, then "Show all <n> in the table", opening the filtered table twin | One paging rule; nothing unbounded (FE-12) | B: paging inside columns. C: endless scroll (breaks FE-12) |

**Decided by the product owner, 7 Dec 2026 (Source, not assumed)**: owner P-01 sentence case; owner P-02 font stack and type scale; shell refresh; My work Home; look may change but behaviour, data, access and DOM text stay; screenshot proof; Story 0 built first. Q1 to Q5 accepted as written by the coordinator (spec feedback 1).

**New assumed defaults, pending your review** (gaps in the Home decision):

| Question | Default applied | If you pick another option |
|---|---|---|
| Q6 Greeting hours and first name | Morning before 12:00, afternoon 12:00 to 16:59, evening from 17:00, Canberra time; first word of the display name, none if absent | B: other hours |
| Q7 Hero "Log an interaction" button of S1 (P-04) | Shown only where the tile shows, sentence case | B: not built here |

**Proposals**: P-03 (renamed from P-01, carried from F-050 FR-049): under 768 CSS pixels, a board or matrix opens in its table twin. P-04: see Q7.

**Assumptions**: A-01 to A-09 are in `spec.md`. A-06 (Home counts absent until their features merge), A-07 (= Q6) and A-08 (Home card registration is a framework change, not a door) are new. Check these in particular:
- **A-02**: "Due soon" means 0 to 7 days.
- **A-04**: no new read door. If the plan finds one is needed, it needs an ADR and a G3 change request.
- **A-05**: whether F-025's sentiment form also shows BRU-14 is for you to confirm with F-025.

**Carried from F-050's G5 for you to confirm**: the board column rule. Done stays Done. A past due date makes an item Overdue. Otherwise In progress or Open. FR-007 uses this rule for the pack and the style guide.

**Assessments triggered before G3**:
- ring-fencing and residency (D14): the drawer, the feed card and its notification text, and command-bar record actions;
- privacy and automated decisions (D12): the sentiment and stakeholder-views display;
- an E09 check of pack content the agent writes under WVR-002;
- the cost model (D13), stated as zero with the reason.

**Regulatory rows for the compliance owner**: REG-001, REG-003 and REG-004 (To confirm).

## 6. Changes since last approval

**Spec feedback 1 (7 Dec 2026) applied**: Story 0 and FR-032 to FR-045 added (ids after FR-031, none moved); SC-012 to SC-015; FR-015 now says record search is added by the feature the product owner names; FR-016, FR-025, FR-026, FR-029, FR-030 extended; P-01 renamed P-03; coverage rows for FS §9.3 header, FS §9.4 S1, design reference §1.1 and NFR-DAT-10; Sources used and Gate status updated. Q1 to Q5 untouched. Effects on other artifacts are in `review/impact.md`: the plan may exceed 40 tasks, in which case the board and matrix move to F-021 and F-023 (FR-045).

There is no earlier approval of F-051. The requirements come from F-050's spec, which was approved at G2 (`ea5835680ebf…`). This spec adds the following to F-050's text:
- Q1 to Q5;
- BRU-14 in the composer (coordinator ruling, 7 Dec 2026);
- FR-028 (threat tests T-11 and T-12 as requirements);
- the boundary and edge cases (0, 7 and 8 days; Done with a past due date; empty matrix cells);
- the pack cases in FR-029.

## 7. Agent self-check

- A1, A4 and A6 were followed. No human-owned file was edited.
- Files written: `spec.md`, `clarifications-pending.md`, `checklists/requirements.md`, `.specify/feature.json` and this pack; in the feedback round, `review/impact.md`.
- The specify list in `prompts/author-self-check.md` was applied:
  - every cited ID has a coverage row;
  - baseline numbers are restated: 4.5:1 and 3:1; 7 days; 5×5 and 1 to 5; 1200 and 768 px; 200% and 320 px; 3 s for 95%; 2.5 s, 200 ms and 0.1;
  - every FR has a scenario;
  - touchpoints are named as `SYS-006`/`CON-08`;
  - the AI flag is Yes, with E09;
  - every question has a default in `clarifications-pending.md`;
  - the manifest's decisions table is applied.
- The `before_specify` hook (`speckit.govgates.check`) ran and passed. No branch was created: the driver had already checked out `sdd/F-051`.
- Agent context file update: skipped (AGENTS.md rule: never ours to write).
- Stop events: none. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Confirm Q6 and Q7 (new), and A-06 to A-08. Q1 to Q5 were accepted by the coordinator. Confirm P-03, P-04 and the board column rule, then approve G2 again, because the spec changed after the first review.

Waiting for human decision on G2.
