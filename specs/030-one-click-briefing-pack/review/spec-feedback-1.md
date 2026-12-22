# spec gate feedback #1

Spec gate decision for F-030, pass 1 review, product owner (security lead and, under the single-approver waiver, compliance owner), 8 Dec 2026. **Not approved.** Revise `spec.md` and `clarifications-pending.md` for every item below, then return to this gate. Each choice is the more restrictive one, and none adds a new access right.

## Product owner decisions
- **B1, role rights (FS-ACC-02, FS §2.2, F-006 FR-004):**
  - (a) **Export:** a pack may be exported only if every record it draws on is within the user's export right. For an Engager that is their own records; otherwise the export is refused with a plain message naming nobody. Re-check every source and the export right at the moment of export.
  - (b) **Saving:** no new right. An Executive or Approver may generate and read a briefing but **cannot save or mark it Reviewed**; the screen does not offer it. Seed saved packs only for user types that hold the create right.
  - Add FS-ACC-02 with allowed and refused scenarios.
- **B6, briefing from an invite: waits for F-018.** Add F-018 as a dependency for Story 2 only (opt-in record, its log, the check before each calendar call). F-030 builds the rest. Mark FS-BRF-01's invite part, IT-17 and SYN beat A8 as carried after F-018 merges, not Covered. `features.yml` is the owner's: record **OI-F030-01** to add the dependency.
- **B7, "Open source": depend on the features that own those pages** (F-016 interactions, F-021 commitments, F-022 issues and positions, F-023 risks). No new read-only source views in F-030. Put this in a requirement. Until a kind's page exists, its citation is shown without a link and marked so. Add the issue fallback (choose an issue on the Briefings page) to FR-001, and mark FS-BRF-01 Partial until the issue page exists.

## Other blocking findings
- **B2, AI source rule:** every source of a line must pass; if any fails, the whole line is dropped, with F-019's "denied" log outcome and AI permission alert. Same rule on generate, save, open and export.
- **B3, saved pack scope and privacy:**
  - Scope is worked out from **all** sources with F-006 Decision D1's composite rule (`network-and-retail-facing` when both). A pack with no sources cannot be saved.
  - Every route (record doors, change feed, search, AI sources, export) refuses anyone but the maker. Say where this is enforced. If it cannot be enforced on every route, saving is dropped from this build and the pack is download only.
- **B4, AI Suggestion log:** an entry made before save holds **references only, never AI text**. Its target is the subject record, and it takes that record's scope. Map the actions: proposed → empty, confirmed → `accepted`, edited → `edited`, removed → `rejected`. Remove the claim that the Compliance Reviewer reads these entries.
- **B5, what goes in a pack:** add a table of subject kind against section, giving the exact link path. Default to **direct links only**: no child organisations, no records of an organisation's people unless linked to the organisation itself, issue sections from records linked to the issue, a meeting as the union over invitees who match exactly one verified person. The approver confirms the table at the next pass.

## Worth fixing (all accepted)
- Log restricted and ring-fenced reads on generate, save, reopen and export (FS-ACC-08, F-006 FR-016), with scenarios.
- Show the sensitivity badge on the pack page and mark the Word and PDF files with it (FS §9.3, NFR-SEC-D03).
- A quoted position that has been retired or replaced is dropped on reopen and export, with a note (FS-POS-06).
- Add the filter case to the assistant seed key so SC-001 can pass for default and non-default time frames.
- Flag the `srih_briefingpack` schema change (reviewer, reviewed-on, body limit) for an ADR and G3 change request; say what happens when a pack is too long.
- Q6: cite FS-DM-05 and use the "Stakeholder" side roles of FS §5.4; say why issues, risks, commitments and positions are not narrowed.
- Define Preview with a scenario; say which §12.2 parts are dropped and that "Export draft" is renamed under Q2.
- Add the missing coverage rows (FS-ACC-02, FS-ACC-10, FS-COM-01, FS-COM-03, FS-RSK-01, FS-RSK-02, FS-PRI-01, FS-DM-05, NFR-SEC-D03, SIM-DAT-05) and refresh the pack.
- FR-003: an invitee matching an unverified person, or several people with one work email, is left out, with a scenario.

## Defaults
Q1 (with B6), Q2 (with B4), Q3 (with B3), Q4, Q5 and Q6 (with the fix above): accepted.
