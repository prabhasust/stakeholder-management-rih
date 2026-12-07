# Changes made to `spec.md` during the plan stage

**Source**: plan feedback 1 (`review/plan-feedback-1.md`, 7 Dec 2026), which asks for a spec change. The product owner's decision of 7 Dec 2026 makes F-051 the theme feature. **The coordinator re-approves G2 after this round.** The earlier plan made no spec change (it said "None"); this list replaces it.

| # | Change | Where in `spec.md` | Reason (feedback section) |
|---|---|---|---|
| 1 | Title changed to "Theme across every screen"; the Input line keeps the original brief and adds the owner decision; Status and relation table rewritten | Title, Status, Input, "How this spec relates" | 1 |
| 2 | Stories 1 to 6 removed (work record, feed, keyboard shell, adoption, proof and test-data for the families); their scenarios, edge cases, success criteria and pack cases moved out and recorded in `review/moved-out.md` with where each goes | Stories; Edge cases; SC-001 to SC-005, SC-009 | 1 |
| 3 | Requirements FR-001 to FR-015, FR-017 to FR-020, FR-022, FR-023, FR-028 removed from F-051 (moved out). FR-016, FR-021, FR-024 to FR-027 kept and limited to the theme; FR-029 to FR-031 kept for Story 0 cases only | Requirements | 1 |
| 4 | Story 0 expanded to 19 scenarios; new requirements **FR-046 to FR-058** (sidebar, header, SIMULATED DATA tag, canvas and cards, section titles, type strips, controls, type, dark and contrast, Home layout, every screen, automated checks, "Use the theme") | Story 0; FR-046 to FR-058 | 2, 3, 4 |
| 5 | **FR-041 amended**: the donut charts are filled now from counts of records the user may open; a refused Home card read shows nothing and no hint; trust facts come from the read's reply. The count read is named in the plan (ADR-F051-03) | FR-041 | 2 (11), 7 |
| 6 | **FR-044 and SC-012 replaced**: a screenshot of every screen at 1280 by 800 in light, four named screens also in dark and contrast, placed beside the target by the G5 pack | FR-044; SC-017 | 4 |
| 7 | **FR-036 amended**: under 768 CSS pixels the search entry is an icon button; the capture inbox count is absent until F-018 is merged and switched on | FR-036 | 6, 7 |
| 8 | **FR-032** records that the owner's sentence-case decision settles the conflict with FS §9.2, §9.5 and S1 | FR-032; Clarifications | 7 |
| 9 | **FR-043 amended** (visual-structure tests updated and listed); **FR-045 amended** (phase 1 content, stop, 40 tasks) | FR-043, FR-045 | 4, 5 |
| 10 | New success criteria SC-016 to SC-020; SC-006, SC-007, SC-008, SC-010, SC-011, SC-013, SC-014, SC-015 restated for the theme | Success Criteria | 4 |
| 11 | New assumptions A-10 (outline icons), A-11 (F-016 and F-028 screens), A-12 (target values are token proposals); A-02, A-03, A-05 removed with the moved stories; A-04 narrowed to the count read | Assumptions | 2, 3 |
| 12 | Q1 to Q5 travel with the moved-out stories; Q6 and Q7 stay | Clarifications | 1 |
| 13 | Scope coverage table rewritten: moved ids are listed as out of scope with their carrying feature; Sources used gains `design/target.html` (`e8b004dd6bbc`) and `review/plan-feedback-1.md` | Scope coverage; Sources used | 6 |
| 14 | Governance flags updated: no feed or opinion fields; the count read can be a new door (public interface, "Yes (possible)") | Governance flags | 2 |
| 15 | **Reviewer note** added to FR-042: the target does not draw the help strip; kept as one quiet line; the coordinator may drop it (OI-F051-11) | FR-042 | 2 (10) |

Hashes: the spec hash in the G2 and G3 packs is the hash of the file as left by this round.
