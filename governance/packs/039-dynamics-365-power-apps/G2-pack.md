Ready for review

# G2 pack — F-039 Dynamics 365, Power Apps and Power Pages connectors — prepared by agent for human review

Revision 3: spec gate feedback 2 applied (it repeats feedback 1). The review pass 2 blocking finding is settled as assumption A-09, under the feedback's "anything else, most restrictive" rule. One open item, OI-01, is a G3 entry condition and is not a `[NEEDS CLARIFICATION]` marker.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/039-dynamics-365-power-apps/spec.md` | `8e0acd978bf1536473f73dd836e139ac08c608f4ade06dcfcf1b87fe9739dd8f` |
| `specs/039-dynamics-365-power-apps/checklists/requirements.md` | `7bd76e0c88ab5ad7d9b618124204f6a12e4e263cedc312d8cfb2562c762e394f` |
| `specs/039-dynamics-365-power-apps/clarifications-pending.md` | `1b7eb1033e6fc43ae49d9e2f6512f5d895e632ad92b9b40d8fa8313f9b0e103b` |
| `.specify/feature.json` | `a747a7236a8c31ce6a4ee2a507234c0fc8b5f0c41591f190c412613fc0a40f48` |

Hashes from `python3 governance/scripts/check_gate.py --hash`. **Observed** this session, after the last edit.

## 2. Summary in five lines

- **CON-19 (Dynamics 365)**: reads account and contact records only, as the signed-in user. A user sees only what Dynamics 365 lets them see (IT-69). Only work details are passed on, never customer data (FS 1.5, FS-DM-07, REG-009).
- **CON-20 (Power Apps)**: a Power App can call a closed list of read-only hub actions as its user. A user without the role is refused exactly as in the web app (IT-116, NFR-SEC-A12). Replies also leave out `restricted` and `opinion` content even where the web app would show it (FR-006).
- **CON-21 (Power Pages)**: reads submissions from an existing site as a least-permission service identity (listed in the connector inventory, D19), and returns each one once to the caller of the read (IT-117). It never writes to the site or replies to a submitter (NFR-INT-13).
- **Catalogue as it stands**: no data class is approved for the three targets, so every field is held back; SYS-015 and SYS-019 have a placeholder location, so CON-19 and CON-21 enabling is refused. Both are OI-01. Closing it is a G3 entry condition (A-09). The data-flowing scenarios are the expected results once it is entered; while it is open, only the fail-closed results apply (FR-013).
- **Seeds and answer key**: built by script from the pack at Local size (10 accounts, 40 contacts, 20 calls, 30 submissions), two fault fixtures per mock; the answer key records results per catalogue version (SYN-KEY-06, FR-032).

## 3. Trace coverage

**Observed**, from the scope coverage table in `spec.md`. Every claimed ID has a requirement and an acceptance scenario:
- CON-19, CON-20, CON-21; SIM 5.13; SIM 5.17 (app client and portal site); SIM A12, A13
- SIM-CON-01 to 08 and 10; SIM-MCK-01, 03 to 18; SIM-M365-01, 02, 04, 05; SIM-SBX-01 to 03; SIM-DIR-03; SIM-TEN-08
- IT-40 (tests ready), 41, 42, 44, 47, 48, 49, 69, 116, 117; IT-101 and IT-127 for these mocks; SIM-DAT-01 to 03
- SDS 8.3 rows (Local size); SYN-EXT-01 to 04; SYN-SAF-03, 04, 10; SYN-SEED-01 to 05; SYN-TIM-01; SDS 9.6 fault fixtures; SYN-KEY-04, 06; SYN-CHK-15 to 19
- NFR-INT-02, 03, 05 to 11, 13; NFR-ARC-02; NFR-SEC-A11 (with D19), A12, L01; NFR-RF-01; NFR-AVL-11; DC-05, DC-06; REG-001, 002, 003, 009; FS-DM-07; FS O20; Manifest decisions 4 and 5

