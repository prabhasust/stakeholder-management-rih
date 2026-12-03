Ready for review

# G2 pack — F-008 Audit, Labels, Security Monitoring and Privileged Access — prepared by agent for human review

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/008-audit-labels-security-monitoring/spec.md` | `729baa642f0b0f845a6c519db1b8b4127b5afcbb56f25b478834fd2d60847f93` |
| `specs/008-audit-labels-security-monitoring/checklists/requirements.md` | `06ed2d777b55c5414c40e9ab9f99dd7ba8fe27814f501b1bebf49a6fb73d673d` |
| `specs/008-audit-labels-security-monitoring/clarifications-pending.md` | `1e962e3d59a25706730d262e1605db80402280fb1e74d2cd34145c218b63d4e7` |
| `specs/008-audit-labels-security-monitoring/review/impact.md` | `5f39d64332e04a431b6c781271e883c4720a3d06a56f249c9143ea802389a5ca` |
| `.specify/feature.json` | `9aa70d15c62b27c7cf5a5ae275709c1b12e8941ad96e7d9ab4bd6cc470846b08` |

## 2. Summary in five lines

- UST support reaches business records only through a requested, client-approved, time-limited elevation. The role must be on a support role list, and an approver must be in the approver group and never in the support group. The hub checks every approval itself (approver, group, arrival time) and refuses any other, recording it as a security event. The clock starts on approval, and an unapproved request lapses. The hub's own check ends access on time even if removal fails. Compliance gets an access report; the records are kept seven years by default and nobody can change them (CON-14, FS-ACC-10).
- The hub sends all ten security event types to the client's monitoring tool with no loss, including the Microsoft 365 audit events it forwards and every elevation step (the privileged access mock sends none). The monitoring mock runs the six SIM 5.2 alert rules, with values the format lacks carried in `detail` and a 500-row default export threshold held as a setting (CON-13).
- The hub reads Microsoft 365 audit events and lists and applies sensitivity and retention labels (CON-12). Labels are general record metadata, visible to anyone who may see the record; SYS-010 is an approved target for the label identifier.
- One mock per backend. Only the audit and labels mock gets a seed, with 20 access plants. The other two get pack-built test inputs, and every connector-test item gets an answer-key entry (SYN-KEY-06).
- Everything is simulated only and synthetic, with no AI-written content. The spec names no client.

## 3. Trace coverage

**Observed**: The scope coverage table lists every baseline ID and group that the brief names or the three connectors trace to. Each is covered (requirement plus acceptance scenario), covered in part with the carrier of the rest, or out of scope with a reason and carrier. All 37 FRs and 5 NFRs name their acceptance scenarios. There are 54 acceptance scenarios (US1 18, US2 12, US3 7, US4 17) and 8 success criteria.

**Covered in part, or carried elsewhere**:
- NFR-SEC-A05 and NFR-RF-03: support administrators here; environment administrators F-011; system and shared-service administrators OI-2.
- IT-24, IT-36, IT-74 end to end: F-009 (D-Q1).
- Teams delivery of the alert message: F-032 (D-Q3). Access report page: F-034 (D-Q4).
- NFR-DAT-03 records design, NFR-DAT-04, NFR-DAT-05, IT-25: the new records retention, legal hold and disposal feature (D-Q5).
- NFR-SEC-S08: no carrier yet (OI-4). SYN-SEED-06: F-019.

## 4. Review results

- **Observed**: The requirements checklist passes 16 of 16 items. No `[NEEDS CLARIFICATION]` marker remains in `spec.md` (searched for the literal string).
- **Observed**: Spec feedback 2 (`review/spec-feedback-2.md`) is applied in full:

| Feedback 2 point | Where it is fixed |
|---|---|
| Q11, option A | D-Q11; FR-007, FR-025, FR-028; US1-2, US1-4, new US1-18, US4-15; marker removed |
| OI-3, option A, catalogue edit as an open item | D-OI3; FR-019 and FR-027 agree; OI-3 is a person's edit before G3 |
| Section 8 wrongly said Q11 was the only item that changes what is built | Corrected in section 8 below |
| Hub enforces approval rules | D-APR; FR-001, FR-003, FR-004; US1-5, US1-13, US1-15 test the hub's refusal; FR-030 and P-09 add the mock fault mode that lets those tests run; SC-004 |
| F-006 brief carries the `record.read` administrator-role convention | New row in `review/impact.md` |
| Regenerate pack and checklist | This pack and `checklists/requirements.md` |

- **Observed**: Independent E01 review, pass 1 (`reviews/spec-review.md`): 8 blocking findings and 12 worth fixing. Each was addressed in the previous round:

| Review finding | Where it is fixed |
|---|---|
| Stale G2 pack and checklist | This pack and `checklists/requirements.md` regenerated with current hashes, counts and questions |
| Eight open questions | Q1 to Q10 answered by the product owner (spec Clarifications, "Decisions at G2"); markers removed |
| NFR-SEC-A05 and NFR-RF-03 claimed in full | Rows marked covered in part; carriers named (D-ADM, OI-2) |
| Elevation clock contradiction | D-Q8; FR-004, US1-4, US1-7, US1-15, edge case and SC-004 agree |
| Alert rules need data the format lacks | D-ALR; FR-010, FR-013; export threshold a setting; negatives in US2-12; SC-003 rewritten |
| `security` target conflict | D-CLS (compliance owner); FR-011, FR-027; standard wording is OI-1 |
| Labels classed `security` | D-LBL; FR-019, FR-021, US3-7, Data and classification table; SYS-010 class is OI-3 |
| Access plants read down | D-PLT; FR-036, SC-007, US3-5; A-04 removed |
| Proposals without owners | P-03 to P-07 in the Assumptions and proposals table; Independent Test lines name the test lead |
| Who sends elevation steps | Q11, answered in feedback 2 (D-Q11) |
| Approval is not a CON-14 operation | FR-003 and the SYS-012 touchpoint row |
| Client name in requirements | "Client approver"; no client is named anywhere in the spec |
| P-01 reuses the Approver role | P-01 and Q7 option C say so |
| Q10 did not cite NFR-DAT-01, NFR-DAT-02 | Cited, with the effect on each option |
| User identifier in events | Directory identifier, not a work email; class `security` for the compliance owner to confirm under DC-02 and D12 |
| REG-003 wording | Governance flags state the register's applicability values |
| SIM 10.2 settings | A-03 citation corrected; P-08 raises an F14 change request for seven settings |
| F-003 dependency | Dependency note under A-01; US4-4 keeps SYN-CHK-15 and SYN-CHK-16 green |
| NFR-SEC-S08 not listed | Out-of-scope row; OI-4 |
| FR-024 mode wording | CON-13 and CON-14 support simulated and live, have no sandbox, run simulated only in this build |

- **Observed**: Independent E01 review, pass 3 (`reviews/spec-review.md`, `2091755f8322`): 0 blocking findings. Its worth-fixing item on the lapse boundary was decided at G2: an approval that arrives at or after the end of the requested duration is too late and gives no access. The plan applies it (`plan.md`, decision D-LAPSE); the US1-15 wording is carried to the checklist stage.

## 5. Assumptions and open questions

| Item | Owner | Status |
|---|---|---|
| Q11 — who sends each elevation step to the monitoring tool | Product owner (as security lead) | Decided: option A, the hub through CON-13 (D-Q11) |
| OI-1 — standard's handling-table wording for `security` targets (recommended: point to the catalogue) | Compliance owner | By G3 |
| OI-2 — carrier for system and shared-service administrators (recommended: F-009's brief) | Product owner | Next replanning |
| OI-3 — add `general` to SYS-010's data classes in `integration-catalogue.yaml`, a human-owned file, for label identifiers | Catalogue owner (a person's edit) | Decided: option A (D-OI3). Edit before G3 |
| OI-4 — carrier for the incident runbook, NFR-SEC-S08 (recommended: F-036's brief) | Product owner | Next replanning |
| A-02 maximum duration placeholder; A-03 placeholder retention labels; A-05 no "near real time" figure; A-06 real-interface form of audit events | As listed in spec | Confirm by G3 |
| P-01 approver personas; P-02 glossary terms; P-03 to P-07 derived refusals, edge cases and the privilege-alert step; P-08 SIM 10.2 change request; P-09 third mock fault mode, "approval check off" | As listed in spec | Confirm by G3 |
| Roadmap edits: F-009 `depends_on`; F-006, F-032 and F-034 briefs; the new records feature; F-011 environment administrators | Product owner | Next replanning (`review/impact.md`) |
| CON-12 application permission: register entry, ADR, security lead and client approval | Security lead | Before G3 |
| D11 and D15 for CON-12, CON-13, CON-14; D14 ring-fencing and residency; D12 privacy; D13 cost | Architect, compliance owner, security lead | Before G3 |
| Client's monitoring and privileged access products (SIM Q6, NFR N5, N24) | The client's cyber security and identity teams | Open with client; the mocks copy the SIM 5.2 and 5.3 formats until then |

## 6. Changes since last approval

G2 has not been approved. Since the first pack, the clarify run added Q6 to Q10, spec feedback 1 (2026-12-01) decided Q1 to Q10 and five further points, and spec feedback 2 (2026-12-01) decided Q11, OI-3 and the hub's own approval checks. Every change is listed in §4.

## 7. Agent self-check

- **Observed**: `python3 governance/scripts/check_gate.py --gate G1 --feature 008-audit-labels-security-monitoring` passed (G0 included); waiver WVR-001 is in force until 2027-03-31.
- **Observed**: `python3 governance/scripts/check_gate.py --baseline` passed.
- **Observed**: `python3 governance/scripts/check_gate.py --hash` produced the hashes in §1.
- **Observed**: The author self-check (`prompts/author-self-check.md`, specify and clarify list) was applied to the changed spec.
- **Not run / not applicable**: build, test, lint, type check, security scan, residency and Graph-scope scans. This is a specification-only stage with no code change.
- **Not done**: Updating an agent context file. None was asked for, and `AGENTS.md` and `CLAUDE.md` are human-owned.
- `INJECTION-SUSPECT`: none.

## 8. Recommendation

**Agent recommendation, not a decision**: The spec is ready for the G2 decision. No question is open. Decisions D-Q11 and D-APR change what this feature builds (the hub sends every elevation step and checks every approval itself); D-OI3 changes only what the catalogue lists, and needs a person's edit before G3. OI-1, OI-2 and OI-4 and the roadmap edits can stay open with their owners and due points. OI-3's catalogue edit must be made before G3. No approval is inferred.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | `81efab523a1d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `dced54234737` |
| `specs/008-audit-labels-security-monitoring/review/spec-feedback-1.md` | Spec gate feedback 1 | `a6968ba358b1` |
| `specs/008-audit-labels-security-monitoring/review/spec-feedback-2.md` | Spec gate feedback 2 | `91a98889ff5f` |
| `specs/008-audit-labels-security-monitoring/reviews/spec-review.md` | Independent review, pass 3 | `2091755f8322` |
| `specs/008-audit-labels-security-monitoring/spec.md` | F-008 draft, 2026-12-01 | `729baa642f0b` |

Waiting for human decision on G2.
