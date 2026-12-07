# Independent review: spec gate

Blocking findings: 7

Pass: 1. Reviewed `spec.md` (SHA-256 `7f28aa51fff4…`), `clarifications-pending.md` (`b0bbdb183817…`), the requirements checklist and the G2 pack against E01 and the specify list in `prompts/author-self-check.md`. Verdict: **not ready**.

## Blocking

- **B1. `spec.md` FR-018, FR-020 (lines 241, 243), Actors table (383), coverage table (332): role action rights are ignored.** FS-ACC-02 and FS §2.2 are not cited anywhere, and F-006 already enforces them (`packages/access-model/role-rights.ts`).
  - Export: FS §2.2 gives the Engager "Own views" only, which F-006 FR-004 reads as records where they are the responsible person. FR-020 lets any maker export a pack full of other people's records. FS-ACC-02 says a user with read but not export "cannot export to Excel, Word or PDF".
  - Create: the Executive ("Read-only") and the Approver have no create right. Yet they are told to mark Reviewed, which creates `srih_briefingpack`, source rows and AI log rows. FR-030 even seeds a saved pack for "each of the three business user types". The service would refuse these writes.
  - Export also has no access re-check. FR-019 re-checks only on open.

  Fix: a person decides (a) what an Engager may export in a pack, and (b) whether saving one's own briefing is a new right for Executive and Approver (a change to the F-006 rights table) or they cannot save. Add FS-ACC-02 with allowed and refused scenarios, and re-check every source and the export right at the moment of export.

- **B2. FR-010 (227), Story 3 scenario 3 (88), edge case (199), SC-002: the AI source rule is weaker than F-019's.** The spec shows an AI line if it has "at least one source the user may open", and withholds it only when its "only sources" are closed to them. F-019 FR-004 withholds the whole answer if **any** source fails, because the text may carry that source's content. It also logs "denied" and raises the AI permission alert. As written, a line mixing an open and a restricted source would be shown. FR-019's re-check on open has the same ambiguity for multi-source lines.
  Fix: state that every source of a line must pass; any failure drops the line, with F-019's log outcome and alert. Apply the same "any source" rule on save, open and export.

- **B3. A-04 (460), Data table (396), FR-019: the saved pack's scope can break ring-fencing, and "maker only" has nothing behind it.**
  - A-04 gives the pack the **subject's** scope. The Data table says the scope **of its sources**. These conflict.
  - A maker holding both scopes would save Retail-facing text into a Network-scoped record. F-006 Decision D1 requires the composite `network-and-retail-facing` for anything spanning both.
  - A meeting subject has no scope at all, but `scope` is required on create.
  - Records are team-owned by scope and sensitivity (FS-ACC-04), so every cleared colleague can read the `srih_briefingpack` row, its source rows and its body through the ordinary record routes. For a meeting pack that includes the maker's calendar subject.

  Fix: take scope from all sources using the D1 composite rule, and say what a meeting pack with no sources gets. Require every route (record doors, change feed, search, AI sources, export) to refuse anyone but the maker. State where that is enforced and whether the platform can enforce it.

- **B4. FR-012 (229), FR-018 (241), Actors table (386): the AI Suggestion log cannot work as written.**
  - A "proposed" entry is required while "nothing of [the pack] MUST be kept". The existing `srih_aisuggestion` requires a `targetRecord` and takes that record's scope, and no pack record exists yet.
  - The spec does not say whether the entry holds the AI text. If it does, unreviewed text is stored, contrary to Q2 and manifest decision 1.
  - The actions "proposed, confirmed, edited, removed" do not match the schema's `accepted`, `edited`, `rejected` or empty.
  - The Compliance Reviewer is said to read these entries. `srih_aisuggestion` is class `business`, and F-006 FR-006 says that role receives no business record.

  Fix: decide the target, scope and content of an entry made before save (for example references only, no text), map the four actions to the schema, and say how the reviewer reads them (or remove that claim).

- **B5. FR-006 (220), FR-007, A-11 (467): what goes in a pack is undefined.** Every section turns on "linked to the subject". A-11 says it covers "which records count as linked", but neither it nor FR-006 says which. Open points:
  - Organisation: do child organisations and its people's records count?
  - Issue: whose commitments, risks, interactions and "latest assessment"? Assessments belong to a person or organisation.
  - Person: do their organisation's records count?
  - Meeting: is it the union over all invitees and their organisations?
  - Commitments and risks: linked by a person link, the source interaction, or both?

  The builder would invent the rule and then write the answer key to match it, so SC-001 would prove nothing.
  Fix: a table of subject kind against section giving the exact link path, for the approver to confirm.

- **B6. A-03 (459), FR-002, Story 2, coverage rows FS-BRF-01 and NFR-PRV-03: briefing from an invite cannot be delivered on the stated dependencies.** F-017 leaves the opt-in record, its log, the check before each call and every calendar HTTP route to F-018. F-018 is not merged, and F-030 depends only on F-028. Under A-03, F-030 then "reads no calendar" and tells the user to use a profile switch that does not exist. A whole P1 story, IT-17 and SYN beat A8 would ship dead while marked "Covered".
  Fix: a person chooses either (a) F-030 waits for F-018 (add the dependency), or (b) F-030 builds the opt-in, its log (FS-CAP-02), the S20 switch and the calendar route, taking the user only from the validated token. Write the choice into the requirements.

