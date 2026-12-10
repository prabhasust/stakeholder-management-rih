# Independent review: spec gate

Pass: 1
Blocking findings: 0

Reviewed: `spec.md` (sha 097e38dc4d97, matches the G2 pack), `clarifications-pending.md`, `checklists/requirements.md`, G2 pack. Gates G0 and G1 relied on as recorded; the G2 check was not run (the gate under review). Method: read the whole spec against E01 checks 1 to 9 and the specify list in `prompts/author-self-check.md`, and spot-checked the cited baseline rows (FS-MIG-01 to 07, FS-KCS-01/02, FS 2.2, FS-REG-02/10, FS-CAP-04/06, FS-ACC-02/05/07/08/09, NFR-INT-03/13, NFR-SEC-D05/D06/L03, NFR-AVL-11, SIM-CON-06, SIM-MCK-10/16, SIM-DAT-07/08, IT-21/22/107/108, SYN 9.4/9.5/9.6, SYN-SEED-01 to 06, SYN-KEY-06, catalogue SYS-005/SYS-022). The pack's counts (8 stories, 95 scenarios, 55 FRs, 5 NFRs, 13 SCs) are correct.

## Blocking
None. One decision is open by design (Q5) and is for the approver; see "For the approver". It is not an author defect: two approved sources conflict, so leaving it open is allowed by `prompts/clarify-headless.md` step 3.

## For the approver

**Q5 (FR-030) must be decided at approval.** The spec itself says Story 4 sc. 5 "cannot pass and the plan does not start" until it is. Decide A, B or C (or accept A as the interim), and have the lines in Worth fixing 1 changed in the same step.

Assumed defaults, confirmed by approving. None contradicts an approved source, weakens a control or adds scope.

| Q | Default applied | Note from review |
|---|---|---|
| Q1 | OneNote page stored as a document only on confirm | Matches FS-CAP-04. FS-MIG-05 says "as documents"; satisfied on confirm |
| Q2 | Existing AI capture path (F-020 via CON-11), no new AI service | Adds proposal kinds (issues, state of play), so E09 and NFR-AI-11/12 still apply; the spec says so |
| Q3 | Data Steward only imports and signs off; Engager exports own saved views only; Hub Admin and Support Admin never export | FS 2.2 shows "Own views" and "Config" without defining them; narrowest reading |
| Q4 | Only catalogue classes; `sys-022.json` `sensitive` plant replaced; no canaries | Follows the catalogue; ring-fenced notes and workbooks cannot be seeded (OI-04) |
| Q6 | Refresh only on the user's action, through CON-07 | Follows NFR-INT-13 |
| Q7 | At least one of each kind in the Local pack; pilot counts recorded | Same pattern as F-005, F-007, F-017 |

## Worth fixing

