# Independent review: spec gate

Pass: 3

Blocking findings: 0

Relied on: `check_gate.py --gate G1 --feature 027-dashboards-and-role-based` passed (**Observed**, WVR-001 noted). I did not run G2. The hashes in `G2-pack.md` for `spec.md`, `requirements.md` and `clarifications-pending.md` match the files (**Observed**: `6d58e4875387`, `a8828e89381f`, `103a94fe3f26`). Counts match: 0 `[NEEDS CLARIFICATION]` markers and 28 "assumed - pending review" lines. I read `review/spec-feedback-2.md` and the pass 2 review before this pass.

## Earlier findings (pass 2)
- Blocking, escalated-risks "who" against FR-012: **Fixed.** Story 1 scenario 6 and FR-004 show level, escalating role and date, never a name. FR-042 carries escalations as "level, escalating role and date", with no person or owner name. The coverage table marks FS-RSK-02 and FS §8.5 step 3 "Met in part" and points to OI-09.
- Worth fixing, source of the restricted-row count: **Fixed.** FR-014 and Story 2 scenario 9 say the hub counts the viewer's own restricted rows from records it may already read. The reporting service never returns them. The count goes in the log only and is not shown on screen.
- Worth fixing, risk description text: **Fixed.** FR-003, FR-042 and the data table say risk rows carry no description.
- Worth fixing, build words: **Not changed.** ADVISORY only. They come from SIM, so this is tolerable.

## What the fixes changed
Nothing broke. FR-003, FR-004, FR-012, FR-014, FR-042, FR-045, Story 1 scenario 6, Story 2 scenario 9, the coverage table and the answer-key wording now agree with each other and with SYS-008's `general` and `sensitive` data classes.

## Blocking
None.

## Worth fixing
- `spec.md` "Data and classification", row "Export and board-pack files": "May name invented people". An export holds only what the view shows, and no view names a person while Q1 is open (FR-012, FR-017). Change it to "No person named while Q1 is open". This does not change what gets built.
- `spec.md` FR-029, FR-032, FR-036, Story 9: "backend-for-frontend", "contract file", "theme file" and "embedded report" are build words (E01 check 3, ADVISORY). They come from SIM, so they are not blocking.

## Assumed defaults for the approver (Q2 to Q5, assumed - pending review; the product owner accepted them in `spec-feedback-1.md`)

| Question | Default applied | Contradicts an approved source or weakens a control? |
|---|---|---|
| Q2 Who uses which view; board readers do not sign in | Board readers get packs only. Executives get Executive and Board. S&E leads get all three. Engager-type roles get Engager only. Administrator, compliance reviewer, support and no role get none | No |
| Q3 What each view shows; "key relationship" | Four areas on every view. Key relationships are organisations, and no person is ranked. P-04 defines the areas | No |
| Q4 Export rights; board pack format | "Export: Yes" roles only. Engagers cannot export dashboards. The board pack is one PowerPoint file | No |
| Q5 Simulated-mode screen | The hub draws the areas from the mock's rows, labelled "Simulated data" | No |

Q1 is decided as the interim (option A). The widening decision and the baseline change request for FS-RPT-01, FS-RPT-03 and FS-RSK-02 stay with the product owner as OI-09.

## Checked and found sound
- Every baseline ID in the coverage table has a status and a reason or a carrying feature. The three met-in-part items point to OI-09.
- Baseline numbers are restated: the 10-second target, the 5-minute start, the five fault modes, 429 and the 10-second delay, the breakpoints and the contrast ratios.
- Each FR maps to story scenarios with an outcome a person or test can observe. The restricted-row plant is testable (a seeded row no viewer receives, SC-014 and the answer key).
- Guardrails hold. Nothing is sent outside the client, nothing is set live, and the residency and permission gates are open items (OI-01, OI-02). AI-off behaviour is covered. The AI flag is "Yes, build time only" under WVR-002.
- Touchpoints use SYS and CON ids with data classes. Every governance flag is answered, and each "yes" names its assessment. Nothing out of scope is brought in: no customer CRM, no media tools, no outbound sending.
- The run edited no human-owned file. Git status shows only the feature's spec and pack folders as new.
