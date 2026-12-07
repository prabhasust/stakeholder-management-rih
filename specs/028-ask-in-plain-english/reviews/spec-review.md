# Independent review: spec gate

Pass: 2

Blocking findings: 0

Reviewed: `spec.md` (sha256 `bd225cda…`), `clarifications-pending.md`, `checklists/requirements.md`, `review/spec-feedback-1.md`, `review/G02-NFR-DAT-10-vs-D7.md` and the G2 pack. The three hashes in the pack match the files as left (Observed). The review prompt was E01. The G1 record was relied on and not re-checked this pass.

## Earlier findings (pass 1)
| Finding | Status |
|---|---|
| Blocking: Q6 / NFR-DAT-10 undecided, no carrier | **Fixed.** `spec.md` has 0 `[NEEDS CLARIFICATION]` markers. FR-027, the coverage row, OI-01 and Q6 apply interim option A as "(assumed - pending review)". F-051 is named as proposed carrier (P-04); F-051 US6 is the Ctrl-K command bar (`features.yml` line 722). The G02 report draft exists. The D7 conflict is left with the product owner and architect, not decided in the spec. |
| "Declined" outcome wrongly said to exist in F-019 | **Fixed.** Story 6 states that the ask route, the mock and the AI query entry gain it. OI-09 names the ADR and G3 change request. |
| FR-024 missing not-in-pack person, compared pair, planted-marker prompt | **Fixed.** All three are in FR-024, Story 7 scenarios 1 and 2, and the count test (scenario 8). |
| Seven-year rule and briefing exception not restated | **Fixed.** Both are in FR-015 and FR-022. REG-006 stays a candidate (OI-10). |
| Q5 / FR-002 administrator change path | **Fixed.** The list is changed only through the existing F-005 settings, and nothing new is built. |
| Sign-out or close with a question in flight | **Fixed.** Story 1 scenario 10, FR-008 and an edge case. |
| Mechanism wording in scenarios (advisory) | Partly. See below. |

## Blocking
None.

## Worth fixing
- `governance/packs/028-ask-in-plain-english/G2-pack.md` line 86 ("Stop events: none. The NFR-DAT-10 conflict is left as a marker for G2") is stale. Line 43 and `spec.md` say there are 0 markers and Q6 is assumed. Fix: reword line 86 to say Q6 is interim option A with the conflict open in OI-01.
- `spec.md` Story 1 scenarios 7 and 9 still name the backend-for-frontend, the connector, the mock log and browser storage. These come from D12, D14 and SIM-MCK-12, so it is not a technology choice. ADVISORY: scenario 7 reads more cleanly as "the same request identifier appears in every log along the path".
- `spec.md` P-04: F-051's command bar is described as "for search and quick create". That is not shown to be keyword search across the six record types. As a labelled proposal for replanning this is acceptable, but the product owner should confirm that F-051's plan really adds that search. Otherwise NFR-DAT-10's keyword half has no carrier.

## Assumed defaults for the approver
| Item | Default applied | Contradicts a source, weakens a control or adds scope? |
|---|---|---|
| Q1 | Ask pane in the Teams tab; no Teams chat | No. It is the most restrictive option. |
| Q2 | On screen only; nothing stored | No. It matches D12 and F-019 Q6. |
| Q3 | Platform keeps text 90 days; only SRIH Compliance Reviewer reads it; reads logged | No. NFR-AI-13 is `[Proposed]`; the compliance owner confirms the reader rule. |
| Q4 | At least 5 off-topic and 5 opinion prompts | No. |
| Q5 | Suggested questions are a hub setting, changed only via F-005 | No. |
| Q6 | Interim option A; F-051 proposed for keyword search | No. It builds nothing, so it conflicts with neither NFR-DAT-10 nor D7. The conflict stays with the product owner and architect (G02 before G5). |

## Checked and found sound
- Every fix from pass 1 is in the files and nothing else in the requirements changed in a way that breaks a source. `clarifications-pending.md` is consistent with the spec (assumed=6, open=0).
- Coverage table, numbers (30 s and 90%, 50 × 4, 90 days, 768 and 1200 px, 5 + 5, 3 questions), SYS and CON touchpoints, governance flags and the AI, privacy and licence assessments remain complete and correct.
- Nothing is set live, nothing is sent outside the organisation, the pane has no write action, and no CRM or external portal is in scope.
- No human-owned file was changed by the run: `git status` shows only `specs/028-…` and `governance/packs/028-…` as new.

Verdict: Ready for human decision.
