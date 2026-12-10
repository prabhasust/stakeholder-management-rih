Needs input

# G2 pack — F-021 Commitments and obligations — prepared by agent for human review

Addressed to the product owner (also security lead and architect under waiver WVR-001). Five questions carry assumed defaults that a person must confirm or change here.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/021-commitments-and-obligations/spec.md` | `9c3694f2d906f5ce1406bd38067cb9b5f2fcddc8eb0ac15007b7e183ad41859e` |
| `specs/021-commitments-and-obligations/checklists/requirements.md` | `e919a32762892b1b8cfbfd8e61616804c6a48e345f4a45144f746c571a466af0` |
| `specs/021-commitments-and-obligations/clarifications-pending.md` | `5d5a0dddfc2d37d1178cbc1b1701235c179597be18220f168504cbe7a1bc42bd` |
| `.specify/feature.json` | `9859f2d6993c2a15e71480930ead82248ea45112b18c08f9555954b6c25fa23a` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- The commitments module of FS 6.6 (FS-COM-01 to 05): record a promise with title, made by (Client or Stakeholder), owner, due date and status, from the list or pre-linked from an interaction; name consulted and informed hub users. 8 stories, 36 FRs, 3 NFRs, 11 SCs.
- Lifecycle of FS 8.4: Open, In progress, Done (closure note required), Cancelled (reason required). Overdue is worked out from the due date and shown with icon and word in every view (Q3 default).
- Reminders per FS 5.4 (7 days, 1 day, on the day, then weekly while overdue) to the owner, and informed users when overdue. This feature answers which reminders are due on a date. F-032 sends them in Teams and email (Q1 default).
- List with "Overdue" and "Due soon" pinned first, and a board with columns Open, In progress, Overdue and Done, with moves by pointer and keyboard. Also a commitment page with four header facts, commitments on person, organisation and timeline views, and the Home "Due soon" card and count.
- The pack generator and answer key are extended by script with 62 named commitment cases (reminder ladder, "6 due this week, 2 overdue" at T, showcase C6, the A6 slip, owners, access and canary, links, soft delete and archive, board paging), plus invalid inputs and schedule configurations.

## 3. Trace coverage

**Observed**: every baseline id cited in `spec.md` has a row in its Scope coverage table.

| Status | IDs |
|---|---|
| Covered | FS-COM-01, 04, 05; FS 6.6; FS 8.4; FS 5.4 (reminder); FS 5.2; FS 2.2, FS-ACC-01 to 04, 08; FS-DM-01, 04, 05, 08; BRU-07, BRU-10; FS 9.4 S8; FS 9.2, 9.3, 9.5 to 9.8; FS 11; FS 12 (BR-11); BI-01; design reference 1.2, 1.3, 4, 5; theme decision, F-051 FR-051, F-052; NFR-UX-01, 03, 04, 05, 06, 09, 10; NFR-SEC-D03, D07; NFR-DAT-06; NFR-RF-01; NFR-INT-09 to 11, 13; SIM 3.2; SIM-CON-04, 08; SIM-MCK-05, 15, 16; SIM-DAT-01 to 03, 06, 08, 10; IT-30, 109, 115, 121; SYN 9.1, 9.3, 9.4, 9.6; SYN 6.1 A6, 6.3 C6, 12.1 step 6; SYN-PRN, KEY, SEED, CHK, SAF, GEN rows; constitution P10; FE-12 |
| Covered in part | FS-COM-02, FS-COM-03, FS-NOT-01 (delivery: F-032); FS-ACC-09 (F-009); FS-ROL-01 (F-015); FS-REG-09, FS 9.4 S4, S5 (F-014); FS-INT-03 (F-022, F-023); FS-INT-04, S7, FS-INT-05 (F-016); FS-ADM-01, 02, BRU-09 (F-034); D18 to D20 (F-032); FS 9.4 S1 (other rows); `moved-out.md` work-record family (Q4); ADR-F051-01 rows; NFR-PERF-02, 03 (F-036); NFR-DAT-01; NFR-DAT-10 (F-028); NFR-INT-03, NFR-AVL-11, 12; SIM 6.4; SIM section 8 step 6; IT-12 (F-032); SYN 12.2 FS-COM (text detection: F-020) |
| Out of scope | FS 6.16, FS-DQ-05 (F-031); FS-SOC-01, 02 (F-035); FS-PRI-05 (F-025); FS-AIC-04 (F-020); FS-R2-12 (Release 2); FS-RPT-06 (F-027); NFR-PERF-01 (F-036); NFR-PERF-08 (F-032); NFR-DAT-09 (F-031); SYN 9.2 (Pilot pack); SYN-MSY-03, 13 (F-020) |

## 4. Review results

- **Observed**: in the requirements checklist, 16 of 16 items are ticked after two iterations. Iteration 1 found four requirements without an observable scenario and one citation without a version; the fixes are in its Notes.
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers. `clarifications-pending.md` ends `assumed=5 open=0`.
- **Not run**: no independent review (E-review) yet; no traceability script.

## 5. Assumptions and open questions

**Assumed defaults, pending review** (Q1 to Q5; nobody has decided them):

| Question | Default applied | Why | What changes if you pick another option |
|---|---|---|---|
| Q1 Who sends reminders? | B: F-021 answers which reminders are due on a date, and to whom. F-032 runs the job, sends in Teams and email, applies mute and proves IT-12 | F-012's approved split ("reminders and notifications F-032"). It is the same split F-023 used, and needs no connector or permission | A: CON-04, CON-02, a job and mute handling come into F-021. C: a stored reminder record and a job in F-021 |
| Q2 Required fields | A: title, made by, owner, due date, status | FS-COM-01's own field list and FS 11 ("100% have an owner and a due date") | B: every FS 5.2 field required, so no commitment can be saved without a meeting, a consulted and an informed user |
| Q3 Statuses | A: Open, In progress, Done, Cancelled. Overdue is worked out, never stored. The cancel reason goes in the closure note. Closed commitments can be reopened. 3 pack items lose the stored word "overdue" | Follows FS 8.4's words and F-050's board rule. No job and no new field | B: nightly status job. C: no reopening. D: new reason field (DC-02, ADR) |
| Q4 Moved-out work-record parts | A: board, header highlights, related-list counts and pinned groups are built. Saved views wait for F-027. No quick-view drawer or inline edit. Home: "Due soon", hero count and tile only | Meets FS 6.6 and S8 without unrequested scope. OI-F051-02 stays with the roadmap owner | B: drawer and inline edit built here. C: also saved views and two more Home rows |
| Q5 Consulted and informed | A: only hub users who may open the commitment can be named. Naming gives no access. Consulted users get no reminder; informed users get overdue reminders | Most restrictive. Nothing goes outside (D20) and there is no new access path | B: names kept for users without access. C: naming grants access (security lead, F-006 change) |

**Proposals not decided by anyone yet** (approving G2 accepts them):

| Proposal | Where |
|---|---|
| P-01 "Weekly while overdue" counts from the on-the-day reminder (D+7, D+14, …). A reminder date that has already passed is not made up | FR-014 |
| P-02 The owner must be a hub user who may open the commitment and holds an update right (same rule as F-014 FR-015 and F-023 FR-007) | FR-005 |
| P-03 A reminder holds only reference, title, due date, kind and recipients | FR-015 |
| P-04 Overdue is not a board move target. An overdue card stays in Overdue | FR-020 |
| P-05 "Due this week" on Home is the Monday-to-Sunday week holding today | FR-031 |
| P-06 The 62 named cases are added beyond the Local plan's 20 commitments | FR-032 item 11 |
| Filter list; which linked person the header names; unreadable schedule reported to UST support | FR-017, FR-024, FR-016 |

**Assumptions** A-01 to A-08 are in `spec.md`. Check in particular:
- **A-01**: the F-005 schema does not require due date or status, so the plan raises a change request at G3.
- **A-03**: FS-COM-02's acceptance points to "6.16" for notifications, but they are in 6.17. The spec reads it as 6.17 (FS-NOT-01).
- **A-07**: changing the stored word "overdue" on 3 pack items may touch earlier tests. The plan lists them first.
- **A-08**: ADR-F051-01 names F-021 for the "Needs attention" and "Recent changes" Home rows. This spec fills neither (Q4).

**Roadmap item for the product owner**: OI-F051-02. The F-021 brief in `features.yml` was never updated with the moved-out work-record family. Q4 decides what F-021 takes; anything else stays with the roadmap owner.

**Assessments triggered before G3:** ring-fencing and residency (D14), including the reminder answer; CON-08 and records mock specification updates (D11); E09 check for agent-written pack content (WVR-002); cost model (D13), zero with the reason. The privacy and automated-decision assessment (D12) is not triggered: nothing scores or ranks a person.

**Regulatory rows for the compliance owner**: REG-001, REG-003, REG-007.

## 6. Changes since last approval

None. This is the first G2 pack for F-021.

## 7. Agent self-check

- G0 and G1 checked with `check_gate.py --gate G0 --gate G1` before the core step: **Observed** "GATE CHECK PASSED" (single-approver waiver WVR-001 noted). Baseline hashes checked with `--baseline`: passed.
- The Spec Kit script `create-new-feature.sh` was not run, because permission to run it was refused in this session. Its three steps (folder, spec file, `.specify/feature.json`) were done by hand with the same result. No branch was created; the run is on `sdd/F-021`.
- The specify list of `prompts/author-self-check.md` was applied.
- No agent context file was updated (AGENTS.md and CLAUDE.md are human-owned). No human-owned file was edited. No stop event. **INJECTION-SUSPECT**: none.

## 8. Recommendation

**Agent's recommendation, not a decision**: decide Q1 to Q5. The recommended defaults are already applied. Have the security lead look at Q5 and P-03. If the defaults and Proposals stand, approve G2. Optionally, run an independent spec review first.

Waiting for human decision on G2.
