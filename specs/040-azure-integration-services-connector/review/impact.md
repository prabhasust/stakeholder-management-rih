# Impact of review feedback — F-040

## Tasks feedback 1 (2026-12-08)

| What changed | What it invalidates or needs |
|---|---|
| `tasks.md` (T044 and T045 added; many tasks tightened) | `traceability.md`, `analysis.md`, `analysis-report.md` and `G4-pack.md` updated with it. No code exists yet |
| T045 and T004 change `quickstart.md`, `data-model.md`, `contracts/messaging-port.md`, `threat-model.md` at implement | G3 will show them stale; re-approved at the code gate |
| T045 adds the T-PAR-01 row to `test-strategy.md` | Made at implement |
| T044 records CR-F040-01 on F-004's contract | F-004's G3 re-approved at F-040's code gate |

## Plan feedback 1 and 2 (2026-12-08; the same text)

| What changed | What it invalidates or needs |
|---|---|
| `spec.md`: FR-004, FR-009, FR-023 to FR-025 and the places that follow them (`checklists/spec-changes.md`) | **The G2 approval is stale.** The product owner re-approves the spec before G3 |
| Plan, research, data model, contracts, ADR-F040-01, -02, new ADR-F040-04, connector, mock, threat, ring-fencing, NFR, test strategy, quickstart, architecture §15 | All reviewed again at G3; the first G3 pack is replaced |
| ADR-F040-04 changes F-004's `identity-mock.openapi.yaml` (in implement) | F-004's G3 approval will show that file as changed; re-approved at F-040's code gate |
| OI-04 answered `general` | A person records it in the integration catalogue before anything is sent (human-owned; not done here) |
| DEC-F040-01 pack version at merge | The product owner writes the new seed review records at merge |

No `tasks.md`, analysis report or code exists yet (**Observed**), so none is invalidated.

# Impact of spec feedback 1 — F-040

No plan, checklist beyond `checklists/requirements.md`, task list or code exists yet for F-040 (**Observed**: the feature folder holds `spec.md`, `clarifications-pending.md`, `checklists/requirements.md`, `reviews/` and `review/` only). Nothing downstream is invalidated today.

What the plan stage must pick up from this round:

| Spec change | Plan-stage consequence |
|---|---|
| FR-005 restates IA-09, IA-10; Story 2 scenario 6 (no retry of 400 or 403) | Contract and connector specification list the retryable replies (time-outs, 429, 502, 503, 504) and jitter; a test for the 400 and 403 case |
| Q7 decided: test-only time-out, retry cap and breaker period; OI-06 | Plan states the test-only values labelled **Proposal**; OI-06 (tech lead) tracked to G3 |
| "Timed out" = "outcome unknown" (Story 2 scenario 3, FR-005, SC-003) | Mock stores a message it has accepted even in slow mode (FR-018); retry-with-same-identifier test relies on FR-003 duplicate detection |
| FR-008: event kinds FS-NOT-01 to FS-NOT-04 only | Pack generator extension builds only commitment, position and risk events; data model lists the four kinds |
| FR-009: Network-only is a seed-only rule until OI-05 | Seed builder setting, replaceable when OI-05 is answered; ring-fencing assessment (D14) cites OI-05 |
| FR-007: OI-04 parked; test-only class setting | Test setting that changes no catalogue entry; threat model notes it is never present outside tests |
| FR-018 / SC-012: SIMULATED DATA marker on the status view | Mock status view uses F-002's marker |
| OI-01: workflow list with onward recipients, approved by the security lead | ADR content; an unlisted workflow name cannot be enabled |
| FR-025: 100 is [Proposed]; 5% from Q6 | Seed count test cites FR-025, not SYN-CHK-08 |

## Spec feedback 2 (2026-12-05)

Feedback 2 has the same text as feedback 1. All 12 points were already applied, so no requirement, scenario or success criterion changed. The only additions are three coverage rows for manifest decisions 1, 3 and 5 (none applies to F-040, or each is carried elsewhere), a Sources row and the labels line. There is still no plan, task list or code, so nothing downstream is invalidated (**Observed**). The plan stage has nothing new to pick up.
