# Independent review: plan gate

Pass: 3

Blocking findings: 0

Reviewed against `E02`, `E03`, `prompts/author-self-check.md` (Plan and checklist) and `review/plan-feedback-2.md`. I relied on the G2 record and did not run the G3 check. I read the working-tree diff of the plan, data model, test strategy, contracts, architecture document, privacy assessment, change requests, open items and G3 pack. Pass 2 had no blocking findings. This pass checks the six items of plan feedback 2, then what the fixes changed.

## Spec changed since G2 approval
`spec.md` hash is still `ca88d6843ace`, the same as pass 2. It differs from the G2-approved text by SCH-01 to SCH-06 only. Plan feedback 2 did not edit it. See Worth fixing 2 for the three lines that now disagree with the plan.

## Earlier findings (plan feedback 2)
| # | Finding | Status |
|---|---|---|
| E09 B1 | `FILTER-014` marker written under WVR-002 without its conditions | **Fixed.** It is a fixed generator token, `OPINION-MARKER-CON10-014`, made in `data/synthetic/test-plants.ts` like `FILTER-013`'s. No AI writes it and WVR-002 is not used. `plan.md` P8 row, DEC-F027-03, OI-F027-05 and the WVR-002 row agree. `data-model.md` line 380, `privacy-assessment.md` lines 27-28, `change-requests.md` CR-F027-08, `open-items.md` and the pack agree. T-SEED-04 checks the fixed marker. The "Build-time content writer" row is removed from the processing-location tables in `plan.md` and `architecture.md`. |
| E09 W2 | Restricted plant rows' title and subject | **Fixed.** `data-model.md` line 380 and DEC-F027-03 say the script copies them from existing synthetic records. T-SEED-04 asserts each equals an existing record's. |
| E12-01 | Governing record ids of the 8 tables | **Fixed.** `data-model.md` §4.3 has the table. It covers the three link tables and maps `ArtefactLinks.artefactId` through `artefactKind`. A link row is dropped when any referenced record is not kept. T-RF-04 has one case per table, written first, including the risk-id versus commitment-id case. |
| E12-02 | Live re-read in S1, S2 and the SYS-006 row | **Fixed.** `architecture.md` S1 has the re-read step and the 503 line, and S2 repeats it. `plan.md` line 345 has the SYS-006 row. |
| E12-03 | "general, sensitive" for CON-10 and SYS-008 | **Fixed in text.** Both processing-location rows in `plan.md` and `architecture.md` say it. `reports-powerbi.openapi.yaml` and `reports-port.md` state the class of subject and title and that any other class is `bad_data`. The pack carries it as OI-F027-08 for the product owner at G5. No test covers the new rule. See Worth fixing 3. |
| E12-04 | Limiter refusals and the breaker | **Fixed.** `reports-port.md` says refusals do not count toward the shared breaker. T-FLT-07 has a user-A and user-B case and a control. |
| E12-05 | Byte limit on the reply | **Fixed.** `CON10_MAX_REPLY_BYTES` is 50,000,000 (a Proposal). It is in `reports-port.md`, the OpenAPI text and `data-model.md` §11. T-FLT-08 covers over, exact and the stopped read. |

## Blocking
None.

## Worth fixing
1. **Refresh the pack's hashes and commit.** G3 pack §1 still lists the hashes from before this round: `plan.md` `34ab8283e1e3` (now `1072cebf59e4`), `data-model.md` `6aacb165227a` (now `f256ae58079e`), `threat-model.md` `a0856ab33048` (now `30db1caa451f`) and `test-strategy.md` `44e2416270eb` (now `20fcd74635c0`). `spec.md` and `cost-model.md` match. The gate check hashes the files itself, so the approval is not at risk, but the pack's evidence table is wrong as written. Plan feedback 2 also said to commit the plan edits before the gate re-opens. `git status` shows 13 modified files and two untracked review files, none of them committed.
2. **Spec and plan now disagree on the CON-10 marker.** `spec.md` FR-043 (line 319), the manifest-decision row (454) and the governance flag (524) still say the marker is written by the coding agent under WVR-002. The plan makes it a fixed generator token. The plan is stricter and `impact-2.md` flags this, so nothing built is wrong. The approver should allow the proposed wording change at this gate, so that the order of authority (spec above plan) is not left in conflict. Spec 524 also still promises an E09 check "before G3", which the coordinator has run.
3. **No test for the class rule.** T-DCF-01 (`test-strategy.md` line 75) says "every field sent is `general`" and tests `public` and `general-personal` columns. It does not test the new rule that a row's `dataClass` of anything other than `general` or `sensitive` is `bad_data`. Add that case, and reword "every field sent is `general`" so it does not read as contradicting "general, sensitive". This is wording and a missing case. It changes no code design.
4. **Still carried from earlier passes:** Spectral not run (accepted under DEC-F027-11, a person runs it by G5), and the E09 check of the pack text stays at G5 (OI-F027-05).

## Assumed defaults for the approver (all proposed; approving G3 confirms them)
| Decision | What is assumed | Concern? |
|---|---|---|
| DEC-F027-03 | `ACCESS-018` re-mapped; `FILTER-014` a fixed generator token; restricted plant rows copy existing text | No; this is the E09 option (a), and it is stricter than the spec |
| `CON10_MAX_REPLY_BYTES` | 50,000,000 bytes | No; a Proposal for G5 |
| OI-F027-08 | CON-10 and SYS-008 recorded "general, sensitive" under Q1 option A | For the product owner as security lead at G5; it follows the spec's Q1 option A and does not add scope |
| All other defaults | As in pass 2 | No |

## Checked and found sound
- **Live re-read:** the pass 2 fix is intact. The governing-id table extends it to every table and fails closed.
- **Failure paths:** limiter refusal gives 429 without moving the breaker. An oversize reply gives `bad_data` and 502 with the read stopped, not a cut reply. A store failure gives 503, never a view from row values alone.
- **Residency and privacy:** removing the build-time writer row means no content leaves the hub boundary for a writer. The sensitive class is stated where it is processed, and CON-10 still refuses sandbox and live until the region is recorded `Australia` (OI-02).
- **Threat model (E03):** unchanged in substance. The marker (I-03) is a fixed token and the sweep T-HID-01 still looks for it.
- **Human-owned files:** none were changed by the run.
