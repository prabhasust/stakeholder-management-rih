# Specification Quality Checklist: Outlook Mail and Calendar Connectors

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-04
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No clarification markers remain (Q3 decided in spec feedback 1; FR-020 and FR-039)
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

- **Iteration 1** (review of the draft left by the earlier run, 2026-12-04), found and fixed:
  - FR-036 (real-interface form and mock-seed form) and FR-038 (two simulation domains, no identifiers, marked simulated) had no scenario a test could observe. Added Story 4 scenarios 23 and 24.
  - FR-005, FR-008, FR-013, FR-022 and FR-030 used negative wording that could be read both ways ("No operation MUST…", "Neither connector MUST send…"). Rewritten as "MUST NOT". FR-022 now separates the brief's rule (nothing to anyone outside the hub's users) from the Q4 default (nothing to hub users either in this feature).
  - Fourteen coverage rows named a requirement but no acceptance scenario (D16, D19, BRU-02, SIM-CON, SIM-MCK, SIM-DAT, NFR-PRV-02, NFR-INT-03/AVL-11, NFR-INT group, NFR-SEC-D01 group, MS group, CF group, DC group, brief out-of-scope). Scenarios added to each.
  - MS-06 was marked Covered, but the scopes are still `proposed` in the register. Split into its own Partial row that points to OI-01.
  - NFR-PRV-01 was marked Partial against "Governance flags", which is not a requirement. Marked out of scope as a feature requirement, with the reason and where it is carried.
  - Two lines mentioned the marker text, so a grep counted three markers. Reworded so there is exactly one marker, in FR-020.
  - OI-05 now records that `features.yml` already makes F-032 depend on F-017. It also records the SIM §3.2 versus catalogue difference on the sending identity as a source conflict that is raised, not chosen (A4 rule 4).
- **Iteration 2**: every item passed except the marker item (Q3, then open).
- **Iteration 3** (after spec feedback 1, 2026-12-04): the feedback decided Q1 to Q8 and every finding in `reviews/spec-review.md`. All items now pass:
  - Q3 is decided (nothing above `sensitive` for mail, nothing above `general-personal` for calendar). The marker in FR-020 is removed. FR-039 and Story 4 scenario 25 add the check on every seed item.
  - Q2 is decided: no calendar call without the signed-in user's own token. The D12/D19/NFR-SEC-A11 versus NFR-SEC-A07/register/SIM §3.2 conflict is OI-08. The D12, D19 and NFR-SEC-A11 rows are Partial, and they are no longer cited for "never a service identity".
  - The connector is stateless (CF-04). FR-009, FR-010, Story 3 scenarios 1 to 3 and 6, SC-004 and the edge cases now check only values the caller supplies. Each outcome is observable at the connector.
  - FR-035 and Story 4 scenario 13 now require exactly half of the engagers to be opted in, with the count taken from the answer key. The IT-109 row is marked model only. Q8 no longer cites Microsoft's documentation (P-05). The calendar event classification basis is the permission register.
  - Self-check fix: Story 7 scenario 11 pointed at FR-007 for the calendar operations. It now points at FR-006.
  - No default awaiting review is left in the spec. Details not decided by the feedback are recorded as assumptions A-05 to A-08, each the most restrictive option.
- **Iteration 4** (after spec feedback 2, 2026-12-05). Feedback 2 restates feedback 1 word for word. Every point was re-checked and holds. The independent review's pass 2 and the author self-check found the following, now fixed. All items pass.
  - **Blocking (review pass 2)**: Decision Q3 drops IT-06 and the restricted part of SIM §5.5 "Correspondence", and the spec did not show it. It is now shown in Q3, FR-020, FR-039, the edge cases and new coverage rows (IT-06, Correspondence). A-05 is withdrawn and replaced by OI-09, for the catalogue owner and the product owner.
  - Story 4 scenario 5 and two coverage rows called decisions "defaults". Reworded.
  - The labels line now says that approving G2 confirms the delegated decisions.
  - FR-010 and Story 3 scenario 6 now cover a failed removal at opt-out (P-06).
  - The "CF-01 to CF-22 Covered" row claimed CF-02 and CF-05 with no requirement. Both are now in FR-015 and FR-017, with Story 7 scenarios 8 and 1. The row is split by id, and CF-07 is Partial.
  - MS-30 had no requirement. It now maps to NFR-003, with Story 4 scenario 1.
  - Manifest decision 5 and SYN-SAF-01, 02, 06 and 09 were not applied to the invented names in mail and calendar items. They are now in FR-038 and Story 4 scenario 24, with A-09 as the most restrictive assumption.
- **Technical terms kept on purpose**: HTTP 429, TLS 1.2, the 10-second slow mode and the five-minute start come from the baseline (SIM-MCK-05, SIM-M365-02, NFR-SEC-D01, SIM-MCK-14) and are restated as the author self-check asks. The permission names `Mail.Read` and `Calendars.Read` are governance terms from the permission register, not design choices. File paths appear only in **Observed** notes.
- All eight questions (Q1 to Q8) are decisions from spec feedback 1, restated unchanged in spec feedback 2. They are recorded in `clarifications-pending.md` and in the G2 pack.
