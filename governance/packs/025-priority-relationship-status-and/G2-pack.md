Ready for review

# G2 pack — F-025 Priority, relationship status and heat map — prepared by agent for human review

This pack is addressed to the product owner. Under waiver WVR-001 the product owner also acts as security lead and architect. Q2 and Q3 also need the compliance owner's view.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/025-priority-relationship-status-and/spec.md` | `917e7f28ce77d12ad90715da0003669e16206821f1eb9fb2ee5d0ee8182fa8a3` |
| `specs/025-priority-relationship-status-and/checklists/requirements.md` | `bce71460c2ccb021c8fdb93917ef7273fb774acff00a65b7c4c19b1e4ebfe943` |
| `specs/025-priority-relationship-status-and/clarifications-pending.md` | `4ebffab389f1609024bff62e4e502286bb4792c657f6298bd4abb435cc9cc8e1` |
| `.specify/feature.json` | `22b25b2c2687f3c23df7b4d35e3452c4345898c62fa683931e2708b6f6f24f3e` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- FS 6.10 (FS-PRI-01 to 06). Relationship owners record assessments: relationship status, sentiment, power, proximity, interest, urgency and a comment. Each save adds a row, and earlier rows are never changed. The spec has 7 stories, 28 FRs, 3 NFRs and 10 SCs.
- A priority list ordered by a weighted-average score, using weights the hub administrator sets. The score itself is never shown. There is also a map of power against interest, sized by urgency, and a heat map of organisations by relationship status. Each has a keyboard table twin.
- "Needs attention": status At risk, or no confirmed interaction for 60 days. Both thresholds are settings. The list is shown on its own page and in F-051's Home "Needs your attention" row.
- Person and organisation pages get an "Owner-assessed: <status>" pill, the latest assessment, the history and a status trend line. The stakeholder list's status chip and filter switch to relationship status, replacing F-014's interim status (F-014 A-03).
- Every assessment value is opinion, column-secured and logged. Users without the column profile see "Hidden" and get nothing derived from it. The pack generator and answer key are extended to 600 assessments, including the cooling relationship of beat C4, the needs-attention cases, and the weight, threshold, access and validation cases (FR-025).

## 3. Trace coverage

**Observed**: every baseline id cited in `spec.md` has a row in its Scope coverage table, and each covered row names a requirement and a scenario.

| Status | IDs |
|---|---|
| Covered | FS-PRI-01, 02, 03, 04, 06; FS 6.10; FS 5.2; FS 5.4; FS 9.4 S13; FS 9.2, 9.3, 9.5 to 9.7; FS section 4, FS-ACC-03, 04, 05, 08; FS-DM-05; FS-INT-06; FS-SOC-05; BRU-10, BRU-14; design reference §2; BI-17; NFR-UX-01, 03 to 07, 09, 10; NFR-PRV-04; NFR-SEC-D07; NFR-DAT-01, 06; NFR-RF-01; NFR-INT-09 to 11; SIM 3.2; SIM-DAT-01 to 03, 05, 06, 08, 10; SIM-CON-08; SIM-MCK-05, 15, 16; IT-30, IT-34, IT-109, IT-115, IT-121; SYN 12.2 (FS-PRI), SYN 9.1, 9.2, 9.4, 9.6, SYN 6.3 beat C4; SYN-PRN-07; SYN-KEY-01, 04, 06; SYN-SEED-01 to 04; SYN-CHK-02, 08, 11, 15, 16; SYN-TIM-01; SYN-SAF-01, 06, 08, 09, 10; SYN-GEN-03, 06; constitution P10 |
| Covered in part | FS-PRI-05 (dashboard: F-027; admin screen: F-034); FS 9.4 S1 (Home itself: F-051); FS 9.4 S3 to S5 and FS-REG-09 (rest of the pages: F-014, F-016); FS-REG-01, FS-REG-04; FS-ADM-01 (admin screens: F-034); FS 12 BR-04, 05, 24; design reference §1.2, §1.6, §5 (rings and "Priority" fact not built: Q3, Q4); NFR-PERF-02 (load test: F-036); SIM 6.4 (load set: F-036) |
| Out of scope | FS-RPT-01 (F-027); FS-R2-09, FS-R2-11 (Release 2); NFR-PERF-01 (F-036); NFR-PRV-01 (signed review: F-036); NFR-PRV-05 (carrying feature not named in `features.yml`; P-02) |

## 4. Review results

- **Observed**: the requirements checklist has 16 of 16 items ticked after two iterations. The iteration 1 findings and fixes are in its Notes.
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 21 lines tagged "assumed - pending review". `clarifications-pending.md` ends `assumed=5 open=0`.
- **Not run**: no independent E-review, and no traceability script. Recommended before approval: an independent spec review (E-review), because this feature scores and ranks people.

## 5. Assumptions and open questions

**Defaults applied, pending your decision** (each is in `clarifications-pending.md`, with its options):