1. **SC-007, Story 4 sc. 2 and the first clause of FR-030 assert full parity with the screen and are not marked as depending on Q5.** SC-007 says an export holds "exactly the rows that user sees on screen". Under Q5 option A (the interim the agent suggests), restricted or `sensitive` rows and issue lists would be left out, so SC-007 would be false. Only Story 4 sc. 5 and one clause of FR-030 carry the dependency. Fix: mark Story 4 sc. 2, 3, 6, SC-007 and the "Exported workbook contents" row as subject to Q5, or word SC-007 as "exactly the rows and classes FR-030 allows"; update all of them when Q5 is decided.
2. **Story 1 sc. 9 (people in ARIA who have left) does not state the rule.** It says the row is "either Rejected with the reason the answer key gives or loaded flagged Unverified … as the answer key records". The answer key (FR-054) is a later artifact, so the requirement is defined by something not yet written, and a test compared to that key cannot show the behaviour is right. SYN 9.5 ("Stale flags; unverified") and FS-MIG-03 point to Unverified. Fix: state a default rule, mark it `(assumed - pending review)` with a Q entry, or list it as an assumption with an owner.
3. **Marker count in the pack and checklist is 1; a tool count gives 2.** `grep -c 'NEEDS CLARIFICATION' spec.md` matches line 19 (prose in Clarifications) and FR-030 (line 316). Pack sections 2 and 5 and `checklists/requirements.md` say 1. Fix: reword line 19 so the literal token appears only at FR-030, then refresh the hashes in the pack.
4. **SRIH Engager export (Story 4 sc. 1, FR-031).** "Own views" is read as "from a saved personal view of their own". Saved personal views belong to FS-RPT-06 (F-027), which is not built, so an Engager may have no way to export in this build. Fix: say what an Engager sees until F-027 merges (no export offered is the safe reading) and add it to the Q3 "if changed" row.
5. **Roadmap proposal X15, "Simulated-data watermark on every export" (carriers F-027, F-030, F-033), is not mentioned.** Fix: one line saying whether F-033 carries it (Proposal) or it is deferred to F-027 and F-030.
6. **F-014 expects F-033 to set `verified` and `source` on import (roadmap F-033 line).** FR-013 sets only the Unverified flag. Fix: say that the imported record's source is set from the batch source, or state that F-014 has no such field.
7. **Technology wording in MUST clauses.** FR-039 ("key vault", "managed identity") and FR-045 ("HTTP 429") name mechanisms. They come from the baseline (CF-05, SIM-MCK-05), so nothing is invented, but E01 check 3 prefers the plan to name them. Low severity. Fix: cite the baseline ID as the reason, or move the mechanism to the plan.
8. **OI-02 (roadmap `depends_on` lists only F-014 and F-016).** The spec is right that F-007, F-018, F-019 and F-020 are needed. `features.yml` is human-owned; a person must change it before G3.

## Checked and found sound

- Scope coverage lists every baseline ID claimed, each with an FR and scenario or an "Out" reason and carrier. FS-MIG-01 to 07, FS-KCS-01/02, S19, workflows 8.7 and 8.8, IT-21, 22, 107, 108, SYN types 14 and 17 to 20, SYN-SEED-01 to 06 and SYN-KEY-06 are present.
- Baseline numbers are restated where a requirement depends on them: 500-row alert, the 40 / 55 / 30 / 20 / 14 counts (FR-052), 10-second slow mode, 2 fault fixtures per mock, five-minute start, 18 months of notes, seven-year audit.
- Q4 matches the catalogue (SYS-005 `general`, `sensitive`, `opinion`; SYS-022 `general`, `general-personal`). Both residency fields read "<confirm tenant location; must be Australia>", recorded as OI-03.
- Q5 is a real conflict (FS-MIG-06 and FS-ACC-05 against IT-108, NFR-INT-08 and SYS-022); the author did not choose and gave options.
- Access: FR-005 and Story 1 sc. 11 limit matching to records the steward may open and reveal nothing else. Story 3 sc. 4 and Story 4 sc. 8 return "not found" for another user's notebook or workbook. FR-003 discards unmapped columns (NFR-PRV-02, REG-009).
- Nothing leaves the organisation on its own: no scheduled refresh (FR-033), no invitation for a session (FR-028), export only on a user's action to their own storage. No customer CRM, media tool or external portal. ARIA is never connected (A-01).
- AI flag is Yes and names its assessments; BI-18 and manifest decision 1 are applied (a person confirms every AI output). Injection cases are covered (FR-025, SC-013).
- Touchpoints are named by `SYS-` and `CON-` id. Every governance flag is answered, each "Yes" names its assessment, and no flag decides whether a legal obligation applies.
- Every FR names its story and scenarios; NFRs and success criteria are observable. A-01 to A-11 and P-01 to P-08 each have an owner and due gate. Facts, assumptions and proposals are kept apart, and no assumed default is presented as a person's decision.
- Pack hashes for `spec.md`, `requirements.md`, `clarifications-pending.md` and `.specify/feature.json` match the files (compared to 20 characters).
- Not run: the comparison of human-owned files against the run's base ref (the base-ref variable could not be read in the shell). I saw no sign in the spec folder or pack of an edit to a human-owned file.
