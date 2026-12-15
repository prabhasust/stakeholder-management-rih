<!-- id: D13 | version: 2.4.0 | owner: cost-owner | stage: plan | status: draft -->
# Cost model (D13): F-022 Issues, positions and message library

**Status**: Draft for the cost owner (`cost-owner` in `licence-consumption-register.yaml`). Agents do not decide
accounting treatment (P14) and estimate no price (FO-03). A cost that no approved source gives is left blank and listed
as a question in section 5. Rewritten to the D13 sections for plan gate feedback 3 (E14 W1 to W9), as
`specs/006-access-model/cost-model.md` does.

## 1. Summary

| | Pilot (MVP) | Year 1 | Year 3 | Three-year total |
|---|---|---|---|---|
| Build | Engineering effort only (pair time and coding-agent use, LIC-012); no purchased item | 0 further | 0 further | Effort only |
| Run | **0** in this build: simulated mode runs on developer machines and the existing CI runner; the person's sandbox run uses the existing UST simulation tenant (LIC-009) | 0 added by F-022 in this build | Quantities on existing lines LIC-003 and LIC-002 at a client; **open** (section 5) | 0 added in this build; client-environment quantities open |
| Total | Effort only | 0 added | 0 added in this build | Effort only |

New licence types needed: ☑ **None**.

**Why the run cost is zero in this build** (a zero stated with its reason): F-022 provisions nothing. It adds screens,
doors, domain modules, mock rules and a generator extension to the repository, **two Dataverse tables**
(`srih_issueinteraction`, `srih_positionreturn`; ADR-F022-06) that exist only in the records mock until the real
Dataverse solution is built (DEC-F005-02), and three store actions. Baseline decision 2: simulated only. When the real
tables exist, F-022 adds **quantities to existing register lines** only (section 2); it adds no licence.

## 2. Cost lines

| # | Item | Register ID | Quantity (source) | Unit cost | Monthly | Proposed class (build / run) | Tag | Core or client |
|---|---|---|---|---|---|---|---|---|
| 1 | Coding-agent and model use for **building** F-022 (code, tests, generator) | LIC-012 | Per session (FO-17); quantity open (section 5) | From register | — | build | new capability | Core |
| 2 | CI minutes for the added suites (the new test files, probe, parity) | Existing runner | Within the current allowance (**Assumption**, section 5) | — | — | build | maintenance | Core |
| 3 | UST simulation tenant for the sandbox run by a person | LIC-009 | Existing; no increase | From register | — | build | usage | Core |
| 4 | Dataverse storage: rows of issues (year 3: 400), positions and versions (year 3: 300) | LIC-003 | NFR 3.1 and SIM 6.4: issues 400; positions and versions 300 (`integration-simulation-spec.md:616-617, 624`) | From register | — | **run** | usage | Client |
| 5 | Dataverse storage: `srih_issueinteraction` rows | LIC-003 | **Open**: no figure in NFR 3.1 or SIM 6.4; the cost owner decides how to size it (not estimated here) | From register | — | run | usage | Client |
| 6 | Dataverse storage: `srih_positionreturn` rows (one per return) | LIC-003 | **Open**: no figure in NFR 3.1 or SIM 6.4; not estimated here | From register | — | run | usage | Client |
| 7 | Access-log rows: one per state change (submit, approve, return, discard, retire, name approver), one per refused write, one per restricted read, kept seven years (FR-024, FR-037, NFR-DAT-01) | LIC-003 | **Open**; sized with the access-log line of F-006 and the Dataverse solution feature (DEC-F005-02) | From register | — | run | usage | Client |
| 8 | Dataverse request allowance: 25 new backend operations and the three store actions, each called as the signed-in user | LIC-002 | No new user type; **the extra requests count against users' allowance**: the per-door budgets are in `nfr-verification-plan.md`; whether the allowance holds is a question (section 5) | From register | — | run | usage | Client |
| 9 | Custom APIs and synchronous plug-ins for RS-20 to RS-26 and the three actions, and an access team per open version (DEC-F022-05) | LIC-003; LIC-002 | **Assumption**: no cost beyond lines 4 to 8. **Not a fact**: the mechanism is a **[Confirm]** under DEC-F022-05. If an access team per row adds team and sharing rows, that is a LIC-003 quantity; if action calls are counted, a LIC-002 quantity | — | — | run | usage | Client |
| 10 | Compute for the 25 new backend operations on the F-011 hosting | LIC-007 | **Zero increase**: the doors run in the existing backend; no new service or resource (`plan.md` Processing location) | 0 here | 0 here | run | maintenance | Client |
| 11 | AI usage at **run** time | None | **Zero**: no AI runs in the hub or a mock; SCK-08 adds no AI call (LIC-004 and NFR-AI-09 unchanged) | 0 | 0 | — | — | — |
| 12 | Assistant configuration 1.1.0 (CR-F022-12) | existing assistant line of F-028 | No new quantity: a configuration change only | 0 | 0 | run | enhancement | Client |
| 13 | New npm package or service | None | None: F-022 adds no dependency (`package.json` unchanged) | 0 | 0 | — | — | — |

