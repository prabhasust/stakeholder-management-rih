# Independent review: spec gate

Blocking findings: 0

Pass: 3. Reviewed `spec.md` (SHA-256 `9d5442aed7e6…`), `clarifications-pending.md` (`f2b442f526ad…`), `checklists/requirements.md` (`5a7a1a5e804b…`) and G2 pack revision 3, against E01, the specify list in `prompts/author-self-check.md` and the pass 2 decision (`review/spec-feedback-2.md`). Verdict: **ready for human decision**. Both pass 2 blocking findings are fixed. The fixes broke nothing that blocks. One new point is worth fixing.

## Blocking
- None.

## Worth fixing
- `spec.md` FR-020, Story 5 scenario 11, with A-06 and Story 3 scenario 4: the text of an **edited** AI line has no rule. FR-020 lets AI wording come from the browser "only as the confirmed text of lines the service produced" and refuses any other. An edited line is wording a person wrote, so it is not text the service produced. A build that follows FR-020 literally either refuses every edited line at export or accepts any text the browser sends. Fix: say how edited wording reaches the file. For example, the service takes the edit itself (the `edited` log entry is already its request) and later accepts only that text, plain characters, with the line's original sources. Record the choice in OI-13, which already covers how the service knows what was confirmed. Add one edited-line case to Story 5 scenario 11.
- `spec.md` Story 1 scenario 12 says each cause has its own scenario, but Story 6 scenario 1 covers two causes (AI switched off, and the field mode Off). Split it, or say one scenario covers both. FR-027 asks the answer key for each cause, so the key will need both either way.
- G2 pack section 5 says the traceability script lists FR-037 as a requirement without a task. That is expected at this stage, but make sure the tasks stage gives FR-037 its failing test first.

## Earlier findings (pass 2)

| Finding | Result |
|---|---|
| N1 AI log can reveal restricted records | Fixed, option (a): FR-010, FR-012, RN-5, pack section 3 row 5; Story 4 scenario 12 (a Sensitive source cited by a General subject, no trace in the log for a General-only colleague); FR-027 and FR-030 give the key and data. The line is left out before any entry is written, with no "denied" entry (the reader may open the source). Consistent across all five places |
| N2 Relationship history without AI | Fixed: FR-037, FR-006 table row, FR-023, FR-024; Story 1 scenario 12; Story 3 scenario 9; Story 6 scenarios 1 and 3; Story 4 scenario 12; FR-027 key per cause; FR-030 data (two types, one the General-only user may not open, so counts differ by reader). "None recorded" only when the reader may open no interaction |
| Story 2 "and their organisations" | Fixed |
| FR-018, FR-020 service decides Reviewed | Fixed: service prints reviewer and date; browser claims refused; direct-call scenario added (Story 5 scenario 11). The how-to-know-with-nothing-stored question is named in OI-13 for the plan. See the edited-line point above |
| FS-BRF-06 coverage | Fixed: Partial, OI-14, no records-only export added |
| Q7 to Q10, A-07, A-11 | Confirmed and recorded as decided; Q8 and Q9 "thin pack" statements are in RN-2, RN-3, FR-006 and FR-033 |

## Assumed defaults for the approver

None remain. Q7 to Q10 are decided (SF2-F030). Assumptions still open for confirmation by approving: A-12 to A-17 (A-12, A-13, A-15, A-16 at G2). Pack note 6 asks you to confirm how "no more restricted … in scope" is read for the AI log: the sound reading is that every colleague who can read the log entry can also read the source's scope and level.

## Checked and found sound
- `check_gate.py --gate G1` passes (run in this review). G2 was not run, as it is the gate under review.
- The G2 pack's four file hashes match the files (recomputed). The pack's 37 FRs, 8 stories and 4 NFRs match the spec. No `[NEEDS CLARIFICATION]` marker is in the spec.
- Manifest decision 1 is applied: no Auto and no export before review. Executives and Approvers get no AI line, review or export. No access right is added, and nothing is sent outside the hub.
- The FR-006 table, A-07 and the coverage table agree with FR-037 and with each other. Every new requirement has a scenario.
- No instruction aimed at the reviewer was found in the material read.
- Not checked: the "Sources used" hashes were not re-computed; design system §12.2 is on another branch and was not compared.