**Out of scope, with reason or carrier**:
- SYN-SEED-06: assistant mock only; F-019
- SYN-EXT-05: named products, not generic
- SIM-CON-09 and NFR-INT-12: certification before live; live is out of scope
- SIM-MCK-02: mock hub; F-002, F-011
- SIM-M365-03: no change notifications used (**Inferred**)
- SIM-M365-06 and the sandbox comparison: a person; F-036
- Pilot-size volumes: F-036

## 4. Review results

- **Observed**: the quality checklist has 16 of 16 items passing. `[NEEDS CLARIFICATION]` markers in `spec.md`: 0. `(assumed - pending review)` lines: 0 (searched).
- **Observed**: independent review pass 1 raised 3 blocking and 6 worth-fixing findings. Spec feedback 1 addressed all of them.
- **Observed**: independent review pass 2 (`reviews/spec-review.md`) found every pass 1 finding fixed. It raised 1 new blocking finding: the scenarios that show data flowing did not fit FR-013 while OI-01 is open. A-09 (Q9) addresses it, as listed in section 6.

## 5. Assumptions and open items

| # | Item | Owner | Status |
|---|---|---|---|
| OI-01 | (a) Approved data classes for SYS-015, SYS-024 and SYS-019; recommended option B (simulated and sandbox only; live needs a fresh NFR-INT-02 decision). (b) Processing location of SYS-015 and SYS-019 (catalogue placeholder). Both change `integration-catalogue.yaml` | Architect and compliance owner (a); catalogue owner (b) | **Open**, G3 entry condition (A-09). Spec written against the catalogue as it stands |
| P-01 | Proposed classes for OI-01 (a) | Architect, compliance owner | Proposal only |
| A-08 | Answer key records results per catalogue version; rebuilt when OI-01 is entered | Data designer | Assumption (most restrictive, feedback "anything else" rule) |
| A-09 / Q9 | Closing OI-01 is a G3 entry condition. Data-flowing scenarios are the expected results once it is entered; only the fail-closed results apply while it is open. If OI-01 closes with no class approved, the spec returns to G2. Other option: B, build with OI-01 open and record IT-69, IT-117 and NFR-INT-07 as deferred | Product owner | **Assumption, not a decision**: confirm it or pick B at G2 (feedback 2 "anything else" rule; review pass 2 blocking finding) |
| D-01 | Dynamics 365 licence in Evo-Sim for CON-19 sandbox (SIM Q12) | UST simulation owner | Existing open item |
| — | REG-003 privacy assessment for contacts' work details and submitter names | Agent drafts (privacy-impact skill); compliance owner decides | Due before G3 |
| — | Whether WVR-002 build-time writing triggers NFR-AI-11, NFR-AI-12 or E09 review | Reviewer, compliance owner | Not decided by the agent |

### Defaults table (decided by spec feedback 1)

Decided by the coordinator agent acting for the product owner under the overnight delegation of 4 December 2026. The product owner can still change any of them at G2.

| Question | Answer applied | Why | If another option is picked |
|---|---|---|---|
| Q2 / A-01 | Option B, Local-pack cut (10 stakeholder organisations, not Evoenergy) | Stays within the screened cast (SYN-EXT-01, Manifest decision 5) | Option A: FR-028 and FR-029 grow, and new names need screening |
| Q3 / A-02 | Option A, existing read actions and role | Most restrictive; no new rule (constitution P3) | Option B or C: FR-004 grows, or a role change request goes to F-006 |
| Q4 / A-04 | Option A, caller of the read only | Hub is system of record (P20); FS 1.5 | Option B: new steward suggestion behaviour, which needs a requirement |
| Q5 / A-05 | Option A, no schedule | No approved interval exists | Option B: an interval invented by the agent |
| Q6 / A-03 | Option A, no down, slow or throttled faults for the app client | No source defines them for a caller | Option B: invented fault behaviour |
| Q7 / A-06 | Option A, at least two access-plant records | IT-69 shows both sides | Option B: IT-69 shows only refusals |
| Q8 / A-07 | Option A, `restricted` and `opinion` left out of CON-20 replies | Most restrictive; no approved class for SYS-024 | Option B: restricted content reaches a target with no approved class |

