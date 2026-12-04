# Independent review: spec gate

Pass: 2

Reviewer: independent reviewer run (read-only), 2026-12-04. Followed `prompts/independent-review.md` (later-pass rules), `governance/prompts/reviews/E01-spec-review.prompt.md` (v2.7.0) and the "Specify and clarify" list in `prompts/author-self-check.md`. Relied on the G1 approval record: `check_gate.py --gate G1` and `--baseline` both passed in this session (**Observed**). G2 was not checked; its approval does not exist yet, as expected. Read `review/spec-feedback-1.md` as the written decision for this round.

Blocking findings: 2

## Earlier findings (pass 1)

| # | Pass 1 finding | Now |
|---|---|---|
| B1 | Q1 open: which identity writes internal people (FR-023) | **Fixed.** The marker is replaced by decision A (FR-023, Story 7 sc. 4, SC-007, touchpoints, Actors). The catalogue change is commit `8d1e204` on the base branch `chore/sdd-factory-setup`, as the spec says. It is not on this branch yet; the `main` branch does not have it (**Observed**) |
| B2 | Q2 default could not be built: document status, undefined "open", organisation roll-up, Roles seen on organisations | **Fixed.** FR-003 shows stored status with no "open" filter, and document type and date for documents. FR-001, FR-004 and A-06 roll an organisation up over its people and units' people. FR-004 and FR-017 keep Roles seen off organisations |
| W1 | Q5 effects on "own" rights not stated | **Fixed.** FR-012 to FR-014, Story 3 sc. 5, 7 to 9, SC-003 |
| W2 | Person in a unit: unit record or top organisation? | **Fixed** as A-08, FR-007, FR-008, FR-019. The fix introduces the second blocking finding below |
| W3 | SYN 7.4 "name that applied on the day" not carried | **Fixed.** FR-021 and the coverage row name F-016 |
| W4 | NFR-SEC-A11 not cited | **Fixed.** FR-023, coverage row, NFR table |
| W5 | Actors rows for Engager and Relationship Owner | **Fixed** |
| W6 | New terms not marked proposed | **Fixed.** Terms used row |
| W7 | NFR-001 measurement not labelled | **Fixed.** Labelled **Proposal**; the coverage row is now "Covered in part" |
| W8 | FR-020 hidden level could be inferred (ADVISORY) | **Fixed.** Most restrictive form; D14 must confirm it before G3 |

## Blocking
- `spec.md` FR-023 (line 292), FR-014 (line 271), FR-006 (line 260), FR-032 (line 326): **the fix to Q1 leaves the scope, sensitivity and owner of internal people undecided, and it contradicts FR-014.**
  - FS-ACC-03 says each record belongs to one ring-fence scope. FS-ACC-04 says each record carries a sensitivity level. FR-032 requires each seed item to carry scope, sensitivity and responsible person.
  - FR-006, which gives a new record its scope and sensitivity, covers external people and organisations only. Nothing says which scope or level the directory sync gives an internal person. No other source does either: the F-005, F-006 and F-009 specs, and the SYN spec, are silent (**Observed**, grep).
  - This choice changes what gets built. FS-DM-02 (F-005 FR-017) says an interaction cannot be confirmed without an internal person link. If each colleague's internal person is held in one scope only, users in the other scope cannot link that colleague. It is a ring-fencing decision that belongs to a person (security lead, product owner).
  - The terms paragraph (line 31) makes every person in the register a stakeholder. FR-014 says "a stakeholder created in the hub MUST have exactly one primary owner from creation". The new FR-023 text forbids the sync identity to create a relationship assignment, so a synced internal person cannot meet FR-014.

  Fix: a person decides, and FR-023 states:
  - which scope or scopes, and which sensitivity level, an internal person receives;
  - whether internal people are stakeholders for FR-012 to FR-014 (if not, say so in FR-014);
  - who their responsible person is (for example, the paired hub user, under FS-DM-09).

  Then add the case to FR-030 item 10 and its expected result to FR-031.
