# Impact of spec feedback 1 and 2 on downstream artifacts

**Feature**: F-012 Background Service and Scheduled Work. **Gate**: spec (G2). **Date**: 2026-12-01.

## Downstream artifacts that exist today

None. `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, `tasks.md` and `analysis.md` have not been written for F-012, so nothing already written is invalidated. **Observed**: the feature folder holds only `spec.md`, `clarifications-pending.md`, `checklists/requirements.md`, `review/` and `reviews/`.

## What the plan must pick up from feedback 1

| Spec change | What the plan stage must do |
|---|---|
| D-Q1: support alert through SYS-011 / CON-13 | Show the alert flow, with its failure path, in the architecture; use the test double for CON-13 (D-Q7) until F-008 lands. |
| D-CLS: run history and support alert `general`; audit records `security` | Data model and contracts carry `x-data-class: general` on run history and alert fields and `security` on audit records (DC-03). Ring-fencing assessment (D14) uses these classes. |
| D-Q2: manual trigger per environment; hub administrator role; audit log | Contract for the manual trigger declares 401 and 403 refusals; the environment profile decides the accepted callers (D-A09; the UST pilot profile counts as simulation); threat model covers the manual trigger as an entry point (BE-09). |
| D-Q3: synthetic test job only | Plan has one synthetic test job and no business job or event-driven start. |
| D-Q4: missed times run once | Run history has the late-start fields (first missed time, count missed); restart test. |
| D-Q5: held-aside retention and actions | Data model holds the send-back and discard actions with reason; retention follows the source record; content behind an elevation for the hub administrator and UST support alike. |
| US3 scenario 5 and SC-003 limited | Test checks only the flows mock request log, the run history and the refusal records; the full IT-127 check stays with F-036. |
| A-07: request limit and time limit | The CON-09 connector specification restates both values once the catalogue holds them; time limit below 10 seconds. |
| SC-005 and IT-77 evidence from sandbox | Quickstart lists the sandbox runs a person does (request usage report; IT-77 sandbox leg). |
| SIM-PRN-08 now out of scope; P-02 | Seed marking and structured-only flow runs are proposals for the synthetic-data owner, not baseline rules. |

## What the plan must pick up from feedback 2

| Spec change | What the plan stage must do |
|---|---|
| D-B1: SYS-001 touchpoint is `general-personal`; hub-user list and refused recipients never in the run history or logs | Data model and contracts mark the recipient check input `x-data-class: general-personal`; a refusal is a count and a reason category only. A test greps the run history and the logs for a refused recipient and finds none. Ring-fencing assessment (D14) and the privacy assessment cover the recipient check. |
| D-B2: identifier of a person only in the audit-log record | Run history schema has an audit-record reference and no person field; the audit record carries the identifier. Contract and tests check that the run history has no person identifier (structural validator with no undeclared properties). |
| D-Q6: `general` added to SYS-011 by the catalogue owner (OI-01) | Plan lists OI-01 as a named decision with owner and gate (before G3); the alert flow is not marked satisfied against SYS-011 until it is made. CON-13 refuses it under FR-008 until then. |
| D-Q7: stand-ins, not dependencies | Plan names each stand-in (test double for CON-13 and the audit log, test hub-user list, test role check, test elevation), places it with the tests, and adds a check that no deployable package contains one. Plan lists the scenarios proved only against a stand-in (US1 s3, US2 s2 and s8, US3 s1, SC-008) and the F-036 full check. |
| D-A09 confirmed | Environment-profile setting for manual-trigger callers; the client-environment rule has a test configuration (SC-008). |
| US2 scenario 8: hub administrator elevation case | A test for the hub administrator reading held-aside content with and without an elevation (against the test elevation). |
| SC-008 moved after SC-007 | No effect on the plan; the trace id is unchanged. |

## Impact of plan feedback 1 (plan gate, 2026-12-01)

The spec changed (DEC-F012-05, option b). Exact changes: `checklists/spec-changes.md`. New spec hash `c5c7fc6d6cfa`; the G2 record covers `6f912603a308`, so G2 is re-approved at this gate.

| Changed artifact | Why | Still to do downstream |
|---|---|---|
| `spec.md` (US2 s8, FR-004, SC-008) | DEC-F012-05 | G2 re-approval at this gate |
| `plan.md`, `research.md` | Decisions DEC-F012-01, -03, -04, -05, -06 recorded; P5, P11, P20 Open; caller check; commands | none |
| `data-model.md`, both contracts, `job-events.schema.json` | Reason category; allowed callers in each 403; `nextLink` origin; last scheduled time; alert dedupe | Contract check is the first task in `tasks.md` |
| `threat-model.md` | T-19, T-20, T-21; P-05 | none |
| `test-strategy.md` | TS-39, TS-40 new; TS-03, TS-09, TS-14, TS-15, TS-22, TS-37 extended | `tasks.md` (not yet written) must put a failing test first for each, and the contract check first of all |
| `docs/architecture/architecture.md` | S1, S2, S4, S5 and stand-in note | none |
| `quickstart.md`, `CON-09.md`, ADR-001, -003, -004, `ring-fencing-residency.md`, `nfr-verification-plan.md` | Same decisions | none |

No `tasks.md` or `analysis.md` exists yet, so nothing there is invalidated.

**Outside this feature folder**: `data/synthetic/` seeds must be re-derived at implement (DEC-F012-04) and again after the rebase (OI-01); `scripts/start-background-simulated.ts` is a new file for the implement stage.

## Outside this feature folder

| Item | Owner | Why |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml`, SYS-011 `data_classes` | Architect (catalogue owner) | OI-01 (decision D-Q6): add `general` for operational alerts only. Human-owned; not changed by the agent. Due before G3. |
| `governance/semantics/integration-catalogue.yaml`, SYS-007 request limit and time limit | Architect (catalogue owner) | A-07. Human-owned; not changed by the agent. |
| `features.yml` `depends_on` for F-012 | Product owner | No change: D-Q7 chose stand-ins, so F-012 keeps `depends_on: [F-002]`. F-004, F-006, F-008 and F-036 pick up the full proof of the scenarios in the spec's "Stand-ins" table. |
| F-018 spec gate | Product owner | Source conflict SC-01 (calendar matching identity) is decided there. |

## Tasks feedback 1 (gate: tasks)

Edited in place: `tasks.md`, plus three plan documents the feedback named.

| File | Change | Effect |
|---|---|---|
| `plan.md` | OI-01 lines: base branch merged by a person; T008 confirms only | G3 approval of `plan.md` is stale until a person re-approves it with G4 |
| `data-model.md` | `verifierKind`, "Caller verifier port" (kind field, start-up refusal, refusal reason by caller kind) | G3 approval stale, same route |
| `test-strategy.md` | TS-39 unset-profile refusal and `kind` case; TS-03 reason by caller kind | Not in `G3.yaml`; listed so the approver sees it |
| `analysis.md`, `governance/packs/.../analysis-report.md`, `G4-pack.md` | Regenerated for the current files | Hashes and counts match |

Not changed: `spec.md`, the contracts, `threat-model.md`. The mapping of refusal reasons to caller kinds is a Proposal for the approver (analysis Reviewer note 1).
