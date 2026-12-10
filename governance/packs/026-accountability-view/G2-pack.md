Needs input

# G2 pack — F-026 Accountability view — prepared by agent for human review

Addressed to the product owner, who also acts as security lead and architect under waiver WVR-001. Four questions carry assumed defaults, which a person must confirm or change here.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/026-accountability-view/spec.md` | `8278dd7878a79c2f060e85d21839e8cc94871516003077a1f82335f3b92977b2` |
| `specs/026-accountability-view/checklists/requirements.md` | `0723002795f70dad37b81a47e3a85517074fafee4f95d66deec6a517169ea72e` |
| `specs/026-accountability-view/clarifications-pending.md` | `a38a00137fe213c7790e42a822f7296bcea1b09cdbd77aa75d5aa01cd946b058` |
| `.specify/feature.json` | `6785b9fd249e7f43ad1059da35c39596420af483667bf52eb5db4ac6731a0c78` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- **The view**: FS 6.11 (FS-ACV-01, FS-ACV-02) and screen S12. One read-only view lists the issues, commitments and risks a user may open, grouped by owner. It has 5 stories, 20 FRs, 3 NFRs and 10 SCs.
- **Filters**: owner, stakeholder (a person, or an organisation through its people), role (by the FS-DM-05 rule) and status. Open items are shown by default; closed items are shown on request.
- **Board**: columns Open, In progress, Overdue and Closed, with read-only cards showing type, title, owner, due date (or "No due date") and status. Columns show 25 cards, then "Show all n in the table".
- **Rules reused**: commitment rules come from F-021 (overdue, due soon, the column rule) and risk rules from F-023. Issues use their stored status until F-022 defines statuses (Q1).
- **Test data**: the pack generator and answer key gain 22 new items by script (6 issues, 10 commitments, 6 risks): who owns what for one stakeholder, organisation roll-up, access and canary, removed items, roles, and no-link. F-021's 26 paging commitments are reused.

## 3. Trace coverage

**Observed**: every baseline id cited in `spec.md` has a row in its Scope coverage table.

| Status | IDs |
|---|---|
| Covered | FS-ACV-01, FS-ACV-02; FS 6.11; FS 9.4 S12; FS 9.3; FS 9.5 to 9.8; FS 5.1, 5.2; FS 8.4; FS-DM-08; FS 2.2, FS-ACC-01 to 04, 08; BRU-10; design reference 1.3; theme decision, F-051 FR-051, F-052; NFR-UX-01, 03, 04, 05, 06, 09, 10; NFR-SEC-D07; NFR-RF-01; NFR-INT-09 to 11; SIM 3.2; SIM-CON-08; SIM-MCK-05, 15, 16; SIM-DAT-01 to 03, 06, 08, 10; IT-30, 109, 115, 121; SYN 9.1, 9.3, 9.6, 12.2; SYN-PRN, KEY, SEED, CHK, SAF, GEN rows; constitution P10; FE-12; DC-01, 05, 09 |
| Covered in part | FS 9.4 S8, S11 (screens: F-021, F-023); FS-COM-03 (reminders: F-021, F-032); FS-DM-05, FS-ROL-01 (other views: F-015); FS-ADM-02, BRU-09 (admin: F-034); NFR-PERF-02, 03 (F-036) |
| Out of scope | FS-COM-02 (F-021); FS-POS-01 (F-022); FS-REG-06, FS 12 BR-28 (F-014); NFR-PERF-01 (F-036); NFR-DAT-09 (F-031); SYN 9.2 (Pilot pack) |

## 4. Review results

- **Observed**: the requirements checklist has 16 of 16 items ticked after two iterations. Iteration 1 found four kinds of problem, all now fixed (details in the checklist Notes):
  - five FRs/NFRs had no observable scenario;
  - two design-reference citations pointed at the wrong section;
  - FR-018's per-type totals were miscounted;
  - DC-01 had no coverage row.
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers. `clarifications-pending.md` ends `assumed=4 open=0`.
- **Not run**: no independent review (E-review) yet, and no traceability script.

## 5. Assumptions and open questions

**Assumed defaults, pending review** (Q1 to Q4; nobody has decided them):

| Question | Default applied | Why | What changes if you pick another option |
|---|---|---|---|
| Q1 Issues before F-022 | A: show stored issues. "closed" means closed, anything else means open. F-022's statuses and page plug in later; until then an issue card is not a link | Meets FS-ACV-01 now without deciding for F-022 | B: issues are left out until F-022, and FS-ACV-01 is only partly met. C: F-026 waits for F-022 (roadmap change). D: F-026 defines issue statuses itself |
| Q2 Board columns and moves | A: Open, In progress, Overdue, Closed. Commitments follow F-021 FR-019, and Cancelled appears in no column. The board is read-only | One column rule for all types. No second place to change status | B: moves allowed, which brings F-021 and F-023 change rules and write routes into F-026. C: one lane per type |
| Q3 By owner, stakeholder, counts | A: group by owner in name order, with no count per owner. A stakeholder is a person or an organisation (through its people) | Meets S12 with no per-person measure, so no D12 is needed | B: counts or workload per owner, which makes the "scores or ranks a person" flag Yes and requires D12 and REG-004 before G3 |
| Q4 Due date on issue and risk cards | A: "No due date". No field is added, and only commitments can be overdue | No schema change; consistent with F-023 Q5 | B: new date field (ADR, DC-02; F-022 and F-023 change). C: the date is left off those cards |

**Proposals not decided by anyone yet** (approving G2 accepts them):

| Proposal | Where |
|---|---|
| P-01 Order within an owner group: overdue, due soon, then by due date, then items with no due date by title | FR-004 |
| P-02 A saved link whose filter names someone now hidden drops that filter, with a message that does not name them | FR-006 |
| P-03 The 22 named pack cases are added as test cases, and F-021's `COM-PAGE-*` items are reused for paging | FR-018 item 8 |
| P-04 An escalated risk stays in Open; escalation is not a board column | Edge Cases |
| Case names, choice of cast people, and the pipeline timing test as the measurement method | FR-018, NFR-001 |

**Assumptions** A-01 to A-05 are in `spec.md`. Check in particular:
- **A-01**: the issue status is free text, and the seed stores only "open" (256 rows) and "closed" (4 rows).
- **A-05**: no field, table or setting is added. Any new record-store operation goes to the D11 specifications.

**Roadmap note for the product owner**: F-026 depends only on F-021 in `features.yml`, but it also reads risks (F-023, merged) and issues (F-022, not built). Under Q1-A the spec does not wait for F-022. The roadmap owner may want to record that F-022 plugs into FR-002 and FR-008.

**Assessments triggered before G3:**
- ring-fencing and residency (D14), for the list, board, table and filter choices;
- CON-08 and records mock specification updates (D11), if the plan adds an operation;
- E09 check of the agent-written pack content (WVR-002);
- cost model (D13), stated as zero with the reason.

The privacy and automated-decision assessment (D12) is not triggered under the Q3 default.

**Regulatory rows for the compliance owner**: REG-001, REG-003.

## 6. Changes since last approval

None. This is the first G2 pack for F-026.

## 7. Agent self-check

- **Gate check**: G0 and G1 were checked with `check_gate.py --gate G0 --gate G1` before the core step. **Observed** "GATE CHECK PASSED" (single-approver waiver WVR-001 noted). The baseline hashes were checked with `--baseline` and passed.
- **Feature setup**: the feature folder, spec file and `.specify/feature.json` were created by hand, as F-021 did, so that no branch was created or switched. The run is on `sdd/F-026`.
- **Author self-check**: the specify list of `prompts/author-self-check.md` was applied.
- **Human-owned files**: no agent context file was updated (AGENTS.md and CLAUDE.md are human-owned), and no human-owned file was edited.
- **Stops and injection**: no stop event. **INJECTION-SUSPECT**: none.

## 8. Recommendation

**Agent's recommendation, not a decision**: decide Q1 to Q4; the recommended defaults are already applied. Have the security lead look at Q3 and P-02. If the defaults and proposals stand, approve G2. Optionally, run an independent spec review first (or `/speckit.clarify`, to revisit the four assumed defaults).

Waiting for human decision on G2.
