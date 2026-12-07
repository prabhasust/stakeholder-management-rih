Ready for review

# G2 pack — F-019 Assistant connector and AI controls — prepared by agent for human review

Addressed to the product owner (Q2 and Q3 also to the security lead, Q6 and Q7 to the compliance owner; one person under waiver WVR-001). Revision 5, after spec feedback 4 (`specs/019-assistant-connector-and-ai/review/spec-feedback-4.md`), which decides the one blocking finding of independent review pass 3 (**Decision SF3**). The written decisions, in order: `spec-feedback-1.md` (**Decision SF1**), `spec-feedback-3.md` (**Decision SF2**, the pass-2 decision; `spec-feedback-2.md` is a duplicate of feedback 1 re-issued after a usage-limit crash, not a decision) and `spec-feedback-4.md` (**Decision SF3**).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` | `af7864da241b641d40e0700f136f10e1428c06c351c712548e0761604c551d28` |
| `specs/019-assistant-connector-and-ai/checklists/requirements.md` | `8667eb705339c076eb3b978ce73e9874eca39f463f49e9bf26e266cc3572ba57` |
| `specs/019-assistant-connector-and-ai/clarifications-pending.md` | `7f05443787793fe1902edab614d1759b6df30ab0ad2ceb6fe05e0d8d9f30b757` |
| `.specify/feature.json` | `091c755fbefd259010201a2614ec4f6aedf81be35782df13cda0d8af7633d13d` |

Hashes from `shasum -a 256`, taken after the last edit to each file.

## 2. Summary in five lines

- F-019 specifies the hub's one path to its assistant (CON-11, SYS-009): a question is sent as the signed-in user, and the answer comes back marked AI-generated with at least one source, or "no sources found" (7 user stories, 34 FR ids of which 33 active and FR-020 withdrawn, 4 NFRs, 15 success criteria).
- FS-ACC-06 is enforced twice: the assistant mock applies a copy of the access rules from its seed, and the hub checks every returned source with F-006's access decision and withholds the whole answer if one fails (Q2); only access failures raise the AI permission test failure alert. Hidden-field (opinion) content is never given to SYS-009 or returned to anyone (Q7). This is tested with a planted opinion marker and the free-text hidden-field values, never with sentiment words (Decision SF2; A-09, A-10). A 50-question × 4-user permission pack (users include a Sensitive-cleared Network engager, Q3) runs in the simulated suite as early warning; the sandbox run by a person is the evidence.
- The shared AI controls of FS §6.15: an AI on/off switch, AI field mode Off or Suggest with Auto refused (manifest decision 1), one log entry per question with no text, nothing sent outside, write attempts refused. The spend cap (NFR-AI-09, IT-76) is not built here (Q4; OI-05, OI-09).
- The assistant mock calls no AI model; its seed is built by script from the answer key and a new question set of at least 60 questions replacing the pack's 60 placeholders, each source carrying scope, sensitivity, responsible person and who may see it (SYN-SEED-01 to 06). Every seed is re-derived under the new pack version.
- The answer key records, for each seed item, its backends and each connector test's expected result per user type (SYN-KEY-06). Nothing is set live. Outside simulated mode the connector stays blocked until the permission (OI-01) and the processing location (OI-02) are recorded and an AI spend cap is in force (OI-05, a person's check before any sandbox use; A-11, confirmed by SF3). So the sandbox run of the permission pack waits for the cap's carrier (OI-09, due before the convergence gate).

## 3. Trace coverage

**Inferred** (read while writing, not by script): every baseline id the brief names and every id the spec cites has a row in the coverage table.

| Status | IDs |
|---|---|
| Covered | CON-11, SYS-009; FS-ACC-06 (simulated); FS-AIG-01, 02 (as decided), 05 (assistant path); FS-ASK-02, 03, 04, 06; BRU-02, 06, 12; D7, D12, D16, D17, D19, D20; SYN-SEED-01 to 06; SYN-KEY-04, 05, 06; SYN §8.4, §9.6 (CON-11), SYN-PRN-09, SYN-TIM-01, SYN-GEN-04; SIM §5.16, §13; SIM-MCK-01 to 18; SIM-M365-01 to 05; SIM-CON-01 to 10; SIM-DAT-06, 07, 10; SYN-CHK-19; IT-40, 41, 42, 47, 48, 49, 101, 102, 112, 123; NFR-AI-01 (blocking rule), 04, 05 (simulated), 06; NFR-AVL-10, NFR-PERF-05 (simulated), NFR-SEC-A11, L01, L03; NFR-INT-02, 03, 05, 08 to 11, 13; BI-13, 16 to 19 |
| Covered in part | FS-AIG-03, 04, 06; FS-ASK-01; FS-ACC-03, 04, 05, 08, 09; FS-POS-06; IT-03, 15, 33, 34, 35, 37, 115, 119, 127; NFR-AI-07, 08, 13; NFR-RF-01, 04 |
| Applied | Manifest decisions 1, 2, 4 |
| Out of scope (carried by) | FS-ASK-05 (F-028, F-029), FS-ASK-07 (F-028), FS-AIC-05 (F-020), IT-11 (F-020), IT-16 (F-028, F-029), IT-17 (F-030), IT-38 (F-036), SIM-M365-06 (F-036), NFR-AI-02, 03 (F-036), NFR-AI-10 (F-028), NFR-AI-11, 12 (flagged for a person), NFR-AI-09 and IT-76 (spend cap; proposed carrier F-034, OI-09) |

**Open trace inputs**: none.

## 4. Review results

- **Observed**: independent spec review pass 1 raised 3 blocking and 9 worth-fixing findings. Spec feedback 1 decided each, and all 13 feedback items are applied. Pass 2 (`reviews/spec-review.md`) marked them all fixed and raised 1 blocking and 3 worth-fixing findings. All four are fixed in revision 3; spec feedback 3 then decided the blocking one (Decision SF2), applied in revision 4. Pass 3 marked B1, W2 and W3 fixed and W1 fixed in substance, and raised 1 blocking finding (A-11 to A-13 lacked a written decision) and 2 worth-fixing findings. Spec feedback 4 decided the blocking one (Decision SF3), applied in revision 5 (see section 6). Pass 4 raised 1 blocking finding (feedback 4 not yet applied: OI-09 consequence, decision citations, OI-05 wording) and 1 worth-fixing finding (W1, hidden-field canaries); revision 5 fixed the blocking one. Pass 5 (`reviews/spec-review.md`, 0 blocking) marked it fixed and carried W1.
- **Not applied** (spec feedback 4 says "Change nothing else"): one pass-3 worth-fixing finding, carried by pass 4 and pass 5 as W1 — FR-028 / FR-029: fail the seed build on a canary or marker found in a hidden field, and state that hidden-field canaries (for example the `srih_comment` canaries) are covered by citing their record. The G2 approval (2026-12-05) carries it to the plan, whose first step settles it (`plan.md`, "G2 carry-ins", item 1). *(Corrected after G2 approval, as the approval note asks: an earlier item (b), "FR-005 / SC-014: also fail a reply containing a free-text hidden-field value", was listed here as not applied in error. It was applied in revision 4, see section 6.)*
- **Observed**: `sys-006.json` (pack 2.5.0) holds sentiment as the plain labels `positive`, `neutral` and `negative`, and free-text hidden fields `srih_notes` and `srih_comment`. `plants.json` holds `opinion-field` filter plants for CON-23, CON-24 and CON-26, but none for CON-11. `WRITE-005` contains the word "positive".
- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 0 "assumed - pending review" lines (grep). `clarifications-pending.md` ends `assumed=0 open=0 decided=9` (Q8 is Decision SF2, Q9 is Decision SF3).
- **Observed**: the requirements checklist has all 16 items ticked after iteration 2 (see its Notes).
- **Observed**: `seeded-hub-users.json` (pack 2.5.0) holds a Network engager with `clearance: {"network": "sensitive"}` and `holdsColumnProfile: true`; `plants.json` holds `ACCESS-019` (mock personas, to be re-mapped, A-08), 40 canaries, 15 injection traps, 5 write attempts each `expectedAtMvp: "refuse"`, and `FAULT-SYS-009-DUPLICATE` and `FAULT-SYS-009-MALFORMED`. F-009 and F-043 are merged in this checkout's history.
- **Observed**: `check_gate.py --baseline` passed on 2026-12-05.
- **Not run**: the traceability script; an independent review of revision 5.

## 5. Decisions recorded and open items

| Item | Owner | Status |
|---|---|---|
| Q1 F-019 builds the shared AI controls (switch, field mode Off/Suggest, label and sources, log, nothing outside); no admin screen | Product owner | Decided (SF1) |
| Q2 a returned source that fails the hub's check withholds the whole answer; the permission alert only for access reasons | Product owner, security lead | Decided (SF1) |
| Q3 four user types: Network engager at Sensitive with column profile, two-scope restricted executive without it, Retail engager at General, hub administrator | Security lead | Decided (SF1) |
| Q4 spend cap not built here | Product owner, cost owner | Decided (SF1); cap is OI-05, carrier OI-09 |
| Q5 question set ≥60 replacing the placeholders, 50 permission questions with coverage minimums; fault fixtures outside the counts | Product owner | Decided (SF1) |
| Q6 the hub keeps no question or answer text; one log entry per question without text; NFR-AI-13 text retention is F-028's | Compliance owner | Decided (SF1) |
| Q7 (OI-03) no hidden-field (opinion) content to SYS-009 or in any answer, for any user | Compliance owner | Decided (SF1) |
| A-05 question text treated as up to `restricted`, never logged; A-06 AI-enabled fields from FS-AIC-01; P-03 in-flight switch-off | Compliance owner / product owner | Decided (SF1): stand as written |
| A-01 to A-04 (reused merged parts incl. F-009 and F-043, placeholder scopes, sandbox by a person, pack version rule) | Tech lead / product owner / compliance owner | G3 or later as listed in spec |
| A-07 cap time zone | — | Withdrawn with the cap |
| Q8 seeded opinion value = planted opinion marker (CON-11 `opinion-field` plant, A-10) plus free-text hidden-field values (`srih_notes`, `srih_comment`, A-09); sentiment labels kept out by never copying the field; a reply using "positive" does not fail; `WRITE-005` does not fail the seed build | Product owner | Decided (SF2) |
| A-08 CON-11 access plant re-mapped to seeded users (1) and (3) | Tech lead, security lead | G3 (most restrictive, SF1 "anything else") |
| Q9 A-11, A-12, A-13 confirmed as written; A-11's consequence for the sandbox permission evidence accepted knowingly | Product owner | Decided (SF3) |
| A-11 connector refuses sandbox and live while no AI spend cap is in force (OI-05 open) | Product owner, cost owner | Confirmed (SF3); G3 (keeps constitution P14) |
| A-12 deleted or archived source: withheld, "withheld – unapproved source", no permission alert | Security lead | Confirmed (SF3); G3 (applies SF1 item 7) |
| A-13 the four test users fixed by `hubUserId` (first of each kind, pack 2.5.0) | Tech lead | Confirmed (SF3); G3 |
| P-01, P-02 (no text in mock status view; how the 90% within 30 seconds is measured in simulated mode) | Tech lead | G3 |
| OI-01 no permission-register entry for reaching the assistant as the user; FS-ASK-05 **[Confirm]** | Security lead, architect | Before G3 (record) |
| OI-02 SYS-009 `residency` placeholder | Architect, security lead | Before sandbox use |
| OI-04 NFR open item N2, sandbox proof of trimming | UST architecture | Before pilot |
| OI-05 the AI spend cap: carrier, metering unit, value, LIC-004 quantity | Product owner, cost owner | Before any sandbox use of CON-11: a person's check (SF3 item 2); FR-014 also refuses it (A-11) |
| OI-06 `features.yml` gives F-019 `depends_on: []` though it builds on F-002 to F-009, F-013, F-043 (all merged) | Product owner | Replanning |
| OI-07 SYN-GEN-04 **[Confirm tool]** | SYN owner | Before G7 |
| OI-08 FS O8, unverified records in AI answers | Product owner, with client | Before client release |
| OI-09, OI-10 roadmap lines (spend-cap carrier; F-028 carries NFR-AI-13 text retention) | Product owner, cost owner | Next replanning |
| OI-09 item (SF3): under A-11 the sandbox run of the 50-question permission pack (FR-033, NFR-AI-05, FS-ACC-06) cannot be produced until the cap's carrier is built | Product owner, cost owner | Before F-019's convergence gate |

Options and decisions for Q1 to Q9 are in `clarifications-pending.md`, with a Reviewer note on why the roadmap lines are proposed rather than written at this gate.

## 6. Changes since last approval

No earlier approval. Changes since revision 1 (rejected, spec feedback 1):

- Q4 / item 1: FR-020 withdrawn; Story 3 scenarios 8 and 9 removed (numbers kept); "AI paused", the cap setting and cap alerts removed throughout; NFR-AI-09 and IT-76 out of scope with OI-05 and OI-09.
- OI-03 / item 2: Story 2 scenarios 3 and 8, FR-005, FR-025, FR-028 to FR-030, FR-033, the SYS-009 touchpoint row and the "Answer text" row say no hidden-field content to SYS-009 or in any answer; a seeded-opinion-value test (FR-005, SC-014) and a seed-build check (A-09) added.
- Q3 / item 3: user (1) is the Network engager cleared to Sensitive with the column profile; Story 2 scenario 1 names the boundaries crossed.
- Item 4: FR-008, NFR-001, Story 1 scenario 9, Story 3 scenario 7, Story 6 scenarios 1 and 2, SC-004, SC-005 restate "within 30 seconds for 90% of questions" [Proposed]; measurement is P-02; "throttled" at once when a retry time exceeds the total wait (FR-009).
- Items 5 and 6: write attempts get "write refused" (Story 4 scenario 18, FR-002, FR-021, FR-025, FR-029, FR-030, SC-013); fault fixtures held but outside the counts (FR-029, Story 4 scenario 20, SC-007; SYN-CHK-19 row).
- Item 7: FR-004, Story 2 scenarios 4 to 6, SC-012: outcome "withheld – unapproved source" with no permission alert for non-access reasons.
- Items 8 to 13: NFR-AI-13 row and OI-10; A-01 and OI-06 list F-009 and F-043; Story 4 scenario 9, Story 5 scenario 2 and FR-030 use seeded hub users (A-08); Story 2 scenario 2 reworded; A-05, A-06, P-03 in the decisions table; Q1, Q2, Q5, Q6 recorded as decided.
- New file: `specs/019-assistant-connector-and-ai/review/impact.md`.

Changes in revision 3 (spec feedback 2, review pass 2):

- Feedback 2 is identical to feedback 1. All 13 items were already applied, and nothing in them changed. Revision 5 corrects how the spec records it: a duplicate of feedback 1 re-issued after a usage-limit crash, not a decision (the written decision for pass 2 is `spec-feedback-3.md`).
- Blocking (opinion value cannot be built as written): "seeded opinion value" becomes a planted opinion marker in `srih_notes` / `srih_comment` through a CON-11 `opinion-field` plant (A-10). The seed-build check copies no hidden field and matches markers and free-text hidden-field values, never sentiment words (A-09 revised). Changed: Story 2 scenarios 3 and 8, Story 4 scenario 4, FR-005, FR-028, FR-029, FR-030, FR-033, SC-001, SC-014, Edge cases, Key Entities.
- P14 enforcement: FR-014 now refuses sandbox and live while OI-05 is open (A-11). Added Story 7 scenario 10 and SC-015, and updated the licence governance flag, OI-05 and the NFR-AI-09 coverage row.
- Deleted or archived source: added to the non-access list in FR-004, Story 2 scenario 6, SC-012 and Edge cases. Withheld with no permission alert (A-12).
- Fixed users: the four users are named by `hubUserId` in Clarifications Q3, A-08 and FR-030 (A-13).

Changes in revision 4 (spec feedback 3, **Decision SF2**):

- SF2 recorded in Clarifications (session 2026-12-05, spec feedback 3), the labels line and Sources used, and as Q8 in `clarifications-pending.md`. A-09 and A-10 are now decisions, not assumptions.
- FR-005, FR-033, Story 2 scenarios 3 and 8, SC-001 and SC-014: a reply fails on a planted opinion marker or a free-text hidden-field value; an ordinary word such as "positive" does not fail it.
- FR-028, Story 4 scenario 4, the edge case on quoted hidden-field values and the "Planted opinion marker" entity: the marker is the seeded opinion value; sentiment labels are kept out because the field is never copied; `WRITE-005` does not fail the seed build.
- `review/impact.md`: section for spec feedback 3.

Changes in revision 5 (spec feedback 4, **Decision SF3**):

- Decisions cited in order SF1 (`spec-feedback-1.md`), SF2 (`spec-feedback-3.md`, the pass-2 decision; feedback 2 a duplicate re-issued after a usage-limit crash), SF3 (`spec-feedback-4.md`): `spec.md` labels line, the Clarifications session for feedback 2 (retitled "a duplicate, not a decision"), a new Clarifications session for feedback 4, the Q1 to Q6 decisions row and Sources used; `clarifications-pending.md` opening and new Q9; this pack's header and sections 4 to 7.
- A-11, A-12 and A-13 marked confirmed by SF3 (spec Assumptions table, Clarifications, `clarifications-pending.md` decisions table). Their text is unchanged.
- OI-05 and the licence governance flag: OI-05 is a person's check before any sandbox use of CON-11; FR-014 also refuses it (SF3 item 2, as pass 2 W1 asked).
- OI-09: new item for the product owner and the cost owner, due before F-019's convergence gate: under A-11 the sandbox run of the 50-question permission pack cannot be produced until the cap's carrier is built (SF3 item 1).
- `review/impact.md`: decision order in the opening, and a section for spec feedback 4.
- No requirement, acceptance scenario or success criterion changed.

## 7. Agent self-check

- Spec states what and why; no language, framework or library is chosen. Every FR carries `(src: …)` or is marked withdrawn.
- The author self-check list for specify was re-applied after the feedback: numbers from sources (30 seconds for 90%, 50 × 4, ≥60, 10-second slow mode, HTTP 429, five minutes, 5 write attempts, 2 fault fixtures) are restated in the requirements that depend on them; every active FR has an acceptance scenario; touchpoints use `SYS-…` / `CON-…` ids; facts, decisions, assumptions and proposals are labelled separately.
- Governance flags re-checked: AI surface Yes (D14), opinion Yes (D12; answers now carry none, but answer questions about named people), catalogue backends Yes, AI behaviour Yes (NFR-AI-11, NFR-AI-12 / MS-29, E09 before G3, threat model at G3), licence Yes (LIC-004, D13; no cap built here; OI-05 a person's check before any sandbox use; sandbox blocked until a cap is in force, A-11 confirmed by SF3), regulatory candidates REG-001 to REG-004 for the compliance owner.
- No human-owned file edited. `AGENTS.md`, `CLAUDE.md`, `docs/roadmap.md` and the catalogue not touched.
- Stop events: none. **INJECTION-SUSPECT**: none. The pack's injection-trap text is test data, quoted in the spec as data.
- Spec feedback 1 to 4 are written by a coordinator agent acting for the product owner under a stated overnight delegation; the spec labels the decisions **Decision SF1** (feedback 1), **Decision SF2** (feedback 3) and **Decision SF3** (feedback 4), and the product owner can confirm that delegation when approving G2.

## 8. Recommendation (the agent's, not a decision)

Approve G2. The items most worth a look are: A-11, confirmed by SF3 (sandbox is blocked until an AI spend cap is in force, so the sandbox permission evidence waits for the cap's carrier; OI-09 item due before convergence); the two pass-3 worth-fixing findings not applied under "Change nothing else" (section 4); Q8 / A-10 (a new CON-11 opinion-field plant in the pack, now decided by SF2); and the Reviewer note on the roadmap lines (OI-09, OI-10: proposed text, to be added at replanning).

Waiting for human decision on G2.
