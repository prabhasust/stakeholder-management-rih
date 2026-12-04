# Specification Quality Checklist: Assistant Connector and AI Controls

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

- Iteration 1 (2026-12-04) found three issues, all fixed:
  1. IT-76 ("AI spend cap reached": AI pauses, alert raised, manual work continues) is a baseline
     scenario for the cap but had no coverage row. Added a row and cited it in Q4, FR-020 and Story 3
     scenario 9.
  2. The "Sources used" table held placeholder hashes. Replaced with SHA-256 prefixes taken in this
     checkout; the five baseline hashes match the manifest.
  3. Q3's four user types were not shown to exist in the pack. Added the observation that
     `seeded-hub-users.json` (pack 2.5.0) holds one of each.
- Implementation words that remain come from the baseline sources and name behaviour a test observes,
  not a technology choice: HTTP 429 and "retry time" (SIM-M365-02), token checks (SIM-MCK-04,
  SIM-M365-04), one contract file read by connector and mock (SIM-CON-03, SIM-MCK-01). Product names
  (Copilot Studio, Dataverse, SharePoint) appear only in the integration touchpoints table, which
  names catalogue systems by their `SYS-…` ids.
- Iteration 2 (2026-12-04, after spec feedback 1): Q1 to Q6 and OI-03 are decided in writing
  (**Decision SF1**); options and decisions are in `clarifications-pending.md`. No
  `[NEEDS CLARIFICATION]` marker and no "assumed - pending review" line is left. The spend cap is
  withdrawn (FR-020, Story 3 scenarios 8 and 9 kept as numbered "removed" lines); hidden-field
  content never reaches SYS-009 or any answer; the permission-test user (1) is the Sensitive-cleared
  Network engager; NFR-PERF-05 is restated with its 90%; write attempts are refused; fault fixtures
  sit outside the counts; the permission alert is for access reasons only. SC-013 and SC-014 were
  added. All 16 items re-checked and still hold.
- Iteration 3 (2026-12-05, after spec feedback 2, which repeats feedback 1 unchanged, and review
  pass 2): the blocking finding is fixed. The "seeded opinion value" is now a planted opinion marker
  in a free-text hidden field (A-10), and the seed-build check no longer matches plain sentiment
  words, which `WRITE-005` uses (A-09 revised). The connector refuses sandbox and live while no AI
  spend cap is in force (FR-014, Story 7 scenario 10, SC-015, A-11). A deleted or archived source is
  withheld without the permission alert (A-12). The four test users are named by `hubUserId` (A-13).
  All 16 items re-checked and still hold.
- Scope: the brief says "Out of scope: nothing stated". Items the spec marks out of scope are those
  the baseline or roadmap gives to another named feature (F-020, F-028, F-029, F-030, F-034, F-036);
  each has a reason in the coverage table.