- `spec.md` FR-008 (line 262) and A-08 (line 370) against FR-009 (line 263), FR-020 (line 283) and SC-002/SC-005: **the "same top organisation" rule can reveal a hidden organisation.**
  - "Top organisation" is defined on the real hierarchy (Terms, line 31).
  - The pack plants an organisation the user may not open with a unit below it that the user may open (FR-030 item 3).
  - Suppose the hidden organisation is the top, or is the only ancestor that two visible units share. Then two same-name people in those units trigger a warning only because the hidden record exists. FR-020 requires the user's view to be the same as a hierarchy with the hidden level removed. FR-009 forbids any message "that differs because such a record exists".
  - The two MUSTs contradict each other, and the plan would have to choose.

  Fix: in FR-008 and A-08, work out the top organisation over the organisations the user may open, as FR-020 shows them. Add a duplicate case to FR-030 item 5 whose only shared ancestor is hidden, and include the duplicate warning in the D14 confirmation that FR-020 already requires.

## Worth fixing
- `spec.md` A-08 "Reviewer note" (line 370), A-08 row (line 546), G2 pack section 5: **an option is left open in an approved artifact.** The note says the product owner "may instead name the level that counts as 'top' before G3". The spec applies feedback item 4 as written, so approval does not leave this undecided. But a standing "may instead" invites a change after G2. Fix: the approver settles it when approving (keep item 4, or name the level), and the note becomes a decided line. If the second blocking finding is fixed by working over the visible hierarchy, the "ACT Government" root question becomes smaller: it then affects only users who may open the root.
- `spec.md` FR-012 (line 269) with FR-014 (line 271), Q5 (i) and (iii): **an SRIH Engager can hand over primary ownership straight after creation.** FR-014 says an Engager may name only themselves at creation. FR-012 lets anyone who may update the stakeholder change its primary owner, and an Engager may update "own" records. So the Engager can create the record and then reassign it, losing their own rights in the same step (FR-013). This follows the feedback as written. Fix: if that is not intended, say in FR-012 whether an Engager may give away primary ownership. Otherwise no change is needed.

## Assumed defaults for the approver
None remain. Q1 to Q5 are decided in `review/spec-feedback-1.md`. `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 0 "assumed - pending review" lines, and `clarifications-pending.md` ends `assumed=0 open=0` (**Observed**, grep). The assumptions to confirm by approving are A-02 to A-08, with A-06 and A-08 newly widened or added this round.

## Checked and found sound
- **Hashes**: the G2 pack's SHA-256 for `spec.md`, `checklists/requirements.md`, `clarifications-pending.md` and `.specify/feature.json` match the files on disk. So do the "Sources used" entries for `spec-feedback-1.md` (`d26a9bf24fa2`), the pass-1 review (`ea1b4e29fc3d`) and `integration-catalogue.yaml` on this branch (`967b17b44fea`) (**Observed**).
- **Catalogue claim**: commit `8d1e204` changes SYS-006 `acts_as` to add "the directory sync creates and updates people of type Internal only, nothing else (D19, NFR-SEC-A11, F-014 FR-023)". This matches FR-023. The pack correctly says the change is not yet on this branch.
- **Human-owned files**: the run changed none. Since the starting commit `62f1f25`, the only tracked change is `spec.md`. The other new files are in the feature folder and its pack folder (**Observed**, `git diff --stat 62f1f25`).
- **Feedback items 1 to 9**: each is applied where the pack's section 6 says. The text matches the decision's wording, including "refused to user tokens" (FR-023, Story 7 sc. 4, SC-007) and the "audited" primary-owner change with who, when, earlier and new owner (FR-012, Story 3 sc. 9, SC-003, Data and classification row).
- **Q2 decision**: the organisation page has no Roles seen (FR-004, Story 1 sc. 6). The role-seen filter lists people only (FR-017). "Open" values and filters are carried by F-021 to F-024 in the FS-REG-09 coverage row.
- **Coverage**: new rows for NFR-SEC-A11 and constitution P6. D19's row names the SIM 3.2 text update as carried to G7. FS-DM-08 and FS-REG-06 cover the new Story 3 scenarios. Every changed FR still has a scenario or SC.
- **E01 checks 3, 5, 6, 8, 9**: no technology choice added. Scope is unchanged. New terms are marked proposed. Governance flags still name their assessments (D11 now covers the service-identity use). Nothing is sent outside the organisation.
- **Requirements checklist**: 16 of 16 ticked. Iteration 3 records this round accurately.