| Question | Default applied | Why | What changes if you pick another option |
|---|---|---|---|
| Q1 Who may record an assessment? | A: a current primary or secondary relationship owner of the stakeholder who may open it and holds the column profile | This is the literal reading of FS-PRI-01, and the most restrictive option | B: S&E leads may assess any stakeholder in scope (one rule and one pack case). C: needs the compliance owner (writers who cannot read the values back) |
| Q2 Who sees values and the views? | A: column-profile holders only. Others see "Hidden" and a plain message, with no count, order or placement, and only the no-interaction reason for needs attention | Matches the F-005 schema (every field `opinion`, secured) and F-006 as merged. An order or a count would leak hidden values | B: a data-classification change (compliance owner), an ADR and a G3 change request. C: a counts-only view with a minimum-count rule |
| Q3 Is the priority score shown? | A: no. It only orders the list, which shows positions, and no screen shows a score, grade or tier | Meets FS-PRI-02 and its acceptance, and keeps to design reference §2 and F-051 FR-027 | B or C: wait for the D12 outcome. C also needs client tiers |
| Q4 Which map? | A: the FS-PRI-03 scatter (power against interest, sized by urgency). Rings by priority tier are not built | No approved source defines a tier, and the specification wins over the design reference | B: adds a view, a tier setting and a D12 dependency. C: needs a baseline change |
| Q5 Score formula | A: weighted average of the four scores, weights 0 to 10, default (1, 1, 1, 1), worked out with the current weights | The plainest rule, and it meets "changing weights changes the ranked list" | B: only the formula changes. C: fails FS-PRI-02's acceptance |

**Proposals, not decided by anyone yet** (each fills a gap that no source settles; approving G2 accepts them):

| Proposal | Where |
|---|---|
| A saved assessment cannot be changed or deleted; a change is a new assessment | FR-004 |
| Required fields: status and the four scores. Sentiment and comment may be empty | FR-002 |
| Ties in name order; a shared map point for stakeholders at the same position | FR-011, FR-012 |
| Heat map: a "Not assessed" column; people counted in their own current organisation; colour by status, neutral when empty | FR-013 |
| A never-contacted stakeholder does not "need attention" for the no-interaction reason; an organisation's interactions are its people's; days of at least 1 | FR-014 |
| Owned stakeholders listed first, on the needs-attention list and on Home | FR-015, FR-016 |
| On a phone, the map and heat map are offered as their tables | NFR-002 |
| Performance measured in the simulated pipeline | NFR-001 |
| Pack boundary cases (60 and 61 days) and all the named cases of FR-025 | FR-025 |

**Assumptions** A-01 to A-06 are in `spec.md`. Check in particular:
- **A-02**: the Local pack holds the full 600 assessments of SYN 9.2 and SIM 6.4.
- **A-04**: the status and sentiment scales are fixed in the F-005 schema. A different client scale needs an ADR.
- **A-06**: under F-006's placeholder, executives and approvers see "Hidden", so F-027 must reconcile the executive dashboard's relationship status area.

**Proposals for the product owner**:
- **P-01**: the client supplies the weights and confirms the thresholds. Owner: product owner; due before F-036.
- **P-02**: name the feature that delivers NFR-PRV-05. Owner: product owner; due at G2.

**Glossary**: assessment, relationship status, priority score, priority weights, attention thresholds, needs attention and relationship owner are proposed for the glossary. The glossary owner decides.

**Assessments triggered before G3:**
- ring-fencing and residency (D14);
- privacy and automated-decision (D12; DC-09 names priority score, sentiment and heat map);
- CON-08 and records mock specification updates (D11);
- an E09 check for agent-written assessment comments (WVR-002);
- the cost model (D13): zero, with the reason.

**Regulatory rows for the compliance owner**: REG-001, 003, 004 and 007.

## 6. Changes since last approval

None. This is the first G2 pack for F-025.

## 7. Agent self-check

- **Gate check (Observed)**: G0 and G1 were checked with `check_gate.py --gate G0 --gate G1` before the core step, which printed "GATE CHECK PASSED" (single-approver waiver WVR-001 noted). The baseline hashes were checked with `--baseline`: passed.
- **Feature folder created by hand**: the Spec Kit script `create-new-feature.sh` needed approval in this session and was not run. Its steps were done by hand with the same result: the folder, the spec from the template, and `.specify/feature.json`. No branch was created; the run is on `sdd/F-025`.
- **Self-check applied**: the specify list of `prompts/author-self-check.md` was applied. Its fixes are in the checklist Notes, and every cited SIM and SYN id was confirmed to exist in the baseline.
- **No agent context file updated**: no Spec Kit step asked for one, and none was edited.
- No human-owned file was edited. There was no stop event. **INJECTION-SUSPECT**: none.

## 8. Recommendation

**Agent's recommendation, not a decision**: run an independent spec review first. Then approve G2 if the defaults for Q1 to Q5 and the Proposals in section 5 are acceptable. Q2 and Q3 are the decisions with the most effect on privacy.

Waiting for human decision on G2.
