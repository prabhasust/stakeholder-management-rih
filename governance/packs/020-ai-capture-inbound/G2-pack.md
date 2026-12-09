Needs input

# G2 pack — F-020 AI capture (inbound) — prepared by agent for human review

This pack is for the product owner (also acting as security lead and architect under waiver WVR-001). You need to decide two open questions before planning can start:

- **Q1**, a conflict between the constitution and the baseline. Decide it with the constitution owner.
- **Q2**, an approval only the compliance owner can give.

Three more questions have defaults applied. You confirm or change each one.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/020-ai-capture-inbound/spec.md` | `21949d85704a53b1ef10cc4761d35b2da2cab74b3608a74c9850e7f228a2917a` |
| `specs/020-ai-capture-inbound/checklists/requirements.md` | `fd4cc38ac812967b76ea7d6f48ea605959150cb0b5e79d15c70679d6cee796ba` |
| `specs/020-ai-capture-inbound/clarifications-pending.md` | `d4417562f7b23383ac9753ca62e3081422907d0f2681587eeb1d01623e1362c3` |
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
| Partial | FS-AIC-01 (blocked on Q1; notes on Q2); FS-CAP-07 (Q2); FS-AIG-04 (reporting: F-034); FS-ACC-09 (F-009); FS 11 "AI trust" (F-036); NFR-AI-02, 03 (terms: F-036); NFR-AI-09 (cap: F-034); NFR-PRV-06, DC-11 (notice text in the plan); NFR-PERF-02 (F-036); SYN 9.3 (Pilot pack) |
| Open (source conflict) | BRU-06, NFR-AI-04, P8 against FS-AIC-01 (Q1) |
| Out of scope | FS-R2-12 (R2); FS-KCS-02, FS-MIG-05 (F-033); FS-ADM-03 (F-034); FS-NOT-06 (F-032); O10, NFR-INT-11 (sandbox, F-036); NFR-AI-07, NFR-PERF-05 (F-028); NFR-AI-11, 12 (approvals); NFR-PRV-01 (review; D12 before G3); IT-76 (F-034); SYN-KEY-03, 05 |

## 4. Review results

- **Observed**: the requirements checklist passes 15 of 16 items after two iterations. The open item is "No [NEEDS CLARIFICATION] markers remain": 2 markers are left on purpose (Q1, Q2). Iteration 1 fixes are listed in the checklist's Notes.
- **Observed** (grep): `spec.md` has 2 `[NEEDS CLARIFICATION]` markers, in FR-001 and FR-004. `clarifications-pending.md` ends with `assumed=3 open=2`.
- **Not run**: no independent review (E-review) yet, and no traceability script.

## 5. Assumptions and open questions

**Open questions, with no default applied:**

| Question | Why there is no default | Recommended answer | Decides |
|---|---|---|---|
| Q1. Do P8 (constitution 1.6.0), BRU-06 and NFR-AI-04 forbid AI proposing from an unconfirmed email, meeting or note, which FS-AIC-01 requires? | Two approved sources conflict (A4 rule 4; **G02**). The constitution ranks above the baseline. | A: the grounding rules govern what AI draws on as knowledge. The capture source is the user's chosen input, and every proposed value is checked against confirmed records the user may open (FR-005). Record the reading as a note to P8 by the constitution owner. | Product owner with the constitution owner |
| Q2. May pasted note text (`opinion`, column-secured) be sent to SYS-009? | Needs the compliance owner's approval of the target (DC handling table). It would also change SYS-009's approved classes and F-019 FR-015. | A: approve SYS-009 as a target for capture note text only. Until then, no note text is sent and notes get no proposal. | Compliance owner |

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

None. This is the first G2 pack for F-020.

## 7. Agent self-check

- Before the core step, `check_gate.py --gate G0 --gate G1` and `--gate G1` printed "GATE CHECK PASSED" (**Observed**), noting the single-approver waiver WVR-001. The `--baseline` hash check also passed (**Observed**).
- The Spec Kit script `create-new-feature.sh` was not run: permission was refused in this session. Its three steps were done by hand with the same result: the folder, the spec from the core template, and `.specify/feature.json`. No branch was created; the run is on `sdd/F-020`.
- The specify list of `prompts/author-self-check.md` was applied, and the findings were fixed (see the checklist Notes).
- No agent context file was updated (AGENTS.md and CLAUDE.md are human-owned), and no human-owned file was edited.
- Stop events: none. Q1 is a source conflict, raised here as G02 rather than decided.
- **INJECTION-SUSPECT**: none.

## 8. Recommendation

**This is the agent's recommendation, not a decision.**

- Decide Q1 first. Option A keeps FS-AIC-01 as written and adds a check, but it needs the constitution owner to record how P8 is read.
- Have the compliance owner decide Q2.
- Confirm or change the Q3 to Q5 defaults and the Proposals.
- Then approve G2, or run `/speckit.clarify` to record the answers.
- Do not start planning while Q1 is open.

Waiting for human decision on G2.
