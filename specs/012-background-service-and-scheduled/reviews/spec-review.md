# Independent review: spec gate

Pass: 3

Blocking findings: 0

This pass checks the pass-2 findings, then what the fixes changed. I relied on the G0 and G1 approval records: `check_gate.py --gate G0 --gate G1` and `--baseline` both passed (**Observed**, this session; waiver WVR-001 in force). I did not run G2. Current hashes: `spec.md` `6f912603a308`, `clarifications-pending.md` `a18933d8f34b`, `checklists/requirements.md` `e894c71d50be`. They match the G2 pack (**Observed**). The run changed no human-owned file: `git status` shows only untracked files under `specs/012-…/` and `governance/packs/012-…/`.

## Earlier findings (pass 2)

| # | Pass-2 finding | Status |
|---|---|---|
| B1 | SYS-001 touchpoint class `general` instead of `general-personal` | Fixed. Touchpoint row, data table, FR-004 and FR-007 say `general-personal` and that the list and refused recipients never enter the run history or any log (D-B1) |
| B2 | Run history held a person's identifier | Fixed. The identifier is kept only in the audit-log record (`security`); the run history holds a reference (D-B2). FR-002, FR-004, FR-005, US1 s3, US2 s8, SC-008, the data table and the actors table agree |
| B3 | FR-005 against the SYS-011 catalogue class; "Q6 changes nothing" wording | Fixed. D-Q6 is recorded. OI-01 is a named action for a person before G3, with an owner. FR-005 and US2 s2 say the alert is not sent to SYS-011 until OI-01 is made. The wrong wording is removed |
| B4 | Scenarios depended on F-004, F-006 and F-008 | Fixed. D-Q7 names four stand-ins, the owning feature of each, and which scenarios they prove (US1 s3, US2 s2 and s8, US3 s1, SC-008), with the full check at F-036 |
| W1 | A-09 undecided | Fixed. D-A09 |
| W2 | Hub administrator elevation case untested and unsourced | Fixed. Added to US2 s8, with D-Q5 named as its only source |
| W3 | SC-008 out of order | Fixed. It now follows SC-007 |

## Blocking

None.

## Worth fixing

- `spec.md` A-07: the platform request limit, its period and the CON-09 time limit have no value in any approved source. The assumption is labelled and owned (catalogue owner, due G3), so it is not blocking. US4 s7 and SC-005 cannot be tested until the values exist. **Fix:** make the catalogue entry for SYS-007 an explicit item in the G2 pack's list of actions for a person, next to OI-01, so both catalogue edits are made together before G3.
- `spec.md` US1 s3 and FR-002: a refusal "recorded in the run history" in a client environment holds no caller identifier (D-B2), so a refused caller can be traced only through the audit log. This is consistent, but the plan should say which audit record a refusal writes. **Fix:** note it at plan; no spec change needed.

## Checked and found sound

- Every decision D-Q1 to D-Q7, D-CLS, D-B1, D-B2, D-A05 and D-A09 matches `review/spec-feedback-1.md` and `review/spec-feedback-2.md` and is applied in the requirement it affects. No `[NEEDS CLARIFICATION]` marker remains. `clarifications-pending.md` shows every question as decided and OI-01 as the one action left.
- Governance flags: "sends outside" is No and fits D-Q1; the AI flag is No and the spec explains why (P-02 keeps flow-run items as structured fields); the yes answers name their assessments (ring-fencing, cost, regulatory).
- Nothing in the spec brings in customer CRM, media tools or external portals, and no job can send outside the organisation (FR-007, NFR-001, US3 s2).
- Scope coverage table: each baseline id claimed is covered with a requirement and scenario, or carries a reason and a feature. The new rows (NFR-SEC-A05, SYS-011 / CON-13, IT-127 partly covered) give a carrier for what they leave out.
- Numbers from the baseline are restated where they matter: 10-second slow mode, HTTP 429 with retry time, 50% headroom, five minutes to ready, 30-minute and 5-minute targets, exactly two fault fixtures.
- Touchpoints are named by `SYS-` and `CON-` ID with data classes. Stand-ins are listed and said to live with the tests, never in a deployable package.
- No technology choice is made beyond terms the baseline itself uses.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/spec.md` | Revision 3 | `6f912603a308` |
| `specs/012-background-service-and-scheduled/clarifications-pending.md` | Revision 3 | `a18933d8f34b` |
| `specs/012-background-service-and-scheduled/checklists/requirements.md` | Revision 3 | `e894c71d50be` |
| `specs/012-background-service-and-scheduled/review/spec-feedback-2.md` | Feedback 2 | `76eade0e3470` |
| `governance/prompts/reviews/E01-spec-review.prompt.md` | E01 2.7.0 | not hashed |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |
