Needs input

# G2 pack — F-030 One-click briefing pack — prepared by agent for human review

Addressed to the product owner (also security lead and compliance owner under waiver WVR-001). Revision 3, 2026-12-15: applies `specs/030-one-click-briefing-pack/review/spec-feedback-2.md`. Revision 2 applied feedback 1.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/030-one-click-briefing-pack/spec.md` | `9d5442aed7e6031eb4c1f0c214eea2388e678a8eda63c1bcabbbba8c807554b2` |
| `specs/030-one-click-briefing-pack/checklists/requirements.md` | `5a7a1a5e804ba749d4464b43838a9073e5340d6bf687c9100b054462ce5fb14f` |
| `specs/030-one-click-briefing-pack/clarifications-pending.md` | `f2b442f526ad658d63b7e3264db5b4244cd127d7126b3c83724b097fb3f7558e` |
| `.specify/feature.json` | `3fa6cf20846da155ead7cc7b80082c1cb5aaceaafa23fc0593b64a8b4d723f3b` |

## 2. Summary in five lines

- **Brief me** on a person, organisation or issue gives seven sections and "Points to note", by direct links only. Briefing from a calendar invite waits for F-018.
- Every line shows its source. **Open source** appears where the record's page exists; otherwise "No page yet".
- An AI line is dropped if any source fails, **or if any source is more restricted than the log's target** (the subject). The AI log holds references, never text, and never the identifier of a more restricted record.
- When no AI line is shown, Relationship history is built **from records**: first and latest contact and a count by type, after access filtering.
- **Packs are not saved.** The service, not the browser, decides a pack is Reviewed. A person with the right downloads Word or PDF. No access right is added.
- 8 user stories, 37 FRs, 4 NFRs, 15 success criteria.

## 3. Please look at these before approving

| # | Result of applying your decisions | To change it |
|---|---|---|
| 1 | **Saving is dropped** (Q7, confirmed) | - |
| 2 | **Organisation packs are nearly empty**, stated in the spec (Q8, confirmed) | - |
| 3 | **An Engager's exportable pack will usually be thin**, stated in the spec (Q9, confirmed) | - |
| 4 | **Executives and Approvers get no AI lines and no export**; they get the "From records" history of FR-037 (Q10, confirmed). FS-BRF-06 is Partial; a records-only export is OI-14 | - |
| 5 | **N1, most restrictive**: an AI line is shown, and logged, only when every source is no more restricted than the log target in scope and level. Otherwise it is left out and no entry holds that source's identifier. Cost: some AI lines are never shown (FR-010, FR-012, RN-5; Story 4 scenario 12) | - |
| 6 | The status point (Cooling, At risk) is shown only to column-profile holders (A-07, confirmed) | - |
| 7 | The FR-006 table of link paths (A-11, confirmed) | - |
| 8 | New open items for the plan and later: OI-13 (how the service knows a pack is Reviewed with nothing kept), OI-14 (records-only export) | Your view |

## 4. Feedback items (pass 2)

| Item | Where applied |
|---|---|
| N1 AI log can reveal restricted records, option (a) | FR-010, FR-012, RN-5; Story 4 scenario 12; this pack section 3 row 5; FR-027, FR-030 (test data and key) |
| N2 Relationship history without AI | FR-037 (new); FR-006 table; FR-023, FR-024; Story 1 scenario 12; Story 3 scenario 9; Story 6 scenarios 1, 3; Story 4 scenario 12; FR-027 answer key; FR-030 data |
| Story 2 narrative | "and their organisations" removed |
| FR-018, FR-020 service decides Reviewed; AI wording only as confirmed text of lines the service produced; direct-call scenario | FR-018, FR-020; Story 5 scenario 11; OI-13 |
| FS-BRF-06 Partial | Coverage row; OI-14; no records-only export added |
| Q7, Q8, Q9, Q10 confirmed; thin packs stated | Clarifications; RN-2 to RN-4; FR-006; FR-033; `clarifications-pending.md` |
| A-11, A-07 confirmed | Assumptions table |

## 5. Review results

- Independent review: not repeated since pass 2. Revision 3 has **not** been independently reviewed.
- **Observed**: `check_gate.py --gate G1` passed on 2026-12-15 after the edits.
- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and one "(assumed - pending review)" mention (the label definition). `clarifications-pending.md` ends `assumed=0 open=0`.
- **Observed**: the traceability script reports FAILED only because `tasks.md` does not exist yet, which is expected at the spec stage; it lists FR-037 as a requirement without a task. Coverage was otherwise checked by reading (**Inferred**).
- Tests: planning only, no test suites (WVR-E2E-01).

## 6. Assumptions and open items

- Assumptions to note: A-12 to A-17 (A-07 and A-11 confirmed).
- For you: OI-F030-01 and OI-F030-02 (`features.yml`); OI-14.
- For the plan: OI-02, OI-11, OI-05, OI-13.
- Others as listed in the spec: OI-01, OI-03, OI-04, OI-06 to OI-10, OI-12.
- Reviewer note: N1 says "no more restricted … in scope". The spec reads this as: every colleague who may read the log entry may also read the source's scope. Say if you want a narrower reading.

## 7. Agent self-check

- Edited the spec, clarifications, checklist notes, `review/impact.md` and this pack. No human-owned file was edited; nothing was committed.
- Ran the specify list in `prompts/author-self-check.md`: coverage table updated, every new requirement has a scenario, no marker left, no default shown as a decision, pack hashes match the files.
- Stop events: none. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Approve G2, or ask for a further independent review of FR-037 and the N1 rule first.

Waiting for human decision on G2.
