Ready for review

# G2 pack — F-027 Dashboards and role-based reporting — prepared by agent for human review

Addressed to the product owner (also security lead and architect under waiver WVR-001). Second pack: round 1
feedback (`specs/027-dashboards-and-role-based/review/spec-feedback-1.md`) is applied; see section 6.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/027-dashboards-and-role-based/spec.md` | `6d58e48753879b6d0d53dbc61301509d4f45d407c343ea55026c182d8ee6761e` |
| `specs/027-dashboards-and-role-based/checklists/requirements.md` | `a8828e89381f43f51b0de1e5bfe1bd9a4001c276cc4bb740f794f443fc952c27` |
| `specs/027-dashboards-and-role-based/clarifications-pending.md` | `103a94fe3f267be1944d5f09d43256f90d3f539a327a41360bf3447972531ff5` |
| `.specify/feature.json` | `ac957af85deb6e77e8ee491c9556a60e18fd61d99471a63b796b9e3a5c92db34` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- FS §6.12 (FS-RPT-01 to 07): a Dashboards screen with Board, Executive and Engager views. Each has four areas (key relationships, current risks, engagement activity, outstanding commitments; no relationship status area while Q1 is open) and five filters that work together (owner offers "Me" only). Executive also lists escalated risks (F-023 hand-off). 9 stories, 49 FRs, 5 NFRs, 14 SCs.
- The access rule: a viewer gets in any view, figure, drill-through or export only rows for records they may open in the app, by F-006's one decision, over `general` and `sensitive` rows only (Q1 option A). Figures equal the app's own list counts over those classes; a viewer cleared for Ministerial – restricted sees lower report figures, and every view says "Restricted records are not included in reports" (FR-049). No hidden field for anyone, no drafts, no canary leaks. Reports join the ring-fencing test pack and the Retail-side probe.
- Export to Excel, Word and PowerPoint for "Export: Yes" roles, marked with the highest sensitivity and "SIMULATED DATA", and logged. The board pack is one PowerPoint file in one action. Board members do not sign in (SIM §6.2 "Packs only"). The hub sends nothing to anyone.
- Personal filters and simple charts on every list screen (FS-RPT-06), private to their owner, filling F-013's and F-050's kept places.
- CON-10 connector and reports mock (SIM §5.16). The `sys-008` seed is rebuilt by script from content type 27 (rows, row rules, both scopes; restricted rows kept only as plants no viewer receives), with `ACCESS-018` re-mapped to seeded users, a CON-10 opinion-field plant, canaries in rows, and answer-key entries per fixed test viewer. New pack version (2.16.0 if the base is still 2.15.0), and every seed re-derived.

## 3. Trace coverage

**Observed**: every baseline id cited in `spec.md` has a row in its Scope coverage table.

| Status | IDs |
|---|---|
| Covered | FS-RPT-02, 05, 06; FS-RSK-02 and FS §8.5 step 3 (dashboard part); FS-INT-06 (reports); FS-AIG-06 (dashboards); FS-ACC-02 to 05, 08 to 10 (reports); FS §2.1, §2.2, §3, §9.2 to §9.8; BR-18, BR-20; D2, D12, D19, D20, BRU-01, BRU-03; CON-10; SIM §5.16 Reports; SIM-MCK-01 to 18; SIM-M365-01 to 05; SIM-CON-01 to 10; SIM §13, §6.2, §5.6 probe; SIM-DAT-06, 09, 10; IT-18, IT-32 (simulated; evidence in sandbox); IT-40 to 42, 47 to 49, 101, 102, 111, 123; SYN content type 27, §8.4; SYN-SEED-01 to 05; SYN-KEY-04, 06; SYN §9.6; SYN-CHK-15 to 17, 19; SYN-TIM-01, SYN-PRN-09; NFR-PERF-04 (quick checks), NFR-PERF-10, NFR-RF-01, 04, NFR-INT-01 to 03, 05, 08 to 13, NFR-ARC-02, NFR-SEC-L01, D03, NFR-PRV-04, NFR-UX-01, 03 to 07, NFR-AVL-10; BI-13, 17, 19; MS-06, 24, 25; DC-01, 03, 05, 08, 09; manifest decisions 2, 4 |
| Met in part (Q1 option A; baseline change request OI-09) | FS-RPT-01 (no status area, no names); FS-RPT-03 (owner filter "Me" only); FS-RSK-02 ("who escalated it" shown as a role, not a name); SYS-008 `data_classes` kept as is |
| Covered as decided | FS-RPT-07 (packs only; FS O5 stays with the client) |
| Partial | FS-PRI-05 (place only; F-025); IT-127, IT-14, IT-03 (reports parts; F-036, F-032, F-009) |
| To decide at plan | NFR-INT-06, SIM-DIR-01 to 05, IT-43 to 46 (is the embedded report a direct call? OI-05) |
| Not applicable | SYN-SEED-06 (the assistant seed's rule; met by F-019) |
| Out of scope | SIM-M365-06 (F-036); IT-90 (load, F-036 under WVR-PERF-01); roadmap "Revocation proof for leavers" (proposed, not in FS §6.12; OI-08) |

## 4. Review results

- **Observed**: the requirements checklist has all 16 items ticked. Findings and fixes are in its Notes.
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 28 lines tagged "assumed - pending review" (Q2 to Q5 applied). `clarifications-pending.md` ends `assumed=4 open=0 decided=1`.
- The round 1 independent review (`reviews/spec-review.md`) found one blocking item (Q1) and six worth-fixing items; all are addressed in section 6. **Not run** since the edits: a second independent review, the traceability script.

## 5. Assumptions and open questions

**Q1 decided as the interim, by the product owner, 9 Dec 2026: option A** ("A now, decide B later"). Reports carry `general` and `sensitive` only. So: no relationship status area; key relationships stay at organisation level and no person or owner name appears; the owner filter offers "Me" only; no restricted row reaches any viewer, and the seed's restricted rows are plants that prove it. A viewer cleared for Ministerial – restricted sees lower report figures than in the app, and every view says "Restricted records are not included in reports". Q1 stays open for the product owner (B or C later, by change request with the catalogue and compliance changes). **OI-09** is the baseline change request for FS-RPT-01 and FS-RPT-03 (met in part), owner: product owner.

**Defaults applied, pending your review**:

| Question | Default applied | Why | What changes if you pick another option |
|---|---|---|---|
| Q2 Who uses which view; board log-in | Board readers do not sign in (packs only). Executives: Executive and Board. S&E leads: all three. Engagers, relationship owners, approvers, data stewards: Engager. Admin, compliance, support, no role: none (note: the compliance reviewer has "Export: Yes" in FS §2.2 but gets no dashboards, so cannot export one) | SIM §6.2 "Packs only"; seeded board readers have no role; least access | B: a new board security role and group; C: every role opens every view |
| Q3 What each view shows; "key relationship" | Four areas on every view (what each shows is P-04); Executive adds escalated risks, Board adds Board-escalated risks, Engager opens "owner = me"; key relationships = organisations by confirmed interactions, no person ranked; drill-through on every figure | No new field; ranks no person; F-023 hand-off met | B: depends on F-025 and ranks people (D12, `REG-004`); C: needs a design input |
| Q4 Export rights; board pack format | "Export: Yes" roles export a view to Excel, Word or PowerPoint; engagers cannot export dashboards; board pack is one PowerPoint file | Strictest reading of "Own views" and of "one action" | B: engagers export the Engager view; C: the person picks the pack's format |
| Q5 Simulated-mode screen | The hub draws the areas from the mock's rows, labelled "Simulated data"; sandbox and live show the embedded report | The only way to see and test the screen with no tenant | B: placeholder only, screen tests move to the sandbox |

**Assumptions** A-01 to A-12 and **Proposals** P-01 to P-04 are in `spec.md`. Check in particular:
- **P-04**: what the four areas show (Open risks by level; confirmed interactions per month; commitments not Done by status).
- **A-12**: a personal view is stored per user; the plan names where and treats it as an access-controlled surface.
- **A-05**: the ten fixed test viewers, named by `hubUserId` in pack 2.15.0; the plan's first task verifies them.
- **A-07**: archived and soft-deleted records of every kind are left out of reports, not only interactions.
- **A-08**: an export is a document, so it carries its sensitivity marking (NFR-SEC-D03); how it is applied is the plan's.
- **A-10**: `ACCESS-018` is re-mapped to two seeded engagers.
- **P-01**: each view says when it was last refreshed and warns after a failed refresh.

**Open items for a person**: OI-01 (no Power BI entry in the permission register); OI-02 (SYS-008 region is a placeholder); OI-03 (FS-RPT-04 "Confirm Power BI method" and O13, proved in sandbox); OI-04 (FS O5 board log-in, with the client); OI-05 (is the embedded report a direct call?); OI-06 (LIC-005 licence; CON-10 `purpose` names no export); OI-07 (roadmap line for F-025 to fill "Needs attention"); OI-08 (revocation-proof proposal names F-027 but is not in its scope); OI-09 (baseline change request for FS-RPT-01 and FS-RPT-03, owner: product owner).

**Assessments triggered before G3**: ring-fencing and residency (D14); privacy and automated-decision (D12, status rating and Q1); CON-10 connector specification and reports mock (D11); E09 check for agent-written pack content (WVR-002); cost model (D13, LIC-005).

**Regulatory rows for the compliance owner**: REG-001, 002, 003 and 004.

## 6. Changes since last approval

Round 1 feedback applied (`review/spec-feedback-1.md`; impact in `review/impact.md`):

- Q1 decided as option A (interim): FR-012 marker removed; FR-010 and SC-002 now compare over `general` and `sensitive` rows only and say a cleared viewer sees lower report figures; new FR-049 and SC-014 and Story 2 scenario 12 show "Restricted records are not included in reports"; FR-003 and Story 1 scenarios 5, 7 drop the status area; FR-005 and Story 3 scenario 1 limit the owner filter to "Me"; FR-014 and Story 2 scenario 9 log counts of excluded rows, never content; FR-042 and Story 6 scenario 6 keep restricted rows as plants only; FR-045 and Story 7 scenario 5 say no viewer receives them.
- OI-09 raised: baseline change request for FS-RPT-01, FS-RPT-03 and FS-RSK-02, owner: product owner.

Round 2 feedback applied (`review/spec-feedback-2.md`):

- Escalated risks (Story 1 scenario 6, FR-004, FR-042): "who" is the escalating role plus level and date, never a name; FS-RSK-02 and FS §8.5 step 3 are listed as met in part in the coverage table and under OI-09.
- FR-014 / Story 2 scenario 9: the hub counts the viewer's restricted rows itself from records it may already read; the reporting service never returns them; the count is in the log only, not on screen.
- FR-003 (and the data table): risk rows carry no description text.
- Worth-fixing items: areas defined (FR-003, P-04); dashboard terms marked proposed for the glossary owner; build words left to the plan (note under Assumptions); A-12 added for personal-view storage; Q2 note on the compliance reviewer; A-05 verification as the plan's first task.

## 7. Agent self-check

- G0 and G1 checked with `check_gate.py --gate G0 --gate G1` before the core step (the `before_specify` hook): **Observed** "GATE CHECK PASSED" (single-approver waiver WVR-001 noted). Baseline hashes checked with `--baseline`: passed.
- The Spec Kit script `create-new-feature.sh` was not run. Its three steps (folder, template, `.specify/feature.json`) were done by hand. No branch was created; the run is on `sdd/F-027`.
- The specify list of `prompts/author-self-check.md` was applied; fixes are in the checklist Notes.
- No human-owned file was edited. No stop event. **INJECTION-SUSPECT**: none.

## 8. Recommendation

**Agent's recommendation, not a decision**: approve G2 if the Q2 to Q5 defaults and the P-04 area definitions are acceptable, and raise the OI-09 baseline change request.

Waiting for human decision on G2.