- **B7. FR-009 (226), SC-002, A-01 (457), A-02 (458): "Open source" has nowhere to go.** The web app has record pages only for people and organisations. The hub's source links (`/records/<table>/<id>`, `/documents/…`, in `services/bff/src/assistant/answer-view.ts`) match no page. Interaction, commitment, risk, issue, position and assessment pages belong to features that are not merged. A-01 assumes "F-013's record pages", but F-013 delivered a framework and test-only proving pages. FS-BRF-07 ("every point opens its source") would fail. The issue page is also missing, and A-02's fallback (choose an issue on the Briefings page) is in no requirement, while FS-BRF-01 ("Button present in each place") is marked Covered.
  Fix: decide whether F-030 depends on F-016 and F-021 to F-023, or builds a read-only source view for each cited kind. Put the choice in a requirement, add the issue fallback to FR-001 if kept, and mark FS-BRF-01 Partial until the issue page exists.

## Worth fixing

- FR-014, coverage row FS-ACC-08 (333): only exports are logged. Require the restricted and ring-fenced read log (FS-ACC-08, F-006 FR-016) when a pack is generated, saved, reopened and exported, with scenarios. Without it the new route could miss it.
- FR-020, FR-031: no sensitivity marking on the pack page or in the Word and PDF files (FS §9.3 badge, NFR-SEC-D03). A downloaded Ministerial – restricted pack would leave the hub unmarked.
- FR-019, FR-020, SC-005: a saved pack whose quoted position is later retired or replaced would still quote it on reopen and export. Say whether it is dropped or flagged (FS-POS-06).
- FR-027 against FR-028 (256, 257): the answer key has default and non-default filter cases, but the assistant seed is keyed only by subject and user type. The AI summary depends on the time frame, so SC-001 cannot pass for both. Add the filter case to the seed key.
- FR-018, Key Entities (286): `srih_briefingpack` has no reviewer or reviewed-on field and does not allow extra properties. Its `body` is limited to 20,000 characters, which 24 months of lines may exceed. Flag the schema change (ADR, G3 change request) and say what happens when a pack is too long.
- Q6, FR-004: cite FS-DM-05 (how role filters work) and say why issues, risks, commitments and positions are not filtered although they carry role links. "Government roles" should be the "Stakeholder" side roles of FS §5.4.
- FR-031, Q5: nothing says what **Preview** does, and no scenario tests it. The §12.2 version badge and serif headline are dropped without saying so. §12.2's "Export draft" conflicts with Q2; note the renaming.
- Coverage table: no rows for FS-ACC-02 (see B1), FS-ACC-10, FS-COM-01, FS-COM-03, FS-RSK-01, FS-RSK-02, FS-PRI-01, FS-DM-05, NFR-SEC-D03 or SIM-DAT-05, although several are cited. The G2 pack's "every ID the spec cites has a row" is wrong. Refresh the pack after edits.
- FR-003: an invitee who matches an unverified person, or several people with one work email, is not covered by a scenario.

## Assumed defaults for the approver

| Q | Default | Reviewer's view |
|---|---|---|
| Q1 | Brief from an invite inside the hub, own calendar, opt-in | Sound, but depends on B6 |
| Q2 | Save and export only once Reviewed | Matches manifest decision 1; the AI log needs B4 |
| Q3 | Only the maker opens a saved pack; sources re-checked | Sound intent; enforcement gap in B3 |
| Q4 | Download only; no stored copy | Sound |
| Q5 | Owner's §12.2 pattern without the message guard | Sound (FS-R2-21 is Release 2) |
| Q6 | Fixed time frames; current-state sections never narrowed | Acceptable; cite FS-DM-05 |

## Checked and found sound

- `check_gate.py --gate G1` passes (run in this review).
- FS-BRF-01 to FS-BRF-07 wording and numbers (seven sections, "None recorded", last 6 months and all roles, Word and PDF, "Points to note") match FS v1.5. NFR-PERF-06's 2 minutes and the 5-minute measure are restated.
- Manifest decision 1 is applied: no Auto, and no save or export before review. Decisions 4 and 5 are applied to new test data.
- Hidden fields and opinion markers are kept out of packs for every user, consistent with F-019 Decision SF1.
- Nothing sends anything outside the organisation; the message guard is left to Release 2.
- Integration touchpoints use `SYS-` and `CON-` IDs, and the AI and other governance flags are answered with their assessments.
- The spec has no `[NEEDS CLARIFICATION]` markers, and its hash matches the G2 pack.
- No instruction aimed at the reviewer was found in the material read.
- Not checked: the traceability script was not run, and the hashes in "Sources used" were not re-computed apart from `spec.md` and `clarifications-pending.md`.
