**Needs input** — G1 evidence is incomplete; this pack does not approve the constitution.

# G1 pack — constitution — prepared by agent for human review

## 1. What you are approving

Project-level constitution draft for SRIH; there is no active feature in this stage.

| Artifact | Version | SHA-256 |
|---|---:|---|
| `governance/packs/constitution/constitution.draft.md` | 1.1.0 | `3d78a43ea564160b29d6d75f4de305e9a6cba94a1c534c65ba3ca525af53498c` |

The human-owned `.specify/memory/constitution.md` was not edited. After accepting the draft,
copy it there and bind the G1 approval record to the exact resulting file hash.

Baseline manifest: `governance/baseline/BASELINE-MANIFEST.md` (SHA-256
`32138aa29f9a0c92b3e87a7d93ad4600cbf599936a1f7e40e45b7b5ddc96bb5d`). G0 check passed in this
session. The manifest identifies Business Intent 1.0, Functional Specification v1.5,
Non-Functional Specification v1.5, Integration Simulation Specification v1.5, Synthetic Data
Specification v1.3, and the design reference. The detailed sources used by the draft are listed
at its end.

## 2. Summary in five lines

- Drafted a 1.1.0 constitution from the unratified 1.0.0 starter.
- Covered the mission, pilot measure, platform boundaries, user-scoped access, AI review and
  source links, residency, approved record stores, connector modes, mocks, and outbound controls.
- Added P20 for Dataverse and SharePoint as the authoritative record homes.
- Clarified the agentic-harness articles against the current source status and control evidence.
- Kept the G1 review artifact separate from the human-owned constitution and made no approval
  decision.
- Recorded unresolved control mappings, the ratification-date TODO, and template follow-up.

## 3. Trace coverage

The draft states principles P1–P20 and cites their source IDs. Coverage includes BI-01 to BI-19
and BI-20 as an out-of-scope boundary governed by P3 and the approved specification, D9, D12,
the cited NFR-ARC, NFR-SEC, NFR-RF, NFR-PRV, NFR-AI, NFR-AVL, NFR-PERF, NFR-UX, NFR-MNT,
NFR-LIC and NFR-INT requirements, and the cited GTE controls. This is principle-level coverage,
not a feature traceability report.

| Principle | Source | Check and evidence |
|---|---|---|
| P1 | GTE-SPEC-01, GTE-SPEC-02 | Traceability review and CI |
| P2 | BI-12, RD-01 to RD-31 | Tech-lead confirmation at G1, E06 and human confirmation; the standard and GTE-READ-01 are proposed, lint is not fully deployed |
| P3 | BI-20, NFR-MNT-02 | G3 plan review and E06; no dedicated GTE control |
| P4 | BI-04 to BI-09, NFR-ARC-03, NFR-ARC-11, NFR-ARC-13, NFR-INT-06 | GTE-ARCH-01 (proposed) and GTE-INT-05 |
| P5 | GTE-ARCH-03 | Contract lint and G3 review; GTE-ARCH-03 is proposed |
| P6 | D12, NFR-ARC-11, NFR-SEC-A01, A03, A06, A07, A11 | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04 and GTE-INT-05 |
| P7 | BI-17, NFR-RF-01, NFR-RF-04 | Ring-fencing test pack under GTE-RF-01 |
| P8 | BI-16, BI-18, NFR-PRV-01 to NFR-PRV-06, NFR-AI-04 to NFR-AI-06 | GTE-PRV-01, GTE-RF-01, GTE-INT-06 and human review; no dedicated per-output approval control |
| P9 | BI-13, NFR-ARC-01, NFR-ARC-02, NFR-AI-01 | Residency evidence under GTE-RES-01 |
| P10 | AGENTS.md, NFR-SEC-D07, NFR-INT-07, NFR-INT-09, NFR-INT-10 | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 and E06 review of test-first evidence |
| P11 | NFR-AVL-10 to NFR-AVL-12 | Fault tests reviewed at E04/G6; no dedicated availability GTE |
| P12 | NFR-PERF-01 to NFR-PERF-11 | Performance test report under GTE-PERF-01; proposed targets remain unconfirmed |
| P13 | NFR-UX-01 | Accessibility evidence under GTE-A11Y-01 |
| P14 | BI-14, NFR-LIC-01 to NFR-LIC-04, NFR-AI-09 | Cost review under GTE-COST-01 and AI usage evidence |
| P15 | BI-10, NFR-ARC-08, technology radar | GTE-ARCH-04 is proposed |
| P16 | BI-02, D9, NFR-ARC-10 | Architecture review under GTE-ARCH-02 |
| P17 | BI-11 | E02/G3 architecture review; no dedicated documentation GTE |
| P18 | BI-08, NFR-INT-05, NFR-INT-07, NFR-INT-09 to NFR-INT-12 | GTE-INT-01 to GTE-INT-03 and GTE-INT-06 |
| P19 | BI-19, NFR-INT-13 | Scenario IT-127 under GTE-INT-04 |
| P20 | BI-15, D12, NFR-ARC-01, NFR-ARC-12 | Data-flow and architecture review under GTE-ARCH-02 |

