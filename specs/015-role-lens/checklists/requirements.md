# Specification Quality Checklist: Role lens

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-07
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

- Validation pass 1 found three requirements with no acceptance scenario: FR-005 (the automated lens check), FR-016 (the "hub is busy" message) and FR-017 (mock contract and fault tests). It also found three cited ids with no coverage row: FS 2.2, SIM 3.2 and constitution P10. All six are fixed: Story 3 sc. 7, Story 1 sc. 9, Story 6 sc. 4, and three new coverage rows. Pass 2 found nothing more.
- 0 `[NEEDS CLARIFICATION]` markers. Q1 to Q7 were decided at spec gate reviews 1 and 2, and three follow-up points at review 3, by the coordinator under DLG-001; see `clarifications-pending.md` (`assumed=0 open=0`). Proposals P-03 and P-06 to P-11 are still to be confirmed.
- "Records mock", "start command" and "access probe" name test surfaces that the constitution (P10) and SIM require. They do not choose a technology. `/framework/records/{table}`, `peopleWithoutRole` and `confirmInteraction` are names of existing surfaces that the review asked the spec to point at.
- Scope boundary: no AI runs in this feature (Q3). F-016 owns the confirm rule and role form (Q2). Home pills are not in this feature (Q5, OI-F015-02).
- Validation after review 1 added acceptance scenarios for the non-functional requirements (Story 3 sc. 9; Story 6 sc. 5) and recorded two plan risks as open items (OI-F015-04, OI-F015-05).
- Validation after review 2 added Story 5 sc. 7 and 8 (hidden suggestion; role source kept and never claimed without an entry) and the pack cases for a retired suggested role and a hidden suggested person.
- Validation after review 3 added Story 5 sc. 9 to 11 (suggested role no longer allowed; person already linked; access to the log entry), the matching pack cases, P-11 (two rows given the same role make one link) and OI-F015-07.
