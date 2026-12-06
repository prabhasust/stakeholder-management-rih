# Specification Quality Checklist: Stakeholder register and organisation structure

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-04
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- Iteration 1 (2026-12-04): all items pass except the clarification marker. One `[NEEDS CLARIFICATION]` marker remains, in FR-023 (Q1: which identity writes internal people when no user is present). It is left open under `prompts/clarify-headless.md` step 3 because every option needs a change to a human-owned file (integration catalogue, SIM 3.2) or weakens a control. Q2 to Q5 carry assumed defaults, marked `(assumed - pending review)`; `clarifications-pending.md` ends `assumed=4 open=1`.
- Named systems are catalogue ids (SYS-001, SYS-006, CON-01, CON-08), as the governance template asks: they say what is exchanged and with whom, not how. Contract tests, fault modes, the one start command and the access probe (FR-028) are the constitution's acceptance rules (P10) and SIM-CON-08, not design choices.
- Every FR is tied to a scenario or success criterion: FR-001, FR-002 (Story 1 sc. 1, 2, 4, 5; SC-001); FR-003, FR-004 (Story 1 sc. 3, 6); FR-005 (Story 8 sc. 1, Story 6 sc. 2); FR-006, FR-007 (Story 2 sc. 1, 6, 7); FR-008, FR-009 (Story 2 sc. 2 to 5; SC-002); FR-010 (Story 2 sc. 8, Story 3 sc. 3); FR-011 (Story 7 sc. 3; SC-007); FR-012 to FR-015 (Story 3; SC-003); FR-016, FR-017 (Story 4; SC-004); FR-018 to FR-021 (Story 5; SC-005); FR-022 (Story 6; SC-006); FR-023 (Story 7 sc. 1, 2; SC-007); FR-024, FR-025 (Story 8; SC-008); FR-026 (Story 9; SC-009); FR-027 (edge case "records mock is down"; IT-121); FR-028 (SC-012); FR-029 to FR-033 (Story 10; SC-011); NFR-001 (SC-010).
- Iteration 2 (2026-12-04, author self-check): every baseline id cited now has a Scope coverage row (added FS-DM-02, FS 5.1, 5.2, 5.4, FS 12, FS-ACC-05, FS-INT-04, FS-ADM-01, FS-NOT-07, FS-R2-03, SYN-SAF-05; FS-DM-05 changed to covered in part); Story 1's priority no longer cites FS 9.4 S1.
- Iteration 4 (2026-12-05, plan gate feedback 1): spec changes SCH-19 to SCH-23 (`spec-changes.md`). Every item above still passes: FR-014's changed rule has Story 3 sc. 7 and SC-003 (now counting the Relationship Owner case); no marker added. Decisions left to named people are in `open-items.md` (OI-F014-08 to OI-F014-10), not in the spec.
- Iteration 5 (2026-12-05, plan gate feedback 2): no spec change (`spec-changes.md`). Every item above still passes. FR-012 and FR-025 "audited" now have a connector-level test (TS-15, TS-25, TS-28) instead of a door; FR-020's D14 confirmation is due at G3 as the spec says (OI-F014-10).
- Iteration 6 (2026-12-05, plan gate feedback 3): no spec change (`spec-changes.md`). Every item above still passes. The audit test of FR-012, FR-021 and FR-025 reads as the audit call context, and TS-44 adds the negative case (business users and every persona get no history values).
- Iteration 3 (2026-12-04, spec gate feedback 1): Q1 to Q5 decided by the product owner (also security lead and architect under WVR-001). The FR-023 marker is replaced by the decision (Q1 A); no `[NEEDS CLARIFICATION]` marker and no "assumed - pending review" line is left; `clarifications-pending.md` ends `assumed=0 open=0`. New scenarios: Story 3 sc. 7 to 9 (FR-012 to FR-014 rights effects), Story 7 sc. 4 (FR-023 service identity). A-08 added (units); A-06 widened (organisation page). Every changed FR still has a scenario or SC: FR-001, FR-003, FR-004 (Story 1 sc. 2, 3, 6); FR-008 (Story 2 sc. 3); FR-012 to FR-014 (Story 3 sc. 5, 7 to 9; SC-003); FR-017 (Story 4 sc. 5); FR-020 (Story 5 sc. 4; SC-005); FR-023 (Story 7 sc. 1, 2, 4; SC-007).
