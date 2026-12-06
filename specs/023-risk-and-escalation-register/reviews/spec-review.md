# Independent review: spec gate

Pass: 3

Blocking findings: 0

The three blocking findings of pass 2 are fixed, and the fixes broke nothing that is blocking. Two small points in the new text are listed under "Worth fixing". Neither needs another round before G2.

Gates before G2: `check_gate.py --gate G1` and `--baseline` both passed in this pass (single-approver waiver WVR-001 noted).

## Earlier findings (pass 2)

| Pass 2 finding | State |
|---|---|
| Blocking 1: the seed held 4 escalated risks, not 3 | Fixed. FR-026 item 3: `RSK-TWICE` ends cleared with a note |
| Blocking 2: settings screens claimed by both F-023 and F-034 | Fixed. Removed from FR-030 and Story 6 sc. 5; the theme rule binds F-034 |
| Blocking 3: nothing decided a matrix cell's colour | Fixed. A colour level per band (FR-004, FR-026 item 1, FR-027, SC-001, A-07); an unset cell is neutral (Story 1 sc. 10) |
| Home card size not stated | Fixed (FR-031: 5 × 5) |
| Home card scenario and criterion unconditional | Fixed (Story 2 sc. 6, SC-011, FR-030). See Worth fixing 1 |
| "Hidden" header fact could not be tested | Fixed (FR-008, Story 6 sc. 1) |
| "rating" word rule missing | Fixed (FR-022, Story 5 sc. 3, SC-006, coverage row). See Worth fixing 2 |
| FR-020 count wording | Fixed |
| Assumptions row and tagged lines still "pending review" | Fixed (0 lines remain) |
| G2 pack section 4 said no review had run | Fixed (passes 1 and 2 cited) |

## Blocking
- None.

## Worth fixing
- `spec.md` FR-030, last three sentences: if F-051 is not on the base before G5, the screens stay on F-050 parts, yet the coordinator still rejects any screen that does not match the target. The target includes things F-023 does not build (the brand sidebar, the header and F-051's components), so G5 could be refused for a gap F-023 cannot close. Fix: say that in this case the comparison covers only what F-023 builds from F-050 primitives and tokens, or say that G5 waits for F-051.
- `spec.md` FR-022: "The word 'rating' MUST appear only for a risk:" is followed by a list of places that leaves out the risk form, the details and history on the risk page, and messages. A builder or test could read the list as complete and forbid the word there. Fix: say "only for a risk (for example ...)", or add those places. The ban beside a person, organisation or relationship stays as written.

## Decisions for the approver

No question is still marked `(assumed - pending review)`. Approving G2 confirms the following.

Accepted at spec feedback 1 by a coordinator agent under DLG-001:

| Item | Applied | Contradicts a source or weakens a control? |
|---|---|---|
| Q1 F-032 delivers the Teams and email notification | B | No. FS-RSK-03 is only partly met until F-032 merges |
| Q2 Contact list per level; the escalator sees a count, no names | A | No. The security lead may reopen it |
| Q3 Rating is likelihood × consequence; the matrix gives bands and colour levels | A, extended by feedback 2 | No |
| Q4 Open and Closed; an escalated risk cannot be closed | A | No |
| Q5 No next review date; the fourth header fact is escalation | A | No |
| Escalated risks first (FR-020); owner or S&E lead clears (FR-011) | Accepted | No |

Proposals no one has decided yet (G2 pack section 5):

| Proposal | Where | Contradicts a source, weakens a control or adds scope? |
|---|---|---|
| A closed risk cannot be escalated | FR-010 | No |
| An escalated risk cannot be soft deleted or archived until cleared | FR-009 | No. It narrows the FS 2.2 delete rights while a risk is escalated |
| Choosing the current level records no event | FR-013 | No |
| An unset cell shows "No band set"; a band without a colour level is refused | FR-004 | No |
| The matrix follows the table's filters; likelihood across, consequence up | FR-020 | No |
| A crowded cell shows the first page and links to the table | Edge cases | No |
| Without F-051, screens stay on F-050 parts | FR-030 | No. See Worth fixing 1 |

## Checked and found sound
- SHA-256 of `spec.md`, `checklists/requirements.md`, `clarifications-pending.md` and `.specify/feature.json` match section 1 of the G2 pack. Both feedback files match "Sources used", as do `setting.schema.json` and `tokens.ts`.
- All the decisions in spec feedback 2 are in the spec.
- FR-026 names 16 additional risks, so 25 + 16 + 36 = 77, with exactly 3 escalated. One of the 3 is within 7 days of T, which matches SYN 9.4.
- `color.status.good`, `color.status.cooling` and `color.status.risk` exist in `packages/design-tokens/tokens.ts`.
- The widths, contrast ratios and timing targets restated in NFR-001, NFR-002 and the new scenarios match FS 9.7, NFR-UX-03, NFR-PERF-02 and NFR-PERF-03.
- `spec.md` has no line tagged "pending review".
- `git status` shows changes only to F-023's spec folder and its G2 pack. No human-owned file was changed.
- Not checked in this pass: the two files on branch `sdd/F-051` (target and moved-out note) were not re-read or re-hashed.
