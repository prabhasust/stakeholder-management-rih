# Specification Quality Checklist: Joiners, movers and leavers

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-03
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

- Iteration 1 (2026-12-03): all items pass.
- Named systems are catalogue ids (SYS-001, SYS-006, SYS-011, CON-01, CON-08, CON-13) and one already-approved permission (`Directory.Read.All`, FR-012). They name what is exchanged and with whom, as the governance template asks. The baseline already says CON-01 picks up directory changes on a schedule (SIM 3.2); FR-012 states it as a source fact. The pick-up interval and whether change notifications are added are left to the plan, within FR-007's one-hour cap (FR-013, FR-015).
- `[NEEDS CLARIFICATION]` markers: 0. Q1 to Q5 were decided by the product owner in G2 feedback 1. Q6 (alert timing) has an assumed default pending review at G2 (`clarifications-pending.md`).
- Every FR is tied to an acceptance scenario or success criterion: FR-001 (Story 1 sc. 3, SC-005); FR-002/003 (Story 1, SC-001); FR-004 (Story 2, SC-002); FR-005 (Story 3, SC-003); FR-006 (Story 4 sc. 1 to 3, SC-004); FR-007 (all "hour" scenarios); FR-008 (Story 1 sc. 4); FR-009 (Story 3 sc. 4, SC-006); FR-010 (Story 4 sc. 4, SC-010); FR-011 (Story 4 sc. 5, SC-007); FR-012 (Story 5 sc. 8); FR-013 (Story 5 sc. 3); FR-014 to FR-018 (Story 5 sc. 1, 2, 6, 7, SC-009); FR-019 to FR-024 (Story 5 sc. 4, 5, SC-008; FR-020 by SC-006).
- Iteration 2 (2026-12-03, author self-check): added Story 5 scenario 8 for FR-012 and the safety checks of FR-024 to Story 5 scenario 4, so every FR has an observable scenario.
- Iteration 3 (2026-12-03, G2 feedback 1 applied): all items still pass. New and changed FRs are tied to scenarios: FR-004 (Story 2 sc. 1, 2, 5; SC-002); FR-005 (Story 3 sc. 1 to 3 and 5; SC-003); FR-010 (Story 4 sc. 4; SC-010); FR-015 (Story 5 sc. 9; SC-012); FR-025 (Story 4 sc. 6; SC-011).
- Iteration 4 (2026-12-03, G2 feedback 2 applied): all items still pass. FR-025 now names the mechanism (one `flow.failed` event per outage; F-008's existing "Flow failure" rule raises the alert) and is tied to Story 4 sc. 6 and 7 and SC-011. New FR-026 to FR-029 (support elevation, F-008 D-Q1) are tied to Story 6 sc. 1 to 7 and SC-013; FR-007 states the elevation exemption; FR-019 item 10 and FR-020 add the pack data for them. SC-010 is limited to the fault modes that stop confirmation. Q7 (CON-01 and support-group membership) has an assumed default; 0 `[NEEDS CLARIFICATION]` markers. Event field values left to the plan are named plan items PI-01 to PI-03, not hidden.
