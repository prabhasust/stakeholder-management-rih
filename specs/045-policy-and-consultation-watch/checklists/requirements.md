# Specification Quality Checklist: Policy and Consultation Watch

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-18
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

- Iteration 1 found four gaps, all fixed in iteration 2:
  - FR-021 (Local pack reconciliation) had no scenario that showed it; it was added to US5-3.
  - NFR-002 and NFR-003 cited scenarios that did not show them; US4-9 and US4-8 were added.
  - FR-012 did not restate the five fault modes; they are now listed with the 10-second delay and HTTP 429.
  - Several coverage rows named no scenario; each now does.
- 0 `[NEEDS CLARIFICATION]` markers. 5 questions (Q1 to Q5) have defaults applied, marked `(assumed - pending review)`, and are listed in `clarifications-pending.md` for the person at G2.
- Named connectors (CON-15, CON-16, CON-08), catalogue systems, the HTTP 429 status code and the read position appear because the baseline and the governed template require catalogue IDs and restated numbers. They name what is exchanged, not how it is built.
- SC-008 (2 minutes) is a **Proposal** with an owner; no baseline number exists.
- Spec feedback 2 applied (iteration 3): receipt refresh moved from the no-user watch read to the viewing user (FR-010, US3-1, US3-4, US3-7, US4-6, FR-012); the exact read and write set of the no-user watch read written in the decisions, FR-001, Actors and access, the SYS-006 row, the NFR-SEC-A11 rows and OI-F045-SVC; US2-9 and SC-002 check the request log and store log; US2-11 added (two users at once); audit records named in FR-014 and US4-5; the rejection effect marked a Proposal (US2-3, FR-007, P-01); FR-022 gained three cases. Counts now: 5 user stories (US2 has 11 scenarios, US3 has 7); FR-001 to FR-022, NFR-001 to NFR-003, SC-001 to SC-008; 0 `[NEEDS CLARIFICATION]`; 5 assumed defaults (Q1 to Q5), 0 open questions.
- OI-02 (which connector reads consultations: texts conflict with F-037 Decision Q1) is carried open and due before this feature's plan.