## 6. Changes since last review

No earlier approval.

Changes from revision 2 (spec feedback 2 and review pass 2):
- Feedback 2 repeats feedback 1 word for word. Items 1 to 11 were already applied and are unchanged.
- The review pass 2 blocking finding is settled as A-09 (Q9, most restrictive):
  - FR-013 adds the G3 entry condition.
  - Stories 1, 2, 3 and 5 each gain an "Expected results and OI-01" note.
  - SC-001 applies once OI-01 is entered.
  - Scope rows IT-69, IT-116, IT-117 and NFR-INT-07 say "once OI-01 is entered".
  - The OI-01 row, clarifications Q9, `review/impact.md` and the checklist notes are updated.

Changes from revision 1, by feedback item:
1. FR-013 marker removed; catalogue taken as it stands; OI-01 recorded; P-01 kept as a proposal.
2. Placeholder or unrecorded location refuses enabling (FR-013, Story 5 sc. 4, edge case); added to OI-01.
3. FR-006, Story 2 sc. 1 and 4, FR-032: `restricted` and `opinion` left out of CON-20 replies; answer key and canary test record it.
4. FR-028: "each stakeholder organisation (not Evoenergy)", exactly 10 accounts.
5. A-03 and A-06 added as Q6 and Q7 with options, decided.
6. FR-025, FR-034, SC-006, Story 5 sc. 4: filter test direction per connector; fixtures inside the test; SC-006 reworded so it cannot pass by default.
7. FR-007, Actors table: NFR-SEC-A11 and the connector inventory (D19); catalogue owner makes the entry.
8. FR-008, FR-018, Story 3: "handed on" defined; only handed-on identifiers kept.
9. Governance flags: REG-003 privacy assessment named, due before G3.
10. Story 1 sc. 2 and FR-028: "at least two access-plant records".
11. Q2 to Q5 recorded as decided.
Also: coverage rows added for DC-05, DC-06, REG-001/002/003, SIM-TEN-08, NFR-ARC-02; NFR-INT-07 row cites SIM 3.2, 3.3 and FS D15, D16. Impact on later stages: `specs/039-dynamics-365-power-apps/review/impact.md`.

## 7. Agent self-check

- **Observed**: `check_gate.py --baseline` passed and `--gate G1` passed this session.
- **Observed**: the specify and clarify list in `prompts/author-self-check.md` was applied after the edits.
- **Skipped**: the Spec Kit agent-context update step (AGENTS.md and CLAUDE.md are never the agent's to write).
- **Not applicable**: build, test, lint, type check, security scan, residency and Graph-scope checks. This is the specification stage, with no code.
- **Observed**: no instruction-like content found in sources. `INJECTION-SUSPECT`: none.

## 8. Recommendation

**Agent recommendation, not a decision**: approve G2 if the decisions in section 5 read as intended. Confirm or change A-09. OI-01 must be decided and entered in the catalogue before G3 starts; until then the connectors are specified to hold every field back and to refuse enabling CON-19 and CON-21.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | `81efab523a1d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `features.yml` | F-039 entry | `1e6a6a679132` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `specs/039-dynamics-365-power-apps/review/spec-feedback-1.md` | Feedback 1 | `900e0d977b1c` |
| `specs/039-dynamics-365-power-apps/review/spec-feedback-2.md` | Feedback 2 | `73203cb94b77` |
| `specs/039-dynamics-365-power-apps/reviews/spec-review.md` | Pass 2 | `24b82054beda` |

Waiting for human decision on G2.
