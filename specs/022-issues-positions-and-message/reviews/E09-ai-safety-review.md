# E09 AI feature safety review: F-022 plan gate
Blocking findings: 3

Reviewer: E09 v2.7.0, run read-only by a reviewer agent the coordinator arranged (spec and plan feedback 2: E09 before G3, arranged by the coordinator). Branch `sdd/F-022` at `1a1b9a5`. **Observed** means read; **Inferred** means reasoned. `check_gate.py` was not run. Verdict: **not ready**, 0 critical and 3 blocking. The coordinator re-read the cited lines of `mocks/assistant/rules.ts`, `assistant/hub-assistant.configuration.yaml`, `change-requests.md` and `test-strategy.md`, and they say what is quoted below.

## Blocking
| ID | Severity | Location | Finding | Suggested fix | Requirement ID |
|---|---|---|---|---|---|
| B1 | High | `test-strategy.md:55`; `architecture/change-requests.md:13,17`; `contracts/message-library-answer-key.schema.json:93`; `mocks/assistant/rules.ts:66` | **T-ASK-01 has no data to run on.** The assistant mock answers only the questions in its own seed, matched exactly (AST-02). CR-F022-08 leaves the assistant question set, its seed and its answer key unchanged, and F-022's answer key allows `seededInto` SYS-006 only (Observed). A question answered only by a draft, in-review, discarded, earlier or retired phrase is unknown to the mock, which says "no sources found". So T-ASK-01 passes without reaching SCK-08 (Inferred). | Extend CR-F022-04 and CR-F022-08 so the generator adds assistant questions (F-028 question set, sys-009 seed, assistant answer key). Their agreed answers cite a Draft version, an In-review version, a Discarded version, an earlier approved version, a retired position and a never-approved position row. Give the expected outcome for each seeded user, audience and non-audience, and make that T-ASK-01's pass rule. | FR-035; Story 4 sc. 8; FR-030; NFR-SEC-D07 |
| B2 | High | `mocks/assistant/rules.ts:85-95`; `change-requests.md:13`; `threat-model.md:60`; `services/bff/src/assistant/source-check.ts:8,82` | **The assistant mock does not get the new draft-audience rule.** It trims answer parts by scope and sensitivity only (`maySee`, Observed). The draft-audience rule goes to F-006 and the records mock, which the assistant mock never consults. A user in scope but outside the audience gets a draft-sourced answer from the mock. The hub's read then fails `draft_audience`, so the user sees "the answer could not be shown" and a denied alert is raised. The real assistant would answer "no sources found", so the different reply shows that a hidden draft exists (Inferred). | Under CR-F022-04, add the draft-audience rule to the assistant mock's access-rule copy (AST-03/04): owner and authors, plus the named approver while In review; Discarded means nobody. Add a case: a non-audience user gets the same reply as for an unknown question, and an audience user gets `answer_withheld`. | AGENTS.md (a mock applies a copy of the access rules); P7; FR-019 |
| B3 | High | `assistant/hub-assistant.configuration.yaml:83-88`; `plan.md:292`; `research.md:54-55`; `test-strategy.md:93-95` | **The plan controls what the assistant cites, not what it may draw on.** The configuration filters `srih_positions` with "Confirmed records only. No draft" and `srih_positionversions` with "Current position versions only" (Observed). After CR-F022-02 a position has no `draft` status: `never-approved` holds draft title and type, and `retired` is new. Neither filter excludes them, no CR changes the configuration, and the sandbox list leaves this out. | Raise a CR against F-028's configuration (accepting owners: architect and product owner) that: <br>• issues a new configuration version with a CHANGELOG entry; <br>• restricts `srih_positions` to status `approved`; <br>• restricts `srih_positionversions` to the current approved version of an approved position; <br>• keeps `srih_positionreturn` and `srih_issueinteraction` out of the assistant's knowledge; <br>• adds a sandbox check that the real assistant, asked by an author, leaves out draft, never-approved and retired content. | P8; F-028 FR-013, FR-019; F-022 FR-018; NFR-AI-04 |

## Worth fixing
| ID | Severity | Location | Finding | Suggested fix | Requirement ID |
|---|---|---|---|---|---|
| W1 | Medium | `threat-model.md:53`; `plan.md:150`; `WVR-002-build-time-ai-writer.md:16-18` | "E09 review" is named as the control on generated content, but WVR-002 requires a named person to review the content before use, and the plan names no such step. | Add a content review by a named person (product owner under WVR-001), recorded like the earlier GEN reviews; E09 re-checks it at G5 | WVR-002; FR-032 |
| W2 | Medium | `research.md:173-174`; `test-strategy.md:67` | SAF-F022-01's marker list and its trigger (decision words, prices, dates) are not defined, so T-PACK-03 cannot be written test-first. | Define both in `data-model.md` or `message-library-plan.json` before G4 | SYN-SAF-04; FR-032 |
| W3 | Medium | `privacy-assessment.md:15,39`; `assistant/hub-assistant.configuration.yaml:80-82` | PA-1 leaves out that state of play reaches the assistant: only `srih_description` is excluded. | Add the AI path to PA-1. If state of play is masked, the configuration excludes it too | REG-003; FS-ACC-05; F-028 FR-011, FR-019 |
| W4 | Low | `data-model.md:386,400-401`; `tests/unit/assistant-seed.test.ts:379`; `assistant-answer-key.json` (Q-026, Q-032) | The placeholder positions become never-approved, so F-028's Q-026 and Q-032 outcomes and its recorded assumption will change (Inferred). The plan says only "re-run". | List the changed outcomes, regenerate the assistant answer key, retire the F-028 assumption, and name the accepting owner | FR-028; F-028 FR-010, SC-004 |
| W5 | Advisory | `data-model.md` §9 | No injection trap is planned in the new free text the assistant can read. | Seed one trap in an approved version or a state of play, and cite it in an assistant question | NFR-AI-08; IT-37 |

## Checked and found sound
- FR-018 and FR-035 agree with F-028 FR-013. F-022 is stricter, so there is nothing to raise under G02 (Observed).
- SCK-08 builds on SCK-06: any refused source withholds the whole answer (`source-check.ts:4-7,129-136`) (Observed).
- Draft work never changes the approved position row (ADR-F022-01) (Observed).
- No AI runs at run time in the hub or a mock. There is no new model, assistant, knowledge table or AI cost (Observed).
- A person approves every version, and nothing is sent outside the organisation (Observed).
- Return reasons and issue-interaction rows are outside the assistant's knowledge, and return comments are cleared at resubmit (Observed).
- Residency: only the build-time writer runs outside Australia, under WVR-002 and manifest decision 4 (Observed).
- Briefs get "the wording to use" only from `wording-to-use.ts` (T-WORD-01) (Observed).

## Sources used
| Path | Version |
|---|---|
| `governance/prompts/reviews/E09-ai-feature-safety-review.prompt.md` | 2.7.0 |
| `specs/022-issues-positions-and-message/spec.md` | G2 (`a09a91dedfbf`) |
| F-022 plan set (`plan.md`, `research.md`, `data-model.md`, `test-strategy.md`, `threat-model.md`, `privacy-assessment.md`, `architecture/change-requests.md`) | plan stage, 8 Dec 2026 |
| `specs/028-ask-in-plain-english/spec.md`; `assistant/hub-assistant.configuration.yaml` | merged; 1.0.0 |
| `services/bff/src/assistant/source-check.ts`; `mocks/assistant/rules.ts` | merged F-019/F-028 |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 |

INJECTION-SUSPECT: none.