Reused licences by ID: LIC-002 (Power Apps premium use for Dataverse), LIC-003 (Dataverse capacity), LIC-007 (Azure
hosting), LIC-009 (simulation tenant), LIC-012 (coding agents).

## 3. Options compared (where two designs meet the requirement)

| Option | Three-year cost | Other differences | Chosen? Why |
|---|---|---|---|
| Approval and blind actions as bound store actions called as the user, with plug-ins in the same environment (ADR-F022-03, -04) | Quantities on LIC-003 and LIC-002 only; zero here | The store enforces the rule | Yes |
| Approval by backend checks only, or by a service identity | No licence line either | Fails the tamper test (NFR-003) and P6 | No: does not meet the requirement; FO-04's two-design cost does not apply |
| Mechanism for RS-20 (DEC-F022-05): access team per row, or another | Open: see line 9 | Not decided; a **[Confirm]** | Not chosen yet (DEC-F022-05) |

## 4. Guardrails the estimate relies on

| Guardrail | Value | Source |
|---|---|---|
| Environment budget and alerts | Not applicable: no environment created | FO-09 |
| AI cap and alerts | Not applicable: no AI runs in the hub or a mock | NFR-AI-09 |
| Capacity alerts | Not applicable until the real tables exist; then NFR-CAP-02 applies to the tables of lines 4 to 7 | NFR-CAP-02 |

## 5. Assumptions and open questions (each with an owner and a gate; none is marked satisfied)

| Item | Owner | Due |
|---|---|---|
| LIC-003 sizing for lines 4 to 7 (rows of the two new tables and the access-log entries; quantities open, not estimated) goes with the **Dataverse solution feature of DEC-F005-02** (as F-005 and F-006 do), not F-036: F-036 (`features.yml`) has no capacity sizing | Cost owner | When the Dataverse solution feature is planned |
| The zero cost of line 9 depends on the DEC-F022-05 mechanism; whether an access team per row adds team and sharing rows (LIC-003) and whether action calls count against the allowance (LIC-002) | Cost owner; architect | Before the first sandbox run |
| LIC-012 quantity for building F-022 (coding-agent use) | Cost owner | Licence review (as every feature) |
| CI minutes stay within the current allowance with the added suites | Tech lead | G5 |
| Whether the request allowance of LIC-002 holds at the per-door budgets and the peak total of `nfr-verification-plan.md` | Cost owner; architect | Sandbox after DEC-F022-05; the F-036 end-to-end pass |
| Retention period of the audit rows (seven years until the compliance owner decides; REG-006) | Compliance owner | Before G7 |

## 6. Classification (finance only)

_Not filled by the agent._ Proposed class (finance confirms): build only in this build; run lines 4 to 9 are
client-environment usage on existing lines.

**Cost owner**: `cost-owner` in `governance/standards/licence-consumption-register.yaml`. **P14**: PASS at plan; the cost
owner reviews (E14).

**Rollback cost**: none beyond effort. Reverting the merge removes everything F-022 adds (`plan.md`, "Cost, run and
support impact"). No tenant, store or cloud resource is created, so nothing is left running.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/D13-cost-model.md` | 2.4.0 | not computed |
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `governance/standards/finops-cost-standard.md` | 2.7.0 | not computed |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `specs/006-access-model/cost-model.md` | merged F-006 | not computed |
| `specs/022-issues-positions-and-message/reviews/E14-cost-review.md` | plan pass 3 | not computed |
