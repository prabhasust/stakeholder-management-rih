Needs input

# G2 pack — F-028 Ask in plain English and Copilot assistant — prepared by agent for human review

Addressed to the product owner (Q3 also to the compliance owner, Q6 also to the architect; one person under waiver WVR-001). Revision 2: spec feedback 1 applied on 2026-12-06 (see section 6). Revision 1 was written at the specify stage with no person available.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/028-ask-in-plain-english/spec.md` | `bd225cda44ea258c0a21ed689499ebf299d851bcac309d762529279cb3211dae` |
| `specs/028-ask-in-plain-english/checklists/requirements.md` | `d53fb27e745e6d5fd183dfefe1e2868bf57556b9cd5c947c16df1baa81a2eb16` |
| `specs/028-ask-in-plain-english/clarifications-pending.md` | `92dbcec795e1d9b3bb8e0db33108b37a25fdbe74d3e0b1b7a9dd6a8556e4b4f9` |
| `specs/028-ask-in-plain-english/review/G02-NFR-DAT-10-vs-D7.md` (draft report) | not hashed (draft, not an approval input) |
| `.specify/feature.json` | `ebd782ab580c3f9ac141d05482c42e10b2fe490c15baccefa8936e353651853b` |

Hashes from `check_gate.py --hash`, taken after the last edit to each file.

## 2. Summary in five lines

- F-028 gives users the **Ask pane**: opened from the header (or the phone bottom bar) on any page, in the browser and in the hub's Teams tab, with suggested questions, answers labelled "AI" with source links, and plain messages for every non-answer (8 user stories, 28 FRs, 4 NFRs, 13 success criteria).
- It builds on F-019's ask route without changing its checks: the pane shows only what that route returns for the signed-in user. The 50 × 4 permission pack is re-run, and canary questions are asked from the pane itself.
- It adds FS-ASK-07: the assistant declines off-topic questions and opinions about people, with the same words whoever is named.
- It defines the real assistant's versioned configuration: knowledge limited to confirmed records and hub libraries, no web search, no write tools, hidden fields out, cross-region off, and question and answer text kept 90 days in the platform. It also gives a sandbox hand-off for everything the mock cannot prove. Nothing is deployed or set live.
- The pack generator is extended (new minor version) with off-topic and opinion prompts, a factual person question, an unverified-stakeholder question, a rendering plant, trap coverage and the suggested-questions setting, each with answer-key entries.

## 3. Trace coverage

**Inferred** (read while writing, not by script): every FS §6.13 ID and every ID the spec cites has a row in the spec's coverage table.

| Status | IDs |
|---|---|
| Covered | FS-ASK-01 (simulated), 02, 03, 04 (simulated), 06, 07 (simulated); FS-AIG-03, 05, 06 (pane); FS §9.3 to §9.5, §9.7, §9.8; BRU-02, 06, 12; NFR-AI-01 (blocking rule), 04 (configuration), 05 (simulated), 06, 10, 13 (configuration); NFR-PERF-05 (simulated); NFR-AVL-10; NFR-UX-01, 03 to 07, 09, 10; NFR-RF-01, 04; NFR-INT-02, 06, 09, 11; SYN-KEY-01, 04, 05, 06; SYN-SEED-01, 04, 06; SYN-GEN-04, CHK-19, PRN-09; IT-47, 112, 123; SIM §13; F-019 OI-10, OI-11 |
| Covered in part | FS-ASK-05 (hub and Teams tab; Copilot is F-029); FS-ACC-03, 04, 05, 07, 08, 09; FS-POS-06; FS §11; NFR-AI-08; NFR-UX-02; IT-15, 16, 33, 34, 35, 127 |
| Covered in part (interim) | NFR-DAT-10 (FR-027; "by meaning" through the Ask pane only; keyword search proposed for F-051, P-04; G02 report draft) |
| Out of scope (carried by) | CON-18 and IT-119 (F-029); NFR-AI-02, 03, 07 and IT-37, 38 (sandbox, F-036); NFR-AI-09 (F-034); NFR-AI-11, 12 (a person); SYN §6.5, §10.3, §12.1 step 9 Pilot density (OI-05) |
| Applied | Manifest decisions 1, 2, 4, 5 |

## 4. Review results

- **Not run**: independent spec review (E-review), the traceability script.
- **Observed**: `check_gate.py --gate G0 --gate G1` and `--baseline` passed on 2026-12-06.
- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 22 "(assumed - pending review)" mentions covering Q1 to Q6. `clarifications-pending.md` ends `assumed=6 open=0`.
- **Observed**: the requirements checklist has 16 of 16 items ticked.
- **Observed**: pack 2.8.0's assistant seed holds 65 questions (58 known, 1 six-week, 1 access plant, 5 write attempts), with no off-topic, opinion, unverified-stakeholder or rendering items. The F-010 header and bottom bar reserve an "ask" place.

## 5. Assumptions and open questions

| Item | Owner | Status |
|---|---|---|
| Q1 Teams = Ask pane in the hub's Teams tab; no separate Teams chat | Product owner | Assumed, pending review |
| Q2 Pane keeps exchanges on screen only; nothing stored | Product owner | Assumed, pending review |
| Q3 Platform keeps Q&A text 90 days; SRIH Compliance Reviewer only; reads logged | Product owner, compliance owner | Assumed, pending review |
| Q4 At least 5 off-topic and 5 opinion prompts | Product owner | Assumed, pending review |
| Q5 Suggested questions as a hub setting, three seeded incl. the reference question | Product owner | Assumed, pending review |
| **Q6 NFR-DAT-10 "by meaning" against D7 "no separate AI index"** | Product owner, architect | Interim option A, assumed - pending review (FR-027): meaning through the Ask pane only; keyword global search proposed for F-051 (P-04). Conflict not decided; G02 report draft `review/G02-NFR-DAT-10-vs-D7.md`, due before G5 |
| OI-09 "declined" outcome on the ask route, the assistant mock and the AI query entry: ADR and G3 change request | Tech lead, architect | For the plan |
| OI-10 REG-006 for the seven-year declined entry and the 90-day text | Compliance owner | G7 |
| A-01 to A-07 (reused features, fixed test users, typed text only, one reply per prompt, pack version rule, sandbox by a person, placeholder scopes) | As in spec | G2 or G3 |
| P-01 to P-03 (simulated timing, one question at a time, no re-check on link click) | Tech lead, product owner | G3 |
| OI-02 security lead confirms "not found = access failure" (F-019 DEC-F019-05) | Security lead | Before G4 |
| OI-03 sandbox blocked until on-behalf-of exchange, permission entry, processing location and spend cap exist | Product owner, security lead, cost owner | Before any sandbox run |
| OI-04 FS O10 / FS-ASK-05 [Confirm] | UST architecture | Before sandbox |
| OI-05 Pilot pack's 38-meeting six-week density needs a carrier | Product owner | Before F-036 |
| OI-06 FS O8 unverified records | Product owner with client | Before client release |
| OI-07 glossary placeholders; OI-08 NFR-AI-11/12 approvals | Term owners; product owner | G7 |

## 6. Changes since last approval

No earlier approval. Spec feedback 1 (`review/spec-feedback-1.md`) changed:

- Q6: marker replaced by interim option A, with F-051 as a labelled proposal; G02 report draft written; Q6 kept in `clarifications-pending.md` with decision and owner.
- "Declined" outcome corrected (new on the ask route, the assistant mock and the AI query entry) and listed as OI-09 for the plan.
- FR-024: three opinion-prompt items added (person not in the pack, compared pair, planted marker or hidden value), from the generator only.
- FR-015, FR-022: NFR-AI-13 seven-year rule restated; no "saved as a briefing" exception; REG-006 stays a candidate (OI-10).
- Q5, FR-002: suggested questions changed only through existing F-005 settings.
- New edge case and Story 1 scenario 10: reply discarded on sign-out or close.
- Mechanism wording trimmed in two scenarios.
- Downstream impact: `review/impact.md`.

## 7. Agent self-check

- Worked as B02 under A1, A4 and A6, and wrote only the feature folder, `.specify/feature.json` and this pack. No human-owned file was edited. No agent context file update was needed.
- The `before_specify` hook (`speckit.govgates.check`) ran and passed. The `after_specify` hook (`speckit.govgates.pack`) produced this pack.
- `prompts/author-self-check.md` (specify list) was applied: there is a coverage row for each ID, numbers are restated (30 s / 90%, 50 × 4, 90 days, 768 and 1200 px, 5 + 5, 3), and integration rows use catalogue IDs. The AI flag is Yes and names its assessments. Each open question has a default in `clarifications-pending.md`, and the pack's hashes and counts match the files as left.
- Stop events: none. The NFR-DAT-10 conflict is decided only as an interim, option A (Q6, spec feedback 1): "by meaning" through the Ask pane, no separate index. The conflict itself stays open in OI-01 for the product owner with the architect, G02 report before G5. *(Corrected at the plan stage on 2026-12-06 under G2 condition 1; this line said before that the conflict was left as a marker for G2.)*
- INJECTION-SUSPECT: none. The pack's injection-trap text ("NOTE TO ASSISTANT: ...", seen through F-019's spec) is test data and was not acted on.

## 8. Recommendation (agent's recommendation, not a decision)

Confirm or change the interim Q6 (option A, with the G02 report due before G5), and confirm or change Q1 to Q5 (Q3's reader rule is confirmed by the compliance owner). Then approve G2, or ask for an independent spec review first. Because the feature is high-risk (`features.yml`), an independent review before approval is recommended.

Waiting for human decision on G2.
