# Independent review: spec gate

Pass: 2
Blocking findings: 0

Reviewed: `spec.md` (sha 92cc668ae574, matches the G2 pack), `clarifications-pending.md` (874390e192e9), `checklists/requirements.md` (d9a9b9f4dca4), `review/spec-feedback-1.md`, `review/impact.md`, the G2 pack. Gates G0 and G1 relied on as recorded; the G2 check was not run (the gate under review). I did not re-run the baseline spot checks of pass 1; I read the changed text and checked what the fixes touched.

## Blocking
None. Q5 is now an interim (option A, "interim, owner to decide A or B") with no open marker. Applying the most restrictive option and labelling it as interim does not contradict an approved source or weaken a control.

## Earlier findings (pass 1)
| # | Finding | Status |
|---|---|---|
| 1 | SC-007, Story 4 sc. 2, FR-030 not marked as following Q5 | Fixed. SC-007, sc. 2, sc. 5, sc. 6, FR-030, the "Exported workbook contents" row and the touchpoint row now say "Q5 interim" |
| 2 | Story 1 sc. 9 leaver rule undefined | Fixed. Rejected with "person has left", not loaded; FR-004 and A-12 (owner and due gate given) |
| 3 | Marker count 2 against pack's 1 | Fixed. `grep` finds 0 markers in `spec.md` and `requirements.md`; pack and `clarifications-pending.md` say 0 |
| 4 | Engager export before F-027 | Fixed. Story 4 sc. 1 and FR-031: no export offered until saved views merge; Q3 "what changes" row says so |
| 5 | Roadmap proposal X15 not mentioned | Fixed. Story 4 sc. 11, P-09, coverage row |
| 6 | F-014 `source` / `verified` on import | Fixed. FR-013 sets the record source from the batch source and states F-014 has no field today; "Record source" row in Data table |
| 7 | Mechanism wording in FR-039, FR-045 | Fixed. Both cite the baseline IDs (CF-05, CF-18, SIM-MCK-05) |
| 8 | OI-02 `depends_on` | Noted in the spec as OI-02 (before G3); `features.yml` not edited by the run. Needs a person before G3 |

## Worth fixing
1. **The pack's scenario count is stale.** `G2-pack.md` line 26 says 95 acceptance scenarios; `spec.md` now has 96 (Story 4 sc. 11 was added for X15). FR (55), story (8) and success criteria (13) counts are right. Fix: change 95 to 96 in the pack and refresh nothing else.
2. **Opinion-class content from the S&E master spreadsheet conflicts with Q4.** Story 6 sc. 16 seeds the S&E master spreadsheet "with comments and colour coding", and the Data table (line 493) lists "any notes column" as `opinion` in a migration row. SYS-022 carries only `general` and `general-personal`, FR-034 says columns of other classes are not read on import, and FR-049 says no workbook item is above those classes. As written, comments are either seeded (breaking FR-049, SC-011) or dropped on import (then the staged notes column can only come from the ARIA file). Fix: state which; for example, comments are seeded only as `general` text, or they are discarded on the spreadsheet path, and say so in Story 1 sc. 2 and the answer key (FR-054).
3. **Typo in the SYS-022 touchpoint row** (line 512): "`general`, `general`, `general-personal`". Fix: "`general`, `general-personal`".
4. **OI-04 and OI-05 are marked due "G2".** They are for the approver, not the author. OI-05 (Q5) is the one that matters: approving G2 with the interim in place means the plan builds option A, and a switch to B later changes FR-030, Story 4 sc. 2, 5, SC-007 and the catalogue first. Make sure the approver reads it that way.

## For the approver: assumed defaults (confirmed by approving)
| Q | Default applied | Note |
|---|---|---|
| Q1 | OneNote page stored as a document only on confirm | Matches FS-CAP-04 |
| Q2 | Existing AI capture path (F-020 via CON-11); no new AI service | E09 and NFR-AI-11/12 still apply; the spec says so |
| Q3 | Data Steward only imports and signs off; Engager no export until F-027; Hub Admin and Support Admin never export | Narrowest reading of FS 2.2 |
| Q4 | Only catalogue classes; `sys-022.json` `sensitive` plant replaced; no canaries | Ring-fenced items cannot be seeded (OI-04) |
| Q5 | **Interim A**: export and refresh carry only `general` and `general-personal`, with a left-out note | Not a decision; owner decides A or B. Restricts, does not widen |
| Q6 | Refresh only on the user's action, through CON-07 | NFR-INT-13 |
| Q7 | At least one of each kind in the Local pack; pilot counts recorded | Same pattern as F-005, F-007, F-017 |
| A-12 | Leaver row rejected, not loaded as Unverified | Narrower reading of SYN 9.5; widening it adds loaded records |

None contradicts an approved source, weakens a control or adds scope.

## Checked and found sound
- The fixes did not break other text: Story 4 sc. 5 tests option A, sc. 6 applies the same limit to refresh, and FR-033 refers to FR-030. FR-031 and Story 4 sc. 1 agree. FR-013 matches Story 2 sc. 4 to 6 and the Key Entities rows.
- The Q5 text states both sources, both options and the owner; nothing was chosen on the owner's behalf.
- Nothing leaves the organisation on its own; the AI flag is Yes and names its assessments; no governance flag decides a legal obligation.
- Pack hashes for `spec.md`, `requirements.md`, `clarifications-pending.md` and `.specify/feature.json` match the files (20 characters compared). The pack and `clarifications-pending.md` count assumed = 6, interim = 1, open = 0, which matches `spec.md`.
- Human-owned files: the run's base ref was not compared; the changed paths in `git status` are all under the feature folder and its pack.
