# Independent review: spec gate

Blocking findings: 0

Pass: 4. Reviewed against E01 (`governance/prompts/reviews/E01-spec-review.prompt.md` v2.7.0), the pass 3 review (`f297aecc5d02`), `review/spec-feedback-3.md` (`c679881f40dc`) and `review/impact.md` (`be803ea6ca02`). Files reviewed: `spec.md` (`b3e4a85065f0`), `clarifications-pending.md` (`f6c1a0c431ee`), `checklists/requirements.md` (`4287891fd38e`), `governance/packs/034-administration/G2-pack.md` (`d5c1849451d1`). Relied on the G0 and G1 approval records: `check_gate.py --gate G0 --gate G1` and `--baseline` both passed in this session (**Observed**). The G2 check was not run, as the review rules require.

## Earlier findings (pass 3)

| # | Pass 3 finding | Status |
|---|---|---|
| W1 | A-08 read feedback 2 item 8 ("no new fields, so no schema change") as covering description and order fields only; approver to confirm CR-03 may propose a schema change | **Fixed** by spec feedback 3 item 3, which narrows item 8 to roles, stakeholder groups, topics and categories and states CR-03 is a schema change needing an ADR. A-08 is now recorded as a decision (spec.md A-08 line 374, Assumptions table line 529, CR-03 row line 538) (**Observed**) |
| W2 | `clarifications-pending.md` line 5 said "All five are decided" with six questions listed | **Fixed**. Line 5 now reads "All six are decided: Q1 to Q5 by spec feedback 1, Q6 by spec feedback 3" (**Observed**) |
| Pass 2 W2 | A-07 (no export until F-008 publishes one) | **Still for the approver**, unchanged and correctly so. Listed in the table below |
| Pass 2 W3 | `features.yml` F-034 brief does not name the access-report page | **Still for a person**, unchanged. The agent may not edit the brief |

## Blocking

None.

## Worth fixing

- `spec.md` Story 1 scenario 10 (line 75) vs FR-033 (line 309) and FR-001: scenario 10 says "each type and scale value the pack holds is in its reference list as Active, in the order FS §5.4 gives the scales". Two problems with this new text:
  1. FR-033 requires the pack to hold "at least one retired value of each reference list kind", which includes interaction types and scale values. Once the generator adds those (they can exist only after CR-03 storage is in place), "each type and scale value the pack holds ... as Active" is false for them, and the answer key would give two different expected states for the same value.
  2. "In the order FS §5.4 gives the scales" is right for today's pack, which holds the FS §5.4 defaults (line 367), but the migration rule in FR-001 is "without loss". If an administrator has reordered or renamed a scale value in the setting row before CR-03 lands, resetting to FS §5.4 order would lose that change.
  Fix: reword the Then clause to "each type held today as `srih_interactiontype` text and each value in the `srih_setting` scale rows is in its reference list as Active, in the order the setting row holds it". Then say that the retired values FR-033 adds for these two lists are seeded into the CR-03 storage after the migration, not migrated. No change to scope or to what is built.

## Decisions and assumptions applied (for the approver to confirm by approving)

| Item | Applied | Reviewer view |
|---|---|---|
| Q1 | Option A: "Access report" page and Care navigation item, Compliance Reviewer only, read through F-008's door | Matches F-008 FR-008 and D-Q4. Sound |
| Q2 | Whole-hub totals only; "N of M"; no names | Most restrictive; CR-01 carried to G3. Sound |
| Q3 | Stakeholder groups; access settings not touched | Keeps F-006's controls whole. Sound |
| Q4 | AI field modes section filled by F-019 | Matches manifest decision 1. Sound |
| Q5 | Use and Commitments worked out here; others from the owning feature or a manual result | One definition per measure (P3). Sound |
| Q6 / A-08 | Decided (spec feedback 3, delegated agent): scope kept; storage is CR-03 on F-005, a schema change with an ADR, at G3; existing data migrates without loss | Matches feedback 3 items 1 to 3 word for word. The schema decision stays with a person at G3, as AGENTS.md requires. Sound |
| A-03 | Pilot user = business-role holder; active = opened the hub that week | Assumption; unchanged |
| A-07 | No export control until F-008 publishes an export | Most restrictive. Approver confirms or raises a change request on F-008 |

## Checked and found sound

- Feedback 3 applied in full (**Observed**): item 1 (scope kept) in FR-001, Story 1 scenarios 1 and 5, Story 2 scenario 7; item 2 (CR-03 next to CR-01 and CR-02, need stated not table design, migration without loss) in FR-001, Key Entities "Reference value", Data classes row, A-08 and the CR-03 row; item 3 (narrowing) in FR-001, Story 1 scenario 1, Key Entities "Reference value" and the Data classes row "Reference values", the four places feedback 3 names.
- "Change nothing else": the other edits follow from feedback 3 item 2 and do not add scope. Story 1 scenario 10 makes the "migrate without loss" rule testable. Story 8 scenario 1's new per-value record counts are the data scenario 10 needs. The CON-08 touchpoint (line 487) no longer says F-005 is unchanged, which would now be false. None adds a requirement beyond what feedback 3 decided.
- The fixes break nothing checked: FR-001 acceptance now cites Story 1 scenarios 1 to 10 and scenario 10 exists; FR-002 (scenarios 2 to 6 and 9) and FR-005 (Story 2 scenarios 1 to 3 and 7) still point to the right scenarios; FS-ADM-01, FS-ADM-02 and the F-005 data-model coverage rows match the requirements; `impact.md` carries the migration and its test to the plan and replaces the feedback 2 "move there" fallback with "the person who refuses CR-03 decides", which matches A-08.
- Markers: `spec.md` has 0 `[NEEDS CLARIFICATION]` and 0 `(assumed - pending review)` marks (**Observed**).
- Pack consistency: the G2 pack hashes for `spec.md`, `requirements.md`, `clarifications-pending.md` and `impact.md` match the files. The spec's "Sources used" hash for spec feedback 3 (`c679881f40dc`) matches (**Observed**). Its row for the pass 3 review (`f297aecc5d02`) matched the file before this pass replaced it; that is expected.
- E01 checks 1 to 9 still hold for the changed text. No technology is named (the F-005 field names in FR-001 and scenario 10 are quoted as evidence of today's data, not as a design). Every decision, assumption and change request has an owner and a due point. The AI flag stays "No". Nothing is sent outside the organisation. No CRM, media or external-portal scope is added.
- Human-owned files: the working tree changes only the feature folder and the F-034 pack (`git status`, **Observed**).
- INJECTION-SUSPECT: none. Spec feedback 3 heads itself "Spec feedback 2"; the spec and `clarifications-pending.md` note this, and it changes nothing about the decision.
