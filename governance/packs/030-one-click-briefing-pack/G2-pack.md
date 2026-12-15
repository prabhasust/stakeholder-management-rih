Needs input

# G2 pack — F-030 One-click briefing pack — prepared by agent for human review

Addressed to the product owner (also security lead and compliance owner under waiver WVR-001). Revision 2, 2026-12-08: applies `specs/030-one-click-briefing-pack/review/spec-feedback-1.md`.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/030-one-click-briefing-pack/spec.md` | `b13c02e60d9ffe156c2e0e6e3f1e2843cd01d9a658e9b1dd7d033d72ab772aff` |
| `specs/030-one-click-briefing-pack/checklists/requirements.md` | `f6d8b28275bd174c921362c8adccdbbaffb9daf181944cdb0da4a706a020d157` |
| `specs/030-one-click-briefing-pack/clarifications-pending.md` | `744634a16396a3285e909f7b72bc7eb31404479adef863a8410de78c2469e6e7` |
| `.specify/feature.json` | `3fa6cf20846da155ead7cc7b80082c1cb5aaceaafa23fc0593b64a8b4d723f3b` |

## 2. Summary in five lines

- **Brief me** on a person, organisation or issue gives seven sections and "Points to note", by direct links only. Briefing from a calendar invite waits for F-018.
- Every line shows its source. **Open source** appears where the record's page exists; otherwise "No page yet".
- An AI line is dropped if any of its sources fails. The AI log holds references, never text.
- **Packs are not saved.** A person with the right marks a pack Reviewed and downloads Word or PDF, marked with its sensitivity. No access right is added.
- 8 user stories, 36 FRs, 4 NFRs, 15 success criteria.

## 3. Please look at these before approving

| # | Result of applying your decisions | To change it |
|---|---|---|
| 1 | **Saving is dropped** (B3's condition): records are team-owned, so the store would give a saved pack to every cleared colleague | Q7 |
| 2 | **Organisation packs are nearly empty**: nothing links an interaction, commitment, risk, issue or position to an organisation | Q8 (the author suggests option B) |
| 3 | **An Engager can rarely export**: links and position versions have no responsible person, so they are not "own" | Q9 |
| 4 | **Executives and Approvers get no AI lines and no export** | Q10 |
| 5 | An AI log entry in the subject's scope may hold the identifier (not the text) of a record from another scope | RN-5 |
| 6 | The status point (Cooling, At risk) is a hidden field, so only column-profile holders see it | A-07 |
| 7 | The FR-006 table of link paths needs your confirmation (B5) | A-11 |

## 4. Feedback items

| Item | Where applied |
|---|---|
| B1 role rights | FR-033; Story 3 scenario 9; Story 5 scenarios 5 to 7. No saved packs are seeded |
| B2 every source must pass | FR-010, FR-020; Story 3 scenario 3; Story 4 scenario 9 |
| B3 scope and privacy | FR-019 (not saved; your scope rule is kept there for if saving returns) |
| B4 AI log | FR-012; Story 3 scenario 6; Compliance Reviewer claim removed |
| B5 what goes in a pack | FR-006 table; Story 1 scenarios 10, 11 |
| B6 wait for F-018 | Story 2, FR-002, FR-003; coverage marked carried; OI-F030-01 |
| B7 Open source | FR-036, FR-001; FS-BRF-01 and FS-BRF-07 marked Partial |
| Read logging; badge; retired position | FR-034, FR-035, FR-020 |
| Filter case in seed key | FR-028 |
| Schema change flag; long packs | OI-12 (only if saving returns), OI-11; edge case |
| FS-DM-05 and Stakeholder roles | FR-004 |
| Preview and dropped §12.2 parts | FR-031; Story 5 scenario 9 |
| Coverage rows; invitee matching | Coverage table; FR-003; Story 2 scenario 6 |

## 5. Review results

- Independent review pass 1: 7 blocking findings. Revision 2 has **not** been independently reviewed.
- **Observed**: `check_gate.py --gate G1` passed on 2026-12-08 after the edits.
- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 9 "(assumed - pending review)" mentions (the label definition and Q7 to Q10). `clarifications-pending.md` ends `assumed=4 open=0`.
- **Not run**: the traceability script. Coverage was checked by reading (**Inferred**).

## 6. Assumptions and open items

- Assumed defaults: Q7 to Q10. Assumptions to note: A-07, A-11 to A-17.
- For you: OI-F030-01 and OI-F030-02 (`features.yml`).
- For the plan: OI-02 (the assistant request changes F-019 FR-015), OI-11 (`srih_aisuggestion` schema), OI-05.
- Others as listed in the spec: OI-01, OI-03, OI-04, OI-06 to OI-10, OI-12.

## 7. Agent self-check

- Edited the spec, clarifications, checklist notes, `review/impact.md` and this pack. No human-owned file was edited; nothing was committed.
- Ran the specify list in `prompts/author-self-check.md`.
- Stop events: none. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Decide Q7 to Q10, above all Q8, and confirm the FR-006 table. Then approve G2, or ask for a second independent review first.

Waiting for human decision on G2.
