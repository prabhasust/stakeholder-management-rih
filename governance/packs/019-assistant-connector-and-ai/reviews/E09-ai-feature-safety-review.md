# E09 AI feature safety review: F-019, plan gate (G3)

Independent read-only reviewer, run by the coordinator on 5 Dec 2026 (prompt E09 v2.7.0). Baseline hash check not run by the reviewer (no shell).

**Blocking findings: 0.** Verdict: ready for decision; every gap concerns later sandbox or live use, or thin tests.

| ID | Severity | Location | Finding | Fix | Requirement |
|---|---|---|---|---|---|
| E09-01 | Medium | data-model §12; connector-specification §8, §12 | Sandbox gate checks location only, not that cross-region data movement is off | Add it to OI-02, the gate and the checklist | NFR-AI-01, MS-27 |
| E09-02 | Medium | threat-model A-04, A-07; ADR-F019-05; T-WRT-01 | Platform-side agent tools and actions not covered (LLM06) | Threat row, checklist item, sandbox Dataverse unchanged check | FS-ASK-06, FS-AIG-05, BRU-12 |
| E09-03 | Medium | plan "Later features"; threat A-03; answerText | F-028 safety duties have no carrier; rendering rule missing | Open item for F-028; plain-text rule in the contract | NFR-AI-04, NFR-AI-10, FR-005 |
| E09-04 | Low | T-INJ-01 | One trap only; no question-text injection test | Cover all traps plus a question case | NFR-AI-08, FR-022 |
| E09-05 | Advisory | data-model §12 | Sandbox gate flags are self-declared | Record who set each flag and against which record | FR-014, FR-015, FR-023 |
| E09-06 | Low | threat D-02 | Wrong test cited | Cite T-LOG-03 | NFR-INT-03 |
| E09-07 | Advisory | connector-specification §10 | Uncited content passes the source check | List as unprovable in simulation; add to sandbox criteria | NFR-AI-05, FS-ACC-06 |
| E09-08 | Advisory | FR-004 / DEC-F019-05 | A withheld answer weakly signals existence when trimming fails | For the security lead's confirmation before G5 | FS-ACC-04 |

Checked and found sound: E09 checks 1 to 10 (no product prompt; input and output filtering; role and cost limits; human oversight, Auto refused; only what the user may see with sources and AI label; Australia, no training, no web search; no write path; approval records flagged to G7; content treated as data; AI off and unavailable states). INJECTION-SUSPECT: none acted on (trap text in spec Story 4 scenario 17 is labelled test data).

Decided in plan feedback 2 (items 12 to 19).
