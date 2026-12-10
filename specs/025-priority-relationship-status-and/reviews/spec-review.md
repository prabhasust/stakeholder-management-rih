# Independent review: spec gate

Pass: 1

Blocking findings: 0

Reviewed: `spec.md` (sha256 `917e7f28ce77…`, matches the G2 pack), `clarifications-pending.md`, `checklists/requirements.md`, the G2 pack. Checked against E01 and the specify list in `prompts/author-self-check.md`. Relied on the valid G0 and G1 records: `check_gate.py --gate G0 --gate G1` printed "GATE CHECK PASSED" (WVR-001 noted). I did not run the G2 check.

## Blocking
- None.

## Worth fixing
- `spec.md` FR-025 item 3 and SC-004, against SYN 9.4 (baseline line 570: "Stakeholders needing attention: 4 (one At risk, three with no contact in 60 days)"): FR-025 says "at least one" At risk and "at least three" stale, and also requires a 61-day boundary stakeholder, which is stale by definition. FR-025 item 1 also spreads all four statuses across 600 assessments, so the number of stakeholders whose latest status is At risk is not fixed. The pack could therefore show 5 or more at T under the default thresholds, not the 4 that SYN 9.4 gives for the showcase. Fix: state whether SYN 9.4's 4 applies to the Local pack. If it does, say the boundary stakeholder at 61 days is one of the three and cap At risk latest statuses at one. If it does not, say that the Local pack differs and name the pack that carries the 4.
- `spec.md` A-02, FR-025 item 1, SC-008: SYN 9.2 gives 600 assessments for the Pilot pack. SYN 9.1 calls Local "a small cut" of 10 organisations, 40 people and 150 interactions, so 600 assessments is about 12 per stakeholder there. A-02 owns this (product owner, G2) and gives a reason, so I do not raise it as blocking. Fix: the approver confirms A-02 explicitly. Also state in A-02 that 600 is chosen for Local, because the cited SYN 12.2 row ("600 assessments") is not itself about Local.
- `spec.md` FR-013, bullet 6: "The map MUST offer the role filter … and the owner filter". This is the heat-map section, and FR-012 uses "the map" for the scatter. Fix: say "The heat map".
- `spec.md` FR-013 and Story 4: organisations can be assessed (Terms: stakeholder is a person or an organisation) and appear on the priority list and map. The heat map counts only people, but this is never stated in so many words. Fix: add one sentence that an organisation's own assessment is not counted in the heat map, and that the row shows its people only.
- `spec.md` FR-020 against F-051 FR-027 (no "score, grade or rating of a person or relationship"): FR-020 allows power, proximity, interest and urgency to show as 1-to-5 numbers in the form, latest assessment, history, map axes and map table. FR-027 binds F-051's screens only, and FR-020 limits the numbers to listed places, so I do not see a conflict. But the privacy and automated-decision assessment (D12) has not decided it. Fix: add D12 to the G3 inputs for this point, next to Q3. It is already listed in the pack for the whole feature.
- `spec.md` Story 3 sc. 9 to 11 sit under the priority-list story but apply to every screen of the feature (change history, theme, accessibility). Fix: move them to a cross-cutting place, or say "every F-025 screen" in the story heading. This does not change what is built.
- G2 pack section 4 says no E-review had run. This review is it; the pack's section 4 will be out of date once this file exists. No change to the spec is needed.

## Assumed defaults for the approver (all marked "assumed - pending review")
None of these contradicts an approved source, weakens a control or adds scope. The approver confirms them by approving G2.

| Q | Default applied | Note |
|---|---|---|
| Q1 | A: only a current primary or secondary owner who may open the stakeholder and holds the column profile can record | Literal reading of FS-PRI-01; most restrictive |
| Q2 | A: only column-profile holders see status, list, map, heat map. Others see "Hidden" and the no-interaction reason only | Goes further than FS-ACC-05's default hidden list (sentiment, comment). It matches the F-005 schema (`x-secured`) and F-006 as merged. Executives and approvers see "Hidden" until compliance changes the holders (A-06) |
| Q3 | A: the score orders the list and is never shown | Consistent with design reference §2 and F-051 FR-027 |
| Q4 | A: the FS-PRI-03 scatter. Rings by tier are not built | The specification wins over the design reference |
| Q5 | A: weighted average, weights 0 to 10, default (1,1,1,1), worked out with the weights in force when shown | Meets FS-PRI-02's acceptance |

The Proposals listed in G2 pack section 5 are labelled in the spec. They fill gaps that no source settles and add no scope beyond those gaps.

## Checked and found sound
- Source IDs: every FS-PRI-01 to 06 requirement has a covering FR, a scenario and an SC. Spot-checked in the baseline: FS-PRI-01 to 06 text matches the spec's restatement; FS-REG-09, FS-INT-06, NFR-PRV-05, SIM-MCK-16, SYN-KEY-06, IT-121, REG-007 and DC-09 exist. Nothing found that is invented. FS-PRI-05's example thresholds (At risk; 60 days) are restated as the defaults.
- Numbers restated where they matter: 1 to 5 scores, 4,000-character comment, 60 days, weights 0 to 10, 3 seconds and 95%, 600 assessments, 7 years, 5% reconciliation.
- Acceptance scenarios: all 7 stories have observable scenarios, and every FR is cited by a scenario or an SC. Edge cases cover never-assessed, archived, lost ownership, tie, same timestamp, all-zero weights, missing setting (fail closed), mock faults and a shared map point.
- Design tokens `color.status.good`, `steady`, `cooling`, `risk` exist in `packages/design-tokens/tokens.ts`. Naming them follows the F-023 precedent, as the checklist says. No language, framework or product is chosen in the spec.
- Ring fence and sensitivity: Network, Retail-facing and restricted handling are stated for every surface (FR-019, Story 6 sc. 3, 4). Hidden values are never derived into a count, order or placement for a non-holder (FR-007, FR-015, FR-018). Logging holds field names and counts, never values (FR-008). No value goes into a feed, notification or log.
- Governance flags: every flag is answered. "Scores, ranks, profiles" is Yes, with the DC-09 flag and D12. "AI behaviour" is Yes, because the coding agent writes the comments (WVR-002), with the E09 check named. "Sends outside" is No, which is consistent with nothing being sent. No flag decides whether a legal obligation applies; REG rows are listed as "possible".
- Touchpoints use catalogue IDs (SYS-006 / CON-08; SYS-008 / CON-10 not used). Decisions 1 to 6 of the manifest are applied. Nothing brings in CRM, media tools or an external portal. The Release 2 AI health score is excluded (FS-R2-09, A-05).
- The pack's hashes for the four files match the files as they are now. `clarifications-pending.md` ends `assumed=5 open=0`, and the spec has no `[NEEDS CLARIFICATION]` marker, as the author-self-check list requires for assumed defaults.
- The synthetic data stories (FR-025 to FR-028) ask for scripted generation, answer-key entries before the items, no change to the 6 placeholders, and two identical builds. They do not ask for hand-written data.
- I did not run build, test, lint or scans: this gate reviews text only.
