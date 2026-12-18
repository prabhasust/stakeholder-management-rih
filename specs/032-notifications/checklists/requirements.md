# Specification Quality Checklist: Notifications (F-032)

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-08
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain — 0 in `spec.md`. Q1 and Q2 were ruled by the coordinator under DLG-001 (2026-12-18); what a person still has to decide is held as open items (OI-F032-EMAIL, OI-F032-RESTRICTED, OI-F032-SVC-CAPTURE, OI-F032-SVC-TEAMS, OI-F032-SECALERT, OI-F032-R2CARRIERS)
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

- **Iteration 1** (2026-12-08): the author self-check for specify (`prompts/author-self-check.md`) found and fixed:
  - TLS 1.2 (NFR-SEC-D01) and residency (NFR-ARC-01, NFR-ARC-02) had no acceptance scenario. Added as Story 10 scenarios 10 and 11.
  - FR-013 (fixed wording) had no scenario. Added as Story 5 scenario 7.
  - FR-036's "identical rebuild" had no scenario. Added to Story 8 scenario 11.
  - Coverage rows D12, MS-30, D18, CF-07, NFR-SEC-A11, SYS-003, FS-DQ-05, NFR-MNT-01 and the SIM §3.2 service-identity row named no acceptance scenario. Each now names one.
  - FR-005, FR-006 and FR-015 were labelled wholly Assumption although their core is a baseline rule. They are now Source, with the assumed part named.
- Words such as "Teams", "email" and "HTTP 429" are the baseline's own terms (FS 6.17, SIM-M365-02), not technology choices.
- **Iteration 2** (2026-12-18, spec feedback 1): the nine blocking findings and the worth-fixing list were applied as the coordinator ruled (`review/spec-feedback-1.md`). The specify list in `prompts/author-self-check.md` was then run again:
  - every baseline ID cited has a coverage row (BRU-08, FS-CAP-06, FS-POS-04, FS-RSK-02, MS-02, NFR-RF-03, NFR-SEC-L01, DC-10, DC-11, NFR-UX-02, NFR-UX-05, SYS-006 and SIM §5.2 were added; the D12 row was corrected);
  - the numbers are restated where used: 5 minutes, 9:00 am (Proposal), 7 days, 10 seconds, HTTP 429, 50%, and the 1 CON-04 access plant (Observed);
  - catalogue ids are named (SYS-001, SYS-003, SYS-006, CON-04; CON-02 as not built); the AI flag stays No (Ruling 5).
- **Iteration 3** (2026-12-18, spec feedback 2): B10 applied as the coordinator ruled. The notification entry gains "Teams allowed: yes or no" (FR-010, FR-043, FR-045, Key Entities, Data table, D12 coverage row, Edge Cases, Story 7 scenario 12), with new Story 5 scenario 12 (reclassified to restricted before the send: no Teams message, in-hub entry stays). Also: SC-007 (once per job send), Story 8 scenario 9 and SC-010 (in-hub entry only for the permitted viewer), FR-002 (writes: only the hub's own store), FR-007 (capture summary excluded), Story 8 scenario 19 and FR-044 (transcript at or below `general`), A-03 kept as a Proposal for the G2 pack (superseded in iteration 4). Coverage rows for FS-ACC-01 to 05 and MS-18 name the new scenario.
- **Iteration 4** (2026-12-18, spec feedback 3): A-03 now follows FS-COM-02, so consulted users are recipients under the same rules as informed users (FR-001, FR-002, Actors table, Story 1 scenarios 2, 9 and 10; the FS-COM-02 coverage row is now Covered). FR-046 and A-01 name F-032 as the wirer of the "set to no" step, in the access model's change path (F-006); FR-041 and new Story 5 scenario 13 add the "moved into a ring-fenced scope after the event" case. FR-002 gains the sentence that the reminder job sets "Teams allowed" from SYS-006 step 1 in the same run that sends it. The plan-stage point about a single decision point for the stored-decision check and the Teams call is not in the spec, as instructed. No credential-like values were added.
- Counts as left: 10 user stories, 94 acceptance scenarios, 47 FRs, 5 NFRs, 12 SCs, 0 clarification markers, 3 assumed defaults (Q3 to Q5), 3 rulings (Q1, Q2, Q6), 3 further proposals (P-07 to P-09), 6 new open items.