## 4. Review results

**Observed checks**
- `python3 governance/scripts/check_gate.py --gate G0` — passed; the output noted waiver WVR-001
  is in force through 2027-03-31.
- `git diff --check` — passed.

**Checklist evidence**

| G1 checklist item | Result | Evidence |
|---|---|---|
| E00 constitution review has no Critical findings | Not verified | E00 review not run |
| Every principle is testable and has a source | Partial | Source IDs and checks are listed above; P3, P8, P11 and P17 lack a dedicated control for some rule elements |
| Non-negotiables are present | Observed in draft | P2, P6–P10, P14, P18–P20 |
| Each principle names a gate control; standards, registers and inventory are approved | Partial | Control mapping above; several controls are proposed or absent, and some cited registers remain draft |
| Amendment process defined | Present | Part C |
| Security lead consulted | Not verified | Consultation has not occurred |
| Approval record created with current hashes | Not run | G1 approval is a human action after review |

No `check_traceability.py` run: there is no active feature or feature-level trace in this stage.
No build, test, lint, type-check, security, residency or Graph-scope check was run; this is a
documentation-only stage and those checks are not applicable to the draft.

## 5. Assumptions and open questions

- **TODO:** The original ratification date is unknown. The draft asks the G1 approver to take it
  from the approval record.
- **Needs human review:** E00 review and security-lead consultation are outstanding.
- **Needs human decision:** Confirm how per-output AI approval will be evidenced; the catalogue
  has no dedicated control for it.
- **Needs human decision:** P3 simplicity, P11 availability and P17 architecture-document upkeep
  have no dedicated GTE control. Decide whether review-only evidence is sufficient or a control
  change is needed; do not edit the human-owned gate catalogue in this stage.
- **Needs human review:** The technology radar marks some stack choices, including Bicep, as
  proposed. Keep their approval status; do not treat this draft as approval of those choices.
- **Deferred by scope:** `.specify/templates/tasks-template.md` says tests are optional, which
  conflicts with test-first behavior-change work. No template was edited; reconcile it in an
  authorized follow-up.
- **Roadmap:** `docs/roadmap.md` is not present. The task input assigns it to the next stage.

## 6. Changes since last approval

There is no prior G1 approval. The existing 1.0.0 constitution is an unratified starter with
placeholder dates. This draft proposes 1.1.0: it adds P20, expands AI/source/access rules, records the platform and
control-mapping details, and clarifies the harness articles. No other templates or human-owned
files were changed.

## 7. Agent self-check

- Worked on branch `sdd/C-0`; only the constitution draft and this G1 pack are in scope.
- Did not edit `.specify/memory/constitution.md` or other human-owned files.
- Did not edit templates, gate controls, approvals or roadmap artifacts.
- No injection-suspect content was identified.
- E00 and security consultation remain outstanding; no approval is claimed.

## 8. Recommendation

**Recommendation only:** Do not record G1 approval until the missing independent review and
security consultation are complete, the control gaps above are accepted or assigned, and the
ratification date is resolved. If accepted, copy `constitution.draft.md` to
`.specify/memory/constitution.md`, then create the G1 approval record for the exact file hash.

## Sources used

| Path or source | Version | SHA-256 (first 12) |
|---|---|---|
| Current task input | 2026-11-30 session input | Not a file |
| `governance/packs/constitution/constitution.draft.md` | 1.1.0 | `3d78a43ea564` |
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | `81efab523a1d` |
| `governance/templates/G1-constitution-gate-checklist.md` | F-G1 2.7.0 | `01d6b09d72ba` |
| `governance/gate-model.md` | Unversioned | `c994f88b37c8` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `32138aa29f9a` |
| `governance/baseline/business-intent.md` | 1.0 | `387784909ee6` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `.specify/templates/plan-template.md` | Unversioned | `5ef0e4c97b36` |
| `.specify/templates/spec-template.md` | Unversioned | `3945437fc35c` |
| `.specify/templates/tasks-template.md` | Unversioned | `c731575d8099` |
| `.specify/presets/governed-sdd/commands/speckit.constitution.md` | C-constitution 2.3.0 | `e8c5f76bdd0c` |
| `README.md` | Unversioned | `89661890a1bb` |
