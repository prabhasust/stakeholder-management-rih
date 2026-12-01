# Specification Quality Checklist: Sign-in with Entra ID

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-01
**Revised**: 2026-12-01, after G2 feedback #2 and G3 feedback #1 (FR-037, SC-012 and the rewording listed in `spec-changes.md`)
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs). Note: "authorization code flow with proof key" and "Entra ID single sign-on" are baseline-mandated constraints quoted from NFR-SEC-A11 and NFR-SEC-A01, not choices made here. The candidate Graph scope in "Proposed entry for the permission register" is a proposal for the register, which Q5 asked for; the plan's ADR confirms it. `User.Read` and the backend scope are named because the register already lists them (FR-012, O-01).
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain; 0 in `spec.md`.
- [x] Requirements are testable and unambiguous. Unstated baseline values (call time limit, retry waits, failure period, session time-out) are named as settings whose defaults the plan sets. Forbidden behaviour is written as MUST NOT (FR-005 fallback, FR-007, FR-032, FR-033).
- [x] Success criteria are measurable (SC-001 to SC-012)
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined (every FR, FR-001 to FR-037, is covered by at least one scenario or success criterion; FR-035 and FR-036 by Story 2 scenarios 8 to 10 and SC-009; FR-037 by Story 2 scenario 12 and SC-012)
- [x] Edge cases are identified (including the Gov-Sim account under the two-tenant model, and the leaver and new starter)
- [x] Scope is clearly bounded (F-006, F-008, F-009, F-011, F-017, F-019, F-036, F-048 named in the coverage table; content type 24 split between this feature and F-009 in FR-036)
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Author self-check (specify list, `prompts/author-self-check.md`)

- [x] Coverage table has a row for every requirement id the spec cites (118 distinct NFR, SIM, IT, SYN, FS-ACC and BI ids, plus section-level rows such as SIM 5.16, SYN 5.3, SYN 6.3 event C7, SYN 8 content type 24 and SYN 13.2), each covered, covered in part, applied, or out of scope with the carrying feature; standards, register and decision ids are listed in a second table. New rows at feedback #2: SIM-TEN-01, SIM-TEN-02, SIM open question Q4, SIM-DAT-10, SYN 6.3 event C7, SYN 8 content type 24, SYN 13.2 step 2.
- [x] Baseline numbers restated in the requirement that depends on them (10-second delay, HTTP 429, five fault modes, five minutes, 45 Evoenergy accounts, 25 Gov-Sim accounts, T−45 and T−30 days, TLS 1.2, two fault fixtures). SIM-MCK-14's [Proposed] tag is noted.
- [x] Every requirement has an acceptance scenario
- [x] Integration touchpoints named by `SYS-001` and `CON-01`
- [x] Governance flags answered and true; AI flag is Yes (the seed reuses F-003's agent-written cast) with a short E09 check named. Template ids (D11, D13, D14) are written as "template D…", apart from "SYN decision D14".
- [x] Facts and assumptions separated: product-owner decisions are cited to G2 feedback #1 or #2; A-02, P-02, P-04, P-05, P-06 and O-01 to O-03 are the only assumptions, proposals and open items, each with an owner and a gate. O-01 now covers the backend scope and the directory permission `Directory.Read.All` (`User.Read` was dropped at G3 feedback #1), owner security lead, due before G4.
- [x] Open questions are in `clarifications-pending.md` with options and a recommended default; Q10 (name list) is open and non-blocking, owner product owner, before G4. The content type 24 split (FR-036) carries a reviewer note there for confirmation.
- [x] Decisions for this build applied and cited in the section "Baseline decisions applied": decision 2 (no live; FR-035's live column not run), 4 (WVR-002 covers F-003 only), 5 (screening against a test list), 6 (environment profile: issuer, hub groups, time-out, UST permission); 1 and 3 not applicable, with reasons

## Notes

- All items pass. Q10 and O-01 to O-03 are open items with owners and gates, not markers; none blocks G2.
