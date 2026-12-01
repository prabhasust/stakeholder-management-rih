Ready for review

# G2 pack — F-012 Background Service and Scheduled Work — prepared by agent for human review

Revision 3, after spec feedback 2 (`specs/012-background-service-and-scheduled/review/spec-feedback-2.md`). Revision 2 followed feedback 1.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/012-background-service-and-scheduled/spec.md` | `6f912603a3082f065080eb19d09e05b3a32a5d8d51bbb05ee03790904a97e676` |
| `specs/012-background-service-and-scheduled/checklists/requirements.md` | `e894c71d50be5782ae4285fb814c66af81dd6a71fc283e2a0d60a41d38617e3f` |
| `specs/012-background-service-and-scheduled/clarifications-pending.md` | `a18933d8f34bebc7a7f415e93c3bb8706d424319969c1eae37385889d2622416` |
| `specs/012-background-service-and-scheduled/review/impact.md` | `c91e87f90958e91c859563b18d626b0f2ca2755cf0de5b93083dce40ad56036e` |
| `.specify/feature.json` | `dd10033900951989580877e5bd3431e8ec31c78b8bff7df20a364b121f282f70` |

## 2. Summary in five lines

- Work with no user waiting runs in the background service, only through connectors, so the same package runs against mocks, sandbox and client systems (D18). F-012 proves this with a synthetic test job only; business jobs come with their own features (D-Q3).
- Every job has a schedule and a manual trigger (SIM-RT-04). In simulation the scenario engine and tests may trigger; in a client environment only the hub administrator role, audited (D-Q2). Missed times run once, late (D-Q4).
- Failures are retried and nothing is lost. An item that still fails is held aside until a hub administrator sends it back or discards it with a reason (D-Q5), and a support alert goes through CON-13 to SYS-011 inside the environment that runs the hub (D-Q1). Run history and alerts are `general` (D-CLS); the run history holds no identifier of a person, only a reference to the audit record (D-B2).
- F-012 does not wait for F-004, F-006 or F-008. It is proved against named stand-ins kept with the tests, and in full when those features land, with the full check at F-036 (D-Q7).
- The flow connector CON-09 and the flows mock start a flow once, read its status and accept a tick (IT-110), with the five fault modes and 50% request headroom (NFR-PERF-10).
- The flows seed is rebuilt by script from content type 26, with access metadata, two fault fixtures and an access plant (service identity sees it; a seeded identity with no flows permission does not), plus SYN-KEY-06 answer-key entries.

## 3. Trace coverage

**Observed**: The scope-coverage table lists each claimed ID on its own row: D16 to D20, FS-AIG-05, BRU-12, the NFR-INT, NFR-AVL, NFR-PERF, NFR-OPS and NFR-SEC-A05/A11 rows, SYS-011 / CON-13 (used, not built), SIM-RT-04, SIM-CON-01 to 10, SIM-MCK-01 to 18, SIM-M365-01 to 06, the CON-09 test scenarios, SYN-SEED-01 to 06, SYN-KEY-04 and 06, SYN-CHK-15, 16 and 19, and content type 26. Each row is covered (FR and scenario), partly covered (with the carrier for the rest) or out of scope (with reason and carrier).

**Changed rows in this revision**: D18 (D-Q3), NFR-AVL-11 (D-Q1), NFR-AVL-12 (user-facing "hub unavailable" clause now carried by F-010), NFR-PERF-10 (evidence from sandbox), IT-77 (sandbox leg run by a person), IT-127 (partly covered; full check F-036), SIM-PRN-08 (now out of scope: it covers screens, exports and documents), NFR-SEC-A05 and SYS-011 / CON-13 (added).

**Out of scope, with carrier**: SYN-SEED-06 (assistant mock → F-019). SIM-MCK-02 (shared host → F-011). SIM-RT-08 (scenario engine → F-043). SIM-PRN-08 (screen marker → F-010). NFR-INT-12 and SIM-CON-09 (certification before live; no live in this build).

**Gaps with no backlog feature. These are for the product owner:**
- The monitoring dashboard in NFR-OPS-05.
- The Power Platform custom-connector route to the mocks (SIM-MCK-03).
- The sandbox tenant DLP policy (SIM-TEN-05). F-043 excludes sandbox tenant scripts.

## 4. Review results

- **Observed**: The requirements checklist passes every item. No `[NEEDS CLARIFICATION]` marker remains in `spec.md`.
- **Observed**: Every FR, NFR and SC carries `(src: ...)`; decisions are cited as D-Q1 to D-Q5 and D-CLS. The spec makes no technology choice.
- **Observed**: Every blocking and "worth fixing" finding in `reviews/spec-review.md` (pass 2: B1 to B4 and three worth-fixing items) is addressed; see section 6.
- **Observed**: `data/synthetic/seeds/sys-007.json` and `sys-001.json` from F-003 both hold generic thread items (context notes C-01, C-02). The flows seed is rebuilt here; the hub-user list comes with F-004 (A-08); F-012 uses a test hub-user list until then (D-Q7).
- **Not run**: a second independent E-review. No Critical or High finding is claimed.

## 5. Decisions recorded, and what is still open

| Item | Owner | Status |
|---|---|---|
| Q1 → D-Q1: alert through SYS-011 / CON-13, job, run, time and failure category only; "sends outside" stays No | Product owner (as compliance owner, WVR-001) | Decided 2026-12-01 |
| D-CLS: run history and support alert `general`, read by hub administrators and UST support; `security` for audit-log records only | Product owner (as compliance owner, WVR-001) | Decided 2026-12-01 |
| Q2 → D-Q2: simulation: scenario engine and tests; client: hub administrator only, in run history and audit log | Product owner (as security lead, WVR-001) | Decided 2026-12-01 |
| Q3 → D-Q3: service, CON-09, flows mock and seed, synthetic test job | Product owner | Decided 2026-12-01 |
| Q4 → D-Q4: missed times run once, late, shown in run history | Product owner | Decided 2026-12-01 (confirmed) |
| Q5 → D-Q5: held aside until sent back or discarded with a reason; never deleted on its own; source record's retention; content behind elevation | Product owner (as compliance owner, WVR-001) | Decided 2026-12-01 |
| B1 → D-B1: SYS-001 touchpoint is `general-personal`; hub-user list and refused recipients never in the run history or logs | Product owner (as compliance owner, WVR-001) | Decided 2026-12-01 |
| B2 → D-B2: a person's identifier only in the audit-log record; the run history holds a reference to it | Product owner (as compliance owner, WVR-001) | Decided 2026-12-01 |
| Q6 → D-Q6: alert is `general` and goes to SYS-011; the catalogue owner adds `general` to SYS-011 for operational alerts only | Product owner / architect | Decided 2026-12-01 |
| **OI-01**: the catalogue change for SYS-011 (D-Q6). Human-owned file; a person makes it | Architect (catalogue owner) | **Open, due before G3** |
| Q7 → D-Q7: stand-ins (test double for CON-13 and the audit log, test hub-user list, test role check, test elevation); F-004, F-006 and F-008 not added to `depends_on`; full check at F-036 | Product owner | Decided 2026-12-01 |
| **SC-01 (was A-05)**: source conflict D18 against D19, NFR-SEC-A11 and SIM 3.2 on calendar matching with no user present. Raised under A4 rule 4 (G02) | Product owner | Decide before the F-018 spec gate; does not change F-012 |
| A-07: platform request limit and CON-09 time limit (below 10 seconds) to be put in the catalogue's SYS-007 entry | Architect (catalogue owner) | Before G3 |
| A-09 → D-A09: the UST pilot environment profile counts as a simulation environment for D-Q2 (manifest decisions 2 and 6); the client-environment rule is proved under the SC-008 test configuration | Product owner | Decided 2026-12-01 |
| D18 is tagged **[Proposed; confirm]** in FS v1.5. Under the manifest it is the baseline for the build; client confirmation is needed at G7 | Product owner | Carried to G7 |
| Assessments before G3: D14 ring-fencing and residency (run history, alerts, held-aside items, notifications), the D11 CON-09 connector specification, and the D13 cost model | Architect / compliance owner | Before G3 |
| Regulatory rows that may apply: REG-001, REG-002, REG-005 and REG-010. None is decided here | Compliance owner | Open |
| P-01 (glossary terms), P-02 (seed marking and structured-only flow runs) | Glossary term owners; synthetic-data owner | Before G3 |

## 6. Changes since last pack

Revision 2 was rejected with feedback 2. Changes in this revision (revision 3):

- `spec.md` Clarifications: new session for feedback 2 recording D-B1, D-B2, D-Q6, D-Q7 and D-A09 with owner and date. A-09 is now Decided; A-08 reworded for the test hub-user list.
- B1: SYS-001 touchpoint set to `general-personal`; FR-004 and FR-007 say the hub-user list and refused recipients never enter the run history or logs; refusals are a count and a reason category. New data-table row for the list.
- B2: FR-002, FR-004, FR-005, US1 scenario 3, US2 scenario 8, SC-008, data and actors tables: the person's identifier is kept only in the audit-log record; the run history holds a reference to it.
- B3: FR-005 says the alert is not sent to SYS-011 until the catalogue change is made (OI-01); the wording that Q6 does not change what F-012 builds is removed from the spec, the checklist and this pack.
- B4: new "Stand-ins" table and "Stand-in" lines in US1 scenario 3, US2 scenarios 2 and 8, US3 scenario 1 and SC-008, each saying it is proved here against the stand-in and in full when the owning feature lands, with the full check at F-036. Key entities add "Stand-in".
- Worth fixing: US2 scenario 8 adds the hub administrator elevation case with D-Q5 as its source; SC-008 moved after SC-007.
- `clarifications-pending.md`: Q6 and Q7 answered (Q7 now names F-006); `checklists/requirements.md` and `review/impact.md` regenerated against the current files.

Revision 2 (after feedback 1) changed `spec.md` as follows:

- Clarifications: new G2-review session recording D-Q1 to D-Q5, D-CLS and D-A05 with owner and date. All `[NEEDS CLARIFICATION]` markers and `(assumed - pending review)` labels removed.
- US1 scenario 3 and FR-002: manual-trigger callers per environment, audit-log record (D-Q2), set by environment profile (A-09).
- US1 scenario 7, FR-004, US3 scenario 1, FR-007: proved with the synthetic test job only (D-Q3).
- US2 scenario 2, FR-005, NFR-002: alert through SYS-011 / CON-13 (D-Q1). New US2 scenario 8: held-aside send-back, discard with reason, retention, elevation (D-Q5). New SC-008.
- Data and actors tables agree: run history and alert `general` (hub administrators, UST support); new audit-log row `security` (compliance reviewers); new hub administrator and compliance reviewer actors.
- Touchpoints: SYS-011 / CON-13 and SYS-001 (hub-user list from `sys-001.json`) added.
- US3 scenario 5 and SC-003 limited to the flows mock request log, run history and refusal records; full IT-127 by F-036.
- Worth-fixing items: A-05 → source conflict SC-01; A-07 (limits, time limit below 10 seconds; SC-005 and NFR-PERF-10 evidence from sandbox by a person); FR-017 unsourced clauses → Proposal P-02, SIM-PRN-08 dropped from FR-017; access-plant identities named (US5 scenarios 3, 4; edge case); hub-user list named; NFR-AVL-12 user-facing clause → F-010; FR-014 restates "held in a key vault"; IT-77 sandbox leg by a person; A-02 split into context note C-01 and an assumption.

Also changed: `clarifications-pending.md` (answers recorded; Q6, Q7 added), `checklists/requirements.md` (refreshed), new `review/impact.md` (no downstream artifacts exist yet; lists what the plan must pick up).

## 7. Agent self-check

- **Not run** in revision 3: `check_gate.py` (the apply-feedback step does not run the gate check). The hashes in section 1 were computed with `shasum -a 256` on the current files (**Observed**). The G0, G1 and baseline results below are from revision 2 and the pass-2 review.
- **Observed** (revision 2): `check_gate.py --gate G0 --gate G1` passed. Waiver WVR-001 is in force until 2027-03-31.
- **Observed**: `check_gate.py --baseline` passed.
- **Observed**: `check_gate.py --hash` produced the hashes in section 1.
- **Observed**: The specify and clarify items of `prompts/author-self-check.md` were applied, including the manifest's "Decisions for this build" (decision 6 led to A-09).
- **Not applicable**: build, test, lint, type check, scan, residency and Graph scopes. This stage produces only a specification.
- `INJECTION-SUSPECT`: none.

## 8. Recommendation

**Agent recommendation, not a decision**: The spec is ready for G2 approval. No question is open. One person action remains before G3: OI-01, the SYS-011 catalogue change. Also decide whether to give the three backlog gaps in section 3 to a feature.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | `81efab523a1d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `54fc883f1800` |
| `governance/decisions/single-approver-waiver.yaml` | WVR-001 | `f1af54610859` |
| `specs/012-background-service-and-scheduled/review/spec-feedback-1.md` | Feedback 1 | `e31b63509f40` |
| `specs/012-background-service-and-scheduled/review/spec-feedback-2.md` | Feedback 2 | `76eade0e3470` |
| `specs/012-background-service-and-scheduled/reviews/spec-review.md` | Pass 2 | `848cfb1748fb` |
| `specs/012-background-service-and-scheduled/spec.md` | F-012 draft, revision 3 | `6f912603a308` |

Waiting for human decision on G2.
