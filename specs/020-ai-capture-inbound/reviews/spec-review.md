# Independent review: spec gate

Pass: 1
Blocking findings: 1

Checked against `spec.md` (sha256 `21949d85…`, matches the G2 pack), `clarifications-pending.md`, the baseline manifest and baseline documents, and the E01 checks. G0 and G1 records relied on as in the pack; I did not run the G2 check.

## Blocking
- `spec.md` FR-001 and Clarifications Q1 (the whole "Proposals" group, FR-001 to FR-008): P8 (constitution 1.6.0), BRU-06 and NFR-AI-04 conflict with FS-AIC-01. The author correctly left it open under A4 rule 4 and `prompts/clarify-headless.md` step 3. Approving G2 with Q1 undecided would leave the core of the feature unbuildable, and the decision is a person's, so it is blocking. Fix: the product owner and constitution owner decide Q1 (recommended option A: the grounding rules govern what AI draws on as knowledge, with the check in FR-005) and record the reading. Then replace the marker in FR-001 and refresh the pack. Do not start planning before then.

## Worth fixing
- `spec.md` FR-004 and Q2 (decision needed from the compliance owner): left open correctly, because it needs an approval and would change SYS-009's approved classes. The interim behaviour is safe and stated (no note text sent, item stays reviewable). Not blocking, but FS-CAP-07's acceptance ("500 words return a proposal") stays unmet until decided. The approver should decide it at G2 or accept the interim state knowingly.
- `spec.md` FR-037 item 3 and Story 8 sc. 1: "20 each of sarcasm, two roles, vague dates and missing context" is cited to SYN §9.6. SYN v1.3 line 596 says only "80, flagged in the answer key: sarcasm, two roles, vague dates, missing context". The 20-each split comes from the generator (`data/synthetic/test-plants.ts`), not the baseline. Fix: label the split as an Assumption or Proposal, or require only 80 across the four types.
- `spec.md` Story 8 sc. 4 and FR-039: the measure "Non-stakeholder mail ignored: no capture item raised, ≥98%" (SYN §10.3) is about whether an item is raised. F-020 proposes only on items a user opened or saved, and the Edge Cases section says the user saved the mail. As written the measure cannot be scored against the hub's proposals. Fix: state which feature raises items (F-018 matching) and what this feature scores, for example "no people proposed", or mark the measure out of scope with the carrying feature.
- `spec.md` Story 5 sc. 1 and FR-023: sentiment starts Off, which changes F-019 FR-019's default of Suggest for every capture field. This is covered by Q4 but not named as a change to F-019. Fix: say in Q4 and in Story 5 that F-019's default is overridden for sentiment only, and list it for the plan.
- `spec.md` Story 8 sc. 6: "Local pack counts reconcile within 5%" is a pack target marked [Proposed] in SYN §9.1 (line 520). Restate it as [Proposed] there.

## Checked and found sound
- Hashes of `spec.md`, `checklists/requirements.md`, `clarifications-pending.md` and `.specify/feature.json` match the pack. Counts match: 9 stories, 39 FRs, 4 NFRs, 9 SCs, 2 markers, `assumed=3 open=2`.
- Q3 to Q5 carry a recommended default marked "(assumed - pending review)", with options in `clarifications-pending.md`, and are listed in one table in the pack. Each default is restrictive and reversible. None contradicts an approved source or weakens a control.
- Manifest decision 1 (no Auto mode) is applied (FR-012, Story 2 sc. 8). Decisions 4 and 5 are applied in FR-038.
- Numbers restated from the baseline: sentiment shares 30/50/12/8, 3 meetings and 2 emails, 15 traps, 80 hard cases, Local pack counts, SYN-MSY percentages and counts, and the §10.3 targets (checked against SYN lines 410 to 423, 556, 568, 595, 596, 653 to 658).
- Every FR names its source and story scenario. Every story has observable acceptance scenarios, including the fault, access, opt-out and trap cases.
- No technology choices in requirements. SYS and CON IDs are given for every touchpoint. Data classes are listed per field. Governance flags are answered, and each "yes" names its assessment. The regulatory flag does not decide applicability.
- Out of scope is clear (R2 commitment finding, F-033, F-034, F-036), with a carrying feature for each. Nothing lets the system send anything outside the organisation (FR-030). Nothing adds CRM, media tools or portals.
- Spend cap, processing location and CON-11 change are raised as open items for a person (OI-01 to OI-07), not assumed. FR-031 keeps the feature simulated-only until they are resolved.
- Terms: the glossary holds placeholders only, and the spec lists its terms as proposed.

## Assumed defaults for the approver
| Item | Default | Contradicts a source? |
|---|---|---|
| Q3 | Ask once, when the user first opens the item | No |
| Q4 | Sentiment Off; Suggest only in simulation or with a recorded sign-off | No (overrides the F-019 default; see above) |
| Q5 | Dismissed rows kept as Rejected, with the value and source text removed | No |
