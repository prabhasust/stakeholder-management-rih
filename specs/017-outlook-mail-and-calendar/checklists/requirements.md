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

- [ ] No [NEEDS CLARIFICATION] markers remain (1 remains, by design: FR-020, Q3; see Notes)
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
- **Iteration 2**: every item passes except the marker item.
- **Marker item, unchecked on purpose**: Q3 (FR-020) is left open under `prompts/clarify-headless.md` step 3. Two approved sources conflict (IT-06 expects a restricted letter on government mail; the SYS-002 catalogue entry lists no `restricted`), and every option that resolves it changes the human-owned catalogue or the pack design. The roadmap requires it to be settled by the catalogue owner before F-017 reaches G3 (F-043 item S1).
- **Technical terms kept on purpose**: HTTP 429, TLS 1.2, the 10-second slow mode and the five-minute start come from the baseline (SIM-MCK-05, SIM-M365-02, NFR-SEC-D01, SIM-MCK-14) and are restated as the author self-check asks. The permission names `Mail.Read` and `Calendars.Read` are governance terms from the permission register, not design choices. File paths appear only in **Observed** notes.
- Seven defaults (Q1, Q2, Q4 to Q8) are applied and marked **(assumed - pending review)**. They are listed in `clarifications-pending.md` and in the G2 pack, for a person to confirm or change at G2.
