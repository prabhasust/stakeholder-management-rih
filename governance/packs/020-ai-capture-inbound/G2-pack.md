Ready for review

# G2 pack — F-020 AI capture (inbound) — prepared by agent for human review

This pack is for the product owner (also acting as security lead and architect under waiver WVR-001). The first G2 review returned the spec only to record two decisions the product owner made on 10 Dec 2026 (feedback 1): **Q1 option A** and **Q2 option C** (no pasted note text sent). Both are now applied and their markers removed. Three questions (Q3 to Q5) have assumed defaults; you confirm or change each one.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/020-ai-capture-inbound/spec.md` | `de765e2b253db3fdb7fb31e0bcc9ac8be6da06bc4a37dd98d0cbd8764e4cb8b8` |
| `specs/020-ai-capture-inbound/checklists/requirements.md` | `2c8f69c3745dff004a183288d194130fb75511f78d9d6d91063849791510fd45` |
| `specs/020-ai-capture-inbound/clarifications-pending.md` | `80bdf9a85315805bef1d0582a0c8d7987c1017ee5ecfca730da8ac626b202f26` |
| `.specify/feature.json` | `67522dd9cb7f046b44c285e9c0499e285e2fafb0658afd48ac71a17ca5d414cb` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- This is FS 6.5 (FS-AIC-01 to 05) and FS-ROL-03. For each capture item, the AI proposes a summary, sentiment, topics, people, organisations, a role per person and deadlines, on F-018's review screen. The spec has 9 stories, 39 FRs, 4 NFRs and 9 SCs.
- A person approves every value. Each AI value is marked "AI suggested", and "Confirm and save" is refused while any value is unresolved. Nothing is saved or used before the person decides. Auto is never applied (manifest decision 1).
- Every proposed value gets one AI Suggestion log row with its outcome (IT-11). A proposed deadline becomes a draft commitment, created through F-021's rules only if the user accepts it.
- Sentiment starts Off. It can be switched on outside simulation only with a recorded privacy sign-off, and only users with the column profile ever see it. Capture keeps working with AI off or the assistant failing. Proposals leak nothing, act on no hidden instruction and send nothing outside.
- The pack generator, answer key and assistant mock seed are extended by script with 14 named case groups:
  - the S&E lead's inbox at T;
  - the showcase email;
  - 80 hard cases and 15 traps made reachable as capture items;
  - SYN-MSY cases;
  - access and canary cases.
  
  A scoring run reports the six SYN §10.3 measures. Real quality evidence needs a person's sandbox run.

## 3. Trace coverage

**Observed**: every baseline ID cited in `spec.md` has a row in its Scope coverage table.

| Status | IDs |
|---|---|
| Covered | FS-AIC-02, 03, 04, 05; FS-ROL-02, 03; FS 8.1 steps 3, 5, 7; FS-CAP-04, 06 (AI parts); FS 5.2, 5.4; FS 9.2, 9.4 S2, 9.5, 9.7; FS-AIG-01, 02, 03, 05, 06; O21; BRU-02, 12, 13, 14; D6, D7, D12, D14, D19, D20; FS-ACC-03 to 06, 08; FS-DM-01; FS-ADM-02; FS-INT-03; FS-COM-01; FS 2.2; BI-16 to 19; NFR-AI-01, 05, 06, 08, 10, 13; NFR-PRV-03, 04; NFR-AVL-10; NFR-INT-02, 03, 06, 09, 13; NFR-SEC-A11, D03, D07; NFR-ARC-01, 02; NFR-RF-01; NFR-UX-01, 04, 05, 06, 09; IT-11, 30, 37, 75, 115, 123, 127; SIM §8 step 3, §13; SIM-CON-08; SIM-MCK-05, 09 to 12, 14; SIM-DAT-01 to 03, 06, 07, 09, 10; SYN-KEY-01, 02, 04, 06; SYN-SEED-01 to 06; SYN-TIM-01; SYN-PRN-09; SYN 9.1, 9.4, 9.6, 10.3, 12.1 row 3, 12.2; SYN-MSY-01, 02, 03, 06, 09, 12, 13, 14; SYN-SAF-01, 02, 08, 09; DC-01, 02, 05, 08, 09, 12, 13, 15; MS-12; P11, P19, P21; manifest decisions 1, 4, 5 |
| Partial | FS-AIC-01 (pasted note source not proposed, Q2 option C); FS-CAP-07 (AI part, Q2 option C); FS-AIG-04 (reporting: F-034); FS-ACC-09 (F-009); FS 11 "AI trust" (F-036); NFR-AI-02, 03 (terms: F-036); NFR-AI-09 (cap: F-034); NFR-PRV-06, DC-11 (notice text in the plan); NFR-PERF-02 (F-036); SYN 9.3 (Pilot pack) |
| Covered by decision | BRU-06, NFR-AI-04, P8 read as knowledge rules (Q1, option A, product owner, 10 Dec 2026) |
| Out of scope | FS-R2-12 (R2); FS-KCS-02, FS-MIG-05 (F-033); FS-ADM-03 (F-034); FS-NOT-06 (F-032); O10, NFR-INT-11 (sandbox, F-036); NFR-AI-07, NFR-PERF-05 (F-028); NFR-AI-11, 12 (approvals); NFR-PRV-01 (review; D12 before G3); IT-76 (F-034); SYN-KEY-03, 05 |

## 4. Review results

- **Observed**: the requirements checklist now passes 16 of 16 items; the marker item is ticked because Q1 and Q2 are decided.
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers. `clarifications-pending.md` ends with `assumed=3 open=0 decided=2`.
- **Not run**: no independent review (E-review) yet, and no traceability script.

## 5. Assumptions and open questions

**Decided by the product owner on 10 Dec 2026 (G2 feedback 1):**

| Question | Decision | Effect in `spec.md` |
|---|---|---|
| Q1. Do P8, BRU-06 and NFR-AI-04 forbid AI proposing from an unconfirmed email, meeting or note? | Option A: they govern what AI draws on as knowledge; the capture item is the user's input; every proposed value is checked against confirmed records the user may open (FR-005). The constitution is not edited; the product owner may add a note to P8. | FR-001 marker removed; FS-AIC-01 built as written |
| Q2. May pasted note text (`opinion`) be sent to SYS-009? | Option C for this build (not now), decided as compliance owner. Catalogue and F-019 unchanged. | FR-004: no note text sent; the screen says so in plain words. FS-AIC-01 (note source) and the AI part of FS-CAP-07 stay Partial |

**Assumed defaults, pending review** (nobody has decided them):

| Question | Default applied | Why | What changes if you pick another option |
|---|---|---|---|
| Q3. When is the AI asked? | A: once, when the user first opens the item; stored on the item; never in the background | Least data to the AI, no work with no user present, cheapest | B: every saved or matched item is sent, at a higher cost. C: an extra "Suggest" step |
| Q4. Sentiment gate | A: sentiment starts Off. Suggest is allowed in simulation; elsewhere only with a recorded privacy sign-off. Adds one field (DC-02) | Testable on synthetic data, and cannot go on in a real environment by mistake | B: sentiment is never proposed in this build and stays untested. C: F-019's default (Suggest) with only the F-036 checklist |
| Q5. Log rows of dismissed items | A: kept as Rejected, with no suggested value or source text | Meets both FS-CAP-04 and FS-AIC-03 | B: content of dismissed items is kept. C: IT-11 fails |

**Proposals not decided by anyone yet** (approving G2 accepts them): P-01 to P-12 in `spec.md`. Check these in particular:

- **P-02**: Confirm is refused while any AI value is unresolved, and "Accept all" leaves out draft commitments.
- **P-03**: values that fail the access or register check are dropped without notice.
- **P-06**: the mock seed holds deliberately imperfect proposals for hard cases, so the edit and reject paths are tested.
- **P-10**: sentiment is not even requested for users without the column profile.
- **P-12**: attachment content is not sent to the AI.

**Open items for a person** (OI-01 to OI-07 in `spec.md`):

- **OI-01**: a change request to CON-11, which today has only "ask a question" and never sends a hub record field.
- **OI-02**: F-021 is missing from F-020's `depends_on` in `features.yml`. The roadmap is human-owned.
- **OI-03**: the spend cap is not built, so AI capture stays in simulated mode only.
- **OI-04**: SYS-009's processing location is not yet recorded as Australia.
- **OI-05**: the privacy review (NFR-PRV-01) must cover AI capture.
- **OI-06**: the §10.3 targets are still [Proposed].
- **OI-07**: the AI approvals of NFR-AI-11 are still needed.

**Assumptions**: A-01 to A-05. Note **A-02**: F-018 shipped calendar matching switched off (DEC-F018-27), so meeting proposals reach users only once it is switched on.

**Assessments triggered before G3**:

- ring-fencing and residency (D14);
- privacy and automated-decision (D12; DC-09; REG-004);
- the CON-11 connector specification update (D11);
- review E09, for the AI behaviour and the agent-written pack content under WVR-002;
- the cost model (D13), for assistant usage per opened item.

**Regulatory rows for the compliance owner**: REG-001, REG-002, REG-003, REG-004, REG-009.

## 6. Changes since last approval

Feedback 1 applied (see `specs/020-ai-capture-inbound/review/spec-feedback-1.md`):

- Q1 and Q2 recorded as decided; both markers removed.
- Worth-fixing points of the review, wording only: FR-037 item 3 labels the 20-each split a **Proposal** (baseline gives only 80); Story 8 sc. 4 says F-018 decides whether an item is raised and this feature scores only that no people are proposed; Story 8 sc. 6 restates the 5% Local-pack target as [Proposed]; Q4 and Story 5 sc. 1 name the override of F-019 FR-019's default (sentiment only) for the plan.
- Q3 to Q5 defaults unchanged.

## 7. Agent self-check

- Before the core step, `check_gate.py --gate G0 --gate G1` and `--gate G1` printed "GATE CHECK PASSED" (**Observed**), noting the single-approver waiver WVR-001. The `--baseline` hash check also passed (**Observed**).
- The Spec Kit script `create-new-feature.sh` was not run: permission was refused in this session. Its three steps were done by hand with the same result: the folder, the spec from the core template, and `.specify/feature.json`. No branch was created; the run is on `sdd/F-020`.
- The specify list of `prompts/author-self-check.md` was applied, and the findings were fixed (see the checklist Notes).
- No agent context file was updated (AGENTS.md and CLAUDE.md are human-owned), and no human-owned file was edited.
- Stop events: none. The Q1 source conflict (G02) was resolved by the product owner's decision.
- **INJECTION-SUSPECT**: none.

## 8. Recommendation

**This is the agent's recommendation, not a decision.**

- Confirm or change the Q3 to Q5 defaults and the Proposals, then approve G2.
- Optional: add a note to P8 recording the Q1 reading (human-owned; not done here).

Waiting for human decision on G2.
