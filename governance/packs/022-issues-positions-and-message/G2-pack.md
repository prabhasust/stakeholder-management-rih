Needs input

# G2 pack — F-022 Issues, positions and message library — prepared by agent for human review

Addressed to the product owner (one person under waiver WVR-001). Revision 1, written at the specify stage on 2026-12-08 with no person available.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/022-issues-positions-and-message/spec.md` | `f8d34d11155f076f3f0e34eac6ee2925d0c4dbaca8f24d1cb60c295df84f3642` |
| `specs/022-issues-positions-and-message/checklists/requirements.md` | `23d0b0f792c588d299f62690f33abf742995d95c636757e2d4f914d94ac67216` |
| `specs/022-issues-positions-and-message/clarifications-pending.md` | `1fe3ca5406a8b3c2ebc7c372858640e408c7ac577a3031f50c60b9e08498f1e2` |
| `.specify/feature.json` | `45b7f11cfde7d603103cbfea1c1174a8fe4c48e653ce4ab2228ccdfcfbf57241` |

Hashes from `check_gate.py --hash`, taken after the last edit to each file.

## 2. Summary in five lines

- Users record **issues** (issue, opportunity, sensitivity, emerging topic) with a state of play. They link people with roles, interactions and positions to them, and the state of play shows on the linked people's and organisations' record pages.
- The **message library** holds positions (statement, key message, template, question-handling note). It can be searched and filtered by issue, role, type and status, and shows the approved wording with a lock icon and the version history.
- **Basic approval**: Draft → In review → Approved → Retired. One named approver, and an author never approves. Approved versions are numbered in order, locked against every role and service identity, and editing one makes a new draft. Exactly one current approved version is offered to briefs and AI.
- Drafts are private to the owner and authors (plus the named approver once submitted). A passed review date shows "Review overdue" (3-month default).
- The pack generator and answer key are extended with 10 case groups. These include the storyline A pricing position (v1 to v3 approved, v4 in review) so that showcase step 7 can be played. The spec has 6 stories, 32 FRs, 4 NFRs and 12 success criteria.

## 3. Trace coverage

**Inferred** (read while writing, not by script): every FS 6.7 ID and every ID the spec cites has a row in the spec's coverage table.

| Status | IDs |
|---|---|
| Covered | FS 6.7 basic approval; FS-POS-01, 02, 03, 04, 05, 08; FS 8.3; FS 9.4 S9, S10; FS 9.5 to 9.7; FS 2.1, 2.2; FS 5.2, 5.4; FS-DM-01, 04, 05, 08; BRU-03, 04, 05, 09, 10; NFR-SEC-A03, D03, D06, D07; NFR-DAT-06; NFR-UX-01, 04, 05, 06, 09, 10; NFR-RF-01; NFR-INT-09 to 11; SIM-CON-04, 08; SIM-MCK-05, 15, 16; IT-30, 109, 115, 121; SIM-DAT-01 to 03, 06, 08, 10; SYN-KEY-01, 04, 06; SYN-SEED-01 to 04; SYN-SAF-01, 04, 06, 09, 10; SYN-GEN-03, 06; BI-01, BI-18 |
| Covered in part | FS-POS-06 (briefs F-030, AI F-028); FS-POS-07 (steward list F-031); FS-ACC-03, 04, 08; FS-ROL-01, 02; FS-INT-03; FS-REG-09; FS-DQ-02; FS-NOT-02, 03 (sending: F-032); FS O4; BRU-06; NFR-DAT-01, 08, 10; NFR-PERF-02, 03; SIM 8 step 7 and IT-13 (notification: F-032); SYN 9.1, 9.4 to 9.6, 12.1, 12.2 |
| Out of scope (carried by) | FS-R2-01, FS-R2-03 gap reporting, FS-R2-21 and SYN content type 11 (Release 2); FS-NOT-05 (F-031); NFR-PERF-01, 09 and SIM 6.4 load set (F-036); SYN 9.2 Pilot figures (A-02) |
| Applied | Manifest decisions 1, 2, 4, 5, 6 |

## 4. Review results

- **Observed**: `check_gate.py --gate G1` and `--baseline` passed on 2026-12-08.
- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 19 "(assumed - pending review)" mentions covering Q1 to Q5. `clarifications-pending.md` ends `assumed=5 open=0`.
- **Observed**: the requirements checklist has 16 of 16 items ticked.
- **Observed**: the records seed holds only placeholder issues (type `issue`) and positions (type `policy`, Draft v1). It has no person links to issues or positions, and no approved, locked, returned or retired version (`data/synthetic/hub-records.ts`).
- **Not run**: the independent spec review (E-review) and the traceability script.

## 5. Assumptions and open questions

| Item | Owner | Status |
|---|---|---|
| Q1 Named approver per position, picked from users who hold SRIH Approver and may open it (FS O4) | Product owner | Assumed, pending review |
| Q2 Drafts seen only by the owner and authors, plus the named approver once In review (BRU-03) | Product owner | Assumed, pending review |
| Q3 The approver approves or returns with a comment but does not change the wording | Product owner | Assumed, pending review |
| Q4 Issue statuses are Open and Closed; only Open counts as open | Product owner | Assumed, pending review |
| Q5 Retiring is done by a user who may update the position, and is final | Product owner | Assumed, pending review |
| A-04 Every author of a version, not only the submitter, is barred from approving it | Product owner | G2 |
| A-06 Speed: quick checks only inside the feature; WVR-PERF-01 is drafted but not yet recorded in `governance/decisions/` | Product owner | Before G3 |
| A-07 Earlier placeholder position type `policy` is changed only after the plan lists the tests that read it | Tech lead | G3 |
| A-01 to A-03, A-05, A-08; P-01 to P-03 | As in spec | G2 or G3 |
| FS O4 client decision on who approves positions | Product owner with client | G7 |

### Assumed defaults

| Question | Default applied | Why | What changes if another option is picked |
|---|---|---|---|
| Q1 | Option A: one approver named on each position, chosen from SRIH Approver holders who may open it | Matches FS 5.2 approver field and FS-POS-04; narrowest | B: setting plus F-034 screen; C: any approver, changes FR-013, FR-016, SC-003 |
| Q2 | Option A: draft private to owner and authors; In review also to the named approver | BRU-03; most restrictive | FR-019, Story 4, SC-006 and answer-key draft cases change |
| Q3 | Option A: approver decides but does not edit | Text approved equals text submitted | B: FR-016 and a new test for approver edits |
| Q4 | Option A: Open, Closed | Invents least | FR-003 and pack values change |
| Q5 | Option A: retire by an updater, final | Retired wording never returns by mistake | B: approval step; C: reactivation path in FR-021 |

## 6. Changes since last approval

There is no earlier approval. This is the first revision.

## 7. Agent self-check

- Worked as B02 under A1, A4 and A6. Wrote only the feature folder, `.specify/feature.json` and this pack. Edited no human-owned file. No agent context file update was needed.
- The `before_specify` hook (`speckit.govgates.check`) ran and passed. The `after_specify` hook (`speckit.govgates.pack`) produced this pack.
- `prompts/author-self-check.md` (specify list) was applied:
  - every cited ID has a coverage row;
  - numbers are restated (3 s and 5 s at 95%; 3 months; 10 s and HTTP 429 fault modes; 5% reconciliation; 10 / 40 / 150; Pilot 30 / 70 / 40 / 5 / 7; load 400 / 300; 768 and 1200 px);
  - the integration row uses SYS-006 and CON-08;
  - the AI flag is Yes and names E09 and WVR-002;
  - every open question has a default in `clarifications-pending.md`;
  - the pack's hashes and counts match the files as left.
- Stop events: none.
- INJECTION-SUSPECT: none.

## 8. Recommendation (agent's recommendation, not a decision)

Confirm or change Q1 to Q5, with Q2 (draft visibility) as the one most worth a look, then approve G2. Because F-022 is medium-risk and adds an approval control, an independent spec review before approval is also reasonable.

Waiting for human decision on G2.
