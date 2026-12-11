# Specification Quality Checklist: Dashboards and Role-Based Reporting

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-09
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

**Result**: 16 of 16 items pass after feedback round 1. The product owner decided Q1 on 9 Dec 2026 (option A
as the interim: reports carry `general` and `sensitive` only), so the `[NEEDS CLARIFICATION]` marker in FR-012
is removed. Q1 stays an open item for the product owner (OI-09: options B or C later, and a baseline change
request for FS-RPT-01 and FS-RPT-03). The other four questions (Q2 to Q5) have their defaults applied and
marked "(assumed - pending review)".

**Feedback round 1** (`review/spec-feedback-1.md`): spec made consistent with option A in FR-003, FR-005,
FR-010, FR-012, FR-014, FR-042, FR-045, new FR-049 and SC-014, Story 1 scenario 5, Story 2 scenarios 2, 4, 9
and new 12, Story 3 scenario 1, Story 6 scenario 6, Story 7 scenario 5, SC-002 and the coverage table. The
areas are defined (P-04), dashboard terms are marked proposed, A-12 (personal view location) and the A-05
verification task are added, and the Q2 note on the compliance reviewer is added.

**Iteration 1 findings, fixed in the spec** (author self-check, `prompts/author-self-check.md`, specify list):

1. FR-024, FR-025, FR-027, FR-028, FR-044 and FR-048 pointed at a whole story or at an SC, not at a scenario a
   person can observe. Added Story 1 scenarios 12 to 17 and Story 6 scenarios 20 and 21, and pointed each FR
   at its scenario.
2. The AI flag said "No", but any new pack text (the CON-10 planted opinion marker) is written by the build's
   coding agent under WVR-002. The flag is now "Yes (build time only)", naming the E09 check; manifest
   decision 4 was added to the coverage table.
3. Citations corrected: the Retail-side probe is SIM §5.6 and the showcase step is SIM §8 step 11 (were cited as
   §7); IT-45 removed from Story 8 (it is about direct calls); NFR-ARC-01 replaced by D12 for "no copy of
   report rows"; MS-06 marked as applied by the same rule (it is written for Graph scopes).
4. NFR-PERF-10 (lists paged), cited in an edge case, was missing from the coverage table; added. NFR-UX-03's
   contrast figures (4.5:1, 3:1) restated in Story 1 scenario 14 and NFR-005.

**Iteration 2**: re-read against every item above and the specify list; no further findings.

**Implementation-detail check**: the spec names Power BI only as the catalogue's name for SYS-008, and Excel,
Word and PowerPoint only as the export formats FS-RPT-05 names. HTTP 429, the 10-second delay and the screen
widths are baseline numbers restated as the self-check asks. No language, framework, storage or interface
design is chosen.
