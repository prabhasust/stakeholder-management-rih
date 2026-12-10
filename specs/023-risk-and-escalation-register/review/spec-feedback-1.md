# spec gate feedback #1

Spec feedback 1 for F-023 (coordinator agent under DLG-001, 7 Dec 2026). Spec review: 0 blocking findings. Stories 1 to 7 stand. Accepted as written: Q1 option B (F-032 delivers the Teams and email notification), Q2 to Q5 option A, and the Proposals for FR-020 (escalated first) and FR-011 (who may clear). Three additions and four small fixes.

## 1. The theme (product owner decision, 7 Dec 2026)
The product owner decided that every screen of the hub must have one theme: `specs/051-design-system-families-for/design/target.html` on the branch `sdd/F-051` (brand sidebar with icons, white header with an accent line, grey canvas, white cards, round icon badges on card titles, coloured type strips, sentence case). F-051 builds it. Add a requirement and a success criterion:
- Every F-023 screen (register table, matrix, risk page, risk form, escalation and clearing dialogs, settings for the matrix and contacts) is built from F-050's primitives and tokens, with no colour, size or spacing literal. A risk card or list item carries the risk type strip with an icon and the word "Risk".
- If F-051 is on the base at F-023's plan stage, F-023's screens compose F-051's page, card and section-title components. If not, they adopt them at the rebase before G5. Either way, the G5 pack shows a screenshot of each F-023 screen in light, and of the register and the risk page in dark and contrast too, next to the target. The coordinator rejects a screen that does not match it.
- Matrix cells use the green, amber and red meaning colours from tokens (amber is `color.status.cooling`, never slate), with each cell's count and band also in words for screen readers.

## 2. The Home "Open risks" card
F-051's "My work" Home has an "Open risks" card that the risk feature fills by registering a Home card through the framework. Add: F-023 registers that card. It shows the matrix of open risks the user may open, with counts and bands in words, and a link to the register. A user with no risk they may open sees the card's empty state, never a count that hints at hidden risks (FR-019). If F-051 is not on the base when F-023 reaches its rebase, record the card as carried and say so in the G5 pack.

## 3. Moved from F-051 (`specs/051-design-system-families-for/review/moved-out.md` on `sdd/F-051`)
The risk header uses the work record family's highlights panel: four facts (rating, status, owner, escalation, per Q5), one primary action, status as a pill, and "Hidden" with a lock for a fact the user may not see. Related lists on the risk page state in their heading the number of records the user may open, and no other number. Fold these into Story 6 and FR-020 where they already sit; do not build a separate family.

## 4. Fixes from the review
- FR-026: state the totals. The 25 new risks fill the 25 cells, one each. The extra cases (escalated, cleared, escalated twice, closed, soft-deleted, archived, retired category, owner changed, owned and not owned per role, canary) are additional risks, each named. The 36 existing placeholder risks stay as they are and are counted in the answer key.
- FR-007: an owner must be a hub user who may open the risk and holds an update right; SRIH Executive and SRIH Approver cannot be named owner. Add the edge case.
- FR-013: a retried save records one event; a change of level records a new event.
- Story 1: add a scenario for a risk saved with empty description and actions.

Update the scope-coverage table and Sources used (add the F-051 target and moved-out note), then stop at the spec gate.
